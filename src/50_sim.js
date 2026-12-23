// ==== 50_sim.js ====
// Rider physics, tricks, rails and race logic. Fixed 120 Hz step, no rendering here, so the
// same code runs the player, the ghost recorder and the headless bots that set medal times.
const DT = 1 / 120;
const PH = {
  fall: 640,        // downhill pull per unit of grade
  drag: 0.0021, dragTuck: 0.00155, dragBrake: 0.0065,
  grip: 9,          // how fast sideways slip is scrubbed off
  turn: 2.5,        // rad/s steering at low speed
  grav: 240,        // air gravity (z units are drawn at ZDRAW)
  ollie: 62, ollieLoad: 58,
  spinMax: TAU * 1.5, flipMax: TAU * 1.05,
  // landing: off by more than this from a half turn (spin) or a whole flip and you bail; past sketch* it is sketchy
  // Still holding the spin or flip at touchdown: off by more than land* bails. Let go (as the help says) and
  // only free* bails: anything less is a sketchy landing. sketch*: past this it is sketchy.
  landSpin: 0.8, landFlip: 0.8, freeSpin: 1.35, freeFlip: 1.2, sketchSpin: 0.32, sketchFlip: 0.45,
  spinCarry: 0.25, // a steer already held when you leave the snow only starts a spin after this long in the air
  crackGrace: 0.15, // seconds over a crevasse on the snow before you fall in (+0.05 s per earlier fall into that one, up to 3)
  headOn: 0.55,     // a solid prop or tree hit with more than this share of your speed going into it wipes you out
  // seconds over a crevasse on the snow before you fall in: a late pop still clears it
  // a stomped landing (let go of the spin and flip at least stompFree s before touchdown, board square, not sketchy,
  // stompAir s or more in the air): a small speed kick and some hype (HUD STOMPED!, voxel shockwave in 62_fx)
  stompFree: 0.1, stompAir: 0.55, stompSpin: 0.25, stompFlip: 0.3, stompKick: 0.04, stompHype: 0.15,
  settle: 7, settleLate: 16, // how hard a let-go spin eases to the nearest half turn; settleLate in the last 0.3 s before touchdown
  boost: 300, boostDrain: 0.3, boostCap: 500,
  maxSpeed: 560,
  ease: 1.5,        // a course's cruise speed: how fast extra speed above it wears off without boost (per second)
  railK: 1.25,      // on a rail you go this much faster than you came in
  slopeG: 420,      // gravity along banks, pipe walls and off-camber (per unit of sin(slope))
};
const ZDRAW = 0.6;
const SPIN_PTS = [0, 100, 250, 450, 700, 1000, 1400, 1850, 2400];
const GRAB_NAMES = ['Method', 'Nose Grab', 'Tail Grab', 'Melon', 'Indy'];
const COMBO_HOLD = 2.6;

function makeRider(C, look) {
  const P = trackPoint(C, C.startS - 30, 0);
  return {
    look, x: P.x, y: P.y, px: P.x, py: P.y, vx: 0, vy: 0, a: P.a, pa: P.a, i: Math.round((C.startS - 30) / STEP), s: 0, lat: 0,
    z: 0, pz: 0, vz: 0, air: false, airT: 0, rail: null, railU: 0, railDir: 1, bal: 0, balV: 0, grindT: 0, grindName: '',
    spin: 0, spinRate: 0, flip: 0, flipRate: 0, grab: -1, grabT: 0, grabbed: -1, load: 0, jumpWas: false, jumpRelT: 9, grabWas: false,
    bail: 0, bailSpeed: 0, hype: 0.15, boosting: false, slip: 0, tuck: false, brake: false, steer: 0, surf: 'pack', onKick: null,
    score: 0, combo: { mult: 0, pts: 0, t: 0, names: [] }, events: [], speed: 0, finished: false, time: 0, splits: [], nextGate: 0,
    kicks: [], rails: [], hitT: 0, sketch: 0,
    jHold: 0, hopOn: false, hopZ: 0, hopV: 0, hopSpin: 0, stance: 0, stanceA: 0, stK: 0, swT: 0, chain: 0, xferT: 0, itemHit: null, // on-rail moves (stepGrind)
    tz: 0, gvz: 0, gvz0: 0, gsl: 0, tzN: 0, fallN: 0, // terrain under us last step, how fast it rose, its cross slope, ground steps since touchdown
  };
}

function speedOf(r) { return Math.hypot(r.vx, r.vy); }

// what the rider can interact with soon: refreshed every few steps
function refreshNear(C, r) {
  r.kicks.length = 0; r.rails.length = 0;
  for (const k of C.F.kick) if (k.s > r.s - 120 && k.s < r.s + 400) r.kicks.push(k);
  for (const q of C.F.rail) if (q.s + q.len > r.s - 60 && q.s < r.s + 400) r.rails.push(q);
}

function emit(r, ev) { r.events.push(ev); }

function stepRider(C, W, r, inp, run) {
  r.px = r.x; r.py = r.y; r.pa = r.a; r.pz = r.z;
  if ((run.step & 7) === 0) refreshNear(C, r);
  let q = locate(C, r.x, r.y, r.i);
  // in the air off a corner cut (A): once you are over its landing stretch, that is where you are on the run
  if (r.gap && r.air) { const g = gapOver(C, r.gap, r.x, r.y); if (g) { q = g; r.gapOn = true; } }
  r.i = q.i; r.s = q.s; r.lat = q.lat;
  if (C.over.length) bridgeRail(C, r);
  const i = r.i, ta = C.a[i], tx = Math.cos(ta), ty = Math.sin(ta);
  const hw = C.hw[i];
  r.steer = inp.steer;
  if (r.bail <= 0 && !r.rail) {
    // out of bounds: remember the last clean spot on the run; too long far outside (ground or air) puts you back there
    if (!r.air && Math.abs(r.lat) <= hw) { r.gi = i; r.glat = r.lat; }
    // a secret lane is on the run, however far out it is; finding one scores once
    const sec = C.F.secret.length ? secretAt(C, r.s, r.lat) : null;
    r.inSecret = !!sec;
    if (sec && Math.abs(r.lat) > hw + 30 && !(r.found || (r.found = new Set())).has(sec)) {
      r.found.add(sec); r.score += 2500; r.hype = Math.min(1, r.hype + 0.35);
      emit(r, { k: 'secret', pts: 2500 });
    }
    r.oobT = Math.abs(r.lat) > hw + 60 && !sec && !(r.gap && r.air) ? (r.oobT || 0) + DT : 0;
    if (r.oobT > OOB_T) { r.oobT = 0; bail(r, 'OFF COURSE', true, 'oob-timer'); }
    // rooms that change the ground under you (Glasswing's crumbling cornice, 47_rooms.js)
    if (r.bail <= 0 && C.F.room.length) roomRider(C, r, hw);
    if (r.bail <= 0 && C.caves) caveRider(C, r, run); // icicles in an ice cave (63_cave.js)
  }
  if (r.bail > 0) return stepBail(C, W, r, run);
  if (r.gap && r.rail) { // came down on a rail rather than the snow: the landing stretch's rail counts
    if (r.gapOn) { r.score += GAP_PTS; r.hype = Math.min(1, r.hype + 0.3); emit(r, { k: 'gap', pts: GAP_PTS }); }
    r.gap = null;
  }
  if (r.rail) return stepGrind(C, r, inp, run);
  if (r.air) return stepAir(C, W, r, inp, run);

  // ----- on the snow -----
  let sp = speedOf(r);
  // surface
  let surfK = SURF_ID[C.F.lane.length ? surfAt(C, r.s, r.lat, i) : C.sf[i]] || 'pack';
  if (Math.abs(r.lat) > hw + 24 && !r.inSecret) surfK = 'deep';
  for (const isl of C.F.island) if (r.s > isl.s0 + 60 && r.s < isl.s1 - 40 && Math.abs(r.lat - isl.lat) < isl.hw * 0.6) surfK = 'deep';
  r.surf = surfK;
  const S = SURF[surfK];
  // terrain across the run: walls and pipes hold an edge, off-camber lets it go
  const sl = r.gsl, steep = Math.min(1, Math.abs(sl) * 1.5), camber = C.xk[i] === XK_TILT ? -steep : steep;
  r.tuck = inp.up && !inp.down; r.brake = inp.down;
  // steering
  const turnK = (r.brake ? 1.35 : r.tuck ? 0.55 : 1) * (1 + 0.2 * Math.max(0, camber));
  const rate = PH.turn * turnK * (1.1 - Math.min(sp, 500) / 900);
  r.a += inp.steer * rate * DT;
  const hx = Math.cos(r.a), hy = Math.sin(r.a);
  // gravity down the fall line (the course follows it)
  let g = PH.fall * C.gr[i];
  r.vx += tx * g * DT; r.vy += ty * g * DT;
  // and across it on banks, pipe walls and off-camber: climbing costs speed, dropping in gives it back
  if (sl) { const gl = -PH.slopeG * sl / Math.sqrt(1 + sl * sl) * DT; r.vx -= ty * gl; r.vy += tx * gl; }
  // grip: scrub sideways velocity off; what is scrubbed becomes spray
  let vf = r.vx * hx + r.vy * hy, vl = -r.vx * hy + r.vy * hx;
  const grip = PH.grip * S.grip * (camber > 0 ? 1 + 0.5 * camber : 1 + 0.45 * camber) * (r.brake ? 1.25 : 1);
  const keep = Math.exp(-grip * DT);
  r.slip = Math.abs(vl) * (1 - keep) / DT;
  // sliding sideways costs a little speed, more when braking
  const lost = Math.abs(vl) * (1 - keep);
  vl *= keep;
  vf = Math.sign(vf || 1) * Math.max(0, Math.abs(vf) - lost * (r.brake ? 0.55 : 0.12));
  // drag and snow friction
  sp = Math.hypot(vf, vl);
  const cd = r.brake ? PH.dragBrake : r.tuck ? PH.dragTuck : PH.drag;
  let dec = cd * sp * sp + S.drag;
  // a beginner course (def.cruise) settles to a gentler speed on its own; boost is as fast as ever, and yours to ask for
  if (C.def.cruise && !inp.boost && sp > C.def.cruise) dec += PH.ease * (sp - C.def.cruise);
  // boost
  r.boosting = inp.boost && r.hype > 0.01 && run.live;
  if (r.boosting) { vf += PH.boost * DT * Math.sign(vf || 1); r.hype = Math.max(0, r.hype - PH.boostDrain * DT); }
  if (sp > 0.01) { const f = Math.max(0, sp - dec * DT) / sp; vf *= f; vl *= f; }
  // skating at a standstill
  if (sp < 70 && inp.up && run.live) vf += 140 * DT * Math.sign(vf || 1);
  r.vx = hx * vf - hy * vl; r.vy = hy * vf + hx * vl;
  r.sw = vf < 0; // riding switch: the tail leads. Either end downhill is fine.
  sp = speedOf(r);
  if (sp > PH.maxSpeed) { r.vx *= PH.maxSpeed / sp; r.vy *= PH.maxSpeed / sp; }
  // move
  r.x += r.vx * DT; r.y += r.vy * DT;
  // a rampart's side from below shoves you back out before you find the ground (48_lantern_0_wall.js)
  if (C.mbWall) wallShove(C, r);
  // ground under us
  const gnd = groundAt(C, r.x, r.y, i, r.kicks);
  // a crevasse: you go in
  if (C.F.crack.length && !gnd.kick) {
    const ck = crackAt(C, r.s, r.lat);
    r.crackT = ck ? (r.crackT || 0) + DT : 0;
    const fails = ck && r.crackFails ? r.crackFails.get(ck) || 0 : 0;
    if (ck && r.crackT > PH.crackGrace + 0.05 * Math.min(3, fails)) { r.crackT = 0; (r.crackFails || (r.crackFails = new Map())).set(ck, fails + 1); crackBail(C, r, ck); return; }
  }
  // a ledge (E): carve out over the edge and you go down
  if (C.F.ledge.length && !gnd.kick) {
    const lq = ledgeAt(C, r.s, r.lat);
    r.ledgeT = lq ? (r.ledgeT || 0) + DT : 0;
    if (lq && r.ledgeT > PH.crackGrace) { r.ledgeT = 0; ledgeBail(C, r, lq); return; }
  }
  // rock and ice (T tors, G gorge walls): a tor stops you, a gorge wall shoves you back in
  if ((C.F.tor.length || C.F.gorge.length) && reliefHit(C, r, false)) return;
  const wasKick = r.onKick, wasU = r.kickU || 0;
  r.onKick = gnd.kick; r.kickU = gnd.u;
  // jump: hold to load, release to pop
  r.jumpRelT += DT;
  if (inp.jump) r.load = Math.min(1, r.load + DT * 2.6);
  let pop = 0;
  if (!inp.jump && r.jumpWas && run.live) { pop = PH.ollie + PH.ollieLoad * r.load; r.jumpRelT = 0; }
  // leaving a kicker lip
  if (wasKick && !gnd.kick && wasU > wasKick.k.L * 0.7) {
    const k = wasKick.k, along = r.vx * wasKick.cs + r.vy * wasKick.sn;
    const timing = (inp.jump && r.load > 0.25) || r.jumpRelT < 0.22 ? 1.22 : 1;
    const vz = Math.max(60, along * k.pop * timing);
    r.z = wasKick.z0 + k.H;
    // a kicker must not throw you off the run either, except a corner cut's (A): its flight is the shortcut.
    // Bots and rivals ride it as a plain kicker
    if (wasKick.gap && !r.bot) r.gapT = wasKick.gap; else throwAssist(C, r, vz);
    launch(r, vz, timing > 1 ? 'pop' : '');
    if (r.gapT) { r.gap = r.gapT; r.gapT = null; r.gapOn = false; }
    r.z = wasKick.z0 + k.H; r.jumpWas = inp.jump; r.load = 0;
    return;
  }
  if (terrainAir(C, r, gnd, wasKick, tx, ty)) { r.jumpWas = inp.jump; return; }
  r.z = gnd.z;
  if (!pop && tryMount(C, r, inp, false)) return; // ride straight onto a low rail
  if (pop) {
    // popping off the up-slope of a roller or a kicker adds its slope to the jump
    launch(r, pop + Math.max(0, gnd.slope) * sp * 0.9, '');
    r.load = 0;
  }
  r.jumpWas = inp.jump;
  // hitting things
  collide(W, r, sp, false);
  if (r.bail <= 0 && !r.air && C.F.logs && C.F.logs.length && logHit(C, r, sp)) return; // a fallen log across the run (47_logyard.js)
  // gone too far off the run: put back
  if (Math.abs(r.lat) > hw + 420 && !r.inSecret) bail(r, 'OFF COURSE', true, 'oob-far');
  r.speed = speedOf(r);
  // a combo is banked once you have stayed on the ground for a while
  stepCombo(r);
  // fixing a sketchy landing
  r.sketch = Math.max(0, r.sketch - DT);
}

