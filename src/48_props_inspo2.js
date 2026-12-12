// ==== 48_props_inspo2.js ====
// Fifth batch: the inspiration board's backlog (docs/props_inspo.md). A tram cabin sweeping low across
// the run, a rope-cone (yukitsuri) tree, a hoop tunnel, an arched footbridge, leaning deadfall, an
// icicle overhang, village utility wires and roof-buried houses. Each one changes the line:
//   Ptram    a moving ceiling: the cabin crosses low enough that any air under it clips it. Time it.
//   Pyuki    a tree in a cone of ropes; two guy ropes run up from the snow to its crown: grind up and fly off
//   Phoops   a winding tunnel of greenhouse hoops (solid feet, no airs inside) with a box rail through it
//   Pfoot    a humped footbridge slanting across the run: ride under its middle, or ollie onto a handrail
//            at its foot and grind up over the hump
//   Plean    a snapped trunk leaning up onto a snag (a launch log), a trunk across one lane at head
//            height (tuck under it) and a log lying on the snow
//   Picicle  a rock overhang over one side, icicles dropping from its lip on a rhythm, an ice ledge under it
//   Pwires   crooked village poles off-piste, wires criss-crossing the run at mixed heights (a ceiling
//            that clips airs), birds lifting off the wires, a kicker under the one high window
//   Pburied  houses snowed in to the eaves: each roof is a kicker, a chimney stands on one edge
// Two of them move (the tram, the icicles). They are crossing lines in W.lifts, like 38_props_over's
// train: carsAt(L, t, out) is a pure function of sim time, so they stay deterministic, and 50_sim
// calls their L.collide(L, W, r, sp, air) and L.botBrake(L, r, sp) hooks.

const BK = { rope: 0xd8c08a, ropeL: 0xeedcae, ropeD: 0x9a8058, bark: 0x6a4a30, barkD: 0x4a3220, barkL: 0x8a6a48, wood: 0xc89a5e,
  pine: 0x2e5a48, pineD: 0x1e4034, pine2: 0x3a7058, film: 0xdaf0fa, filmD: 0xa8c8dc, red: 0xe8483c, redD: 0xa82a24, stone: 0x9a968c, stoneD: 0x6e6a62, warm: 0xffc860 };
const SNOWC = (x, y, z) => hashf(x, y, z + 211) < 0.2 ? 0xdde8f4 : 0xf6faff;
const bkSide = (o) => (o && (o.side < 0 || o.dir < 0)) ? -1 : 1;
const smooth01 = (u) => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);

// a sloped log for a rail to sit on: round in section (radius 3), its top voxel exactly on the rail line
// from h0 to h1 (as inRailSeg: test/props_bake.js checks rails sit on their models). len x 7 x h
const _logSeg = {};
function logSeg(len, h0, h1) {
  h0 = Math.max(4, Math.round(h0)); h1 = Math.max(4, Math.round(h1));
  const k = len + ':' + h0 + ':' + h1;
  if (_logSeg[k]) return _logSeg[k];
  const v = new Vox(len, 7, Math.max(h0, h1) + 1);
  for (let x = 0; x < len; x++) {
    const top = Math.round(lerp(h0, h1, (x + 0.5) / len)), cz = top - 3;
    for (let y = 0; y < 7; y++) for (let z = Math.max(0, cz - 3); z <= top; z++) {
      const d = (y - 3) * (y - 3) + (z - cz) * (z - cz);
      if (d > 10.5) continue;
      v.set(x, y, z, z === top ? (hashf(x, y, 221) < 0.6 ? 0xf6faff : BK.barkL) : x % 9 === 0 ? BK.barkD : hashf(x, y + z, 223) < 0.3 ? BK.barkL : BK.bark);
    }
  }
  const m = v.toModel({}); m.name = 'logseg' + k; m.Nang = 32; m.h = Math.max(h0, h1) + 1; m.vox = v;
  return (_logSeg[k] = m);
}
// a log along a rail spline, cut in pieces of about 16 (like inRailPieces)
function logPieces(out, ds0, len, lats, hs) {
  const n = Math.max(2, Math.round(len / 16) + 1);
  for (let k = 0; k < n - 1; k++) {
    const t0 = k / (n - 1), t1 = (k + 1) / (n - 1);
    const s0 = ds0 + len * t0, s1 = ds0 + len * t1, l0 = splineAt(lats, t0), l1 = splineAt(lats, t1);
    const seg = Math.round(Math.hypot(s1 - s0, l1 - l0)) + 2;
    out.push({ m: logSeg(seg, splineAt(hs, t0), splineAt(hs, t1)), ds: (s0 + s1) / 2, dl: (l0 + l1) / 2, rot: Math.atan2(l1 - l0, s1 - s0), col: 0, sort: 'low' });
  }
}
// a cable or rope between two points (ds, dl, z) with a sag, cut into pieces at most seg long, each hung
// at its own low point; col > 0 makes each piece catch a rider whose head reaches it (a ceiling)
function spanPieces(out, a, b, sag, seg, col, mk) {
  const L = Math.hypot(b.ds - a.ds, b.dl - a.dl), n = Math.max(1, Math.ceil(L / seg)), rot = Math.atan2(b.dl - a.dl, b.ds - a.ds);
  const zf = (t) => lerp(a.z, b.z, t) - sag * 4 * t * (1 - t);
  let lowest = Infinity;
  for (let j = 0; j < n; j++) {
    const t0 = j / n, t1 = (j + 1) / n, z0 = zf(t0), z1 = zf(t1), lo = Math.floor(Math.min(z0, z1));
    lowest = Math.min(lowest, lo);
    const len = Math.round(L / n) + 1;
    out.push({ m: mk(len, Math.round(z0 - lo), Math.round(z1 - lo)), ds: lerp(a.ds, b.ds, (t0 + t1) / 2), dl: lerp(a.dl, b.dl, (t0 + t1) / 2), rot, col, sort: 'up', hang: lo });
  }
  return lowest;
}
const _ropeSeg = {};
function ropeSeg(len, z0, z1) {
  const k = len + ':' + z0 + ':' + z1;
  if (_ropeSeg[k]) return _ropeSeg[k];
  const v = new Vox(len, 1, Math.max(z0, z1) + 1), n = Math.max(len, Math.abs(z1 - z0));
  for (let i = 0; i <= n; i++) { const x = Math.min(len - 1, Math.round(i / n * (len - 1))), z = Math.round(lerp(z0, z1, i / n)); v.set(x, 0, z, i % 7 === 0 ? BK.ropeD : i % 3 ? BK.rope : BK.ropeL); }
  const m = v.toModel({}); m.name = 'rope' + k; m.Nang = 32; m.h = Math.max(z0, z1) + 1; m.vox = v;
  return (_ropeSeg[k] = m);
}
const wireSeg = (len, z0, z1) => cableSegModel(len, z0, z1, 2);

