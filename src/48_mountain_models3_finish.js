// ==== 48_mountain_models3_finish.js ====
// Pocket Peak's finish arena (docs/courses/mountain/, phase 5). Style rules and palette (MT): 48_mountain_models.js.
//   mt_flame_<t|v>    a flame machine beside the finish gate: a road case with a nozzle and a column of fire,
//                     tangerine or violet. 12 x 12 x 36
//   mt_arch_<r|c>     an inflatable arch, rose or cyan, tied down, our peak mark on a cream band over the top. 56 x 12 x 38
//   mt_packed_<a|b>   the huge stand beside the finish line, full (at the end of this file). 64 x 44 x 52
// Laid with rot PL_X, so they face riders coming down (their +y side). Scenery only: no fire to touch, the arch stands
// off the piste. The flame is a still model; the fire's glow comes from LIGHT_SRC.

function vMtFlame(hot, mid, tip) {
  const v = new Vox(12, 12, 36), BZ = 9;
  // the road case: ink, steel corners, a vent grille on every face
  v.box(1, 1, 0, 11, 11, BZ, (x, y, z) => {
    const corner = (x === 1 || x === 10) && (y === 1 || y === 10);
    if (corner || z === BZ - 1 || z === 0) return MTG.steelL;
    const u = x === 1 || x === 10 ? y : x;
    return z > 2 && z < 7 && u > 2 && u < 9 && z % 2 ? 0x3a3644 : 0x1b1b22;
  });
  v.box(4, 4, BZ, 8, 8, BZ + 2, MTG.steel[1]); v.box(5, 5, BZ + 2, 7, 7, BZ + 3, MT.ink);
  // the fire: a white-hot core, then hot, then mid, ragged tongues at the tip
  v.cyl(6, 6, BZ + 3, 36, t => 3.4 * Math.sin(Math.min(1, t * 2.2 + 0.25) * Math.PI / 2) * (1 - t * 0.55) + (hashf((t * 20) | 0, 1, 4) - 0.5) * 0.8,
    (x, y, z) => { const r = Math.hypot(x + 0.5 - 6, y + 0.5 - 6), t = (z - BZ - 3) / 24; return t > 0.8 ? tip : r < 1.2 && t < 0.5 ? MT.cream : r < 2 && t < 0.7 ? hot : mid; }, 2);
  for (const [x, y, z] of [[3, 6, 27], [9, 5, 30], [6, 9, 32], [6, 2, 25]]) v.box(x, y, z, x + 1, y + 1, z + 3, tip, 2);
  return prHazard(v, 2);
}
def('mt_flame_t', { N: 24, col: 5, outline: 'soft' }, () => vMtFlame(MT.lemon, MT.tang, MT.rose));
def('mt_flame_v', { N: 24, col: 5, outline: 'soft' }, () => vMtFlame(0x9ef0f4, MT.cyan, MT.violet));
LIGHT_SRC.mt_flame_t = { c: '#ffa050', dz: 26, sz: 0.8, a: 0.8, buzz: 1 };
LIGHT_SRC.mt_flame_v = { c: '#80d8ff', dz: 26, sz: 0.8, a: 0.8, buzz: 1 };

