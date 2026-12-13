// ==== 48_mountain_models4_canyon.js ====
// Pocket Peak's canyon run (docs/courses/mountain/, phase 5, second batch). Style rules and palette (MT): 48_mountain_models.js.
//   mt_banner_<a|b|c>  a low banner board on two posts, for rows along the top of a bank: peak, bolt, wing. 40 x 8 x 17
//   mt_chequer         a chequered flag on a pole, ink and cream. 14 x 6 x 40
//   mt_dish            a satellite dish on a plinth, tipped up at the sky and towards its +y. 26 x 26 x 28
//   mt_mast            a lattice radio mast with aerials and a lamp on top. 10 x 10 x 50
//   mt_ice_<a|b>       cut blocks of ice stacked at the side of the run: three in a pyramid, or two in a column. 20 x 16 x 22
//   mt_walk            a timber walkway on braced trestles, rails both sides. 48 x 14 x 30
//   mt_stair           a flight of timber stairs on trestles, falling along x from the walkway's height to the snow. 48 x 14 x 30
// The front faces -y (the run): lay boards with 'sign', the walkway and stair
// with PL_X so they run out across the screen and show their braced long side. The
// flag is drawn for PL_X, like mt_flag. Built solids wear the hazard band at their feet; the ice is natural and doesn't.

// ---------- banner boards ----------
// a w x h picture: a field in one colour, our mark at the left in a disc, and bars of "type" (no letters) beside it
function vMtBannerArt(bg, bar, disc, mark) {
  return vMtArt(36, 9, (u, v) => v < 1 || v > 7 ? shadeCol(bg, 0.78) : bg, [
    [disc, (u, v) => Math.hypot(u - 5, v - 4.5) < 4.2],
    [bar, (u, v) => v > 4.6 && v < 6.8 && u > 11 && u < 32 && ((u - 11) % 7) < 5.6],
    [bar, (u, v) => v > 1.8 && v < 3.4 && u > 11 && u < 26],
    ...mark,
  ], MT.ink);
}
function vMtBanner(art, post) {
  const W = 40, v = new Vox(W, 8, 17), Z = 4, H = 12;
  for (const x of [1, W - 3]) { v.box(x, 4, 0, x + 2, 6, Z + H + 1, post); v.line(x, 7, 0, x, 5, Z + 4, post); v.line(x + 1, 7, 0, x + 1, 5, Z + 4, post); }
  const at = vMtFace(v, 0, 1, Z, W, H, 1, art, vMtRim(MT.cream)), yt = at(H - 1);
  for (let x = 0; x < W; x++) v.box(x, yt - 1, Z + H, x + 1, yt + 4, Z + H + (x % 7 > 1 && hashf(x / 7 | 0, 5, 3) < 0.6 ? 2 : 1), MT.snow, 3);
  for (const x of [2, W - 2]) v.ell(x, 5, 0, 3.2, 2.6, 2, MT.snow, 3);
  return prHazard(v, 3);
}
const vMtDot = (r) => (u, v) => Math.hypot(u - 5, v - 4.5) < r;
const vMtBanners = {
  a: () => vMtBanner(vMtBannerArt(MT.cyan, MT.cream, MT.violet, [[MT.snow, vMtMove(vMtPeak, 5, 4.2, 0.36)]]), vMtSteel[1]),
  b: () => vMtBanner(vMtBannerArt(MT.rose, MT.lemon, MT.ink, [[MT.lemon, vMtMove(vMtBolt, 5, 4.5, 0.42)]]), vMtSteel[1]),
  c: () => vMtBanner(vMtBannerArt(MT.lemon, MT.violet, MT.tang, [[MT.cream, vMtDot(2.2)], [MT.rose, vMtDot(1.1)]]), MT.beam),
};
for (const k in vMtBanners) def('mt_banner_' + k, { N: 48, col: [19, 3], outline: 'soft' }, vMtBanners[k]);

// ---------- chequered flag ----------
def('mt_chequer', { N: 24, col: 1.5, outline: 'soft' }, () => {
  const v = new Vox(14, 6, 40), P = 1;
  v.box(P, 2, 0, P + 2, 4, 40, (x, y, z) => z < 8 && z % 4 < 2 ? MT.cream : MT.ink);
  v.box(P, 2, 39, P + 2, 4, 40, MT.lemon, 2);
  for (let z = 24; z < 38; z++) for (let x = 3; x < 14; x++) {
    const y = Math.round(2 + Math.sin(x * 0.7 - z * 0.15) * 1.3 * clamp((x - 2) / 5, 0, 1));
    const c = ((((x - 3) / 2) | 0) + (((z - 24) / 2) | 0)) % 2 ? MT.ink : MT.cream;
    v.box(x, y, z, x + 1, y + 2, z + 1, c, 3);
  }
  v.ell(P + 1, 3, 0, 3.4, 3, 2.4, MT.snow, 3);
  return v;
});

