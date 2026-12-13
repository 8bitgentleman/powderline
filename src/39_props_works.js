// ==== 39_props_works.js ====
// Working props for Neon Couloir's Ore Line and Mill Row (docs/courses/couloir.md). They stand IN the run or
// span over it, so the room reads at phone zoom, where the piste fills the frame and the edges are out of view.
//   Phead       the shaft headgear straddling the run: four legs in the snow, the crown and sheave wheels
//               overhead, the shaft collar a low solid in the middle (ride either side, or ollie it), back-stays
//               and hoist ropes out to a winding house at the side
//   Pcarts      an ore-cart bridge over the run: a timber trestle on a pier in the middle of the run and bents
//               at the edges, carts shuttling across from a portal to the ore bin overhead
//   Pshed       a red mill shed standing in the run, its long side across the line by default (:deg turns it);
//               barrels at its ends carry its collision out
//   Pgantry     a log gantry over a line: two A-frame legs (one in the run), a striped girder overhead and a
//               trolley swinging a log bundle back and forth along it
// The conveyor belt of Mill Row's roof line is a rail material (`R...:belt`, vRailSeg in 45_world.js).
const PW_RED = 0x8a2a2a, PW_RED2 = 0xa63a30, PW_REDD = 0x5a1c22, PW_TIN = 0x6a2430, PW_WIN = 0xffc860;

