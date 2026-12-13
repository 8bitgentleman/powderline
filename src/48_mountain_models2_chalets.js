// ==== 48_mountain_models2_chalets.js ====
// The small mountain's chalets: the back row of the plaza, in the place of the grey pl_chalet. Smaller siblings of
// mt_lodge, in the same style (rules and palette MT at the top of 48_mountain_models.js):
//   mt_chalet_a   log cabin: balcony on both gables, porch door, log piles, skis by the wall, dormer. 64 x 48 x 46
//   mt_chalet_b   stone and timber cocoa hut: lit counter and customers at both ends, a big mug on the roof. 64 x 48 x 45
// The front faces -y (the run); both x ends are fully built, since an x end is the side the camera sees.
// On a chalet the roof is over half of what shows, so it is broken up: bare shingles where the snow has slid off, and
// something standing on it. Roof snow is painted flag 2 with its shade in the colour: the bake's contact shadow would
// put a grey streak on every step of the slope. Anything painted on an x face is two voxels deep: the view squashes
// depth to 0.72, so at some angles a layer one voxel deep is skipped.

// pitched roof, ridge along x. o: x0 x1 y0 y1 (eaves included), z (underside at the eaves), sl (rise per unit), tile [a, b],
// bare [[x0, x1, how far up, far side?], ...] where the snow has slid off the eave. Returns the underside height at y.
function vMtRoof(v, o) {
  const cy = (o.y0 + o.y1) / 2, half = (o.y1 - o.y0) / 2, under = (y) => Math.floor(o.z + (half - Math.abs(y + 0.5 - cy)) * o.sl);
  const bareAt = (x, e, far) => o.bare.some(([a, b, h, f]) => f === far && x >= a && x < b && e < h * Math.sin((x - a + 1.5) / (b - a + 2) * Math.PI) ** 0.6 + hashf((x / 3) | 0, a, 15) * 4 - 2);
  for (let x = o.x0; x < o.x1; x++) for (let y = o.y0; y < o.y1; y++) {
    const z = under(y), end = Math.min(x - o.x0, o.x1 - 1 - x), eave = Math.min(y - o.y0, o.y1 - 1 - y), rim = end === 0 || eave === 0, far = y + 0.5 > cy;
    const bare = end > 1 && bareAt(x, eave, far);
    v.box(x, y, z, x + 1, y + 1, z + 2, rim ? MT.beam : MT.logD);
    if (bare) { // shingles: courses two deep, every other one set over by half
      const row = eave >> 1, c = mtPick(o.tile, ((x + (row & 1) * 2) >> 2) * 7 + row * 31, 14);
      v.set(x, y, z + 2, rim ? MT.beam : eave % 2 || x % 4 ? c : shadeCol(c, 0.8), 2); continue;
    }
    const lump = !rim && hashf((x / 7) | 0, ((eave / 5) | 0) + (far ? 9 : 0), 12) > 0.66, lip = bareAt(x, eave - 1, far) || bareAt(x - 1, eave, far) || bareAt(x + 1, eave, far);
    v.set(x, y, z + 2, MT.snowD, 2);
    if (!rim) v.set(x, y, z + 3, end < 2 || eave < 2 || lip ? MT.snowD : MT.snowB, 2);
    if (!rim && !lip && end > 1 && eave > 1) v.set(x, y, z + 4, lump ? 0xffffff : far ? 0xe4ecf8 : MT.snow, 2);
    if (eave === 0) { const n = hashf(x, y, 6); if (n > 0.45) v.box(x, y, z - (n > 0.8 ? 3 : 1), x + 1, y + 1, z, 0xd6ecff); }
  }
  return under;
}
// a framed window on an x wall facing o (-1 or 1): w wide and h tall from (y, z), lit, with a cross bar
function vMtWinX(v, X, o, y, z, w, h) {
  const x0 = o < 0 ? X : X - 1, my = y + (w >> 1), mz = z + (h >> 1);
  v.box(x0, y, z, x0 + 2, y + w, z + h, (a, b, c) => b === y || b === y + w - 1 || c === z || c === z + h - 1 ? MT.cream : MT.beam);
  v.box(x0, y + 1, z + 1, x0 + 2, y + w - 1, z + h - 1, (a, b, c) => b === my || c === mz ? -1 : c > mz ? MT.glowD : MT.glow, 2);
}
// split logs stacked end out along y, n wide and rows high, on an x end: pale cut ends with dark gaps, snow on top
function vMtLogs(v, x0, x1, y, n, rows) {
  v.box(x0, y, 0, x1, y + n * 4 + 1, rows * 3, (x, b, z) => {
    const r = (z / 3) | 0, u = b - y - 1 + (r & 1) * 2, k = u >> 2, cut = x < x0 + 2 || x > x1 - 3;
    return z % 3 === 0 || (u & 3) === 3 || u < 0 ? MT.under : !cut ? MT.log[1] : (u & 3) === 1 && z % 3 === 1 ? 0xc08a54 : mtPick([0xf0c890, 0xe2b276, 0xffdca8], k * 5 + r, 17);
  });
  v.box(x0, y, rows * 3, x1, y + n * 4 + 1, rows * 3 + 1, MT.snow, 3);
}
const vMtLogWall = (u, z, s) => z < 2 ? mtPick(MT.stone, (u >> 1) + z * 31, s) : z % 3 === 0 ? MT.logD : mtPick(MT.log, ((z / 3) | 0) + 9 * ((u / 15) | 0), s);

