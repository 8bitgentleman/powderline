// ==== 48_mountain_models5_setpieces.js ====
// Pocket Peak's big set pieces (docs/courses/mountain/setpieces_plan.md, "Models"). Style and palette (MT) are
// 48_mountain_models.js's; fans and tiers are 48_mountain_models2_stands.js's; faces and pictures 48_mountain_models2_signs.js's.
//   mt_bigscreen        the jumbotron: a lit screen twice mt_screen's size hung in a steel box truss, a row of
//                       floodlights along the top truss, ballast feet in the hazard band. 116 x 36 x 104
//   mt_stiltlodge       a two-storey timber lodge up on braced stilts, a deck round it packed with fans at the rail,
//                       a stair down the left end, a pop-up canopy on the deck. 100 x 76 x 98
//   mt_spinestand       a rock spine with a grandstand on it, two stands back to back so each faces one lane:
//                       laid in the MIDDLE of the run, it splits it into two lines. 156 x 72 x 66
// The graffiti (mtGraffiti, mtGraffPaint) is ground paint: a room's wallPat 'graffiti' paints concrete and our own pieces on
// its banks and quarter-pipes (47_rooms.js roomPaint). A standing wall model was tried and dropped (2026-12-13): from our
// camera it only shows its top, so the paint is what reads (sheet: project files pocket/setpieces/I_models_ref_vs_game.png).
// Ideas only: no sign, letter or look comes from the reference games. The words are Powderline's own.

