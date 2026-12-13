// ==== 48_mountain_models2_signs.js ====
// The small mountain's signs (docs/courses/mountain/, phases 2 and 3). Style rules: 48_mountain_models.js.
//   mt_board_a|b|c      sponsor billboards on leaning legs: wing, steaming mug, bolt. 46 x 26 x 42
//   mt_screen           the lit screen over the ice bowl: a rider in the air over a peak. 64 x 26 x 48
//   mt_flag_c|m|o|r     tall banner flags for the edges of the run: peak, moon, bolt, star. 20 x 9 x 47
// The sponsors are Powderline's own and have a picture instead of a name.
// What makes a flat sign read from this camera:
//   - Boards and the screen face -y and lean back, so the camera gets the face's depth as well as its height.
//   - Seen from its front, a model's x runs right to left. Pictures are drawn as you read them (u to the right, v up)
//     and flipped where they go on (vMtFace). Place them at 'sign' (-2.2 left, -0.8 right) or -0.9: never past +-0.3
//     or so of those, or the face turns edge on.
//   - Flags are drawn for PL_X, which shows their +y side, so their pictures go on as drawn.
//   - Pictures are flat colour (flag 2: they are lit, and shading would stripe every step of the lean) with an ink line round the mark, and nothing in them is thinner than 2.
const vMtSteel = [0x544e66, 0x3d384c, 0x6f6884];