function vMtChaletA() {
  const W = 64, D = 48, v = new Vox(W, D, 46), hx0 = 11, hx1 = 53, hy0 = 10, hy1 = 45, FZ = 13; // FZ: the upper floor
  const roof = { x0: 6, x1: 58, y0: 7, y1: 48, z: 18, sl: 0.8, tile: [0x7a4a3a, 0x6a3f34, 0x8a5642],
    bare: [[35, 51, 13, true], [10, 23, 9, false], [47, 55, 6, false]] };
  // terrace along the run side, then the log box
  v.box(4, 0, 0, 60, hy0, 3, (x, y, z) => z < 2 ? (x % 8 < 2 ? MT.logD : MT.under) : x === 4 || y === 0 || x === 59 ? MT.logD : mtPick(MT.deck, y >> 1, 5));
  const under = vMtRoof(v, roof);
  for (let x = hx0; x < hx1; x++) for (const y of [hy0, hy1 - 1]) v.box(x, y, 0, x + 1, y + 1, under(y) + 1, (a, b, z) => x < hx0 + 2 || x > hx1 - 3 ? MT.beam : vMtLogWall(x, z, 1));
  for (const [X, o, seed] of [[hx0, -1, 4], [hx1 - 1, 1, 7]]) {
    const at = (e) => o < 0 ? X - e : X + e, span = (a, b) => o < 0 ? [X - b + 1, X - a + 1] : [X + a, X + b]; // e: units out from the wall
    const bx = (a, b, y0, y1, z0, z1, c, f) => { const [p, q] = span(a, b); v.box(p, y0, z0, q, y1, z1, c, f); };
    const flip = (y, w) => o < 0 ? y : hy0 + hy1 - y - w; // the two ends are mirrored, so a row of chalets differs by side
    for (let y = hy0; y < hy1; y++) v.box(X, y, 0, X + 1, y + 1, under(y) + 1, (x, b, z) => y < hy0 + 2 || y > hy1 - 3 || z === FZ ? MT.beam : vMtLogWall(y, z, seed));
    // upstairs: a wide lit window under the peak with painted shutters
    const wy = 20;
    vMtWinX(v, X, o, wy, FZ + 5, 15, 9);
    for (const y of [wy - 3, wy + 15]) bx(-1, 1, y, y + 3, FZ + 5, FZ + 12, (x, b, z) => z % 3 === 0 ? shadeCol(MT.cyan, 0.7) : MT.cyan);
    // balcony across two thirds of it, on posts, with bulbs on its rail and someone out there
    const b0 = flip(hy0 + 1, 22), b1 = b0 + 22;
    bx(1, 10, b0, b1, FZ, FZ + 2, (x, y, z) => x === at(9) || y === b0 || y === b1 - 1 || z === FZ ? MT.logD : mtPick(MT.deck, y >> 1, 8));
    for (const y of [b0, b1 - 1]) { bx(9, 10, y, y + 1, 0, FZ, MT.beam); bx(1, 9, y, y + 1, FZ + 5, FZ + 6, MT.log[2]); bx(1, 9, y, y + 1, FZ + 6, FZ + 7, MT.snow); }
    for (let y = b0; y < b1; y++) bx(8, 10, y, y + 1, FZ + 2, FZ + 7, (x, b, z) => { const p = (y - b0) % 7 === 0; return z === FZ + 6 ? MT.snow : p ? MT.beam : z === FZ + 5 || z === FZ + 2 ? MT.log[2] : (y - b0) % 7 < 6 && (y - b0) % 2 ? MT.log[0] : MT.under; });
    for (let y = b0 + 3; y < b1; y += 7) bx(8, 10, y, y + 1, FZ + 4, FZ + 5, MT.glow, 2);
    mtStamp(v, vPerson(seed, 1, { hat: o < 0 ? MT.lemon : MT.rose }), at(6) - 1, b0 + 4, FZ + 2, o < 0 ? 3 : 1);
    mtStamp(v, vPerson(seed + 1, 0, { hat: o < 0 ? MT.cyan : MT.tang }), at(6) - 1, b0 + 12, FZ + 2, o < 0 ? 3 : 1);
    // under the balcony: the winter's wood
    vMtLogs(v, ...span(2, 7), b0 + 1, 5, 3);
    // the porch door beside it, its step, and skis and a board against the wall
    const d0 = flip(33, 8);
    bx(-1, 1, d0, d0 + 8, 1, 12, (x, y, z) => y === d0 || y === d0 + 7 || z === 11 ? MT.cream : z > 6 && y !== d0 + 4 ? MT.glow : MT.rose);
    bx(-1, 1, d0 + 1, d0 + 7, 7, 11, (x, y) => y === d0 + 4 ? -1 : MT.glow, 2);
    bx(1, 5, d0 - 1, d0 + 9, 0, 1, MT.stone[2]);
    [MT.tang, MT.lemon, MT.violet].forEach((c, k) => { const y = flip(42 + k * 2, 1); bx(1, 3, y, y + 1, 0, 13 - (k & 1), (x, b, z) => z === 5 ? MT.cream : c); });
  }
  // the run side of the log box: a door where the rail opens for the steps, a window either side
  v.box(28, hy0, 3, 36, hy0 + 2, 14, (x, y, z) => x === 28 || x === 35 || z === 13 ? MT.cream : z > 8 && x !== 32 ? MT.glow : MT.cyan);
  for (const x0 of [15, 41]) v.box(x0, hy0, 6, x0 + 9, hy0 + 2, 13, (x, y, z) => x === x0 || x === x0 + 8 || z === 6 || z === 12 ? MT.cream : x === x0 + 4 ? MT.beam : MT.glow);
  // dormer on the run side. Its two cheeks face the camera, so the windows are in them
  const dz = 35, dx0 = 27, dx1 = 41;
  v.box(dx0, 8, 18, dx1, 27, dz, (x, y, z) => y === 8 && x > dx0 + 2 && x < dx1 - 3 && z > 25 && z < 33 ? MT.glow : z % 3 === 0 ? MT.logD : MT.log[(z / 3 | 0) % 3]);
  vMtWinX(v, dx0, -1, 10, 28, 9, 6); vMtWinX(v, dx1 - 1, 1, 10, 28, 9, 6);
  for (let x = dx0 - 2; x < dx1 + 2; x++) for (let y = 6; y < 28; y++) {
    const e = Math.min(x - dx0 + 2, dx1 + 1 - x), z = dz + (e * 0.6 | 0), rim = e === 0 || y === 6;
    v.box(x, y, z - 1, x + 1, y + 1, z + 1, MT.beam); v.set(x, y, z + 1, rim ? MT.snowD : MT.snowB, 2); if (!rim) v.set(x, y, z + 2, e < 2 || y < 8 ? MT.snowB : MT.snow, 2);
  }
  // stone chimney on the far side
  v.box(22, 31, 24, 30, 39, 44, (x, y, z) => mtPick(MT.stone, ((x + (z & 2)) >> 2) + (y >> 2) * 7 + (z >> 1) * 31, 9));
  v.box(21, 30, 42, 31, 40, 44, MT.stone[1]); v.box(22, 31, 44, 30, 39, 45, MT.snow, 3); v.box(24, 33, 44, 28, 37, 45, MT.ink);
  // terrace: rail with a gap for the steps, a bench, a table with mugs, people
  for (let x = 4; x < 60; x++) if (x < 27 || x > 36) { const p = (x - 4) % 8 === 0 || x === 26 || x === 59; v.box(x, 0, 3, x + 1, 1, p ? 9 : 4, MT.beam); v.set(x, 0, 6, MT.log[2]); v.set(x, 0, 8, MT.snow); if ((x - 4) % 8 === 4) v.set(x, 0, 7, MT.glow, 2); }
  v.box(12, 3, 3, 20, 6, 6, (x, y, z) => z === 5 ? MT.deck[2] : x === 12 || x === 19 ? MT.logD : -1); v.set(14, 4, 6, MT.rose); v.set(17, 4, 6, MT.cyan);
  [[6, 3, 3, MT.rose], [22, 3, 1, MT.cream], [42, 2, 0, MT.tang], [48, 3, 3, MT.cyan]].forEach(([x, y, k, hat], i) => mtStamp(v, vPerson(i + 12, i === 2, { hat }), x, y, 3, k));
  return v;
}
def('mt_chalet_a', { N: 48, col: [32, 24], outline: 'soft' }, () => vMtChaletA());