// =============================================================================================
// 1. Tram cabin: a moving ceiling. Two tall towers just off the piste, track ropes across the run and a
// station low in the trees each side. One big red cabin shuttles station to station, dwelling at each.
// Over the middle its floor is 16 up: standing tall you hit it, tucked you pass under, in the air you clip
// it. So time it, or tuck. A kicker in front of the line makes the air a timing call too.
// =============================================================================================
function vTramTower() {
  const v = new Vox(14, 14, 48);
  for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let z = 0; z < 44; z++) {
    const t = z / 44, x = Math.round(cx ? lerp(12, 8, t) : lerp(1, 5, t)), y = Math.round(cy ? lerp(12, 8, t) : lerp(1, 5, t));
    v.box(x, y, z, x + 1, y + 1, z + 1, (z >> 3) % 2 ? PR_LEMON : PR_STEEL);
  }
  for (let z = 4; z < 44; z += 8) { const a = Math.round(lerp(1, 5, z / 44)), b = Math.round(lerp(12, 8, z / 44)); v.line(a, a, z, b, a, z + 7, PR_STEEL2); v.line(a, b, z, b, b, z + 7, PR_STEEL2); v.line(a, a, z, a, b, z + 7, PR_STEEL2); v.line(b, a, z, b, b, z + 7, PR_STEEL2); }
  v.box(3, 3, 43, 11, 11, 45, PR_STEEL);                                                    // the head
  v.box(2, 5, 45, 12, 9, 48, (x, y, z) => z === 47 ? PR_CYAN : PR_INK);                     // the saddle with its track shoes
  return prHazard(v, 2);
}
def('prop_tramtower', { N: 32, col: 5, outline: 'soft' }, () => vTramTower());
// the cabin, x along its travel (it hangs rot PI/2): a big red box with a ring of windows, a red roof
// with a lemon trim and a white number band (it's the roof you see from above), and the carriage on top
// that runs on the ropes. 40 x 22 x 16
def('prop_tramcab0', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(40, 22, 16);
  v.box(1, 1, 0, 39, 21, 12, (x, y, z) => z === 0 ? PR_INK : z === 3 ? PR_LEMON : (z >= 6 && z <= 9) ? ((x % 4 === 0 || y % 4 === 0) ? PR_INK : 0xbfe8ff) : (x === 1 || x === 38 || y === 1 || y === 20 ? BK.redD : BK.red));
  v.box(1, 1, 12, 39, 21, 13, (x, y) => x < 3 || x > 36 || y < 3 || y > 18 ? PR_LEMON : (y >= 9 && y <= 12 ? 0xf4f8fc : BK.red)); // the roof
  v.box(19, 10, 13, 21, 12, 14, PR_INK);                                                     // the hanger
  v.box(12, 8, 14, 28, 14, 16, (x, y, z) => (x === 12 || x === 27) && z === 15 ? PR_CYAN : PR_STEEL); // the carriage, its wheels
  return v;
});
function tramSpec(o) {
  const half = crossHalf(o), F = half + 30, D = F + 60;
  return { kind: 'tram', cross: true, half, F, D, anchors: [{ ds: -D, z: 16 }, { ds: -F, z: 47 }, { ds: F, z: 47 }, { ds: D, z: 16 }],
    car: 'prop_tramcab', nCar: 1, hang: 16, trav: 5.6, dwell: 1.8,
    span: [-40, 40], clear: [-40, 40, -D - 50, D + 50], carsAt: tramCars, collide: tramCollide, botBrake: tramBrake };
}
// where the cabin is across the line (dl) at time t: dwell, ease across, dwell, ease back
function tramDl(L, t) {
  const cyc = 2 * (L.trav + L.dwell), f = ((t + (L.s * 0.13) % cyc) % cyc + cyc) % cyc, e = L.D - 14;
  let u;
  if (f < L.dwell) u = 0;
  else if (f < L.dwell + L.trav) u = smooth01((f - L.dwell) / L.trav);
  else if (f < 2 * L.dwell + L.trav) u = 1;
  else u = 1 - smooth01((f - 2 * L.dwell - L.trav) / L.trav);
  return lerp(-e, e, u);
}
function tramCars(L, t, out) { const dl = tramDl(L, t); out.push({ ds: 0, dl, z: liftZ(L.anchors, dl), k: 0, rot: Math.PI / 2 }); return out; }
function tramCollide(L, W, r, sp, air) {
  if (r.bail > 0 || r.rail || Math.abs(r.s - L.s) > 14) return;
  const dl = tramDl(L, W.t);
  if (Math.abs(r.lat - (L.lat + dl)) > 22) return;
  const zb = terrainAt(W.C, r.x, r.y) + liftZ(L.anchors, dl) - L.hang, top = r.z + (air || r.tuck || r.load > 0.15 ? RIDER_LOW : RIDER_TALL);
  if (top > zb && r.z < zb + 13) bail(r, 'SMACKED', false, 'tram');
}
// bots: the cabin coming across our lat when we'd get to the line: wait for it to pass
function tramBrake(L, r, sp) {
  const d = L.s - r.s;
  if (d < -8 || d > 60 + sp * 2.2 || !SIM_W) return false;
  const eta = Math.max(0, d) / Math.max(40, sp);
  for (const dt of [-0.4, 0, 0.4, 0.8]) if (Math.abs(L.lat + tramDl(L, SIM_W.t + eta + dt) - r.lat) < 40) return true;
  return false;
}
PROPS.tram = {
  name: 'Tram crossing', what: 'an aerial tram crossing low over the run: towers just off the piste, stations in the trees, one big red cabin shuttling across. Over the middle its floor is 16 up: time it, tuck under it (13), and time the kicker in front of it',
  role: ['landmark', 'overhead', 'timing', 'air'], size: [14, 14, 48], token: 'Ptram[@lat][:half]',
  opts: {},
  pieces(o) {
    const L = tramSpec(o), A = L.anchors, out = [];
    for (const d of [-L.F, L.F]) out.push({ m: prM('prop_tramtower'), ds: 0, dl: d, rot: 0, col: 5, sort: 'up' });
    out.push({ m: prM('prop_liftstation'), ds: 0, dl: -L.D - 10, rot: Math.PI / 2, col: 17, sort: 'up' });
    out.push({ m: prM('prop_liftstation'), ds: 0, dl: L.D + 10, rot: -Math.PI / 2, col: 17, sort: 'up' });
    for (const ds of [-3, 3]) for (let i = 0; i < 3; i++) crossCables(out, ds, A[i].ds, A[i + 1].ds, d => liftZ(A, d));
    return out;
  },
  kicks() { return [{ ds: -110, dl: 0, size: 2 }]; },
  line(o) { return tramSpec(o); },
};

