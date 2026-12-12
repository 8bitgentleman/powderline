// ==== 48_props_inspo.js ====
// Fourth batch of setpiece props, mined from Matt's inspiration board (docs/props_inspo.md): a stair
// set with handrails, an elevated steel coaster track, a dry-stone wall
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
// 2. Coaster track (the elevated curved steel jump track in the canyon mock-up): a violet lattice
// track that rises from the snow, swings across the run on legs and ends in mid-air 24 up. The rail
// along its spine is the line; underneath, the leg pairs are a slalom.
// =============================================================================================
const COAST_H = [3, 8, 14, 20, 24, 24];
function coastSpec(o) {
  const sd = o.side < 0 ? -1 : 1, hw = inHw(o), a = Math.min(70, hw - 30);
  return { len: o.len, lats: [-sd * a, -sd * a, 0, sd * a, sd * a * 0.8], hs: COAST_H };
}
// a lattice leg pair of height h under a 14-wide track: posts, X-bracing, lemon bands. 4 x 16 x h
function vCoastLeg(h) {
  const v = new Vox(4, 16, h);
  for (const y of [1, 13]) v.box(1, y, 0, 3, y + 2, h, (x, yy, z) => z < 2 ? PR_CONC : z % 6 === 0 ? PR_LEMON : PR_VIO);
  for (let z = 2; z + 6 < h; z += 6) { v.line(1, 2, z, 1, 13, z + 5, PR_INK); v.line(2, 13, z, 2, 2, z + 5, PR_INK); }
  v.box(0, 0, h - 1, 4, 16, h, PR_INK);
  return prHazard(v, 2);
}
// a deck segment: two violet side chords, ink ties, the lemon spine on top. len x 16 x (rise + 3)
const _coastDeck = {};
function coastDeck(len, z0, z1) {
  const k = len + ':' + z0 + ':' + z1;
  if (_coastDeck[k]) return _coastDeck[k];
  const v = new Vox(len, 16, Math.max(z0, z1) + 3);
  for (let x = 0; x < len; x++) {
    const z = Math.round(lerp(z0, z1, (x + 0.5) / len));
    for (const y of [0, 15]) v.box(x, y, z, x + 1, y + 1, z + 2, (xx, yy, zz) => zz === z + 1 ? PR_PINK : PR_VIO);
    if (x % 3 === 0) v.box(x, 1, z, x + 1, 15, z + 1, PR_INK);
  }
  const m = v.toModel({}); m.name = 'coastdeck' + k; m.Nang = 32; m.h = Math.max(z0, z1) + 3; m.vox = v;
  return (_coastDeck[k] = m);
}
PROPS.coaster = {
  name: 'Coaster track', what: 'a violet lattice track on legs: rises from the snow, swings across the run and ends in mid-air 24 up; grind its spine and launch off the end, or slalom the leg pairs underneath',
  role: ['grindable', 'air', 'landmark', 'overhead'], size: [32, 16, 4], token: 'Pcoaster[@lat][:side]',
  opts: { len: 420, side: 1 },
  pieces(o) {
    const S = coastSpec(o), out = [], n = Math.round(S.len / 30);
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, s0 = S.len * t0, s1 = S.len * t1, l0 = splineAt(S.lats, t0), l1 = splineAt(S.lats, t1);
      const z0 = splineAt(S.hs, t0) - 2, z1 = splineAt(S.hs, t1) - 2, lo = Math.max(0, Math.floor(Math.min(z0, z1)));
      const seg = Math.round(Math.hypot(s1 - s0, l1 - l0)) + 2, rot = Math.atan2(l1 - l0, s1 - s0);
      out.push({ m: coastDeck(seg, Math.round(z0 - lo), Math.round(z1 - lo)), ds: (s0 + s1) / 2, dl: (l0 + l1) / 2, rot, col: 0, sort: 'up', hang: lo });
      const h = Math.round(z1 - 1);
      if (h >= 8 && k < n - 1 && k % 2 === 1) { // a leg pair every 60 along the spine
        const lg = 'prop_coastleg' + h;
        if (!MODEL_DEFS[lg]) def(lg, { N: 16, col: 3, outline: 'soft' }, () => vCoastLeg(h));
        // a leg pair either side of the spine: each post is a solid
        for (const sd of [-1, 1]) out.push({ m: prM(lg), ds: s1 - Math.sin(rot) * sd * 6, dl: l1 + Math.cos(rot) * sd * 6, rot, col: 0, sort: 'up' });
        for (const sd of [-1, 1]) out.push({ m: prM('prop_coastfoot'), ds: s1 - Math.sin(rot) * sd * 6, dl: l1 + Math.cos(rot) * sd * 6, rot, col: 3, sort: 'up' });
      }
    }
    // the take-off: chevron board at the end
    const tE = 1, lE = splineAt(S.lats, tE);
    out.push({ m: prM('prop_coastend'), ds: S.len + 2, dl: lE, rot: 0, col: 0, sort: 'up', hang: 18 });
    return out;
  },
  rails(o) { const S = coastSpec(o); return [{ ds: 0, len: S.len, lats: S.lats, hs: S.hs, mat: 'metal' }]; },
};
// the leg's footing: a short concrete pad that carries the collision. 4 x 4 x 2
def('prop_coastfoot', { N: 8, col: 3, outline: 'soft' }, () => { const v = new Vox(4, 4, 3); v.box(0, 0, 0, 4, 4, 1, PR_CONC); v.box(0, 0, 1, 4, 4, 3, (x, y, z) => ((x + y + z) >> 1) & 1 ? PR_TANG : PR_INK); return v; });
// end of the track: a lemon-on-pink chevron board facing down the run, hung under the lip. 2 x 18 x 6
def('prop_coastend', { N: 32, outline: 'soft', shadow: false }, () => {
  const v = new Vox(2, 18, 6);
  v.box(0, 0, 0, 2, 18, 6, (x, y, z) => { const c = Math.abs(y + 0.5 - 9); return ((c + z * 1.2) % 8) < 3 ? PR_LEMON : PR_PINK; });
  v.box(0, 0, 0, 2, 18, 1, PR_INK); v.box(0, 0, 5, 2, 18, 6, PR_INK);
  return v;
});