// The terrain under a grounded rider: going over a wall's lip turns the speed up the wall into
// height (you come back down into the pipe), and ground falling away faster than gravity can pull
// you after it (a cliff, a roll-over, a lip) leaves you in the air.
function terrainAir(C, r, gnd, wasKick, tx, ty) {
  const tz = gnd.tz, gvz = (tz - r.tz) / DT, prev = r.gvz, n = r.tzN;
  r.tz = tz; r.gvz = gvz; r.gsl = gnd.sl; r.tzN++;
  // settle for a moment after touching down, so a landing on a slope does not bounce straight off
  if (n < 4 || gnd.kick || wasKick) { r.fallN = 0; r.gvz0 = gvz; return false; }
  const lat = gnd.lat, hw = C.hw[gnd.j], side = lat < 0 ? -1 : 1;
  if (Math.abs(lat) >= hw && Math.abs(r.lat) < hw) {
    const lip = lipAt(C, gnd.j, side), vlo = (-r.vx * ty + r.vy * tx) * side;
    if (lip > 8 && vlo > 60) {
      // the outward speed goes vertical; a little drift back in so you land on the wall
      const k = vlo * 1.1;
      r.vx += ty * side * k; r.vy -= tx * side * k;
      launch(r, Math.max(prev, vlo * 0.85), 'lip');
      return true;
    }
  }
  // the same at the lip of a pipe in a span of the width (H/Q with @lat0,lat1, 40_course.js pipeZ). Its outer face falls
  // away, so even a slow one going over is turned back in (else the crest below threw it out over the side)
  if (C.mbPipe) {
    const sd = pipeLip(C, gnd.j * STEP, r.lat, lat), vlo = (-r.vx * ty + r.vy * tx) * sd;
    if (sd && vlo > 0 && tz > 8) {
      const k = vlo * 1.1 + 12;
      r.vx += ty * sd * k; r.vy -= tx * sd * k;
      launch(r, Math.max(prev, vlo * 0.85, 30), 'lip');
      return true;
    }
  }
  // a cliff edge: the ground is suddenly well below. A roll-over or the top of a ramp: the ground
  // keeps curving away faster than gravity for a few steps running
  const d2 = (gvz - prev) / DT;
  r.fallN = d2 < -PH.grav * 1.5 ? r.fallN + 1 : 0;
  // (a spoil mound's crest throws you too when you come over it fast)
  if ((gvz - prev < -40 || r.fallN >= 4) && (nearDrop(C, gnd.j * STEP) || (r.gvz0 >= 40 && lipAt(C, gnd.j, side) > 8 && Math.abs(Math.abs(lat) - hw) < 8) ||
    (r.gvz0 >= 45 && C.mb && moundZ(C, r.s, lat) > 1 && !moundZ.q.wall) || (C.mbWall && wallNear(C, gnd.j * STEP, lat)))) {
    // only real drops and wall tops launch: section blends and tilts just carry you over them
    const vz = Math.max(0, C.mbWall && wallNear(C, gnd.j * STEP, lat) ? Math.min(r.gvz0, 40) : r.gvz0); // off a rampart's top: a step off, never a throw
    launch(r, vz, vz >= 40 ? 'lip' : 'drop');
    return true;
  }
  if (!r.fallN) r.gvz0 = gvz;
  return false;
}

// on an overpass deck the parapets hold you in: pushed back, the outward speed gone, a little scrubbed
function bridgeRail(C, r) {
  const o = deckAt(C, r.s);
  if (!o || r.bail > 0) return;
  const lim = C.hw[r.i] + o.pad * 0.5, ov = Math.abs(r.lat) - lim;
  if (ov <= 0) return;
  const sg = Math.sign(r.lat), a = C.a[r.i], nx = -Math.sin(a) * sg, ny = Math.cos(a) * sg;
  r.x -= nx * ov; r.y -= ny * ov; r.lat -= sg * ov;
  const vo = r.vx * nx + r.vy * ny;
  if (vo > 0) { r.vx -= nx * vo * 1.3; r.vy -= ny * vo * 1.3; r.vx *= 0.92; r.vy *= 0.92; if (vo > 80) emit(r, { k: 'knock' }); }
}

// on a drop's lead-in, edge or roll-over, where the ground may fall away from under you
function nearDrop(C, s) {
  for (const d of C.F.drop) if (s > d.s - d.R * 0.3 && s < d.s + Math.max(d.L, d.Lr || 0) + 2 * STEP) return true;
  return false;
}

// fell into a crevasse: back on the snow just past it
function crackBail(C, r, ck, why) {
  // back up the run, never past it: respawnSpot finds a clear lane before the lip (and before its kicker)
  const lat = clamp(r.lat, -C.hw[r.i] * 0.5, C.hw[r.i] * 0.5);
  r.gi = clamp(Math.round((crackEdge(ck, lat) - 40) / STEP), 0, C.n - 1); r.glat = lat;
  bail(r, 'CREVASSE', true, why || 'crevasse');
  r.bailS = Math.min(r.bailS, r.gi * STEP); r.bailCrack = ck;
}