// ===== Shaft headgear over the run =====
// leg: a braced steel post on a concrete pad, hazard band. 8 x 8 x 42
def('prop_hgleg', { N: 16, col: 5, outline: 'soft' }, () => {
  const v = new Vox(8, 8, 42);
  v.box(0, 0, 0, 8, 8, 3, PR_CONC2);
  v.box(2, 2, 3, 6, 6, 42, (x, y, z) => z % 7 === 0 ? PR_STEEL2 : PR_STEEL);
  v.box(1, 3, 3, 7, 5, 42, (x, y, z) => z % 7 === 0 ? PR_STEEL2 : 0xc0402e);
  return prHazard(v, 7);
});
// a 20-long piece of the crown, x across the run (turned a quarter): two red girders, cross beams, a grating deck.
// 20 x 34 x 8, hung at HG_Z
const HG_Z = 40;
def('prop_hgbeam', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(20, 34, 8);
  for (const y of [0, 31]) v.box(0, y, 0, 20, y + 3, 8, (x, y2, z) => z === 7 ? PR_LEMON : (x + z) % 5 === 0 ? PR_INK : 0xd0402c);
  for (let x = 1; x < 20; x += 6) v.box(x, 3, 2, x + 2, 31, 4, PR_STEEL2);
  v.box(0, 3, 4, 20, 31, 5, (x, y) => (x + y) % 3 === 0 ? PR_TIMBD : PR_TIMB);
  return v.snow(0.3, 93);
});
// the head on the crown: an A-frame holding two big sheave wheels (in the plane of the hoist ropes, x across the
// run) and a blinking lamp on top. 30 x 26 x 22, hung on the crown
def('prop_hgsheave', { N: 32, outline: 'soft', night: true }, (n) => {
  const v = new Vox(30, 26, 22);
  for (const y of [2, 22]) { v.line(2, y, 0, 14, y, 17, PR_STEEL); v.line(28, y, 0, 16, y, 17, PR_STEEL); v.line(3, y, 0, 15, y, 17, PR_STEEL2); }
  for (const y of [8, 17]) {
    for (let a = 0; a < 64; a++) { const t = a / 64 * TAU; v.box(15 + Math.round(Math.cos(t) * 9), y, 11 + Math.round(Math.sin(t) * 9), 16 + Math.round(Math.cos(t) * 9), y + 2, 12 + Math.round(Math.sin(t) * 9), a % 8 < 4 ? 0xe04030 : PR_LEMON); }
    for (let k = 0; k < 6; k++) { const t = k / 6 * TAU; v.line(15, y, 11, 15 + Math.round(Math.cos(t) * 8), y, 11 + Math.round(Math.sin(t) * 8), PR_STEEL2); }
    v.box(14, y - 1, 10, 17, y + 3, 13, PR_INK);
  }
  v.box(13, 2, 17, 18, 25, 19, PR_STEEL);
  v.box(14, 11, 19, 17, 15, 22, n ? 0xff5040 : 0x9a3030, n ? 2 : 1);
  return v;
});
// back-stay: two raking struts from the crown down to a footing 64 out, braced between. x 0 at the crown. 64 x 34 x 44
def('prop_hgstay', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(64, 34, 44);
  for (const y of [1, 31]) for (let x = 0; x < 64; x++) { const z = Math.round(43 * (1 - x / 63)); v.box(x, y, Math.max(0, z - 2), x + 1, y + 2, z + 1, x % 9 === 0 ? PR_STEEL2 : 0xb83a2a); }
  for (let x = 6; x < 60; x += 12) { const z = Math.round(43 * (1 - x / 63)); v.box(x, 3, z - 1, x + 1, 31, z, PR_STEEL); }
  v.box(58, 0, 0, 64, 34, 3, PR_CONC2);
  return v;
});
// the shaft collar: a concrete ring round a dark shaft, hazard stripes, a grating and the cage's lit top. 28 x 28 x 7
def('prop_hgcollar', { N: 32, col: 13, outline: 'soft', night: true }, (n) => {
  const v = new Vox(28, 28, 7);
  v.ell(14, 14, 0, 13.6, 13.6, 7.5, (x, y, z) => z > 4 && ((x + y) >> 1) % 2 ? PR_TANG : z > 4 ? PR_INK : PR_CONC);
  v.cut(5, 5, 2, 23, 23, 8);
  v.box(5, 5, 0, 23, 23, 2, 0x0c0c12);
  for (let x = 6; x < 23; x += 3) v.box(x, 5, 3, x + 1, 23, 4, PR_STEEL2);                    // grating bars
  v.box(10, 10, 2, 18, 18, 6, (x, y, z) => z === 5 ? PR_LEMON : PR_STEEL);                     // the cage top
  v.box(13, 13, 6, 15, 15, 7, n ? 0xffe070 : 0xb0a060, n ? 2 : 1);
  return v;
});
// the winding house: brick engine house, lit windows, a pitched roof and a banded chimney. 40 x 30 x 34
def('prop_windhouse', { N: 48, col: [20, 15], outline: 'soft', night: true }, (n) => {
  const v = new Vox(40, 30, 34);
  v.box(0, 0, 0, 40, 30, 14, (x, y, z) => (z + (x + y) * (z % 2)) % 4 === 0 ? PW_REDD : PW_RED);
  for (let x = 4; x < 38; x += 7) for (const y of [0, 29]) v.box(x, y, 6, x + 3, y + 1, 11, n ? PW_WIN : 0x2a2a38, n ? 2 : 1);
  for (let z = 14; z < 24; z++) { const i = Math.round((z - 14) * 1.5); v.box(0, i, z, 40, 30 - i, z + 1, (x) => x % 4 === 0 ? PW_REDD : PW_TIN); }
  v.cyl(34.5, 6.5, 14, 34, () => 2.6, (x, y, z) => (z >> 2) % 2 ? PR_TANG : 0x5a4a4a);
  return prHazard(v.snow(0.6, 94), 2);
});
function headSpec(o) {
  const half = (o && o.half) || 80, sd = (o && o.side) || -1;
  return { half, sd, house: sd * (Math.max(half + 64, (o && o.hw || 150) + 40) + 30) };
}
PROPS.headgear = {
  name: 'Shaft headgear', what: 'the mine shaft headgear standing over the run: legs in the snow, sheave wheels overhead, the shaft collar in the middle, hoist ropes out to a winding house',
  role: ['landmark', 'overhead', 'obstacle'], size: [8, 8, 42], token: 'Phead[@lat][:side]',
  opts: { side: -1 },
  pieces(o) {
    const H = headSpec(o), out = [];
    for (const dl of [-H.half, H.half]) for (const ds of [-13, 13]) out.push({ m: prM('prop_hgleg'), ds, dl, rot: 0, col: 5, sort: 'up' });
    const a = -H.half - 10, b = H.half + 10, n = Math.ceil((b - a) / 20);
    for (let j = 0; j < n; j++) out.push({ m: prM('prop_hgbeam'), ds: 0, dl: a + (b - a) * (j + 0.5) / n, rot: Math.PI / 2, col: 0, sort: 'up', hang: HG_Z });
    out.push({ m: prM('prop_hgsheave', o && o.night), ds: 0, dl: 0, rot: Math.PI / 2, col: 0, sort: 'up', hang: HG_Z + 7 });
    out.push({ m: prM('prop_hgcollar', o && o.night), ds: 0, dl: 0, rot: 0, col: 13, sort: 'up' });
    out.push({ m: prM('prop_hgstay'), ds: 0, dl: H.sd * (H.half + 32), rot: H.sd * Math.PI / 2, col: 0, sort: 'up' });
    out.push({ m: prM('prop_windhouse', o && o.night), ds: 0, dl: H.house, rot: Math.PI / 2, col: 16, sort: 'up' });
    // the hoist ropes, from the sheave tops down to the winding drum
    crossCables(out, -4, Math.min(0, H.house), Math.max(0, H.house), (dl) => lerp(HG_Z + 18, 16, Math.abs(dl / H.house)));
    crossCables(out, 4, Math.min(0, H.house), Math.max(0, H.house), (dl) => lerp(HG_Z + 18, 16, Math.abs(dl / H.house)));
    return out;
  },
  clear(o) { const H = headSpec(o); return [-40, 40, Math.min(-H.half - 30, H.house - 40), Math.max(H.half + 30, H.house + 40)]; },
};

