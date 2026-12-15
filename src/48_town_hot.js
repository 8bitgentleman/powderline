// ==== 48_town_hot.js ====
// Hot Spring Terraces (town piece `hot`, rule: levels). Our own version of an idea from the ice-coast board (tile 3):
// steaming mineral pools stepped down the slope. Ideas only: the layout, models and colours are Powderline's.
//
// As the player meets it: a bathhouse either side of the door, then the run splits across its width.
//   * Left two-thirds, the pool line (low): four terraces, each ending in a partial cliff (D@-400,84) you huck off
//     (22, 26 rolled, 28, then a 40 big step). On every terrace two coloured pools sit back from the lip, the channel
//     between them changes side each step, and a gold travertine rim rail curls round each pool's side toward the lip:
//     grind the rim, pop off the end into the drop. Steam plumes stand over the pools and hide the line behind them.
//   * Right strip (lat 104..176), the boardwalk (high): the ride-around side of every cliff, so it never drops a step;
//     it is planked (fast: lane boost), fenced by a curved wooden handrail you can grind, with a small timber kicker
//     before each step, and it ends on a timber K2 over the last (boardwalk) pool: an ~85 unit gap.
//   * Bottom: a wide lagoon on the left with a long rim rail, the bathhouse on the right.
// Play rule in the engine: the pools are room `lanes` with a negative boost (47_rooms.js roomRider: f = 1 + boost*DT,
// so -0.55 bleeds speed while you are on the water and on the ground; in the air you skim over). The water is painted
// as ovals (room `paint`), the slow lanes are three stacked rectangles per pool, inside the painted water. The cliffs are
// D partial drops, so the boardwalk is the higher layer for ~300 units after every step.
// Models (new): tn_hot_bath (bathhouse), tn_hot_hut_a/b (changing huts), tn_hot_basin_a/b (stepped travertine pools
// with soakers, the off-piste edge), tn_hot_steam_a/b/c (voxel steam plumes, not solid), tn_hot_lamp (boardwalk lamp).
// Surprising: steam plumes are objs ON the piste with col 0 (no hit), no outline, no shadow, all leaning one way
// (TN_HOT_WIND). They were tried at dusk: the warm ambient turns them pink and they read as rocks, so the piece runs by day.
// The pro bot takes the boardwalk handrail (the high line); nothing forces the pool line yet.

const TN_HOT_TRAV = [0xf2e4c6, 0xe6d4b2, 0xf8eed8], TN_HOT_OCH = [0xd8964a, 0xc8843a, 0xe6a85c];
const TN_HOT_WATER = [[0x1e90a6, 0x34c2c2, 0x8ae6da], [0x2a78c8, 0x46a8e0, 0x9ad8f0], [0x2aa88a, 0x56d0a8, 0xb2eec8]];
const TN_HOT_CEDAR = [0xb0744a, 0xa06640, 0xbc8256], TN_HOT_TILE = [0x3a6a7a, 0x335f6e, 0x427684];
const TN_HOT_WALKC = [0xc29c76, 0xb48c68, 0xceaa86];
const TN_HOT_STEAM = [0xf0f4fe, 0xe2eafa, 0xd2dcf2]; // cool, so they part from the warm dusk snow

