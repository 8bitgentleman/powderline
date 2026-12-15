// ==== 48_lantern_6_fair.js ====
// Lantern Fair (Lantern Rampart room 6, the finish; rule: levels + flow). Board tile 6: a frozen lake with stalls,
// lanterns and berms, a finish arena. Ours: the festival itself, out on the lake ice under strings of lanterns.
//   * the stall rows are ramparts too (W token, 48_lantern_0_wall.js): back-to-back market stalls in long curving rows,
//     their roofs a flat second level 12 up. Ride a row's ramp up at its uphill end (the stair of crates) and run the
//     roofs, or weave the streets between the rows (ice: fast, slippery). Stall fronts are solid from below.
//   * the plaza: two giant lanterns stand in the ice, the line carves a banked S round them through the skaters.
//   * the second market is tighter: three rows, two streets, lantern strings low over them.
//   * the last stretch runs out across open ice over pressure ridges (rollers), a curved rail, a kicker, and the big
//     finale air to the finish under the festival canopy, crowds on both banks.
// Models: lr_stallf (a stall's front: counter, goods, striped awning, its lantern; the rows' faces), lr_crates (the
// crate stair at a row's end), lr_biglant (a giant paper lantern on its frame, the plaza's two obstacles; their
// T tokens are hidden, the model is what you see), lr_pagoda (the shore pagodas, solid the same way), lr_canopy (the finish canopy, hung over the line).

const LRF = { len: 10700, hw: 220, h: 12,
  rows: [
    { ds: 500, len: 2400, lats: [-150, -130, -80, -60, -90, -140], hw: 22 },
    { ds: 650, len: 2250, lats: [40, 70, 120, 130, 100, 60], hw: 22 },
    { ds: 5000, len: 1500, lats: [-120, -110, -70, -40, -60], hw: 22 },
    { ds: 5150, len: 1350, lats: [10, 30, 60, 80, 70], hw: 20 },
    { ds: 5300, len: 1200, lats: [150, 160, 170, 175, 165], hw: 20 },
    // the third market, past a gap you hop roof to roof: two rows bending the other way
    { ds: 6640, len: 1700, lats: [-60, -90, -120, -110, -70], hw: 22 },
    { ds: 6600, len: 1800, lats: [60, 70, 40, 0, -10, 20], hw: 20 },
  ],
  lants: [[3500, -70], [4000, 70]], pagodas: [[3250, 160], [4560, -160]], plaza: [3200, 4700],
  // the ice-lantern garden grown round the pagodas and the giant lanterns, carts spilled from the second market's end
  ice: [[3330, 105], [3420, 140], [3560, 115], [3400, -135], [3600, -150], [3740, -115], [3860, -20], [4130, 135], [4290, 95], [4440, -45], [4520, -110], [3250, 30]],
  carts: [[4340, 175], [4420, 150], [4620, 40], [4660, -60], [3720, 170]],
  dragon: { ds: 7950, len: 950, lats: [-10, -60, -100, -110, -80, -40, -10, 0] },
  shore: [['lr_temple', 8250, 182], ['lr_bell', 8950, -196], ['lr_temple', 9450, 182], ['lr_pavilion1', 9950, -190], ['lr_pavilion0', 2600, 190], ['lr_bell', 5000, 196]] };