// ===== Ore-cart bridge =====
// a timber pier: four battered posts, X bracing, a cap, a lantern, hazard band. 12 x 16 x 22
const CB_Z = 22;
def('prop_cartpier', { N: 32, col: 7, outline: 'soft', night: true }, (n) => {
  const v = new Vox(12, 16, 22);
  const grain = (x, y, z) => hashf(x, y, z + 9) < 0.2 ? PR_TIMBD : (z % 5 === 0 ? PR_TIMB2 : PR_TIMB);
  for (const x of [1, 9]) for (const sd of [-1, 1]) for (let z = 0; z < 20; z++) { const y = sd < 0 ? Math.round(lerp(1, 4, z / 20)) : Math.round(lerp(14, 11, z / 20)); v.box(x, y, z, x + 2, y + 1, z + 1, grain); }
  for (const x of [1, 9]) { v.line(x, 1, 2, x, 11, 18, PR_TIMBD); v.line(x, 14, 2, x, 4, 18, PR_TIMBD); }
  v.box(0, 0, 20, 12, 16, 22, PR_TIMB2);
  v.box(5, 0, 14, 7, 1, 17, n ? 0xffb040 : 0x806040, n ? 2 : 1);
  return prHazard(v.snow(0.3, 95), 2);
});
// a deck piece, x along the track (across the run): stringers, ties, one narrow track, spilled ore. 20 x 12 x 5
def('prop_cartdeck', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(20, 12, 5);
  for (const y of [1, 9]) v.box(0, y, 0, 20, y + 2, 2, PR_TIMBD);
  for (let x = 0; x < 20; x += 3) v.box(x, 0, 2, x + 2, 12, 3, (x2, y) => hashf(x2, y, 96) < 0.15 ? 0xa85a2a : PR_TIMB);
  for (const y of [3, 8]) v.box(0, y, 3, 20, y + 1, 4, PR_RAILC);
  v.box(0, 0, 3, 20, 1, 5, PR_TIMBD); v.box(0, 11, 3, 20, 12, 5, PR_TIMBD);
  return v.snow(0.25, 97);
});
// the carts on the bridge: ore carts heaped three ways (x along the travel)
for (let k = 0; k < 3; k++) def('prop_cart' + k, { N: 32, outline: 'soft', shadow: false }, () => {
  const v = new Vox(16, 10, 11), body = [0x9a4a30, 0x5a6a7a, 0x8a3a2a][k];
  for (const x of [3, 12]) for (const y of [0, 9]) v.box(x - 1, y, 0, x + 2, y + 1, 3, PR_INK);
  v.box(1, 1, 2, 15, 9, 3, PR_STEEL);
  v.box(1, 1, 3, 15, 9, 8, (x, y, z) => z === 7 && (x === 1 || x === 14 || y === 1 || y === 8) ? shadeCol(body, 0.8) : (x + z) % 4 === 0 ? shadeCol(body, 0.7) : body);
  v.ell(8, 5, 7, 6, 3.5, 3 + k * 0.5, (x, y, z) => hashf(x, y * 3 + z, 98 + k) < 0.25 ? 0xc87a3a : k === 1 ? 0x2a2a34 : 0x3a3440);
  v.box(0, 3, 3, 1, 7, 5, PR_LEMON); v.box(15, 3, 3, 16, 7, 5, PR_LEMON);
  return v;
});
function cartSpec(o) {
  const half = crossHalf(o), P = half + 70;
  return { kind: 'carts', half, P, car: 'prop_cart', nCar: 3, hang: 0, z: CB_Z + 4, speed: 80, period: 9, gap: 18,
    anchors: [{ ds: -12, z: 0 }, { ds: 12, z: 0 }], span: [-12, 12], clear: [-24, 24, -P - 30, P + 30], carsAt: trainCars };
}
PROPS.cartbridge = {
  name: 'Ore-cart bridge', what: 'a timber ore-cart trestle across the run on a pier in the middle, carts rattling across from a portal to the ore bin overhead',
  role: ['landmark', 'overhead', 'obstacle'], size: [12, 16, 22], token: 'Pcarts[@lat][:half]',
  opts: {},
  pieces(o) {
    const L = cartSpec(o), out = [];
    out.push({ m: prM('prop_cartpier', o && o.night), ds: 0, dl: 0, rot: 0, col: 7, sort: 'up' });
    for (let d = L.half - 20; d < L.P - 10; d += 36) for (const sd of [-1, 1]) out.push({ m: prM('prop_cartpier', o && o.night), ds: 0, dl: sd * d, rot: 0, col: 7, sort: 'up' });
    const n = Math.ceil(2 * L.P / 20);
    for (let j = 0; j < n; j++) out.push({ m: prM('prop_cartdeck'), ds: 0, dl: -L.P + 2 * L.P * (j + 0.5) / n, rot: Math.PI / 2, col: 0, sort: 'up', hang: CB_Z });
    out.push({ m: prM('mine_portal', o && o.night), ds: 0, dl: -L.P - 14, rot: Math.PI / 2, col: 14, sort: 'up' });
    out.push({ m: prM('orebin', o && o.night), ds: 0, dl: L.P + 16, rot: 0, col: 12, sort: 'up' });
    return out;
  },
  line(o) { return cartSpec(o); },
};