// ---------- graffiti ----------
// a 5 x 7 face for the few letters the pieces use: rows top to bottom, '#' set
const MT_FONT = {
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  D: ['###..', '#..#.', '#...#', '#...#', '#...#', '#..#.', '###..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
};
// the pieces: a word, its fill top and bottom, its highlight and the cloud round it; x: crossed out by a rival.
// The house tag and riding talk first, then the five rivals' tags in their own colours (52_rivals.js RIVALS col)
const MT_GRAFF = [
  { word: 'PWDR LN', top: 0xff8a3c, bot: 0xe8507a, hi: 0xffd84a, cloud: 0x7a5ad8 },
  { word: 'FRSH', top: 0x3cc4cc, bot: 0x2f6fb0, hi: 0xd8fbff, cloud: 0xffd84a },
  { word: 'KIKO', top: 0xffd84a, bot: 0xff8a3c, hi: 0xfff6d8, cloud: 0x7a5ad8 },
  { word: 'STOMP', top: 0xe8507a, bot: 0x7a5ad8, hi: 0xffc4dc, cloud: 0x3cc4cc },
  { word: 'SELA', top: 0x3df2ff, bot: 0x2a9ab8, hi: 0xe8fdff, cloud: 0x2a2436 },   // 5: the rivals
  { word: 'DOT', top: 0xff8ad8, bot: 0xd04aa0, hi: 0xffe4f6, cloud: 0x7a5ad8 },
  { word: 'MOZ#1', top: 0x5fe36a, bot: 0x2f9a48, hi: 0xe4ffe0, cloud: 0x2a2436 },
  { word: 'BRAM', top: 0xff3d55, bot: 0xb02040, hi: 0xffd0d6, cloud: 0xffd84a },
  { word: 'PIP', top: 0xffe14d, bot: 0xe0a020, hi: 0xfffbe0, cloud: 0x2a2436, x: 0xff3d55 }, // Bram's red line through Pip's tag
];
// one piece over a w x h field (u to the right, v up). Bubble letters: a point is in a letter when it is near one of the
// letter's set cells, so the strokes come out round and fat. Each letter leans and bobs a little. Returns a colour or -1
function mtGraffiti(p, u, v, w, h) {
  const G = MT_GRAFF[p % MT_GRAFF.length], n = G.word.length, cw = w / n, k = Math.min(cw / 6.2, h / 9);
  const li = Math.floor(u / cw);
  let best = 1e9, bestHi = 1e9, near = 1e9;
  for (let j = Math.max(0, li - 1); j <= Math.min(n - 1, li + 1); j++) {
    const F = MT_FONT[G.word[j]]; if (!F) continue; // a space
    const bob = Math.sin(j * 2.1 + p) * k * 0.35, lean = 0.1;
    const x0 = j * cw + (cw - 5 * k) / 2, y0 = (h - 7 * k) / 2 + bob;
    // undo the lean: higher rows slide right
    const lu = (u - x0 - (v - y0) * lean) / k, lv = 6.5 - (v - y0) / k; // lv: row from the top
    if (lu < -2 || lu > 7 || lv < -2 || lv > 9) continue;
    for (let r = Math.max(0, Math.floor(lv - 1.5)); r <= Math.min(6, Math.ceil(lv + 1.5)); r++) for (let c = Math.max(0, Math.floor(lu - 1.5)); c <= Math.min(4, Math.ceil(lu + 1.5)); c++) {
      if (F[r][c] !== '#') continue;
      const d = Math.hypot(lu - c, lv - r);
      if (d < best) best = d;
      const dh = Math.hypot(lu - c + 0.32, lv - r + 0.32);
      if (dh < bestHi) bestHi = dh;
    }
    near = Math.min(near, best);
  }
  const R = 0.7; // stroke radius in cells
  if (G.x && best < R + 0.55 && Math.abs(v - h * 0.5 - (u - w * 0.5) * 0.16) < k * 0.55) return Math.abs(v - h * 0.5 - (u - w * 0.5) * 0.16) < k * 0.3 ? G.x : MT.ink; // crossed out
  if (best < R) {
    if (best > R - 0.2) return MT.ink;                                   // the outline
    if (bestHi < 0.3) return 0xffffff;                                   // the shine on each blob
    if (bestHi < R - 0.25 && best > 0.35 && bestHi < best) return G.hi;  // a highlight on the upper left of each stroke
    return v > h * 0.5 ? G.top : G.bot;
  }
  if (best < R + 0.5) return best < R + 0.3 ? G.cloud : MT.ink;        // the cloud round the letters, and its outline
  // drips under the letters
  const du = Math.floor(u), dd = hashf(du, p, 71);
  if (dd < 0.12 && v < h * 0.3 && v > h * 0.3 - 2 - dd * 40) return G.bot;
  return -1;
}
// a star burst and a crown, for between pieces
function mtGraffBits(u, v, seed) {
  const a = Math.atan2(v, u), r = Math.hypot(u, v), sp = 3.2 + 1.8 * Math.cos(a * 5 + seed);
  if (r < sp) return r > sp - 0.9 ? MT.ink : MT.lemon;
  return -1;
}
const MT_CONC = [0xb6b4c0, 0xaaa8b6, 0xc2c0cc], MT_CONCD = 0x8a8898;

// ---------- the jumbotron ----------
function vMtBigArt(w, h) {
  const k = 1.5, U0 = 4, V0 = 13, seg = (a, b, c, d, r) => (u, v) => vMtSeg((u - U0) / k, (v - V0) / k, a, b, c, d) < r;
  const any = (...f) => (u, v) => f.some(q => q(u, v)), SB = 10; // SB: the scoreboard strip along the bottom
  const peaks = (u) => Math.max(26 - Math.abs(u - 70) * 0.9, 21 - Math.abs(u - 46) * 0.7, 16 - Math.abs(u - 90) * 0.5, SB + 4);
  const sky = (u, v) => {
    if (v < SB) { // scoreboard: three places, a chip and a bar each, on ink
      const row = Math.floor((v - 1) / 3), q = (v - 1) % 3;
      if (v < 1 || row > 2 || q === 2) return MT.ink;
      const c = [MT.lemon, MT.cyan, MT.rose][row];
      if (u > 3 && u < 7) return c;
      if (u > 9 && u < 9 + [56, 44, 34][row]) return mixCol(c, 0x2a2436, 0.35);
      if (u > w - 20 && u < w - 4) return (Math.floor(u) + row) % 3 ? MT.cream : MT.ink; // the times, as blips
      return MT.ink;
    }
    if (v === SB) return MT.cream;
    const p = peaks(u);
    if (v < p) return v > p - 3 - Math.abs(((u + 40) % 7) - 3.5) * 0.5 && p > SB + 6 ? 0xffffff : u > 70 || (u > 40 && u < 52) ? 0x3a2a8a : 0x5a46b8;
    const sd = Math.hypot(u - 70, v - 30);
    if (sd < 12 && !(v < 30 && Math.floor(v) % 3 === 0)) return v > 30 ? MT.lemon : MT.tang; // a striped sun behind the peak
    if (v > h - 14) return hashf(Math.floor(u), Math.floor(v), 9) < 0.05 ? 0xfff6d8 : 0x2a1f6a;
    return v > h - 24 ? 0x6a2a8a : v > h - 32 ? 0xc0407a : 0xff7a5a;
  };
  return vMtArt(w, h, sky, [
    [MT.lemon, seg(6, 8.5, 28, 11.5, 1.6)],
    [0x4a2d7a, any(seg(11, 11, 11, 13.5, 1.9), seg(11, 13.5, 17, 14.5, 2), seg(23, 12.5, 23, 14.5, 1.9), seg(23, 14.5, 18, 15, 2))],
    [MT.tang, any(seg(17.5, 15.5, 19, 18.5, 2.8), seg(17, 18.5, 8, 20.5, 1.5), seg(20, 18.5, 28, 17, 1.5))],
    [MT.cream, any(seg(6.5, 21, 6, 21, 1.6), seg(29.5, 16.5, 29.6, 16.5, 1.6))],
    [MT.rose, (u, v) => Math.hypot((u - U0) / k - 20.5, (v - V0) / k - 22) < 3],
    [MT.lemon, (u, v) => { const a = (u - U0) / k, b = (v - V0) / k; return a > 20.5 && a < 24.5 && b > 20.6 && b < 22.6; }],
    // speed lines behind the rider
    [0xffffff, (u, v) => v > 26 && v < 44 && u < 12 && (Math.floor(v) % 4 === 0) && u > 2 + hashf(Math.floor(v), 3, 5) * 6],
  ], MT.ink);
}
function vMtBigScreen() {
  const W = 116, D = 36, v = new Vox(W, D, 104), S = vMtSteel;
  const SX0 = 10, SW = W - 20, Z = 30, H = 58, Y = 8, L = 10; // the screen: from x SX0, SW wide, from z Z, H tall, leaned back L
  // two box-truss towers: four chords, a zigzag up every face, a ring every 8
  const TY = 16;
  for (const x0 of [1, W - 8]) {
    for (let z = 4; z < 98; z++) {
      for (const a of [0, 6]) for (const b of [0, 6]) v.set(x0 + a, TY + b, z, S[0]);
      const p = z % 8, q = p < 4 ? p * 1.5 : (8 - p) * 1.5;
      for (const b of [0, 6]) v.set(x0 + Math.round(q), TY + b, z, S[2]);
      for (const a of [0, 6]) v.set(x0 + a, TY + Math.round(q), z, S[2]);
      if (p === 0) { v.box(x0, TY, z, x0 + 7, TY + 1, z + 1, S[1]); v.box(x0, TY + 6, z, x0 + 7, TY + 7, z + 1, S[1]); v.box(x0, TY, z, x0 + 1, TY + 7, z + 1, S[1]); v.box(x0 + 6, TY, z, x0 + 7, TY + 7, z + 1, S[1]); }
    }
    // a back stay down to a second foot, so it is braced from behind
    for (const a of [1, 5]) { v.line(x0 + a, D - 3, 4, x0 + a, TY + 6, 60, S[1]); v.line(x0 + a, D - 2, 4, x0 + a, TY + 6, 30, S[2]); }
    // ballast feet: concrete in the hazard band, snow on top
    v.box(x0 - 1, TY - 3, 0, x0 + 8, TY + 10, 4, (x, y, z) => (((x + y + z) >> 1) & 1) ? PR_TANG : PR_INK);
    v.box(x0 - 1, TY - 3, 4, x0 + 8, TY + 10, 5, MT.snow, 3);
    v.box(x0 - 1, D - 5, 0, x0 + 8, D, 4, (x, y, z) => (((x + y + z) >> 1) & 1) ? PR_TANG : PR_INK);
    v.box(x0 - 1, D - 5, 4, x0 + 8, D, 5, MT.snow, 3);
    // a ladder up the inside face
    for (let z = 6; z < 96; z += 3) v.box(x0 + 2, TY - 1, z, x0 + 5, TY, z + 1, S[2]);
  }
  // the screen: art three deep, lit; a dark steel rim; a steel back with ribs
  const art = vMtBigArt(SW - 4, H - 4), at = (kk) => Y + Math.round(kk / (H - 1) * L);
  for (let kk = 0; kk < H; kk++) for (let x = 0; x < SW; x++) {
    const y = at(kk), e = Math.min(x, SW - 1 - x, kk, H - 1 - kk);
    v.box(SX0 + x, y + 3, Z + kk, SX0 + x + 1, y + 5, Z + kk + 1, x % 12 === 6 || kk % 14 === 0 ? S[0] : S[1]);
    if (e < 2) v.box(SX0 + x, y - 1, Z + kk, SX0 + x + 1, y + 3, Z + kk + 1, e ? MT.ink : S[1], e ? 3 : 1);
    else v.box(SX0 + x, y, Z + kk, SX0 + x + 1, y + 3, Z + kk + 1, art(SW - 3 - x, kk - 2), 2);
  }
  // the screen hangs from the towers on beams top and bottom
  for (const z of [Z - 1, Z + H]) v.box(8, at(z - Z) + 2, z - 1, W - 8, at(z - Z) + 6, z + 1, S[1]);
  // a bottom truss under it with a strip of coloured lamps along its front
  const BZ = Z - 8;
  v.box(8, Y, BZ, W - 8, Y + 6, BZ + 1, S[1]); v.box(8, Y, BZ + 5, W - 8, Y + 6, BZ + 6, S[1]);
  for (let x = 8; x < W - 8; x++) { const p = x % 6; v.set(x, Y, BZ + 1 + (p < 3 ? p : 5 - p) * 2 % 4, S[2]); v.set(x, Y + 5, BZ + 1 + (p < 3 ? p : 5 - p) * 2 % 4, S[2]); }
  for (let x = 10; x < W - 10; x++) v.set(x, Y - 1, BZ + 3, [MT.tang, MT.lemon, MT.cyan, MT.rose][(x >> 2) % 4], x % 4 < 3 ? 2 : 1);
  for (let x = 8; x < W - 8; x++) if (hashf(x >> 2, 6, 3) < 0.6) v.box(x, Y, BZ + 6, x + 1, Y + 6, BZ + 7, MT.snow, 3);
  // the top truss across both towers, snow on it, and the floodlights: big heads tipped down at the screen, lit
  const TZ = Z + H + 2, ty = at(H - 1) - 1;
  v.box(0, ty, TZ, W, ty + 8, TZ + 1, S[1]); v.box(0, ty, TZ + 7, W, ty + 8, TZ + 8, S[1]);
  v.box(0, ty, TZ, W, ty + 1, TZ + 8, (x, y, z) => { const p = x % 8, q = p < 4 ? p * 2 : (8 - p) * 2; return Math.abs(z - TZ - q) < 1 || p === 0 ? S[2] : null; });
  v.box(0, ty + 7, TZ, W, ty + 8, TZ + 8, (x, y, z) => { const p = x % 8, q = p < 4 ? p * 2 : (8 - p) * 2; return Math.abs(z - TZ - q) < 1 || p === 0 ? S[2] : null; });
  for (let x = 0; x < W; x++) v.box(x, ty, TZ + 8, x + 1, ty + 8, TZ + 9 + (x % 11 > 1 && hashf(x / 11 | 0, 5, 7) < 0.6 ? 1 : 0), MT.snow, 3);
  for (let k = 0; k < 9; k++) {
    const x = 6 + k * 13;
    v.box(x + 2, ty + 2, TZ + 8, x + 4, ty + 4, TZ + 12, MT.ink);                                  // the yoke
    v.box(x, ty - 4, TZ + 10, x + 7, ty + 3, TZ + 17, (a, b, z) => b < ty - 2 ? 0xfff6d8 : z === TZ + 16 ? MT.snow : MT.ink, 2); // the head, its lens toward the screen
    v.box(x, ty - 4, TZ + 10, x + 7, ty + 3, TZ + 17, (a, b, z) => b < ty - 2 ? null : z === TZ + 16 ? MT.snow : MT.ink);
  }
  // a pool of light from the lamps down the top of the picture
  return v;
}
def('mt_bigscreen', { N: 48, col: [58, 12], outline: 'soft' }, () => vMtBigScreen());

// ---------- the lodge on stilts ----------
function vMtStiltLodge() {
  const W = 100, D = 76, v = new Vox(W, D, 100), DZ = 40;
  const hx0 = 24, hx1 = 92, hy0 = 30, hy1 = 72, cy = 51, WZ = DZ + 26, SL = 0.82;
  const roofZ = (y) => WZ + (25 - Math.abs(y + 0.5 - cy)) * SL;
  // stilts: squared posts on stone footings, X braces in two tiers on the front, back and both ends, girts across
  const PX = [12, 28, 44, 60, 76, 92, 97], PY = [2, 26, 50, 73];
  for (const x of PX) for (const y of PY) {
    v.box(x - 1, y - 1, 0, x + 3, y + 3, 3, (a, b, z) => mtPick(MT.stone, a + b * 3 + z, 4)); v.box(x - 1, y - 1, 3, x + 3, y + 3, 4, MT.snow, 3);
    v.box(x, y, 3, x + 2, y + 2, DZ - 3, (a, b, z) => z % 9 === 0 ? MT.logD : a === x ? MT.log[2] : MT.log[0]);
  }
  const xb = (x0, y0, x1, y1) => { for (const [z0, z1] of [[4, 20], [20, DZ - 4]]) { v.line(x0, y0, z0, x1, y1, z1, MT.log[1]); v.line(x1, y1, z0, x0, y0, z1, MT.log[1]); } };
  for (let i = 0; i < PX.length - 2; i++) { xb(PX[i] + 1, 2, PX[i + 1], 2); xb(PX[i] + 1, 73, PX[i + 1], 73); }
  for (let j = 0; j < PY.length - 1; j++) { xb(98, PY[j] + 1, 98, PY[j + 1]); xb(12, PY[j] + 1, 12, PY[j + 1]); }
  for (const z of [13, 26]) { v.box(12, 2, z, 99, 4, z + 1, MT.logD); v.box(96, 2, z, 99, 75, z + 1, MT.logD); }
  // the deck: boards, a dark rim, joists showing under the front edge
  v.box(10, 0, DZ - 3, W, D, DZ, (x, y, z) => x === 10 || y === 0 || x === W - 1 || y === D - 1 || z < DZ - 1 ? MT.logD : mtPick(MT.deck, x >> 1, 6));
  for (let x = 10; x < W; x += 4) v.box(x, 0, DZ - 5, x + 1, D, DZ - 3, MT.beam);
  // banners hung down the front of the deck in our colours
  for (let x = 14; x < W - 4; x++) { const c = [MT.tang, MT.lemon, MT.cyan, MT.rose][((x - 14) / 9 | 0) % 4]; if ((x - 14) % 9 < 8) v.box(x, 0, DZ - 10, x + 1, 1, DZ - 4, (a, b, z) => z === DZ - 10 ? MT.ink : z === DZ - 5 ? MT.cream : c); }
  // the house: two storeys of logs, a band between, big lit glass upstairs (the lounge), a door and windows below
  const logs = (u, z, s) => z < 2 ? mtPick(MT.stone, (u >> 1) + z * 31, s) : z % 3 === 0 ? MT.logD : mtPick(MT.log, ((z / 3) | 0) + 9 * ((u / 17) | 0), s);
  const glaze = (u, h, n) => { // upstairs: tall panes in a frame; downstairs: small windows
    if (h >= 15 && h <= 24) { const p = ((u % 8) + 8) % 8; if (h === 15 || h === 24 || p === 0) return [MT.cream, 1]; return [h > 21 ? MT.glowD : MT.glow, 2]; }
    if (h === 13 || h === 14) return [MT.beam, 1];
    const p = ((u % 14) + 14) % 14; if (p < 3 || p > 10 || h < 4 || h > 10) return null;
    if (p === 3 || p === 10 || h === 4 || h === 10) return [MT.cream, 1];
    return hashf((u / 14) | 0, n, 8) < 0.7 ? [MT.glow, 2] : [MT.glass, 1];
  };
  for (let x = hx0; x < hx1; x++) for (let z = DZ; z < WZ + 1; z++) {
    const u = x - hx0, h = z - DZ, door = Math.abs(x - 58) < 6 && h < 12;
    let c = logs(u, h, 1), f = 1;
    if (u < 2 || x > hx1 - 3) c = MT.beam;
    else if (door) { c = Math.abs(x - 58) === 5 || h === 11 ? MT.cream : h > 4 ? MT.glow : MT.rose; f = c === MT.glow ? 2 : 1; }
    else { const g = glaze(u - 2, h, 1); if (g) [c, f] = g; }
    v.set(x, hy0, z, c, f); v.set(x, hy1 - 1, z, logs(u, h, 2));
  }
  for (const x of [hx0, hx1 - 1]) for (let y = hy0; y < hy1; y++) for (let z = DZ; z < roofZ(y) + 1; z++) {
    const h = z - DZ, u = y - hy0;
    let c = logs(y, h, 4), f = 1;
    if (y < hy0 + 2 || y > hy1 - 3) c = MT.beam;
    else if (h > 27 && z < roofZ(y) - 3 && Math.abs(y + 0.5 - cy) < 8) { const e = h === 28 || z >= roofZ(y) - 4 || Math.abs(y + 0.5 - cy) > 7; c = e ? MT.cream : Math.abs(y + 0.5 - cy) < 1 ? MT.beam : MT.glow; f = e || c === MT.beam ? 1 : 2; }
    else { const g = glaze(u - 3, h, x); if (g) [c, f] = g; }
    v.set(x, y, z, c, f);
  }
  // the floor between the storeys shows as a balcony ledge round the upstairs on the front, with a rail
  v.box(hx0 - 2, hy0 - 4, DZ + 13, hx1 + 2, hy0, DZ + 15, MT.logD);
  for (let x = hx0 - 2; x < hx1 + 2; x++) { v.set(x, hy0 - 4, DZ + 17, MT.log[2]); v.set(x, hy0 - 4, DZ + 18, MT.snow, 3); if (x % 6 === 0) v.box(x, hy0 - 4, DZ + 15, x + 1, hy0 - 3, DZ + 18, MT.beam); }
  // roof: fascia and a thick snow cap, ridge along x, past the walls at both ends
  for (let x = hx0 - 6; x < hx1 + 6; x++) for (let y = hy0 - 5; y < hy1 + 4 && y < D; y++) {
    const z = Math.floor(roofZ(y)), end = Math.min(x - (hx0 - 6), hx1 + 5 - x), eave = Math.min(y - (hy0 - 5), Math.min(hy1 + 3, D - 1) - y);
    v.box(x, y, z, x + 1, y + 1, z + 2, end === 0 || eave === 0 ? MT.beam : MT.logD);
    const lump = hashf((x / 7) | 0, (y / 6) | 0, 14) > 0.72 ? 1 : 0, th = end === 0 || eave === 0 ? 2 : 3 + (end > 2 && eave > 2 ? lump : 0);
    for (let k = 0; k < th; k++) v.set(x, y, z + 2 + k, k < th - 1 ? (eave === 0 || end === 0 ? MT.snowD : MT.snowB) : end < 2 || eave < 2 ? MT.snowB : lump || Math.abs(y + 0.5 - cy) < 1 ? 0xffffff : MT.snow, 2);
    if (eave === 0 && y < cy) { const n = hashf(x, y, 6); if (n > 0.5) v.box(x, y, z - (n > 0.82 ? 3 : 1), x + 1, y + 1, z, 0xd6ecff); if (x % 5 === 2) v.set(x, y, z - 1, MT.glow, 2); }
  }
  // a lit sign over the door: our peak and moon on violet
  const sign = vMtArt(26, 9, () => MT.violet, [[MT.cream, vMtMove(vMtPeak, 9, 4.5, 0.42)], [MT.lemon, (u, w) => Math.hypot(u - 19, w - 5) < 3 && Math.hypot(u - 20.4, w - 6) > 2.4]], MT.ink);
  v.box(45, hy0 - 2, DZ + 19, 71, hy0 - 1, DZ + 28, (x, y, z) => sign(70 - x, z - DZ - 19), 2);
  // stone chimney with a snow cap
  v.box(34, 56, WZ + 6, 42, 64, 96, (x, y, z) => mtPick(MT.stone, ((x + (z & 2)) >> 2) + (y >> 2) * 7 + (z >> 1) * 31, 9));
  v.box(33, 55, 94, 43, 65, 96, MT.stone[1]); v.box(34, 56, 96, 42, 64, 97, MT.snow, 3); v.box(36, 58, 96, 40, 62, 97, MT.ink);
  // deck rail: posts, two rails, snow on top, bulbs
  const rail = (x, y, u, end) => {
    const post = u % 8 === 0 || end;
    v.box(x, y, DZ, x + 1, y + 1, DZ + (post ? 7 : 1), post ? MT.beam : MT.logD);
    v.set(x, y, DZ + 3, MT.log[0]); v.set(x, y, DZ + 5, post ? MT.beam : MT.log[2]); v.set(x, y, DZ + 6, MT.snow, 3);
    if (u % 8 === 4) v.set(x, y, DZ + 4, MT.glow, 2);
  };
  for (let x = 10; x < W; x++) rail(x, 0, x, x === W - 1);
  for (let y = 1; y < D; y++) { rail(W - 1, y, y, y === D - 1); if (y < 64) rail(10, y, y, false); }
  // the stair down the left end: from a landing at the back to the snow near the front, treads and stringers, a handrail
  for (let y = 12; y < 66; y++) {
    const z = Math.round((y - 12) / 54 * (DZ - 1));
    v.box(1, y, Math.max(0, z - 2), 9, y + 1, z + 1, (x, b, zz) => x === 1 || x === 8 ? MT.logD : zz === z ? (z % 2 ? MT.deck[0] : MT.deck[2]) : MT.beam);
    for (const x of [0, 9]) { v.set(x, y, z + 6, MT.log[2]); v.set(x, y, z + 7, MT.snow, 3); if (y % 8 === 0) v.box(x, y, z + 1, x + 1, y + 1, z + 6, MT.beam); }
  }
  v.box(0, 66, DZ - 3, 10, D, DZ, (x, y, z) => z < DZ - 1 ? MT.logD : MT.deck[1]);
  for (let y = 66; y < D; y++) rail(0, y, y, y === D - 1);
  for (const y of [12, 40, 66]) v.box(3, y, 0, 6, y + 2, Math.round((y - 12) / 54 * (DZ - 1)) - 1, MT.log[1]);
  // a pop-up canopy on the front right of the deck, a counter under it
  for (const [x, y] of [[78, 4], [94, 4], [78, 20], [94, 20]]) v.box(x, y, DZ, x + 1, y + 1, DZ + 13, MT.ink);
  for (let k = 0; k < 6; k++) v.box(77 + k, 3 + k, DZ + 13 + k, 96 - k, 22 - k, DZ + 14 + k, (x, y) => k === 0 ? MT.ink : ((x + y) >> 2) % 2 ? MT.cream : MT.tang);
  v.box(80, 6, DZ, 92, 9, DZ + 5, (x, y, z) => z === DZ + 4 ? MT.cream : MT.tang);
  // fans: three rows along the front rail facing the run, a few at the right end, some on the stair
  const fan = (x, y, z, n) => vMtFan(v, x, y, z, n, hashf(n, 2, 31) > 0.72 ? 2 : hashf(n, 2, 32) > 0.5 ? 1 : 0, true);
  for (let r = 0; r < 3; r++) for (let x = 14 + r * 2; x < 76; x += 6) { const n = 300 + r * 31 + x; if (hashf(n, r, 30) < 0.15) continue; const hand = fan(x, 2 + r * 6, DZ, n); if (r === 0 && hashf(n, 9, 37) < 0.25) vMtFanFlag(v, x + 3, 2, hand, mtPick([MT.rose, MT.cyan, MT.tang], n, 34), MT.cream); }
  [[94, 30, 3], [93, 40, 1], [94, 50, 3], [92, 60, 1], [88, 66, 0], [4, 30, 0], [4, 46, 0]].forEach(([x, y, kk], i) =>
    mtStamp(v, vPerson(i + 7, i % 2 === 0, { hat: [MT.rose, MT.cyan, MT.lemon, MT.cream][i % 4] }), x, y, i > 4 ? Math.round((y - 12) / 54 * (DZ - 1)) + 1 : DZ, kk));
  return v;
}
def('mt_stiltlodge', { N: 48, col: [50, 38], outline: 'soft' }, () => vMtStiltLodge());

// ---------- the grandstand on a spine ----------
function vMtSpineStand() {
  const W = 156, D = 72, v = new Vox(W, D, 66), PZ = 16; // PZ: the top of the rock, where the stand stands
  const cx = W / 2, cy = D / 2;
  // the spine: a long rock ridge with a ragged outline, blunt craggy ends that rise above the stand's platform in
  // broken towers (so it reads as rock and not a hull), strata in three tones by block, snow on its top and ledges
  const ROCK = [0x6a6276, 0x585266, 0x7a7488];
  for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
    const ex = (x + 0.5 - cx) / cx, ey = (y + 0.5 - cy) / cy, wob = 0.16 * (vnoise(x * 0.09, y * 0.09, 43) - 0.5);
    const e = Math.pow(Math.abs(ex), 4) + Math.pow(Math.abs(ey), 2.4) + wob * 1.8;
    if (e >= 1) continue;
    const plat = Math.abs(x + 0.5 - cx) < 62 && Math.abs(y + 0.5 - cy) < 30;
    const tower = hashf((x + 2) / 7 | 0, (y + 3) / 7 | 0, 44), end = Math.abs(ex) > 0.8 || Math.abs(ey) > 0.86;
    let h = plat ? PZ : Math.max(3, Math.round(4 + (PZ - 2) * Math.sqrt(1 - e)) - (hashf(x >> 2, y >> 2, 41) * 3 | 0));
    if (end && tower > 0.25) h = Math.round(PZ + 4 + (tower - 0.25) * 30 * Math.min(1, (1 - e) * 2.5)); // the craggy ends
    for (let z = 0; z < h; z++) {
      const top = z === h - 1, ledge = z % 7 === 6 && hashf(x >> 3, y >> 3, z) < 0.25;
      v.set(x, y, z, top || (ledge && !plat) ? (hashf(x, y, 5) < 0.2 ? MT.snowB : MT.snow) : mtPick(ROCK, (x >> 3) + (y >> 3) * 5 + (z >> 2) * 13, 42), top || ledge ? 3 : 1);
    }
  }
  // a few small spruces in the snow on the ends
  for (const [x, y] of [[8, 30], [12, 44], [146, 28], [141, 42], [18, 22], [137, 50]]) {
    let z = 0; while (v.get(x, y, z)) z++;
    for (let k = 0; k < 14; k++) { const r = 4.5 * (1 - k / 14) + 0.5; v.cyl(x + 0.5, y + 0.5, z + 2 + k, z + 3 + k, r, k % 4 === 3 ? MT.snow : (k & 1 ? 0x2f5a48 : 0x264a3c), k % 4 === 3 ? 3 : 1); }
    v.box(x, y, z, x + 1, y + 1, z + 3, MT.beam);
  }
  // two stands back to back on the platform: one faces -y (the left lane), the other, turned round, faces +y
  for (const [y0, kk, c, c2, seed, aisle] of [[6, 0, MT.tang, MT.violet, 61, 31], [D - 6 - 28, 2, MT.cyan, MT.rose, 160, 64]]) {
    const s = new Vox(100, 28, 32), o = { n: 4, dep: 6, y0: 2, rise: 5, gap: 9, aisle, seed, c, c2, post: MT_STAND.steel, brace: 0x77748c, rail: 0x8d889c };
    vMtTiers(s, o); vMtCrowd(s, o);
    mtStamp(v, s, 28, y0, PZ, kk);
  }
  // the spine between them: a back wall with pennant cloth, a covered booth in the middle for the commentators
  v.box(28, cy - 2, PZ, 128, cy + 2, PZ + 26, (x, y, z) => z === PZ + 25 ? MT.snow : x % 10 === 0 ? MT.ink : z < PZ + 19 ? MT_STAND.steelD : ((x / 10) | 0) % 2 ? MT.lemon : MT.violet);
  v.box(66, cy - 8, PZ + 22, 90, cy + 8, PZ + 36, (x, y, z) => {
    if (z >= PZ + 33) return z === PZ + 35 ? MT.snow : MT.ink;
    if ((y === cy - 8 || y === cy + 7) && z > PZ + 24 && z < PZ + 32 && x > 67 && x < 89) return x % 6 === 0 ? MT.ink : MT.glow;
    return MT_STAND.steel;
  });
  for (let x = 66; x < 90; x++) for (const y of [cy - 8, cy + 7]) if (v.get(x, y, PZ + 28) && v.col(x, y, PZ + 28) === MT.glow) for (let z = PZ + 25; z < PZ + 32; z++) v.set(x, y, z, MT.glow, 2);
  for (const x of [68, 87]) for (const y of [cy - 7, cy + 6]) v.box(x, y, PZ + 26, x + 1, y + 1, PZ + 22, MT.ink);
  // flood masts at both ends of the stand, heads lit; flags on the corners
  for (const x of [22, 132]) {
    v.box(x, cy - 1, PZ, x + 2, cy + 1, 62, (a, b, z) => z % 6 === 0 ? MT.lemon : vMtSteel[1]);
    v.box(x - 3, cy - 4, 59, x + 5, cy + 4, 64, (a, b, z) => z === 63 ? MT.snow : Math.abs(b - cy + 0.5) > 2.5 || a === x - 3 || a === x + 4 ? 0xfff6d8 : MT.ink, 2);
  }
  for (const [x, y, c] of [[27, 5, MT.rose], [128, 5, MT.cyan], [27, D - 6, MT.lemon], [128, D - 6, MT.tang]]) {
    v.box(x, y, PZ, x + 1, y + 1, PZ + 40, MT.ink);
    for (let k = 0; k < 8; k++) v.box(x, y + (y < cy ? k : -k), PZ + 32 + (k >> 1), x + 1, y + 1 + (y < cy ? k : -k), PZ + 40 - (k >> 1), k < 2 ? MT.cream : c, 3);
  }
  return v;
}
def('mt_spinestand', { N: 48, col: [74, 30], outline: 'soft' }, () => vMtSpineStand());