// went over a ledge's edge (E): back on the shelf a little way up the run, toward the middle
function ledgeBail(C, r, q, why) {
  r.gi = clamp(r.i - 20, 0, C.n - 1); r.glat = clamp(r.lat, -C.hw[r.gi] * 0.4, C.hw[r.gi] * 0.4);
  bail(r, 'OVER THE EDGE', true, why || 'ledge');
  r.bailS = Math.min(r.bailS, r.gi * STEP); r.bailCrack = q;
}

// a tor (T) is solid rock or ice: you go down on it, unless you are in the air higher than it. A gorge wall (G)
// is too tall to go down on: it shoves you back in, the speed into it gone and a little scrubbed
function reliefHit(C, r, air) {
  if (air && C.mbWall) wallShove(C, r); // a rampart's side, from below (48_lantern_0_wall.js; on the ground stepRider does it)
  const t = C.F.tor.length ? torAt(C, r.s, r.lat, 4) : null;
  if (t && (!air || r.z - terrainSL(C, r.s, r.lat) < t.h)) { bail(r, t.ice ? 'ICE' : 'ROCK', false, 'tor'); return true; }
  const g = C.F.gorge.length ? gorgeAt(C, r.s, r.lat) : null;
  if (g) {
    const ov = r.lat * g.side - gorgeLine(C, g, r.s), a = C.a[r.i], nx = -Math.sin(a) * g.side, ny = Math.cos(a) * g.side;
    r.x -= nx * ov; r.y -= ny * ov; r.lat -= g.side * ov;
    const vo = r.vx * nx + r.vy * ny;
    if (vo > 0) { r.vx -= nx * vo * 1.3; r.vy -= ny * vo * 1.3; r.vx *= 0.9; r.vy *= 0.9; emit(r, { k: vo > 80 ? 'knock' : 'scrape' }); }
  }
  return false;
}

function launch(r, vz, tag) {
  r.air = true; r.vz = vz; r.airT = 0; r.spin = 0; r.flip = 0; r.spinRate = 0; r.flipRate = 0;
  r.grab = -1; r.grabT = 0; r.grabbed = -1; r.grabWas = true; r.popTag = tag; r.onKick = null;
  r.airA = r.a; r.load = 0; r.tzN = 0; r.crackT = 0; r.fenceX = null; r.freeT = 0;
  // carving off the lip is not a spin: a steer held at takeoff waits spinCarry before it turns the board
  r.spinCarry = Math.abs(r.steer || 0) > 0.2 ? Math.sign(r.steer) : 0;
  r.airSw = Math.cos(angDiff(r.a, Math.atan2(r.vy, r.vx))) < 0;
  emit(r, { k: 'jump', big: vz > 150, tag });
}

function stepAir(C, W, r, inp, run) {
  r.airT += DT;
  r.vz -= PH.grav * DT;
  r.z += r.vz * DT;
  if (C.caves) caveAir(C, r); // a cave's roof caps the air (63_cave.js)
  // a bit of air drag
  r.vx *= 1 - 0.04 * DT; r.vy *= 1 - 0.04 * DT;
  r.x += r.vx * DT; r.y += r.vy * DT;
  airFence(C, r);
  // grabs: the direction held when you grab picks it. A direct grab key (inp.gk 1-4: nose, tail, melon, indy;
  // keyboard Z X C V) names the grab itself, so the arrows stay free to spin and flip while you hold it
  const gk = inp.gk || 0, grabIn = inp.grab || gk > 0;
  if (grabIn && !r.grabWas) {
    r.grab = gk > 0 ? gk : inp.up ? 1 : inp.down ? 2 : inp.steer < -0.3 ? 3 : inp.steer > 0.3 ? 4 : 0;
    r.grabDirLock = gk > 0 ? 0 : 0.25; // a moment where the grab direction does not also spin/flip
    r.grabbed = r.grab;
  }
  r.grabWas = grabIn;
  if (!grabIn) r.grab = -1;
  if (r.grab >= 0) r.grabT += DT;
  const lock = r.grabDirLock > 0; r.grabDirLock = Math.max(0, (r.grabDirLock || 0) - DT);
  // spins: steer; flips: up / down
  if (r.spinCarry && (Math.sign(inp.steer) !== r.spinCarry || Math.abs(inp.steer) <= 0.2 || r.airT > PH.spinCarry)) r.spinCarry = 0;
  const st = lock || r.spinCarry ? 0 : inp.steer, fl = lock ? 0 : (inp.up ? 1 : inp.down ? -1 : 0);
  r.spinHeld = Math.abs(st) > 0.2; r.flipHeld = !!fl;
  r.freeT = r.spinHeld || r.flipHeld ? 0 : (r.freeT || 0) + DT; // how long since you let go (a stomp needs a moment)
  // touchdown in under 0.3 s: a let-go spin or flip settles harder, so letting go late still lands
  const hz = Math.max(0, r.z - terrainAt(C, r.x, r.y)), soon = (r.vz + Math.sqrt(r.vz * r.vz + 2 * PH.grav * hz)) / PH.grav < 0.3;
  if (Math.abs(st) > 0.2) r.spinRate += (st * PH.spinMax - r.spinRate) * Math.min(1, 12 * DT);
  else {
    // let go: ease to the nearest half turn so straight landings are easy
    const tgt = Math.round(r.spin / Math.PI) * Math.PI;
    r.spinRate += ((tgt - r.spin) * (soon ? PH.settleLate : PH.settle) - r.spinRate) * Math.min(1, (soon ? 16 : 10) * DT);
  }
  r.spin += r.spinRate * DT;
  if (fl) r.flipRate += (fl * PH.flipMax - r.flipRate) * Math.min(1, 10 * DT);
  else {
    const tgt = Math.round(r.flip / TAU) * TAU;
    r.flipRate += ((tgt - r.flip) * (soon ? PH.settleLate : 6) - r.flipRate) * Math.min(1, (soon ? 16 : 9) * DT);
  }
  r.flip += r.flipRate * DT;
  r.a = r.airA + r.spin;
  r.jumpWas = inp.jump;
  if (inp.jump) r.load = Math.min(1, r.load + DT * 2.6);
  // rails: drop onto one lined up underneath
  if (tryMount(C, r, inp, true)) return;
  // banners and inflatables reach up into the air
  collide(W, r, speedOf(r), true);
  if ((C.F.tor.length || C.F.gorge.length || C.mbWall) && reliefHit(C, r, true)) return;
  if (r.bail > 0) return;
  // landing
  const q2 = locate(C, r.x, r.y, r.i);
  const ck = C.F.crack.length ? crackAt(C, q2.s, q2.lat) : null;
  const gnd = groundAt(C, r.x, r.y, q2.i, r.kicks);
  const lq = C.F.ledge.length && !ck ? ledgeAt(C, q2.s, q2.lat) : null;
  if (r.z <= gnd.z && r.vz < 0) { if (ck && !gnd.kick) crackBail(C, r, ck, 'crevasse-landed-in'); else if (lq && !gnd.kick) ledgeBail(C, r, lq, 'ledge-landed-in'); else land(C, r, gnd); }
  r.speed = speedOf(r);
  stepCombo(r, true);
}

// Matt: a jump must never carry you over the tree walls and land you on the far side. In the air the
// run's edge (AIR_EDGE past the piste, past a wall's lip) is a wall of its own: you are held at it and
// the outward speed goes. A secret lane counts as run while you are in its stretch. Taking off from
// further out (already off the piste) lets you go no further out than where you left the snow.
const AIR_EDGE = 14;
function airFence(C, r) {
  if (r.gap) return; // flying a corner cut: nothing holds you to this stretch
  const q = locate(C, r.x, r.y, r.i), hw = C.hw[q.i];
  if (r.fenceX == null) r.fenceX = Math.max(AIR_EDGE, Math.abs(q.lat) - hw);
  // the run from edge to edge, widened over a secret lane's stretch out to the lane's far edge
  let lo = -hw - r.fenceX, hi = hw + r.fenceX;
  for (const L of C.F.secret) {
    if (q.s < L.s0 || q.s > L.s1) continue;
    const ll = secretLat(L, q.s);
    lo = Math.min(lo, ll - L.hw - AIR_EDGE); hi = Math.max(hi, ll + L.hw + AIR_EDGE);
  }
  if (q.lat >= lo && q.lat <= hi) return;
  const sg = q.lat > hi ? 1 : -1, ov = q.lat > hi ? q.lat - hi : lo - q.lat, a = C.a[q.i], nx = -Math.sin(a) * sg, ny = Math.cos(a) * sg;
  r.x -= nx * ov; r.y -= ny * ov;
  const vo = r.vx * nx + r.vy * ny;
  if (vo > 0) { r.vx -= nx * vo; r.vy -= ny * vo; }
  r.fenced = (r.fenced || 0) + 1; // for the tests
}

