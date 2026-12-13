// ==== 48_mountain_models.js ====
// The small mountain's real models (docs/courses/mountain/, phases 2 and 3). The first two set the style for the rest:
//   mt_lodge            big: timber lodge on a raised deck, people on it. 80 x 64 x 47
//   mt_crag<0..2>      rock: a length of cliff for the edge of the run, chained end to end. 66 x 60 x 46
//   mt_tent_<r|o|b|y>   small: market stall with a striped canopy, goods and a keeper. 24 x 22 x 29
// How they are built, so the next ones match:
//   - The front faces -y (the run). The camera looks down the run, so the side you see most is an x end: both x ends
//     get full detail, because the same model stands on either side of the run, turned half round.
//   - One voxel is one world unit, a person is 5 x 4 x 12 (vPerson), a storey is 13.
//   - Three tones per material (MT), picked per plank or stone, never per voxel: noise on single voxels reads as static.
//   - Roofs carry a thick snow cap with a blue shaded rim, icicles at the eaves and a dark fascia under it.
//   - Snow is flag 3 (flat): a shaded slope of snow turns into grey streaks, one per step.
//   - A little light (flag 2) in every model: windows, bulbs. It is warm and it is small.
const MT = {
  log: [0x9a6238, 0x8c5730, 0xa66c40], logD: 0x5e3a24, beam: 0x4a2d1e, deck: [0xb98a5e, 0xae7f54, 0xc2956a], under: 0x33231d,
  stone: [0x7d7a8c, 0x6b687a, 0x908da0], snow: 0xf7faff, snowB: 0xdde8f6, snowD: 0xbdcfe8, glass: 0x3c5878, glow: 0xffd27a, glowD: 0xf2a94e,
  tang: 0xff8a3c, lemon: 0xffd84a, cyan: 0x3cc4cc, rose: 0xe8507a, violet: 0x7a5ad8, ink: 0x2a2436, cream: 0xfff1dc,
};
const mtPick = (a, n, seed) => a[(hashf(n, seed, 3) * a.length) | 0];
// stamp a small model into a bigger one, turned k quarter turns
function mtStamp(v, m, x0, y0, z0, k) {
  for (let z = 0; z < m.sz; z++) for (let y = 0; y < m.sy; y++) for (let x = 0; x < m.sx; x++) {
    const f = m.get(x, y, z); if (!f) continue;
    const [a, b] = k === 1 ? [m.sy - 1 - y, x] : k === 2 ? [m.sx - 1 - x, m.sy - 1 - y] : k === 3 ? [y, m.sx - 1 - x] : [x, y];
    v.set(x0 + a, y0 + b, z0 + z, m.col(x, y, z), f);
  }
}

