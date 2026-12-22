// ==== 56_cam.js ====
// The camera: how much of the hill fits on a screen, where the rider sits in it, and the world-to-screen matrix.
// No DOM and no drawing, so test/sight.js can measure headless what a player can see and when.
const V = { cv: null, ctx: null, W: 320, H: 480, k: 2, ay: 0, sh: null, shx: null, lt: null, ltx: null, frame: 0, scale: 1, view: 1 };
// how far down the screen the rider sits at speed. Upright the phone's buttons fill the bottom 125 px or so, so higher there
const CAM_LOW = { wide: 0.88, tall: 0.82 };
const cam = { x: 0, y: 0, px: 0, py: 0, ang: -Math.PI / 2, lead: 0, side: 0, shake: 0, sx: 0, sy: 0, a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, cs: 1, sn: 0, phi: 0 };

// How many units of hill a screen shows: whole device pixels per unit (k), so the art stays crisp. Sets V.
function viewSize(cssW, cssH, dpr) {
  const portrait = cssH >= cssW;
  const targetH = (portrait ? 520 : (cssH < 520 ? 320 : 440)) / V.view; // V.view: a course's own camera (def.view < 1 sees more)
  let k = Math.max(1, Math.round(cssH / targetH * dpr));
  let W = Math.ceil(cssW * dpr / k) + 2, H = Math.ceil(cssH * dpr / k) + 2;
  while (W * H > 700000) { k++; W = Math.ceil(cssW * dpr / k) + 2; H = Math.ceil(cssH * dpr / k) + 2; }
  V.k = k; V.W = W; V.H = H; V.portrait = portrait;
  V.ay = Math.round(H * (portrait ? 0.74 : 0.70)); // look-ahead without zoom (feel pass): rider lower on a phone, more road above
  return { W, H, k };
}

// how high something at height z is drawn: 1:1 near the ground so it sits on kickers and rails,
// compressed higher up so big airs stay on screen
const zLift = (z) => z < 24 ? z : 24 + (z - 24) * 0.55;

// screen shake, speed lines and the boost tint scale with this (Settings > Screen FX)
const FXLEVEL = { v: 1 };
function updateCam(G, dt, snap) {
  const C = G.C, r = G.run.rider;
  // look down the fall line a little ahead of the rider; downhill is always up the screen
  const j = clamp(Math.round((r.s + 160) / STEP), 0, C.n - 1);
  let want = C.a[j];
  // flying a corner cut (A): keep looking the way you took off until you are over the landing stretch
  if (r.gap && !r.gapOn) want = r.gap.a;
  const k = snap ? 1 : Math.min(1, dt * 2.4);
  cam.ang += angDiff(want, cam.ang) * k;
  // the faster you go the further back you sit: at cruising speed the rider is down at CAM_LOW of the screen, so the
  // hill you are riding into fills the rest (zoom unchanged). Further while airborne so the landing shows, but never
  // so far that the rider's shadow on the snow leaves the screen
  const sp = r.speed || 0, room = (f) => (V.H * f - V.ay) / SQ;
  const leadT = Math.min(room(0.93), Math.min(room(V.portrait ? CAM_LOW.tall : CAM_LOW.wide), 0.35 * sp * (V.leadK || 1)) + (r.air ? Math.min(90, r.z * 0.8) : 0)); // leadK: touch looks further ahead
  // falling into a crevasse: the camera settles on the slot instead of looking ahead
  cam.lead += ((r.bail > 0 && r.bailCrack ? 0 : leadT) - cam.lead) * (snap ? 1 : Math.min(1, dt * (r.bail > 0 && r.bailCrack ? 4 : 2)));
  // follow the rider sideways but lag a bit so carving reads as movement
  const ca = Math.cos(cam.ang), sa = Math.sin(cam.ang);
  const rx = G.rx, ry = G.ry;
  const tx = rx + ca * cam.lead, ty = ry + sa * cam.lead;
  if (snap) { cam.x = tx; cam.y = ty; }
  else {
    // keep pace down the hill: the follow below trails by speed / 9 (40 to 55 units), all of it view lost ahead
    const mv = (rx - cam.px) * ca + (ry - cam.py) * sa;
    if (Math.abs(mv) < 60) { cam.x += ca * mv; cam.y += sa * mv; }
    const f = Math.min(1, dt * 9); cam.x += (tx - cam.x) * f; cam.y += (ty - cam.y) * f;
  }
  cam.px = rx; cam.py = ry;
  cam.shake = Math.max(0, cam.shake - dt * 3);
  const sh = (cam.shake * cam.shake * 8 + (r.boosting && !(typeof hudQuiet === 'function' && hudQuiet()) ? 0.8 : 0)) * FXLEVEL.v;
  cam.sx = (Math.random() - 0.5) * sh; cam.sy = (Math.random() - 0.5) * sh;
  // landing punch: a quick drop and spring back (whole pixels, no blur), and the rider's squash
  cam.punch = (cam.punch || 0) * Math.exp(-16 * dt); cam.squash = (cam.squash || 0) * Math.exp(-14 * dt);
  cam.sy += Math.round(cam.punch);
}
function camMatrix() {
  const phi = -Math.PI / 2 - cam.ang;
  const cs = Math.cos(phi), sn = Math.sin(phi);
  cam.cs = cs; cam.sn = sn; cam.phi = phi;
  cam.a = cs; cam.c = -sn; cam.b = sn * SQ; cam.d = cs * SQ;
  const e = V.W / 2 + cam.sx - (cam.a * cam.x + cam.c * cam.y), f = V.ay + cam.sy - (cam.b * cam.x + cam.d * cam.y);
  cam.e = Math.round(e); cam.f = Math.round(f);
  const fx = e - cam.e, fy = f - cam.f;
  if (V.cv && (fx !== cam.fx || fy !== cam.fy)) { cam.fx = fx; cam.fy = fy; V.cv.style.transform = 'translate3d(' + (fx * V.scale).toFixed(3) + 'px,' + (fy * V.scale).toFixed(3) + 'px,0)'; }
}
const scrX = (x, y) => cam.a * x + cam.c * y + cam.e;
const scrY = (x, y) => cam.b * x + cam.d * y + cam.f;
