// ==== 48_props_inspo.js ====
// Fourth batch of setpiece props, mined from Matt's inspiration board (docs/props_inspo.md): a stair
// set with handrails, a dry-stone wall
// with one gate, a gold rail wrapped round a boulder, an ice-sculpture festival plaza and a grandstand
// whose upper tier hangs over the run. Every one changes the line you ride; none is pure dressing.
//
// Two hooks beyond the PROPS contract in 35_props.js:
//   feats(o, s, lat, F)  called by buildCourse at the token: a prop may push its own drop (F.drop) or
//                        other features so it and the ground it needs stay one token. o.hwc is the
//                        piste half-width the course is easing toward at the anchor.
//   PROP_FX[kind](e, dt) a particle emitter kind for pieces' fx (stepEmitters in 60_render calls it
//                        for any kind it finds here). Render-only: Math.random is fine.
// This file loads after 40_course.js and 47_rooms.js, so it registers its own short token names in
// PROP_TOK and its lights in LIGHT_SRC.

const PI_IN = { gold: 0xf2b630, gold2: 0xffd86a, goldD: 0xb07818, slate: 0x4c5462, slate2: 0x5e6878, slate3: 0x3a404c,
  ice: 0xb8ecfa, ice2: 0x8fd4ee, ice3: 0xdaf6ff, iceD: 0x5fb0d8, stone: 0x8a8478, stone2: 0x9e978a, stoneD: 0x6a655c };
const PROP_FX = {};
const inHw = (o) => (o && (o.hw || o.hwc)) || 120;

// a rail bar drawn by the prop (bar: false), in its own colours: len along x from h0 to h1 above its floor
const _inRail = {};
function inRailSeg(len, h0, h1, pal) {
  h0 = Math.max(1, Math.round(h0)); h1 = Math.max(1, Math.round(h1));
  const k = len + ':' + h0 + ':' + h1 + ':' + pal;
  if (_inRail[k]) return _inRail[k];
  const P = pal === 'gold' ? [PI_IN.gold, PI_IN.gold2, PI_IN.goldD] : pal === 'rope' ? [0xc8a878, 0xe0c898, 0x6a4a2c] : [PR_VIO, PR_LEMON, PR_INK];
  const v = new Vox(len, 3, Math.max(h0, h1) + 2);
  for (let x = 0; x < len; x++) {
    const h = Math.max(1, Math.round(lerp(h0, h1, (x + 0.5) / len)));
    v.box(x, 0, h - 1, x + 1, 3, h + 1, (xx, y, z) => z === h && y === 1 ? P[1] : P[0]);
  }
  const x = len >> 1, h = Math.round(lerp(h0, h1, 0.5));
  if (h > 3) v.box(x - 1, 1, 0, x + 1, 2, h - 1, P[2]);
  const m = v.toModel({}); m.name = 'inrail' + k; m.Nang = 32; m.h = Math.max(h0, h1) + 2; m.vox = v; // m.vox: test/props_bake.js
  return (_inRail[k] = m);
}
// pieces that draw a rail's bar along a spline (lats, hs relative to the anchor), segments ~16 long,
// the way buildWorld draws ordinary rails, so bar: false rails sit on their own models
function inRailPieces(out, ds0, len, lats, hs, pal) {
  const n = Math.max(2, Math.round(len / 16) + 1);
  for (let k = 0; k < n - 1; k++) {
    const t0 = k / (n - 1), t1 = (k + 1) / (n - 1);
    const s0 = ds0 + len * t0, s1 = ds0 + len * t1, l0 = splineAt(lats, t0), l1 = splineAt(lats, t1);
    const seg = Math.round(Math.hypot(s1 - s0, l1 - l0)) + 2;
    out.push({ m: inRailSeg(seg, splineAt(hs, t0), splineAt(hs, t1), pal), ds: (s0 + s1) / 2, dl: (l0 + l1) / 2, rot: Math.atan2(l1 - l0, s1 - s0), col: 0, sort: 'low' });
  }
}

// =============================================================================================
// 1. Stair set (the cabin's stone steps, the isometric map's stairs, an urban jib): a full-width
// roll-over drop with a flight of steps in the middle, concrete cheek walls each side and three
// rails: a handrail inside each cheek and a down-rail in the middle you ollie onto. Ride the rails,
// air the whole set off the lip, or take the snow ramps outside the cheeks.
// =============================================================================================
// one step: a tread w wide, a dark nose line on its downhill edge. 8 x w x 3
function vStairStep(w) {
  const v = new Vox(8, w, 3);
  v.box(0, 0, 0, 8, w, 2, (x, y, z) => z === 1 && hashf(x, y, 41) < 0.35 ? 0xf7fbff : (x + y) % 11 === 0 ? 0xc4ccd6 : 0xe2e8ef);
  v.box(6, 0, 0, 7, w, 2, 0x8a94a2); v.box(7, 0, 0, 8, w, 2, PR_INK);        // the nose: one crisp dark line per step
  v.box(0, 0, 2, 3, w, 3, (x, y) => hashf(x, y, 43) < 0.5 ? 0xf7fbff : -1);  // snow lodged at the back of the tread
  return v;
}
// a cheek wall block, 8 long, banded: solid. 8 x 6 x 9
function vCheek() {
  const v = new Vox(8, 6, 9);
  v.box(0, 0, 0, 8, 6, 8, (x, y, z) => z === 7 ? PR_CONC2 : (x + z) % 7 === 0 ? 0x7a828c : PR_CONC);
  v.box(0, 0, 8, 8, 6, 9, (x, y) => hashf(x, y, 47) < 0.7 ? 0xf7fbff : 0xdfeaf6);
  return prHazard(v, 3);
}
def('prop_cheek', { N: 16, col: 4, outline: 'soft' }, () => vCheek());
// the top landing: paving with a lemon edge where the steps begin. 32 x w x 2
function vLanding(w) {
  const v = new Vox(32, w, 2);
  v.box(0, 0, 0, 32, w, 1, (x, y) => (x % 8 === 0 || y % 8 === 0) ? 0xc4ccd6 : 0xdfe5ec);
  v.box(0, 0, 1, 32, w, 2, (x, y) => hashf(x >> 1, y >> 1, 53) < 0.12 ? 0xf7fbff : -1);
  v.box(29, 0, 0, 32, w, 2, (x, y, z) => z === 1 ? PR_LEMON : 0xc8a020);
  return v;
}
PROPS.stairset = {
  name: 'Stair set', what: 'a flight of concrete steps down a roll-over drop, banded cheek walls, a handrail inside each cheek and a down-rail in the middle; snow ramps outside the cheeks',
  role: ['grindable', 'air', 'landmark'], size: [8, 60, 3], token: 'Pstairs[@lat][:w]',
  opts: { w: 120, h: 22, len: 72 },
  feats(o, s, lat, F) { F.drop.push({ s, h: o.h, L: o.len }); },
  pieces(o) {
    // models are at most 80 across: the flight is built in halves
    const w = o.w, h2 = w / 2, out = [], n = Math.round(o.len / 8);
    const step = 'prop_stair' + h2, land = 'prop_landing' + h2;
    if (!MODEL_DEFS[step]) def(step, { N: 32, outline: 'soft', shadow: false }, () => vStairStep(h2));
    if (!MODEL_DEFS[land]) def(land, { N: 32, outline: 'soft', shadow: false }, () => vLanding(h2));
    for (const sd of [-1, 1]) {
      out.push({ m: prM(step), ds: 4, dl: sd * h2 / 2, rot: 0, col: 0, sort: 'low' });
      out.push({ m: prM(land), ds: -14, dl: sd * h2 / 2, rot: 0, col: 0, sort: 'low' });
      for (let i = 1; i < n; i++) out.push({ m: prM(step), ds: 4 + i * 8, dl: sd * h2 / 2, rot: 0, col: 0, sort: 'low' });
    }
    for (let d = -24; d < o.len + 8; d += 8) for (const sd of [-1, 1]) out.push({ m: prM('prop_cheek'), ds: d + 4, dl: sd * (w / 2 + 3), rot: 0, col: 4, sort: 'up' });
    for (const sd of [-1, 1]) out.push({ m: getModel('lamppost'), ds: -30, dl: sd * (w / 2 + 12), rot: sd > 0 ? Math.PI : 0, col: 1.2, sort: 'up' });
    return out;
  },
  rails(o) {
    const w = o.w, L = o.len;
    return [
      // handrails: ride straight on at the landing, hold 8 above the steps all the way down
      { ds: -30, len: L + 50, lats: [-(w / 2 - 10)], hs: [3, 8, 8, 8, 8, 6], mat: 'metal' },
      { ds: -30, len: L + 50, lats: [w / 2 - 10], hs: [3, 8, 8, 8, 8, 6], mat: 'metal' },
      // the middle down-rail: starts tall at the lip, ollie onto it
      { ds: -6, len: L + 24, lats: [0], hs: [10, 10, 9, 7], mat: 'metal' },
    ];
  },
};