function vMtLodge() {
  const W = 80, D = 64, v = new Vox(W, D, 47), DZ = 11; // DZ: the deck's top
  const hx0 = 15, hx1 = 65, hy0 = 20, hy1 = 60, cy = 40, WZ = DZ + 13, SL = 0.78; // the house on it, its ridge along x
  const roofZ = (y) => WZ + (23 - Math.abs(y + 0.5 - cy)) * SL; // underside of the roof
  // under the deck: dark, with posts and cross braces on the three sides you see
  v.box(2, 2, 0, W - 2, D, DZ - 2, MT.under);
  const brace = (u, z) => { const p = u % 16; return p < 2 ? MT.logD : (Math.abs(p - 2 - z * 1.6) < 1.2 || Math.abs(15 - p - z * 1.6) < 1.2) ? 0x7d5233 : null; };
  for (let z = 0; z < DZ - 2; z++) {
    for (let x = 0; x < W; x++) { const c = brace(x, z); if (c) v.set(x, 1, z, c); }
    for (let y = 1; y < D; y++) { const c = brace(y, z); if (c) { v.set(1, y, z, c); v.set(W - 2, y, z, c); } }
  }
  // deck: boards across, snow swept to the edges, a dark rim
  v.box(0, 0, DZ - 2, W, D, DZ, (x, y, z) => x === 0 || y === 0 || x === W - 1 ? MT.logD : z < DZ - 1 ? MT.logD : mtPick(MT.deck, x >> 1, 5));
  // house walls: logs lying flat, darker every third course; corner posts; a stone foot
  const win = (u, z, n) => { // u along the wall; a window is 7 wide and 8 tall, framed, with a cross bar
    const p = ((u % 12) + 12) % 12; if (p > 7 || z < 3 || z > 10) return null;
    if (p === 0 || p === 7 || z === 3 || z === 10) return [MT.cream, 1];
    if (p === 4 || z === 7) return [MT.beam, 1];
    return hashf((u / 12) | 0, n, 8) < 0.6 ? [z > 7 ? MT.glowD : MT.glow, 2] : [z > 7 ? 0x6f93b4 : MT.glass, 1];
  };
  const logs = (u, z, s) => z < 2 ? mtPick(MT.stone, (u >> 1) + z * 31, s) : z % 3 === 0 ? MT.logD : mtPick(MT.log, ((z / 3) | 0) + 9 * ((u / 17) | 0), s);
  for (let x = hx0; x < hx1; x++) for (let z = DZ; z < WZ + 2; z++) {
    const u = x - hx0, h = z - DZ, door = Math.abs(x - 40) < 5;
    let c = logs(u, h, 1), f = 1;
    if (u < 2 || x > hx1 - 3) c = MT.beam;
    else if (door) { if (h < 11) { c = Math.abs(x - 40) === 4 || h === 10 ? MT.cream : h > 4 && Math.abs(x - 40) > 0 ? MT.glow : MT.rose; f = c === MT.glow ? 2 : 1; } }
    else { const w = win(x < 40 ? u - 4 : u - 32, h, x < 40 ? 1 : 2); if (w && (x < 34 || x > 46)) [c, f] = w; }
    v.set(x, hy0, z, c, f); v.set(x, hy1 - 1, z, logs(u, h, 2));
  }
  // the two gable ends: a wide lit window under the peak, a painted panel of our own pennant stripes below
  for (const [x, o] of [[hx0, -1], [hx1 - 1, 1]]) {
    for (let y = hy0; y < hy1; y++) for (let z = DZ; z < roofZ(y) + 1; z++) {
      const h = z - DZ, u = y - cy, au = Math.abs(u + 0.5);
      let c = logs(y, h, 4), f = 1;
      if (y < hy0 + 2 || y > hy1 - 3 || h === 13) c = MT.beam;
      else if (h > 14 && h < 25 && au < 9 && z < roofZ(y) - 2) {
        const edge = h === 15 || au > 8 || z >= roofZ(y) - 3 || h === 24;
        c = edge ? MT.cream : au < 1 || Math.abs(au - 4.5) < 0.6 || h === 20 ? MT.beam : h > 20 ? MT.glowD : MT.glow; f = edge || c === MT.beam ? 1 : 2;
      } else if (h >= 3 && h <= 11 && u > -17 && u < 3) { // mural: a sunrise of stripes over peaks
        const e = u === -16 || u === 2 || h === 3 || h === 11, pk = 4 + Math.abs(((u + 40) % 8) - 4);
        c = e ? MT.cream : h <= pk ? (h === pk ? MT.snow : MT.violet) : [MT.rose, MT.tang, MT.lemon][Math.abs(((u + 18) / 4 + h / 3) | 0) % 3];
      } else if (u >= 6 && u < 15 && h >= 0 && h < 11) { // side door
        c = u === 6 || u === 14 || h === 10 ? MT.cream : h > 5 && u !== 10 ? MT.glow : MT.cyan; f = c === MT.glow ? 2 : 1;
      }
      v.set(x, y, z, c, f);
    }
    // beam ends and a lamp under the peak
    v.box(x + o, cy - 1, WZ + 13, x + o + 1, cy + 1, WZ + 15, MT.glow, 2);
  }
  // roof: fascia, then a thick cap of snow that rounds over the eaves; ridge along x, past the walls at both ends
  for (let x = hx0 - 6; x < hx1 + 6; x++) for (let y = hy0 - 4; y < 64; y++) {
    const z = Math.floor(roofZ(y)), end = Math.min(x - (hx0 - 6), hx1 + 5 - x), eave = Math.min(y - (hy0 - 4), 63 - y);
    v.box(x, y, z, x + 1, y + 1, z + 2, end === 0 || eave === 0 ? MT.beam : MT.logD);
    const lump = hashf((x / 7) | 0, (y / 6) | 0, 12) > 0.72 ? 1 : 0, th = end === 0 || eave === 0 ? 2 : 3 + (end > 2 && eave > 2 ? lump : 0);
    const ridge = Math.abs(y + 0.5 - cy) < 1;
    for (let k = 0; k < th; k++) v.set(x, y, z + 2 + k, k < th - 1 ? (eave === 0 || end === 0 ? MT.snowD : MT.snowB) : end < 2 || eave < 2 ? MT.snowB : ridge || lump ? 0xffffff : MT.snow, 2); // flag 2: the bake's contact shadow would streak every step of the slope
    if (eave === 0) { const n = hashf(x, y, 6); if (n > 0.5) v.box(x, y, z - (n > 0.82 ? 3 : 1), x + 1, y + 1, z, 0xd6ecff); }
  }
  // dormer on the run side of the roof
  v.box(48, 21, WZ, 60, 34, WZ + 10, (x, y, z) => y === 21 && x > 49 && x < 58 && z > WZ + 2 && z < WZ + 8 ? (x === 53 ? MT.beam : MT.glow) : MT.log[0]);
  for (let k = 0; k < 8; k++) v.box(46 + k, 19, WZ + 9 + (k >> 1), 62 - k, 36, WZ + 11 + (k >> 1), k < 1 ? MT.snowD : MT.snow, 3);
  // stone chimney with a snow cap
  v.box(24, 46, WZ + 4, 32, 54, 45, (x, y, z) => mtPick(MT.stone, ((x + (z & 2)) >> 2) + (y >> 2) * 7 + (z >> 1) * 31, 9));
  v.box(23, 45, 43, 33, 55, 45, MT.stone[1]); v.box(24, 46, 45, 32, 54, 46, MT.snow, 3); v.box(26, 48, 45, 30, 52, 46, MT.ink);
  // railing: posts, two rails, snow on the top one, bulbs strung along it and a banner in our colours on the run side
  const rail = (x, y, u, end) => {
    const post = u % 10 === 0 || end;
    v.box(x, y, DZ, x + 1, y + 1, DZ + (post ? 7 : 1), post ? MT.beam : MT.logD);
    v.set(x, y, DZ + 3, MT.log[0]); v.set(x, y, DZ + 5, post ? MT.beam : MT.log[2]); v.set(x, y, DZ + 6, MT.snow);
    if (u % 10 === 5) v.set(x, y, DZ + 4, MT.glow, 2);
  };
  for (let x = 0; x < W; x++) if (x < 35 || x > 45) rail(x, 0, x, x === 34 || x === 46 || x === W - 1);
  for (let y = 1; y < D; y++) { rail(0, y, y, y === D - 1); rail(W - 1, y, y, y === D - 1); }
  const ban = (x, y, u) => { const c = [MT.tang, MT.lemon, MT.cyan][((u / 5) | 0) % 3]; v.box(x, y, DZ - 3, x + 1, y + 1, DZ + 3, (a, b, z) => z === DZ + 2 ? MT.cream : c); };
  for (let k = 0; k < 22; k++) { ban(7 + k, 0, k); ban(52 + k, 0, k); }
  for (let k = 0; k < 18; k++) { ban(0, 6 + k, k); ban(W - 1, 6 + k, k); }
  // on the deck: parasol tables, a rack of boards by the wall, barrels, and people
  for (const [x, y, c, c2] of [[8, 11, MT.tang, MT.cream], [69, 11, MT.cyan, MT.cream], [7, 56, MT.rose, MT.cream], [72, 56, MT.lemon, MT.cream]]) {
    v.box(x, y, DZ, x + 1, y + 1, DZ + 10, MT.ink); v.cyl(x + 0.5, y + 0.5, DZ + 3, DZ + 4, 3, MT.deck[2]);
    v.cyl(x + 0.5, y + 0.5, DZ + 10, DZ + 13, t => 6.4 - t * 4.2, (a, b) => ((Math.atan2(b - y, a - x) / TAU * 8 + 8.5) | 0) % 2 ? c : c2);
  }
  [MT.tang, MT.cyan, MT.lemon, MT.rose, MT.violet].forEach((c, k) => v.box(18 + k * 3, 18, DZ, 20 + k * 3, 19, DZ + 10, (x, y, z) => z % 10 === 4 ? MT.cream : c));
  for (const [x, y] of [[62, 17], [60, 14]]) v.cyl(x, y, DZ, DZ + 5, 2.4, (a, b, z) => z === DZ + 1 || z === DZ + 3 ? MT.ink : MT.log[2]);
  [[26, 5, 0], [32, 7, 1], [52, 5, 0], [58, 8, 0], [15, 6, 1], [5, 30, 3], [8, 35, 3], [6, 42, 1], [73, 29, 1], [70, 35, 3], [73, 41, 1], [40, 12, 0]].forEach(([x, y, k], i) =>
    mtStamp(v, vPerson(i + 3, i % 3 === 0, { hat: [MT.rose, MT.cyan, MT.lemon, MT.cream, MT.tang][i % 5] }), x, y, DZ, k));
  return v;
}
def('mt_lodge', { N: 48, col: [40, 32], outline: 'soft' }, () => vMtLodge());