const LRF_AWN = [[0xd8443a, 0xf4ece0], [0xe8a030, 0xf4ece0], [0x3a8ac8, 0xf4ece0], [0x5aa84a, 0xf0e8d8]];
function vLrStallF(k) {
  const v = new Vox(12, 9, 16), aw = LRF_AWN[k % 4], rnd = mulberry32(k * 13 + 1);
  // the back: timber boards up to the roof line (12)
  for (let x = 0; x < 12; x++) for (let z = 0; z < 12; z++) for (let y = 0; y < 2; y++) v.set(x, y, z, z < 2 ? ((((x + z) >> 1) & 1) ? LRP.tang : LRP.ink) : LRP.wood[(x >> 2) & 1]);
  // the counter, goods on it (jars, buns, little lanterns, toys: a few coloured voxels each)
  v.box(0, 2, 0, 12, 5, 5, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z === 4 ? LRP.wood[2] : LRP.woodD);
  for (let x = 1; x < 11; x += 2) { const c = [0xffd060, 0xff7050, 0xf0f0f0, 0x60c0ff, 0xff9ad0][(rnd() * 5) | 0]; v.box(x, 3, 5, x + 1, 4, 6 + ((rnd() * 2) | 0), c, 2); }
  // the awning: stripes, sloping out over the counter, a scalloped edge
  for (let y = 1; y < 9; y++) { const z = 12 - Math.floor((y - 1) * 0.45); for (let x = 0; x < 12; x++) v.set(x, y, z, ((x >> 1) & 1) ? aw[0] : aw[1]); }
  for (let x = 0; x < 12; x += 2) v.set(x, 8, 8, aw[0]);
  for (let x = 0; x < 12; x++) v.set(x, 1, 13, LRP.snowB, 3);
  // its lantern, hung at the awning's edge
  v.set(10, 8, 7, 0x3a3040); v.box(9, 7, 4, 12, 9, 7, (x, y, z) => z === 4 || z === 6 ? LRP.redD : LRP.lamp, 2);
  return v;
}
for (let k = 0; k < 4; k++) def('lr_stallf' + k, { N: 48, outline: 'soft' }, () => vLrStallF(k));
def('lr_crates', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(30, 20, 13);
  for (let x = 0; x < 30; x++) { const h = Math.min(12, Math.floor(x / 2.5) + 1); v.box(x, 0, 0, x + 1, 20, h, (xx, y, z) => (y % 10 === 0 || z % 4 === 3) ? LRP.woodD : LRP.wood[((y / 10) | 0) & 1]); v.box(x, 0, h, x + 1, 20, h + 1, LRP.snow, 3); }
  return v;
});
// a five-storey pagoda on the lake shore, the fair's landmark: a stone plinth, each storey a red-pillared body with lit
// lattice windows under its own jade roof with swept eaves, smaller as it climbs, a gold spire on top. Solid (a hidden
// tor under it)
def('lr_pagoda', { N: 64, outline: 'soft', night: true }, () => {
  const S = 50, c = S / 2, v = new Vox(S, S, 116);
  v.box(3, 3, 0, S - 3, S - 3, 5, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z === 4 ? 0xe2deec : 0xb8b4c6);
  let z = 5;
  for (let i = 0; i < 5; i++) {
    const b = 30 - i * 4, h = i ? 11 : 16, x0 = Math.round(c - b / 2), x1 = x0 + b;
    v.box(x0, x0, z, x1, x1, z + h, (x, y, zz) => {
      const edge = x === x0 || x === x1 - 1 || y === x0 || y === x1 - 1;
      if (!edge) return LRP.woodD;
      const corner = (x === x0 || x === x1 - 1) && (y === x0 || y === x1 - 1), k = (x === x0 || x === x1 - 1) ? y : x;
      if (corner || (k - x0) % 6 === 0) return lrPick(LRP.red, zz);
      return zz > z + 2 && zz < z + h - 2 ? ((k + zz) % 3 === 0 ? LRP.woodD : LRP.lampL) : LRP.red[2];
    }, 0);
    for (let x = x0; x < x1; x++) for (let y = x0; y < x1; y++) if (x === x0 || x === x1 - 1 || y === x0 || y === x1 - 1) {
      const zz = z + 3 + ((x + y) % 3 === 0 ? 0 : 1); const k = (x === x0 || x === x1 - 1) ? y : x;
      if ((k - x0) % 6 && v.get(x, y, zz) === 0) v.set(x, y, zz, LRP.lampL, 2);
    }
    v.box(x0 - 1, x0 - 1, z + h, x1 + 1, x1 + 1, z + h + 1, (x, y) => lrBeamCol(x + y));
    const r0 = x0 - 6, r1 = x1 + 6;
    lrRoof(v, r0, r0, r1, r1, z + h + 1, { tile: LRP.jade, ridge: LRP.ridgeJ, rise: 6, snow: 0.45, orn: false });
    z += h + 6;
  }
  for (let k = 0; k < 12; k++) v.set(c, c, z + k, k % 3 === 2 ? LRP.gilt[1] : LRP.gold);
  v.ell(c + 0.5, c + 0.5, z + 2, 2.2, 2.2, 1.6, LRP.gold);
  return v;
});
// the plaza's ice-lantern garden (as on a real lantern-festival lake): ice-block sculptures lit from inside, solid on
// hidden tors (T10:ice), and food carts spilled out of the markets (T9)
def('lr_icelant', { N: 32, outline: 'soft', night: true }, (n) => {
  const v = new Vox(22, 22, 30), rnd = mulberry32(17);
  const ice = (x, y, z) => { const h = hashf(x, y, z); return h < 0.15 ? 0xe8f6ff : h < 0.6 ? 0xa8daf2 : 0x8ccaea; };
  v.box(2, 2, 0, 20, 20, 8, ice); v.box(4, 4, 8, 18, 18, 16, ice); v.box(6, 6, 16, 16, 16, 23, ice); v.box(8, 8, 23, 14, 14, 28, ice);
  for (let k = 0; k < 18; k++) { const x = 3 + (rnd() * 16) | 0, y = 3 + (rnd() * 16) | 0, z = (rnd() * 26) | 0; if (v.get(x, y, z)) v.set(x, y, z, n ? (k & 1 ? 0xff9a50 : 0xffd070) : 0xd8f0ff, n ? 2 : 1); }
  v.box(10, 10, 28, 12, 12, 30, n ? 0xffc060 : 0xe8f6ff, n ? 2 : 1);
  for (let x = 2; x < 20; x++) for (const y of [2, 19]) v.set(x, y, 0, ((x >> 1) & 1) ? LRP.tang : LRP.ink);
  return v;
});
def('lr_cart', { N: 32, outline: 'soft', night: true }, () => {
  const v = new Vox(20, 14, 24);
  v.box(2, 2, 3, 18, 12, 11, (x, y, z) => z === 10 ? LRP.wood[2] : LRP.wood[(x >> 2) & 1]);
  for (const x of [4, 15]) v.cyl(x, 1.5, 0, 6, 3, LRP.woodD); for (const x of [4, 15]) v.cyl(x, 12.5, 0, 6, 3, LRP.woodD);
  for (const [x, y] of [[2, 2], [17, 2], [2, 11], [17, 11]]) v.box(x, y, 11, x + 1, y + 1, 19, LRP.woodD);
  v.box(1, 1, 19, 19, 13, 21, (x, y) => ((x >> 1) & 1) ? LRP.red[0] : 0xf4ece0); v.box(3, 3, 21, 17, 11, 22, LRP.red[1]);
  for (const [x, y] of [[6, 6], [10, 7], [14, 5]]) v.box(x, y, 11, x + 3, y + 3, 13, [0xffd060, 0xf0f0f0, 0xff7050][(x >> 2) % 3]);
  v.box(17, 6, 14, 19, 8, 18, LRP.lamp, 2);
  for (let x = 2; x < 18; x++) for (const y of [2, 11]) v.set(x, y, 3, ((x >> 1) & 1) ? LRP.tang : LRP.ink);
  return v;
});
// the lantern dragon of the run-out: its back is a long curved grind (a gold rail), its body lantern hoops of red and
// gold scales on dancers' poles under the bar (lr_dseg, laid along the rail), its head at the far end where you leave it
def('lr_dseg', { N: 32, shadow: false }, () => {
  const v = new Vox(12, 18, 10);
  for (let x = 0; x < 12; x++) for (let y = 3; y < 15; y++) for (let z = 3; z < 9; z++) {
    const dy = (y - 8.5) / 6, dz = (z - 5.5) / 3; if (dy * dy + dz * dz > 1) continue;
    v.set(x, y, z, z === 8 ? LRP.gold : ((x + (y >> 1)) % 4 === 0 ? 0xffd060 : (z > 5 ? 0xff5a3a : 0xd83a2a)), 2);
  }
  v.box(5, 8, 0, 7, 10, 3, LRP.woodD);
  return v;
});
def('lr_dhead', { N: 32, outline: 'soft', night: true }, () => {
  const v = new Vox(26, 22, 18);
  v.ell(12, 11, 7, 11, 8, 6, (x, y, z) => z > 9 ? LRP.gold : (x + y) % 5 === 0 ? 0xffd060 : 0xe0402e, 2);
  v.box(20, 6, 4, 26, 16, 8, (x, y, z) => z === 7 ? 0xf4ece0 : 0xe0402e, 2); // the snout
  for (const y of [6, 15]) { v.box(17, y, 10, 19, y + 1, 12, 0xffffff, 2); v.set(18, y, 12, 0x111111); }
  for (const y of [4, 17]) v.line(6, y, 12, 0, y + (y < 10 ? -3 : 3), 17, LRP.gold, 2); // horns
  for (let x = 0; x < 10; x++) v.set(x, 11, 13 + (x & 1), 0x3aa060, 2); // a green mane
  return v;
});
def('lr_biglant', { N: 48, outline: 'soft', shadow: false }, () => {
  const v = new Vox(44, 44, 64);
  for (const [x, y] of [[4, 4], [39, 4], [4, 39], [39, 39]]) v.box(x, y, 0, x + 2, y + 2, 60, (xx, yy, z) => z < 2 ? LRP.tang : LRP.woodD);
  v.box(4, 4, 58, 41, 41, 60, LRP.woodD);
  // the lantern: a fat round body of red paper on gold ribs, lit through, a gold cap and a tassel
  v.ell(22, 22, 32, 17, 17, 20, (x, y, z) => { const a = Math.atan2(y - 22, x - 22); return Math.abs(((a / TAU * 12) % 1 + 1) % 1 - 0.5) > 0.44 || z % 10 === 2 ? LRP.gold : (z > 40 ? 0xff6a40 : z > 22 ? 0xff8a4a : 0xe85a3a); }, 2);
  v.cyl(22, 22, 50, 54, 8, LRP.gold); v.cyl(22, 22, 10, 13, 7, LRP.gold);
  for (let z = 2; z < 10; z++) v.set(22, 22, z, z % 3 ? LRP.red[0] : LRP.gold);
  v.cyl(22, 22, 54, 56, 6, LRP.snow, 3);
  return v;
});
function vLrCanopy(w) {
  const v = new Vox(30, w, 64);
  for (const y0 of [0, w - 6]) for (const x0 of [2, 24]) v.box(x0, y0, 0, x0 + 4, y0 + 6, 44, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z % 8 === 0 ? LRP.gold : lrPick(LRP.red, z >> 2));
  v.box(0, 0, 42, 30, w, 46, (x, y, z) => z === 42 ? LRP.woodD : lrBeamCol(y + z));
  lrRoof(v, 0, 4, 30, w - 4, 46, { tile: LRP.gilt, ridge: LRP.ridgeG, rise: 10, snow: 0.3 });
  for (const y0 of [-2, w - 26]) lrRoof(v, 2, Math.max(0, y0), 28, Math.min(w, y0 + 28), 40, { tile: LRP.jade, ridge: LRP.ridgeJ, rise: 5, snow: 0.35, orn: false });
  // the board over the line: chequered finish strip on the beam's face
  for (let y = 8; y < w - 8; y++) for (let z = 36; z < 42; z++) v.set(0, y, z, ((y >> 1) + (z >> 1)) & 1 ? 0xf8f8f8 : 0x1a1a22);
  for (let y = 12; y < w - 12; y += 20) { v.set(1, y, 35, 0x3a3040); v.box(0, y - 2, 28, 4, y + 2, 35, (x, yy, z) => z === 28 || z === 34 ? LRP.redD : LRP.lamp, 2); }
  return v;
}
def('lr_canopy', { N: 64, outline: 'soft', shadow: false }, () => vLrCanopy(LRF.hw * 2 + 40));
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  lr_biglant: { c: '#ff7a40', dz: 34, sz: 2.4, a: 0.85 }, lr_dseg: { c: '#ff6a40', dz: 6, sz: 0.5, a: 0.5 }, lr_dhead: { c: '#ff7040', dz: 8, sz: 1.0, a: 0.7 }, lr_icelant: { c: '#ffc070', dz: 14, sz: 0.9, a: 0.7, night: 1 }, lr_cart: { c: '#ffa040', dz: 16, sz: 0.6, a: 0.6, night: 1 }, lr_pagoda: { c: '#ffb060', dz: 40, sz: 2.2, a: 0.6, night: 1 }, lr_canopy: { c: '#ffc070', dz: 34, sz: 2.4, a: 0.7 },
});
// the stall rows' roofs: glazed tiles in rows running down from the ridge (barrels and troughs), each stall its own
// glaze (slate, jade or now and then gold), a gold ridge down the middle, snow in the troughs; as a rideable top it
// has a cyan edge and lemon arrows (a run of them up the plank ramp)
WALL_LOOKS.stall = (q, s, lat, u, out) => {
  const dl = lat - wallMid(q, s), ds = s - q.s, stall = Math.floor(ds / 48);
  if (u > 0) { out[0] = 60; out[1] = 50; out[2] = 70; return; }
  // rideable roof, in the course's language: a cyan edge, lemon arrows down the middle (the ramp up gets a run of them)
  const e = q.hw - Math.abs(dl), ramp = ds < q.rin;
  if (e < 2.2) { out[0] = 90; out[1] = 220; out[2] = 240; return; }
  const ap = ramp ? 30 : 160, a = ((ds % ap) + ap) % ap, chev = a < 12 && Math.abs(Math.abs(dl) - (12 - a) * 0.9) < 1.6 && Math.abs(dl) < 11;
  if (chev) { out[0] = 255; out[1] = 226; out[2] = 70; return; }
  if (ramp) { const k = (Math.floor(ds / 6) & 1) ? 0.86 : 1; out[0] = 170 * k; out[1] = 150 * k; out[2] = 110 * k; return; } // plank ramp
  const g = hashf(stall, q.s, 5), glaze = g < 0.5 ? [[74, 80, 104], [60, 66, 88]] : g < 0.85 ? [[46, 122, 94], [36, 104, 80]] : [[200, 158, 60], [176, 132, 44]];
  const ridge = Math.abs(dl) < 1.6, gap = ((ds % 48) + 48) % 48 < 1.2, trough = ((Math.floor(ds / 2.4) % 2) + 2) % 2 === 1;
  const c = ridge ? [210, 160, 60] : gap ? [40, 40, 56] : trough ? glaze[1] : glaze[0];
  const snow = ridge ? 0 : trough ? clamp(vnoise(s * 0.06, dl * 0.2, 7) * 1.6 - 0.3, 0, 1) : 0;
  const sw = [236, 240, 250];
  for (let k = 0; k < 3; k++) out[k] = c[k] + (sw[k] - c[k]) * snow * 0.85;
};

