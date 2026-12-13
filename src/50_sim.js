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
  settle: 7, settleLate: 16, // how hard a let-go spin eases to the nearest half turn; settleLate in the last 0.3 s before touchdown
  boost: 300, boostDrain: 0.3, boostCap: 500,
  maxSpeed: 560,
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
  const q = locate(C, r.x, r.y, r.i);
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
    r.oobT = Math.abs(r.lat) > hw + 60 && !sec ? (r.oobT || 0) + DT : 0;
    if (r.oobT > OOB_T) { r.oobT = 0; bail(r, 'OFF COURSE', true, 'oob-timer'); }
    // rooms that change the ground under you (Glasswing's crumbling cornice, 47_rooms.js)
    if (r.bail <= 0 && C.F.room.length) roomRider(C, r, hw);
    if (r.bail <= 0 && C.caves) caveRider(C, r, run); // icicles in an ice cave (63_cave.js)
  }
  if (r.bail > 0) return stepBail(C, W, r, run);
  if (r.rail) return stepGrind(C, r, inp, run);
  if (r.air) return stepAir(C, W, r, inp, run);

  // ----- on the snow -----
  let sp = speedOf(r);
  // surface
  let surfK = SURF_ID[C.sf[i]] || 'pack';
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
    r.z = wasKick.z0 + k.H; throwAssist(C, r, vz); // a kicker must not throw you off the run either
    launch(r, vz, timing > 1 ? 'pop' : '');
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
  // a cliff edge: the ground is suddenly well below. A roll-over or the top of a ramp: the ground
  // keeps curving away faster than gravity for a few steps running
  const d2 = (gvz - prev) / DT;
  r.fallN = d2 < -PH.grav * 1.5 ? r.fallN + 1 : 0;
  // (a spoil mound's crest throws you too when you come over it fast)
  if ((gvz - prev < -40 || r.fallN >= 4) && (nearDrop(C, gnd.j * STEP) || (r.gvz0 >= 40 && lipAt(C, gnd.j, side) > 8 && Math.abs(Math.abs(lat) - hw) < 8) ||
    (r.gvz0 >= 45 && C.mb && moundZ(C, r.s, lat) > 1))) {
    // only real drops and wall tops launch: section blends and tilts just carry you over them
    const vz = Math.max(0, r.gvz0);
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
  r.airA = r.a; r.load = 0; r.tzN = 0; r.crackT = 0; r.fenceX = null;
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
  // grabs: the direction held when you grab picks it
  if (inp.grab && !r.grabWas) {
    r.grab = inp.up ? 1 : inp.down ? 2 : inp.steer < -0.3 ? 3 : inp.steer > 0.3 ? 4 : 0;
    r.grabDirLock = 0.25; // a moment where the grab direction does not also spin/flip
    r.grabbed = r.grab;
  }
  r.grabWas = inp.grab;
  if (!inp.grab) r.grab = -1;
  if (r.grab >= 0) r.grabT += DT;
  const lock = r.grabDirLock > 0; r.grabDirLock = Math.max(0, (r.grabDirLock || 0) - DT);
  // spins: steer; flips: up / down
  if (r.spinCarry && (Math.sign(inp.steer) !== r.spinCarry || Math.abs(inp.steer) <= 0.2 || r.airT > PH.spinCarry)) r.spinCarry = 0;
  const st = lock || r.spinCarry ? 0 : inp.steer, fl = lock ? 0 : (inp.up ? 1 : inp.down ? -1 : 0);
  r.spinHeld = Math.abs(st) > 0.2; r.flipHeld = !!fl;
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
  if ((C.F.tor.length || C.F.gorge.length) && reliefHit(C, r, true)) return;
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
  emit(r, { k: 'land', hard: r.airT > 1, sketchy, sw: r.sw });
  // score it
  const t = scoreTrick(r, Math.abs(halves), flips, sketchy);
  if (t) addTrick(r, t);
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
  pts += Math.round(air * 60);
  if (sketchy) pts *= 0.5;
  pts = Math.round(pts / 5) * 5;
  return { name: parts.join(' '), pts, sketchy };
}