// =============================================================================================
// 2. Stone wall (the cabin's dry-stone wall): a snow-capped wall slanting right across the run and
// on into the trees, a cabin with a smoking chimney at its upper end. One open gate at the anchor.
// Ollie it, grind its cap on the diagonal, or thread the gate.
// =============================================================================================
// a run of wall, 12 long: rough stones, a white cap. 12 x 6 x 8
function vWallRun(seed) {
  const v = new Vox(12, 6, 8);
  const st = speck([[PI_IN.stone, 4], [PI_IN.stone2, 3], [PI_IN.stoneD, 2], [0x7a7468, 2]], 71 + seed);
  v.box(0, 0, 0, 12, 6, 6, (x, y, z) => ((x + (z & 1) * 2) % 4 === 0 && y % 5 === 0) ? 0x4e4a44 : st(x, y, z));
  v.box(0, 0, 6, 12, 6, 8, (x, y, z) => z === 7 && (y === 0 || y === 5) && hashf(x, y, seed) < 0.5 ? -1 : hashf(x, y, z + seed) < 0.3 ? 0xdfeaf6 : 0xf7fbff);
  return v;
}
for (let k = 0; k < 3; k++) def('prop_wallrun' + k, { N: 32, outline: 'soft' }, () => vWallRun(k));
// gate post with a lemon cap (the gate is the way through). 4 x 4 x 11
def('prop_gatepost', { N: 8, col: 2.5, outline: 'soft' }, () => { const v = new Vox(4, 4, 11); v.box(0, 0, 0, 4, 4, 10, speck([[PI_IN.stone, 3], [PI_IN.stoneD, 1]], 73)); v.box(0, 0, 10, 4, 4, 11, PR_LEMON); return v; });
// the timber gate, swung open flat against the wall. 14 x 2 x 7
// the drift that ramps up onto the cap below the gate, rising along x from the snow to the cap. 28 x 8 x 9
def('prop_wallramp', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(28, 8, 9);
  for (let x = 0; x < 28; x++) { const h = Math.round(lerp(2, 8, Math.min(1, x / 22))); v.box(x, 0, 0, x + 1, 8, h, (xx, y, z) => z === h - 1 ? (hashf(xx, y, 77) < 0.3 ? 0xdfeaf6 : 0xf7fbff) : x > 20 ? PI_IN.stone : 0xe6eef8); }
  v.box(0, 0, 0, 28, 1, 2, PR_CYAN); v.box(0, 7, 0, 28, 8, 2, PR_CYAN);                       // cyan edges: rideable
  return v;
});
def('prop_wallgate', { N: 16, outline: 'soft' }, () => { const v = new Vox(14, 2, 7); for (const z of [1, 5]) v.box(0, 0, z, 14, 2, z + 1, PR_TIMB); for (let x = 0; x < 14; x += 4) v.box(x, 0, 0, x + 1, 2, 7, PR_TIMBD); v.line(0, 0, 1, 13, 0, 5, PR_TIMB2); return v; });
// the cabin: plank walls, a deep snow roof, a stone chimney. 34 x 26 x 24
function vStoneCabin() {
  const v = new Vox(34, 26, 24);
  v.box(2, 3, 0, 32, 23, 11, (x, y, z) => (x === 2 || x === 31 || y === 3 || y === 22) ? ((z === 5 || z === 6) && (x % 8 === 5 || y % 8 === 5) ? 0xffd890 : z % 2 ? 0x9a5a2c : 0xb06a34) : 0x6a4a2c);
  v.box(15, 22, 0, 19, 23, 8, 0x4a3220);                                               // door
  for (let z = 11; z < 20; z++) { const k = z - 11; v.box(0, 1 + k, z, 34, 25 - k, z + 1, (x, y) => (y === 1 + k || y === 24 - k) ? 0xdfeaf6 : 0xf7fbff); }
  v.box(24, 6, 10, 29, 11, 24, (x, y, z) => z > 21 ? 0x4a4e58 : speck([[PI_IN.stone, 3], [PI_IN.stoneD, 2]], 75)(x, y, z)); // chimney
  v.box(24, 6, 23, 29, 11, 24, 0x22242c);
  return prHazard(v, 2);
}
def('prop_stonecabin', { N: 32, col: 14, outline: 'soft', night: false }, () => vStoneCabin());
function wallSpec(o) {
  const hw = inHw(o), sd = o.dir < 0 ? -1 : 1, F = hw + 110, slope = 0.62; // ds per unit across
  return { sd, F, slope, hw, gap: 28, ramp: 22 };
}
PROPS.stonewall = {
  name: 'Stone wall', what: 'a snow-capped dry-stone wall slanting across the whole run into the trees, a cabin with a smoking chimney at its top end; one open gate at the anchor. Ollie it, grind the cap on the diagonal, or thread the gate',
  role: ['grindable', 'obstacle', 'shortcut-gate', 'landmark'], size: [12, 6, 8], token: 'Pwall[@lat][:dir]',
  opts: { dir: 1 },
  pieces(o) {
    const W = wallSpec(o), out = [], rot = Math.atan2(W.sd, W.slope), step = 10 * Math.sin(rot) * W.sd;
    // along the wall: dl from -F to F, ds = slope * (dl * sd) (the far side is further down the run)
    let k = 0;
    for (let dl = -W.F; dl <= W.F; dl += step) {
      if (Math.abs(dl) < W.gap) continue;
      // on the downhill side of the gate the wall starts as a snow drift you ride straight up onto the cap
      if (dl * W.sd > 0 && Math.abs(dl) < W.gap + W.ramp) continue;
      out.push({ m: prM('prop_wallrun' + (k++ % 3)), ds: W.slope * dl * W.sd, dl, rot, col: 4.5, sort: 'up' });
    }
    { const dl = W.sd * (W.gap + W.ramp / 2); out.push({ m: prM('prop_wallramp'), ds: W.slope * dl * W.sd, dl, rot, col: 0, sort: 'low' }); }
    out.push({ m: prM('prop_gatepost'), ds: -W.slope * (W.gap + 2), dl: -W.sd * (W.gap + 2), rot, col: 2.5, sort: 'up' });
    out.push({ m: prM('prop_wallgate'), ds: W.slope * (W.gap + 9) * W.sd + 4, dl: W.gap + 9, rot: rot + 0.5, col: 0, sort: 'low' });
    // the cabin at the top end of the wall, chimney smoke; a boulder at the bottom end
    out.push({ m: prM('prop_stonecabin'), ds: -W.slope * (W.F + 30), dl: -W.sd * (W.F + 30), rot: 0, col: 14, sort: 'up', fx: { kind: 'smoke', dx: 10, dz: 26 } });
    out.push({ m: getModel('snowrock1'), ds: W.slope * (W.F + 20), dl: W.sd * (W.F + 20), rot: 0.4, col: 10, sort: 'up' });
    return out;
  },
  rails(o) {
    const W = wallSpec(o), e = W.hw - 14, g = W.gap + 4, out = [];
    // two caps, one each side of the gate, each a straight diagonal (bar: false, the wall is the bar)
    // the cap on the gate's uphill side ends at the gate; the downhill one starts there on its drift, ridden straight on
    for (let [a, b] of [[-e, -g], [g, e]]) {
      let d0 = W.slope * a * W.sd, d1 = W.slope * b * W.sd;
      const up = d1 > d0, fromGate = up ? Math.abs(a) < Math.abs(b) : Math.abs(b) < Math.abs(a);
      const hs = fromGate ? [4, 8, 8, 8, 8, 8, 8, 8] : [8, 8];
      if (!fromGate) { if (Math.abs(a) < Math.abs(b)) a += Math.sign(a) * 12; else b += Math.sign(b) * 12; d0 = W.slope * a * W.sd; d1 = W.slope * b * W.sd; } // leave the gate post room
      out.push(up ? { ds: d0, len: d1 - d0, lats: [a, b], hs, mat: 'wood', bar: false } : { ds: d1, len: d0 - d1, lats: [b, a], hs, mat: 'wood', bar: false });
    }
    return out;
  },
  clear(o) { const W = wallSpec(o); return [-W.slope * (W.F + 70), W.slope * (W.F + 40), -W.F - 70, W.F + 40]; },
  respawnBack(o) { const W = wallSpec(o); return [-W.slope * (W.F + 70), W.slope * (W.F + 40)]; }, // 50_sim respawnSpot
};