// ---------- models ----------
// a thick snow cap on a sloped roof: tiles, then snow, a blue shaded rim at the eaves, icicles under them
function tnHotRoof(v, x0, x1, y0, y1, rz, tile) {
  for (let y = y0; y < y1; y++) {
    const z = Math.floor(rz(y)), t = tile[((y >> 1) * 7) % 3], eave = y === y0 || y === y1 - 1;
    for (let x = x0; x < x1; x++) {
      v.set(x, y, z - 1, t); v.set(x, y, z, t);
      const lip = x === x0 || x === x1 - 1;
      v.set(x, y, z + 1, eave || lip ? MT.snowB : MT.snow, 3);
      if (!eave && !lip) v.set(x, y, z + 2, hashf(x >> 2, y >> 2, 3) < 0.2 ? MT.snowB : MT.snow, 3);
      if (eave && x % 3 === 1 && hashf(x, y, 5) < 0.7) { v.set(x, y, z - 2, 0xcfe6f6); if (hashf(x, y, 6) < 0.5) v.set(x, y, z - 3, 0xe6f4fc); }
    }
  }
}
// puffs of steam: clusters of blobs up a column that leans and spreads as it rises, a tone per blob (never per voxel),
// flat-lit (flag 3) so it stays white instead of shading to stone; gaps between some puffs so you see through it
// one puff: an ellipsoid whose outer shell is a checker (ordered dither, pixel-art see-through) and whose top catches light
function tnHotBlob(v, cx, cy, cz, rx, ry, rz, c) {
  for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz, d = dx * dx + dy * dy + dz * dz;
    if (d > 1 || (d > 0.62 && (x + y + z) & 1)) continue;
    v.set(x, y, z, dz > 0.35 && d < 0.8 ? 0xfdfeff : c, 3);
  }
}
function tnHotPuffs(v, cx, cy, z0, n, r0, seed, step) {
  const rnd = mulberry32(seed);
  let x = cx, y = cy, z = z0;
  for (let k = 0; k < n; k++) {
    const r = r0 * (0.7 + 0.6 * k / n) + rnd() * 1.2, m = k < 1 ? 1 : 2 + ((rnd() * 2.4) | 0);
    for (let j = 0; j < m; j++) {
      if (k > 1 && rnd() < 0.18) continue;
      const a = rnd() * TAU, o = j ? r * (0.9 + rnd() * 0.6) : 0, c = TN_HOT_STEAM[j === 0 && k === n - 1 ? 0 : ((rnd() * 3) | 0)];
      const px = x + Math.cos(a) * o, py = y + Math.sin(a) * o * 0.8, rr = r * (j ? 0.45 + rnd() * 0.25 : 0.85);
      tnHotBlob(v, px, py, z + rr * 0.6, rr, rr * 0.9, rr * 0.6, c);
    }
    x += (0.5 + rnd() * 0.5) * r0 * 0.8; y += (rnd() - 0.5) * r0 * 0.4; z += r * (step || 0.5) + 1;
  }
}
function vTnHotSteam(k) {
  const S = [[66, 44, 50], [80, 52, 62], [50, 36, 38]][k], v = new Vox(S[0], S[1], S[2]);
  tnHotPuffs(v, S[0] * 0.2, S[1] / 2, 0, [7, 8, 5][k], [5.6, 6.6, 4.6][k], 31 + k * 7);
  // low wisps off the water round the column, drifting downhill (+x), with gaps between: the pool shows through
  const rnd = mulberry32(50 + k);
  for (let j = 0; j < 5; j++) {
    const a = j / 5 * TAU + rnd(), d = S[0] * (0.22 + rnd() * 0.12), r = 2.2 + rnd() * 1.8;
    tnHotBlob(v, S[0] * 0.22 + Math.cos(a) * d * 0.7, S[1] / 2 + Math.sin(a) * d * 0.8, 2 + rnd() * 4, r, r * 0.8, r * 0.6, TN_HOT_STEAM[(j % 2) + 1]);
  }
  return v;
}
// the bathhouse: cedar planks on a stone foot, a veranda with a striped curtain at the door, a tiled roof under a thick
// cap, lit lattice windows, a stone stack that breathes steam, and both gable ends lit
function vTnHotBath() {
  const W = 62, D = 46, v = new Vox(W, D, 52), WZ = 18; // WZ: wall top
  const wx0 = 5, wx1 = W - 5, wy0 = 12, wy1 = D - 4, cy = (wy0 + wy1) / 2;
  // stone foot, a step out front
  v.box(wx0 - 2, wy0 - 8, 0, wx1 + 2, wy1 + 2, 3, (x, y, z) => mtPick(MT.stone, (x >> 2) + (y >> 2) * 7 + z * 13, 4));
  // veranda deck
  v.box(wx0, wy0 - 8, 3, wx1, wy0, 4, (x) => x % 6 === 0 ? MT.beam : mtPick(MT.deck, x >> 1, 6));
  // walls: vertical cedar planks, a dark post every 12, lattice windows lit warm
  const win = (u, z) => { const p = ((u - 3) % 12 + 12) % 12; if (p < 1 || p > 7 || z < 7 || z > 14) return null; if (p === 1 || p === 7 || z === 7 || z === 14) return [MT.beam, 1]; return (p === 4 || z === 10 || z === 11 && p % 2) ? [0x7a4a2a, 1] : [z > 11 ? MT.glowD : MT.glow, 2]; };
  for (let z = 3; z < WZ; z++) {
    for (let x = wx0; x < wx1; x++) for (const y of [wy0, wy1 - 1]) {
      const u = x - wx0, post = u % 12 === 0 || x === wx1 - 1, door = y === wy0 && Math.abs(x - W / 2) < 5;
      let c = post ? MT.beam : mtPick(TN_HOT_CEDAR, x >> 1, y), f = 1;
      if (door && !post) { c = z < 15 ? (z > 8 ? [TN.lemon, TN.rose, MT.cream, TN.cyan][((x - W / 2 + 8) >> 1) % 4] : 0x4a2d1e) : MT.beam; }
      else if (!post && u > 2) { const w = win(u, z); if (w && !(y === wy0 && Math.abs(x - W / 2) < 8)) [c, f] = w; }
      v.set(x, y, z, c, f);
    }
    for (let y = wy0; y < wy1; y++) for (const x of [wx0, wx1 - 1]) {
      const u = y - wy0, post = u % 10 === 0 || y === wy1 - 1;
      let c = post ? MT.beam : mtPick(TN_HOT_CEDAR, y >> 1, x), f = 1;
      if (!post) { const p = u % 10; if (p > 2 && p < 8 && z > 6 && z < 14) { c = p === 3 || p === 7 || z === 7 || z === 13 ? MT.beam : z === 10 ? 0x7a4a2a : MT.glow; f = c === MT.glow ? 2 : 1; } }
      v.set(x, y, z, c, f);
    }
  }
  v.box(wx0 + 1, wy0 + 1, 3, wx1 - 1, wy1 - 1, WZ, 0x5a3a28); // the dark inside, so gaps never show sky
  // veranda posts and a striped curtain hung from its beam
  for (let x = wx0; x < wx1; x += 10) v.box(x, wy0 - 8, 4, x + 1, wy0 - 7, WZ, MT.beam);
  v.box(wx0, wy0 - 8, WZ - 1, wx1, wy0 - 7, WZ, MT.beam);
  for (let x = wx0 + 2; x < wx1 - 2; x++) if (Math.abs(x - W / 2) > 6) v.set(x, wy0 - 8, WZ - 2, [TN.lemon, TN.rose, MT.cream, TN.cyan][(x >> 2) % 4]);
  for (const x of [wx0 + 4, wx1 - 5]) { v.set(x, wy0 - 7, WZ - 3, MT.glow, 2); v.set(x, wy0 - 7, WZ - 4, MT.glowD, 2); }
  // gable roof, ridge along x, eaves out over the veranda
  const rz = (y) => WZ + 1 + (cy - Math.abs(y + 0.5 - cy) - (wy0 - 9)) * 0.62;
  // gable ends: planks up under the roof, a round lit window, a lantern
  for (const x of [wx0, wx1 - 1]) for (let y = wy0; y < wy1; y++) for (let z = WZ; z < rz(y) - 1; z++) {
    const d = Math.hypot(y + 0.5 - cy, z + 0.5 - (WZ + 6)), c = d < 2.6 ? MT.glow : d < 3.6 ? MT.beam : mtPick(TN_HOT_CEDAR, z >> 1, x + 9);
    v.set(x, y, z, c, d < 2.6 ? 2 : 1);
  }
  for (let y = wy0; y < wy1; y++) for (let x = wx0 + 1; x < wx1 - 1; x++) for (let z = WZ; z < rz(y) - 1; z++) v.set(x, y, z, 0x5a3a28);
  tnHotRoof(v, 1, W - 1, wy0 - 10, wy1 + 3, rz, TN_HOT_TILE);
  // stone stack with steam on top
  const sx = wx1 - 14, sy = wy0 + 12, top = Math.floor(rz(sy)) + 8;
  v.box(sx, sy, WZ, sx + 6, sy + 6, top, (x, y, z) => mtPick(MT.stone, (z >> 1) + (x + y) * 3, 8));
  v.box(sx, sy, top, sx + 6, sy + 6, top + 1, MT.snow, 3);
  tnHotPuffs(v, sx + 3, sy + 3, top + 1, 4, 4, 77, 0.6);
  return v;
}
// a changing hut: vertical planks, a striped curtain for a door, a shed roof under a thick cap, a little lamp
function vTnHotHut(k) {
  const W = 18, D = 16, v = new Vox(W, D, 24), st = k ? [TN.rose, MT.cream] : [TN.cyan, TN.lemon];
  const rz = (y) => 13 + (D - y) * 0.42;
  v.box(1, 2, 0, W - 1, D - 1, 1, (x) => mtPick(MT.deck, x >> 1, 2));
  for (let x = 2; x < W - 2; x++) for (let y = 3; y < D - 2; y++) for (let z = 1; z < rz(y); z++) {
    const edge = x === 2 || x === W - 3 || y === 3 || y === D - 3; if (!edge) { v.set(x, y, z, 0x4a2d1e); continue; }
    let c = (x === 2 || x === W - 3) && (y === 3 || y === D - 3) ? MT.beam : mtPick(TN_HOT_CEDAR, y === 3 || y === D - 3 ? x >> 1 : (y >> 1) + 5, k + 3);
    if (y === 3 && x > 5 && x < 12 && z < 11) c = z === 10 ? MT.beam : st[(x >> 1) & 1];
    v.set(x, y, z, c);
  }
  v.set(13, 2, 9, MT.glow, 2); v.set(13, 2, 10, MT.glowD, 2); v.set(13, 2, 11, MT.beam);
  tnHotRoof(v, 1, W - 1, 1, D, rz, k ? TN_HOT_TILE : [0x8a4a32, 0x7c4230, 0x9a563a]);
  // a towel over the rail out front
  v.box(3, 1, 4, 6, 2, 7, k ? TN.lemon : TN.rose);
  return v;
}
// stepped travertine pools: three dishes down a mound, ochre rims, coloured water, overflow stains down the sides,
// soakers with towels on the rims, a wisp of steam off the top pool
function vTnHotBasin(k) {
  const W = 50, D = 44, v = new Vox(W, D, 30), rnd = mulberry32(40 + k);
  const P = k ? [[14, 26, 9, 11, 13, 1], [28, 16, 10, 10, 8, 0], [38, 30, 9, 10, 3, 2]] : [[13, 18, 10, 11, 13, 0], [27, 28, 10, 11, 8, 2], [39, 17, 9, 10, 3, 1]];
  for (const [cx, cy, rx, ry, z, w] of P) {
    // the mound under the dish: rings of travertine, a tone per ring
    for (let zz = 0; zz <= z; zz++) {
      const g = 1 + (z - zz) * 0.12;
      for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot((x + 0.5 - cx) / (rx * g), (y + 0.5 - cy) / (ry * g)); if (d > 1) continue;
        const sec = Math.floor((Math.atan2(y - cy, x - cx) + Math.PI) / TAU * 14), stain = hashf(sec, w, 11 + k) < 0.35 && d > 0.8;
        v.set(x, y, zz, stain ? mtPick(TN_HOT_OCH, sec + zz, 3) : mtPick(TN_HOT_TRAV, zz + sec * 5, 1));
      }
    }
    // the rim and the water
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (d > 1) continue;
      if (d > 0.8) { v.set(x, y, z + 1, d > 0.92 ? TN_HOT_OCH[(Math.floor(Math.atan2(y - cy, x - cx) * 3) & 1) * 2] : TN.lemon); continue; }
      v.set(x, y, z, TN_HOT_WATER[w][d < 0.45 ? 0 : d < 0.68 ? 1 : 2], 3);
    }
    // soakers: a head and shoulders above the water, a towel on the rim beside them
    for (let q = 0; q < 2; q++) {
      const a = rnd() * TAU, hx = Math.round(cx + Math.cos(a) * rx * 0.62), hy = Math.round(cy + Math.sin(a) * ry * 0.62);
      v.box(hx - 1, hy - 1, z + 1, hx + 2, hy + 1, z + 2, SKINS[(k + q) % SKINS.length]);
      v.box(hx, hy - 1, z + 2, hx + 2, hy + 1, z + 4, SKINS[(k + q) % SKINS.length]); v.box(hx, hy - 1, z + 4, hx + 2, hy + 1, z + 5, HAIRS[(q * 3 + k) % HAIRS.length]);
      const tx = Math.round(cx + Math.cos(a) * rx * 0.98), ty = Math.round(cy + Math.sin(a) * ry * 0.98);
      v.box(tx - 1, ty - 1, z + 2, tx + 2, ty + 1, z + 3, [TN.rose, TN.lemon, TN.cyan][(q + w) % 3]);
    }
  }
  tnHotPuffs(v, P[0][0], P[0][1], P[0][4] + 2, 3, 4.5, 90 + k, 0.7);
  // snow drifts round the foot
  v.paint((x, y, z, c, top) => top && z < 2 && hashf(x >> 1, y >> 1, 4) < 0.4 ? MT.snow : null);
  return v;
}
// a boardwalk lamp: post, arm, a paper lantern lit warm, a snow cap
function vTnHotLamp() {
  const v = new Vox(7, 5, 24);
  v.box(1, 2, 0, 3, 4, 2, (x, y, z) => mtPick(MT.stone, z, 2));
  v.box(1, 2, 2, 2, 3, 21, MT.beam); v.box(1, 2, 21, 6, 3, 22, MT.beam);
  v.box(3, 1, 13, 7, 4, 19, (x, y, z) => z === 13 || z === 18 ? MT.ink : z % 2 ? MT.glow : MT.glowD, 2);
  v.box(3, 1, 19, 7, 4, 20, MT.ink); v.box(3, 1, 20, 7, 4, 21, MT.snow, 3); v.box(1, 2, 22, 6, 3, 23, MT.snow, 3);
  return v;
}
def('tn_hot_bath', { N: 48, col: [30, 22], outline: 'soft' }, () => vTnHotBath());
def('tn_hot_hut_a', { N: 32, col: 8, outline: 'soft' }, () => vTnHotHut(0));
def('tn_hot_hut_b', { N: 32, col: 8, outline: 'soft' }, () => vTnHotHut(1));
def('tn_hot_basin_a', { N: 48, col: 20, outline: 'soft' }, () => vTnHotBasin(0));
def('tn_hot_basin_b', { N: 48, col: 20, outline: 'soft' }, () => vTnHotBasin(1));
for (let k = 0; k < 3; k++) def('tn_hot_steam_' + 'abc'[k], { N: 24, col: 0, outline: false, shadow: false }, () => vTnHotSteam(k));
def('tn_hot_lamp', { N: 16, col: 1.5 }, () => vTnHotLamp());