// =============================================================================================
// 2. Rope-cone tree (yukitsuri: the winter rope cones of a snow garden): a pine on a mound in the run, a
// mast up through it and a cone of ropes from its top to a ring of stakes (the ring is solid). Two guy
// ropes run up from the snow, uphill of it, to the crown: ollie on at the stake, grind up to 24 and fly
// off past the tree. Stone lanterns at the run's edges light it at night.
// =============================================================================================
def('prop_yukimound', { N: 32, outline: false }, () => {
  const v = new Vox(44, 44, 3);
  for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) {
    const r = Math.hypot(x + 0.5 - 22, y + 0.5 - 22);
    if (r > 21.5) continue;
    const h = r < 16 ? 2 : r < 19 ? 1 : 0;
    v.box(x, y, 0, x + 1, y + 1, h + 1, (xx, yy, z) => r > 18.5 && r < 20.5 && hashf(x, y, 241) < 0.7 ? (z ? BK.stone : BK.stoneD) : SNOWC(xx, yy, z));
  }
  return v;
});
function vYukiPine() {
  const v = new Vox(32, 32, 48);
  v.cyl(16, 16, 0, 10, 2.5, BK.bark);
  for (let tier = 0; tier < 6; tier++) {
    const z0 = 6 + tier * 6, rr = 13 - tier * 2;
    for (let z = z0; z < z0 + 6; z++) {
      const rz = rr * (1 - (z - z0) / 9);
      v.cyl(16, 16, z, z + 1, rz, (x, y) => { const d = Math.hypot(x - 16, y - 16); return d > rz - 1.6 && z === z0 + 1 ? SNOWC(x, y, z) : hashf(x, y, z + 243) < 0.3 ? BK.pine2 : (d > rz - 1 ? BK.pineD : BK.pine); });
    }
  }
  v.box(15, 15, 0, 17, 17, 48, (x, y, z) => z > 38 ? BK.ropeD : 0x8a7a5a);                  // the mast
  for (let z = 41; z < 46; z++) v.cyl(16, 16, z, z + 1, 1 + (46 - z) * 0.6, z === 45 ? BK.ropeL : BK.rope); // the straw crown
  return v;
}
def('prop_yukipine', { N: 48, col: 12, outline: 'soft' }, () => vYukiPine());
def('prop_yukistake', { N: 16, col: 2.5, outline: 'soft' }, () => { const v = new Vox(3, 3, 7); v.box(1, 1, 0, 2, 2, 7, (x, y, z) => z % 3 === 0 ? 0x5a8a3a : 0x7ab050); v.box(0, 0, 5, 3, 3, 6, BK.rope); return v; });
// a stone snow lantern (tōrō): base, post, the light box (warm at night), a wide snow-capped roof. 12 x 12 x 18
def('prop_toro', { N: 16, col: 4, outline: 'soft' }, () => {
  const v = new Vox(12, 12, 18);
  v.box(3, 3, 0, 9, 9, 2, BK.stoneD); v.box(5, 5, 2, 7, 7, 8, BK.stone);
  v.box(3, 3, 8, 9, 9, 12, (x, y, z) => (x === 3 || x === 8 || y === 3 || y === 8) && z > 8 && z < 11 && (x + y) % 2 ? BK.warm : BK.stone);
  v.box(1, 1, 12, 11, 11, 14, BK.stoneD); v.box(1, 1, 14, 11, 11, 16, SNOWC); v.box(5, 5, 16, 7, 7, 18, BK.stone);
  return v;
});
LIGHT_SRC.prop_toro = { c: '#ffc070', dz: 10, sz: 0.6, a: 0.7, night: 1 };
function yukiSpec(o) {
  const g = [];
  for (const sd of [-1, 1]) g.push({ sd, ds: -150, len: 136, lats: [52, 44, 30, 18].map(l => sd * l), hs: [3, 9, 17, 24] });
  return g;
}
PROPS.yukitsuri = {
  name: 'Rope-cone tree', what: 'a pine on a mound in the run held in a cone of ropes from a mast to a ring of stakes (solid); two guy ropes run up from the snow uphill of it to the crown: grind up one to 24 and fly off past the tree. Stone lanterns at the edges',
  role: ['grindable', 'obstacle', 'landmark'], size: [32, 32, 48], token: 'Pyuki[@lat]', botAvoid: true,
  opts: {},
  pieces(o) {
    const out = [
      { m: prM('prop_yukipine'), ds: 0, dl: 0, rot: 0.3, col: 12, sort: 'up' },
      { m: prM('prop_yukimound'), ds: 0, dl: 0, rot: 0, col: 0, sort: 'low' },
    ];
    // the cone: 16 ropes from the mast top (45) down to stakes at radius 34
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + 0.1, c = Math.cos(a), s = Math.sin(a), len = 32;
      out.push({ m: ropeSeg(len, 44, 2), ds: c * (2 + len / 2), dl: s * (2 + len / 2), rot: a, col: 0, sort: 'up' });
      out.push({ m: prM('prop_yukistake'), ds: c * 35, dl: s * 35, rot: 0, col: 2.5, sort: 'up' });
    }
    for (const g of yukiSpec(o)) {
      inRailPieces(out, g.ds, g.len, g.lats, g.hs, 'rope');
      out.push({ m: prM('prop_yukistake'), ds: g.ds - 4, dl: g.lats[0] + g.sd * 3, rot: 0, col: 0, sort: 'up' });
    }
    const hw = inHw(o);
    for (const sd of [-1, 1]) for (const ds of [-90, 70]) out.push({ m: prM('prop_toro'), ds, dl: sd * (hw - 12), rot: 0.4, col: 4, sort: 'up' });
    return out;
  },
  rails(o) { return yukiSpec(o).map(g => ({ ds: g.ds, len: g.len, lats: g.lats, hs: g.hs, mat: 'wood', bar: false })); },
};