function land(C, r, gnd) {
  if (r.gap) {
    // a corner cut: down on its landing stretch and it is made; back on the run just past the lip (a slow hop), nothing
    // lost or won; anywhere off the run (the trees inside the bend), or on the run in the bends short of the painted
    // deck, and it is missed: back to before the kicker
    const g = r.gap, q = locate(C, r.x, r.y, r.i), on = Math.abs(q.lat) <= C.hw[q.i] + 12;
    if (!on || (q.s > g.s + GAP_HOP && q.s < g.ls - GAP_SHORT)) { bail(r, 'MISSED THE GAP', true, 'gap-short'); return; }
    r.gap = null;
    if (r.gapOn && q.s > g.s + 120) { r.score += GAP_PTS; r.hype = Math.min(1, r.hype + 0.3); emit(r, { k: 'gap', pts: GAP_PTS }); }
  }
  r.air = false; r.z = gnd.z; r.vz = 0; r.tzN = 0;
  const halves = Math.round(r.spin / Math.PI), spinErr = Math.abs(r.spin - halves * Math.PI);
  const flips = Math.round(r.flip / TAU), flipErr = Math.abs(r.flip - flips * TAU);
  if (r.spinHeld || r.flipHeld ? spinErr > PH.landSpin || flipErr > PH.landFlip : spinErr > PH.freeSpin || flipErr > PH.freeFlip) { bail(r, 'BAIL', false, (spinErr > PH.landSpin ? 'land-spin' : 'land-flip') + (r.spinHeld || r.flipHeld ? '-held' : '-free')); return; }
  // land facing the way you came down, fakie if an odd number of half turns
  r.a = r.airA + halves * Math.PI;
  const va = Math.atan2(r.vy, r.vx);
  // settle toward whichever board end is closer to the line of travel: landing switch is legal
  r.sw = Math.abs(angDiff(r.a, va)) > Math.PI / 2;
  const fa = va + (r.sw ? Math.PI : 0);
  r.a = fa + angDiff(r.a, fa) * 0.3;
  const sketchy = spinErr > PH.sketchSpin || flipErr > PH.sketchFlip || r.grab >= 0;
  if (sketchy) { r.vx *= 0.86; r.vy *= 0.86; r.sketch = 0.5; }
  const stomp = !sketchy && r.airT >= PH.stompAir && r.freeT >= PH.stompFree && spinErr < PH.stompSpin && flipErr < PH.stompFlip;
  if (stomp) { r.vx *= 1 + PH.stompKick; r.vy *= 1 + PH.stompKick; r.hype = Math.min(1, r.hype + PH.stompHype); }
  emit(r, { k: 'land', hard: r.airT > 1, sketchy, sw: r.sw, stomp });
  // score it
  const t = scoreTrick(r, Math.abs(halves), flips, sketchy);
  if (t) { t.stomp = stomp; addTrick(r, t); }
}

function scoreTrick(r, halves, flips, sketchy) {
  let pts = 0; const parts = [];
  const air = r.airT;
  if (flips) { const n = Math.abs(flips); pts += n === 1 ? 500 : 500 + 800 * (n - 1); parts.push((n > 1 ? (n === 2 ? 'Double ' : 'Triple ') : '') + (flips > 0 ? 'Frontflip' : 'Backflip')); }
  if (r.grabbed >= 0 && r.grabT > 0.12) { pts += 120 + Math.min(r.grabT, 2) * 320; parts.push(GRAB_NAMES[r.grabbed]); }
  if (halves >= 1) { pts += SPIN_PTS[Math.min(halves, 8)]; parts.push(String(halves * 180)); }
  if (flips && r.grabbed >= 0 && halves >= 2) pts *= 1.25;
  if (r.airSw && (halves || flips)) { pts *= 1.2; parts.unshift('Switch'); }
  if (!parts.length) {
    if (air < 0.5) return null;
    parts.push(air > 1.4 ? 'Big Air' : 'Air');
  }
  const plain = parts.length === 1 && /Air$/.test(parts[0]);
  pts += Math.round(air * 60);
  if (sketchy) pts *= 0.5;
  pts = Math.round(pts / 5) * 5;
  return { name: parts.join(' '), pts, sketchy, plain };
}

function addTrick(r, t) {
  const c = r.combo;
  c.mult = Math.min(8, c.mult + 1);
  c.pts += t.pts; c.t = COMBO_HOLD; c.names.push(t.name);
  // hype is the race's fuel (boost spends it): a trick's points, more for each trick strung into the combo
  // (x1, x1.5, x2 ...), and only half for a plain air with no spin, flip or grab (Matt 2026-12-13: style is speed)
  r.hype = Math.min(1, r.hype + t.pts * (t.plain ? 0.5 : 1) * (1 + 0.5 * (c.mult - 1)) / 2600);
  emit(r, { k: 'trick', name: t.name, pts: t.pts, mult: c.mult, sketchy: t.sketchy, stomp: !!t.stomp });
}

function stepCombo(r, inAir) {
  const c = r.combo;
  if (c.mult === 0 || inAir || r.rail) return;
  c.t -= DT;
  if (c.t <= 0) {
    const total = c.pts * c.mult;
    r.score += total;
    emit(r, { k: 'bank', pts: total, mult: c.mult, n: c.names.length });
    c.mult = 0; c.pts = 0; c.names = [];
  }
}

// Getting on a rail. From the snow: ride onto the low start of one, lined up with it. From the air:
// come down onto it anywhere along its length. Near misses are pulled in a little (the magnet).
const RAIL_CAP = 14, RAIL_CAP_AIR = 16, RAIL_MAGNET = 6;
function tryMount(C, r, inp, air) {
  r.railCool = Math.max(0, (r.railCool || 0) - DT);
  const sp = speedOf(r);
  if (sp < 40) return false;
  const cap = (air ? RAIL_CAP_AIR : RAIL_CAP) + 0.02 * sp, m = cap * 2 + 8;
  for (const q of r.rails) {
    if ((q === r.lastRail && r.railCool > 0) || (q.noBot && r.bot)) continue; // noBot: a player's line (Hull Graveyard's hold)
    if (r.x < q.x0 - m || r.x > q.x1 + m || r.y < q.y0 - m || r.y > q.y1 + m) continue;
    const P = railProject(q, r.x, r.y), u = P.u, v = P.v;
    if (u < (air ? 0 : -2) || u > q.L - 8 || railGapAt(q, u)) continue;
    const R = railAt(q, u);
    const along = r.vx * R.tx + r.vy * R.ty;
    if (along < 40 || along < sp * (air ? 0.6 : 0.8)) continue;
    if (air) {
      if (r.vz >= 80 || r.pz < R.z - 3 || r.z > R.z + 18) continue;
      if (Math.abs(r.flip - Math.round(r.flip / TAU) * TAU) > 0.6) continue;
    } else if (R.z > r.z + 5 || inp.down) continue;
    if (Math.abs(v) > cap) {
      if (Math.abs(v) < cap * 2) { const pull = -v * Math.min(1, RAIL_MAGNET * DT); r.x -= R.ty * pull; r.y += R.tx * pull; }
      continue;
    }
    startGrind(C, r, q, Math.max(0, u), v, along, R);
    return true;
  }
  return false;
}

function startGrind(C, r, q, u, v, along, R) {
  if (!r.rng) r.rng = mulberry32(C.def.seed * 7919 + 1);
  const fromAir = r.air;
  r.rail = q; r.railU = u; r.railOff = v; r.air = false; r.z = R.z; r.vz = 0;
  r.railSpeed = Math.max(120, along); r.railTarget = Math.min(PH.maxSpeed, Math.max(200, along) * PH.railK); r.bal = (r.rng() - 0.5) * 0.2; r.balV = (r.rng() - 0.5) * 0.6; r.grindT = 0;
  // either end of the board can lead; turned well across the rail makes it a boardslide
  const ta = Math.atan2(R.ty, R.tx);
  r.grindFlip = Math.abs(angDiff(r.a, ta)) > Math.PI / 2 ? Math.PI : 0;
  const rem = angDiff(r.a, ta + r.grindFlip);
  r.grindSide = Math.abs(rem) > 0.6 ? Math.sign(rem) : 0;
  r.grindName = (r.grindFlip ? 'Switch ' : '') + (r.grindSide ? 'Boardslide' : '50-50');
  r.stance = r.stanceA = r.grindSide * Math.PI / 2; r.stK = r.grindSide ? 3 : 0; r.chain = 0; r.swT = 0;
  r.hopOn = false; r.hopZ = 0; r.hopV = 0; r.hopSpin = 0; r.hopLock = false; r.hopDid = false; r.xferT = 0; r.xferFrom = null; r.jHold = 0;
  railItemsReset(r, q, u);
  // whatever was done on the way up still counts
  if (fromAir) {
    const halves = Math.round(r.spin / Math.PI);
    const t = scoreTrick(r, Math.abs(halves), Math.round(r.flip / TAU), false);
    if (t && t.name !== 'Air') addTrick(r, t);
  }
  r.spin = 0; r.flip = 0; r.grab = -1; r.press = 0; r.pressT = 0;
  emit(r, { k: 'grind', on: true, q: q.idx });
}

// ---- on-rail moves (Matt, 2026-12-15: long rails must ask something of you) ----
// Switch-ups: a grab on a rail changes your stance on it. Keyboard Z X C V pick one; a pad's grab with the stick picks
// by direction (up, down, left, right as in the air), the grab alone or a quick tap of a thumb (touch) goes to the next.
// Each one is a trick in the combo and costs a little balance.
// Hops: a tap of jump (let go within RAIL_TAP) hops along the rail and you stay on it; hold and let go ollies off as
// before. A hop settles the balance needle. Steer during a hop to spin it (180 lands switch). Steer held as you hop
// (or as you let go) with a rail beside you in reach on that side: a transfer onto it.
// Rail items (R token ~ suffix, q.items): a bar across it to hop (or be knocked off), tokens at hop height to take
// (hype and a little rail speed), gaps in it to hop across (or drop off there).
const RAIL_STANCES = [
  { name: '50-50', a: 0 }, { name: 'Nosegrind', a: 0 }, { name: 'Crooked', a: Math.PI / 4 }, { name: 'Boardslide', a: Math.PI / 2 }, { name: 'Lipslide', a: -Math.PI / 2 },
];
const RAIL_TAP = 0.22, HOP_V = 120, HOP_G = 480, XFER_REACH = 140, RAIL_BAR_CLEAR = 10, RAIL_TOK_Z = 8;
const RAIL_PTS = { switch: 150, chain: 50, hop: 120, half: 150, xfer: 300, bar: 250, tok: 100, gap: 400 };

// items behind where we got on are passed already
function railItemsReset(r, q, u) { r.itemHit = q.items ? q.items.map(it => it.u + (it.len || 0) < u + 4) : null; }
const railGapAt = (q, u) => !!q.items && q.items.some(it => it.kind === 'gap' && u > it.u - 6 && u < it.u + it.len + 6);