// =============================================================================================
// 3. Stone wall (the cabin's dry-stone wall): a snow-capped wall slanting right across the run and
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
};

// =============================================================================================
// 4. Wrap rail (the painting's gold rail swooping round a rock): a big snowy boulder in the middle of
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
def('prop_bigboulder', { N: 48, col: 20, outline: 'soft' }, () => vBoulder(46, 40, 26, 0));
def('prop_boulder2', { N: 32, col: 11, outline: 'soft' }, () => vBoulder(26, 22, 16, 5));
function wrapSpec(o) { const sd = o.side < 0 ? -1 : 1; return { sd, lats: [sd * 6, sd * 20, sd * 31, sd * 31, sd * 20, sd * 10], hs: [3, 7, 10, 10, 10, 15], ds: -100, len: 220 }; }
PROPS.wraprail = {
  name: 'Wrap rail', what: 'a big snowy boulder in the run with spindrift off its top and a gold rail that starts in front of it at snow level, sweeps round one flank at 10 high and kicks up past it',
  role: ['grindable', 'obstacle', 'landmark'], size: [46, 40, 26], token: 'Pwrap[@lat][:side]',
  opts: { side: 1 },
  pieces(o) {
    const S = wrapSpec(o), out = [
      { m: prM('prop_bigboulder'), ds: 6, dl: -S.sd * 3, rot: 0.2, col: 19, sort: 'up', fx: { kind: 'spindrift', dx: 0, dz: 24 } },
      { m: prM('prop_boulder2'), ds: 40, dl: -S.sd * 12, rot: -0.5, col: 10, sort: 'up' },
      { m: prM('prop_boulder2'), ds: -34, dl: -S.sd * 16, rot: 1.9, col: 10, sort: 'up' },
    ];
    inRailPieces(out, S.ds, S.len, S.lats, S.hs, 'gold');
    return out;
  },
  rails(o) { const S = wrapSpec(o); return [{ ds: S.ds, len: S.len, lats: S.lats, hs: S.hs, mat: 'metal', bar: false }]; },
};
// spindrift: snow torn off a ridge top, streaming downwind and thinning out
PROP_FX.spindrift = (e, dt) => {
  if (Math.random() < 16 * dt) {
    const a = e.a + 1.9 + (Math.random() - 0.5) * 0.5, v = 34 + Math.random() * 30;
    spawnP(0, e.x + (Math.random() - 0.5) * 20, e.y + (Math.random() - 0.5) * 20, e.z, Math.cos(a) * v, Math.sin(a) * v, 8 + Math.random() * 10, 1.4 + Math.random(), 1 + Math.random(), 2.2, Math.random() < 0.55 ? '#b8c8dc' : '#e8f0f8', e.z - 20);
  }
};