function lrfBuild() {
  const L = LRF, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, ev = [[0, `w${L.hw * 2} g0.22 t:pack`], [300, 't:ice']];
  // the stall rows: ramparts whose faces are stalls, a long ramp up at the uphill end (painted with lemon arrows)
  L.rows.forEach((R, k) => {
    const W = Object.assign({ h: L.h, rin: 150, rout: 0, look: 'stall', face: 'lr_stallf' + (k % 4), noMerlon: [[0, 1e9]] }, R);
    ev.push(...lrWallEv(W));
    lrWallDress(W, (m, ds, lat, rot, o) => put(m.startsWith('lr_stallf') ? 'lr_stallf' + ((Math.floor(ds / 11) + k) % 4) : m, ds, lat, rot, o));
  });
  // strings of lanterns over the streets
  for (let d = 420; d < L.len - 300; d += 260) {
    if (d > L.plaza[0] && d < L.plaza[1]) continue;
    for (const l of [-110, 110]) put('lr_string220', d, l, 0, { fl: NC | OB_OVER });
  }
  // the plaza: the giant lanterns (hidden tors make them solid and the bots go round), skaters, the banked S
  // (a tor written during a banked turn lands where the turn ends, so the models are put on their tors in objsFn)
  for (const [d, l] of L.lants) ev.push([d, `T22@${l}^56`]);
  for (const [d, l] of L.pagodas) ev.push([d, `T24@${l}^100`]);
  for (const [d, l] of L.ice) ev.push([d, `T10@${l}^28:ice`]);
  for (const [d, l] of L.carts) ev.push([d, `T9@${l}^22`]);
  const rs = mulberry32(77);
  for (let k = 0; k < 18; k++) { const d = L.plaza[0] + rs() * 1400, l = (rs() * 2 - 1) * 200; if (L.lants.concat(L.pagodas).some(([a, b]) => Math.hypot(a - d, b - l) < 90) || Math.abs(l) < 120) continue; put('fan' + (k % 6), d, l, rs() * TAU, { fl: NC }); }
  ev.push([3300, 'b22l22:900'], [3800, 'b22r26:900'], [4300, 'b18l8:900']);
  // furniture in the streets: benches to grind, a kicker in each market
  ev.push([1200, 'R180@10,0,-10^b:wood'], [1900, 'R160@0,10,20^b:wood'], [2200, 'K1@-10'], [5600, 'R200@-80,-70^b:wood'], [6100, 'K1@110'], [6500, 'R160@120,110^b:wood']);
  // the run out: open ice, crowds on the banks, the finish canopy (the finish line sits 520 before the script's end,
  // and the course adds 700 after this room: so ds len + 180)
  for (let d = 8900; d < L.len + 600; d += 70) for (const sd of [-1, 1]) if (rs() < 0.7) put('fan' + ((rs() * 6) | 0), d, sd * (L.hw + 10 + rs() * 30), sd < 0 ? Math.PI / 2 : -Math.PI / 2, { fl: NC });
  for (let d = 8800; d < L.len + 500; d += 200) for (const sd of [-1, 1]) put('lr_flag', d, sd * (L.hw - 6), sd < 0 ? 0 : Math.PI);
  put('lr_canopy', L.len + 180, 0, 0, { fl: NC | OB_OVER });
  // the lantern dragon: a long S of gold rail on its back, the body laid along it, the head where it ends
  const D = L.dragon, n = 6, lats = D.lats;
  ev.push([D.ds, `R${D.len}@${lats.join(',')}^3,8,9,9,9,9,8,5:gold~tok${Math.round(D.len * 0.2)},tok${Math.round(D.len * 0.2) + 36},bar${Math.round(D.len * 0.55)},tok${Math.round(D.len * 0.85)}`]);
  for (let u = 6; u < D.len - 4; u += 12) {
    const l = splineAt(lats, u / D.len), l2 = splineAt(lats, (u + 4) / D.len), rot = Math.atan2(l2 - l, 4);
    put('lr_dseg', D.ds + u, l, rot, { fl: NC, low: true });
  }
  put('lr_dhead', D.ds + D.len + 14, lats[lats.length - 1], 0, { fl: NC, low: true });
  // temples and a bell tower on the shore (solid: on their own tors, put on them in objsFn)
  for (const [m, d, l] of L.shore) ev.push([d, lrBuildingTok(m, l)]);
  // the run out: pressure ridges in the ice (rollers), a curved timber rail, a kicker, the big finale air over the crowd
  ev.push([3000, 'K1w@-60 K1w@60'], [8650, 'K2@70'], [9100, 'o8'], [9300, 'o10'], [9500, 'o8'],
    [9800, 'K3@0'], [9100, 'x'], [10100, 'x'], [10400, 'w360'], [7100, 'R200@-20,-30^b:wood'], [7700, 'K1@-30']);
  // hide the plaza tors: the giant lanterns are what you see (61_depth.js skips a tor with hide)
  const objsFn = (C, room) => {
    const out = objs.concat(lrBuildingObjs(C, room, L.shore.map(([m, d, l]) => [m, d, l, l > 0 ? Math.PI : 0])));
    for (const t of C.F.tor) if (t.s > room.s0 + L.plaza[0] && t.s < room.s0 + L.plaza[1] + 400 && !t.hide) {
      t.hide = true;
      out.push({ m: t.r === 24 ? 'lr_pagoda' : t.r === 22 ? 'lr_biglant' : t.r === 10 ? 'lr_icelant' : 'lr_cart', ds: t.s - room.s0, lat: t.lat, rot: t.r === 24 ? 0.3 : t.r === 9 ? (t.s % 3) : 0, span: true });
    }
    return out;
  };
  // the lake: dark clear ice with white cracks and blown snow, the shore snow at the room's top
  const paint = (ds, lat, cs) => {
    if (ds < 280) return;
    const blown = clamp(vnoise(ds * 0.012, lat * 0.03, 51) * 1.5 - 0.45, 0, 1);
    const ice = [86, 128, 178];
    for (let k = 0; k < 3; k++) cs[k] = ice[k] + (cs[k] - ice[k]) * (0.35 + 0.6 * blown);
    const cr = Math.abs(vnoise(ds * 0.02, lat * 0.02, 53) - 0.5);
    if (cr < 0.006 && blown < 0.3) for (let k = 0; k < 3; k++) cs[k] = Math.min(255, cs[k] + 40);
  };
  return { ev, room: { col: '#cfe0f0', tint: 0.2, amb: '#3a3a8c', light: ['#ffa040', '#ff6050', '#ffc070'], lightLats: [-0.75, -0.25, 0.25, 0.75], lightStep: 200, lightA: 0.35, clear: true,
    edge: [{ m: ['lr_lant', 'lr_flag', 'lr_pine'], d0: 20, rows: 1, gap: 40, skip: 0.3 }], objs: objsFn, paint } };
}
lrRoom({ id: 'fair', name: 'Lantern Fair', rule: 'levels', len: LRF.len, w: LRF.hw * 2,
  what: 'The festival on the frozen lake: run the stall roofs or weave the icy streets under lantern strings, carve the banked S round the giant lanterns, and race across the open ice to the finish canopy.',
  build: lrfBuild });