// =============================================================================================
// 3. Hoop tunnel (a farm's greenhouse hoops, left up in the snow): a winding tunnel of hoops 76 wide, every
// 34 down the run. Their feet are solid and their tops catch airs, so inside you ride it on the ground or
// on the lemon box rail that winds through the middle. Torn film still hangs on some bays and sifts snow.
// =============================================================================================
const HOOP_W = 76;
function vHoop() {
  const v = new Vox(HOOP_W + 2, 4, 29), c = (HOOP_W + 2) / 2;
  const zt = (x) => { const u = (x + 0.5 - c) / c; return Math.round(12 + 16 * Math.sqrt(Math.max(0, 1 - u * u))); };
  for (let x = 0; x < HOOP_W + 2; x++) {
    const a = zt(x), b = zt(Math.min(HOOP_W + 1, x + 1)), lo = x < 2 || x > HOOP_W - 1 ? 0 : Math.min(a, b) - 1;
    v.box(x, 1, lo, x + 1, 3, Math.max(a, b) + 1, (xx, y, z) => z === Math.max(a, b) && y === 1 ? 0xf2f6fa : (xx >> 2) % 5 === 0 ? 0x8a94a0 : 0xc8d0da);
  }
  return v;
}
def('prop_hoop', { N: 48, outline: 'soft' }, () => vHoop());
def('prop_hoopfoot', { N: 16, col: 3, outline: 'soft' }, () => { const v = new Vox(6, 6, 4); v.box(0, 0, 0, 6, 6, 3, PR_CONC); v.box(0, 0, 3, 6, 6, 4, SNOWC); return prHazard(v, 2); });
def('prop_hoopclamp', { N: 16, outline: 'soft' }, () => { const v = new Vox(6, 6, 3); v.box(1, 0, 0, 5, 6, 2, PR_STEEL2); v.box(1, 0, 2, 5, 6, 3, (x, y) => y % 2 ? PR_LEMON : PR_STEEL); return v; });
// film over one bay, following the hoop's curve, torn. x across (78), y along the run (34)
function vHoopFilm(seed) {
  const v = new Vox(HOOP_W + 2, 34, 29), c = (HOOP_W + 2) / 2;
  for (let x = 2; x < HOOP_W; x++) {
    const u = (x + 0.5 - c) / c, z = Math.round(12 + 16 * Math.sqrt(Math.max(0, 1 - u * u))) - 1;
    for (let y = 0; y < 34; y++) {
      const tear = hashf(x >> 2, y >> 2, seed) < 0.42 || (Math.abs(u) > 0.75 && hashf(x >> 1, y >> 3, seed + 1) < 0.6);
      if (tear) continue;
      v.set(x, y, z, Math.abs(u) < 0.45 && hashf(x, y, seed + 2) < 0.75 ? SNOWC(x, y, z) : (x + y) % 6 === 0 ? BK.filmD : BK.film);
    }
  }
  v.set(Math.round(c), 17, 28, 0xf6faff);
  return v;
}
for (let k = 0; k < 3; k++) def('prop_hoopfilm' + k, { N: 48, outline: false }, () => vHoopFilm(251 + k * 7));
function hoopSpec(o) {
  const n = (o && o.n) || 7, gap = 34, sd = bkSide(o), L = (n - 1) * gap;
  const c = (ds) => sd * 22 * Math.sin(ds / L * 1.6 * Math.PI);
  return { n, gap, L, c };
}
PROPS.hooptunnel = {
  name: 'Hoop tunnel', what: 'a winding tunnel of greenhouse hoops left up in the snow: solid feet, tops that catch airs, torn film on some bays sifting snow, and a lemon box rail winding through the middle',
  role: ['grindable', 'landmark', 'overhead'], size: [78, 4, 29], token: 'Phoops[@lat][:n]',
  opts: { n: 7 },
  pieces(o) {
    const S = hoopSpec(o), out = [];
    for (let i = 0; i < S.n; i++) {
      const ds = i * S.gap, c = S.c(ds);
      out.push({ m: prM('prop_hoop'), ds, dl: c, rot: Math.PI / 2, col: 0, sort: 'up' });
      for (const e of [-1, 1]) out.push({ m: prM('prop_hoopfoot'), ds, dl: c + e * (HOOP_W / 2), rot: 0, col: 3, sort: 'up' });
      out.push({ m: prM('prop_hoopclamp'), ds, dl: c, rot: 0, col: 20, sort: 'up', hang: 26 });
      if (i < S.n - 1 && [1, 2, 4].includes(i)) {
        const m = (ds + S.gap / 2);
        out.push({ m: prM('prop_hoopfilm' + (i % 3)), ds: m, dl: S.c(m), rot: Math.PI / 2, col: 0, sort: 'up', fx: { kind: 'sift', dx: 0, dz: 24 } });
      }
    }
    return out;
  },
  rails(o) {
    const S = hoopSpec(o), lats = [];
    for (let k = 0; k <= 6; k++) lats.push(S.c(-20 + (S.L + 40) * k / 6));
    return [{ ds: -20, len: S.L + 40, lats, hs: [3, 4, 4, 4, 4, 4, 3], mat: 'metal' }];
  },
  clear(o) { const S = hoopSpec(o); return [-20, S.L + 20, -70, 70]; },
};
PROP_FX.sift = (e, dt) => {
  if (Math.random() < 6 * dt) spawnP(0, e.x + (Math.random() - 0.5) * 40, e.y + (Math.random() - 0.5) * 40, e.z, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, -18 - Math.random() * 10, 1.4, 1, 1.2, Math.random() < 0.5 ? '#f4f8fc' : '#dde8f4', e.z - 26);
};