// ===== Mill shed standing in the run =====
// dark crimson boards, not the brighter red of the mine's engine house: under the mill's lamps the brighter red read
// orange (Matt's mock, identity/mill_row_crazy.png, has deep red blocks); only a few windows lit
const MS_RED = 0x6a1c24, MS_RED2 = 0x7a2228, MS_REDD = 0x461218, MS_TIN = 0x52182a;
// red board walls, a strip of lit windows, a low tin roof along x, snow on it. 36 x 22 x 17
def('prop_millshed', { N: 48, col: 12, outline: 'soft', night: true }, (n) => {
  const v = new Vox(36, 22, 17);
  v.box(0, 0, 0, 36, 22, 11, (x, y, z) => ((x + y) % 3 === 0 ? MS_REDD : (x + y) % 3 === 1 ? MS_RED : MS_RED2));
  for (let x = 3; x < 34; x += 5) for (const y of [0, 21]) v.box(x, y, 5, x + 3, y + 1, 8, n && hashf(x, y, 99) < 0.35 ? PW_WIN : 0x22222e, n ? 2 : 1);
  v.box(14, 0, 0, 22, 1, 9, 0x3a2a24);                                                     // sliding door
  // a low tin roof, a lemon dashed trim round its eaves and a skylight strip, so from above it reads as a red block
  for (let z = 11; z < 15; z++) { const i = (z - 11) * 3; v.box(0, i, z, 36, 22 - i, z + 1, (x, y) => z === 11 && (y === 0 || y === 21) ? (x % 4 < 2 ? PR_LEMON : PR_INK) : x % 3 === 0 ? MS_REDD : MS_TIN); }
  for (let x = 4; x < 32; x += 6) v.box(x, 10, 15, x + 3, 12, 16, n ? PW_WIN : 0x3a3a48, n ? 2 : 1);
  return prHazard(v.snow(0.12, 100), 2);
});
// a rain barrel at a corner: small, but it carries the shed's collision out to its ends. 5 x 5 x 7
def('prop_shedbarrel', { N: 16, col: 3, outline: 'soft' }, () => {
  const v = new Vox(5, 5, 7);
  v.cyl(2.5, 2.5, 0, 7, () => 2.4, (x, y, z) => z % 3 === 0 ? PR_STEEL : 0x4a5a6a);
  return v.snow(0.6, 101);
});
PROPS.millshed = {
  name: 'Mill shed', what: 'a red board shed with lit windows standing in the run, its long side across the line',
  role: ['landmark', 'obstacle'], size: [36, 22, 17], token: 'Pshed[@lat][:deg]',
  opts: { deg: 90 },
  pieces(o) {
    const r = ((o && o.deg) != null ? o.deg : 90) * Math.PI / 180, out = [{ m: prM('prop_millshed', o && o.night), ds: 0, dl: 0, rot: r, col: 12, sort: 'up' }];
    for (const sd of [-1, 1]) out.push({ m: prM('prop_shedbarrel'), ds: sd * 16 * Math.cos(r), dl: sd * 16 * Math.sin(r), rot: 0, col: 9, sort: 'up' });
    return out;
  },
};

