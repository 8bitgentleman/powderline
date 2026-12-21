// ==== 60_render.js ====
// Camera, painted snow, sprites, particles and the rider. Draws into a low-res canvas that CSS scales up.
const V = { cv: null, ctx: null, W: 320, H: 480, k: 2, ay: 0, sh: null, shx: null, lt: null, ltx: null, frame: 0, scale: 1, view: 1 };
const cam = { x: 0, y: 0, ang: -Math.PI / 2, lead: 0, side: 0, shake: 0, sx: 0, sy: 0, a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, cs: 1, sn: 0, phi: 0 };
const TOD = {
  day: { amb: null, sky: 0xeaf3fb, shadow: 0.3, snow: 0 },
  dusk: { amb: [255, 196, 170], sky: 0xf3d9cf, shadow: 0.26, snow: 0.4 },
  night: { amb: [70, 82, 132], sky: 0x8a9ac0, shadow: 0.14, snow: 1, lights: true },
};

function resizeView(cssW, cssH, dpr) {
  const portrait = cssH >= cssW;
  const targetH = (portrait ? 520 : (cssH < 520 ? 320 : 440)) / V.view; // V.view: a course's own camera (def.view < 1 sees more)
  let k = Math.max(1, Math.round(cssH / targetH * dpr));
  let W = Math.ceil(cssW * dpr / k) + 2, H = Math.ceil(cssH * dpr / k) + 2;
  while (W * H > 700000) { k++; W = Math.ceil(cssW * dpr / k) + 2; H = Math.ceil(cssH * dpr / k) + 2; }
  V.k = k; V.W = W; V.H = H; V.portrait = portrait;
  V.ay = Math.round(H * (portrait ? 0.74 : 0.70)); // look-ahead without zoom (feel pass): rider lower on a phone, more road above
  const cv = V.cv;
  cv.width = W; cv.height = H;
  cv.style.width = (W * k / dpr) + 'px'; cv.style.height = (H * k / dpr) + 'px';
  cv.style.left = cv.style.top = (-k / dpr) + 'px';
  V.ctx = cv.getContext('2d', { alpha: false }); V.ctx.imageSmoothingEnabled = false;
  V.sh = makeCanvas(W, H); V.shx = V.sh.getContext('2d'); V.shx.imageSmoothingEnabled = false;
  V.lt = makeCanvas(W, H); V.ltx = V.lt.getContext('2d');
  V.scale = k / dpr;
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
  // lead ahead with speed, further while airborne so the landing is visible
  const sp = r.speed || 0;
  const leadT = Math.min(150, (V.portrait ? 0.28 : 0.16) * sp * (V.leadK || 1)) + (r.air ? Math.min(90, r.z * 0.8) : 0); // leadK: touch looks further ahead
  // falling into a crevasse: the camera settles on the slot instead of looking ahead
  cam.lead += ((r.bail > 0 && r.bailCrack ? 0 : leadT) - cam.lead) * (snap ? 1 : Math.min(1, dt * (r.bail > 0 && r.bailCrack ? 4 : 2)));
  // follow the rider sideways but lag a bit so carving reads as movement
  const ca = Math.cos(cam.ang), sa = Math.sin(cam.ang);
  const rx = G.rx, ry = G.ry;
  const tx = rx + ca * cam.lead, ty = ry + sa * cam.lead;
  if (snap) { cam.x = tx; cam.y = ty; }
  else { const f = Math.min(1, dt * 9); cam.x += (tx - cam.x) * f; cam.y += (ty - cam.y) * f; }
  cam.shake = Math.max(0, cam.shake - dt * 3);
  const sh = (cam.shake * cam.shake * 8 + (r.boosting && !hudQuiet() ? 0.8 : 0)) * FXLEVEL.v;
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

// ----- particles (from Dustline) -----
const PMAX = 600;
const P = { n: 0, x: new Float32Array(PMAX), y: new Float32Array(PMAX), z: new Float32Array(PMAX), fz: new Float32Array(PMAX), vx: new Float32Array(PMAX), vy: new Float32Array(PMAX), vz: new Float32Array(PMAX), life: new Float32Array(PMAX), max: new Float32Array(PMAX), size: new Float32Array(PMAX), grow: new Float32Array(PMAX), col: new Array(PMAX), kind: new Uint8Array(PMAX) };
// kind 0 puff (fades, grows), 1 chip (solid, falls), 2 streak (line along its velocity); fz is the
// snow height it settles on (raised terrain), 0 by default
function spawnP(kind, x, y, z, vx, vy, vz, life, size, grow, col, fz) {
  const i = P.n < PMAX ? P.n++ : (Math.random() * PMAX) | 0;
  P.kind[i] = kind; P.x[i] = x; P.y[i] = y; P.z[i] = z; P.fz[i] = fz || 0; P.vx[i] = vx; P.vy[i] = vy; P.vz[i] = vz; P.life[i] = life; P.max[i] = life; P.size[i] = size; P.grow[i] = grow; P.col[i] = col;
}
function stepParticles(dt) {
  for (let i = 0; i < P.n; i++) {
    P.life[i] -= dt;
    if (P.life[i] <= 0) {
      const l = --P.n;
      if (i !== l) { P.kind[i] = P.kind[l]; P.x[i] = P.x[l]; P.y[i] = P.y[l]; P.z[i] = P.z[l]; P.fz[i] = P.fz[l]; P.vx[i] = P.vx[l]; P.vy[i] = P.vy[l]; P.vz[i] = P.vz[l]; P.life[i] = P.life[l]; P.max[i] = P.max[l]; P.size[i] = P.size[l]; P.grow[i] = P.grow[l]; P.col[i] = P.col[l]; i--; }
      continue;
    }
    P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt;
    if (P.kind[i] === 1) { P.vz[i] -= 300 * dt; if (P.z[i] < P.fz[i]) { P.z[i] = P.fz[i]; P.vz[i] *= -0.3; P.vx[i] *= 0.5; P.vy[i] *= 0.5; } }
    else if (P.kind[i] === 0) { P.vx[i] *= 1 - 2.2 * dt; P.vy[i] *= 1 - 2.2 * dt; P.vz[i] -= 40 * dt; if (P.z[i] < P.fz[i]) P.z[i] = P.fz[i]; P.size[i] += P.grow[i] * dt; }
    // the shared wind (57_wind.js): puffs and streaks ease toward it (the damping above stays: puffs still slow, then drift)
    if (WIND.on && WIND.C && (P.kind[i] === 0 || P.kind[i] === 2)) { windAt(P.x[i], P.y[i]); const k = P.kind[i] ? 0.9 * dt : 2.4 * dt; P.vx[i] += WIND.u * k; P.vy[i] += WIND.v * k; }
  }
}
const _puffs = {};
function puffSprite(col, r) {
  const key = col + ':' + r;
  let s = _puffs[key];
  if (!s) {
    const d = r * 2 + 1; s = makeCanvas(d, d); const x = s.getContext('2d'); x.fillStyle = col;
    for (let yy = 0; yy < d; yy++) for (let xx = 0; xx < d; xx++) { const dx = xx - r, dy = yy - r; if (dx * dx + dy * dy <= r * r + r * 0.8) x.fillRect(xx, yy, 1, 1); }
    _puffs[key] = s;
  }
  return s;
}
// a music note, 6 x 8 pixels with a dark outline: a quaver, or two beamed when dbl
function noteSprite(col, dbl) {
  const key = 'note' + col + dbl;
  if (_puffs[key]) return _puffs[key];
  const rows = dbl ? ['.#####', '.#...#', '.#...#', '.#...#', '##..##', '##..##', '......', '......']
                   : ['.##...', '.#.#..', '.#..#.', '.#....', '##....', '##....', '......', '......'];
  const c = makeCanvas(8, 10), x = c.getContext('2d');
  for (let pass = 0; pass < 2; pass++) for (let r = 0; r < 8; r++) for (let k = 0; k < 6; k++) if (rows[r][k] === '#') {
    if (pass === 0) { x.fillStyle = '#1b1b20'; x.fillRect(k, r, 3, 3); } else { x.fillStyle = col; x.fillRect(k + 1, r + 1, 1, 1); }
  }
  return (_puffs[key] = c);
}
function drawParticles(ctx, rest) {
  for (let i = 0; i < P.n; i++) {
    if (rest && (P.kind[i] === 1 || P.kind[i] === 0)) continue; // drawn with depth (66_zbuf.js)
    const sx = scrX(P.x[i], P.y[i]), sy = scrY(P.x[i], P.y[i]) - zLift(P.z[i]);
    if (sx < -20 || sy < -20 || sx > V.W + 20 || sy > V.H + 20) continue;
    const t = P.life[i] / P.max[i];
    const kd = P.kind[i];
    if (kd === 1) { ctx.globalAlpha = 1; ctx.fillStyle = P.col[i]; const s = P.size[i] | 0 || 1; ctx.fillRect(sx | 0, sy | 0, s, s); }
    else if (kd === 2) {
      ctx.globalAlpha = t * 0.8; ctx.strokeStyle = P.col[i]; ctx.lineWidth = P.size[i];
      const ex = sx - (cam.a * P.vx[i] + cam.c * P.vy[i]) * 0.05, ey = sy - (cam.b * P.vx[i] + cam.d * P.vy[i]) * 0.05;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
    } else if (kd === 3) {
      ctx.globalAlpha = Math.min(1, t * 2.5);
      ctx.drawImage(noteSprite(P.col[i], P.size[i] > 1.5), (sx | 0) - 2, (sy | 0) - 7);
    } else {
      const r = Math.max(1, Math.min(10, P.size[i] | 0));
      ctx.globalAlpha = Math.round(Math.min(1, t * 1.6) * 5) / 5 * 0.7;
      ctx.drawImage(puffSprite(P.col[i], r), (sx | 0) - r, (sy | 0) - Math.round(r * 0.8));
    }
  }
  ctx.globalAlpha = 1;
}

// ----- painted ground -----
// The ground is a flat painting, but raised terrain is drawn lifted like everything else: a pixel
// shows the snow that sits zLift(z)/SQ units back down the run. So a pipe wall or a plateau slides up
// the screen with its height, and the face of a drop is hidden behind its lip, as from a camera above.
const CS = 128, GRID = 8;
const liftS = (z) => zLift(z) / SQ;
// the course position (s, lat) whose lifted snow lands on the pixel at s, lat
function liftedSource(C, s, lat) {
  let u = s;
  for (let k = 0; k < 3; k++) u = s - liftS(terrainSL(C, u, lat));
  // just past a drop both the low ground and the overhanging plateau land here: the plateau is nearer
  for (const d of C.F.drop) {
    const de = dropE(d, lat);
    if (s < de || s > de + d.L + liftS(d.h + 60) + 2) continue;
    let v = s - liftS(d.h);
    for (let k = 0; k < 3; k++) v = s - liftS(terrainSL(C, Math.min(v, de), lat));
    if (v <= de && v < u && Math.abs(v + liftS(terrainSL(C, v, lat)) - s) < 1.5) u = v;
  }
  return u;
}
// Crevasse looks. Seen from up the slope, the near (uphill) wall is hidden under its lip and the far
// (downhill) wall faces you: u runs 0 at the near lip to 1 at the far lip, ed is how far in from its ends
// 0 flat slot (old), 1 ice wall, 2 rock ravine, 3 ice wall (same as 1), 4 glowing ice. Each course picks ice or
// rock (def.crack); CRACK_LOOK, when set, overrides it for every course. All but 0 get the hazard line and poles
let CRACK_LOOK = null;
const crackLook = (C) => CRACK_LOOK != null ? CRACK_LOOK : C.def.crack === 'rock' ? 2 : 1;
function crackPaint(c, u, ed, lat, n1, out, L) {
  const w = c.w, us = u * w, uf = (1 - u) * w; // distance from the near and far lips
  const mix = (a, b, t) => { out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; };
  if (L === 0) { const cd = Math.min(us, uf, ed); if (cd < 2.5) mix([170, 214, 240], [170, 214, 240], 0); else mix([96, 156, 204], [14, 28, 56], Math.min(1, (cd - 2.5) / 18)); return; }
  const glow = L === 4, rock = L === 2;
  // the near lip: an overhanging cornice, bright, with a hard shadow under it
  if (us < 3.5) { mix([244, 249, 255], [214, 230, 246], us / 3.5); return; }
  // the far face takes the far 55% of the slot (more on a narrow one), the rest is the dark gap under the near lip
  const face = Math.min(w * 0.62, Math.max(w * 0.5, 22));
  const ends = Math.min(1, ed / 10); // the slot pinches shut at its ends
  if (uf < 3) { mix(rock ? [236, 240, 246] : [238, 246, 255], [255, 255, 255], 0); return; } // snow cap on the far lip
  if (uf > face) {
    // the gap: near black, a little lighter right under the cornice where its shadow edge falls
    const t = Math.min(1, (us - 3.5) / 8);
    if (glow) mix([40, 170, 230], [8, 26, 60], t);
    else mix(rock ? [40, 40, 52] : [30, 52, 92], rock ? [8, 8, 14] : [6, 14, 34], t);
    out[0] += (1 - ends) * 60; out[1] += (1 - ends) * 70; out[2] += (1 - ends) * 70;
    return;
  }
  // the far wall: lit from above, darker toward the bottom, banded by strata or ice layers, with streaks down it
  const h = 1 - (uf - 3) / (face - 3); // 1 at the top of the face, 0 at its foot
  const band = Math.sin(uf * (rock ? 0.75 : 0.5) + 2.5 * n1 + lat * 0.012), streak = Math.sin(lat * 0.9 + n1 * 4);
  if (rock) {
    mix([24, 22, 30], [138, 130, 136], Math.pow(h, 0.8));
    const k = 1 + 0.16 * band - (band > 0.82 ? 0.3 : 0) + 0.05 * streak;
    out[0] *= k; out[1] *= k; out[2] *= k;
    if (h > 0.88 && streak > 0.3) { out[0] = 236; out[1] = 240; out[2] = 246; } // snow caught on ledges
  } else if (glow) {
    mix([10, 40, 90], [120, 236, 255], Math.pow(h, 1.4));
    const k = 1 + 0.12 * band + 0.06 * streak; out[0] *= k; out[1] *= k; out[2] = Math.min(255, out[2] * k);
  } else {
    mix([14, 34, 72], [168, 220, 244], Math.pow(h, 0.9));
    const k = 1 + 0.1 * band + (streak > 0.75 ? 0.12 * h : 0); // icicles hang from the top
    out[0] *= k; out[1] *= k; out[2] = Math.min(255, out[2] * k);
  }
  out[0] += (1 - ends) * 40; out[1] += (1 - ends) * 40; out[2] += (1 - ends) * 30;
}
// Water holes: an X or Y with the :w flag, or any hole starting in a room with water (47_rooms.js), is open sea in the
// ice rather than a slot or a canyon. Looks only: the sim still knows it as a crevasse (crackAt), so falling in is a bail.
// The style comes from the room ({ col, floes }) over WATER_DEF; null for a dry hole. Kept per course, not on the hole
const WATER_DEF = { col: '#14425a', floes: 0.3 };
function holeWater(C, c) {
  const M = C._water || (C._water = new Map());
  if (M.has(c)) return M.get(c);
  const R = typeof roomAt === 'function' ? roomAt(C, c.s + 1) : null, rw = R && R.water;
  let w = null;
  if (rw || c.water) {
    const o = Object.assign({}, WATER_DEF, typeof rw === 'object' ? rw : null), b = hexRGB(o.col), f = clamp(+o.floes || 0, 0, 1);
    // four water tones (deep, swell, crest, glint) stepped from the deep colour: pixel bands, never a gradient
    w = { f, deep: b, mid: [b[0] * 1.22 + 6, b[1] * 1.2 + 10, b[2] * 1.16 + 12], hi: [b[0] * 1.6 + 14, b[1] * 1.45 + 24, b[2] * 1.32 + 28], glint: [150, 212, 226],
      // floes: bigger and closer together as the lead chokes up
      cell: 30 - 10 * f, rmin: 3 + 3 * f, rmax: 7 + 7 * f };
  }
  M.set(c, w);
  return w;
}
const _wb = (o, c, k) => { o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; };
// is (s, lat) on a floe of water style W? Floes sit one per cell of a jittered grid (some cells empty), blocky on 2-unit
// pixels. Returns 0 (water), else 1 + how far in from the floe's edge (for its rim)
function waterFloe(W, s, lat, seed) {
  const S = W.cell, ci = Math.floor(s / S), cj = Math.floor(lat / S), bs = Math.floor(s / 2) * 2 + 1, bl = Math.floor(lat / 2) * 2 + 1;
  let best = 0;
  for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) {
    if (hashf(a, b, seed + 11) > W.f * 0.9 + 0.12) continue;
    const r = W.rmin + (W.rmax - W.rmin) * hashf(a, b, seed + 12), cs = (a + 0.25 + 0.5 * hashf(a, b, seed + 13)) * S, cl = (b + 0.25 + 0.5 * hashf(a, b, seed + 14)) * S;
    // a cut-cornered pan, not a disc: part square, part diamond, each floe its own mix and its own stretch
    const dx = Math.abs(bs - cs), dy = Math.abs(bl - cl) * (0.75 + 0.5 * hashf(a, b, seed + 15)), q = 0.3 + 0.4 * hashf(a, b, seed + 18);
    const d = Math.max(dx, dy) * (1 - q) + (dx + dy) * q * 0.75;
    const R = r * (0.82 + 0.3 * hashf(bs >> 1, bl >> 1, seed + 16));
    if (d < R) best = Math.max(best, 1 + R - d);
  }
  return best;
}
// one pixel of a water hole: c the hole, W its style, us / uf how far from the near (uphill) and far lips, ed from its
// ends, s and lat where. Seen from up the slope: the near lip is a thin ice shelf whose shadow falls on the water just
// past it, the far lip shows a low ice face (the water sits a few units below the ice), slush along every rim
function waterPaint(c, W, us, uf, ed, s, lat, n1, out) {
  const bs = Math.floor(s / 2), bl = Math.floor(lat / 2), h = hashf(bs, bl, 71), j = h < 0.35 ? 1 : 0; // a ragged pixel edge
  // the rims: slush (grey-blue speckled snow), then the ice shelf's edge
  if (us < 1.5 + j || uf < 1.2 + j || ed < 1.5 + j) { if (h < 0.22) { out[0] = 186; out[1] = 204; out[2] = 218; } else { out[0] = 232; out[1] = 240; out[2] = 248; } return; }
  if (us < 3 + j) { if (us < 2.2 + j) { out[0] = 168; out[1] = 226; out[2] = 240; } else { out[0] = 84; out[1] = 146; out[2] = 172; } return; } // near shelf: lit edge, dark underside
  if (uf < 3.6 + j) { if (uf < 2.4 + j) { out[0] = 190; out[1] = 232; out[2] = 244; } else { out[0] = 128; out[1] = 190; out[2] = 212; } return; } // far ice face, lit, darker toward the water
  if (ed < 3 + j) { out[0] = 104; out[1] = 160; out[2] = 186; return; } // an end's face, side-lit
  // floating ice: floes with a snow top, a bright rim on the sunny (left) side, a dark one on the other, a skirt of
  // pale submerged ice round them and a hard shadow to the right; loose brash between
  const sd = c.s | 0, fl = us > 3.5 && uf > 4 && ed > 3.5 ? waterFloe(W, s, lat, sd) : 0;
  if (fl > 0) {
    if (fl < 2) { const lit = waterFloe(W, s, lat - 2, sd) < fl; if (lit) { out[0] = 200; out[1] = 230; out[2] = 242; } else { out[0] = 120; out[1] = 168; out[2] = 192; } return; }
    const snow = hashf(bs >> 1, bl >> 1, sd + 17) < 0.86;
    if (snow) { out[0] = 236; out[1] = 243; out[2] = 250; } else { out[0] = 206; out[1] = 230; out[2] = 240; }
    return;
  }
  // the water: deep, in broad slow patches of two tones, crossed by short ripple dashes running along the lead (a lighter
  // dash with a crest pixel now and then), loose brash chips here and there with a dark pixel of shadow beside each
  const patch = vnoise(bs * 0.06 + c.s, bl * 0.04, 73) > 0.56;
  let col = patch ? W.mid : W.deep;
  const row = bs + (Math.floor(lat / 14) & 1) * 2; // ripple rows every 6 units, staggered every 14 across
  if (row % 3 === 0) {
    const seg = Math.floor((lat + 4 * Math.sin(bs * 0.7)) / 8), hd = hashf(seg, row, 74);
    if (hd < 0.55) { col = patch ? W.hi : W.mid; if (hd < 0.06 && (bl & 3) === 1) col = W.glint; }
  }
  out[0] = col[0]; out[1] = col[1]; out[2] = col[2];
  if (us > 4 && uf > 4 && ed > 3 && hashf(bs >> 1, bl >> 1, 75) > 1 - 0.06 * (0.4 + W.f)) {
    // brash: in a 4 x 4 cell, a chip of ice (one or two 2-unit pixels) with a pixel of its shadow to the right
    const x = bs & 1, y = bl & 1;
    if (!x && !y || x && !y && hashf(bs, bl, 76) < 0.5) { out[0] = 214; out[1] = 234; out[2] = 244; return; }
    if (!x && y) { _wb(out, W.deep, 0.6); return; }
  }
  let k = 1;
  if (us < 8 + j * 2) k = us < 5.5 + j ? 0.5 : 0.7; // the near shelf's shadow, in two hard steps
  else if (us > 3.5 && uf > 4 && ed > 3.5 && (waterFloe(W, s + 1, lat - 2, sd) > 1 || waterFloe(W, s, lat - 1, sd) > 0)) k = 0.62; // a floe's shadow
  else if (ed < 6) k = 0.78;
  if (k !== 1) _wb(out, out, k);
}
// a spoil mound's paint: snow on its foot, dark ore rock with rust streaks breaking through toward the top,
// shaded by its slope (the uphill face toward the camera bright, the back and the right flank in shade)
function moundPaint(C, s, lat, mz, n1, out) {
  const q = moundZ.q, u = moundZ.u;
  if (q.log) return logDeckPaint(q, s, lat, u, out);
  if (q.wall) return wallPaint(q, s, lat, u, out);
  if (q.zig) return zigPaint(q, s, lat, u, out);
  if (q.giant) return giantPaint(q, s, lat, u, out);
  if (q.pipe) return (PIPE_LOOKS[q.look] || pipePaint)(q, s, lat, u, out);
  const ga = (moundZ(C, s + 2, lat) - moundZ(C, s - 2, lat)) / 4, gl = (moundZ(C, s, lat + 2) - moundZ(C, s, lat - 2)) / 4;
  // blotches of bare rock (bigger toward the top), rusty patches in them, a few ore glints
  const b1 = vnoise(s * 0.09 + q.lat, lat * 0.09, 93), b2 = vnoise(s * 0.05, lat * 0.05 + q.s, 94), h = hashf(Math.round(s / 2), Math.round(lat / 2), 92);
  const bare = clamp((b1 - 0.62 + (1 - u) * 0.75) * 3, 0, 1);
  const rk = h > 0.96 ? [255, 200, 110] : b2 > 0.58 ? [178, 92, 50] : b1 > 0.8 ? [96, 86, 108] : [62, 56, 76];
  // the snow skin goes a little grey-violet on the heap so the whole outline reads
  out[0] *= 0.9; out[1] *= 0.88; out[2] *= 0.94;
  for (let c = 0; c < 3; c++) out[c] += (rk[c] - out[c]) * bare;
  const k = clamp(1 + 0.9 * ga - 0.5 * Math.max(0, gl) + 0.2 * Math.max(0, -gl), 0.45, 1.3);
  out[0] *= k; out[1] *= k; out[2] *= Math.min(1.3, k + 0.04);
  if (u > 0.85) { const d = (u - 0.85) / 0.15, f = s > q.s ? 0.62 : 0.82; out[0] *= f + (1 - f) * d; out[1] *= f + (1 - f) * d; out[2] *= f + 0.1 + (0.9 - f) * d; } // a dark rim where it meets the snow, deepest on the downhill foot
}
// a pipe in a span (H/Q@lat0,lat1) with no look of its own: snow, blue rungs across its walls, a blue coping at the lip,
// the outer face in shade
function pipePaint(q, s, lat, u, out) {
  if (u > 1) { out[0] *= 0.8; out[1] *= 0.82; out[2] *= 0.9; return; }
  if (u > 0.94) { out[0] = 120; out[1] = 170; out[2] = 230; return; }
  if (u > 0.15 && ((s % 40) + 40) % 40 < 3) { out[0] = 90; out[1] = 140; out[2] = 220; return; }
  const k = 1 - u * 0.12; out[0] *= k; out[1] *= k; out[2] *= Math.min(1, k + 0.05);
}
// a crib log deck (U...:log): logs laid across the run in 7-wide rows, snow lying thick on their crowns, dark seams
// between them; pale cut ends at the left and right rims, the bark of the end logs on the uphill and downhill rims
function logDeckPaint(q, s, lat, u, out) {
  const ds = s - q.s, dl = lat - q.lat, row = Math.floor((ds + 400) / 7), v = ((ds + 400) % 7 + 7) % 7;
  const hb = hashf(row, 3, Math.round(q.s)), R = q.r / 2;
  const bark = hb < 0.33 ? [122, 78, 50] : hb < 0.66 ? [104, 66, 42] : [136, 90, 58];
  let c;
  if (Math.abs(dl) > R * 0.86 && Math.abs(dl) > Math.abs(ds)) c = (v > 1 && v < 6) ? (v > 2 && v < 5 ? [226, 190, 136] : [194, 150, 96]) : [70, 46, 34]; // cut ends
  else if (v < 0.7) c = [58, 40, 38]; // the seam between two logs
  else {
    const snow = clamp((vnoise(dl * 0.1, row * 0.9, 61) + hashf(Math.round(dl / 2), row, 62) * 0.5 - 0.35 + (v > 1.3 ? 0.5 : -0.2)) * 2.2, 0, 1);
    c = bark.map((b, k) => b + ([236, 240, 250][k] - b) * snow);
    if (v < 1.3) c = c.map(x => x * 0.75); // the shaded side of each log
  }
  if (u > 0.9 && Math.abs(ds) >= Math.abs(dl)) c = bark.map(x => x * 0.8); // the end logs' bark, up and down the run
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
}
// a stepped temple mound (U...:zig): stone tiers round its flanks, lighter on the uphill faces, the grand stair up the
// middle of its uphill face (treads and dark risers, gold rails at its sides), a paved top with an octagon in bronze,
// snow drifted in the corners. Colours from RT (48_town_rt_0.js, its palette theme) when loaded
function zigPaint(q, s, lat, u, out) {
  const P = typeof RT !== 'undefined' ? RT : { stone: [0xd6d4d2, 0xc8c6c6, 0xe2e0dc], stoneB: [0xb4b0b2, 0xa8a4a8], stoneD: 0x8a8690, bronze: [0xb67c3a, 0xa46e32, 0xc68c48], verd: [0x56b09c, 0x4a9e8c, 0x64c0aa] };
  const ds = s - q.s, dl = lat - q.lat, R = q.r / 2, rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  let c;
  const stair = ds < 0 && Math.abs(dl) < R * 0.32 && u > 0.28;
  if (stair) {
    if (Math.abs(Math.abs(dl) - R * 0.32) < 2.5) c = rgb(P.bronze[0]); // the stair's gold rails
    else { const t = ((ds % 6) + 6) % 6; c = t < 1.4 ? rgb(P.stoneD) : rgb(P.stone[(Math.floor(ds / 6) & 1) ? 0 : 2]); if (t > 4.6) c = c.map(x => x * 0.88); }
  } else if (u < 0.3) { // the top: big flags, an octagon inlay in the middle
    const oct = Math.max(Math.abs(ds), Math.abs(dl), (Math.abs(ds) + Math.abs(dl)) / 1.42);
    if (oct < R * 0.2) c = oct > R * 0.17 ? rgb(P.bronze[1]) : rgb(P.verd[((ds / 5 | 0) + (dl / 5 | 0)) & 1 ? 0 : 2]);
    else if (((ds % 16) + 16) % 16 < 1 || ((dl % 16) + 16) % 16 < 1) c = rgb(P.stoneB[0]);
    else c = rgb(P.stone[(Math.floor(ds / 16) * 3 + Math.floor(dl / 16)) & 1 ? 1 : 2]);
  } else { // the flanks: tiers, each a band with a dark lip, shaded by which way it faces
    const tier = Math.floor((u - 0.3) / 0.7 * 4), tt = ((u - 0.3) / 0.7 * 4) % 1;
    c = tt < 0.18 ? rgb(P.stoneD) : rgb(P.stone[tier % 3]);
    const face = Math.abs(ds) >= Math.abs(dl) ? (ds < 0 ? 1.08 : 0.72) : (dl > 0 ? 0.84 : 0.95);
    c = c.map(x => x * face * (0.86 + 0.14 * (1 - tier / 4)));
  }
  // snow drifted onto it: in the corners of the tiers and on the top's edges, never on the stair's treads
  const sn = vnoise(s * 0.07, lat * 0.07, 97) + hashf(Math.round(s / 3), Math.round(lat / 3), 98) * 0.25;
  if (!stair && sn > 0.78) c = [236, 240, 250];
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
}
// the fallen colossus (U...:giant), lying face up, feet uphill: two legs, a belted torso, arms along its sides, a
// bronze octagon helmet at the downhill end; stone shaded by its slope, snow in its hollows. u is 0 at the feet,
// 1 at the crown (moundZ). Colours from RT when loaded
function giantPaint(q, s, lat, t, out) {
  const P = typeof RT !== 'undefined' ? RT : { stone: [0xd6d4d2, 0xc8c6c6, 0xe2e0dc], stoneB: [0xb4b0b2, 0xa8a4a8], stoneD: 0x8a8690, carve: 0x6e6a78, bronze: [0xb67c3a, 0xa46e32, 0xc68c48], verd: [0x56b09c, 0x4a9e8c, 0x64c0aa] };
  const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], dl = lat - q.lat, W = q.r * 0.225, a = Math.abs(dl) / (W * giantW(t));
  let c;
  if (t > 0.78) { // the head and its helmet
    c = a > 0.8 ? rgb(P.bronze[0]) : t > 0.9 ? (a > 0.5 ? rgb(P.bronze[1]) : rgb(P.verd[((s / 4 | 0) + (lat / 4 | 0)) & 1 ? 0 : 2])) : rgb(P.stone[2]);
    if (t > 0.8 && t < 0.88 && a < 0.14) c = rgb(P.carve); // the face's nose ridge
    if (Math.abs(t - 0.84) < 0.012 && a > 0.22 && a < 0.5) c = rgb(P.carve); // its closed eyes
  } else if (t > 0.7) c = rgb(P.stone[1]); // the neck and collar
  else if (a > 0.7 && t > 0.4) c = Math.abs(a - 0.7) < 0.05 ? rgb(P.stoneD) : rgb(P.stone[0]).map(x => x * 0.9); // the arms along its sides
  else if (t < 0.36) { if (a < 0.08) c = rgb(P.stoneD); else c = rgb(P.stone[2]); } // the legs, split down the middle
  else c = Math.abs(t - 0.4) < 0.025 ? rgb(P.bronze[1]) : rgb(P.stone[(Math.floor(t * 30) & 1) ? 0 : 2]); // the torso, its carved ribs and the belt
  if (!c) return;
  if (t < 0.06) c = rgb(P.carve); // the soles of its feet
  const shade = a > 0.9 ? 0.55 : a > 0.8 ? 0.75 : a > 0.6 ? 0.9 : 1; c = c.map(x => x * shade * (0.9 + 0.12 * Math.min(1, t / 0.6)));
  const sn = vnoise(s * 0.16, lat * 0.16, 99) + hashf(Math.round(s / 3), Math.round(lat / 3), 100) * 0.3;
  if (sn > 0.9 && t < 0.78) c = [236, 240, 250];
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
}
function chunkKey(cx, cy) { return cx * 65536 + cy; }
const _col = new Float32Array(3);
// paint only, for a course marked wide: locateAny gives up about 300 from the line, and a desktop window shows twice that
function locateWide(C, x, y) {
  const q = locateAny(C, x, y); if (q.i >= 0 && Math.abs(q.lat) < 250) return q;
  let best = 0, bd = Infinity;
  const near = (a, b, st) => { for (let i = a; i < b; i += st) { const dx = x - C.x[i], dy = y - C.y[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } };
  near(0, C.n, 8); near(Math.max(0, best - 8), Math.min(C.n, best + 9), 1);
  return fillQ(C, best, x, y);
}
function chunkMake(cx, cy) { const cv = makeCanvas(CS, CS); return { cv, ctx: cv.getContext('2d'), x0: cx * CS, y0: cy * CS, used: V.frame, job: null }; }
function paintChunk(G, cx, cy) { return chunkJob(G, cx, cy).run(Infinity); }
// a patch painted a few rows at a time: run(until) paints until that moment (performance.now()) and returns the finished
// patch, or null if there is more to do. The game never paints a whole one in a frame: that is what used to drop frames
function chunkJob(G, cx, cy) {
  const C = G.C, seed = C.def.seed, d = new Uint8ClampedArray(CS * CS * 4);
  const x0 = cx * CS, y0 = cy * CS, gn = CS / GRID + 1;
  // course coordinates on a coarse grid, interpolated per pixel
  const gs = new Float32Array(gn * gn), gl = new Float32Array(gn * gn);
  let anyNear = false;
  for (let gy = 0; gy < gn; gy++) for (let gx = 0; gx < gn; gx++) {
    const q = C.def.wide ? locateWide(C, x0 + gx * GRID, y0 + gy * GRID) : locateAny(C, x0 + gx * GRID, y0 + gy * GRID), k = gy * gn + gx;
    if (q.i < 0) { gs[k] = -1e4; gl[k] = 1e4; } else { gs[k] = q.s; gl[k] = q.lat; anyNear = true; }
  }
  const isl = C.F.island, gates = C.F.gate, drops = C.F.drop, RM = roomsOf(C);
  // only chunks near raised terrain need the (slower) lifted lookup
  let anyT = false;
  if (anyNear) for (let k = 0; k < gn * gn && !anyT; k++) {
    if (gs[k] < -1e3) continue;
    const i = clamp(Math.round(gs[k] / STEP), 0, C.n - 1);
    for (let j = Math.max(0, i - 40); j <= Math.min(C.n - 1, i + 40); j += 4) if (C.gz[j] || C.xa[j] || C.dk[j * 2] || C.dk[j * 2 + 1] || (C.mk && C.mk[j])) { anyT = true; break; }
  }
  let py = 0, ch = null;
  // q: paint every q-th pixel as a q x q block
  const rows = (until, q) => {
  for (; py < CS; py += q) {
    if (!(py & 3) && performance.now() >= until) return false;
    const fy = py / GRID, iy = Math.min(gn - 2, fy | 0), ty = fy - iy;
    for (let px = 0; px < CS; px += q) {
      const fx = px / GRID, ix = Math.min(gn - 2, fx | 0), tx = fx - ix;
      const k00 = iy * gn + ix, k10 = k00 + 1, k01 = k00 + gn, k11 = k01 + 1;
      const wx = x0 + px, wy = y0 + py;
      let s, lat;
      if (gs[k00] < -1e3 || gs[k10] < -1e3 || gs[k01] < -1e3 || gs[k11] < -1e3 || Math.abs(gs[k00] - gs[k11]) > 200) { s = 0; lat = 1e4; }
      else {
        s = (gs[k00] * (1 - tx) + gs[k10] * tx) * (1 - ty) + (gs[k01] * (1 - tx) + gs[k11] * tx) * ty;
        lat = (gl[k00] * (1 - tx) + gl[k10] * tx) * (1 - ty) + (gl[k01] * (1 - tx) + gl[k11] * tx) * ty;
      }
      let i = clamp(Math.round(s / STEP), 0, C.n - 1);
      // raised terrain: paint the snow that is lifted onto this pixel, shaded by its slope
      let tz = 0, xsl = 0, shade = 1, lipLine = 0, lipA = 1, dropShade = 0, nx = wx, ny = wy;
      if (anyT && lat < 1e3) {
        const s0 = s, u = liftedSource(C, s, lat), ds = u - s0;
        s = u; i = clamp(Math.round(s / STEP), 0, C.n - 1);
        nx = wx + Math.cos(C.a[i]) * ds; ny = wy + Math.sin(C.a[i]) * ds;
        const X = crossAt(C, i, lat); tz = X.z; xsl = X.sl;
        if (xsl) {
          // snow is near white, so slopes read by darkening: a little for any tilt, more for the
          // side facing away from the light (low sun from the left of the run)
          const nl = xsl / Math.sqrt(1 + xsl * xsl);
          shade = 1 - 0.12 * Math.abs(nl) - 0.28 * Math.max(0, nl);
        }
        // the top edge of a wall
        const hw = C.hw[i], al = Math.abs(lat);
        if (C.xa[i] && (C.xk[i] === XK_WALL || C.xk[i] === XK_PIPE) && lipAt(C, i, lat < 0 ? -1 : 1) > 6 && al > hw - 3 && al < hw + 1.5) lipLine = 1;
        // drops: a bright lip on the plateau edge, and the cliff's shadow on the snow below it
        for (let j = 0; j < drops.length; j++) {
          // the lip sits on the last plateau sample (d.e); the cliff face below it is one STEP long
          // a partial cliff is a cliff across its span and its ride-around ramp elsewhere
          const d = drops[j], pw = d.part ? dropW(d, lat) : 1, L = pw < 0.5 ? d.Lr : d.L, e0 = s - dropE(d, lat), e = L ? s - d.s : e0 - STEP;
          // the line marks the run: it fades out past the piste edge instead of crossing the backcountry.
          // A cliff gets a broad bright lip over a dark rim, and a hard shadow at its foot
          if (!L && e0 > -6 && e0 <= 0.01 && al < hw + 16) { lipLine = e0 > -2.2 ? 2 : 1; lipA = clamp((hw + 16 - al) / 12, 0, 1) * clamp((pw - 0.5) * 3, 0, 1); }
          // (the first liftS(h) past the lip is hidden under the overhanging top, so the shadow runs past it)
          else if (!L && e >= 0 && e < liftS(d.h) + d.h * 1.8) dropShade = Math.max(dropShade, (e < liftS(d.h) + d.h * 0.6 ? 1.8 : 1.8 * (1 - (e - liftS(d.h) - d.h * 0.6) / (d.h * 1.2))) * clamp((pw - 0.3) * 2, 0, 1));
          // a ride-around ramp is long and gentle: a soft swell of shade, not a slab with a hard top edge
          else if (L && d.part) { if (e > 0 && e < L) dropShade = Math.max(dropShade, 0.45 * Math.sin(Math.PI * e / L)); }
          else if (e >= 0 && e < L + d.h * 1.4) dropShade = Math.max(dropShade, 1 - Math.max(0, e - L) / (d.h * 1.4));
          if (L && e > -L * 0.15 && e < L) shade *= 1 - 0.18 * Math.sin(Math.PI * clamp(e / L, 0, 1));
        }
      }
      const n1 = vnoise(nx * 0.045, ny * 0.045, seed), R = RM && lat < 1e3 ? roomPaintAt(C, s, lat) : null;
      let r, g, b;
      // a room's own ground that hides everything under it (a plateau), well clear of the run: nothing else to work out
      if (R && R.paint && R.paint.cover && Math.abs(lat) > C.hw[i] + 8 && R.paint.cover(s - R.s0, lat, _cs)) { r = _cs[0]; g = _cs[1]; b = _cs[2]; }
      else {
      const n2 = vnoise(nx * 0.011, ny * 0.011, seed + 7);
      let dEdge = Math.abs(lat) - C.hw[i] - (n1 - 0.5) * 10;
      // secret lanes are groomed snow out past the edge
      for (let j = 0; j < C.F.secret.length; j++) {
        const L = C.F.secret[j];
        if (s < L.s0 || s > L.s1) continue;
        const dl = Math.abs(lat - secretLat(L, s)) - L.hw - (n1 - 0.5) * 8;
        if (dl < dEdge) dEdge = dl;
      }
      // tree islands are off-piste in the middle of the run
      for (let j = 0; j < isl.length; j++) {
        const I = isl[j];
        if (s < I.s0 || s > I.s1) continue;
        const kk = 1 - Math.pow(Math.abs((s - I.s0) / (I.s1 - I.s0) * 2 - 1), 4);
        const di = I.hw * kk - Math.abs(lat - I.lat) + (n1 - 0.5) * 10;
        if (di > dEdge) dEdge = di;
      }
      if (dEdge > 0) {
        // powder: soft blue hollows and bright crests
        const f = 0.9 + n2 * 0.1 + n1 * 0.06;
        r = 238 * f; g = 244 * f; b = 252 * Math.min(1.04, f + 0.04);
        if (dEdge < 7) { const t = 1 - dEdge / 7; r -= 14 * t; g -= 10 * t; b -= 4 * t; } // a groomer's berm along the edge
        _cs[0] = r; _cs[1] = g; _cs[2] = b; cueOffPiste(C, s, lat, i, dEdge, wx, wy, _cs, seed, dropShade); r = _cs[0]; g = _cs[1]; b = _cs[2];
      } else {
        // the surface (pack, powder, ice blended at their borders) and the readability cues (58_cues)
        const cs = cueSurface(C, s, lat, i, n1, n2, seed);
        cueOverlay(C, s, lat, i, cs, n1);
        r = cs[0]; g = cs[1]; b = cs[2];
        // rollers: the face toward the rider catches light, the back falls into shade
        const i2 = Math.min(C.n - 1, i + 1), sl = (C.rz[i2] - C.rz[i]) / STEP;
        if (sl) { const f = 1 + sl * 1.6; r *= f; g *= f; b *= Math.min(f * 1.04, 1.25); }

        // start, gates and finish painted across the run
        const near = (gsS) => Math.abs(s - gsS) < 3;
        if (near(C.startS)) { r = 79; g = 216; b = 255; }
        else if (Math.abs(s - C.finishS) < 6) { const ck = ((Math.floor(lat / 6) + Math.floor((s - C.finishS) / 6)) & 1); r = g = b = ck ? 30 : 245; }
        else if (s > C.finishS + 6) {
          // the finish corral is freshly groomed: corduroy down the run, in groomer-width passes
          const u = lat + 600, f = (Math.floor(u / 3) & 1 ? 0.94 : 1) * ((u % 42) < 2 ? 0.92 : 1);
          r *= f; g *= f; b *= Math.min(1, f + 0.03);
        }
        else for (let j = 0; j < gates.length; j++) if (near(gates[j].s) && (Math.floor(lat / 8) & 1)) { r = 255; g = 61; b = 127; }
        if (dEdge > -3 && !lipLine) { r -= 30; g -= 26; b -= 10; } // packed edge line
      }
      // rooms: each stretch's own ground tint and pattern (47_rooms.js)
      if (R) { _cs[0] = r; _cs[1] = g; _cs[2] = b; roomPaint(C, R, s, lat, dEdge <= 0, C.hw[i], _cs, i); r = _cs[0]; g = _cs[1]; b = _cs[2]; }
      }
      // spoil mounds (U): crushed rock and rust under a skin of snow, the crest worn bare, lit from up the run
      if (C.mb && lat < 1e3) { const mz = moundZ(C, s, lat); if (mz > 0.05) { _cs[0] = r; _cs[1] = g; _cs[2] = b; moundPaint(C, s, lat, mz, n1, _cs); r = _cs[0]; g = _cs[1]; b = _cs[2]; } }
      // a crevasse: an icy lip, then blue going to black down the slot
      if (C.F.crack.length) {
        const ck = crackAt(C, s, lat);
        const LK = crackLook(C);
        const wq = ck ? holeWater(C, ck) : null;
        if (wq) { const u = crackAt.u, e = crackAt.e; waterPaint(ck, wq, u * ck.w, (1 - u) * ck.w, e, s, lat, n1, _col); r = _col[0]; g = _col[1]; b = _col[2]; }
        else if (ck) { crackPaint(ck, crackAt.u, crackAt.e, lat, n1, _col, LK); r = _col[0]; g = _col[1]; b = _col[2]; }
        else if (LK) {
          // a sprayed hazard line on the snow just above the lip, dashed across the run
          for (let j = 0; j < C.F.crack.length; j++) {
            const c = C.F.crack[j];
            if (lat <= c.l0 - 4 || lat >= c.l1 + 4 || !(Math.floor(lat / 7) & 1) || !crackNear(c, s, lat, -10, -7)) continue;
            const d = crackEdge(c, lat) - s;
            if (d > 7 && d < 10) { r = 255; g = 92; b = 40; }
          }
        }
      }
      // canyons, pits and ledges (61_depth.js): see-through down to the depth layer, snow caps on the lips, plank bridges
      let al = 255;
      if ((C.holes || depthInit(C)).length && lat < 1e3) { const k = depthPaint(C, s, lat, n1, _col); if (k > 0) { r = _col[0]; g = _col[1]; b = _col[2]; } else if (k === 0) r = g = b = 0; if (k >= 0) al = k; }
      if (shade !== 1) { r *= shade; g *= shade; b *= Math.min(1.08, shade + 0.04); }
      if (dropShade) { const t = 0.32 * dropShade; r *= 1 - t; g *= 1 - t * 0.85; b *= 1 - t * 0.45; }
      if (lipLine === 1) { r += (80 - r) * lipA; g += (200 - g) * lipA; b += (255 - b) * lipA; } else if (lipLine === 2) { r += (40 - r) * lipA; g += (52 - g) * lipA; b += (84 - b) * lipA; }
      const p = (py * CS + px) * 4;
      d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = al;
      if (q > 1) for (let m = 0; m < q; m++) for (let o = 0; o < q; o++) { const e = p + (m * CS + o) * 4; d[e] = d[p]; d[e + 1] = d[p + 1]; d[e + 2] = d[p + 2]; d[e + 3] = al; }
    }
  }
  return true;
  };
  const put = () => { ch = ch || chunkMake(cx, cy); ch.ctx.putImageData(new ImageData(d, CS, CS), 0, 0); return ch; };
  const J = { C, cx, cy };
  // q is settled when a pass starts; J.q is how sharp the patch is so far (0 nothing yet, then 4, 2 and 1 px blocks)
  let pass = 1; J.q = 0;
  J.run = (until, q = 1) => { if (!py) pass = q; if (!rows(until, pass)) return null; py = 0; J.q = pass; put().job = pass > 1 ? J : null; return ch; };
  // a sixteenth of the work: the patch in 4 px blocks, to stand in until run() has finished the same patch
  J.rough = () => { py = 0; rows(Infinity, 4); py = 0; J.q = 4; put().job = J; return ch; };
  // the whole patch as bare pixels, no canvas: how the worker paints (64_paint_worker.js)
  J.pixels = (q = 1) => { py = 0; rows(Infinity, q); return d; }; // q > 1: q x q blocks (tools/course-map.js)
  return J;
}
function getChunk(G, cx, cy) {
  const k = chunkKey(cx, cy);
  let ch = G.chunks.get(k);
  if (!ch) { ch = paintChunk(G, cx, cy); G.chunks.set(k, ch); }
  return ch;
}
// Paint the ground on this thread, within a time limit: for when the worker can't (64_paint_worker.js).
// show: the patches on screen; ahead: those about to be, nearest first. Ground is
// painted before it comes into view. Where that falls behind (a start, a jump, a slow phone) a patch on screen gets a
// rough version at once and is finished after, the roughest and then the nearest first, by way of a halfway one if there
// are many: never a hole, never a frame spent on one patch. A patch once begun is finished, whatever is nearest by then
const CHUNK_MS = 3, CHUNK_AHEAD = 260; // per frame; how far past the top of the screen to paint
function paintAhead(G, show, ahead) {
  const t0 = performance.now(), key = (p) => chunkKey(p.cx, p.cy), jobAt = (p) => G.job && G.job.C === G.C && G.job.cx === p.cx && G.job.cy === p.cy ? G.job : chunkJob(G, p.cx, p.cy);
  show.sort((p, q) => p.d - q.d); ahead.sort((p, q) => p.d - q.d);
  let behind = 0;
  const rough = (p) => { const J = jobAt(p); if (J === G.job) G.job = null; G.chunks.set(key(p), J.rough()); };
  for (const p of show) {
    const ch = G.chunks.get(key(p));
    if (!ch) { if (performance.now() - t0 > 24) break; rough(p); behind++; } else if (ch.job) behind++;
  }
  const until = performance.now() + (behind ? CHUNK_MS * 1.6 : CHUNK_MS);
  if (behind) {
    // a whole row comes into view at once: have its rough versions ready, one a frame
    const next = ahead.find(p => !G.chunks.has(key(p))); if (next) rough(next);
    const L = show.map(p => G.chunks.get(key(p))).filter(ch => ch && ch.job).map(ch => ch.job);
    L.sort((a, b) => (b === G.fine) - (a === G.fine) || b.q - a.q); // a stable sort: nearest first within each
    for (const J of L) while (J.q > 1) { G.fine = J; if (!J.run(until, J.q > 2 && behind > 8 ? 2 : 1)) return; G.fine = null; if (J.q > 1) break; }
    if (L.some(J => J.q > 1)) return;
  }
  for (const p of ahead) {
    const had = G.chunks.get(key(p));
    if (had && !had.job) continue;
    if (performance.now() >= until) return;
    if (had) { if (!had.job.run(until)) return; continue; }
    const J = G.job = jobAt(p), ch = J.run(until);
    if (!ch) return;
    G.chunks.set(key(p), ch); G.job = null;
  }
}
function trimChunks(G, max) {
  if (G.chunks.size <= max) return;
  const arr = [...G.chunks.entries()].sort((a, b) => a[1].used - b[1].used);
  for (let i = 0; i < arr.length - max; i++) { arr[i][1].cv.width = 0; G.chunks.delete(arr[i][0]); }
}
// board tracks cut into the painted snow
function stampTrack(G, x, y, a, w, alpha, tz) {
  if (tz) { const ta = G.C.a[G.run.rider.i], d = liftS(tz); x += Math.cos(ta) * d; y += Math.sin(ta) * d; }
  const ch = G.chunks.get(chunkKey(Math.floor(x / CS), Math.floor(y / CS)));
  if (!ch) return;
  const c = ch.ctx, lx = x - ch.x0, ly = y - ch.y0;
  c.fillStyle = 'rgba(120,150,190,' + alpha + ')';
  const nx = -Math.sin(a) * w, ny = Math.cos(a) * w;
  c.fillRect(Math.round(lx + nx), Math.round(ly + ny), 1, 1);
  c.fillRect(Math.round(lx - nx), Math.round(ly - ny), 1, 1);
}

// ----- glow for night -----
let _glow = null;
function glowSprite() {
  if (_glow) return _glow;
  _glow = makeCanvas(64, 64); const x = _glow.getContext('2d', { willReadFrequently: true });
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,240,220,1)'); g.addColorStop(0.5, 'rgba(255,220,190,0.45)'); g.addColorStop(1, 'rgba(255,200,170,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return _glow;
}

// ----- falling snow and speed lines, in screen space -----
const FX = { n: 140, x: new Float32Array(140), y: new Float32Array(140), s: new Float32Array(140), lines: [] };
for (let i = 0; i < FX.n; i++) { FX.x[i] = Math.random() * 2000; FX.y[i] = Math.random() * 2000; FX.s[i] = 0.5 + Math.random(); }
function drawWeather(ctx, amount, dt, drift) {
  if (!amount) return;
  const W = V.W, H = V.H, n = (FX.n * amount) | 0;
  const wind = WIND.on && WIND.C, inv = 1 / (cam.a * cam.d - cam.b * cam.c);
  for (let i = 0; i < n; i++) {
    if (wind) {
      // each flake rides the shared wind where it is (57_wind.js): gusts sweep through, the stomp ring blows them out
      const x0 = ((FX.x[i] % W) + W) % W - cam.e, y0 = ((FX.y[i] % H) + H) % H - cam.f;
      windAt((cam.d * x0 - cam.c * y0) * inv, (cam.a * y0 - cam.b * x0) * inv);
      FX.x[i] += (cam.a * WIND.u + cam.c * WIND.v) * 0.9 * dt + drift.x * FX.s[i]; FX.y[i] += (30 * FX.s[i] + (cam.b * WIND.u + cam.d * WIND.v) * 0.9) * dt + drift.y * FX.s[i];
    } else { FX.x[i] += (Math.sin(V.frame * 0.01 + i) * 10) * dt + drift.x * FX.s[i]; FX.y[i] += 30 * FX.s[i] * dt + drift.y * FX.s[i]; }
    const x = ((FX.x[i] % W) + W) % W, y = ((FX.y[i] % H) + H) % H;
    ctx.fillStyle = FX.s[i] > 1.1 ? 'rgba(255,255,255,0.95)' : 'rgba(235,242,250,0.7)';
    const s = FX.s[i] > 1.25 ? 2 : 1; ctx.fillRect(x | 0, y | 0, s, s);
  }
}
function drawSpeedLines(ctx, strength, boost, dt) {
  if (strength <= 0) return;
  const W = V.W, H = V.H;
  while (FX.lines.length < 40) FX.lines.push({ x: Math.random(), y: Math.random(), l: 0.5 + Math.random() });
  ctx.lineWidth = 1;
  for (const L of FX.lines) {
    L.y += 2.2 * (dt || 1 / 60) * L.l * (1 + strength * 2); // per second, not per frame (was 0.05 a frame: 2x faster on a 120 Hz phone)
    if (L.y > 1.2) { L.y = -0.2; L.x = Math.random(); }
    const x = L.x * W, y = L.y * H;
    // keep the middle clear: lines live near the sides
    const edge = Math.abs(L.x - 0.5) * 2;
    if (edge < 0.45) continue;
    ctx.globalAlpha = strength * (edge - 0.45) * 1.6;
    ctx.strokeStyle = boost ? (L.l > 1 ? '#ff3d7f' : '#4fd8ff') : '#ffffff';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 30 * L.l * strength + 6); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// early tells: kickers and rails just past the top of the screen get a pixel chevron on the top edge,
// in their colour (signal red = air, lemon = rail), brighter as they come closer. So you see the next feature ~1 s early.
const TELL_PX = [[0, 0], [1, 1], [2, 2], [3, 1], [4, 0], [0, 1], [1, 2], [2, 3], [3, 2], [4, 1]];
// corner cuts (A): the flight from the kicker's lip to the landing deck, as signal red dashes in the air over a dashed
// shadow on the snow, so the shortcut reads as a line you can take (the language of the run-in arrows)
function drawGapLines(ctx, G) {
  const C = G.C;
  for (const g of C.F.gap) {
    const k = g.k, ax = k.x + k.cs * k.k.L, ay = k.y + k.sn * k.k.L, az = k.z0 + k.k.H;
    const B = trackPoint(C, g.ls + g.len * 0.35, g.lat), bz = terrainSL(C, g.ls + g.len * 0.35, g.lat);
    const d = Math.hypot(B.x - ax, B.y - ay), peak = d * 0.16, n = Math.max(8, Math.round(d / 18));
    const sx0 = scrX(ax, ay), sy0 = scrY(ax, ay), sx1 = scrX(B.x, B.y), sy1 = scrY(B.x, B.y);
    if (Math.max(sx0, sx1) < -40 || Math.min(sx0, sx1) > V.W + 40 || Math.max(sy0, sy1) < -200 || Math.min(sy0, sy1) > V.H + 40) continue;
    for (let j = 1; j < n; j++) {
      const t = j / n, x = ax + (B.x - ax) * t, y = ay + (B.y - ay) * t;
      const gz = terrainAt(C, x, y), z = az + (bz - az) * t + 4 * peak * t * (1 - t);
      const sx = Math.round(scrX(x, y)), sy = Math.round(scrY(x, y));
      if (j & 1) { ctx.fillStyle = 'rgba(52,60,96,0.35)'; ctx.fillRect(sx - 2, Math.round(sy - zLift(gz)) - 1, 4, 2); }
      const yy = Math.round(sy - zLift(z));
      ctx.fillStyle = '#2a2230'; ctx.fillRect(sx - 2, yy - 2, 4, 4);
      ctx.fillStyle = '#ff4a3d'; ctx.fillRect(sx - 1, yy - 1, 2, 2);
    }
  }
}
function drawTells(ctx, G, r) {
  const C = G.C, sp = Math.max(200, r.speed || 0), s0 = r.s || 0, s1 = s0 + sp * 2.4;
  const put = (s, lat, col) => {
    const P = trackPoint(C, s, lat), x = scrX(P.x, P.y), y = scrY(P.x, P.y);
    if (y > 4) return; // already on screen
    const ahead = clamp((-y) / (sp * 1.2 * SQ), 0, 1); // 0 = just above the edge, 1 = ~1.2 s away
    const cx = Math.round(clamp(x, 8, V.W - 12)), cy = 3 + Math.round((1 - ahead) * 3);
    ctx.globalAlpha = 0.95 - ahead * 0.6; ctx.fillStyle = '#1a1c2c';
    for (const [dx, dy] of TELL_PX) ctx.fillRect(cx + dx - 2 + 1, cy + dy + 1, 1, 1);
    ctx.fillStyle = col;
    for (const [dx, dy] of TELL_PX) ctx.fillRect(cx + dx - 2, cy + dy, 1, 1);
  };
  for (const k of C.F.kick) if (k.s > s0 && k.s < s1) put(k.s, k.lat, k.size >= 3 ? '#ff4a3d' : '#ff7a5c');
  for (const q of C.F.rail) if (q.s > s0 && q.s < s1) put(q.s, q.lat, '#ffe14d');
  ctx.globalAlpha = 1;
}

// ----- the rider -----
function riderPose(r) {
  if (r.bail > 0) return 'bail';
  if (r.rail) return 'grind';
  if (r.air) return r.grab >= 0 ? 'grab' + r.grab : 'air';
  if (r.load > 0.15) return 'crouch';
  if (r.tuck) return 'tuck';
  // the model is turned 180 when riding switch, so its lean mirrors
  if (r.steer < -0.3) return r.sw ? 'carveR' : 'carveL';
  if (r.steer > 0.3) return r.sw ? 'carveL' : 'carveR';
  return 'ride';
}
// h = height above the ground: the rider grows as they rise so height and rotation read from above
const airScale = h => 1 + 0.45 * (1 - Math.exp(-Math.max(0, h) / 70));
function drawRider(ctx, look, x, y, z, a, flip, pose, alpha, outline, h, scl) {
  const m = riderModel(look, pose);
  const sx = scrX(x, y), sy = scrY(x, y) - zLift(z);
  const fl = Math.cos(flip), pitch = Math.sin(flip) * 0.9;
  ctx.globalAlpha = alpha;
  const sq = look === 'player' ? (cam.squash || 0) : 0; // landing squash: the stack compresses and widens
  drawStackLive(ctx, m, sx, sy, a + cam.phi, { spread: fl * (1 - 0.45 * sq), pitch, scale: airScale(h) * (scl || 1) * (1 + 0.12 * sq), outline });
  ctx.globalAlpha = 1;
}

// ----- the frame -----
const _ord = [], _key = new Float32Array(8192), _dx = new Float32Array(8192), _dy = new Float32Array(8192), _item = [];
function renderFrame(G, dt) {
  const ctx = V.ctx, W = V.W, H = V.H, world = G.W, run = G.run, r = run.rider, tod = roomTod(G, TOD[G.C.def.tod]);
  V.frame++;
  camMatrix();
  if (WIND.on) windTick(G, dt); // the shared wind's sources for this frame (57_wind.js)
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#eef4fb'; ctx.fillRect(0, 0, W, H);
  // --- what lies below the ground: canyon floors and walls, seen through holes in the ground (61_depth.js) ---
  if (G.C.holes === undefined) depthInit(G.C);
  if (G.C.holes.length && DEPTH.on) drawDepth(G, ctx, tod);
  if (DEPTH.on && (G.C.holes.length || G.C.reliefs.length)) depthFx(G, dt); // spindrift off tops and lips
  // --- ground ---
  const cyS = (H / 2 - V.ay) / SQ;
  const wcx = cam.x + cam.sn * cyS, wcy = cam.y + cam.cs * cyS;
  const vr = Math.hypot(W / 2, H / 2 / SQ) + 4;
  const va = vr + (G.chunkBudget ? 0 : CHUNK_AHEAD / SQ); // tools set chunkBudget: whole patches, only what is on screen
  const c0x = Math.floor((wcx - va) / CS), c1x = Math.floor((wcx + va) / CS), c0y = Math.floor((wcy - va) / CS), c1y = Math.floor((wcy + va) / CS);
  ctx.setTransform(cam.a, cam.b, cam.c, cam.d, cam.e, cam.f);
  let budget = G.chunkBudget || 0;
  const show = [], ahead = [];
  const half = CS / 2, cr = CS * 0.72;
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    const mx = cx * CS + half, my = cy * CS + half;
    const sx = scrX(mx, my), sy = scrY(mx, my);
    const on = sx >= -cr && sx <= W + cr && sy >= -cr && sy <= H + cr;
    if (!on && (budget || sx < -cr - 60 || sx > W + cr + 60 || sy < -cr - CHUNK_AHEAD || sy > H + cr)) continue;
    (on ? show : ahead).push({ cx, cy, d: on ? Math.abs(sy - V.ay * 0.7) : -sy });
    if (budget && !G.chunks.has(chunkKey(cx, cy))) { budget--; getChunk(G, cx, cy); }
  }
  if (!G.chunkBudget && !paintAway(G, show, ahead)) paintAhead(G, show, ahead); // on the worker if there is one
  // each patch drawn one unit bigger, so it overlaps the next: drawn turned with the camera, patches that only met edge to edge
  // left hairline seams between them (pale diagonal lines across the snow)
  for (const p of show) { const ch = G.chunks.get(chunkKey(p.cx, p.cy)); if (ch) { ch.used = V.frame; ctx.drawImage(ch.cv, ch.x0, ch.y0, CS + 1, CS + 1); } }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if ((V.frame & 127) === 0) trimChunks(G, 220);
  // overpasses stand up off the ground: shadow, walls, deck and railings, under the sprites
  if (G.C.over.length) drawOverpasses(G, r, G.ghostPos, 0);
  // --- gather sprites ---
  const gx0 = Math.max(0, Math.floor((wcx - vr - 60) / WG) - world.gx0), gx1 = Math.min(world.gw - 1, Math.floor((wcx + vr + 60) / WG) - world.gx0);
  const gy0 = Math.max(0, Math.floor((wcy - vr - 60) / WG) - world.gy0), gy1 = Math.min(world.gh - 1, Math.floor((wcy + vr + 60) / WG) - world.gy0);
  let n = 0;
  const ox = world.ox, oy = world.oy, om = world.om, ofl = world.ofl, models = world.models;
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const c = gy * world.gw + gx;
    for (let j = world.gstart[c]; j < world.gstart[c + 1]; j++) {
      const o = world.gitems[j];
      if (ofl[o] & OB_GONE) continue;
      const sx = scrX(ox[o], oy[o]), sy0 = scrY(ox[o], oy[o]), sy = sy0 - zLift(world.oz[o]);
      const b = models[om[o]].bake;
      if (sx < -b.ax || sx > W + b.ax || sy < -20 - world.oz0[o] || sy > H + b.ay) continue;
      if (n >= 7000) break;
      // kickers and rails are low and long: sort them by their near end so the rider stands on them;
      // banners (OB_HANG) and overhead decor (OB_OVER: finish arch, gantries) hang over the rider; lift ropes in the sky (OB_SKY) over everything. Sorting uses the unlifted foot so raised ground keeps its order
      _item[n] = o; _dx[n] = sx; _dy[n] = sy; _key[n] = sy0 + (ofl[o] & OB_OVER ? 60 : ofl[o] & OB_NOCOL ? -40 : 0) + (ofl[o] & OB_HANG ? 40 : 0) + (ofl[o] & OB_SKY ? 1e5 : 0); _ord[n] = n; n++;
    }
  }
  const nObj = n;
  const rsx = scrX(G.rx, G.ry), rsy = scrY(G.rx, G.ry);
  _item[n] = -1; _dx[n] = rsx; _dy[n] = rsy; _key[n] = rsy + 3 + (G.rz - G.rgz > 0.5 ? 40 : 0) + (G.rz - G.rgz > 30 ? 41 : 0); _ord[n] = n; n++;
  const gh = G.ghostPos;
  if (gh) { _item[n] = -2; _dx[n] = scrX(gh.x, gh.y); _dy[n] = scrY(gh.x, gh.y); _key[n] = _dy[n] + 3 + (gh.z - gh.gz > 0.5 ? 40 : 0); _ord[n] = n; n++; }
  // rivals (52_rivals.js): drawn like the player, in their own colours, between steps like the player
  const rvs = G.rivals, rvD = G.rvDraw || (G.rvDraw = []);
  if (rvs) for (let k = 0; k < rvs.length; k++) {
    const q = rvs[k].run.rider, al = G.af == null ? 1 : G.af, x = lerp(q.px, q.x, al), y = lerp(q.py, q.y, al), sx = scrX(x, y), sy = scrY(x, y);
    rvD[k] = null;
    if (sx < -60 || sx > W + 60 || sy < -90 || sy > H + 90) continue;
    const z = lerp(q.pz, q.z, al), gz = q.air || q.rail ? groundAt(G.C, x, y, q.i, q.kicks).z : z;
    rvD[k] = { x, y, z, gz, a: q.pa + angDiff(q.a, q.pa) * al, pose: riderPose(q), look: q.look, flip: q.flip, sx, sy };
    _item[n] = -4000 - k; _dx[n] = sx; _dy[n] = sy; _key[n] = sy + 3 + (z - gz > 0.5 ? 40 : 0) + (z - gz > 30 ? 41 : 0); _ord[n] = n; n++;
  }
  const kn = world.knocked;
  for (let i = 0; i < kn.length; i++) { const d = kn[i]; _item[n] = -3 - i; _dx[n] = scrX(d.x, d.y); _dy[n] = scrY(d.x, d.y); _key[n] = _dy[n]; _ord[n] = n; n++; }
  const mvs = world.movers, mvState = G.mvState || (G.mvState = []);
  for (let i = 0; i < mvs.length; i++) {
    const m = mvState[i] = moverAt(world.C, mvs[i], G.run.t), sx = scrX(m.x, m.y), sy = scrY(m.x, m.y);
    if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) continue;
    _item[n] = -5000 - i; _dx[n] = sx; _dy[n] = sy - zLift(terrainAt(world.C, m.x, m.y)); _key[n] = sy; _ord[n] = n; n++;
  }
  // lift cars: chairs and gondola cabins on their cables, placed from run time
  const cars = G.liftCars || (G.liftCars = []); cars.length = 0;
  for (const L of world.lifts) {
    const A = L.anchors;
    // crossing lines (38_props_over) bring their own span along the run and their own car placer
    const S = L.span || [A[0].ds, A[A.length - 1].ds];
    if (scrDist(G, world.C, L.s + S[0], L.s + S[1]) > 0) continue;
    const c0 = cars.length; (L.carsAt || liftCars)(L, G.run.t, cars);
    for (let j = c0; j < cars.length; j++) {
      const c = cars[j], P = trackPoint(world.C, clamp(L.s + c.ds, 0, world.C.len), L.lat + c.dl), sx = scrX(P.x, P.y), sy = scrY(P.x, P.y);
      if (sx < -40 || sx > W + 40 || sy < -80 || sy > H + 80) continue;
      c.m = models[L.mCar[c.k]]; c.a = P.a + (c.rot || 0); c.lift = zLift(terrainAt(world.C, P.x, P.y)) + c.z - L.hang;
      _item[n] = -9000 - j; _dx[n] = sx; _dy[n] = sy; _key[n] = sy + 40; _ord[n] = n; n++;
    }
  }
  // rock and ice with real height (tors, gorge walls: 61_depth.js), sorted by their front foot
  if (G.C.reliefs && G.C.reliefs.length) n = reliefItems(G, n);
  _ord.length = n;
  _ord.sort((p, q) => _key[p] - _key[q]);
  // --- shadows ---
  const sx2 = V.shx; sx2.setTransform(1, 0, 0, 1, 0, 0); sx2.clearRect(0, 0, W, H);
  for (let i = 0; i < nObj; i++) { const o = _item[i], h = world.oz0[o]; drawBakedShadow(sx2, models[om[o]], _dx[i] + h * SH_DX, _dy[i] + h * SH_DY, world.orot[o] + cam.phi); }
  if (G.C.reliefs && G.C.reliefs.length) reliefShadows(G, sx2);
  const pose = riderPose(r);
  // a fall into a crevasse (stepBail stops you in the slot): drop below the lip, shrink and fade out,
  // turning slowly, while the screen dips dark (the camera beat, below); then the respawn
  const fallP = r.bail > 0 && r.bailCrack ? clamp((1.25 - r.bail) / 0.85, 0, 1) : -1;
  const spinA = r.bail > 0 ? G.ra + (1.25 - r.bail) * (fallP >= 0 ? 2.5 : 9) : G.ra;
  const fallZ = fallP >= 0 ? G.rz - 34 * fallP * fallP : G.rz, fallK = fallP >= 0 ? 1 - 0.8 * fallP : 1, fallA = fallP >= 0 ? 1 - fallP * fallP : 1;
  // the rider's shadow stays on the ground (or on the kicker) under them: that is what sells the height
  // (over a canyon it falls on the floor far below, or out of sight under a lip: 61_depth.js)
  const dsh = G.C.holes && G.C.holes.length ? depthShadowAt(G) : null;
  if (fallP < 0.3 && dsh) { if (dsh.show) drawStackShadowLive(sx2, riderModel('player', pose), dsh.x, dsh.y, G.ra + cam.phi, 0, dsh.k * 0.85); }
  else if (fallP < 0.3) drawStackShadowLive(sx2, riderModel('player', pose), rsx, rsy - zLift(G.rgz), G.ra + cam.phi, 0, (1 - Math.min(0.3, (G.rz - G.rgz) / 500)) * fallK);
  if (rvs) for (const d of rvD) if (d) drawStackShadowLive(sx2, riderModel(d.look, d.pose), d.sx, d.sy - zLift(d.gz), d.a + cam.phi, 0, 1 - Math.min(0.3, (d.z - d.gz) / 500));
  ctx.globalAlpha = tod.shadow; ctx.drawImage(V.sh, 0, 0); ctx.globalAlpha = 1;
  if (WIND.on) drawSnakes(G, ctx); // snow snakes on the ground, under every sprite (57_wind.js)
  const zb = ZB.on; // per-pixel depth (66_zbuf.js): sprites composited with a depth test
  if (zb) zbBegin(W, H);
  if (SHOCK.list.length) drawShocks(G, ctx); // the stomp shockwave (62_fx.js): on the snow, under every sprite (with zb: depth-tested)
  // --- sprites back to front ---
  const tAnim = G.time * 4;
  G.beat = auBeat(G.time);
  const zS = zb ? { models, om, ofl, ox, oy, tAnim, world, fallA, fallP, fallZ, spinA, pose, gh, cars, mvs, mvState, rvD, kn, ctx, dt } : null;
  for (let q = 0; q < n; q++) {
    if (zb) { zbItem(G, null, _ord[q], zS); continue; }
    const i = _ord[q], o = _item[i];
    if (o >= 0) {
      let m = models[om[o]];
      if (ofl[o] & OB_FAN) {
        const dxw = ox[o] - G.rx, dyw = oy[o] - G.ry;
        if (dxw * dxw + dyw * dyw < 320 * 320 && ((tAnim + world.oph[o] * 0.05) & 1)) m = models[om[o] + 1] || m;
      }
      // speakers hop on the kick drum
      const hop = ofl[o] & OB_SPEAKER ? Math.round(G.beat.pulse * 3) : 0;
      // trees lean and pole flags turn in the shared wind (57_wind.js); everything else as baked
      if (!WIND.on || !windDraw(G, ctx, world, o, m, _dx[i], _dy[i] - world.oz0[o] - hop, world.orot[o] + cam.phi, dt)) drawBaked(ctx, m, _dx[i], _dy[i] - world.oz0[o] - hop, world.orot[o] + cam.phi);
      if (m.def && m.def.clock) drawClock(G, ctx, m, _dx[i], _dy[i] - world.oz0[o] - hop, world.orot[o] + cam.phi, 0, false); // live run time (65_clock.js)
    } else if (o === -1) {
      if (fallA > 0.02) drawRider(ctx, 'player', G.rx, G.ry, fallZ, spinA, G.rflip, pose, fallA, fallP < 0.5, fallP >= 0 ? 0 : G.rz - G.rgz, fallK);
    } else if (o === -2) {
      drawRider(ctx, 'ghost', gh.x, gh.y, gh.z, gh.a, gh.flip, gh.pose, 0.45, false, gh.z - gh.gz);
    } else if (o <= -20000) {
      drawRelief(G, ctx, G.C.reliefs[-20000 - o]);
    } else if (o <= -9000) {
      const c = cars[-9000 - o];
      drawBaked(ctx, c.m, _dx[i], _dy[i] - c.lift, c.a + cam.phi);
    } else if (o <= -5000) {
      const k = -5000 - o, mv = mvs[k], m = mvState[k], md = models[mv.mF[Math.round(m.b * (mv.mF.length - 1))]];
      drawBakedShadow(ctx, md, _dx[i] + 2, _dy[i] + 1, m.a + cam.phi);
      drawBaked(ctx, md, _dx[i], _dy[i], m.a + cam.phi);
    } else if (o <= -4000) {
      const d = rvD[-4000 - o];
      drawRider(ctx, d.look, d.x, d.y, d.z, d.a, d.flip, d.pose, 1, false, d.z - d.gz);
    } else {
      const d = kn[-3 - o];
      drawBaked(ctx, d.m, _dx[i], _dy[i] - d.z, d.rot + cam.phi);
    }
  }
  if (zb) { zbParticles(); zbEnd(ctx, G); drawParticles(ctx, true); } else
  drawParticles(ctx);
  if (G.C.caves) caveDrips(ctx, G); // icicles glinting and falling in an ice cave (63_cave.js)
  // overpasses: walls, parapets, and the deck redrawn over whoever is passing underneath
  if (G.C.over.length) drawOverpasses(G, r, gh, 1);
  // the rider shows faintly through trees in front
  if (fallP < 0 && !zb) drawRider(ctx, 'player', G.rx, G.ry, G.rz, spinA, G.rflip, pose, 0.28, false, G.rz - G.rgz);
  // --- light ---
  if (tod.amb) {
    // soft night light (59_light.js): the same sources drawn in headroom, soft-capped and dithered
    const soft = tod.lights && LIGHTFX.mode === 'soft';
    const lx = soft ? softLightBegin(tod.amb) : V.ltx;
    if (!soft) {
      lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over';
      lx.fillStyle = 'rgb(' + tod.amb.join(',') + ')'; lx.fillRect(0, 0, W, H);
    }
    if (tod.lights) {
      lx.globalCompositeOperation = 'lighter';
      const gs = glowSprite();
      if (!tod.roomLights || tod.baseLights) { lx.globalAlpha = 0.9 * LGAIN; lx.drawImage(gs, rsx - 90, rsy - zLift(G.rgz) - 70, 180, 130); }
      // the piste is floodlit: pools along the edges every so often (or each room's own coloured light)
      if (tod.roomLights) roomLights(lx, G, r);
      else for (let s = Math.floor((r.s - 400) / 260) * 260; s < r.s + 900; s += 260) {
        if (s < 0 || s > G.C.len) continue;
        for (const side of [-1, 1]) {
          const Pt = trackPoint(G.C, s, side * (G.C.hw[clamp(Math.round(s / STEP), 0, G.C.n - 1)] * 0.7));
          const px = scrX(Pt.x, Pt.y), py = scrY(Pt.x, Pt.y) - zLift(terrainSL(G.C, s, side * (G.C.hw[clamp(Math.round(s / STEP), 0, G.C.n - 1)] * 0.7)));
          if (px < -150 || px > W + 150 || py < -150 || py > H + 150) continue;
          lx.globalAlpha = 0.7 * LGAIN; lx.drawImage(gs, px - 110, py - 70, 220, 140);
        }
      }
      if (G.C.caves) caveLights(lx, G, r);
      lx.globalAlpha = 1;
    }
    if (soft) {
      if (tod.roomLights) { LGAIN = 1 / LENC; roomBloom(LF.blx, G, r); }
      softLightEnd(ctx);
    } else {
      ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(V.lt, 0, 0); ctx.globalCompositeOperation = 'source-over';
      if (tod.roomLights) roomBloom(ctx, G, r); // the lamps themselves glow (47_rooms.js)
    }
    if (G.C.caves) caveDraw(ctx, G, r); // the glacier roof over an ice cave, lit by the sky (63_cave.js)
  }
  if (typeof drawSmoke === 'function') drawSmoke(G, ctx, tod); // chimney smoke off lit houses, over the light (61_depth.js)
  // --- screen fx ---
  const sp = r.speed || 0;
  const qt = hudQuiet(); // the quiet screen: plain white lines at half strength, no pink wash
  if (FXLEVEL.v > 0) drawSpeedLines(ctx, (r.boosting ? 1 : Math.max(r.rail ? 0.85 : 0, clamp((sp - 380) / 160, 0, 0.7))) * FXLEVEL.v * (qt ? 0.5 : 1), r.boosting && !qt, dt); // rails always stream lines
  if (G.C.F.gap.length) drawGapLines(ctx, G);
  drawTells(ctx, G, r);
  const vx = cam.a * r.vx + cam.c * r.vy, vy = cam.b * r.vx + cam.d * r.vy;
  drawWeather(ctx, tod.snow, dt, { x: -vx * dt * 0.6, y: -vy * dt * 0.6 });
  // the crevasse camera beat: the screen closes in dark round the slot and opens again for the respawn
  if (fallP >= 0) {
    const d = Math.sin(Math.PI * Math.min(1, (1.25 - r.bail) / 1.2)), g = ctx.createRadialGradient(rsx, rsy, 10, rsx, rsy, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(12,16,34,0)'); g.addColorStop(0.35, 'rgba(12,16,34,' + (0.25 * d).toFixed(3) + ')'); g.addColorStop(1, 'rgba(12,16,34,' + (0.8 * d).toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (r.boosting && FXLEVEL.v > 0 && !qt) { ctx.fillStyle = 'rgba(255,61,127,' + (0.06 * FXLEVEL.v).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
}

// ----- overpasses (see findCrossings in 40_course.js) -----
// A bridge is drawn like a raised object: lifted straight up the screen by its height. (The chunk
// painter lifts raised ground along its own run, which at a crossing can run sideways on screen, so the
// deck is re-blitted from the chunks, shifted to sit straight up.) Pass 0, before the sprites: its
// shadow on the run below; the face toward the camera (a thin steel slab, under it a dark opening over
// the lower piste and concrete abutments beside it, icicles off the slab); the deck; expansion joints;
// railings on tangerine posts (solid). Pass 1, after the sprites and only while the player or ghost is
// under it: the same without the shadow, so the rider below goes under the deck and shows through faintly.
function ovEdge(C, o, lat, dz) { // screen points along the deck at lat, lifted dz px: x, y, u triples
  const out = [];
  for (let u = o.sU0 - 30; u <= o.sU1 + 30.01; u += 8) { const P = trackPoint(C, u, lat); out.push(scrX(P.x, P.y), scrY(P.x, P.y) - dz, u); }
  return out;
}
function ovPoly(ctx, A, B) { // A forward, then B backward
  ctx.beginPath(); ctx.moveTo(A[0], A[1]);
  for (let k = 3; k < A.length; k += 3) ctx.lineTo(A[k], A[k + 1]);
  for (let k = B.length - 3; k >= 0; k -= 3) ctx.lineTo(B[k], B[k + 1]);
  ctx.closePath();
}
// is a world point over the lower run's piste (searched near the crossing only)?
function ovOverLow(C, o, x, y) {
  let best = -1, bd = Infinity;
  const i0 = Math.max(0, Math.floor((o.sL0 - 200) / STEP)), i1 = Math.min(C.n - 1, Math.ceil((o.sL1 + 200) / STEP));
  for (let i = i0; i <= i1; i++) { const dx = x - C.x[i], dy = y - C.y[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
  const a = C.a[best], lat = -(x - C.x[best]) * Math.sin(a) + (y - C.y[best]) * Math.cos(a);
  return Math.abs(lat) < C.hw[best] + 4;
}
function drawOverpasses(G, r, gh, pass) {
  const C = G.C, ctx = V.ctx, W = V.W, H = V.H, tod = TOD[C.def.tod];
  for (const o of C.over) {
    const Pm = trackPoint(C, o.sU, 0), mx = scrX(Pm.x, Pm.y), my = scrY(Pm.x, Pm.y);
    if (mx < -500 || mx > W + 500 || my < -500 || my > H + 500) continue;
    const near = (q) => q && q.s != null && q.s > o.sL0 - 60 && q.s < o.sL1 + 60;
    if (pass === 1 && !near(r) && !near(gh)) continue;
    const iu = clamp(Math.round(o.sU / STEP), 0, C.n - 1), hw = C.hw[iu], ew = hw + o.pad;
    const lift = zLift(o.h), slab = 7;
    const L0 = ovEdge(C, o, -ew, 0), R0 = ovEdge(C, o, ew, 0), L1 = ovEdge(C, o, -ew, lift), R1 = ovEdge(C, o, ew, lift);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // its shadow on the snow below, thrown away from the low sun
    // (looking along the deck its near end is its own ramp: no gap, no shadow to see)
    const Pd = trackPoint(C, o.sU + 40, 0), along = Math.abs(scrY(Pd.x, Pd.y) - my) > Math.abs(scrX(Pd.x, Pd.y) - mx) * 1.2;
    if (pass === 0 && !along) {
      // only on the lower run's corridor: elsewhere the deck meets its own ramp and there is no gap
      const lo = (sd) => { const out = []; for (let u = o.sL0 - 80; u <= o.sL1 + 80.01; u += 16) { const i = clamp(Math.round(u / STEP), 0, C.n - 1), P = trackPoint(C, u, sd * (C.hw[i] + 24)); out.push(scrX(P.x, P.y), scrY(P.x, P.y), u); } return out; };
      ctx.save(); ovPoly(ctx, lo(-1), lo(1)); ctx.clip();
      ctx.translate(o.h * SH_DX * 1.3, o.h * SH_DY * 1.3);
      ctx.fillStyle = 'rgba(30,40,72,' + Math.min(0.4, tod.shadow * 1.2).toFixed(2) + ')';
      ovPoly(ctx, L0, R0); ctx.fill(); ctx.restore();
    }
    // the face toward the camera: the deck edge lying lower on the screen than the middle
    for (const [E0, sd] of [[L0, -1], [R0, 1]]) {
      const mid = (E0.length / 3 >> 1) * 3;
      if (E0[mid + 1] <= my) continue;
      for (let k = 0; k + 3 < E0.length; k += 3) {
        const x0 = E0[k], y0 = E0[k + 1], x1 = E0[k + 3], y1 = E0[k + 4];
        const Pw = trackPoint(C, (E0[k + 2] + E0[k + 5]) / 2, sd * ew), open = ovOverLow(C, o, Pw.x, Pw.y);
        // over the lower piste you look into the dark under the deck; beside it, a concrete abutment
        ctx.beginPath(); ctx.moveTo(x0, y0 - lift + slab); ctx.lineTo(x1 + 0.5, y1 - lift + slab); ctx.lineTo(x1 + 0.5, y1); ctx.lineTo(x0, y0); ctx.closePath();
        if (open) { const g = ctx.createLinearGradient(0, y0 - lift + slab, 0, y0); g.addColorStop(0, 'rgba(16,22,38,0.9)'); g.addColorStop(1, 'rgba(40,52,84,0.25)'); ctx.fillStyle = g; }
        else ctx.fillStyle = (k / 3) % 4 === 0 ? '#8e96a2' : '#a6adb8';
        ctx.fill();
        // the slab: dark steel over the abutments; over the opening a violet and lemon chevron board
        // (the gap you are meant to take) with a neon strip along its foot
        const seg = k / 3, ch = open ? (seg % 4 < 2 ? '#7a4cff' : '#ffd23f') : '#34404f';
        ctx.fillStyle = ch; ctx.beginPath(); ctx.moveTo(x0, y0 - lift); ctx.lineTo(x1 + 0.5, y1 - lift); ctx.lineTo(x1 + 0.5, y1 - lift + slab); ctx.lineTo(x0, y0 - lift + slab); ctx.closePath(); ctx.fill();
        if (open) {
          ctx.fillStyle = '#1c2430'; ctx.fillRect(Math.round(x0), Math.round(y0 - lift), Math.max(1, Math.round(x1 - x0)), 1);
          ctx.fillStyle = (seg + ((V.frame >> 3) & 1)) % 2 ? '#ff3d7f' : '#4fd8ff'; ctx.fillRect(Math.round(x0), Math.round(y0 - lift + slab - 1), Math.max(1, Math.round(x1 - x0 + 0.5)), 2);
        }
        if (open && (k / 3) % 2) { ctx.fillStyle = 'rgba(232,244,255,0.9)'; ctx.fillRect(Math.round((x0 + x1) / 2), Math.round((y0 + y1) / 2 - lift + slab), 1, 2 + ((k * 7) % 5)); }
      }
    }
    // the deck: its painted snow, moved from where the chunk painter put it to straight up the screen
    const P1 = trackPoint(C, o.sU + liftS(o.h), 0);
    const tx = mx - scrX(P1.x, P1.y), ty = my - scrY(P1.x, P1.y) - lift;
    ctx.save(); ovPoly(ctx, L1, R1); ctx.clip();
    ctx.setTransform(cam.a, cam.b, cam.c, cam.d, cam.e + tx, cam.f + ty);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const u of [o.sU0 - 90, o.sU1 + 90]) for (const sd of [-1, 1]) { const P = trackPoint(C, u, sd * (ew + 60)); x0 = Math.min(x0, P.x); y0 = Math.min(y0, P.y); x1 = Math.max(x1, P.x); y1 = Math.max(y1, P.y); }
    for (let cy = Math.floor(y0 / CS); cy <= Math.floor(y1 / CS); cy++) for (let cx = Math.floor(x0 / CS); cx <= Math.floor(x1 / CS); cx++) {
      const ch = G.chunks.get(chunkKey(cx, cy)); if (ch) ctx.drawImage(ch.cv, ch.x0, ch.y0);
    }
    ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    // expansion joints across the deck
    ctx.strokeStyle = 'rgba(84,98,124,0.22)'; ctx.lineWidth = 1;
    for (let k = 0; k < L1.length; k += 3) if (k % 36 === 18) { ctx.beginPath(); ctx.moveTo(L1[k], L1[k + 1]); ctx.lineTo(R1[k], R1[k + 1]); ctx.stroke(); }
    // railings: an ink rail on tangerine posts along both edges (solid: the hazard colours)
    for (const sd of [-1, 1]) {
      const B = ovEdge(C, o, sd * (hw + o.pad * 0.5), lift), T = ovEdge(C, o, sd * (hw + o.pad * 0.5), zLift(o.h + 8));
      ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 2;
      for (let k = 0; k < B.length; k += 9) { ctx.beginPath(); ctx.moveTo(B[k], B[k + 1]); ctx.lineTo(T[k], T[k + 1]); ctx.stroke(); }
      ctx.strokeStyle = '#1c2430'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(T[0], T[1]);
      for (let k = 3; k < T.length; k += 3) ctx.lineTo(T[k], T[k + 1]);
      ctx.stroke();
      // pennants strung along the rail, a little sway
      const PC = ['#ffd23f', '#ff3d7f', '#4fd8ff', '#7a4cff'];
      for (let k = 3; k < T.length; k += 3) {
        const sw = Math.sin(G.time * 5 + k) * 0.8;
        ctx.fillStyle = PC[(k / 3) % 4];
        ctx.beginPath(); ctx.moveTo(T[k - 3], T[k - 2]); ctx.lineTo(T[k], T[k + 1]); ctx.lineTo((T[k - 3] + T[k]) / 2 + sw, (T[k - 2] + T[k + 1]) / 2 + 4); ctx.closePath(); ctx.fill();
      }
    }
  }
}

// 0 when the run between s0 and s1 passes within a screen or so of the rider, else 1
function scrDist(G, C, s0, s1) {
  const s = G.run.rider.s;
  return s > s0 - 900 && s < s1 + 900 ? 0 : 1;
}
// ----- effects driven by the sim -----
function riderFx(G, dt) {
  const r = G.run.rider;
  if (FXD.on) { fxRider(G, dt); fxGroove(G, r); } // grooves, rooster tail, sparks, contact puffs (62_fx)
  // rail speed you can feel: sparks streaming off the board, faster than the snow spray
  if (r.rail && r.bail <= 0 && FXLEVEL.v > 0) for (let k = 0; k < 5; k++) {
    const sp = r.speed || 1, ux = r.vx / sp, uy = r.vy / sp;
    const side = (k & 1 ? 1 : -1) * (90 + Math.random() * 110), fwd = sp * (0.75 + Math.random() * 0.15); // out the sides (Matt), keeping up with the board
    spawnP(k < 2 ? 1 : 2, r.x + (Math.random() - 0.5) * 6 * ux, r.y + (Math.random() - 0.5) * 6 * uy, r.z + 3, ux * fwd - uy * side, uy * fwd + ux * side, 40 + Math.random() * 60, 0.18 + Math.random() * 0.14, k < 2 ? 2 : 1, 0, Math.random() < 0.6 ? '#ffe14d' : '#ff7a2e', r.z);
  }
  if (r.bail > 0 || r.air || r.rail) return;
  const sp = r.speed;
  // spray when the edge bites
  const spray = r.slip + (r.brake ? sp * 0.6 : 0);
  if (spray > 60 && Math.random() < Math.min(1, spray / 300)) {
    const a = r.a, side = r.steer >= 0 ? 1 : -1;
    const nx = -Math.sin(a) * side, ny = Math.cos(a) * side;
    spawnP(0, r.x + nx * 4, r.y + ny * 4, r.z + 2, r.vx * 0.3 + nx * (40 + Math.random() * 60), r.vy * 0.3 + ny * (40 + Math.random() * 60), 30 + Math.random() * 40, 0.5, 1.5, 6, '#ffffff', r.z);
  }
  if (!FXD.on && (r.surf === 'pow' || r.surf === 'deep')) if (sp > 80 && Math.random() < 0.4) spawnP(0, r.x - r.vx / sp * 8, r.y - r.vy / sp * 8, r.z + 1, -r.vx * 0.1 + (Math.random() - 0.5) * 30, -r.vy * 0.1 + (Math.random() - 0.5) * 30, 20, 0.6, 2, 5, '#f4f8ff', r.z);
  if (r.boosting && Math.random() < 0.8) spawnP(2, r.x, r.y, r.z + 4 + Math.random() * 8, -r.vx * 0.4 + (Math.random() - 0.5) * 40, -r.vy * 0.4 + (Math.random() - 0.5) * 40, 0, 0.35, 1, 0, Math.random() < 0.5 ? '#ff3d7f' : '#4fd8ff');
  // tracks
  if (!FXD.on && (V.frame & 1) === 0 && sp > 40 && r.z < r.tz + 1) stampTrack(G, r.x, r.y, r.a, 2.5, 0.16 + Math.min(0.2, r.slip / 800), r.tz);
}
// z is the snow height at (x, y): the puffs start just above it and settle back onto it
function burst(x, y, z, n, spd, col, life) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = spd * (0.4 + Math.random() * 0.6); spawnP(0, x, y, z + 1, Math.cos(a) * v, Math.sin(a) * v, 20 + Math.random() * 40, life || 0.7, 2, 8, col || '#ffffff', z); }
}
// prop emitters near the rider: snow guns blow a plume of puffs that drift and settle
const G_T = () => GAME.G && GAME.G.run ? GAME.G.run.t : 0;
function stepEmitters(W, rider, dt) {
  if (!W || !W.emit) return;
  for (const e of W.emit) {
    const dx = e.x - rider.x, dy = e.y - rider.y;
    if (dx * dx + dy * dy > 700 * 700) continue;
    if (PROP_FX[e.kind]) { PROP_FX[e.kind](e, dt); continue; } // props' own particles (48_props_inspo.js)
    if (e.kind === 'note') {
      // a note or two on each kick drum, floating up and drifting off
      const b = auBeat(GAME.G ? GAME.G.time : 0);
      if (b.i !== e.last) {
        e.last = b.i;
        if (Math.random() < 0.7) {
          const a = Math.random() * TAU, cols = ['#ffd23f', '#ff3d7f', '#4fd8ff', '#f4f8fc'];
          spawnP(3, e.x, e.y, e.z, Math.cos(a) * 14, Math.sin(a) * 14, 26 + Math.random() * 10, 1.4, Math.random() < 0.35 ? 2 : 1, 0, cols[(Math.random() * 4) | 0]);
        }
      }
    }
    if (e.kind === 'signal' && e.L) {
      // level-crossing lamps: alternate left and right red flashes while the train is near
      if (trainNear(e.L, G_T(), 2.5)) { const ph = Math.floor(G_T() * 3) & 1; for (const sd of [-1, 1]) if ((sd > 0) === !!ph) spawnP(0, e.x - Math.sin(e.a) * sd * 5, e.y + Math.cos(e.a) * sd * 5, e.z, 0, 0, 0, 0.12, 2.6, 0, '#ff3a2a', e.z); }
    }
    if (e.kind === 'smoke') {
      // chimney smoke: slow grey puffs that lift, drift downwind and swell
      if (Math.random() < 3 * dt) spawnP(0, e.x, e.y, e.z, WIND.on && WIND.C ? WIND.dx * 9 : 6 + Math.random() * 6, WIND.on && WIND.C ? WIND.dy * 9 : -4 + Math.random() * 8, 46 + Math.random() * 10, 2 + Math.random(), 1.5, 1.6, Math.random() < 0.5 ? '#c8ccd6' : '#e2e6ee', e.z);
    }
    if (e.kind === 'snow') {
      const n = Math.random() < 30 * dt ? 2 : 0, gz = e.z - 9;
      for (let i = 0; i < n; i++) {
        const a = e.a + (Math.random() - 0.5) * 0.5, v = 110 + Math.random() * 70;
        spawnP(0, e.x, e.y, e.z, Math.cos(a) * v, Math.sin(a) * v, 25 + Math.random() * 30, 1.1 + Math.random() * 0.5, 1.5, 7, Math.random() < 0.3 ? '#dfeaf6' : '#ffffff', gz);
      }
    }
  }
}
function stepKnocked(W, dt) {
  const kn = W.knocked;
  for (let i = kn.length - 1; i >= 0; i--) {
    const d = kn[i];
    d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 420 * dt; d.rot += d.vr * dt;
    d.vx *= 1 - 1.5 * dt; d.vy *= 1 - 1.5 * dt;
    if (d.z < 0) { d.z = 0; d.vz *= -0.35; d.vr *= 0.5; if (Math.abs(d.vz) < 20) { d.vz = 0; d.t = (d.t || 0) + dt; } }
    if (d.t > 3) kn.splice(i, 1);
  }
}

// ----- minimap -----
function makeMinimap(C, w, h) {
  const cv = makeCanvas(w, h), x = cv.getContext('2d');
  const pad = 8, sx = (w - pad * 2) / Math.max(1, C.bx1 - C.bx0), sy = (h - pad * 2) / Math.max(1, C.by1 - C.by0), k = Math.min(sx, sy);
  const ox = (w - (C.bx1 - C.bx0) * k) / 2 - C.bx0 * k, oy = (h - (C.by1 - C.by0) * k) / 2 - C.by0 * k;
  const map = { cv, k, ox, oy, X: (wx) => ox + wx * k, Y: (wy) => oy + wy * k };
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 5; x.beginPath();
  for (let i = 0; i < C.n; i += 8) { const X = map.X(C.x[i]), Y = map.Y(C.y[i]); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }
  x.stroke();
  x.strokeStyle = '#e8f2ff'; x.lineWidth = 2; x.stroke();
  // shaped sections tinted over the line: pipes, chutes, banks; a tick across it at each drop
  const tint = { [XK_PIPE]: '#4fd8ff', [XK_V]: '#b98cff', [XK_WALL]: '#7cf0b0', [XK_TILT]: '#ffb347' };
  x.lineWidth = 3;
  for (let i = 0; i < C.n - 1;) {
    const col = C.xa[i] ? tint[C.xk[i]] : null;
    let j = i + 1; while (j < C.n - 1 && (C.xa[j] ? tint[C.xk[j]] : null) === col) j++;
    if (col) { x.strokeStyle = col; x.beginPath(); x.moveTo(map.X(C.x[i]), map.Y(C.y[i])); for (let q = i + 1; q <= j; q++) x.lineTo(map.X(C.x[q]), map.Y(C.y[q])); x.stroke(); }
    i = j;
  }
  x.strokeStyle = '#ffffff'; x.lineWidth = 1.5;
  for (const d of C.F.drop) {
    const P = trackPoint(C, d.s, 0), ii = clamp(Math.round(d.s / STEP), 0, C.n - 1), nx = -Math.sin(C.a[ii]) * 5, ny = Math.cos(C.a[ii]) * 5;
    x.beginPath(); x.moveTo(map.X(P.x) - nx, map.Y(P.y) - ny); x.lineTo(map.X(P.x) + nx, map.Y(P.y) + ny); x.stroke();
  }
  for (const g of C.F.gate) { const P = trackPoint(C, g.s, 0); x.fillStyle = '#ff3d7f'; x.fillRect(map.X(P.x) - 1.5, map.Y(P.y) - 1.5, 3, 3); }
  const F = trackPoint(C, C.finishS, 0); x.fillStyle = '#ffd23f'; x.fillRect(map.X(F.x) - 2.5, map.Y(F.y) - 2.5, 5, 5);
  return map;
}