function vMtChaletB() {
  const W = 64, D = 48, v = new Vox(W, D, 45), hx0 = 14, hx1 = 50, hy0 = 9, hy1 = 45, EZ = 18; // EZ: the eaves
  const roof = { x0: 10, x1: 54, y0: 6, y1: 48, z: EZ, sl: 0.62, tile: [0x5c5a78, 0x504e6a, 0x6a6888],
    bare: [[14, 29, 13, true], [44, 51, 6, true], [34, 50, 12, false], [13, 21, 6, false]] };
  const stone = (u, z, s) => { const row = z / 3 | 0, q = (u + (row & 1) * 3) % 6; return z % 3 === 2 || q === 0 ? 0x565366 : mtPick(MT.stone, ((u + (row & 1) * 3) / 6 | 0) + row * 13, s); };
  // a boardwalk all round, then walls: stone to the sill, timber above
  v.box(3, 0, 0, 61, 48, 1, (x, y) => x === 3 || y === 0 || x === 60 || y === 47 ? MT.logD : mtPick(MT.deck, x < hx0 || x >= hx1 ? x >> 1 : y >> 1, 5));
  const under = vMtRoof(v, roof), wall = (u, z, s) => z < 9 ? stone(u, z, s) : z === 9 ? MT.beam : (u % 12) < 2 ? MT.beam : mtPick(MT.log, (u >> 1) + 40, s);
  for (let x = hx0; x < hx1; x++) for (const y of [hy0, hy1 - 1]) v.box(x, y, 0, x + 1, y + 1, under(y) + 1, (a, b, z) => wall(x, z, 2));
  for (const [X, o, c] of [[hx0, -1, MT.rose], [hx1 - 1, 1, MT.tang]]) {
    const at = (e) => X + o * e, bx = (a, b, y0, y1, z0, z1, col, f) => { const p = o < 0 ? X - b + 1 : X + a, q = o < 0 ? X - a + 1 : X + b; v.box(p, y0, z0, q, y1, z1, col, f); };
    const flip = (y, w) => o < 0 ? y : hy0 + hy1 - y - w, k = o < 0 ? 3 : 1;
    for (let y = hy0; y < hy1; y++) v.box(X, y, 0, X + 1, y + 1, under(y) + 1, (x, b, z) => y < hy0 + 2 || y > hy1 - 3 ? MT.beam : wall(y - hy0, z, 5));
    // the hatch: a lit room one step deep with shelves of jars, the keeper in it
    const h0 = flip(hy0 + 3, 22), h1 = h0 + 22;
    bx(-4, 1, h0, h1, 4, 16, (x, y, z) => { const d = Math.abs(x - X); return d > 3 ? (z === 8 || z === 12 ? MT.logD : z % 4 > 0 && z > 8 && y % 3 ? mtPick([MT.rose, MT.cream, MT.cyan, MT.lemon], (y / 3 | 0) + z * 3, 6) : MT.glow) : -1; }, 2);
    if (o < 0) v.cut(X, h0, 4, X + 4, h1, 17); else v.cut(X - 3, h0, 4, X + 1, h1, 17);
    for (const y of [h0 - 1, h1]) bx(0, 1, y, y + 1, 2, 18, MT.cream);
    mtStamp(v, vPerson(o < 0 ? 5 : 8, 1, { hat: MT.cream, shirt: c }), at(-1) - 2, h0 + 9, 2, k);
    // counter: plank top, cloth front, mugs and a tray of buns
    bx(0, 4, h0 - 1, h1 + 1, 0, 7, (x, y, z) => z === 6 ? MT.deck[2] : z === 5 ? MT.logD : Math.abs(x - X) > 1 && z > 0 ? ((y - h0 + 1) >> 2) % 2 ? c : MT.cream : MT.log[1]);
    for (const [y, q] of [[2, MT.cream], [5, MT.cyan], [15, 0xd8a060], [16, 0xf0c888], [17, 0xd8a060], [20, MT.cream]]) bx(1, 3, h0 + y, h0 + y + 1, 7, 9, q);
    // striped awning over it, short enough to see in under, with bulbs along its edge
    for (let e = 1; e < 6; e++) bx(e, e + 1, h0 - 2, h1 + 2, 20 - (e >> 1), 22 - (e >> 1), (x, y, z) => ((y - h0 + 2) / 3 | 0) % 2 ? MT.cream : c, 3);
    for (let y = h0; y < h1; y += 5) bx(4, 6, y, y + 1, 17, 18, MT.glow, 2);
    // small lit window in the gable
    vMtWinX(v, X, o, 21, 22, 13, 6);
    // boards for rent against the wall beside the hatch
    [MT.cyan, MT.lemon, MT.violet, MT.rose].forEach((q, j) => { const y = flip(hy0 + 27 + j * 3 - 1, 2); bx(1, 3, y, y + 2, 1, 13 + (j & 1), (x, b, z) => z === 5 || z === 9 ? MT.cream : q); });
    bx(1, 4, flip(hy0 + 26, 12), flip(hy0 + 26, 12) + 12, 3, 4, MT.logD);
    // customers: two at the counter, one walking off with a cup
    mtStamp(v, vPerson(o < 0 ? 2 : 6, 1, { hat: MT.lemon }), at(7) - 2, flip(hy0 + 3, 5), 1, (k + 2) % 4);
    mtStamp(v, vPerson(o < 0 ? 3 : 9, 0, { hat: MT.violet }), at(7) - 2, flip(hy0 + 19, 5), 1, (k + 2) % 4);
    mtStamp(v, vPerson(o < 0 ? 4 : 1, 0, { hat: MT.cyan }), at(8) - 2, flip(hy0 + 29, 5), 1, k);
  }
  // run side: a door, a bench by the wall and a low rail with bulbs on it
  v.box(28, hy0, 1, 36, hy0 + 1, 13, (x, y, z) => x === 28 || x === 35 || z === 12 ? MT.cream : z > 7 ? MT.glow : MT.cyan);
  for (let x = 5; x < 59; x++) if (x < 26 || x > 37) { const p = (x - 5) % 7 === 0 || x === 25 || x === 58; v.box(x, 0, 1, x + 1, 1, p ? 7 : 2, MT.beam); v.set(x, 0, 4, MT.log[2]); v.set(x, 0, 6, MT.snow); if ((x - 5) % 7 === 4) v.set(x, 0, 5, MT.glow, 2); }
  for (const x of [16, 40]) v.box(x, 3, 1, x + 9, 6, 4, (a, y, z) => z === 3 ? MT.deck[2] : a === x || a === x + 8 ? MT.logD : -1);
  [[18, 3, 0, MT.tang], [42, 3, 0, MT.rose], [27, 2, 2, MT.cream]].forEach(([x, y, k, hat], i) => mtStamp(v, vPerson(i + 21, 0, { hat }), x, y, i < 2 ? 2 : 1, k));
  // the sign is a mug of cocoa on the ridge: cream with a rose band, cocoa and two marshmallows on top
  v.box(27, 23, 30, 37, 31, 34, MT.beam);
  v.cyl(32, 27, 34, 44, 5.2, (x, y, z) => z === 37 || z === 38 ? MT.rose : MT.cream); v.cyl(32, 27, 43, 44, 4, 0x7a4628);
  v.box(30, 25, 44, 32, 27, 45, MT.snow); v.box(33, 28, 44, 35, 30, 45, MT.cream);
  for (const z of [36, 41]) v.box(31, 32, z, 33, 35, z + 1, MT.cream); v.box(31, 34, 36, 33, 35, 42, MT.cream);
  // stovepipe
  v.cyl(42, 37, 24, 38, 1.8, (x, y, z) => z % 5 === 0 ? PR_STEEL2 : PR_STEEL); v.cyl(42, 37, 38, 40, 2.8, MT.ink); v.cyl(42, 37, 40, 41, 2, MT.snow);
  return v;
}
def('mt_chalet_b', { N: 48, col: [32, 24], outline: 'soft' }, () => vMtChaletB());