// ===== Log gantry =====
// an A-frame leg on its bogie: two raking lemon members, a cap, the bogie with a hazard band. 18 x 8 x 32
def('prop_gantryleg', { N: 32, col: 6, outline: 'soft' }, () => {
  const v = new Vox(18, 8, 32);
  v.box(0, 1, 0, 18, 7, 3, (x, y, z) => z === 2 ? PR_STEEL2 : PR_STEEL);
  for (const [x0, x1] of [[1, 8], [16, 9]]) for (let z = 3; z < 30; z++) { const x = Math.round(lerp(x0, x1, (z - 3) / 26)); v.box(x, 2, z, x + 2, 6, z + 1, ((z >> 1) % 3) ? PR_LEMON : PR_INK); }
  v.box(6, 1, 29, 12, 7, 32, PR_LEMON);
  return prHazard(v, 3);
});
// a piece of the girder, x across the run: a lemon box girder with ink diagonal stripes on its faces. 20 x 10 x 7
def('prop_gantrybeam', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(20, 10, 7);
  v.box(0, 0, 0, 20, 10, 7, (x, y, z) => (y === 0 || y === 9) ? (((x + z) >> 1) % 3 === 0 ? PR_INK : PR_LEMON) : z === 6 ? 0xffe680 : PR_LEMON);
  return v.snow(0.25, 102);
});
// the trolley and its load: a lemon trolley, two cables, a bundle of six logs (x along the run). 30 x 16 x 22
def('prop_gload0', { N: 32, outline: 'soft', shadow: true }, () => {
  const v = new Vox(30, 16, 22);
  v.box(10, 3, 18, 20, 13, 22, (x, y, z) => z === 21 ? PR_INK : PR_LEMON);
  for (const x of [11, 18]) v.line(x, 8, 18, x - 6 + (x > 15 ? 12 : 0), 8, 8, PR_INK);
  const bark = speck([[0x5a3c27, 5], [PR_WOODD, 3], [0x3e2a1c, 2]], 103);
  for (const [y, z] of [[4, 2.5], [8, 2.5], [12, 2.5], [6, 5.6], [10, 5.6], [8, 8.4]]) prLogX(v, 1, 29, y, z, 1.9, bark);
  for (const [y, z] of [[4, 2.5], [8, 2.5], [12, 2.5], [6, 5.6], [10, 5.6], [8, 8.4]]) { v.set(0, Math.round(y), Math.round(z), 0xd9b27c); v.set(29, Math.round(y), Math.round(z), 0xd9b27c); }
  return v.snow(0.3, 104);
});
const GANTRY_Z = 30;
// the in-run leg stands half in from the anchor toward the middle of the run; the outer leg stands out past the
// piste edge (o.hw from buildWorld), so the girder runs on over the edge to the log stacks
function gantrySpec(o) {
  const half = (o && o.half) || 50, sg = (o && o.lat) < 0 ? -1 : 1, lat = (o && o.lat) || 0;
  const a = -sg * half, b = sg * ((o && o.hw) || 170) + sg * 34 - lat, l0 = Math.min(a, b), l1 = Math.max(a, b);
  return { kind: 'gantry', half, l0, l1, car: 'prop_gload', nCar: 1, hang: 0, z: 13, anchors: [{ ds: -12, z: 0 }, { ds: 12, z: 0 }],
    span: [-14, 14], clear: [-20, 20, l0 - 20, l1 + 20], carsAt: gantryCars };
}
// the trolley runs out and back along the girder, slowing at each end
function gantryCars(L, t, out) {
  const ph = ((L.s || 0) * 0.011) % TAU, u = Math.sin(t * 0.55 + ph), m = (L.l0 + L.l1) / 2, h = (L.l1 - L.l0) / 2 - 14;
  out.push({ ds: 0, dl: m + h * u, z: L.z + 0.6 * Math.abs(Math.cos(t * 0.55 + ph)), k: 0, rot: 0 });
  return out;
}
PROPS.gantry = {
  name: 'Log gantry', what: 'a lemon gantry crane over a line, one A-frame leg standing in the run, its trolley swinging a bundle of logs back and forth overhead',
  role: ['landmark', 'overhead', 'obstacle'], size: [18, 8, 32], token: 'Pgantry[@lat][:half]',
  opts: { half: 50 },
  pieces(o) {
    const L = gantrySpec(o), out = [];
    for (const dl of [L.l0, L.l1]) out.push({ m: prM('prop_gantryleg'), ds: 0, dl, rot: 0, col: 6, sort: 'up' });
    const a = L.l0 - 6, b = L.l1 + 6, n = Math.ceil((b - a) / 20);
    for (let j = 0; j < n; j++) out.push({ m: prM('prop_gantrybeam'), ds: 0, dl: a + (b - a) * (j + 0.5) / n, rot: Math.PI / 2, col: 0, sort: 'up', hang: GANTRY_Z });
    return out;
  },
  line(o) { return gantrySpec(o); },
};