// a switch-up to stance k (1-4), or the next one (0)
function railSwitch(r, k) {
  if (!k) k = r.stK === 0 ? 3 : r.stK === 4 ? 1 : r.stK + 1; // the cycle: boardslide, lipslide, nosegrind, crooked
  if (k === r.stK) return;
  const S = RAIL_STANCES[k];
  r.chain++; r.stance = S.a; r.stK = k; r.swT = 0.25; r.grindName = (r.grindFlip ? 'Switch ' : '') + S.name;
  addTrick(r, { name: (r.chain > 1 ? 'to ' : '') + r.grindName, pts: RAIL_PTS.switch + RAIL_PTS.chain * Math.min(6, r.chain), sketchy: false });
  r.balV += (r.rng() - 0.5) * 1.4;
  emit(r, { k: 'switchup', name: S.name });
}

// a rail beside this one on that side (-1 left, +1 right; 0 either) to transfer onto, or null
function railNeighbour(r, q, R, side) {
  let best = null, bd = Infinity;
  const lx = r.x + R.tx * r.railSpeed * 0.25, ly = r.y + R.ty * r.railSpeed * 0.25;
  for (const q2 of r.rails) {
    if (q2 === q) continue;
    const P = railProject(q2, lx, ly);
    if (P.u < 0 || P.u > q2.L - 30) continue;
    const R2 = railAt(q2, P.u), d = -(R2.x - r.x) * R.ty + (R2.y - r.y) * R.tx;
    if ((side && Math.sign(d) !== side) || Math.abs(d) > XFER_REACH || Math.abs(d) < 12 || Math.abs(R2.z - R.z) > 30) continue;
    if (Math.abs(d) < bd) { bd = Math.abs(d); best = q2; }
  }
  return best;
}

function stepGrind(C, r, inp, run) {
  let q = r.rail;
  r.grindT += DT;
  let R = railAt(q, r.railU);
  // rail speed rule (Matt, 2026-12-14): on a rail you ride PH.railK x your entry speed. It reaches that in ~0.3 s and holds it;
  // the rail's own slope still nudges it (down a kinked rail faster), boost raises it
  // A bridge's guard rails (q.guard) keep the old slow-rail physics: their run-ins feed jumps built for that speed
  if (q.guard) r.railSpeed += (PH.fall * C.gr[r.i] * 0.45 - PH.grav * 0.5 * R.slope - 0.0015 * r.railSpeed * r.railSpeed) * DT;
  else r.railSpeed += ((r.railTarget - r.railSpeed) * 6 - PH.grav * 0.5 * R.slope) * DT;
  if (r.boosting = inp.boost && r.hype > 0.01) { if (q.guard) r.railSpeed += PH.boost * 0.5 * DT; else r.railTarget = Math.min(PH.maxSpeed, r.railTarget + PH.boost * 0.5 * DT); r.hype -= PH.boostDrain * DT; }
  r.railSpeed = Math.max(60, r.railSpeed);
  r.railU += r.railSpeed * DT;
  // slide onto the rail's line; a transfer slides across the whole hop
  if (r.xferT > 0) { r.railOff -= r.railOff * Math.min(1, DT / r.xferT); r.xferT = Math.max(0, r.xferT - DT); } else r.railOff *= Math.exp(-14 * DT);
  R = railAt(q, r.railU);
  const rs = r.railSpeed;
  // switch-ups: a fresh grab
  const gk = inp.gk || 0, gIn = gk || (inp.grab ? (inp.up ? 1 : inp.down ? 2 : inp.steer < -0.5 ? 3 : inp.steer > 0.5 ? 4 : 5) : 0) || (inp.switchup ? 5 : 0);
  r.swT = Math.max(0, r.swT - DT);
  if (r.grindT <= DT * 1.5) r.gkWas = gIn; // a grab still held from the air must be let go first
  if (gIn && gIn !== r.gkWas && !r.hopOn && r.swT <= 0) railSwitch(r, gIn === 5 ? 0 : gIn);
  r.gkWas = gIn;
  r.stanceA += (r.stance - r.stanceA) * Math.min(1, DT * 22);
  // presses: up holds a nosepress, down a tailpress. Each held press scores as its own trick when
  // you change it or leave the rail, and makes the balance a little twitchier.
  const press = inp.grab ? 0 : inp.up && !inp.down ? 1 : inp.down && !inp.up ? 2 : 0;
  if (press !== r.press) { scorePress(r); r.press = press; r.pressT = 0; }
  r.pressT += DT;
  // jump: a tap hops along the rail, a held press let go ollies off it (bots ask for a hop with inp.hop)
  const released = !inp.jump && r.jumpWas;
  const tap = inp.hop || (released && r.jHold < RAIL_TAP && !r.bot);
  const jumpOff = released && !tap;
  if (inp.jump) { r.jHold += DT; if (Math.abs(inp.steer) > 0.6) r.jSteer = Math.sign(inp.steer); } else r.jHold = 0;
  r.jumpWas = inp.jump;
  if (inp.jump) r.load = Math.min(1, r.load + DT * 2.6);
  if (tap && !r.hopOn) {
    r.hopOn = true; r.hopV = HOP_V; r.hopZ = 0.01; r.hopSpin = 0; r.hopDid = false;
    const side = inp.xfer != null ? inp.xfer : Math.abs(inp.steer) > 0.6 ? Math.sign(inp.steer) : r.jSteer || 0;
    r.hopLock = !!side; // the steer that asked for a transfer does not also spin it, until it is let go
    const q2 = side ? railNeighbour(r, q, R, side) : null;
    if (q2) {
      const P = railProject(q2, r.x, r.y);
      r.xferFrom = q; r.rail = q = q2; r.railU = Math.max(0, P.u); r.railOff = P.v; r.xferT = 2 * HOP_V / HOP_G;
      railItemsReset(r, q2, r.railU); R = railAt(q, r.railU);
      emit(r, { k: 'grind', on: true, q: q.idx, xfer: true });
    }
    emit(r, { k: 'hop' });
  }
  r.jSteer = inp.jump ? r.jSteer : 0;
  if (r.hopOn) {
    r.hopV -= HOP_G * DT; r.hopZ += r.hopV * DT;
    if (r.hopLock && Math.abs(inp.steer) < 0.3) r.hopLock = false;
    if (!r.hopLock) r.hopSpin += inp.steer * 14 * DT;
    r.bal *= Math.exp(-5 * DT); r.balV *= Math.exp(-5 * DT); // weight off the rail: the needle settles
    if (r.hopZ <= 0) {
      r.hopOn = false; r.hopZ = 0;
      const halves = Math.round(r.hopSpin / Math.PI); r.hopSpin = 0;
      if (halves & 1) { r.grindFlip = r.grindFlip ? 0 : Math.PI; r.grindName = r.grindFlip ? 'Switch ' + r.grindName : r.grindName.replace(/^Switch /, ''); }
      const nm = (halves ? Math.abs(halves) * 180 + ' ' : '') + (r.xferFrom ? 'Transfer' : 'Hop');
      if (halves || r.xferFrom) addTrick(r, { name: nm, pts: (r.xferFrom ? RAIL_PTS.xfer : RAIL_PTS.hop) + RAIL_PTS.half * Math.abs(halves), sketchy: false });
      r.xferFrom = null;
      emit(r, { k: 'hopland' });
    }
  }
  // carts rolling along it (48_movers.js): hop them or be knocked off
  if (q.run && railRunStep(C, r, q)) { endGrind(r, false); r.z = R.z; bail(r, 'KNOCKED OFF', false, 'cart'); return; }
  // what stands on the rail
  if (q.items) for (let j = 0; j < q.items.length; j++) {
    const it = q.items[j];
    if (r.itemHit[j] || r.railU < it.u) continue;
    if (it.kind === 'bar') {
      r.itemHit[j] = true;
      if (r.hopZ < RAIL_BAR_CLEAR) { endGrind(r, false); r.z = R.z; bail(r, 'KNOCKED OFF', false, 'rail-bar'); return; }
      r.hopDid = true; addTrick(r, { name: 'Bar Hop', pts: RAIL_PTS.bar, sketchy: false });
    } else if (it.kind === 'tok') {
      if (r.railU > it.u + 24) { r.itemHit[j] = true; continue; } // passed under it
      if (r.hopZ < RAIL_TOK_Z) continue;
      r.itemHit[j] = true; r.hopDid = true;
      r.hype = Math.min(1, r.hype + 0.12); r.railTarget = Math.min(PH.maxSpeed, r.railTarget + 25);
      addTrick(r, { name: (C.def.railItems && C.def.railItems.tokName) || 'Token', pts: RAIL_PTS.tok, sketchy: false });
      emit(r, { k: 'railtok', q: q.idx, j });
    } else if (it.kind === 'gap') {
      if (r.railU <= it.u + it.len) { if (!r.hopOn) { endGrind(r, true); r.a = r.airA = Math.atan2(R.ty, R.tx) + r.grindFlip; launch(r, 10, ''); return; } continue; }
      r.itemHit[j] = true; r.hopDid = true; addTrick(r, { name: 'Rail Gap', pts: RAIL_PTS.gap, sketchy: false });
    }
  }
  // balance: it wanders and grows, bends throw you outward. The needle shows where your weight is:
  // push the other way to bring it back to the middle. (Off the rail in a hop it rests.)
  if (!r.hopOn) {
    const noise = (r.rng() - 0.5) * 3.2 * (r.grindT < 0.3 ? 0.5 : 1) * (press ? 1.35 : 1);
    r.balV += (noise + r.bal * 1.5 + inp.steer * 4.2 + R.kappa * rs * rs * 0.004) * DT;
    r.balV *= 1 - 1.2 * DT;
    r.bal += r.balV * DT;
  }
  const ta = Math.atan2(R.ty, R.tx);
  r.x = R.x - R.ty * r.railOff; r.y = R.y + R.tx * r.railOff;
  r.vx = R.tx * rs; r.vy = R.ty * rs; r.z = R.z + r.hopZ;
  r.a = ta + r.grindFlip + r.stanceA + r.hopSpin + r.bal * 0.25;
  r.hype = Math.min(1, r.hype + 0.1 * DT);
  r.speed = rs;
  if (Math.abs(r.bal) > 1) { endGrind(r, false); bail(r, 'BAIL', false, 'rail-balance'); return; }
  if (r.railU >= q.L - 2 || jumpOff) {
    const hop = r.hopOn, hv = r.hopV;
    endGrind(r, true);
    // leave along the rail, keeping whichever end was leading
    r.a = r.airA = ta + r.grindFlip;
    if (!jumpOff && !hop && R.z < 4) return; // off the end of a box: back on the snow
    const vz = hop ? Math.max(25, hv) : Math.max(25, R.slope * rs + (jumpOff ? PH.ollie + 20 + PH.ollieLoad * r.load : 40));
    throwAssist(C, r, vz);
    launch(r, vz, '');
  }
}