// ---------- the room ----------
const TN_HOT_WIND = -2.2; // every plume leans the same way: a breeze across the slope, toward the boardwalk and down
const TN_HOT_HW = 180, TN_HOT_EDGES = [[560, 22, ''], [1000, 26, ':40'], [1440, 28, ''], [1900, 40, '']];
// pools: [ds0, ds1, lat0, lat1, water]. Two per terrace, back from the lip, the channel between them changing side
const TN_HOT_POOLS = [
  [380, 528, -160, -72, 0], [290, 430, -20, 62, 1],
  [700, 850, -172, -110, 1], [770, 962, -48, 40, 0],
  [1150, 1408, -152, -66, 2], [1230, 1400, 2, 78, 0],
  [1520, 1610, -172, -124, 2], [1560, 1700, 22, 86, 1], [1660, 1872, -140, -30, 0],
  [150, 250, -150, -96, 2], [650, 720, -82, -26, 2], [1070, 1130, -168, -116, 1], [1980, 2050, 20, 78, 1],
  [180, 262, 30, 96, 0], [612, 700, 44, 98, 2], [1062, 1146, 34, 96, 2], [1762, 1858, 40, 98, 2],
  [2130, 2330, -166, -36, 0], [2082, 2166, 118, 182, 1],
];
const TN_HOT_WALK = [122, 178, 110, 2068]; // boardwalk lat0, lat1, ds0, ds1
function tnHotPool(p, ds, lat) { // -> the pool's wobbly distance: < 1 inside
  const dc = (p[0] + p[1]) / 2, lc = (p[2] + p[3]) / 2, a = Math.atan2(ds - dc, lat - lc);
  return Math.hypot((ds - dc) / ((p[1] - p[0]) / 2), (lat - lc) / ((p[3] - p[2]) / 2)) * (1 + 0.06 * Math.sin(a * 3 + p[0]) + 0.04 * Math.sin(a * 5 + p[2]));
}
function tnHotPaint(ds, lat, cs) {
  const qd = Math.floor(ds / 2) * 2 + 1, ql = Math.floor(lat / 2) * 2 + 1; // 2-unit blocks: pixel art edges
  const W = TN_HOT_WALK;
  if (lat >= W[0] && lat <= W[1] && ds > W[2] && ds < W[3]) {
    // planks across the walk, a dark gap between, stringers at both sides; snow swept into drifts on them
    const pl = Math.floor(ds / 5), c = lat < W[0] + 3 || lat > W[1] - 3 ? [74, 45, 30] : ds % 5 < 1 ? [120, 84, 60] : ((d) => [(d >> 16) & 255, (d >> 8) & 255, d & 255])(mtPick(TN_HOT_WALKC, pl, 9));
    const dr = vnoise(qd * 0.04, ql * 0.1, 12), ed = Math.min(lat - W[0], W[1] - lat);
    if (ed > 3 && dr > 0.5 + ed * 0.02) { cs[0] = 240; cs[1] = 244; cs[2] = 252; return; }
    cs[0] = c[0]; cs[1] = c[1]; cs[2] = c[2]; return;
  }
  for (const p of TN_HOT_POOLS) {
    const e = tnHotPool(p, qd, ql);
    if (e < 1.12) {
      const w = TN_HOT_WATER[p[4]], h = hashf(Math.floor(qd / 6), Math.floor((ql + 999) / 6), 21);
      let c;
      if (e < 0.5) c = w[0]; else if (e < 0.74) c = w[1]; else if (e < 0.84) c = w[2];
      else if (e < 0.91) c = TN.lemon; else if (e < 1) c = TN_HOT_OCH[0]; else if (h < 0.55) c = TN_HOT_TRAV[1]; else return;
      // ripples: a lighter dash here and there on the water
      if (e < 0.84 && (Math.floor(qd / 2) + Math.floor(ql / 8)) % 7 === 0 && hashf(Math.floor(qd / 2), Math.floor(ql / 8), 2) < 0.5) c = w[2];
      cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return;
    }
    // travertine overflow: ochre and lemon streaks from the pool's lower rim toward the lip
    const dc = (p[0] + p[1]) / 2, lc = (p[2] + p[3]) / 2, rl = (p[3] - p[2]) / 2;
    if (ds > dc && ds < p[1] + 70 && Math.abs(lat - lc) < rl * 0.8) {
      const col = Math.floor((ql + 999) / 2), t = (ds - p[1]) / 70;
      if (hashf(col, p[0], 5) < 0.3 && t < hashf(col, p[0], 6) * 0.45) { const c = t < 0.12 ? TN.lemon : TN_HOT_TRAV[(col & 1) * 2]; cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return; }
    }
  }
  // the terrace floor between the pools: little travertine ridges, scalloped across the slope, a lemon tint just
  // above each (the water stood there)
  if (lat < 100 && ds > 120 && ds < 2380) {
    const y = qd + 7 * Math.sin(ql * 0.09 + Math.floor(qd / 44)) + 3 * Math.sin(ql * 0.23), m = ((y % 44) + 44) % 44;
    if (m < 2) { cs[0] = cs[0] * 0.55 + 0xe0 * 0.45; cs[1] = cs[1] * 0.55 + 0xa8 * 0.45; cs[2] = cs[2] * 0.55 + 0x6a * 0.45; }
    else if (m > 38) { cs[0] = cs[0] * 0.8 + 0xff * 0.2; cs[1] = cs[1] * 0.8 + 0xe8 * 0.2; cs[2] = cs[2] * 0.8 + 0xa0 * 0.2; }
  }
  // rimstone at each terrace lip: scalloped cream travertine with an ochre line along its top, over the cliff span
  for (const [E] of TN_HOT_EDGES) {
    if (lat > 100 || ds < E - 46 || ds > E + 20) continue;
    const top = E - 18 - 14 * Math.abs(Math.sin(ql * 0.055 + E)) - 6 * hashf(Math.floor(ql / 8), E, 3);
    if (qd < top - 3 || qd > E + 2) continue;
    const c = qd < top ? TN_HOT_OCH[0] : qd < top + 3 ? TN.lemon : mtPick(TN_HOT_TRAV, Math.floor(ql / 6) + Math.floor(qd / 6) * 7, 2);
    cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return;
  }
}
function tnHotBuild() {
  const hw = TN_HOT_HW, rnd = mulberry32(83), objs = [];
  const put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const R = 0, L = Math.PI; // right side faces the run at rot 0, left side at pi
  // steam over the pools: the bigger the pool the more plumes, off-centre so the water shows round them
  for (const p of TN_HOT_POOLS) {
    const area = (p[1] - p[0]) * (p[3] - p[2]), n = area > 15000 ? 3 : area > 9000 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const ds = lerp(p[0], p[1], 0.25 + 0.5 * (k + rnd() * 0.6) / n), lat = lerp(p[2], p[3], 0.25 + rnd() * 0.5);
      put('tn_hot_steam_' + 'abc'[(k + p[0]) % 3], ds, lat, TN_HOT_WIND + (rnd() - 0.5) * 0.5);
    }
  }
  // the doorway: a bathhouse each side, huts and lamps along the boardwalk
  put('tn_hot_bath', 40, -(hw + 44), L); put('tn_hot_bath', 60, hw + 44, R);
  for (let d = 160; d < 2060; d += 64) put('tn_hot_lamp', d, hw + 4, R);
  const huts = [230, 420, 650, 800, 1090, 1260, 1530, 1680, 1980];
  huts.forEach((d, k) => put('tn_hot_hut_' + 'ab'[k & 1], d, hw + 22 + (k % 3) * 6, R - 0.1 + (k % 2) * 0.2));
  put('tn_hot_bath', 2250, hw + 46, R);
  // the left edge: stepped basins on each terrace, away from the cliff lips
  const bas = [[170, 40], [420, 44], [760, 40], [1200, 46], [1330, 42], [1640, 40], [1780, 46], [2120, 44], [2300, 40]];
  bas.forEach(([d, o], k) => put('tn_hot_basin_' + 'ab'[k & 1], d, -(hw + o), L + (k % 3 - 1) * 0.3));
  for (const d of [300, 900, 1500, 2000]) put('tn_hot_hut_' + 'ab'[(d / 300) & 1], d, -(hw + 24), L);
  // folk on the boardwalk side, watching
  for (let k = 0; k < 26; k++) { const d = 150 + rnd() * 1900; put('fan' + ((rnd() * 6) | 0), d, hw + 10 + rnd() * 8, -Math.PI / 2 + (rnd() - 0.5)); }
  // slow water: three stacked rectangles per pool inside its painted water (e < 0.84)
  const lanes = [];
  for (const p of TN_HOT_POOLS) {
    const dc = (p[0] + p[1]) / 2, lc = (p[2] + p[3]) / 2, rd = (p[1] - p[0]) / 2, rl = (p[3] - p[2]) / 2;
    for (const [a, b] of [[0.72, 0.36], [0.55, 0.62], [0.3, 0.75]]) lanes.push({ l0: lc - rl * b, l1: lc + rl * b, ds0: dc - rd * a, ds1: dc + rd * a, boost: -0.55 });
  }
  lanes.push({ l0: TN_HOT_WALK[0] + 2, l1: TN_HOT_WALK[1], ds0: TN_HOT_WALK[2], ds1: TN_HOT_WALK[3], boost: 0.05 });
  const ev = [[0, 'g0.3']];
  for (const [d, h, rl] of TN_HOT_EDGES) ev.push([d, `D${h}${rl}@-400,100`]);
  // gold travertine rims: low (ride straight on), curling round a pool side toward the lip
  const rims = [[375, 150, '-64,-58,-60,-70,-84'], [290, 140, '-28,-34,-32,-22,-14'],
    [780, 180, '-58,-64,-62,-50,-36'], [780, 180, '50,56,52,40,28'],
    [1160, 240, '-56,-48,-44,-48,-60,-74'], [1250, 150, '-8,-14,-12,-2,8'],
    [1530, 140, '12,8,10,18,28'], [1655, 200, '-22,-16,-18,-28,-42'],
    [2120, 220, '-28,-20,-18,-24,-36,-50']];
  for (const [d, len, lats] of rims) ev.push([d, `R${len}@${lats}^2,4,4,3,2:gold`]);
  // the boardwalk: a curving wooden handrail along its inner edge, a timber kicker before each step, a K2 over the last pool
  for (const d of [140, 620, 1060, 1500]) ev.push([d, 'R300@128,134,131,126^3,6,6,4:wood']);
  for (const [d] of TN_HOT_EDGES) ev.push([d - 90, 'K1w@154']);
  ev.push([2010, 'K2w@152']);
  return {
    ev,
    room: { col: '#f2e0d6', tint: 0.4, pat: 'cord', offTint: 0.35, amb: '#fff1e6', clear: true, objs, lanes, paint: tnHotPaint,
      edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowrock1', 'snowpine'], d0: 80, rows: 3, gap: 24, skip: 0.3 }] },
  };
}
townPiece({ id: 'hot', name: 'Hot Spring Terraces', rule: 'levels', len: 2400, w: 360, tod: 'day', build: tnHotBuild,
  what: 'Huck down four terraced cliffs past slow, steaming pools and grind their gold rims, or stay high on the fast planked boardwalk that rides round every step and gaps the last pool.' });