// ---------- pictures ----------
// point in polygon, and distance to a line, for drawing marks
const vMtIn = (p, u, v) => { let q = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > v) !== (p[j][1] > v) && u < (p[j][0] - p[i][0]) * (v - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) q = !q; return q; };
const vMtSeg = (u, v, a, b, c, d) => { const t = clamp(((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); return Math.hypot(u - a - t * (c - a), v - b - t * (d - b)); };
// a w x h picture: bg(u, v) -> colour, then marks [[colour, inside(u, v)], ...] painted in turn with one ink line
// round them all (ink null: no line). Read back with art(u, v)
function vMtArt(w, h, bg, marks, ink) {
  const g = new Int32Array(w * h).fill(-1);
  for (const [c, f] of marks) for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (f(u + 0.5, v + 0.5)) g[v * w + u] = c;
  const on = (u, v) => u >= 0 && v >= 0 && u < w && v < h && g[v * w + u] >= 0;
  return (u, v) => on(u, v) ? g[v * w + u] : ink != null && (on(u - 1, v) || on(u + 1, v) || on(u, v - 1) || on(u, v + 1)) ? ink : bg(u, v);
}
// the marks, drawn round 0,0 at about 20 x 14, scaled by k
const vMtMove = (f, u0, v0, k) => (u, v) => f((u - u0) / k, (v - v0) / k);
const vMtWing = (u, v) => { u = Math.abs(u); return vMtIn([[2, 3.5], [7, 3.5], [19, 8], [16.5, 3.6], [13, 2.6], [14, 0.6], [10, -0.6], [10.5, -2.6], [2, -4.5]], u, v); }; // a pair, spread
const vMtBolt = (u, v) => vMtIn([[1, 8], [-6, -1.5], [-0.5, -1.5], [-3, -8], [6.5, 2], [1, 2], [5, 8]], u, v);
const vMtPeak = (u, v) => vMtIn([[-10, -6], [-2, 7], [2, 1.5], [4, 4], [10, -6]], u, v);

// ---------- boards ----------
// the leaning face: w x h from x0, y0, z0, its top leaned back by lean. Picture inside a rim of 2, plain back
function vMtFace(v, x0, y0, z0, w, h, lean, art, rim) {
  const at = (k) => y0 + Math.round(k / (h - 1) * lean);
  for (let k = 0; k < h; k++) for (let x = 0; x < w; x++) {
    const y = at(k), e = Math.min(x, w - 1 - x, k, h - 1 - k);
    v.box(x0 + x, y + 3, z0 + k, x0 + x + 1, y + 4, z0 + k + 1, x % 11 === 5 ? MT.beam : MT.logD);
    if (e < 2) v.box(x0 + x, y - 1, z0 + k, x0 + x + 1, y + 3, z0 + k + 1, rim[e], e ? 3 : 1); else v.box(x0 + x, y, z0 + k, x0 + x + 1, y + 3, z0 + k + 1, art(w - 3 - x, k - 2), 2); // three deep, or the back shows through at the steps
  }
  return at;
}
function vMtBoard(art, steel, rim) {
  const W = 46, v = new Vox(W, 26, 42), Z = 13, H = 23, Y = 5, L = 11;
  const post = steel ? vMtSteel[1] : MT.beam, arm = steel ? vMtSteel[2] : MT.log[2], mid = steel ? vMtSteel[0] : MT.log[1];
  // the lamps' light on the picture: a pool under each
  const lit = (u, k) => { const d = Math.min(...[4, 13, 31, 40].map(q => Math.hypot(u - q + 2, (H - 5 - k) * 1.1))); return d < 5 ? mixCol(art(u, k), 0xfff0b0, d < 3.4 ? 0.4 : 0.18) : art(u, k); };
  // legs: an upright at the foot of the face, a long prop behind, tied together so each end is a braced triangle
  for (const x of [2, 22, W - 4]) {
    v.box(x, Y, 0, x + 2, Y + 2, Z, post);
    for (const q of [0, 1]) { v.line(x + q, 23, 0, x + q, Y + L + 2, Z + H - 3, post); v.line(x + q, 22, 0, x + q, Y + L + 1, Z + H - 3, post); v.line(x + q, Y + 1, 6, x + q, 21, 6, arm); v.line(x + q, Y + 2, 1, x + q, 18, 13, mid); }
  }
  // cross braces between the uprights, a plank walk under the picture
  for (const [a, b] of [[4, 21], [24, W - 5]]) { v.line(a, Y, 0, b, Y, Z - 2, arm); v.line(b, Y, 0, a, Y, Z - 2, arm); }
  v.box(0, 1, Z - 2, W, Y + 2, Z - 1, (x) => mtPick(MT.deck, x >> 2, 3)); v.box(0, 1, Z - 2, W, 2, Z - 1, MT.logD);
  for (let x = 0; x < W; x++) if (hashf(x >> 2, 4, W) < 0.5) v.box(x, 2, Z - 1, x + 1, 4, Z, MT.snow, 3);
  const at = vMtFace(v, 0, Y, Z, W, H, L, lit, rim), T = Z + H, yt = at(H - 1);
  // snow along the top, thicker in the middle of each lump
  for (let x = 0; x < W; x++) { const n = 2 + (x % 9 > 1 && hashf(x / 9 | 0, 2, art(5, 5) & 255) < 0.6 ? 1 : 0); for (let k = 0; k < n; k++) v.box(x, yt - 1 + (k > 1), T + k, x + 1, yt + 4, T + k + 1, k ? MT.snow : MT.snowB, 3); }
  // lamps on arms over the picture
  for (const x of [4, 13, 31, 40]) { v.box(x, yt - 4, T, x + 2, yt, T + 1, MT.ink); v.box(x - 1, yt - 5, T - 1, x + 3, yt - 3, T + 1, MT.ink); v.box(x - 1, yt - 5, T - 2, x + 3, yt - 3, T - 1, 0xfff6d8, 2); }
  // drifts round the feet
  for (const x of [3, 23, W - 3]) v.ell(x, Y + 1, 0, 3.6, 3, 2.4, MT.snow, 3);
  return v;
}
const vMtRim = (c) => [MT.ink, c]; // the rim of a board: ink outside, one bright line inside
const vMtBoards = {
  a: () => vMtBoard(vMtArt(42, 19, (u, v) => { return v < 3 ? MT.rose : MT.tang; }, [[MT.cream, vMtMove(vMtWing, 21, 8, 0.98)], [MT.violet, (u, v) => Math.hypot(u - 21, v - 7.5) < 4.6], [MT.lemon, (u, v) => Math.hypot(u - 21, v - 7.5) < 2.4]], MT.ink), false, vMtRim(MT.cream)),
  b: () => vMtBoard(vMtArt(42, 19, (u, v) => v > 12.5 && v < 18.5 && [14.5, 21.5].some(q => Math.abs(u - q - Math.sin(v * 1.3) * 1.2) < 1.3) ? 0xffffff : v < 3 ? 0x1f6f80 : MT.cyan, [
    [MT.cream, (u, v) => Math.abs(Math.hypot((u - 26) * 0.7, v - 6.8) - 4) < 1.1], [MT.cream, (u, v) => u > 11 && u < 26 && v > 1 + (Math.abs(u - 18.5) > 6 ? 1 : 0) && v < 11.5],
    [MT.rose, (u, v) => u > 11 && u < 26 && v > 4 && v < 8], [0x6a3a26, (u, v) => u > 12 && u < 25 && v > 10 && v < 11.5]], MT.ink), false, vMtRim(MT.cream)),
  c: () => vMtBoard(vMtArt(42, 19, (u, v) => { const d = (u - v * 0.7 + 40) % 14; return d < 4 ? 0x9a7cf0 : MT.violet; }, [[MT.lemon, vMtMove(vMtBolt, 21, 9.5, 1.12)], [MT.rose, (u, v) => (v > 4 && v < 7 && (u > 3 && u < 11 || u > 31 && u < 37)) || (v > 10 && v < 13 && (u > 6 && u < 13 || u > 31 && u < 40))]], MT.ink), true, vMtRim(MT.lemon)),
};
for (const k in vMtBoards) def('mt_board_' + k, { N: 48, col: [21, 8], outline: 'soft' }, vMtBoards[k]);

// ---------- the screen ----------
function vMtScreenArt(w, h) {
  const seg = (a, b, c, d, r) => (u, v) => vMtSeg(u, v, a, b, c, d) < r, any = (...f) => (u, v) => f.some(q => q(u, v));
  const ridge = (u) => Math.max(17 - Math.abs(u - 38) * 1.1, 8 - Math.abs(u - 12) * 0.6, 4);
  const sky = (u, v) => {
    const r = ridge(u);
    if (v < r) return v > r - 5 + Math.abs(((u + 40) % 6) - 3) && r > 7 ? 0xffffff : u > 38 || (u > 14 && u < 24) ? 0x4a3aa0 : 0x6a58d0;
    if (Math.hypot(u - 43, v - 17) < 5) return MT.lemon;
    return v > 21 ? 0x2aa8c8 : v > 14 ? 0x4fd0dc : 0x9af0ea;
  };
  // the rider: board tipped up, knees bent, arms out
  return vMtArt(w, h, sky, [
    [MT.lemon, seg(6, 8.5, 28, 11.5, 1.5)],
    [0x4a2d7a, any(seg(11, 11, 11, 13.5, 1.8), seg(11, 13.5, 17, 14.5, 1.9), seg(23, 12.5, 23, 14.5, 1.8), seg(23, 14.5, 18, 15, 1.9))],
    [MT.tang, any(seg(17.5, 15.5, 19, 18.5, 2.7), seg(17, 18.5, 8, 20.5, 1.4), seg(20, 18.5, 28, 17, 1.4))],
    [MT.cream, any(seg(6.5, 21, 6, 21, 1.5), seg(29.5, 16.5, 29.6, 16.5, 1.5))],
    [MT.rose, (u, v) => Math.hypot(u - 20.5, v - 22) < 3],
    [MT.lemon, (u, v) => u > 20.5 && u < 24.5 && v > 20.6 && v < 22.6],
  ], MT.ink);
}
function vMtScreen() {
  const W = 64, v = new Vox(W, 26, 48), Z = 12, H = 31, Y = 7, L = 9, S = vMtSteel;
  // lattice towers either side, propped from behind
  for (const x0 of [0, W - 5]) {
    for (let z = 0; z < 46; z++) for (const a of [0, 4]) for (const b of [0, 5]) v.set(x0 + a, 13 + b, z, S[0]);
    for (let z = 0; z < 46; z++) { const p = z % 8, q = p < 4 ? p : 8 - p; for (const b of [13, 18]) v.set(x0 + q, b, z, S[2]); for (const a of [0, 4]) v.set(x0 + a, 13 + q, z, S[2]); if (p === 0) v.box(x0, 13, z, x0 + 5, 19, z + 1, S[2]); }
    for (const a of [1, 3]) { v.line(x0 + a, 25, 0, x0 + a, 16, 34, S[1]); v.line(x0 + a, 17, 8, x0 + a, 23, 8, S[2]); }
    v.box(x0, 12, 0, x0 + 5, 20, 2, S[0]);
    // speakers hung down the front of the tower, following the picture's lean so they don't cover it
    for (let z = Z + 2; z < Z + H; z++) { const y = Y + Math.round((z - Z) / (H - 1) * L), p = (z - Z - 2) % 7; if (p < 6) v.box(x0, y, z, x0 + 5, y + 3, z + 1, (x) => p > 1 && p < 5 && x > x0 && x < x0 + 4 ? 0xa39cba : MT.ink, 3); }
  }
  // the picture, lit, in a dark rim; under it a strip of coloured lamps
  const at = vMtFace(v, 5, Y, Z, W - 10, H, L, vMtScreenArt(W - 14, H - 4), [MT.ink, S[1]]);
  v.box(5, Y - 2, Z - 3, W - 5, Y + 3, Z, (x, y, z) => z === Z - 2 && y === Y - 2 ? -1 : S[1]);
  for (let x = 6; x < W - 6; x++) v.set(x, Y - 2, Z - 2, [MT.tang, MT.lemon, MT.cyan, MT.rose][(x >> 2) % 4], x % 4 < 3 ? 2 : 1);
  // legs and braces under it, and two big speakers on the snow
  for (const x of [20, 42]) { v.box(x, Y, 0, x + 2, Y + 2, Z - 3, S[1]); v.line(x, Y + 1, 0, 31, Y + 1, Z - 4, S[2]); v.line(x, 22, 0, x, 12, 20, S[1]); }
  for (const x of [8, 48]) { v.box(x, 3, 0, x + 8, 10, 9, MT.ink); for (const [a, r] of [[3, 2.6], [7, 1.4]]) for (let i = 0; i < 8; i++) for (let z = 0; z < 9; z++) { const d = Math.hypot(i + 0.5 - 4, z + 0.5 - a - 0.5); if (d < r) v.set(x + i, 3, z, d < r * 0.45 ? MT.ink : 0x8a84a0); } v.box(x, 4, 9, x + 8, 10, 10, MT.snow, 3); }
  // a truss across the top, snow on it, spotlights over the picture
  const T = Z + H, yt = at(H - 1);
  v.box(0, yt - 1, T, W, yt + 4, T + 3, (x, y, z) => z === T + 1 && x % 4 !== 0 ? (x % 4 === 2 ? S[2] : MT.ink) : S[1]);
  for (let x = 0; x < W; x++) v.box(x, yt, T + 3, x + 1, yt + 4, T + 4 + (x % 9 > 1 && hashf(x / 9 | 0, 3, 7) < 0.6 ? 1 : 0), MT.snow, 3);
  for (let x = 8; x < W - 8; x += 11) { v.box(x, yt - 5, T + 1, x + 4, yt - 1, T + 3, S[1]); v.box(x, yt - 6, T, x + 4, yt - 3, T + 2, 0xfff6d8, 2); }
  return v;
}
def('mt_screen', { N: 48, col: [31, 8], outline: 'soft' }, () => vMtScreen());

// ---------- banner flags ----------
// a pole in a heap of snow and a cloth that hangs in folds. o: left(z), right(z) edges from the pole, foot(x) lowest
// point, art(x, z), cross (an arm along the top). Folds are three tones down the cloth, so it doesn't look like a board
function vMtFlag(o) {
  const v = new Vox(20, 9, 47), P = 4, fold = (x, z) => Math.sin(x * 0.62 - z * 0.13 + o.seed);
  for (let z = 0; z < 47; z++) { const l = o.left(z), l1 = o.left(z + 1); if (z <= o.top) v.box(P + Math.round(l) - 1, 4, z, P + Math.max(Math.round(l), Math.round(l1)) + 1, 6, z + 1, z < 9 && z % 4 < 2 ? MT.cream : MT.ink); }
  for (let z = 6; z < 46; z++) for (let x = 0; x < 15; x++) {
    if (x < o.left(z) + 1 || x > o.right(z) || z < o.foot(x)) continue;
    const a = clamp(x / 6, 0, 1), y = Math.round(4 + fold(x, z) * 1.7 * a), f = Math.cos(x * 0.62 - z * 0.13 + o.seed) * a;
    const edge = x + 1 > o.right(z) || z - 1 < o.foot(x), c = edge ? o.hem : o.art(x, clamp(Math.round(z - (y - 4) * SQ), 0, 46)); // the mark stays straight on screen while the cloth folds
    v.box(P + x, y, z, P + x + 1, y + 3, z + 1, shadeCol(c, f > 0.45 ? 1.14 : f < -0.45 ? 0.84 : 1), 3);
  }
  if (o.cross) { v.box(P - 1, 4, o.top - 1, P + 15, 6, o.top, MT.ink); v.box(P, 4, o.top, P + 14, 6, o.top + 1, MT.snow, 3); }
  v.ell(P + 0.5, 4.5, 0, 4.4, 4.2, 3.4, MT.snow, 3); v.ell(P + 5, 5.5, 0, 3.2, 2.8, 1.8, MT.snowB, 3);
  return v;
}
const vMtBend = (z) => z < 30 ? 0 : ((z - 30) / 15) ** 2 * 8; // a pole that bows over at the top, as a feather flag's does
const vMtFlags = {
  // feather: bowed pole, round shoulder, the foot cut on a slant
  c: () => vMtFlag({ seed: 0, top: 45, hem: MT.cream, left: vMtBend, right: (z) => z < 36 ? 13 : 13 - ((z - 36) / 9) ** 2 * 4, foot: (x) => 9 + x * 0.35,
    art: vMtArt(15, 47, (u, v) => v < 18 ? (((v + u * 0.4) / 3 | 0) % 2 ? MT.cream : 0x1f7f90) : 0x2cb8c0, [[0x2d5f9a, vMtMove(vMtPeak, 7.5, 28, 0.78)], [0xffffff, vMtMove((u, v) => vMtPeak(u, v) && (v > 1 || u < -2), 7.5, 28, 0.78)]], 0x17405c) }),
  // sail: a straight pole, widest low down, running up to a point
  m: () => vMtFlag({ seed: 1.4, top: 46, hem: MT.lemon, left: () => 0, right: (z) => z > 24 ? 14 - ((z - 24) / 22) ** 1.6 * 12 : 14 - (24 - z) * 0.12, foot: (x) => 13 - x * 0.35,
    art: vMtArt(15, 47, (u, v) => v > 33 ? MT.violet : v > 30 ? MT.lemon : 0xd84aa8, [[MT.cream, (u, v) => Math.hypot(u - 7, v - 21.5) < 5.7 && Math.hypot(u - 10, v - 23.5) > 4.4]], 0x5a1a58) }),
  // banner: hung from an arm, its foot cut in a swallowtail
  o: () => vMtFlag({ seed: 2.6, top: 45, cross: 1, hem: MT.cream, left: () => 0, right: () => 13, foot: (x) => 15 - Math.abs(x - 7) * 1.1,
    art: vMtArt(15, 47, (u, v) => v > 39 || v < 20 ? MT.rose : MT.tang, [[MT.cream, vMtMove(vMtBolt, 6.8, 30, 0.95)]], 0x5a1f2a) }),
  // wave: bowed pole, the free edge scalloped by the wind
  r: () => vMtFlag({ seed: 4, top: 45, hem: MT.lemon, left: vMtBend, right: (z) => 12 + Math.sin(z * 0.42) * 1.7 - Math.max(0, z - 38) * 0.4, foot: (x) => 11 + Math.abs(x - 5) * 0.3,
    art: vMtArt(15, 47, (u, v) => v < 17 ? ((v >> 1) % 2 ? MT.tang : MT.rose) : 0xe03c64, [[MT.lemon, (u, v) => { const x = Math.abs(u - 7), y = Math.abs(v - 28); return x < 6 && (x + 1) * (y + 1) < 8.2; }]], 0x7a1838) }),
};
for (const k in vMtFlags) def('mt_flag_' + k, { N: 24, col: 1.5, outline: 'soft' }, vMtFlags[k]);