// Matt: a rail (or a kicker) must never throw you off the course when you leave it. If the exit heading would
// carry you past the piste edge before you land and settle, bend it toward the fall line (same speed).
// Secret lanes are left alone: riding out to them is the point.
function throwAssist(C, r, vz) {
  const q0 = locate(C, r.x, r.y, r.i), i = q0.i;
  if (C.F.secret.length && secretAt(C, q0.s, q0.lat)) return;
  if (flightCatches(C, r, vz)) return;
  const a = C.a[i], ca = Math.cos(a), sa = Math.sin(a);
  const sp = Math.hypot(r.vx, r.vy); if (sp < 1) return;
  const va = r.vx * ca + r.vy * sa, vl = -r.vx * sa + r.vy * ca;
  const g = PH.grav, z = Math.max(0, r.z);
  const T = clamp((vz + Math.sqrt(vz * vz + 2 * g * z)) / g, 0.4, 2.6) + 0.6; // air time off this height, plus a moment to settle
  // where a heading with lateral speed nl ends up, in the run's own frame there (the run bends under you)
  const land = nl => {
    const na = Math.sqrt(Math.max(0, sp * sp - nl * nl)) * (va < 0 ? -1 : 1);
    let worst = -1e9;
    for (const f of [0.3, 0.55, 0.8, 1]) {
      const q = locate(C, r.x + (na * ca - nl * sa) * T * f, r.y + (na * sa + nl * ca) * T * f, clamp(i + Math.round(na * T * f / STEP), 0, C.n - 1));
      worst = Math.max(worst, Math.abs(q.lat) - C.hw[q.i] + 40);
    }
    return worst;
  };
  if (land(vl) <= 0) return;
  // bend toward the fall line, and a little back in, only as far as it takes
  const side = Math.sign(locate(C, r.x + r.vx * T, r.y + r.vy * T, clamp(i + Math.round(va * T / STEP), 0, C.n - 1)).lat) || 1, nIn = -side * sp * 0.35;
  // first heading from the rail's own toward that which stays on the run; none: the one that strays least
  let best = nIn, bw = Infinity;
  for (let k = 1; k <= 24; k++) {
    const nl = vl + (nIn - vl) * k / 24, w = land(nl);
    if (w <= 0) { best = nl; break; }
    if (w < bw) { bw = w; best = nl; }
  }
  setV(best);
  function setV(nl) {
    const na = Math.sqrt(Math.max(0, sp * sp - nl * nl)) * (va < 0 ? -1 : 1);
    const d = angDiff(Math.atan2(na * sa + nl * ca, na * ca - nl * sa), Math.atan2(r.vy, r.vx));
    r.vx = na * ca - nl * sa; r.vy = na * sa + nl * ca;
    r.a += d; r.airA = r.a; // the board turns with you
    r.railAssist = (r.railAssist || 0) + 1;
  }
}

// a flight that comes down onto a rail before the snow is left alone by throwAssist (the rail is on the course): Hull
// Graveyard's chain aims each bow across the next hull's gunwale, some of them toward the piste edge. Straight flight,
// the same tests as tryMount (in air), sampled every 1/60 s
function flightCatches(C, r, vz) {
  const sp = Math.hypot(r.vx, r.vy), cap = RAIL_CAP_AIR + 0.02 * sp;
  for (let t = 1 / 60; t < 1.5; t += 1 / 60) {
    const x = r.x + r.vx * t, y = r.y + r.vy * t, z = r.z + vz * t - PH.grav * t * t / 2, vzt = vz - PH.grav * t;
    if (z < terrainAt(C, x, y)) return false;
    if (vzt >= 80) continue;
    for (const q of r.rails) {
      if (q === r.lastRail || (q.noBot && r.bot) || x < q.x0 - cap || x > q.x1 + cap || y < q.y0 - cap || y > q.y1 + cap) continue;
      const P = railProject(q, x, y), u = P.u;
      if (u < 0 || u > q.L - 8 || Math.abs(P.v) > cap || railGapAt(q, u)) continue;
      const R = railAt(q, u);
      if (z < R.z - 3 || z > R.z + 18 || r.vx * R.tx + r.vy * R.ty < sp * 0.6) continue;
      return true;
    }
  }
  return false;
}

const PRESS_NAME = ['', 'Nosepress', 'Tailpress'];
function scorePress(r) {
  if (!r.press || r.pressT < 0.3) return;
  addTrick(r, { name: (r.grindFlip ? 'Switch ' : '') + PRESS_NAME[r.press], pts: Math.round((140 + r.pressT * 360) / 5) * 5, sketchy: false });
}

function endGrind(r, clean) {
  const t = r.grindT;
  if (clean) scorePress(r);
  r.press = 0; r.hopOn = false; r.hopZ = 0; r.xferT = 0; r.xferFrom = null;
  r.lastRail = r.rail; r.railCool = 0.3; r.tzN = 0;
  r.rail = null;
  emit(r, { k: 'grind', on: false });
  if (clean && t > 0.15) addTrick(r, { name: r.grindName, pts: Math.round((100 + t * 260) / 5) * 5, sketchy: false });
}

const OOB_T = 2.5; // seconds allowed far outside the run
const GAP_PTS = 3000, GAP_BACK = 240; // corner cut (A): points for making it; a miss puts you this far before its kicker
const GAP_HOP = 300, GAP_SHORT = 40; // down on the run between lip + GAP_HOP and the deck (ls - GAP_SHORT): short, in the bends
// why: what caused it (instrumentation for tests and tuning; the HUD shows msg)
function bail(r, msg, respawn, why) {
  if (r.bail > 0) return;
  r.bail = 1.25; r.air = false; r.rail = null; r.vz = 0; r.tzN = 0;
  r.bailSpeed = speedOf(r); r.respawn = !!respawn; r.bailWhy = msg;
  r.bailS = r.s; r.bailCrack = null; // where you went down: no reset puts you further along than this
  // how many times you have gone down without getting past the furthest spot (trapS): the reset takes you round what keeps
  // catching you (respawnRound), and in the end past it (respawnPast)
  if (r.trapS != null && r.bailS < r.trapS + TRAP_R) r.trapN++; else { r.trapS = r.bailS; r.trapN = 1; }
  // missed a corner cut (into the trees, or down off the run): back to the run-in before its kicker
  if (r.gap) { const g = r.gap; r.gap = null; r.respawn = true; r.gi = clamp(Math.round((g.s - GAP_BACK) / STEP), 0, 1e9); r.glat = g.k.lat; r.bailS = Math.min(r.bailS, g.s - GAP_BACK); }
  const c = r.combo;
  if (c.mult) emit(r, { k: 'lost', pts: c.pts * c.mult });
  c.mult = 0; c.pts = 0; c.names = [];
  emit(r, { k: 'bail', msg, why: why || msg });
}

function stepBail(C, W, r, run) {
  r.bail -= DT;
  // tumble to a stop, but never along the run past where you went down (a crash can't carry you
  // through a tree or over a crevasse)
  const f = Math.exp((r.bailCrack ? -14 : -2.6) * DT); // into a crevasse: you stop in the slot and drop (60_render)
  r.vx *= f; r.vy *= f;
  r.x += r.vx * DT; r.y += r.vy * DT;
  const q0 = locate(C, r.x, r.y, r.i);
  // (a crevasse fall stays in the slot where you went in: the respawn uses the spot before its lip, r.gi)
  if (q0.s > r.bailS && !r.bailCrack) { const P = trackPoint(C, r.bailS, q0.lat); r.x = P.x; r.y = P.y; const tx = Math.cos(P.a), ty = Math.sin(P.a), va = r.vx * tx + r.vy * ty; if (va > 0) { r.vx -= tx * va; r.vy -= ty * va; } q0.s = r.bailS; }
  r.i = q0.i;
  r.z = groundAt(C, r.x, r.y, r.i, r.kicks).z; r.speed = speedOf(r);
  if (r.bail <= 0) {
    r.bail = 0;
    const q = locate(C, r.x, r.y, r.i);
    // where to pick up: off course and crevasses go back to the last clean spot; any other crash
    // stays where it stopped if that lane is clear ahead, else the nearest clear lane at or behind it
    let s0 = Math.min(q.s, r.bailS), lat0 = q.lat;
    if (r.respawn && r.gi != null) { s0 = Math.min(r.gi * STEP, r.bailS); lat0 = r.glat; }
    // the same spot again: a lane clear past it (from just before a crevasse's lip); again and again: on the far side of it
    const ck = r.bailCrack, round = (r.trapN >= TRAP_OVER && respawnPast(C, W, r.trapS, lat0, ck)) || (r.trapN >= TRAP_N ? respawnRound(C, W, ck && ck.w < LONG_HOLE ? Math.min(r.bailS, crackEdge(ck, lat0) - 40) : s0, lat0, r.trapS) : null);
    const stay = !round && !r.respawn && Math.abs(q.lat) <= C.hw[q.i] * 0.6 && respawnClear(C, W, q.s, q.lat) && respawnOpen(C, W, q.s, q.lat);
    const P = round || (stay ? null : respawnSpot(C, W, s0, lat0, r.bailCrack));
    if (P) { r.x = P.x; r.y = P.y; r.i = locate(C, P.x, P.y, P.i).i; }
    r.px = r.x; r.py = r.y;
    const a = C.a[r.i];
    // a reset gets a rolling start (enough to clear a crevasse off its kicker); a crash where you stopped picks up slower
    const sp = r.respawn || P ? Math.max(200, r.bailSpeed * 0.5) : Math.max(90, r.bailSpeed * 0.35);
    r.a = a; r.vx = Math.cos(a) * sp; r.vy = Math.sin(a) * sp; r.pa = a;
    // board down again: a crash mid-flip or mid-spin must not leave the rider drawn upside down until the next jump
    r.flip = 0; r.flipRate = 0; r.spin = 0; r.spinRate = 0; r.grab = -1; r.grabbed = -1; r.load = 0; r.sketch = 0;
    r.gi = r.i; r.glat = locate(C, r.x, r.y, r.i).lat; r.backS = r.i * STEP; // backS: for the bots (51_bots.js holeBotLat)
    r.hitT = 0.8; // a moment of no collisions so you do not chain-bail into the same tree
    emit(r, { k: 'recover', respawn: r.respawn, why: r.bailWhy });
  }
}