// =============================================================================================
// 4. Arched footbridge: a timber footbridge humped over the run on a slant (like the stone wall), its feet
// on the snow just inside the edges and its path running on into the trees with lamps. Under its middle
// the deck is high enough to ride under (airs clip it); near its feet it's a wall. Ollie onto a handrail
// where it meets the snow and grind up over the hump (31) and down the other side.
// =============================================================================================
function footSpec(o) {
  const hw = inHw(o), sd = bkSide(o), E = hw - 4, slope = 0.62;
  const top = (dl) => Math.max(0, 28 * (1 - (dl / E) * (dl / E)));
  return { hw, sd, E, slope, top };
}
const _deckSeg = {};
function deckSeg(len, z0, z1) {
  const k = len + ':' + z0 + ':' + z1;
  if (_deckSeg[k]) return _deckSeg[k];
  const v = new Vox(len, 12, Math.max(z0, z1) + 1);
  for (let x = 0; x < len; x++) {
    const t = Math.round(lerp(z0, z1, (x + 0.5) / len));
    v.box(x, 0, Math.max(0, t - 3), x + 1, 12, t + 1, (xx, y, z) => z === t ? (y === 0 || y === 11 ? BK.barkD : hashf(x, y, 261) < 0.4 ? 0xf6faff : (x % 3 === 0 ? BK.barkL : BK.wood)) : (y === 0 || y === 11 ? BK.barkD : BK.bark));
  }
  const m = v.toModel({}); m.name = 'deck' + k; m.Nang = 32; m.h = Math.max(z0, z1) + 1;
  return (_deckSeg[k] = m);
}
def('prop_footpath', { N: 32, outline: false, shadow: false }, () => {
  const v = new Vox(40, 14, 1);
  v.box(0, 0, 0, 40, 14, 1, (x, y) => y === 0 || y === 13 ? 0xc8d4e2 : hashf(x >> 1, y >> 1, 263) < 0.3 ? 0xdde6f0 : 0xe8eef6);
  return v;
});
def('prop_footpier', { N: 16, col: 6, outline: 'soft' }, () => { const v = new Vox(10, 14, 8); v.box(0, 0, 0, 10, 14, 7, (x, y, z) => (x + z * 3) % 5 === 0 ? BK.stoneD : BK.stone); v.box(0, 0, 7, 10, 14, 8, SNOWC); return v; });
def('prop_footlamp', { N: 16, col: 1.5, outline: 'soft' }, () => { const v = new Vox(4, 4, 24); v.box(1, 1, 0, 3, 3, 21, (x, y, z) => z < 3 ? BK.stoneD : PR_INK); v.box(0, 0, 21, 4, 4, 23, BK.warm); v.box(0, 0, 23, 4, 4, 24, PR_INK); return v; });
LIGHT_SRC.prop_footlamp = { c: '#ffc070', dz: 22, sz: 0.7, a: 0.7, night: 1 };
PROPS.footbridge = {
  name: 'Arched footbridge', what: 'a humped timber footbridge slanting across the run, its path running on into the trees: ride under its middle (airs clip it, its ends are a wall), or ollie onto a handrail at its foot and grind up over the hump and down',
  role: ['grindable', 'landmark', 'overhead'], size: [40, 12, 31], token: 'Pfoot[@lat][:dir]',
  opts: { dir: 1 },
  pieces(o) {
    const S = footSpec(o), out = [], rot = Math.atan2(1, S.slope * S.sd);
    // the deck: pieces about 16 across, each hung at its underside (3 below its top). Where the top is
    // under 15 the deck is a ramp onto the snow: drawn low, no collision (you ollie over it onto a handrail)
    const n = Math.ceil(2 * S.E / 16);
    for (let j = 0; j < n; j++) {
      const a = -S.E + 2 * S.E * j / n, b = -S.E + 2 * S.E * (j + 1) / n, ta = S.top(a), tb = S.top(b), lo = Math.max(0, Math.floor(Math.min(ta, tb)) - 3);
      const len = Math.round(Math.hypot(S.slope * (b - a), b - a)) + 1, m = (a + b) / 2;
      const low = Math.max(ta, tb) < 15;
      out.push({ m: deckSeg(len, Math.round(ta - lo), Math.round(tb - lo)), ds: S.sd * S.slope * m, dl: m, rot, col: low ? 0 : 8, sort: low ? 'low' : 'up', hang: low ? 0 : lo });
    }
    // the path on into the trees both ways: stone piers at the feet, a path, lamps
    for (const e of [-1, 1]) {
      const f = e * (S.E + 8);
      out.push({ m: prM('prop_footpier'), ds: S.sd * S.slope * f, dl: f, rot, col: 0, sort: 'up' });
      for (let k = 0; k < 4; k++) { const d = e * (S.E + 30 + k * 38); out.push({ m: prM('prop_footpath'), ds: S.sd * S.slope * d, dl: d, rot, col: 0, sort: 'low' }); }
      for (const k of [0, 2]) { const d = e * (S.E + 40 + k * 38); out.push({ m: prM('prop_footlamp'), ds: S.sd * S.slope * d + 10, dl: d, rot: 0, col: 1.5, sort: 'up' }); }
    }
    for (const g of footRails(S)) inRailPieces(out, g.ds, g.len, g.lats, g.hs, 'rope');
    return out;
  },
  rails(o) { return footRails(footSpec(o)).map(g => ({ ds: g.ds, len: g.len, lats: g.lats, hs: g.hs, mat: 'wood', bar: false })); },
  clear(o) { const S = footSpec(o), F = S.E + 180; return [-S.slope * F - 30, S.slope * F + 30, -F, F]; },
};
// the two handrails, 6 above the deck along its edges (ds +-6), from where the deck meets the snow on the
// uphill end to the other foot. As s runs down the run the rail runs across: lat = (ds - off) / slope
function footRails(S) {
  const out = [], e = S.E - 4;
  for (const off of [-6, 6]) {
    const lats = [], hs = [];
    // the rail curls down to 4 at both ends, where it meets the snow, so you can ollie on
    for (let k = 0; k <= 8; k++) { const d = -e + 2 * e * k / 8, dl = S.sd > 0 ? d : -d; lats.push(dl); hs.push(k === 0 || k === 8 ? 4 : Math.round(S.top(dl) + 6)); }
    out.push({ ds: -S.slope * e + off, len: 2 * S.slope * e, lats, hs });
  }
  return out;
}

// =============================================================================================
// 5. Leaning deadfall: a snapped trunk leaning up from the snow onto a dead snag (a launch log: grind it
// up to 21 and fly), a trunk lying across the other lane on two stumps at head height (tuck under it or
// go round) and a log lying on the snow lower down (a low grind, or ollie it).
// =============================================================================================
def('prop_snag', { N: 32, col: 4, outline: 'soft' }, () => {
  const v = new Vox(10, 10, 40);
  v.cyl(5, 5, 0, 36, 3.2, (x, y, z) => z % 7 === 0 ? BK.barkD : hashf(x, y, z + 271) < 0.25 ? BK.barkL : 0x7a6a5a);
  for (let z = 36; z < 40; z++) v.box(4 + (z & 1), 4, z, 6, 6, z + 1, 0x7a6a5a);             // the broken top
  v.box(2, 2, 24, 8, 8, 25, SNOWC); v.line(5, 5, 18, 0, 5, 24, BK.barkD);                   // a dead branch
  return v;
});
def('prop_stump', { N: 16, col: 4, outline: 'soft' }, () => { const v = new Vox(9, 9, 16); v.cyl(4.5, 4.5, 0, 15, 3.6, (x, y, z) => z % 5 === 0 ? BK.barkD : BK.bark); v.cyl(4.5, 4.5, 15, 16, 3, (x, y) => hashf(x, y, 273) < 0.5 ? 0xf6faff : 0xc89a5e); return v; });
// a trunk lying level, x along it, 20 long, round: hung across the lane. 20 x 8 x 7
def('prop_limbolog', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(20, 8, 7);
  for (let x = 0; x < 20; x++) for (let y = 0; y < 8; y++) for (let z = 0; z < 7; z++) {
    const d = (y - 3.5) * (y - 3.5) + (z - 3) * (z - 3);
    if (d < 11.5) v.set(x, y, z, z >= 5 && hashf(x, y, 275) < 0.7 ? 0xf6faff : x % 7 === 0 ? BK.barkD : hashf(x, y + z, 277) < 0.3 ? BK.barkL : BK.bark);
  }
  return v;
});
def('prop_snapend', { N: 16, outline: 'soft' }, () => { const v = new Vox(6, 8, 6); for (let x = 0; x < 6; x++) v.box(x, 1, 0, x + 1, 7, 6 - (x * 5 + 3) % 4, (xx, y, z) => (y === 1 || y === 6) ? BK.bark : (y + z) % 3 ? 0xd8b070 : BK.barkL); return v; });
function leanSpec(o) {
  const sd = bkSide(o);
  return { sd,
    launch: { ds: -140, len: 152, lats: [26, 30, 34, 37, 39].map(l => sd * l), hs: [4, 8, 13, 18, 21] },
    ground: { ds: 150, len: 130, lats: [12, -2, -18, -32].map(l => sd * l), hs: [5, 5, 5, 5] } };
}
PROPS.leandeadfall = {
  name: 'Leaning deadfall', what: 'a snapped trunk leaning up onto a dead snag (grind it up to 21 and launch), a trunk across the other lane on two stumps at head height (tuck under it or go round) and a log on the snow lower down',
  role: ['grindable', 'obstacle', 'landmark'], size: [10, 10, 40], token: 'Plean[@lat][:side]',
  opts: { side: 1 },
  pieces(o) {
    const S = leanSpec(o), sd = S.sd, out = [];
    out.push({ m: prM('prop_snag'), ds: S.launch.ds + S.launch.len - 16, dl: S.launch.lats[4] + sd * 9, rot: 0, col: 4, sort: 'up' });
    logPieces(out, S.launch.ds, S.launch.len, S.launch.lats, S.launch.hs);
    out.push({ m: prM('prop_snapend'), ds: S.launch.ds - 4, dl: S.launch.lats[0], rot: 0, col: 0, sort: 'low' });
    out.push({ m: prM('prop_stump'), ds: S.launch.ds - 10, dl: S.launch.lats[0] + sd * 12, rot: 0, col: 4, sort: 'up' });
    // the limbo trunk: across the other lane, its underside 15 up
    for (let k = 0; k < 4; k++) out.push({ m: prM('prop_limbolog'), ds: 40, dl: -sd * (24 + k * 19), rot: Math.PI / 2, col: 8, sort: 'up', hang: 15 });
    for (const d of [18, 102]) out.push({ m: prM('prop_stump'), ds: 40, dl: -sd * d, rot: 0, col: 4, sort: 'up' });
    logPieces(out, S.ground.ds, S.ground.len, S.ground.lats, S.ground.hs);
    out.push({ m: prM('prop_stump'), ds: S.ground.ds + S.ground.len + 6, dl: S.ground.lats[3] - sd * 4, rot: 0, col: 4, sort: 'up' });
    return out;
  },
  rails(o) { const S = leanSpec(o); return [S.launch, S.ground].map(g => ({ ds: g.ds, len: g.len, lats: g.lats, hs: g.hs, mat: 'wood', bar: false })); },
};