// ===== Log stack: trunks crossed and stacked three high (Mill Row's floor line, mock identity/mill_row_crazy.png) =====
// three layers of trunks, each at its own angle, so from above it reads as a jackstraw X; snow on the top layer, pale
// cut ends. Solid: ride round it or over it. 44 x 44 x 16
def('prop_logstack', { N: 48, col: 15, outline: 'soft' }, () => {
  const S = 44, c = S / 2, v = new Vox(S, S, 16);
  const log = (a, off, z0, r, len, k) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let t = -len / 2; t <= len / 2; t += 0.5) for (let u = -r; u <= r; u += 0.5) for (let w = -r; w <= r; w += 0.5) {
      if (u * u + w * w > r * r) continue;
      const x = c + ca * t - sa * (u + off), y = c + sa * t + ca * (u + off), z = z0 + r + w, end = Math.abs(t) > len / 2 - 1.2;
      v.set(x, y, z, end ? (u * u + w * w < r * r * 0.4 ? 0xe2bc84 : 0xc89a62) : (Math.floor(t / 4) + k) % 5 === 0 ? 0x5a3a24 : [0x8a5a38, 0x7a4e30, 0x96643e][k % 3]);
    }
  };
  log(0.6, -7, 0, 2.6, 40, 0); log(0.6, 7, 0, 2.6, 38, 1);          // bottom: two side by side
  log(-0.7, -5, 5, 2.4, 40, 2); log(-0.7, 6, 5, 2.4, 36, 3);        // across them
  log(0.05, 0, 10, 2.4, 38, 4);                                     // one on top, down the middle
  return v.snow(0.55, 102);
});

// ===== Mill barn: the big dark-red blocks along Mill Row's edges (the mock's sheds are twice a run shed's size) =====
// deep crimson boards, a near-flat roof of the same red with snow lying on it, a row of small lit windows, the hazard
// band at its foot. 70 x 48 x 20
def('prop_millbarn', { N: 48, col: [33, 22], outline: 'soft', night: true }, (n) => {
  const W = 70, D = 48, v = new Vox(W, D, 20);
  v.box(0, 0, 0, W, D, 14, (x, y, z) => ((x + y + z) % 5 === 0 ? MS_REDD : (x >> 2) % 3 === 0 ? MS_RED2 : MS_RED));
  for (let x = 6; x < W - 6; x += 9) for (const y of [0, D - 1]) v.box(x, y, 7, x + 4, y + 1, 10, n && hashf(x, y, 98) < 0.4 ? PW_WIN : 0x22222e, n && hashf(x, y, 98) < 0.4 ? 2 : 1);
  for (const y of [0, D - 1]) v.box(28, y, 0, 42, y + 1, 11, 0x3a1a1c); // big doors on both long sides
  for (let z = 14; z < 18; z++) { const i = (z - 14) * 5; v.box(0, i, z, W, D - i, z + 1, (x, y) => z === 14 && (y === 0 || y === D - 1) ? MS_REDD : (x % 6 === 0 ? MS_REDD : MS_TIN)); }
  v.box(2, 22, 18, W - 2, 26, 19, MS_REDD);
  return prHazard(v.snow(0.35, 103), 2);
});