// market stall. The camera sees the canopy and the x end under it, so the counter and goods run along both x ends
// as well as the front, and the canopy stands high enough to show them
function vMtTent(c, c2, goods, seed) {
  const v = new Vox(24, 22, 29), cD = shadeCol(c, 0.62), CZ = 16; // CZ: foot of the canopy
  v.box(3, 3, 0, 21, 20, 1, MT.under); // a dark mat, so the inside reads as inside
  for (const x of [2, 21]) for (const y of [2, 19]) v.box(x, y, 0, x + 1, y + 1, CZ + 2, MT.beam);
  v.box(11, 4, 1, 13, 20, CZ + 2, (x, y) => ((y / 3) | 0) % 2 ? cD : shadeCol(c, 0.5)); // cloth down the middle: the backdrop for both ends
  const counter = (x0, y0, x1, y1) => v.box(x0, y0, 0, x1, y1, 6, (x, y, z) => z === 5 ? MT.deck[2] : z === 4 ? MT.logD : z > 1 && z < 4 ? c : mtPick(MT.log, (x + y) >> 1, seed));
  counter(2, 2, 22, 5); counter(1, 3, 5, 20); counter(19, 3, 23, 20);
  const heap = (x, y, k) => { const g = goods[k % goods.length]; v.ell(x, y, 6, 1.9, 2.3, 2.6, (a, b, z) => hashf(a, b, z + seed) < 0.3 ? shadeCol(g, 1.18) : g); };
  for (let k = 0; k < 3; k++) { heap(3, 5.5 + k * 5.6, k); heap(21, 5.5 + k * 5.6, k + 1); heap(7 + k * 5, 3.5, k + 2); }
  // a keeper behind each end, arms up, facing out
  mtStamp(v, vPerson(seed, 1, { hat: c2 === MT.cream ? MT.lemon : c2, shirt: MT.cream }), 7, 10, 1, 3);
  mtStamp(v, vPerson(seed + 2, 0, { hat: c, shirt: MT.cream }), 14, 8, 1, 1);
  // canopy: striped and hipped, with a scalloped skirt and bulbs under it
  const stripe = (x, y) => { const dx = Math.abs(x + 0.5 - 12) / 12, dy = Math.abs(y + 0.5 - 11) / 11; return (((dx > dy ? y + 1 : x) / 4) | 0) % 2 ? c2 : c; };
  v.box(0, 0, CZ, 24, 22, CZ + 3, (x, y, z) => { if (x > 0 && x < 23 && y > 0 && y < 21) return -1; const u = x === 0 || x === 23 ? y + 1 : x; return z === CZ && u % 4 === 0 ? -1 : stripe(x, y); });
  for (let k = 0; k < 10; k++) { const z = CZ + 2 + ((k * 0.8) | 0); v.box(k, k, z, 24 - k, 22 - k, z + 2, stripe, 3); }
  // snow settled round the peak and in one corner
  v.paint((x, y, z, q, top) => top && z > CZ + 2 && Math.hypot(x - 11.5, y - 10.5) < 4.4 + hashf(x >> 1, y >> 1, seed) * 2 ? MT.snow : null);
  v.box(11, 10, CZ + 9, 12, 11, 29, MT.ink); v.box(12, 10, 26, 16, 11, 29, c2 === MT.cream ? MT.lemon : c2, 3);
  for (const x of [6, 12, 18]) v.set(x, 1, CZ - 1, MT.glow, 2);
  for (const y of [5, 10, 15]) { v.set(1, y, CZ - 1, MT.glow, 2); v.set(22, y, CZ - 1, MT.glow, 2); }
  return v;
}
def('mt_tent_r', { N: 32, col: 9, outline: 'soft' }, () => vMtTent(MT.rose, MT.cream, [0xff9a3c, 0xd23a4a, 0xffd84a], 3)); // fruit
def('mt_tent_o', { N: 32, col: 9, outline: 'soft' }, () => vMtTent(MT.tang, MT.cream, [0xd8a060, 0xf0c888, 0x9a5a30], 4)); // bakery
def('mt_tent_b', { N: 32, col: 9, outline: 'soft' }, () => vMtTent(MT.cyan, MT.cream, [0x7a5ad8, 0xe8507a, 0x3c78c8], 5)); // hats and gloves
def('mt_tent_y', { N: 32, col: 9, outline: 'soft' }, () => vMtTent(MT.violet, MT.lemon, [0xf4f0e8, 0x9ad0d8, 0xffc0d0], 6)); // wax and tune-ups