// the ground painter's version: graffiti on the face of a bank or quarter-pipe (47_rooms.js wallPat 'graffiti'). s along the
// run, d from the foot of the wall (0) to its lip (1). Concrete in panels, a piece every PER units reading up the screen,
// the lip itself left to the cues (its blue line). Returns [r, g, b] or null to keep the snow
// pieces: indexes into MT_GRAFF, laid in order along the stretch ds0..ds1 (s0, s1 in course s), one per equal slot
function mtGraffPaint(s, d, ww, s0, s1, pieces, side) {
  if (d < 0 || d > 0.93) return null;
  // the letters' tops point out over the lip, so on a right-hand wall a word reads down the screen (s falling) and on a
  // left-hand one up it: either way it is turned, never mirrored
  const n = pieces.length, P = (s1 - s0) / n, kk = clamp(Math.floor((s - s0) / P), 0, n - 1), k = side > 0 ? n - 1 - kk : kk, u0 = s - s0 - kk * P, u = side > 0 ? P - u0 : u0, hgt = ww * 0.8;
  const conc = MT_CONC[(Math.floor(s / 24) & 1) + (hashf(Math.floor(s / 24), 3, 2) < 0.3 ? 1 : 0)];
  let c = (s % 24 + 24) % 24 < 1 ? MT_CONCD : conc;
  if (d < 0.05) c = mixCol(conc, 0x6a6878, 0.4);                           // the stained foot
  const w = d * ww - ww * 0.06;
  if (u > 10 && u < P - 10 && w > 0 && w < hgt) {
    const g = mtGraffiti(pieces[k], u - 10, w, P - 20, hgt);
    if (g >= 0) c = g;
  } else if (u > P - 8 || u < 6) { const g = mtGraffBits(u < 6 ? u - 1 : u - P + 3, w - hgt * 0.5, kk); if (g >= 0) c = g; } // a star between pieces
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
}