function addTrick(r, t) {
  const c = r.combo;
  c.mult = Math.min(8, c.mult + 1);
  c.pts += t.pts; c.t = COMBO_HOLD; c.names.push(t.name);
  r.hype = Math.min(1, r.hype + t.pts / 2600);
  emit(r, { k: 'trick', name: t.name, pts: t.pts, mult: c.mult, sketchy: t.sketchy });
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
    if (q === r.lastRail && r.railCool > 0) continue;
    if (r.x < q.x0 - m || r.x > q.x1 + m || r.y < q.y0 - m || r.y > q.y1 + m) continue;
    const P = railProject(q, r.x, r.y), u = P.u, v = P.v;
    if (u < (air ? 0 : -2) || u > q.L - 8) continue;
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
  r.railSpeed = Math.max(120, along); r.bal = (r.rng() - 0.5) * 0.2; r.balV = (r.rng() - 0.5) * 0.6; r.grindT = 0;
  // either end of the board can lead; turned well across the rail makes it a boardslide
  const ta = Math.atan2(R.ty, R.tx);
  r.grindFlip = Math.abs(angDiff(r.a, ta)) > Math.PI / 2 ? Math.PI : 0;
  const rem = angDiff(r.a, ta + r.grindFlip);
  r.grindSide = Math.abs(rem) > 0.6 ? Math.sign(rem) : 0;
  r.grindName = (r.grindFlip ? 'Switch ' : '') + (r.grindSide ? 'Boardslide' : '50-50');
  // whatever was done on the way up still counts
  if (fromAir) {
    const halves = Math.round(r.spin / Math.PI);
    const t = scoreTrick(r, Math.abs(halves), Math.round(r.flip / TAU), false);
    if (t && t.name !== 'Air') addTrick(r, t);
  }
  r.spin = 0; r.flip = 0; r.grab = -1; r.press = 0; r.pressT = 0;
  emit(r, { k: 'grind', on: true, q: q.idx });
}