// =============================================================================================
// 3. Wrap rail (the painting's gold rail swooping round a rock): a big snowy boulder in the middle of
// the run, spindrift blowing off its top, and a gold rail that starts in front of it at snow level,
// sweeps round one flank at 10 high and ends kinked up past it. The boulder splits the run; the rail
// side is the fast line, the other side open snow.
// =============================================================================================
function vBoulder(sx, sy, sz, seed) {
  const v = new Vox(sx, sy, sz), cx = sx / 2, cy = sy / 2;
  const rk = speck([[PI_IN.slate, 5], [PI_IN.slate2, 3], [PI_IN.slate3, 3]], 81 + seed);
  for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
    const t = z / sz, dx = (x + 0.5 - cx) / (cx * (1 - 0.45 * t * t)), dy = (y + 0.5 - cy) / (cy * (1 - 0.55 * t));
    const n = hashf(x >> 2, y >> 2, (z >> 2) + seed) * 0.35 + 0.08 * Math.sin(x * 0.4 + z * 0.7);
    if (dx * dx + dy * dy < 1 - n) v.set(x, y, z, (x + z * 2) % 11 === 0 ? 0x2e3440 : rk);
  }
  return v.snow(0.75, 83 + seed);
}
def('prop_bigboulder', { N: 48, col: 22, outline: 'soft' }, () => vBoulder(56, 48, 30, 0));
def('prop_boulder2', { N: 32, col: 11, outline: 'soft' }, () => vBoulder(26, 22, 16, 5));
def('prop_boulder3', { N: 16, col: 6, outline: 'soft' }, () => vBoulder(14, 12, 9, 9));
// the rail's line: in front of the big boulder at snow level, out round its flank at 10-11, back in behind it,
// then up and over the second rock (a grind across its top) and off a kinked end at 20
function wrapSpec(o) {
  const sd = o.side < 0 ? -1 : 1, lats = [];
  // a long C round the boulder (which sits on the token's lat and splits the run): from the far side, out round the boulder's flank, then back across behind it.
  // Eased (not pointy) control points, so the curvature clamp in bakeRail keeps the whole swing
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, s1 = t < 0.5 ? (1 - Math.cos(Math.PI * t / 0.5)) / 2 : 1, s2 = t < 0.5 ? 0 : (1 - Math.cos(Math.PI * (t - 0.5) / 0.5)) / 2;
    lats.push(sd * Math.round(-82 + 124 * s1 - 104 * s2));
  }
  return { sd, ds: -150, len: 400, lats, hs: [3, 6, 9, 11, 13, 17, 20] };
}
// where the rail is at fraction t of its length: [ds, lat, h]
function wrapAt(S, t) { return [S.ds + t * S.len, splineAt(S.lats, t), splineAt(S.hs, t)]; }
// a gold stanchion under the rail: a post and a foot. 4 x 4 x h
function vGoldPost(h) {
  const v = new Vox(4, 4, h);
  v.box(1, 1, 0, 3, 3, h, (x, y, z) => z < 2 ? PI_IN.slate3 : z % 5 === 0 ? PI_IN.gold2 : PI_IN.goldD);
  v.box(0, 0, 0, 4, 4, 1, PI_IN.slate);
  return v;
}
// a frozen pool between the rocks: teal ice with white cracks and a snow rim. 44 x 30 x 1
def('prop_tealpool', { N: 32, outline: false, shadow: false }, () => {
  const v = new Vox(44, 30, 2);
  for (let y = 0; y < 30; y++) for (let x = 0; x < 44; x++) {
    const dx = (x + 0.5 - 22) / 21, dy = (y + 0.5 - 15) / 13.5, r = dx * dx + dy * dy + 0.12 * Math.sin(x * 0.5 + y * 0.3);
    if (r > 1) continue;
    const crack = Math.abs(Math.sin(x * 0.35 + y * 0.9) + Math.sin(x * 0.11 - y * 0.4)) < 0.08;
    v.set(x, y, 0, r > 0.8 ? 0xe8f4fb : crack ? 0xd8fbff : r < 0.35 ? 0x2fc8c0 : hashf(x, y, 89) < 0.2 ? 0x5adcd0 : 0x40d0c8);
  }
  return v;
});
PROPS.wraprail = {
  name: 'Wrap rail', what: 'a rock garden in the run: a big boulder with spindrift off its top, a second rock past it and frozen teal pools; a gold rail on gold posts starts in front at snow level, swings round the boulder\'s flank, back in behind it and over the top of the second rock to a kinked end at 20',
  role: ['grindable', 'obstacle', 'landmark'], size: [56, 48, 30], token: 'Pwrap[@lat][:side]', botAvoid: true,
  opts: { side: 1 },
  pieces(o) {
    const S = wrapSpec(o), sd = S.sd, out = [
      // the big boulder sits inside the C, on the token's lat, its flank 14 inside the rail's widest point
      ((p) => ({ m: prM('prop_bigboulder'), ds: p[0] - 6, dl: 0, rot: 0.2, col: 22, sort: 'up', fx: { kind: 'spindrift', dx: 0, dz: 28 } }))(wrapAt(S, 0.5)),
      // the second rock under the high end of the rail (grind across its top)
      ((p) => ({ m: prM('prop_boulder2'), ds: p[0], dl: p[1] - sd * 14, rot: -0.5, col: 10, sort: 'up' }))(wrapAt(S, 0.98)),
      { m: prM('prop_boulder2'), ds: 40, dl: -sd * 96, rot: 1.9, col: 10, sort: 'up' },
      { m: prM('prop_boulder3'), ds: 150, dl: -sd * 92, rot: 0.7, col: 6, sort: 'up' },
      ((p) => ({ m: prM('prop_tealpool'), ds: p[0] - 50, dl: p[1] - sd * 30, rot: 0.3, col: 0, sort: 'low' }))(wrapAt(S, 0.5)),
      ((p) => ({ m: prM('prop_tealpool'), ds: p[0] + 56, dl: p[1] - sd * 22, rot: -0.4, col: 0, sort: 'low' }))(wrapAt(S, 0.5)),
    ];
    inRailPieces(out, S.ds, S.len, S.lats, S.hs, 'gold');
    // stanchions every 32 along the rail where it stands clear of the snow
    for (let u = 32; u < S.len - 8; u += 32) {
      const t = u / S.len, h = Math.round(splineAt(S.hs, t)) - 1;
      if (h < 6) continue;
      const nm = 'prop_goldpost' + h; if (!MODEL_DEFS[nm]) def(nm, { N: 16, outline: 'soft' }, () => vGoldPost(h));
      out.push({ m: prM(nm), ds: S.ds + u, dl: splineAt(S.lats, t), rot: 0, col: 0, sort: 'low' });
    }
    return out;
  },
  rails(o) { const S = wrapSpec(o); return [{ ds: S.ds, len: S.len, lats: S.lats, hs: S.hs, mat: 'metal', bar: false }]; },
};
// spindrift: snow torn off a ridge top, streaming downwind and thinning out
PROP_FX.spindrift = (e, dt) => {
  if (Math.random() < 28 * dt) {
    const a = (WIND.on && WIND.C ? WIND.ang : e.a + 1.9) + (Math.random() - 0.5) * 0.35, v = 40 + Math.random() * 40, big = Math.random() < 0.35; // the shared wind (57_wind.js)
    spawnP(0, e.x + (Math.random() - 0.5) * 24, e.y + (Math.random() - 0.5) * 24, e.z, Math.cos(a) * v, Math.sin(a) * v, 6 + Math.random() * 10, 1.6 + Math.random() * 1.2, big ? 2.2 : 1.2, 2.6, big ? '#a8bcd4' : (Math.random() < 0.5 ? '#c4d4e6' : '#f4f8fc'), e.z - 24);
  }
};