// =============================================================================================
// 6. Icicle overhang: a rock overhang over one side of the run at 30, a cliff under it in the trees and an
// ice ledge to grind in its shade. Icicles hang from its lip and drop one by one on a rhythm: each shakes
// and drips first, then falls and shatters. Ride the ledge and read the shaking, or keep to the open side.
// =============================================================================================
function vOverhangSlab(seed) {
  const v = new Vox(72, 72, 14);
  for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) {
    const edge = 6 + 5 * hashf(x >> 3, seed, 281), edgeX = 3 + 3 * hashf(y >> 3, seed, 283);
    if (y < edge || x < edgeX || x > 71 - edgeX) continue;
    const th = 7 + Math.round(3 * hashf(x >> 2, y >> 2, seed + 285));
    v.box(x, y, 2, x + 1, y + 1, 2 + th, (xx, yy, z) => z >= th && hashf(x, y, 287) < 0.85 ? SNOWC(x, y, z) : (xx + z * 2) % 9 === 0 ? PI_IN.slate3 : hashf(x, y, z + 289) < 0.3 ? PI_IN.slate2 : PI_IN.slate);
    if (y < edge + 2 && x % 4 === seed % 4) v.box(x, y, 0, x + 1, y + 1, 2, PI_IN.ice);        // small icicles along the lip
  }
  return v;
}
for (let k = 0; k < 2; k++) def('prop_overhangslab' + k, { N: 48, outline: 'soft' }, () => vOverhangSlab(k * 13 + 3));
// a big icicle, point down. 6 x 6 x 10
for (let k = 0; k < 3; k++) def('prop_icicle' + k, { N: 16, outline: 'soft' }, () => {
  const v = new Vox(6, 6, 10);
  for (let z = 0; z < 10; z++) v.cyl(3, 3, z, z + 1, 0.6 + z * 0.26 + (k === 1 ? 0.2 : 0), (x, y) => z === 9 ? PI_IN.ice3 : (x + y + z + k) % 4 === 0 ? PI_IN.iceD : z < 4 ? PI_IN.ice3 : PI_IN.ice);
  return v;
});
function cicleSpec(o) {
  const hw = inHw(o), sd = bkSide(o), ic = [];
  for (let i = 0; i < 7; i++) ic.push({ ds: 10 + i * 20, dl: sd * (hw - 50 + (i % 3) * 3), P: 3.4 + (i % 3) * 0.7 + (i % 2) * 0.45, ph: i * 1.37 });
  return { kind: 'icicles', hw, sd, ic, anchors: [{ ds: 0, z: 0 }, { ds: 1, z: 0 }], car: 'prop_icicle', nCar: 3, hang: 0,
    span: [-10, 160], clear: [0, 1, 0, 1], carsAt: icicleCars, collide: icicleCollide, botBrake: icicleBrake };
}
const ICE_TOP = 21, ICE_FALL = 0.55, ICE_SHAKE = 0.6;
// one icicle at time t: { z (its tip above the snow), shake (sideways jiggle), falling }
function icicleAt(L, c, t) {
  const f = ((t + c.ph + L.s * 0.01) % c.P + c.P) % c.P, tf = c.P - ICE_FALL;
  if (f < tf - ICE_SHAKE) return { z: ICE_TOP, j: 0, falling: false };
  if (f < tf) return { z: ICE_TOP, j: Math.sin(f * 60) * 0.7, falling: false, shake: true };
  const u = f - tf; return { z: Math.max(0, ICE_TOP - 0.5 * (2 * ICE_TOP / (ICE_FALL * ICE_FALL)) * u * u), j: 0, falling: true, u };
}
function icicleCars(L, t, out) {
  for (let i = 0; i < L.ic.length; i++) { const c = L.ic[i], s = icicleAt(L, c, t); out.push({ ds: c.ds + s.j, dl: c.dl, z: s.z, k: i % 3, rot: 0 }); }
  return out;
}
function icicleCollide(L, W, r, sp, air) {
  if (r.bail > 0 || Math.abs(r.s - L.s - 80) > 90) return;
  for (const c of L.ic) {
    if (Math.abs(r.s - L.s - c.ds) > 6 || Math.abs(r.lat - L.lat - c.dl) > 7) continue;
    const s = icicleAt(L, c, W.t);
    if (!s.falling) continue;
    const zb = terrainAt(W.C, r.x, r.y) + s.z, top = r.z + (air || r.tuck || r.load > 0.15 ? RIDER_LOW : RIDER_TALL);
    if (top > zb && r.z < zb + 10) { bail(r, 'SMACKED', false, 'icicle'); return; }
  }
}
function icicleBrake(L, r, sp) {
  if (!SIM_W) return false;
  for (const c of L.ic) {
    const d = L.s + c.ds - r.s;
    if (d < -4 || d > 30 + sp * 1.2 || Math.abs(L.lat + c.dl - r.lat) > 12) continue;
    const eta = Math.max(0, d) / Math.max(40, sp);
    for (const dt of [-0.2, 0, 0.2]) if (icicleAt(L, c, SIM_W.t + eta + dt).falling) return true;
  }
  return false;
}
PROPS.icicles = {
  name: 'Icicle overhang', what: 'a rock overhang over one side of the run at 30 with an ice ledge to grind in its shade; icicles hang from its lip and drop one by one on a rhythm (they shake and drip first), shattering on the snow',
  role: ['grindable', 'landmark', 'overhead', 'timing'], size: [72, 72, 14], token: 'Picicle[@lat][:side]',
  opts: { side: 1 },
  pieces(o) {
    const S = cicleSpec(o), sd = S.sd, out = [];
    for (let k = 0; k < 2; k++) out.push({ m: prM('prop_overhangslab' + k), ds: 36 + k * 72, dl: sd * (S.hw - 14), rot: sd > 0 ? 0 : Math.PI, col: 26, sort: 'up', hang: 30, fx: k === 0 ? { kind: 'icefall', dx: 0, dz: 0 } : null });
    for (let k = 0; k < 4; k++) out.push({ m: prM(k % 2 ? 'prop_bigboulder' : 'prop_boulder2'), ds: 8 + k * 42, dl: sd * (S.hw + 34 + (k % 2) * 8), rot: k, col: k % 2 ? 22 : 11, sort: 'up' });
    return out;
  },
  rails(o) { const S = cicleSpec(o); return [{ ds: 0, len: 150, lats: [S.sd * (S.hw - 64), S.sd * (S.hw - 65), S.sd * (S.hw - 64)], hs: [6, 6, 6], mat: 'metal' }]; },
  line(o) { return cicleSpec(o); },
};
// drips while an icicle shakes, shards and a puff when it lands (render side, from the line's own clock)
PROP_FX.icefall = (e, dt) => {
  const L = e.L; if (!L || typeof G === 'undefined' || !G.C || !G.run) return;
  const t = G.run.t;
  for (let i = 0; i < L.ic.length; i++) {
    const c = L.ic[i], s = icicleAt(L, c, t);
    if (!s.shake && !(s.falling && s.u > ICE_FALL - 0.06)) continue;
    const P = trackPoint(G.C, L.s + c.ds, L.lat + c.dl), gz = terrainAt(G.C, P.x, P.y);
    if (s.shake && Math.random() < 10 * dt) spawnP(1, P.x, P.y, gz + ICE_TOP, 0, 0, -10, 0.8, 1, 0, '#bfe8ff', gz);
    if (s.falling && !(e.done && e.done[i] === Math.floor(t / c.P))) {
      (e.done || (e.done = []))[i] = Math.floor(t / c.P);
      for (let k = 0; k < 9; k++) { const a = Math.random() * TAU, v = 30 + Math.random() * 50; spawnP(1, P.x, P.y, gz + 2, Math.cos(a) * v, Math.sin(a) * v, 50 + Math.random() * 50, 0.7, 1, 0, k % 3 ? '#bfe8ff' : '#f4fbff', gz); }
      spawnP(0, P.x, P.y, gz + 2, 0, 0, 8, 0.8, 2.4, 3, '#dfeaf6', gz);
    }
  }
};