function stepGrind(C, r, inp, run) {
  const q = r.rail;
  r.grindT += DT;
  // gravity along the course still helps a bit, the rail's own slope more; rails are slower than snow
  let R = railAt(q, r.railU);
  r.railSpeed += (PH.fall * C.gr[r.i] * 0.45 - PH.grav * 0.5 * R.slope - 0.0015 * r.railSpeed * r.railSpeed) * DT;
  if (r.boosting = inp.boost && r.hype > 0.01) { r.railSpeed += PH.boost * 0.5 * DT; r.hype -= PH.boostDrain * DT; }
  r.railSpeed = Math.max(60, r.railSpeed);
  r.railU += r.railSpeed * DT;
  r.railOff *= Math.exp(-14 * DT); // slide onto the rail's line
  R = railAt(q, r.railU);
  const rs = r.railSpeed, ta = Math.atan2(R.ty, R.tx);
  // presses: up holds a nosepress, down a tailpress. Each held press scores as its own trick when
  // you change it or leave the rail, and makes the balance a little twitchier.
  const press = inp.up && !inp.down ? 1 : inp.down && !inp.up ? 2 : 0;
  if (press !== r.press) { scorePress(r); r.press = press; r.pressT = 0; }
  r.pressT += DT;
  // balance: it wanders and grows, bends throw you outward. The needle shows where your weight is:
  // push the other way to bring it back to the middle.
  const noise = (r.rng() - 0.5) * 3.2 * (r.grindT < 0.3 ? 0.5 : 1) * (press ? 1.35 : 1);
  r.balV += (noise + r.bal * 1.5 + inp.steer * 4.2 + R.kappa * rs * rs * 0.004) * DT;
  r.balV *= 1 - 1.2 * DT;
  r.bal += r.balV * DT;
  r.x = R.x - R.ty * r.railOff; r.y = R.y + R.tx * r.railOff;
  r.vx = R.tx * rs; r.vy = R.ty * rs; r.z = R.z;
  r.a = ta + r.grindFlip + r.grindSide * Math.PI / 2 + r.bal * 0.25;
  r.hype = Math.min(1, r.hype + 0.1 * DT);
  r.speed = rs;
  const jumpOff = !inp.jump && r.jumpWas;
  r.jumpWas = inp.jump;
  if (inp.jump) r.load = Math.min(1, r.load + DT * 2.6);
  if (Math.abs(r.bal) > 1) { endGrind(r, false); bail(r, 'BAIL', false, 'rail-balance'); return; }
  if (r.railU >= q.L - 2 || jumpOff) {
    endGrind(r, true);
    // leave along the rail, keeping whichever end was leading
    r.a = r.airA = ta + r.grindFlip;
    if (!jumpOff && R.z < 4) return; // off the end of a box: back on the snow
    const vz = Math.max(25, R.slope * rs + (jumpOff ? PH.ollie + 20 + PH.ollieLoad * r.load : 40));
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

const PRESS_NAME = ['', 'Nosepress', 'Tailpress'];
function scorePress(r) {
  if (!r.press || r.pressT < 0.3) return;
  addTrick(r, { name: (r.grindFlip ? 'Switch ' : '') + PRESS_NAME[r.press], pts: Math.round((140 + r.pressT * 360) / 5) * 5, sketchy: false });
}

function endGrind(r, clean) {
  const t = r.grindT;
  if (clean) scorePress(r);
  r.press = 0;
  r.lastRail = r.rail; r.railCool = 0.3; r.tzN = 0;
  r.rail = null;
  emit(r, { k: 'grind', on: false });
  if (clean && t > 0.15) addTrick(r, { name: r.grindName, pts: Math.round((100 + t * 260) / 5) * 5, sketchy: false });
}

const OOB_T = 2.5; // seconds allowed far outside the run
// why: what caused it (instrumentation for tests and tuning; the HUD shows msg)
function bail(r, msg, respawn, why) {
  if (r.bail > 0) return;
  r.bail = 1.25; r.air = false; r.rail = null; r.vz = 0; r.tzN = 0;
  r.bailSpeed = speedOf(r); r.respawn = !!respawn; r.bailWhy = msg;
  r.bailS = r.s; r.bailCrack = null; // where you went down: no reset puts you further along than this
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
    const stay = !r.respawn && Math.abs(q.lat) <= C.hw[q.i] * 0.6 && respawnClear(C, W, q.s, q.lat);
    const P = stay ? null : respawnSpot(C, W, s0, lat0, r.bailCrack);
    if (P) { r.x = P.x; r.y = P.y; r.i = locate(C, P.x, P.y, P.i).i; }
    r.px = r.x; r.py = r.y;
    const a = C.a[r.i];
    // a reset gets a rolling start (enough to clear a crevasse off its kicker); a crash where you stopped picks up slower
    const sp = r.respawn || P ? Math.max(200, r.bailSpeed * 0.5) : Math.max(90, r.bailSpeed * 0.35);
    r.a = a; r.vx = Math.cos(a) * sp; r.vy = Math.sin(a) * sp; r.pa = a;
    // board down again: a crash mid-flip or mid-spin must not leave the rider drawn upside down until the next jump
    r.flip = 0; r.flipRate = 0; r.spin = 0; r.spinRate = 0; r.grab = -1; r.grabbed = -1; r.load = 0; r.sketch = 0;
    r.gi = r.i; r.glat = locate(C, r.x, r.y, r.i).lat;
    r.hitT = 0.8; // a moment of no collisions so you do not chain-bail into the same tree
    emit(r, { k: 'recover', respawn: r.respawn, why: r.bailWhy });
  }
}

// ----- where a reset puts you -----
// Clear: on the piste with room each side, and nothing in the next RESPAWN_RUN units of that lane
// that stops you: a solid (tree, rock, built prop), an inflatable, a tree island, the groomer's
// stretch, a crevasse.
const RESPAWN_RUN = 260;
// slack: extra room round a mover's stretch (respawnSpot asks for some, so a lane never sits on the boundary)
function respawnClear(C, W, s, lat, slack) {
  for (let d = 0; d <= RESPAWN_RUN; d += 20) {
    const ss = s + d, i = clamp(Math.round(ss / STEP), 0, C.n - 1);
    if (Math.abs(lat) > C.hw[i] - 24) return false;
    for (const isl of C.F.island) if (ss > isl.s0 - 20 && ss < isl.s1 + 20 && Math.abs(lat - isl.lat) < isl.hw + 24) return false;
    if (C.F.crack.length && (crackAt(C, ss, lat) || crackAt(C, ss, lat - 16) || crackAt(C, ss, lat + 16))) return false;
    if (C.F.tor.length && torAt(C, ss, lat, 30 + d * 0.3 + (slack || 0))) return false;
    if (d <= 140 && C.F.logs && C.F.logs.length && logNear(C, ss, lat, 16 + (slack || 0))) return false; // a fallen log across the lane // tors stand in slaloms: the lane widens ahead, as for props
    if (W) {
      for (const mv of W.movers) if (ss > mv.s0 - 40 && ss < mv.s0 + mv.len + 40 && Math.abs(lat - mv.lat) < 50 + (slack || 0) + d * 0.15) return false;
      // the lane widens ahead: you will steer a little as you get going
      const P = trackPoint(C, ss, lat), band = 20 + d * 0.15 + (slack || 0); // slack: the spot is picked with a margin, so a re-check from where you end up passes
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
// The nearest clear lane at s0 or behind it (never ahead). Before a crevasse that a kicker is there to
// carry you over, start before that kicker.
function respawnSpot(C, W, s0, lat0, ck) {
  if (ck && ck.w >= 60) {
    const e = crackEdge(ck, clamp(lat0, ck.l0, ck.l1));
    const k = C.F.kick.filter(k => k.s < e && k.s > e - 700).pop();
    if (k) { s0 = Math.min(s0, k.s - 320); lat0 = k.lat; }
  }
  // props that span the run (a slanting wall): going down on or just before one puts you back above it
  for (const p of C.F.prop) {
    const P = typeof PROPS !== 'undefined' && PROPS[p.kind], rb = P && P.respawnBack && P.respawnBack(p.o || {});
    if (rb && s0 > p.s + rb[0] - RESPAWN_RUN && s0 < p.s + rb[1]) s0 = Math.min(s0, p.s + rb[0] - RESPAWN_RUN - 40);
  }
  for (let back = 0; back <= 2000; back += 40) {
    const s = Math.max(C.startS, s0 - back), i = clamp(Math.round(s / STEP), 0, C.n - 1);
    let hw = C.hw[i]; // the narrowest the piste gets over the run-up, so a narrowing edge doesn't leave you on the lip
    for (let j = i; j <= Math.min(C.n - 1, i + Math.ceil(RESPAWN_RUN / STEP)); j++) hw = Math.min(hw, C.hw[j]);
    hw -= 30;
    const pref = clamp(lat0, -C.hw[i] * 0.5, C.hw[i] * 0.5), lats = [pref]; // toward the middle: more room to steer
    for (let l = -hw; l <= hw; l += 20) lats.push(l);
    lats.sort((a, b) => Math.abs(a - pref) - Math.abs(b - pref));
    for (const l of lats) if (respawnClear(C, W, s, l, 8)) { const P = trackPoint(C, s, l); P.i = i; return P; }
    if (s <= C.startS) break;
  }
  const s = Math.max(C.startS, s0 - 200), P = trackPoint(C, s, 0); P.i = clamp(Math.round(s / STEP), 0, C.n - 1);
  return P;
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

// ----- a run: countdown, gates, finish -----
function makeRun(C, W, opts) {
  opts = opts || {};
  const run = { C, W, step: 0, t: -3.2, live: false, done: false, rider: makeRider(C, 'player'), splits: [], ghostRec: [], opts };
  if (opts.grid) { const P = gridPoint(run); Object.assign(run.rider, { x: P.x, y: P.y, px: P.x, py: P.y }); } // a race: its slot in the row on the start line (52_rivals.js)
  refreshNear(C, run.rider);
  return run;
}

// where a rider waits through the countdown: the start line, or its slot on a race grid (opts.grid: { lat, back })
function gridPoint(run) { const g = run.opts.grid; return trackPoint(run.C, run.C.startS - 30 - (g ? g.back : 0), g ? g.lat : 0); }

function stepRun(run, inp) {
  const { C, W } = run, r = run.rider;
  run.step++;
  run.t += DT; SIM_T = run.t;
  if (W) W.t = run.t;
  SIM_W = W; // the bot planner reads movers through this
  if (!run.live && !run.done && run.t >= 0) { run.live = true; const a = C.a[r.i]; r.vx = Math.cos(a) * 110; r.vy = Math.sin(a) * 110; emit(r, { k: 'go' }); }
  if (!run.live && !run.done) { inp = { steer: 0, up: false, down: false, jump: inp.jump, grab: false, boost: false }; }
  if (run.done) inp = finishInput(C, r);
  stepRider(C, W, r, inp, run);
  if (run.done && !r.air && r.bail <= 0 && speedOf(r) < 16) { r.vx *= 0.9; r.vy *= 0.9; } // settle: stand still, don't creep
  if (run.done) corralFence(C, r);
  if (run.done && r.s > C.len - 90) { const k = r.s > C.len - 30 ? 0.5 : 0.85; r.vx *= k; r.vy *= k; } // the corral's end: never off the drawn world
  if (!run.live) { if (!run.done) { const P = gridPoint(run); r.x = r.px = P.x; r.y = r.py = P.y; r.vx = r.vy = 0; } }
  // gates
  if (run.live) {
    const g = C.F.gate[r.nextGate];
    if (g && r.s >= g.s && g.s > C.startS + 50) { run.splits.push(run.t); emit(r, { k: 'split', idx: r.splits.length, t: run.t, gi: r.nextGate }); r.splits.push(run.t); r.nextGate++; }
    else if (g && g.s <= C.startS + 50) r.nextGate++;
    if (r.s >= C.finishS) {
      // interpolate the crossing inside the step
      const prevS = r.s - (speedOf(r) * DT);
      const frac = clamp((C.finishS - prevS) / Math.max(1e-6, r.s - prevS), 0, 1);
      run.time = run.t - DT + frac * DT;
      run.live = false; run.done = true;
      // bank what is pending
      if (r.combo.mult) { r.score += r.combo.pts * r.combo.mult; emit(r, { k: 'bank', pts: r.combo.pts * r.combo.mult, mult: r.combo.mult }); r.combo.mult = 0; r.combo.pts = 0; }
      emit(r, { k: 'finish', t: run.time });
    }
    // ghost: record every 4th step
    if ((run.step & 3) === 0) run.ghostRec.push(Math.round(r.x), Math.round(r.y), Math.round(r.a * 100), Math.round(r.z), r.air ? (r.grab >= 0 ? 2 : 1) : (r.rail ? 3 : r.bail ? 4 : 0), Math.round(r.flip * 100));
  }
}

// Past the finish line the run drives itself: carve across toward the middle of the corral and stand on the
// edge (brake) into a hockey stop, linking turns back if it drifts toward a side. The corral is flat
// (FINISH_FLAT in 40_course), so this always comes to rest on drawn snow.
// past the line the corral's side fences hold: they are knock-over net, so a finished rider carving across used to flatten
// them and come to rest on or outside the fence. Within 16 of the edge the outward part of the speed goes, and a rider
// further out is eased back in. Only for finished riders, so no race time changes
function corralFence(C, r) {
  if (r.s < C.finishS) return;
  const a = C.a[r.i], nx = -Math.sin(a), ny = Math.cos(a), sg = Math.sign(r.lat), over = Math.abs(r.lat) - (C.hw[r.i] - 16);
  if (over <= 0) return;
  const vo = (r.vx * nx + r.vy * ny) * sg;
  if (vo > 0) { r.vx -= nx * sg * vo; r.vy -= ny * sg * vo; }
  if (over > 2) { const k = Math.min(over - 2, 1.5); r.x -= nx * sg * k; r.y -= ny * sg * k; r.px -= nx * sg * k; r.py -= ny * sg * k; }
}
function finishInput(C, r) {
  // in the air (a jump over the line): hands off, land straight; steering there would spin you into a bail
  if (r.air || r.rail) return { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
  const sp = speedOf(r), i = r.i, ta = C.a[i], hw = C.hw[i];
  if (!r.finSide) r.finSide = r.lat > 0 ? -1 : 1;
  if (Math.abs(r.lat) > hw * 0.6) r.finSide = -Math.sign(r.lat); // near a fence: always back toward the middle
  if (r.lat * r.finSide > hw * 0.35) r.finSide = -r.finSide;
  // the slower, the more across the hill: the last of the speed goes in a sideways skid
  const want = ta + r.finSide * (sp > 260 ? 0.9 : sp > 80 ? 1.25 : 1.45);
  const steer = sp < 8 ? 0 : clamp(angDiff(want, r.a) * 2.5, -1, 1);
  return { steer, up: false, down: true, jump: false, grab: false, boost: false };
}

// ----- bot driver: sets the medal times and runs the attract mode -----
let SIM_W = null, SIM_T = 0; // SIM_T: run time, for the bots' timing of icicles (63_cave.js)
function botInput(C, r, skill, mem) {
  const sp = speedOf(r);
  const look = 90 + sp * 0.45;
  const j = clamp(Math.round((r.s + look) / STEP), 0, C.n - 1);
  // where to aim: centre by default, line up with the next kicker, avoid islands
  let lat = mem.R ? mem.R.home(C, r, mem) : 0, kickS = Infinity; // a rival keeps a lane of its own (52_rivals.js)
  // (kickers and rails out in a secret lane are not on the bots' line)
  for (const k of C.F.kick) if (k.s > r.s - 20 && k.s < r.s + 700 && Math.abs(k.lat) < C.hw[clamp(Math.round(k.s / STEP), 0, C.n - 1)] && !(mem.R && mem.R.skipKick(C, r, k, mem))) { lat = k.lat; kickS = k.s; break; }
  // pro in a halfpipe, past the last kicker's landing and with the next one still well ahead:
  // carve from wall to wall
  const ih = clamp(Math.round(r.s / STEP), 0, C.n - 1);
  if (skill === 'pro' && kickS - r.s > 250 + sp * 0.5 && C.xk[ih] === XK_PIPE && C.xa[ih] && Math.abs(r.lat) < C.hw[ih]) lat = C.hw[ih] * 0.8 * ((Math.floor(r.s / 550) & 1) ? 1 : -1);
  for (const isl of C.F.island) if (r.s + look > isl.s0 - 200 && r.s < isl.s1) {
    let side = skill === 'pro' && C.F.rail.some(q => q.s >= isl.s0 - 20 && q.s < isl.s1 && q.lat < isl.lat) ? -1 : 1;
    // already beside it (put back there after a crash): stay on this side, never cut through the trees
    if (mem.R) side = mem.R.side(C, r, isl, side, mem);
    if (r.s > isl.s0 - (skill === 'pro' ? 20 : 300) && Math.abs(r.lat - isl.lat) > isl.hw) side = Math.sign(r.lat - isl.lat);
    lat = isl.lat + side * (isl.hw + (C.hw[j] - isl.hw) * 0.45);
    if (skill !== 'pro') { const kk = C.F.kick.find(k => k.s > r.s && k.s < isl.s1 && Math.sign(k.lat - isl.lat) === side); lat = kk ? kk.lat : lat; }
  }
  // already out in an outer lane, past an off-centre island: hold the middle of that lane till the island ends,
  // whatever line the other island of a three-way split would pick
  const outer = C.F.island.find(isl => r.s > isl.s0 && r.s < isl.s1 && isl.lat && Math.sign(r.lat - isl.lat) === Math.sign(isl.lat));
  if (outer) lat = (outer.lat + Math.sign(outer.lat) * (outer.hw + C.hw[j])) / 2;
  { const vl = roomBotLat(C, r, look, mem); if (vl != null) lat = vl; } // a grown village: ride the main street (47_rooms.js)
  if (mem.R) { const sl2 = mem.R.secret(C, r, look, mem); if (sl2 != null) lat = sl2; } // a rival: secret lanes, side streets
  // pro: follow the line into the next rail it can still reach
  const rq = skill === 'pro' && !r.rail ? botRailPlan(C, r, mem) : null;
  let sl = r.s + look, gain = 2.6;
  if (rq && rq.s - r.s < 450 + sp * 0.3) { sl = r.s + Math.min(look, 60 + sp * 0.25); lat = botRailLat(rq, sl); gain = 4; }
  // a solid prop on the line close ahead: pass it on whichever side we are already
  for (const p of C.F.prop) {
    if (p.gate || p.s < r.s - 40 || p.s > r.s + 150 + sp * 0.6 || !solidProp(p)) continue;
    if (Math.abs(lat - p.lat) < 55) { lat = p.lat + (Math.sign(r.lat - p.lat) || -Math.sign(p.lat) || 1) * 60; break; }
  }
  // a tor on the line close ahead: round it on the side we are already, or toward the middle
  // (twice over, so a line pushed off one tor is checked against its neighbours in a rock band)
  // solid pieces a prop lists (festival sculptures) count as tors here
  if (!C.F.botSolid) { C.F.botSolid = []; for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); } }
  for (const t of C.F.botSolid) {
    if (t.s < r.s - 10 || t.s > r.s + 160 + sp * 0.7) continue;
    // drifting toward the line, the way to it can cross the piece: keep to the side the rider is on
    const band = t.r * 0.6 + 34, ref = Math.abs(r.lat - t.lat) < band ? r.lat : lat;
    if (Math.abs(ref - t.lat) < band || Math.sign(r.lat - t.lat) !== Math.sign(lat - t.lat)) lat = t.lat + (Math.sign(r.lat - t.lat) || 1) * (band + 6);
  }
  for (let pass = 0; pass < 2; pass++) for (const t of C.F.tor) {
    if (t.s + t.r < r.s - 20 || t.s - t.r > r.s + 160 + sp * 0.7) continue;
    if (Math.abs(lat - t.lat) < t.r * 0.6 + 34) lat = t.lat + (Math.sign(lat - t.lat) || Math.sign(r.lat - t.lat) || -Math.sign(t.lat) || 1) * (t.r * 0.6 + 40);
  }
  // a prop gate (weir spillway, rock fins) close ahead: thread the gap, whatever else was planned
  for (const p of C.F.prop) {
    if (!p.gate) continue;
    // a groomer is somewhere along its stretch, not at its token: use where it is now
    const mv = SIM_W && PROPS[p.kind].mover ? SIM_W.movers.find(q => q.s0 === p.s && q.lat === p.lat) : null;
    const m = mv ? moverAt(C, mv, SIM_W.t) : null, ps = m ? m.s : p.s;
    if (!(ps > r.s - 30 && ps < r.s + 250 + sp * 0.9)) continue;
    // an ice cave or a stilt house is a choice, not a forced gate: go through only when already lined up, else keep clear of its walls
    if ((p.kind === 'cave' || p.kind === 'stilthouse') && Math.abs(r.lat - p.lat) > 24) { if (Math.abs(lat - p.lat) < 70) lat = p.lat + (Math.sign(r.lat - p.lat) || -1) * 72; break; }
    lat = p.lat; sl = r.s + look; gain = 2.6;
    // hit the blade only if it will still be down when we get there, else go round it
    if (m) {
      // decide once, about two seconds out, and stick to it: flip-flopping leaves no time to get round
      const eta = Math.max(0, m.s - r.s) / Math.max(60, sp), key = 'mv' + p.s;
      const down = Math.max(bladeAt(mv, SIM_W.t + eta), bladeAt(mv, SIM_W.t + eta * 0.7)) <= 0.3;
      // go round on the side toward the middle of the run (more room), or our own side if it sits central
      const side = p.lat > 12 ? -1 : p.lat < -12 ? 1 : r.lat >= p.lat ? 1 : -1;
      if (mem[key] == null || eta > 2.6) mem[key] = down ? 0 : side;
      if (mem[key] === 0 && !down && eta > 0.5) mem[key] = side; // it will be up after all: still time to go round
      if (mem[key]) lat = p.lat + mem[key] * 50;
    }
    break;
  }
  if (C.caves) lat = caveBotLat(C, r, lat, sp); // keep off icicles about to drop (63_cave.js)
  if (mem.R) { const A = mem.R.aim(C, r, lat, sl); lat = A[0]; sl = A[1]; } // a rival's last word on the line (52_rivals.js)
  const P = trackPoint(C, sl, lat);
  const want = Math.atan2(P.y - r.y, P.x - r.x);
  const inp = { steer: 0, up: !r.rail, down: false, jump: false, grab: false, boost: false }; // no presses on rails: bots set the par
  if (r.air) {
    inp.up = false;
    if (skill === 'pro') {
      // plan a spin that fits the time left in the air
      // height over the snow it will come down on: the lower of here and a moment ahead
      const hz = r.z - Math.min(terrainSL(C, r.s, r.lat), terrainSL(C, r.s + sp * 0.3, r.lat));
      const tLeft = (r.vz + Math.sqrt(Math.max(0, r.vz * r.vz + 2 * PH.grav * hz))) / PH.grav;
      const total = r.airT + tLeft;
      if (mem.plan == null) mem.plan = mem.railHop ? 0 : Math.max(0, Math.floor((total - 0.35) * PH.spinMax / Math.PI * 0.8 * (mem.R ? mem.R.spinK : 1))) * Math.PI;
      if (mem.R) mem.R.air(C, r, inp, total, tLeft, mem);
      if (r.spin < mem.plan - 0.6) inp.steer = 1;
      inp.grab = total > 0.9 && r.airT > 0.15 && tLeft > 0.25;
    }
    return inp;
  }
  mem.plan = null; mem.railHop = false;
  if (r.rail) {
    // lean against the wobble and ahead of the bends
    const R = railAt(r.rail, r.railU);
    inp.steer = -clamp(r.bal * 2 + r.balV * 0.8 + R.kappa * r.railSpeed * r.railSpeed * 0.004 / 4.2, -1, 1);
    // a higher rail next in line: load on this one and jump off so the drop lands on it
    const q2 = skill === 'pro' ? botRailPlan(C, r, mem) : null;
    if (q2 && q2 !== r.rail && q2.z0 > R.z + 3) {
      const rs = r.railSpeed, d = q2.s - r.s, vz = R.slope * rs + PH.ollie + 20 + PH.ollieLoad * r.load, zt = 2 * PH.grav * (q2.z0 + 8 - R.z);
      const tDown = vz * vz > zt ? (vz + Math.sqrt(vz * vz - zt)) / PH.grav : 9;
      inp.jump = (d + 30) / rs > tDown;
      if (!inp.jump && r.jumpWas) mem.railHop = true;
    }
    return inp;
  }
  // riding switch the tail leads: steer by whichever end points the way it is going
  const fwd = r.vx * Math.cos(r.a) + r.vy * Math.sin(r.a) < 0 ? r.a + Math.PI : r.a;
  const err = angDiff(want, fwd);
  inp.steer = clamp(err * gain, -1, 1);
  // way off line (landed wide of a turn): stop tucking so the board can come round
  if (Math.abs(err) > 0.3) inp.up = false;
  if (Math.abs(err) > 0.6 && sp > 250) inp.down = true;
  const curve = Math.abs(angDiff(C.a[j], C.a[r.i]));
  if (curve > 0.5 && sp > 320) { inp.up = false; inp.down = true; }
  if (skill === 'pro') {
    inp.boost = r.hype > 0.3 && curve < 0.25;
    // rails that start high: load an ollie and let go so the drop lands on the rail just past its start
    if (rq && rq.z0 - r.tz > 5) {
      const d = rq.s - r.s, vz = PH.ollie + PH.ollieLoad * r.load, zt = 2 * PH.grav * (rq.z0 - r.tz + 8);
      const tDown = vz * vz > zt ? (vz + Math.sqrt(vz * vz - zt)) / PH.grav : 9;
      if (d > -10 && d < sp * 1.6) { inp.jump = (d + 30) / sp > tDown && d > 0; if (!inp.jump && r.jumpWas) mem.railHop = true; }
    }
    // hold through the lip for a timed pop, unless that would carry it past a rail it is lined up for
    if (r.onKick) inp.jump = !(rq && rq.s - r.s < 1000);
  }
  // a crevasse coming up on our line: load an ollie and let go just before its edge
  for (const c of C.F.crack) {
    // drifting toward a crack's end counts: a bridge is only safe ridden down its middle
    if (r.lat < c.l0 - 22 || r.lat > c.l1 + 22) continue;
    const d = crackEdge(c, clamp(r.lat, c.l0, c.l1)) - r.s;
    if (d > -4 && d < sp * 0.55) { inp.jump = d > 8 + sp * 0.05; if (r.onKick) inp.jump = true; break; }
  }
  // a fallen log across our line: ollie it (47_logyard.js)
  if (C.F.logs && C.F.logs.length) logBotJump(C, r, sp, inp);
  // a level crossing with the train coming: stand on the brakes (38_props_over)
  if (botTrainBrake(r, sp) || (SIM_W && SIM_W.lifts.some(L => L.botBrake && L.botBrake(L, r, sp)))) { inp.up = false; inp.down = true; inp.boost = false; inp.jump = false; }
  // keep low under a banner: no ollies or pops into it
  for (const b of C.F.hang) if (b.s > r.s - 20 && b.s < r.s + sp * 1.1) { inp.jump = false; break; }
  return inp;
}

// a prop the bots must steer round: an obstacle that is not itself ridden (logs and fins are), or the mill shed
function solidProp(p) { const P = PROPS[p.kind], ro = P.role || []; return (ro.includes('obstacle') && !ro.includes('grindable')) || p.kind === 'sawmill' || !!P.botAvoid; } // botAvoid: a grindable prop with a solid core on its lat (wrap rail's boulder)

function botRailPlan(C, r, mem) {
  let q = mem.rail;
  if (q && r.s > q.s + 30) q = mem.rail = null; // ridden or missed: on to the next
  if (!q) for (const c of C.F.rail) {
    if (c.s < r.s + 40 || c.s > r.s + 1100) continue;
    if (Math.abs(c.lat0) > C.hw[clamp(Math.round(c.s / STEP), 0, C.n - 1)]) continue;
    if (Math.abs(c.lat0 - r.lat) > (c.s - r.s) * 0.35) continue;
    if (C.caves && !caveRailOk(C, r, c)) continue; // in an ice cave's colonnade, only rails in our own line (63_cave.js)
    if (mem.R && mem.R.skipRail(C, r, c, mem)) continue; // a rival passes this one up
    // a tree island in the way: only rails on our side of it
    // (while still beside the island, a rail past its end on the far side would mean cutting through the trees)
    if (C.F.island.some(isl => r.s > isl.s0 - 60 && c.s > isl.s0 && (c.s < isl.s1 || r.s < isl.s1 - 40) && Math.sign(c.lat0 - isl.lat) !== Math.sign(r.lat - isl.lat))) continue;
    q = mem.rail = c; break;
  }
  return q;
}
// the lateral line into a rail: its entry tangent extended back up to 120 units, then the rail itself
function botRailLat(q, s) {
  const d = s - q.s;
  if (d >= 0) { const k = Math.min(q.n - 1, d / q.ds), k0 = Math.floor(k), k1 = Math.min(q.n - 1, k0 + 1); return lerp(q.la[k0], q.la[k1], k - k0); }
  const m0 = (q.la[1] - q.la[0]) / q.ds;
  return q.lat0 + m0 * Math.max(d, -120);
}

function simulateBot(C, skill, maxT, W) {
  const run = makeRun(C, W || null);
  const mem = {};
  run.rider.hype = 0;
  while (!run.done && run.t < (maxT || 400)) stepRun(run, botInput(C, run.rider, skill, mem));
  run.rider.events.length = 0;
  return { time: run.done ? run.time : null, score: run.rider.score, run };
}