// =============================================================================================
// 5. Ice festival (the ice-sculpture celebration: gate, lantern strings, animal sculptures): an ice gate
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
function vSculpt(kind) {
  const v0 = vSculptBase(kind), K = 1.45, v = new Vox(Math.round(30 * K), Math.round(26 * K), Math.round(29 * K));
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
function festSpec(o) { const hw = inHw(o), half = hw + 26, F = half + 70; return { hw, half, F, len: o.len, strings: Math.max(2, Math.round(o.len / 90)) }; }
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
    // lantern strings across the plaza, sagging to 22 in the middle: the ceiling
    for (let j = 1; j <= S.strings; j++) {
      const ds = S.len * j / (S.strings + 0.5), A = [{ ds: -S.half - 4, z: 48 }, { ds: S.half + 4, z: 48 }];
      crossCables(out, ds, -S.half - 4, S.half + 4, d => liftZ(A, d));
      for (let d = -S.half + 14, k = j; d < S.half - 8; d += 18, k++) out.push({ m: prM('prop_lantern' + (k % 4)), ds, dl: d, rot: 0, col: 4, sort: 'up', hang: Math.round(liftZ(A, d)) - 6 });
      for (const sd of [-1, 1]) out.push({ m: getModel('lamppost'), ds, dl: sd * (S.half + 4), rot: 0, col: 1.2, sort: 'up' });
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
// 6. Overhang stand (the stadium mock-up's stand over the run): a grandstand off one side whose upper
// tier cantilevers out over most of the run at 24. Under it you can't air (the roof's edge smacks
// you); the open strip on the far side has a kicker. Pink mist cannons hang from the roof lip.
// =============================================================================================
// a slice of the cantilevered tier, x along the run, y across (out over the run toward -y). 24 x 40 x 10
function vOverTier() {
  // from overhead the stand is its roof: a white membrane on violet ribs, a pink and cyan lip toward the run (-y)
  const v = new Vox(24, 40, 6);
  v.box(0, 0, 0, 24, 40, 2, (x, y, z) => z === 0 ? 0x3c2a6a : PR_STEEL);                                    // soffit and deck
  for (let y = 0; y < 40; y += 10) v.box(0, y, 2, 24, y + 2, 4, PR_VIO);                                    // ribs across
  v.box(0, 0, 3, 24, 40, 5, (x, y, z) => z === 4 ? (y % 10 < 2 ? 0xd8deea : hashf(x, y, 101) < 0.08 ? 0xe4eaf2 : 0xf6f8fc) : 0xc8d0de); // membrane
  v.box(0, 0, 3, 24, 3, 6, (x, y, z) => z === 5 ? (x % 6 < 3 ? PR_PINK : PR_CYAN) : PR_INK);                // the lip
  return v;
}
def('prop_overtier', { N: 32, outline: 'soft' }, () => vOverTier());
// the stand's back: tall braced columns that hold the tier. 8 x 10 x 34
def('prop_overcol', { N: 16, col: 5, outline: 'soft' }, () => { const v = new Vox(8, 10, 34); v.box(1, 1, 0, 7, 9, 34, (x, y, z) => z % 8 === 0 ? PR_LEMON : PR_STEEL); v.line(1, 1, 4, 1, 9, 30, PR_STEEL2); return prHazard(v, 3); });
// mist cannon hung from the lip: a pink barrel. 6 x 6 x 6
def('prop_mistgun', { N: 8, outline: 'soft' }, () => { const v = new Vox(6, 6, 6); v.cyl(3, 3, 0, 6, 2.6, (x, y, z) => z === 0 ? PR_INK : PR_PINK); v.box(2, 2, 5, 4, 4, 6, PR_CYAN, 2); return v; });
const OVER_Z = 24;
PROPS.overstand = {
  name: 'Overhang stand', what: 'a grandstand off one side whose upper tier hangs out over most of the run at 24: no airs under it, a kicker in the open strip beyond, mist cannons on the lip',
  role: ['overhead', 'landmark', 'air'], size: [24, 40, 6], token: 'Pover[@lat][:side]',
  opts: { side: 1, len: 192 },
  pieces(o) {
    const sd = o.side < 0 ? -1 : 1, hw = inHw(o), out = [], reach = Math.round(hw * 0.62), back = hw + 40;
    // tier slices from off-piste out over the run, each 40 across
    for (let ds = 12; ds < o.len; ds += 24) for (let d = back; d > hw - 2 * reach + 20; d -= 40) {
      out.push({ m: prM('prop_overtier'), ds, dl: sd * (d - 20), rot: sd > 0 ? 0 : Math.PI, col: 14, sort: 'up', hang: OVER_Z });
    }
    for (let ds = 12; ds < o.len; ds += 48) out.push({ m: prM('prop_overcol'), ds, dl: sd * (back + 8), rot: 0, col: 5, sort: 'up' });
    // the seats themselves stand on the ground behind the piste edge, under the roof's back half
    for (let ds = 40; ds < o.len; ds += 64) out.push({ m: prM('prop_bleachers'), ds, dl: sd * (hw + 44), rot: sd > 0 ? 0 : Math.PI, col: 16, sort: 'up' });
    const lip = sd * (hw - 2 * reach + 20);
    for (let ds = 30; ds < o.len; ds += 60) out.push({ m: prM('prop_mistgun'), ds, dl: lip, rot: 0, col: 0, sort: 'up', hang: OVER_Z - 6, fx: { kind: 'mist', dx: 0, dz: 0 } });
    return out;
  },
  kicks(o) { const sd = o.side < 0 ? -1 : 1, hw = o.hwc || 120; return [{ ds: 100, dl: -sd * (hw - 40), size: 2 }]; },
};
PROP_FX.mist = (e, dt) => {
  if (Math.random() < 14 * dt) spawnP(0, e.x, e.y, e.z, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, -30 - Math.random() * 20, 1.2 + Math.random() * 0.8, 1.5, 3, Math.random() < 0.6 ? '#ff8ac0' : '#ffd0e4', 0);
};

Object.assign(PROP_TOK, {
  stairs: ['stairset', 'w'], coaster: ['coaster', 'side'], wall: ['stonewall', 'dir'],
  wrap: ['wraprail', 'side'], fest: ['festival', 'len'], over: ['overstand', 'side'],
});