// ---------- dish and mast ----------
def('mt_dish', { N: 48, col: 7, outline: 'soft' }, () => {
  const v = new Vox(26, 26, 28), cx = 13, cy = 12, cz = 15, R = 11;
  v.box(6, 6, 0, 20, 20, 4, (x, y, z) => z === 3 ? MT.stone[2] : mtPick(MT.stone, (x >> 2) + (y >> 2) * 3, 4));
  v.box(6, 6, 4, 20, 20, 5, MT.snow, 3);
  v.box(12, 11, 5, 15, 14, cz - 3, vMtSteel[1]); v.box(11, 10, cz - 4, 16, 15, cz - 1, vMtSteel[0]);
  // the bowl looks up and towards +y (the face riders see coming, laid with PL_X): n its axis, e1 and e2 across it.
  // Cream inside, two pale rings, a steel rim and a grey back two thick
  const n = [0, 0.5, 0.87], e1 = [1, 0, 0], e2 = [0, 0.87, -0.5];
  for (let a = -R; a <= R; a += 0.3) for (let b = -R; b <= R; b += 0.3) {
    const r = Math.hypot(a, b); if (r > R) continue;
    const d = 0.045 * r * r, rim = r > R - 1.2, ring = Math.abs(r - 4) < 0.5 || Math.abs(r - 7.5) < 0.5;
    for (const k of [-2, -1, 0]) {
      const s = d + k, c = k < 0 ? (k < -1 ? 0x8d88a0 : 0xa8a4b8) : rim ? vMtSteel[2] : ring ? 0xe6e2ee : MT.cream;
      v.set(cx + a * e1[0] + b * e2[0] + s * n[0], cy + a * e1[1] + b * e2[1] + s * n[1], cz + a * e1[2] + b * e2[2] + s * n[2], c, k ? 1 : 3);
    }
  }
  // the feed on three struts out along the axis
  const F = 9, fx = cx + n[0] * F, fy = cy + n[1] * F, fz = cz + n[2] * F, rr = 0.045 * (R - 1) * (R - 1);
  for (const [a, b] of [[-(R - 1), 0], [R - 1, 0], [0, -(R - 1)]]) v.line(cx + a, cy + b * e2[1] + rr * n[1], cz + b * e2[2] + rr * n[2], fx, fy, fz, vMtSteel[1]);
  v.box(fx - 1, fy - 1, fz - 1, fx + 2, fy + 2, fz + 2, MT.ink); v.set(fx, fy, fz + 2, MT.rose, 2);
  return prHazard(v, 2);
});
def('mt_mast', { N: 24, col: 3, outline: 'soft' }, () => {
  const v = new Vox(10, 10, 50), S = vMtSteel;
  v.box(1, 1, 0, 9, 9, 3, MT.stone[1]); v.box(1, 1, 3, 9, 9, 4, MT.snow, 3);
  // posts two thick at the corners, a zigzag brace on every face (two thick, so the bake keeps it), a band every 12
  for (let z = 3; z < 44; z++) {
    const p = z % 8, q = p < 4 ? p : 8 - p;
    for (const a of [2, 6]) for (const b of [2, 6]) v.box(a, b, z, a + 2, b + 2, z + 1, S[0]);
    for (const y of [2, 3, 6, 7]) v.set(3 + q, y, z, S[2]);
    for (const x of [2, 3, 6, 7]) v.set(x, 3 + q, z, S[2]);
    if (z % 12 === 0) v.box(2, 2, z, 8, 8, z + 1, MT.tang);
  }
  // aerials: two panels on arms, a whip to the top, a lamp
  for (const [x, z] of [[0, 30], [9, 36]]) { v.box(x, 3, z, x + 1, 7, z + 7, MT.cream); v.box(Math.min(x, 2), 4, z + 3, Math.max(x + 1, 8), 6, z + 4, S[1]); }
  v.box(4, 4, 44, 6, 6, 48, S[1]); v.box(4, 4, 48, 6, 6, 50, MT.rose, 2);
  return prHazard(v, 3);
});
LIGHT_SRC.mt_mast = { c: '#ff6080', dz: 48, sz: 0.4, a: 0.7 };