// =============================================================================================
// 4. Ice festival (the ice-sculpture celebration: gate, lantern strings, animal sculptures): an ice gate
// across the run, lantern strings hung over the plaza (a ceiling: big airs clip them) and ice
// sculptures on plinths in a slalom, each with an ice ledge beside it to grind. Lanterns light the
// snow at night; confetti drifts off the gate.
// =============================================================================================
// ice tower of the gate: a stepped block tower with a spire. 18 x 18 x 46
function vIceTower() {
  const v = new Vox(18, 18, 46);
  const ic = (x, y, z) => (z % 7 === 0) ? PI_IN.iceD : hashf(x, y, z + 91) < 0.25 ? PI_IN.ice3 : (x + y) % 5 === 0 ? PI_IN.ice2 : PI_IN.ice;
  v.box(1, 1, 0, 17, 17, 22, ic); v.box(3, 3, 22, 15, 15, 32, ic);
  v.cyl(9, 9, 32, 46, t => lerp(5, 0.6, t), ic);
  for (const z of [24, 30]) v.box(2, 2, z, 16, 16, z + 1, PR_PINK, 2);
  return v;
}
def('prop_icetower', { N: 32, col: 9, outline: 'soft' }, () => vIceTower());
// the gate's span: an ice beam with a pink band and hanging lanterns. 40 x 8 x 10 (hung)
def('prop_icebeam', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(40, 8, 10);
  v.box(0, 1, 4, 40, 7, 10, (x, y, z) => z === 6 ? PR_PINK : hashf(x, y, z + 93) < 0.25 ? PI_IN.ice3 : PI_IN.ice);
  for (let x = 4; x < 40; x += 9) v.ell(x, 4, 2, 2, 2, 2, (x2, y, z) => z === 0 ? PR_INK : [PR_LEMON, PR_PINK, PR_CYAN, PR_LEMON][(x >> 3) % 4], 2);
  return v;
});
// paper lanterns on a string: one lantern, glowing. 5 x 5 x 6
const LANT = [PR_PINK, PR_LEMON, PR_CYAN, 0xb070ff];
LANT.forEach((c, k) => def('prop_lantern' + k, { N: 8, outline: 'soft', shadow: false }, () => { const v = new Vox(5, 5, 6); v.ell(2.5, 2.5, 3, 2.5, 2.5, 2.6, (x, y, z) => z === 3 ? 0xffffff : c, 2); v.box(2, 2, 5, 3, 3, 6, PR_INK); return v; }));
// sculptures: original chunky shapes carved from ice on a snow plinth. ~30 x 26 x 28
function iceShade(x, y, z, seed) { return hashf(x, y, z + seed) < 0.18 ? PI_IN.ice3 : z % 9 === 0 ? PI_IN.ice2 : PI_IN.ice; }
function vSculpt(kind, base) {
  const v0 = base || vSculptBase(kind), K = 1.45, v = new Vox(Math.round(30 * K), Math.round(26 * K), Math.round(29 * K));
  for (let z = 0; z < v.sz; z++) for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) {
    const X = Math.floor(x / K), Y = Math.floor(y / K), Z = Math.floor(z / K);
    if (v0.get(X, Y, Z)) v.set(x, y, z, Z < 4 ? v0.col(X, Y, Z) : iceShade(x, y, z, 95 + kind * 7));
  }
  return v;
}
function vSculptBase(kind) {
  const v = new Vox(30, 26, 29), sh = (x, y, z) => iceShade(x, y, z, 95 + kind * 7);
  v.box(1, 1, 0, 29, 25, 4, (x, y, z) => z === 3 ? 0xf7fbff : 0xd0dceb);                 // plinth
  if (kind === 0) {           // a sitting bear: round body, head, two ears
    v.ell(15, 13, 12, 10, 9, 9, sh); v.ell(15, 13, 23, 6.5, 6, 5.5, sh);
    v.ell(11, 13, 28, 1.8, 1.8, 1.8, sh); v.ell(19, 13, 28, 1.8, 1.8, 1.8, sh); v.ell(15, 7, 22, 2.4, 2, 2, sh);
  } else if (kind === 1) {    // an owl: egg body, ear tufts, big eyes
    v.ell(15, 13, 14, 8, 8, 11, sh); v.ell(11, 10, 24, 1.5, 1.5, 3, sh); v.ell(19, 10, 24, 1.5, 1.5, 3, sh);
    v.ell(12, 6, 18, 2.6, 1.2, 2.6, PI_IN.iceD); v.ell(18, 6, 18, 2.6, 1.2, 2.6, PI_IN.iceD);
  } else if (kind === 2) {    // a breaching whale tail, flukes up
    v.ell(15, 13, 8, 11, 6, 5, sh); v.box(13, 11, 8, 17, 15, 22, sh); v.ell(9, 13, 24, 7, 3, 3, sh); v.ell(21, 13, 24, 7, 3, 3, sh);
  } else {                    // a hare: crouched, long ears back
    v.ell(15, 13, 10, 10, 7, 7, sh); v.ell(20, 13, 17, 5, 4.5, 4.5, sh); v.ell(16, 11, 24, 1.6, 1.4, 6, sh); v.ell(16, 15, 24, 1.6, 1.4, 6, sh);
  }
  return v;
}
for (let k = 0; k < 4; k++) def('prop_sculpt' + k, { N: 48, col: 17, outline: 'soft' }, () => vSculpt(k));
// a carved ice ledge to grind beside each sculpture: cyan top, length 48. 48 x 8 x 5
def('prop_iceledge', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(48, 8, 5);
  v.box(0, 0, 0, 48, 8, 4, (x, y, z) => hashf(x, y, z + 97) < 0.2 ? PI_IN.ice3 : PI_IN.ice2);
  v.box(0, 0, 4, 48, 8, 5, (x, y) => y === 0 || y === 7 ? PR_CYAN : 0xe8fbff, 2);
  return v;
});
// bunting and streamers for the strings, in the festival's colours: a pennant hanging point down, and long
// ribbon streamers of three lengths whose tails curl. All glow a little so they read at night
const FEST_C = [PR_PINK, PR_LEMON, PR_CYAN, 0xb070ff, 0xff8a3a, 0x40e0a0];
FEST_C.forEach((c, k) => {
  def('prop_pennant' + k, { N: 8, outline: 'soft', shadow: false }, () => {
    const v = new Vox(6, 2, 8);
    for (let z = 0; z < 8; z++) { const w = Math.round(z * 0.4); v.box(3 - w - 1, 0, z, 3 + w + 1, 2, z + 1, z === 7 ? c : (z & 2 ? c : 0xffffff), z === 7 ? 2 : 1); }
    v.set(0, 0, 7, PR_INK); v.set(5, 0, 7, PR_INK);
    return v;
  });
  for (const L of [10, 15, 21]) def('prop_streamer' + k + '_' + L, { N: 8, outline: 'soft', shadow: false }, () => {
    const v = new Vox(8, 4, L + 1);
    for (let z = 0; z < L; z++) { const x = Math.round(2.5 + 1.8 * Math.sin(z * 0.5 + k + L)), w = z > L - 4 ? 4 : 3; v.box(x, 0, z, x + w, 4, z + 1, ((z >> 2) & 1) ? c : FEST_C[(k + 2) % FEST_C.length]); }
    v.box(1, 0, L, 7, 4, L + 1, (x, y) => x === 1 || x === 6 ? PR_INK : c, 2);
    return v;
  });
});
// a festival mast: a banded pole with a flag on top that the strings hang from. 8 x 6 x 48
FEST_C.forEach((c, k) => def('prop_festmast' + k, { N: 16, col: 2, outline: 'soft' }, () => {
  const v = new Vox(8, 6, 48);
  v.box(1, 2, 0, 3, 4, 46, (x, y, z) => z < 3 ? ((z + x) % 2 ? PR_TANG : PR_INK) : (z >> 3) & 1 ? c : 0xf4f8fc);
  v.box(3, 2, 37, 8, 3, 46, (x, y, z) => (x + z) % 4 < 2 ? c : 0xffffff);
  v.box(0, 1, 46, 4, 5, 48, PR_LEMON, 2);
  return v;
}));
// festival twine: light, two voxels thick so it survives the squash, a darker knot every 9. len x 2 x (rise+1)
const _festRope = {};
function festRope(len, z0, z1) {
  const k = len + ':' + z0 + ':' + z1;
  if (_festRope[k]) return _festRope[k];
  const v = new Vox(len, 2, Math.max(z0, z1) + 1);
  for (let x = 0; x < len; x++) for (let y = 0; y < 2; y++) v.set(x, y, Math.round(lerp(z0, z1, (x + 0.5) / len)), x % 9 === 0 ? 0x5a4a6a : y ? 0x9a8aaa : 0xc8bcd8);
  const m = v.toModel({}); m.name = 'festrope' + k; m.Nang = 32; m.h = Math.max(z0, z1) + 1;
  return (_festRope[k] = m);
}
// a string from a to b ({ds, dl, z}) sagging 3.5% of its length, cut into pieces like crossCables but at any angle;
// returns the height along it, so things can hang from it
function strung(out, a, b) {
  const L = Math.hypot(b.ds - a.ds, b.dl - a.dl), rot = Math.atan2(b.dl - a.dl, b.ds - a.ds), n = Math.ceil(L / 36);
  const zf = t => lerp(a.z, b.z, t) - L * 0.035 * 4 * t * (1 - t);
  for (let j = 0; j < n; j++) {
    const t0 = j / n, t1 = (j + 1) / n, z0 = zf(t0 + 0.001), z1 = zf(t1 - 0.001), lo = Math.floor(Math.min(z0, z1));
    out.push({ m: festRope(Math.round(L / n) + 1, Math.round(z0 - lo), Math.round(z1 - lo)), ds: lerp(a.ds, b.ds, (t0 + t1) / 2), dl: lerp(a.dl, b.dl, (t0 + t1) / 2), rot, col: 0, sort: 'up', hang: lo });
  }
  return zf;
}
function festSpec(o) { const hw = inHw(o), half = hw + 26, F = half + 70; return { hw, half, F, len: o.len, strings: Math.max(2, Math.round(o.len / 120)) }; }
PROPS.festival = {
  name: 'Ice festival', what: 'an ice gate across the run, lantern strings over the plaza (a ceiling: big airs clip them), ice sculptures in a slalom each with a grindable ice ledge; lanterns light the snow at night',
  role: ['grindable', 'overhead', 'landmark'], size: [18, 18, 46], token: 'Pfest[@lat][:len]',
  opts: { len: 420 },
  pieces(o) {
    const S = festSpec(o), out = [];
    // the gate: towers at the piste edges, more ice walls stepping off into the trees, the hung beam
    for (const sd of [-1, 1]) {
      out.push({ m: prM('prop_icetower'), ds: 0, dl: sd * S.half, rot: 0, col: 9, sort: 'up', fx: sd > 0 ? { kind: 'confetti', dx: 0, dz: 40 } : null });
      out.push({ m: prM('prop_icetower'), ds: -10, dl: sd * (S.half + 40), rot: 0.3, col: 9, sort: 'up' });
      out.push({ m: getModel('icewall' in MODEL_DEFS ? 'icewall' : 'snowrock1'), ds: 6, dl: sd * (S.half + 78), rot: 0, col: 10, sort: 'up' });
    }
    { const n = Math.ceil(2 * S.half / 40); for (let j = 0; j < n; j++) out.push({ m: prM('prop_icebeam'), ds: 0, dl: -S.half + 40 * j + 20, rot: Math.PI / 2, col: 6, sort: 'up', hang: 30 }); }
    // strings over the plaza from mast to mast, never square across: each starts and ends at its own distance,
    // some cross, with lanterns, pennants and streamers of every length hung unevenly. Nothing hangs lower than
    // 22 over the snow (a rider standing up clears it); airs clip them: the ceiling
    const R = (k) => hashf(k, S.len, 131), masts = [];
    for (let j = 0; j <= S.strings; j++) for (const sd of [-1, 1]) {
      const ds = S.len * (j + (sd > 0 ? 0.55 : 0.05) + 0.4 * R(j * 2 + (sd > 0 ? 1 : 0))) / (S.strings + 1), dl = sd * (S.half + 2 + 14 * R(j + 40 + sd));
      const z = 38 + Math.round(8 * R(j * 3 + sd + 60));
      masts.push({ ds, dl, z, sd, k: (j * 2 + (sd > 0 ? 1 : 0)) % FEST_C.length });
      out.push({ m: prM('prop_festmast' + masts[masts.length - 1].k), ds, dl, rot: R(j + 90) * 6, col: 2, sort: 'up' });
    }
    const L = masts.filter(m => m.sd < 0), Rt = masts.filter(m => m.sd > 0), lines = [];
    for (let j = 0; j < L.length; j++) {
      lines.push([L[j], Rt[j]]);                                      // roughly across
      if (j + 1 < Rt.length && R(j + 200) < 0.45) lines.push([L[j], Rt[j + 1]]);   // and some diagonals that cross them
      if (j + 1 < L.length && R(j + 300) < 0.25) lines.push([Rt[j], L[j + 1]]);
    }
    let q = 0;
    for (const [a, b] of lines) {
      const zf = strung(out, a, b), Ln = Math.hypot(b.ds - a.ds, b.dl - a.dl);
      for (let u = 10 + 14 * R(q + 7); u < Ln - 8; u += 14 + 22 * R(q++)) {
        if (R(q + 500) < 0.12) continue;                                 // a gap in the bunting
        const t = u / Ln, ds = lerp(a.ds, b.ds, t), dl = lerp(a.dl, b.dl, t), z = zf(t), pick = R(q + 900), k = (q * 7 + (R(q + 50) * 6 | 0)) % FEST_C.length;
        let m, len;
        if (pick < 0.25) { m = 'prop_lantern' + (k % 4); len = 6; }
        else if (pick < 0.5) { m = 'prop_pennant' + k; len = 8; }
        else { len = [10, 15, 21][(R(q + 700) * 3) | 0]; m = 'prop_streamer' + k + '_' + len; }
        const hang = Math.round(z - len - 1);
        if (hang < 22) { if (z - 9 < 22) continue; m = 'prop_pennant' + k; len = 8; }
        out.push({ m: prM(m), ds, dl, rot: Math.atan2(b.dl - a.dl, b.ds - a.ds) + (R(q + 1100) - 0.5) * 0.6, col: 3, sort: 'up', hang: Math.round(z - len - 1) });
      }
    }
    // sculptures in a slalom, each with its ledge on the inside line
    const xs = [[0.14, -1], [0.38, 1], [0.6, -1], [0.82, 1]];
    xs.forEach(([t, sd], k) => {
      const ds = S.len * t, dl = sd * S.hw * 0.42;
      out.push({ m: prM('prop_sculpt' + k), ds, dl, rot: sd > 0 ? Math.PI : 0, col: 17, sort: 'up' });
      out.push({ m: prM('prop_iceledge'), ds: ds + 10, dl: dl - sd * 32, rot: 0, col: 0, sort: 'low' });
    });
    return out;
  },
  rails(o) {
    const S = festSpec(o), xs = [[0.14, -1], [0.38, 1], [0.6, -1], [0.82, 1]];
    return xs.map(([t, sd]) => ({ ds: S.len * t + 10 - 24, len: 48, lats: [sd * S.hw * 0.42 - sd * 32], hs: [5, 5], mat: 'metal', bar: false }));
  },
  clear(o) { const S = festSpec(o); return [-40, S.len + 40, -S.F - 30, S.F + 30]; },
  // the sculptures are solid: the bots steer round each like a tor (50_sim botLat)
  botSolids(o) { const S = festSpec(o); return [[0.14, -1], [0.38, 1], [0.6, -1], [0.82, 1]].map(([t, sd]) => ({ ds: S.len * t, dl: sd * S.hw * 0.42, r: 34 })); },
};
PROP_FX.confetti = (e, dt) => {
  if (Math.random() < 10 * dt) {
    const cols = ['#ff3d7f', '#ffd23f', '#4fd8ff', '#b070ff', '#f4f8fc'], a = Math.random() * TAU, v = 10 + Math.random() * 30;
    spawnP(0, e.x, e.y, e.z, Math.cos(a) * v - 20, Math.sin(a) * v, 10 + Math.random() * 12, 3 + Math.random() * 2, 1, 0, cols[(Math.random() * 5) | 0], 0);
  }
};
for (let k = 0; k < 4; k++) LIGHT_SRC['prop_lantern' + k] = { c: ['#ff70b0', '#ffd870', '#70e0ff', '#c090ff'][k], dz: 0, sz: 0.45, a: 0.7, night: 1 };
LIGHT_SRC.prop_icetower = { c: '#80e8ff', dz: 24, sz: 1.2, a: 0.6, night: 1 };