// =============================================================================================
// 7. Utility wires (the village scenes' poles and wires): crooked wooden poles just off the piste,
// staggered either side, wires criss-crossing the run between them at mixed heights (22 to 34). They are
// a ceiling: any air into a wire clips it, so over a roller or a drop you keep it low (or find the one
// high window). Birds lift off the wires now and then.
// =============================================================================================
function vWirePole(tx) {
  const v = new Vox(8, 16, 48);
  for (let z = 0; z < 46; z++) { const x = 3 + Math.round(Math.sin(z * 0.13) * 0.8); v.box(x, 7, z, x + 2, 9, z + 1, (xx, y, zz) => zz % 9 === 0 ? BK.barkD : hashf(xx, y, zz + 291) < 0.3 ? BK.barkL : BK.bark); }
  v.box(3, 0, 42, 5, 16, 44, BK.barkD);                                                     // the cross-arm
  for (const y of [1, 5, 10, 14]) v.box(3, y, 44, 5, y + 1, 46, (x, yy, z) => z === 45 ? 0xf4f8fc : 0x4fa8c8); // insulators
  v.box(3, 7, 46, 5, 9, 48, SNOWC);
  if (tx) { v.box(5, 5, 30, 8, 11, 37, (x, y, z) => z === 36 ? SNOWC(x, y, z) : z === 31 ? PR_LEMON : 0x8a94a0); }
  return v;
}
def('prop_wirepole', { N: 32, col: 3, outline: 'soft' }, () => vWirePole(false));
def('prop_wirepoletx', { N: 32, col: 3, outline: 'soft' }, () => vWirePole(true));
function wireSpec(o) {
  const hw = inHw(o), sd = bkSide(o), e = hw + 22;
  const P = { L0: { ds: -80, dl: -sd * e }, L1: { ds: 60, dl: -sd * e }, R0: { ds: -40, dl: sd * e }, R1: { ds: 110, dl: sd * e } };
  // [from, to, sag], both ends at 45. Low sags (21) leave the wire at 24 over the middle; the one high
  // wire (L0-R0, sag 5: 40) and the gap past it make the window over the kicker
  const W = [['L0', 'R0', 5], ['L0', 'R1', 19], ['L1', 'R0', 21], ['L1', 'R1', 11], ['L0', 'L1', 3], ['R0', 'R1', 3]];
  return { hw, sd, e, P, W };
}
PROPS.wires = {
  name: 'Utility wires', what: 'crooked wooden village poles just off the piste and wires criss-crossing the run between them at mixed heights: a ceiling that clips airs (hang it over a roller or drop and you have to keep it low), one high window; birds lift off the wires',
  role: ['landmark', 'overhead'], size: [8, 16, 48], token: 'Pwires[@lat][:side]',
  opts: { side: 1 },
  pieces(o) {
    const S = wireSpec(o), out = [];
    for (const k in S.P) out.push({ m: prM(k === 'L1' ? 'prop_wirepoletx' : 'prop_wirepole'), ds: S.P[k].ds, dl: S.P[k].dl, rot: Math.atan2(S.sd, 0.4), col: 3, sort: 'up' });
    let first = true;
    for (const [a, b, sag] of S.W) {
      const A = Object.assign({ z: 45 }, S.P[a]), B = Object.assign({ z: 45 }, S.P[b]);
      spanPieces(out, A, B, sag, 12, a[0] === b[0] ? 0 : 5, wireSeg);
      if (first && a[0] !== b[0]) { out.push({ m: prM('prop_hoopclamp'), ds: lerp(A.ds, B.ds, 0.4), dl: lerp(A.dl, B.dl, 0.4), rot: 0, col: 0, sort: 'up', hang: 40, fx: { kind: 'birds', dx: 0, dz: 0 } }); first = false; }
    }
    return out;
  },
  clear(o) { const S = wireSpec(o); return [-100, 130, -S.e - 20, S.e + 20]; },
};
// a flock lifting off the wire, every few seconds: dark specks flapping up and away
PROP_FX.birds = (e, dt) => {
  e.tb = (e.tb || 2 + Math.random() * 3) - dt;
  if (e.tb > 0) return;
  e.tb = 5 + Math.random() * 6;
  const a = e.a + (Math.random() < 0.5 ? 1.6 : -1.6);
  for (let i = 0; i < 7; i++) { const b = a + (Math.random() - 0.5) * 0.8, v = 40 + Math.random() * 30; spawnP(0, e.x + (Math.random() - 0.5) * 20, e.y + (Math.random() - 0.5) * 20, e.z, Math.cos(b) * v, Math.sin(b) * v, 20 + Math.random() * 20, 2.2 + Math.random(), 1.1, 0, i % 3 ? '#2a2a34' : '#4a4a58', e.z - 40); }
};