// ---------- ice blocks ----------
// a cut block: pale, its edges brighter, a hairline crack, snow lying on top
function vMtIceBlock(v, x0, y0, z0, w, d, h, seed) {
  const T = [0xcfe4f0, 0xbcd6e8, 0xdcecf6], c0 = mtPick(T, 1, seed);
  v.box(x0, y0, z0, x0 + w, y0 + d, z0 + h, (x, y, z) => {
    const ex = x === x0 || x === x0 + w - 1, ey = y === y0 || y === y0 + d - 1, ez = z === z0 + h - 1;
    if ((ex && ey) || (ez && (ex || ey))) return (ex && ey && ez) ? -1 : 0xeef7fc;
    if (Math.abs((x - x0) * 0.8 + (z - z0) - h * 0.6) < 0.6 && hashf(seed, 3) < 0.7) return 0xa8c8de;
    return z === z0 ? shadeCol(c0, 0.88) : c0;
  });
  for (let x = x0 + 1; x < x0 + w - 1; x++) for (let y = y0 + 1; y < y0 + d - 1; y++) if (hashf(x >> 1, y >> 1, seed) < 0.75) v.set(x, y, z0 + h, MT.snow, 3);
}
def('mt_ice_a', { N: 48, col: 8, outline: 'soft' }, () => {
  const v = new Vox(20, 16, 22);
  vMtIceBlock(v, 1, 3, 0, 9, 10, 9, 1); vMtIceBlock(v, 10, 2, 0, 9, 11, 10, 2); vMtIceBlock(v, 5, 4, 10, 10, 9, 9, 3);
  v.ell(10, 8, 0, 10, 7.5, 1.6, MT.snowB, 3);
  return v;
});
def('mt_ice_b', { N: 48, col: 6, outline: 'soft' }, () => {
  const v = new Vox(20, 16, 22);
  vMtIceBlock(v, 5, 3, 0, 10, 10, 10, 4); vMtIceBlock(v, 6, 4, 10, 9, 9, 9, 5);
  v.ell(10, 8, 0, 9, 7, 1.6, MT.snowB, 3);
  return v;
});

// ---------- timber walkway and stairs ----------
// one trestle bent across y at x: two legs, an X brace, a cap beam under the deck
function vMtBent(v, x, top) {
  for (const y of [1, 11]) v.box(x, y, 0, x + 2, y + 2, top, MT.beam); // two deep: one voxel in y can fall between the squashed rows of the bake
  for (let z = 1; z < top - 2; z++) { const t = (z % 12) / 11; for (const y of [Math.round(1 + t * 11), Math.round(12 - t * 11)]) v.set(x, y, z, MT.log[1]); }
  v.box(x - 1, 0, top - 2, x + 3, 14, top, MT.logD);
}
// X braces on both long faces between two bents, from z 1 to top, and a sill along the foot
function vMtBrace(v, x0, x1, top) {
  for (const y of [1, 2, 11, 12]) { v.line(x0 + 2, y, 1, x1 - 1, y, top - 3, MT.log[1]); v.line(x1 - 1, y, 1, x0 + 2, y, top - 3, MT.log[1]); v.box(x0, y, 0, x1 + 2, y + 1, 1, MT.logD); }
}
// the deck at height h(x): boards across, a rail each side on posts, snow along the rails
function vMtDeck(v, h) {
  for (let x = 0; x < v.sx; x++) {
    const z = h(x);
    v.box(x, 1, z, x + 1, 13, z + 1, mtPick(MT.deck, x >> 1, 7));
    v.box(x, 1, z - 1, x + 1, 13, z, MT.logD);
    for (const y of [0, 13]) {
      if (x % 6 === 0) v.box(x, y, z, x + 1, y + 1, z + 7, MT.beam);
      v.set(x, y, z + 3, MT.log[2]); v.set(x, y, z + 6, MT.log[0]); v.set(x, y, z + 7, MT.snow, 3);
    }
    if (hashf(x >> 2, 9, 3) < 0.4) v.set(x, 2, z + 1, MT.snow, 3);
  }
}
def('mt_walk', { N: 48, col: [23, 6], outline: 'soft' }, () => {
  const v = new Vox(48, 14, 31), Z = 22;
  for (const x of [2, 23, 44]) vMtBent(v, x, Z);
  vMtBrace(v, 2, 23, Z); vMtBrace(v, 23, 44, Z);
  vMtDeck(v, () => Z);
  for (const x of [11, 35]) v.set(x, 0, Z + 5, MT.glow, 2);
  return prHazard(v, 2);
});
def('mt_stair', { N: 48, col: [23, 6], outline: 'soft' }, () => {
  const v = new Vox(48, 14, 31), Z = 22, h = (x) => Math.max(1, Math.round(Z - (x >> 1) * 2 * Z / 46));
  for (const x of [2, 16, 30]) vMtBent(v, x, h(x + 1));
  vMtBrace(v, 2, 16, h(17)); vMtBrace(v, 16, 30, h(31));
  vMtDeck(v, h);
  // treads: a dark nose on every fourth step
  for (let x = 1; x < 48; x += 4) v.box(x, 1, h(x), x + 1, 13, h(x) + 1, MT.log[1]);
  return prHazard(v, 2);
});