// =============================================================================================
// 5. Overhang stand (the stadium mock-up's stand over the run): a raked grandstand packed with fans, built in
// three bands that climb away from the run, the front band cantilevered out over most of the piste at 24.
// Under it you can't air (the front band's edge smacks you); the open strip on the far side has a kicker.
// Pink mist cannons hang under the front lip; confetti goes up from the crowd.
// =============================================================================================
// one band of the stand, 24 along the run, 48 deep: nine rows of seats stepping up 2 each away from the run (+y),
// fans in most seats (a jacket and a head), an aisle of lemon-nosed steps. front: an LED fascia on the run side;
// back: the back wall with a pink band. 24 x 48 x 24
function vStandBand(seed, front, back) {
  // a calm crowd: mostly violet team jackets, a few bright accents (as in the inspo, the crowd is one colour mass)
  const v = new Vox(24, 48, back ? 24 : 22), BASE = [0x6a3ac8, 0x8a5ae0, 0x5a34b0, 0x7a4ad8], ACC = [PR_PINK, PR_LEMON, PR_CYAN, 0xffffff];
  const FAN = { length: 8 }; for (let i = 0; i < 8; i++) FAN[i] = i < 6 ? BASE[i & 3] : ACC[(i + seed) & 3];
  v.box(0, 0, 0, 24, 48, 1, 0x3c2a6a);                                                     // soffit
  for (let r = 0; r < 9; r++) {
    const y0 = 3 + r * 5, z = 1 + r * 2;
    v.box(0, y0, 1, 24, y0 + 5, z + 1, (x, y, zz) => zz === z ? 0xd8dee8 : 0x9aa2b0);       // the step
    v.box(0, y0, z, 24, y0 + 1, z + 1, 0x6a7280);                                          // its nose line
    for (let x = 0; x < 24; x++) {
      if (x >= 10 && x < 13) { v.set(x, y0, z, PR_LEMON); continue; }                       // the aisle
      if ((x & 1) || hashf(x, r, 151 + seed) > 0.82) continue;
      const c = hashf(x, r * 7, 153 + seed) < 0.86 ? BASE[(hashf(r, x, 155 + seed) * 4) | 0] : ACC[(hashf(x, r, 156 + seed) * 4) | 0];
      v.box(x, y0 + 2, z + 1, x + 2, y0 + 4, z + 3, c);                                     // a jacket
      v.box(x, y0 + 2, z + 3, x + 2, y0 + 3, z + 4, hashf(x, r, 157 + seed) < 0.12 ? ACC[(hashf(r, x, 159) * 4) | 0] : 0x2e2236); // a head, a few in bright bobble hats
      if (hashf(x, r, 161 + seed) < 0.03) v.box(x, y0 + 1, z + 4, x + 1, y0 + 2, z + 7, (xx, yy, zz) => zz === z + 6 ? FAN[(seed + r) % 8] : 0x3a2a20); // a waved flag
    }
  }
  if (front) v.box(0, 0, 0, 24, 3, 5, (x, y, z) => y === 0 && z > 0 && z < 4 ? (((x >> 1) + z) % 3 ? PR_PINK : PR_CYAN) : z === 4 ? PR_LEMON : PR_INK, 2);
  if (back) v.box(0, 45, 1, 24, 48, 24, (x, y, z) => z > 20 ? (z === 23 ? PR_LEMON : PR_PINK) : z % 6 === 0 ? PR_VIO : 0x4a3a7a);
  return v;
}
for (let k = 0; k < 3; k++) for (const [nm, f, b] of [['f', 1, 0], ['m', 0, 0], ['b', 0, 1]])
  def('prop_standband' + nm + k, { N: 32, outline: 'soft' }, () => vStandBand(k * 11 + (nm === 'b' ? 5 : nm === 'm' ? 3 : 0), f, b));