// =============================================================================================
// 8. Roof-buried houses: a hamlet snowed in to the eaves. Each roof is a kicker (the snow over it is the
// ramp, its ridge the lip) with the gable's barge boards showing along its sides and the house's
// downhill wall and lit window below the lip. A chimney stands on one edge of each roof: solid, smoking.
// Snowed-in fence posts poke out between them.
// =============================================================================================
function vGable(size) {
  const k = KICK[size], v = new Vox(k.L, 3, k.H + 2);
  for (let x = 0; x < k.L; x++) {
    const h = Math.round(kickProfile(x + 0.5, k));
    v.box(x, 0, Math.max(0, h - 1), x + 1, 3, h + 2, (xx, y, z) => z === h + 1 ? SNOWC(xx, y, z) : y === 1 ? BK.redD : BK.barkD);
  }
  return v;
}
function vBuriedFront(size) {
  const k = KICK[size], v = new Vox(3, k.W, k.H + 2), c = k.W / 2;
  v.box(0, 0, 0, 3, k.W, k.H, (x, y, z) => (z % 3 === 0 ? BK.barkD : (y % 7 === 0 ? BK.bark : BK.wood)));
  v.box(0, Math.round(c - 5), 2, 1, Math.round(c + 5), Math.min(k.H - 1, 9), (x, y, z) => (y === Math.round(c) || z === 5) ? PR_INK : BK.warm); // the lit window
  v.box(0, 0, k.H, 3, k.W, k.H + 2, (x, y, z) => z === k.H + 1 ? SNOWC(x, y, z) : BK.redD);   // the eave
  for (let y = 1; y < k.W; y += 3) v.box(0, y, Math.max(0, k.H - 3 - (y * 7) % 3), 1, y + 1, k.H, PI_IN.ice);   // icicles on the eave
  v.box(0, 0, 0, 3, k.W, 2, SNOWC);                                                             // drift at its foot
  return v;
}
// the roof showing through the snow on the kicker: shingle bands along both eaves and the ridge across the
// lip, the middle left as snow (the kicker's own air chevrons show there). L x W x H+1, laid on the kicker
function vBuriedRoof(size) {
  const k = KICK[size], v = new Vox(k.L, k.W, k.H + 1);
  for (let x = 0; x < k.L; x++) {
    const h = Math.round(kickProfile(x + 0.5, k));
    for (let y = 0; y < k.W; y++) {
      const eave = y < 7 || y >= k.W - 7, ridge = x >= k.L - 3;
      if (!eave && !ridge) continue;
      if (!ridge && hashf(x >> 1, y >> 1, 301) < 0.3) continue;                                  // snow over the shingles in patches
      v.set(x, y, h, ridge ? (x === k.L - 1 ? PR_INK : BK.redD) : ((x >> 1) + (y & 1)) % 3 === 0 ? BK.redD : hashf(x, y, 303) < 0.25 ? 0xf6faff : BK.red);
    }
  }
  return v;
}
for (const s of [2, 3]) {
  def('prop_buriedroof' + s, { N: 48, outline: false }, () => vBuriedRoof(s));
  def('prop_buriedgable' + s, { N: 32, outline: 'soft' }, () => vGable(s));
  def('prop_buriedfront' + s, { N: 48, outline: 'soft' }, () => vBuriedFront(s));
  LIGHT_SRC['prop_buriedfront' + s] = { c: '#ffc070', dz: 6, sz: 0.8, a: 0.7, night: 1 };
}
def('prop_buriedchim', { N: 16, col: 3, outline: 'soft' }, () => { const v = new Vox(7, 7, 14); v.box(0, 0, 0, 7, 7, 12, (x, y, z) => (x + z * 2 + (z & 1) * 3) % 5 === 0 ? BK.stoneD : BK.stone); v.box(0, 0, 12, 7, 7, 13, PR_INK); v.box(0, 0, 13, 7, 7, 14, (x, y) => x > 1 && x < 5 && y > 1 && y < 5 ? 0x2a2a30 : SNOWC(x, y, 13)); return v; });
def('prop_buriedpost', { N: 16, outline: 'soft' }, () => { const v = new Vox(3, 3, 6); v.box(1, 1, 0, 2, 2, 5, BK.bark); v.box(0, 0, 5, 3, 3, 6, SNOWC); v.set(0, 1, 2, BK.barkD); return v; });
function buriedSpec(o) {
  const sd = bkSide(o);
  return { sd, H: [{ ds: 0, dl: -sd * 52, size: 2, ch: 1 }, { ds: 170, dl: sd * 40, size: 3, ch: -1 }, { ds: 340, dl: -sd * 8, size: 2, ch: 1 }] };
}
PROPS.buriedhouses = {
  name: 'Roof-buried houses', what: 'a hamlet snowed in to the eaves: every roof is a kicker (barge boards along its sides, the downhill wall and its lit window under the lip) with a smoking chimney standing on one edge (solid); fence posts poke out between them',
  role: ['air', 'obstacle', 'landmark'], size: [42, 52, 13], token: 'Pburied[@lat][:side]',
  opts: { side: 1 },
  pieces(o) {
    const S = buriedSpec(o), out = [];
    for (const h of S.H) {
      const k = KICK[h.size];
      out.push({ m: prM('prop_buriedroof' + h.size), ds: h.ds + k.L / 2 + 1, dl: h.dl, rot: 0, col: 0, sort: 'low' });
      for (const e of [-1, 1]) out.push({ m: prM('prop_buriedgable' + h.size), ds: h.ds + k.L / 2 + 1, dl: h.dl + e * (k.W / 2 + 1), rot: 0, col: 0, sort: 'low' });
      out.push({ m: prM('prop_buriedfront' + h.size), ds: h.ds + k.L + 2, dl: h.dl, rot: 0, col: 0, sort: 'up' });
      const cu = 0.55, z = Math.round(kickProfile(cu * k.L, k));
      out.push({ m: prM('prop_buriedchim'), ds: h.ds + cu * k.L, dl: h.dl + h.ch * (k.W / 2 - 6), rot: 0, col: 3, sort: 'up', hang: z, fx: { kind: 'smoke', dx: 0, dz: 14 } });
    }
    for (let i = 0; i < 7; i++) out.push({ m: prM('prop_buriedpost'), ds: 90 + i * 9, dl: -S.sd * (110 - i * 4), rot: 0, col: 0, sort: 'up' });
    for (let i = 0; i < 6; i++) out.push({ m: prM('prop_buriedpost'), ds: 260 + i * 9, dl: S.sd * (100 - i * 3), rot: 0, col: 0, sort: 'up' });
    return out;
  },
  kicks(o) { return buriedSpec(o).H.map(h => ({ ds: h.ds, dl: h.dl, size: h.size })); },
};

Object.assign(PROP_TOK, {
  tram: ['tram', 'half'], yuki: ['yukitsuri', null], hoops: ['hooptunnel', 'n'], foot: ['footbridge', 'dir'],
  lean: ['leandeadfall', 'side'], icicle: ['icicles', 'side'], wires: ['wires', 'side'], buried: ['buriedhouses', 'side'],
});