// ----- where a reset puts you -----
// Clear: on the piste with room each side, and nothing in the next RESPAWN_RUN units of that lane
// that stops you: a solid (tree, rock, built prop), an inflatable, a tree island, the groomer's
// stretch, a crevasse, a gate on a beat (portcullis, drawbridge, sluice), a rail about to snap you on just before its bar.
const RESPAWN_RUN = 260;
const LONG_HOLE = 300; // a hole this long runs beside the lane (Rime Temple's causeway) rather than across it
// drift: how fast the lane slides toward the middle of the run (0: straight down it), see respawnOpen
// slack: extra room round a mover's stretch (respawnSpot asks for some, so a lane never sits on the boundary)
// snug: only the board's own width of the lane, for stretches so full that no wider one is near (Winter Capital's mall)
// run: how far ahead to look (RESPAWN_RUN)
function respawnClear(C, W, s, lat0, slack, drift, snug, run) {
  run = run || RESPAWN_RUN;
  slack = slack || 0;
  // the lane widens ahead (you will steer a little as you get going), but not past what a floor beside a long hole has
  const beside = C.F.crack.some(k => k.w >= LONG_HOLE && s > k.s - RESPAWN_RUN && s < k.s + k.w);
  // a long hole straight ahead can't be jumped, only gone round: that takes more room than the run-up
  if (!drift) for (const k of C.F.crack) if (k.w >= LONG_HOLE && k.s > s && k.s < s + 420 && lat0 > k.l0 - 16 && lat0 < k.l1 + 16) return false;
  for (let d = 0; d <= run; d += 20) {
    const ss = s + d, i = clamp(Math.round(ss / STEP), 0, C.n - 1);
    const lat = drift ? lat0 - Math.sign(lat0) * Math.min(Math.abs(lat0), Math.max(0, d - 40) * drift) : lat0;
    const wide = drift || snug ? 0 : d * 0.15;
    if (Math.abs(lat) > C.hw[i] - 24) return false;
    for (const isl of C.F.island) if (ss > isl.s0 - 20 && ss < isl.s1 + 20 && Math.abs(lat - isl.lat) < isl.hw + 24) return false;
    if (C.F.crack.length && (crackAt(C, ss, lat) || crackAt(C, ss, lat - 16) || crackAt(C, ss, lat + 16))) return false;
    if (C.F.tor.length && torAt(C, ss, lat, (drift || snug ? 14 : 30 + d * 0.3) + slack)) return false; // tors stand in slaloms: the lane widens ahead, as for props
    if (d <= 140 && C.F.logs && C.F.logs.length && logNear(C, ss, lat, 16 + slack)) return false; // a fallen log across the lane
    if (railBarNear(C, ss, lat, 44 + slack)) return false;
    if (W) {
      for (const mv of W.movers) if (ss > mv.s0 - 40 && ss < mv.s0 + mv.len + 40 && Math.abs(lat - mv.lat) < 50 + slack + wide) return false;
      for (const L of W.lifts) if (L.prof && L.botBrake && ss > L.s - 40 && ss < L.s + 10 && Math.abs(lat - L.lat) < L.w + 10 + slack) return false; // it may be shut when you get there (48_movers.js)
      for (const L of W.lifts) if (L.grade && ss > L.s - 40 && ss < L.s + 10) return false; // a level crossing: the train may be on it
      const P = trackPoint(C, ss, lat), band = (drift ? 12 : snug ? 14 : beside ? Math.min(40, 20 + wide) : 20 + wide) + slack; // slack: the spot is picked with a margin, so a re-check from where you end up passes
      let hit = false;
      forNear(W, P.x, P.y, 48 + band, (o) => {
        const fl = W.ofl[o];
        if (hit || fl & (OB_GONE | OB_NOCOL | OB_KNOCK)) return;
        if (fl & OB_HANG && W.oz[o] + W.oz0[o] - terrainAt(C, W.ox[o], W.oy[o]) > RIDER_TALL + 2) return; // only a low hanging edge (a footbridge's end) is in the way
        const rad = W.ocol[o];
        if (rad && Math.hypot(P.x - W.ox[o], P.y - W.oy[o]) < rad + band) hit = true;
      });
      if (hit) return false;
    }
  }
  return true;
}
// Open: off to one side, most riders head back toward the middle, so nothing solid may stand in that way either
function respawnOpen(C, W, s, lat) {
  return Math.abs(lat) < 20 || ([0.2, 0.4, 0.65].every(k => respawnClear(C, W, s, lat, 0, k)));
}
// a bar or a break on a rail near (s, lat): a rail you roll onto there gives you no time to hop it
function railBarNear(C, s, lat, m) {
  for (const q of C.F.rail) {
    if (!q.items || s < q.s - 20 || s > q.s + q.len + 20) continue;
    for (const it of q.items) {
      if (it.kind === 'tok' || Math.abs(q.s + it.u - s) > 30) continue;
      const R = railAt(q, it.u), L = locate(C, R.x, R.y, clamp(Math.round((q.s + it.u) / STEP), 0, C.n - 1));
      if (Math.abs(L.s - s) <= 14 && Math.abs(L.lat - lat) < m) return true;
    }
  }
  return false;
}
// is a long hole between these two lanes at s?
function holeBetween(C, s, a, b) {
  for (const k of C.F.crack) if (k.w >= LONG_HOLE && s > k.s - 20 && s < k.s + k.w && Math.max(a, b) > k.l0 && Math.min(a, b) < k.l1) return true;
  return false;
}
// The clear lane that costs least, at s0 or behind it (never ahead): how far back it is, plus RESPAWN_SHUT if the way
// to the middle is not open, plus RESPAWN_SNUG if it is only just wide enough, plus RESPAWN_ACROSS if it is over a long
// hole from where you were (a crash on the wide floor must not put you on the narrow causeway). Before a crevasse that a
// kicker is there to carry you over, start before that kicker and in line with it (RESPAWN_OFF for a lane that isn't:
// riding straight on has to take you up it).
const RESPAWN_SHUT = 300, RESPAWN_SNUG = 1200, RESPAWN_ACROSS = 900, RESPAWN_OFF = 500;
function respawnSpot(C, W, s0, lat0, ck) {
  let aim = null; // the kicker's lane, after a fall it would have carried you over
  // (and if that kicker stands on a strip between two holes, before the first one's kicker: Ice Coast's quay)
  for (let c = ck; c && c.w >= 60;) {
    const e = crackEdge(c, clamp(lat0, c.l0, c.l1)), at = c;
    const k = C.F.kick.filter(k => k.s < e && k.s > e - 700).pop();
    c = null; if (!k) break;
    s0 = Math.min(s0, k.s - 320); lat0 = aim = k.lat;
    c = C.F.crack.find(q => q !== at && q.w >= 60 && q.w < LONG_HOLE && q.s < k.s && q.s + q.w > s0 && k.lat > q.l0 && k.lat < q.l1);
  }
  // props that span the run (a slanting wall): going down on or just before one puts you back above it
  for (const p of C.F.prop) {
    const P = typeof PROPS !== 'undefined' && PROPS[p.kind], rb = P && P.respawnBack && P.respawnBack(p.o || {});
    if (rb && s0 > p.s + rb[0] - RESPAWN_RUN && s0 < p.s + rb[1]) s0 = Math.min(s0, p.s + rb[0] - RESPAWN_RUN - 40);
  }
  let best = null, cost = 1e9;
  for (let back = 0; back <= 2000 && back < cost; back += 40) {
    const s = Math.max(C.startS, s0 - back), i = clamp(Math.round(s / STEP), 0, C.n - 1);
    let hw = C.hw[i]; // the narrowest the piste gets over the run-up, so a narrowing edge doesn't leave you on the lip
    for (let j = i; j <= Math.min(C.n - 1, i + Math.ceil(RESPAWN_RUN / STEP)); j++) hw = Math.min(hw, C.hw[j]);
    hw -= 30;
    // toward the middle: more room to steer. Beside holes (a shelf between slots) straight to the middle lane: a narrow
    // shelf is a lane you choose, not one to be dropped on at a standstill. (Beside a long hole: your own side of it.)
    const holes = C.F.crack.some(k => k.w < LONG_HOLE && k.s + k.w > s - 40 && k.s < s + RESPAWN_RUN + 160 && k.l1 - k.l0 < 1e4);
    const pref = aim != null ? clamp(aim, -hw, hw) : holes ? 0 : clamp(lat0, -C.hw[i] * 0.5, C.hw[i] * 0.5), lats = [pref];
    for (let l = -hw; l <= hw; l += 20) lats.push(l);
    lats.sort((a, b) => Math.abs(a - pref) - Math.abs(b - pref));
    for (const l of lats) {
      const c = back + (holeBetween(C, s, l, lat0) ? RESPAWN_ACROSS : 0) + (aim != null && Math.abs(l - aim) > 12 ? RESPAWN_OFF : 0);
      if (c >= cost) continue;
      let q = c;
      if (!respawnClear(C, W, s, l, 8)) { q += RESPAWN_SNUG; if (q >= cost || !respawnClear(C, W, s, l, 2, 0, true)) continue; }
      if (!respawnOpen(C, W, s, l)) { q += RESPAWN_SHUT; if (q >= cost) continue; }
      cost = q; best = trackPoint(C, s, l); best.i = i;
      if (cost === back) return best;
    }
    if (s <= C.startS) break;
  }
  if (best) return best;
  const s = Math.max(C.startS, s0 - 200), P = trackPoint(C, s, 0); P.i = clamp(Math.round(s / STEP), 0, C.n - 1);
  return P;
}