// cliff: the step up from the run to the plateau beside it. A face that drops straight towards the run can't be seen from
// this camera, so the rock climbs away from it in big blocks: each block one tone, snow on its ledges. Behind the rock the
// model is level snow in the plateau's own colour (the ground paint carries on from there: plazaLong), and it has no
// outline or shadow, which would draw its back edge. Every length starts and ends on the same outline, so set every 64 they
// join into one wall, turned along the run or across it. corner: rock on two sides (-x and -y), where a wall turns
const MT_CRAG = 64, MT_CRAG_H = 72, MT_CRAG_IN = 7; // a length, its height, and how far the rock's foot is set in from the edge of the model
const MT_PLATEAU = 0xf1f5fd;
// H: its height (a canyon wall's crags are as tall as the wall, 61_depth.js); ice: blue ice in place of rock
const MT_ROCK = [0x5a5264, 0x4c4556, 0x6b6274, 0x7c7284], MT_ICE = [0x7fb0d6, 0x6a9cc8, 0x96c4e4, 0xb0d6ee];
// bury: -1 or 1, that end (low x or high x) stands against a plateau that is already there (a wall stepping back out):
// its cut face would show raw rock through the snow, so it is the plateau's snow (61_depth draws the top in the same flat colour)
function vMtCrag(seed, corner, H, ice, bury) {
  H = H || MT_CRAG_H;
  const W = MT_CRAG + 2, D = corner ? W : 50, v = new Vox(W, D, H + 2), R = ice ? MT_ICE : MT_ROCK, crk = ice ? 0x3c5c8c : 0x342e40;
  const pts = []; // block centres, jittered off a grid
  for (let i = -1; i < 7; i++) for (let j = -1; j < 7; j++) pts.push([(i + 0.5 + (hashf(i, j, seed) - 0.5) * 0.8) * 13, (j + 0.5 + (hashf(j, i, seed + 1) - 0.5) * 0.8) * 11, hashf(i, j, seed + 2), hashf(i, j, seed + 3)]);
  const w1 = 3 + hashf(seed, 1) * 3, w2 = 2 + hashf(seed, 2) * 2, w3 = hashf(seed, 3) < 0.5 ? 2 : 3;
  const footAt = (q) => { const u = q / MT_CRAG * Math.PI; return MT_CRAG_IN + w1 * Math.sin(u * 2) + 2 * Math.sin(u * 6); };
  const capAt = (q) => { const u = q / MT_CRAG * Math.PI; return 25 + w2 * Math.sin(u * 2 * w3) + 1.5 * Math.sin(u * 10); };
  for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
    let a = 1e9, b = 1e9, P = null;
    for (const q of pts) { const d = Math.hypot(x - q[0], (y - q[1]) * 1.15); if (d < a) { b = a; a = d; P = q; } else if (d < b) b = d; }
    let fr = y - footAt(x), back = P[1] - footAt(x), cap = capAt(x);
    if (corner) { const fx = x - footAt(y); if (fx < fr) { fr = fx; cap = capAt(y); } back = Math.min(back, P[0] - footAt(y)); }
    if (fr < -1 || back < -5) continue;
    if (y > D - 4 - 3 * hashf(x >> 2, seed, 9)) continue; // a ragged back edge
    if (fr > cap) { // the plateau: a bright rolled lip, then level snow
      const h = H - (fr < cap + 2 ? 1 : 0);
      v.box(x, y, h - (fr < cap + 4 ? 6 : 1), x + 1, y + 1, h, MT_PLATEAU, 2); // unshaded: a darker underside would draw the back edge on the plateau
      v.set(x, y, h - 1, fr < cap + 4 ? MT.snow : MT_PLATEAU, 2);
      continue;
    }
    const crack = b - a < 0.9, tone = R[(P[3] * 4) | 0], h = Math.round(clamp(H * (0.3 + 0.024 * back + (P[2] - 0.5) * 0.45), 3, H - 3)) - (crack ? 3 : 0); // tall jagged pillars, each block its own height
    if (bury && (bury < 0 ? x < 2 : x > W - 3) && fr > 2) { v.box(x, y, 0, x + 1, y + 1, H, MT_PLATEAU, 2); continue; }
    v.box(x, y, 0, x + 1, y + 1, h, (i, j, z) => (z + ((x / 5) | 0)) % 9 === 0 ? shadeCol(tone, 0.84) : tone);
    if (fr > cap - 2.5) v.box(x, y, h, x + 1, y + 1, H - 2, MT.snowD, 3); // the snow's blue underside over the rock
    else if (!crack && P[2] > 0.74) { v.set(x, y, h - 2, MT.snowD, 3); v.set(x, y, h - 1, MT.snowB, 3); }
    else v.set(x, y, h - 1, fr < 0.5 ? MT.ink : crack ? crk : shadeCol(tone, 1.12));
  }
  return v;
}
for (let k = 0; k < 3; k++) for (const b of [0, -1, 1]) def('mt_crag' + k + (b ? (b < 0 ? '_bl' : '_bh') : ''), { N: 48, col: [33, 24], outline: false, shadow: false }, () => vMtCrag(11 + k * 7, false, 0, false, b));
def('mt_crag_turn', { N: 48, col: [33, 33], outline: false, shadow: false }, () => vMtCrag(40, true));