// an inflatable arch: a fat tube up one side, round the top and down the other, in panels, with a band over the top
function vMtArch(c, c2) {
  const W = 56, v = new Vox(W, 12, 38), cx = W / 2, R = 20, T = 5.2, cD = shadeCol(c, 0.7), cL = shadeCol(c, 1.15);
  // the centre line: straight legs to z 12, then a half circle of radius R
  const along = (x, z) => { // -> [distance from the tube's centre line, position along it 0..1] or null
    const dx = x + 0.5 - cx, dz = z + 0.5 - 12;
    if (dz < 0) { const d = Math.abs(Math.abs(dx) - R); return [d, dx < 0 ? dz / -60 : 1 - dz / -60]; }
    const r = Math.hypot(dx, dz), a = Math.atan2(dz, dx); return [Math.abs(r - R), 1 - a / Math.PI];
  };
  for (let z = 0; z < 38; z++) for (let x = 0; x < W; x++) {
    const q = along(x, z); if (!q) continue;
    for (let y = 0; y < 12; y++) {
      const d = Math.hypot(q[0], y + 0.5 - 6); if (d > T) continue;
      const seam = ((q[1] * 18) | 0) % 2, top = q[1] > 0.34 && q[1] < 0.66;
      let col = top && Math.abs(y + 0.5 - 6) < 4.2 ? (Math.abs(q[1] - 0.5) < 0.12 ? c2 : MT.cream) : seam ? c : cL;
      if (d > T - 1 && z < 3) col = cD;
      v.set(x, y, z, col);
    }
  }
  // our peak mark on the band, on both faces: violet peak, snow tip
  for (const dir of [1, -1]) for (let u = -5; u <= 5; u++) for (let h = 0; h < 6; h++) if (h <= 5 - Math.abs(u)) {
    const x = cx + u, z = 12 + R - 3 + h;
    for (let k = 0; k < 12; k++) { const y = dir > 0 ? k : 11 - k; if (v.get(x, y, z)) { v.set(x, y, z, h > 3 ? MT.snow : MT.violet, 2); break; } }
  }
  // ropes and pegs out to the snow, a blower at one foot
  for (const [x, s] of [[cx - R, -1], [cx + R, 1]]) for (const y of [0, 11]) { v.line(x, y === 0 ? 2 : 9, 14, x + s * 6, y, 0, MT.cream); v.set(x + s * 6, y, 0, MT.ink); }
  v.box(cx + R + 5, 3, 0, W, 9, 5, (x, y, z) => z === 4 ? MTG.steelL : 0x26222e); v.box(cx + R + 2, 5, 1, cx + R + 5, 7, 3, MT.ink);
  return v;
}
def('mt_arch_r', { N: 48, col: 0, outline: 'soft' }, () => vMtArch(MT.rose, MT.lemon));
def('mt_arch_c', { N: 48, col: 0, outline: 'soft' }, () => vMtArch(MT.cyan, MT.tang));

// ---------- packed stand ----------
//   mt_packed_<a|b>   the huge stand beside the finish line: an open steel stand of six rows, full, nearly every arm up.
//                     64 x 44 x 52, laid 'in' like mt_stand (48_mountain_models2_stands.js, whose rows and fans it uses)
function vMtPacked(c, c2, seed, aisle) {
  const W = 64, v = new Vox(W, 44, 52), o = { n: 6, dep: 6, y0: 3, rise: 5, gap: 7, aisle, seed, c, c2, post: MT_STAND.steel, brace: 0x77748c, rail: 0x8d889c };
  vMtTiers(v, o);
  for (let r = 0; r < o.n; r++) {
    const y = o.y0 + r * o.dep, z = (r + 1) * o.rise;
    for (let k = 0, x = 2 + (r % 2) * 3; x < W - 4; k++, x += o.gap) {
      const n = seed + r * 17 + k * 5, q = hashf(n, r, 31), px = x + ((hashf(n, r, 32) * 2) | 0);
      if (Math.abs(px + 1 - aisle) < 3) continue;
      const up = q > 0.4 ? 2 : q > 0.1 ? 1 : 0, hand = vMtFan(v, px, y, z, n, up, true);
      const fc = mtPick([MT.rose, MT.cyan, MT.tang, MT.violet, MT.lemon], n, 34);
      if (up === 1 && hashf(n, r, 35) < 0.35) vMtFanFlag(v, px + 3, y, hand, fc, MT.cream);
      else if (up === 2 && hashf(n, r, 36) < 0.12) vMtFanSign(v, px + 1, y, hand + 1, fc);
    }
  }
  // a tall back wall of banner panels, masts with flags at the corners
  v.box(0, 43, 20, W, 44, 40, (x, y, z) => z === 39 ? MT.snow : x % 16 === 0 ? MT.ink : z < 23 ? MT_STAND.steelD : ((x / 16) | 0) % 2 ? c2 : c);
  for (const x of [0, W - 1]) { v.box(x, 43, 0, x + 1, 44, 52, MT.ink); for (let k = 0; k < 7; k++) v.box(x, 42 - k, 45 + (k >> 1), x + 1, 43 - k, 52 - (k >> 1), k < 2 ? MT.cream : c, 3); }
  return v;
}
def('mt_packed_a', { N: 48, col: [32, 22], outline: 'soft' }, () => vMtPacked(MT.violet, MT.lemon, 51, 44));
def('mt_packed_b', { N: 48, col: [32, 22], outline: 'soft' }, () => vMtPacked(MT.rose, MT.cyan, 77, 20));