// the stand's back legs: tall raking steel columns with lemon bands, solid. 8 x 10 x 46
def('prop_overcol', { N: 16, col: 5, outline: 'soft' }, () => { const v = new Vox(8, 10, 46); v.box(1, 1, 0, 7, 9, 46, (x, y, z) => z % 8 === 0 ? PR_LEMON : PR_STEEL); v.line(1, 1, 4, 1, 9, 40, PR_STEEL2); return prHazard(v, 3); });
// the cantilever: a teal truss arm lying over one band, its top chord climbing with the rake (1 + 0.4 y under the
// seats, 9 above them), posts every 8 and ink diagonals between. One per band every 48 along the run, so the
// stand reads as bays held out over the run. 6 x 48 x 30
function vOverArm() {
  const v = new Vox(6, 48, 30), T = 0x34d4c4, TD = 0x1c8a84;
  const top = y => Math.round(10 + 0.4 * y);
  for (let y = 0; y < 48; y++) {
    const zt = top(y);
    v.box(1, y, zt - 2, 5, y + 1, zt, (x, yy, z) => z === zt - 1 ? T : TD);               // top chord
    if (y % 8 === 0) v.box(2, y, Math.max(1, zt - 8), 4, y + 1, zt - 2, TD);               // a post down to the seats
    if (y % 8 === 4) v.box(2, y, zt - 6, 4, y + 1, zt - 4, PR_INK);                        // the web between
  }
  v.box(0, 46, 0, 6, 48, top(47), (x, y, z) => z % 6 === 0 ? PR_LEMON : TD);               // the back post
  return v;
}
def('prop_overarm', { N: 32, outline: 'soft' }, vOverArm);
// the arm's nose, out past the front lip: a tapering teal beak with a lemon tip. 6 x 14 x 12
def('prop_overnose', { N: 16, outline: 'soft' }, () => {
  const v = new Vox(6, 14, 12);
  for (let y = 0; y < 14; y++) { const h = 4 + Math.round(y * 0.55); v.box(1, y, 12 - h, 5, y + 1, 12, (x, yy, z) => y < 2 ? PR_LEMON : z === 11 ? 0x34d4c4 : 0x1c8a84); }
  return v;
});
// the stand's back legs at the piste edge: a steel column with lemon bands and a bolted foot, and the
// short top length that meets the back band (it hangs at 60). 8 x 8 x 46 and 8 x 8 x 14
def('prop_overleg', { N: 16, col: 5, outline: 'soft' }, () => { const v = new Vox(8, 8, 46); v.box(0, 0, 0, 8, 8, 3, PR_INK); v.box(1, 1, 3, 7, 7, 46, (x, y, z) => z % 9 === 0 ? PR_LEMON : (x === 1 ? PR_STEEL2 : PR_STEEL)); return v; });
def('prop_overlegtop', { N: 16, outline: 'soft' }, () => { const v = new Vox(8, 8, 14); v.box(1, 1, 0, 7, 7, 14, (x, y, z) => z > 11 ? 0x34d4c4 : (x === 1 ? PR_STEEL2 : PR_STEEL)); return v; });
// mist cannon hung from the lip: a pink barrel. 6 x 6 x 6
def('prop_mistgun', { N: 8, outline: 'soft' }, () => { const v = new Vox(6, 6, 6); v.cyl(3, 3, 0, 6, 2.6, (x, y, z) => z === 0 ? PR_INK : PR_PINK); v.box(2, 2, 5, 4, 4, 6, PR_CYAN, 2); return v; });
const OVER_Z = 24, OVER_RISE = 18;
PROPS.overstand = {
  name: 'Overhang stand', what: 'a raked grandstand packed with fans in three bands climbing away from the run, the front band hanging over most of the run at 24: no airs under it, a kicker in the open strip, mist cannons under the lip',
  role: ['overhead', 'landmark', 'air'], size: [24, 48, 24], token: 'Pover[@lat][:side]',
  opts: { side: 1, len: 192 },
  pieces(o) {
    const sd = o.side < 0 ? -1 : 1, hw = inHw(o), out = [], lip = hw - Math.round(hw * 1.2);   // the front edge, 60% across
    let k = 0;
    for (let ds = 12; ds < o.len; ds += 24, k++) for (let b = 0; b < 3; b++) {
      const nm = 'prop_standband' + ['f', 'm', 'b'][b] + ((k + b) % 3), d = lip + 24 + b * 48;  // band centre across
      out.push({ m: prM(nm), ds, dl: sd * d, rot: sd > 0 ? 0 : Math.PI, col: b === 0 ? 14 : 0, sort: 'up', hang: OVER_Z + b * OVER_RISE,
        fx: b === 1 && k % 3 === 1 ? { kind: 'cheer', dx: 0, dz: 22 } : null });
    }
    // the bays: an arm over each band every 48 along the run, a nose out past the lip, a leg under the back
    for (let ds = 24; ds < o.len; ds += 48) {
      for (let b = 0; b < 3; b++) out.push({ m: prM('prop_overarm'), ds, dl: sd * (lip + 24 + b * 48), rot: sd > 0 ? 0 : Math.PI, col: 0, sort: 'up', hang: OVER_Z + b * OVER_RISE });
      out.push({ m: prM('prop_overnose'), ds, dl: sd * (lip - 6), rot: sd > 0 ? 0 : Math.PI, col: 0, sort: 'up', hang: OVER_Z + 6 });
      const back = Math.min(lip + 162, hw - 4);
      out.push({ m: prM('prop_overleg'), ds, dl: sd * back, rot: 0, col: 5, sort: 'up' });
      out.push({ m: prM('prop_overlegtop'), ds, dl: sd * back, rot: 0, col: 0, sort: 'up', hang: 46 });
    }
    for (let ds = 12; ds < o.len; ds += 48) for (const d of [lip + 140, lip + 96]) if (d > hw + 8) out.push({ m: prM('prop_overcol'), ds, dl: sd * d, rot: 0, col: 5, sort: 'up' });
    for (let ds = 30; ds < o.len; ds += 60) out.push({ m: prM('prop_mistgun'), ds, dl: sd * (lip + 3), rot: 0, col: 0, sort: 'up', hang: OVER_Z - 6, fx: { kind: 'mist', dx: 0, dz: 0 } });
    return out;
  },
  kicks(o) { const sd = o.side < 0 ? -1 : 1, hw = o.hwc || 120; return [{ ds: 100, dl: -sd * (hw - 40), size: 2 }]; },
  clear(o) { const sd = o.side < 0 ? -1 : 1, hw = inHw(o); return sd > 0 ? [-20, o.len + 20, hw - 40, hw + 200] : [-20, o.len + 20, -hw - 200, -hw + 40]; },
};
PROP_FX.cheer = (e, dt) => {
  if (Math.random() < 5 * dt) {
    const cols = ['#ff3d7f', '#ffd23f', '#4fd8ff', '#b070ff', '#ffffff'];
    for (let i = 0; i < 6; i++) { const a = Math.random() * TAU, v = 20 + Math.random() * 30; spawnP(1, e.x + (Math.random() - 0.5) * 30, e.y + (Math.random() - 0.5) * 30, e.z, Math.cos(a) * v, Math.sin(a) * v, 60 + Math.random() * 40, 1.6, 1, 0, cols[(Math.random() * 5) | 0], e.z - 30); }
  }
};
PROP_FX.mist = (e, dt) => {
  if (Math.random() < 14 * dt) spawnP(0, e.x, e.y, e.z, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, -30 - Math.random() * 20, 1.2 + Math.random() * 0.8, 1.5, 3, Math.random() < 0.6 ? '#ff8ac0' : '#ffd0e4', 0);
};

Object.assign(PROP_TOK, {
  stairs: ['stairset', 'w'], wall: ['stonewall', 'dir'],
  wrap: ['wraprail', 'side'], fest: ['festival', 'len'], over: ['overstand', 'side'],
});