// Down TRAP_N times without getting TRAP_R past one spot: the way you are taking isn't working, and the usual reset would line you up
// for it again. So this one looks for a lane that runs clear right past that spot (TRAP_PAST beyond), off any rail with a
// bar or a gap in it, nearest first. null: there is none (something spans the run), and the usual reset stands.
const TRAP_N = 2, TRAP_OVER = 4, TRAP_R = 160, TRAP_PAST = 160, TRAP_BACK = 600;
function respawnRound(C, W, s0, lat0, trapS) {
  for (let back = 0; back <= TRAP_BACK; back += 40) {
    const s = Math.max(C.startS, s0 - back), i = clamp(Math.round(s / STEP), 0, C.n - 1), hw = C.hw[i] - 30, run = Math.max(RESPAWN_RUN, trapS + TRAP_PAST - s), lats = [];
    for (let l = -hw; l <= hw; l += 10) lats.push(l);
    lats.sort((a, b) => Math.abs(a - lat0) - Math.abs(b - lat0));
    for (const l of lats) {
      if (holeBetween(C, s, l, lat0) || railTrapNear(C, s, s + run, l) || !respawnClear(C, W, s, l, 2, 0, true, run)) continue;
      const P = trackPoint(C, s, l); P.i = i; return P;
    }
    if (s <= C.startS) break;
  }
  return null;
}
// Down TRAP_OVER times: nobody should be held at one spot for good, so you are put down just past it (past the hole, if it
// was one), in the clear lane nearest yours. The only reset that puts you further along; the crashes cost far more time.
function respawnPast(C, W, trapS, lat0, ck) {
  const from = ck && ck.w < LONG_HOLE ? Math.max(trapS, crackEdge(ck, clamp(lat0, ck.l0, ck.l1)) + ck.w) : trapS;
  for (let s = from + 40; s < Math.min(from + 1000, C.finishS - 100); s += 40) {
    const i = clamp(Math.round(s / STEP), 0, C.n - 1), hw = C.hw[i] - 30, lats = [];
    for (let l = -hw; l <= hw; l += 10) lats.push(l);
    lats.sort((a, b) => Math.abs(a - lat0) - Math.abs(b - lat0));
    for (const l of lats) if (!railTrapNear(C, s, s + RESPAWN_RUN, l) && respawnClear(C, W, s, l, 2, 0, true)) { const P = trackPoint(C, s, l); P.i = i; return P; }
  }
  return null;
}
// does a rail with a bar or a gap in it run beside this lane, near enough to pull you on (RAIL_MAGNET), between s and s1?
function railTrapNear(C, s, s1, lat) {
  for (const q of C.F.rail) {
    if (q.s > s1 || q.s + q.len < s || !(q.run || q.items && q.items.some(it => it.kind !== 'tok'))) continue;
    for (let u = 0; u <= q.L; u += 30) { const R = railAt(q, u), L = locate(C, R.x, R.y, clamp(Math.round((q.s + u) / STEP), 0, C.n - 1)); if (Math.abs(L.lat - lat) < 46) return true; }
  }
  return false;
}

// Rider height for overhead things: crouched in the air, tucked or loading low on the snow.
const RIDER_TALL = 20, RIDER_LOW = 13;
function collide(W, r, sp, air) {
  if (!W) return;
  if (!air) r.hitT = Math.max(0, r.hitT - DT);
  if (W.movers.length) collideMovers(W, r, sp, air);
  if (W.lifts.length) { collideTrains(W, r, sp, air); for (const L of W.lifts) if (L.collide) L.collide(L, W, r, sp, air); } // level crossings (38_props_over), moving lines with their own hits (48_props_inspo2)
  forNear(W, r.x, r.y, 40, (o) => {
    const fl = W.ofl[o];
    if (fl & (OB_GONE | OB_NOCOL) || r.bail > 0) return;
    if (air && !(fl & (OB_HANG | OB_BOUNCE))) return;
    const rad = W.ocol[o]; if (!rad) return;
    const dx = r.x - W.ox[o], dy = r.y - W.oy[o], d = Math.hypot(dx, dy), min = rad + 4;
    if (d >= min) return;
    if (fl & OB_HANG) {
      // a banner: its bottom edge oz0 above the snow, 8 deep. Rollers (C.rz) lift the snow under it too:
      // oz is the bare terrain, so without them a wire over a roller sat at the head of anyone riding it
      const z0 = W.oz[o] + W.oz0[o] + (W.C.rz[r.i] || 0), top = r.z + (air || r.tuck || r.load > 0.15 ? RIDER_LOW : RIDER_TALL);
      if (top > z0 && r.z < z0 + 8) bail(r, 'SMACKED', false, 'banner');
      return;
    }
    if (r.z - W.oz[o] > W.oh[o]) return;
    if (fl & OB_BOUNCE) {
      if (air && r.vz >= 0) return;
      const nx = dx / (d || 1), ny = dy / (d || 1), vn = r.vx * nx + r.vy * ny;
      if (air) { r.vz = Math.max(170, -r.vz * 0.85); }
      else {
        // most of the speed is kept; the push into it comes back as height and a shove sideways
        if (vn < 0) { r.vx -= nx * vn * 0.35; r.vy -= ny * vn * 0.35; }
        r.vx += nx * 40; r.vy += ny * 40;
        launch(r, 150 + 0.4 * Math.abs(vn), 'bounce');
      }
      emit(r, { k: 'bounce' });
      return;
    }
    if (fl & OB_KNOCK) {
      W.ofl[o] |= OB_GONE;
      W.knocked.push({ o, x: W.ox[o], y: W.oy[o], z: 0, vx: r.vx * 0.8 + dx * 3, vy: r.vy * 0.8 + dy * 3, vz: 90 + sp * 0.2, rot: W.orot[o], vr: (Math.random() - 0.5) * 12, m: W.models[W.om[o]] });
      r.vx *= 0.86; r.vy *= 0.86;
      emit(r, { k: 'knock' });
      return;
    }
    if (r.hitT > 0) { r.x = W.ox[o] + dx / (d || 1) * min; r.y = W.oy[o] + dy / (d || 1) * min; return; }
    // head-on (the push into it is most of your speed) wipes you out; a glancing hit shoulders you off it
    const nx = dx / (d || 1), ny = dy / (d || 1), vn = -(r.vx * nx + r.vy * ny);
    if (sp > 140 && vn > Math.max(140, sp * PH.headOn)) { bail(r, 'WIPEOUT', false, 'hit:' + (W.models[W.om[o]].name || W.om[o])); return; }
    r.x = W.ox[o] + nx * min; r.y = W.oy[o] + ny * min;
    if (sp > 140) { if (vn > 0) { r.vx += nx * vn * 1.2; r.vy += ny * vn * 1.2; } r.vx *= 0.8; r.vy *= 0.8; emit(r, { k: 'scrape' }); }
    else { r.vx *= 0.5; r.vy *= 0.5; }
  });
}

// movers: the lowered blade throws you (a jump scored like any other); the raised blade and the cab
// behind it are solid
function collideMovers(W, r, sp, air) {
  if (r.bail > 0 || r.rail) return;
  for (const mv of W.movers) {
    if (Math.abs(r.s - mv.s0 - mv.len / 2) > mv.len / 2 + 60) continue;
    const m = moverAt(W.C, mv, W.t), cs = Math.cos(m.a), sn = Math.sin(m.a);
    const dx = r.x - m.x, dy = r.y - m.y, along = dx * cs + dy * sn, side = -dx * sn + dy * cs;
    if (Math.abs(side) > 17) continue;  // the blade is 32 wide, the cab 24
    const gz = terrainAt(W.C, r.x, r.y);
    if (air && (r.z - gz > 14 || r.vz > 0)) continue; // rising off the blade clears the cab
    // closing speed along the run: the rider has to be coming down onto the blade
    const vin = r.vx * cs + r.vy * sn;
    // lowered (arrow) or still low: a ramp that throws you; raised (X): a wall
    if (along > -24 && along < -10 && vin > 40 && !air && m.b < 0.5) {
      launch(r, lerp(220, 150, m.b * 2) + Math.min(80, vin * 0.15), 'blade');
      emit(r, { k: 'bounce', blade: true });
      continue;
    }
    if (along > -24 && along < -10 && !air && r.hitT <= 0) {
      if (sp > 140) bail(r, 'WIPEOUT', false, 'groomer-blade');
      else { const push = -24 - along; r.x += cs * push; r.y += sn * push; r.vx *= 0.4; r.vy *= 0.4; }
      continue;
    }
    if (along >= -10 && along < 20 && Math.abs(side) < 13 && r.hitT <= 0) {
      if (sp > 140) bail(r, 'WIPEOUT', false, 'groomer-cab');
      else { const push = along < 5 ? -10 - along : 20 - along; r.x += cs * push; r.y += sn * push; r.vx *= 0.5; r.vy *= 0.5; }
    }
  }
}
