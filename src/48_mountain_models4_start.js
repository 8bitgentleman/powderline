// ==== 48_mountain_models4_start.js ====
// Pocket Peak's start, what batch 1 left (docs/courses/mountain/, phase 5). Style rules and palette (MT): 48_mountain_models.js.
//   mt_station         the gondola's top station: a rounded cabin with a band of windows up on two piers, the bullwheel
//                      out at its -x end where the ropes come in. 64 x 40 x 50
//   mt_helipad         a round pad on a steel deck, cream ring, lemon H, lamps round the rim. 44 x 44 x 9
//   mt_wirepole        a pole with a crossarm along y, for the wire over the chutes. 4 x 16 x 46
// mtStartLines (below) lays the gondola line ending at the station and the wire over the chutes, as room objs with mt_cable.
// Laid with PL_X: x runs across the run. Built solids wear the hazard band at their feet.

// ---------- top station ----------
def('mt_station', { N: 48, col: [26, 14], outline: 'soft' }, () => {
  const W = 64, D = 40, v = new Vox(W, D, 50), cy = 20, BZ = 20, TZ = 40; // BZ the cabin's floor, TZ its roof line
  // plinth and two piers, the hazard band round the plinth
  v.box(16, 8, 0, 62, 32, 4, (x, y) => mtPick(MT.stone, (x >> 2) + (y >> 2) * 5, 6));
  for (const x of [26, 50]) v.box(x - 3, cy - 4, 4, x + 3, cy + 4, BZ, (a, b, z) => z % 6 === 0 ? 0xd6d2e0 : MT.cream);
  // the cabin: a capsule, rounded at both ends and at the eaves, cream with a violet stripe, a band of glass all round
  // a rounded box: x 22..62, y 6..34, z BZ..TZ, every edge rounded by RR
  const RR = 6, X0 = 22, X1 = 62, Y0 = 6, Y1 = 34, mx = (X0 + X1) / 2, mz = (BZ + TZ) / 2;
  const sdf = (x, y, z) => {
    const q = [Math.abs(x + 0.5 - mx) - (X1 - X0) / 2 + RR, Math.abs(y + 0.5 - cy) - (Y1 - Y0) / 2 + RR, Math.abs(z + 0.5 - mz) - (TZ - BZ) / 2 + RR];
    return Math.hypot(...q.map(t => Math.max(t, 0))) + Math.min(Math.max(...q), 0) - RR;
  };
  for (let x = X0; x < X1; x++) for (let y = Y0; y < Y1; y++) for (let z = BZ; z < TZ; z++) {
    if (sdf(x, y, z) > 0) continue;
    const h = z - BZ, end = x < X0 + 3 || x > X1 - 4;
    let c = MT.cream, f = 1;
    if (h >= 7 && h <= 12) { const post = x % 7 === 0 || (end && y % 6 === 0); c = post ? 0xd6d2e0 : hashf(x >> 3, y >> 3, 4) < 0.45 ? MT.glow : MT.glass; f = c === MT.glow ? 2 : 1; }
    else if (h === 5 || h === 14) c = MT.violet;
    else if (h < 2) c = 0xd6d2e0;
    v.set(x, y, z, c, f);
  }
  // snow on the roof: a thick cap that keeps off the curved edge
  v.paint((x, y, z, c, top) => top && z >= TZ - 2 && hashf(x >> 2, y >> 2, 8) < 0.85 ? MT.snow : null);
  // the bullwheel and its frame at -x: a ring that carries both ropes (offset MTL_ROPE either side of cy), on a violet arm
  const wx = 12, WR = MTL_ROPE + 0.5;
  for (let a = 0; a < TAU; a += 0.03) { const x = wx + Math.cos(a) * WR, y = cy + Math.sin(a) * WR; v.box(x, y, 43, x + 1, y + 1, 45, MT.rose); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; v.line(wx, cy, 44, wx + Math.cos(a) * WR, cy + Math.sin(a) * WR, 44, MT.ink); }
  v.box(wx - 1, cy - 1, 42, wx + 2, cy + 2, 47, vMtSteel[1]); v.box(wx - 1, cy - 1, 47, wx + 2, cy + 2, 48, MT.snow, 3);
  v.box(wx, cy - 2, 44, 24, cy + 2, 46, MT.violet); v.box(wx, cy - 2, 46, 24, cy + 2, 47, MT.snow, 3);
  // a slot in the cabin's end where the cabins run in, and a lamp over it
  v.box(20, cy - 4, BZ + 3, 24, cy + 4, BZ + 12, 0x26222e);
  v.box(20, cy - 1, BZ + 13, 22, cy + 1, BZ + 15, MT.glow, 2);
  return prHazard(v, 3);
});

// ---------- helipad ----------
def('mt_helipad', { N: 48, col: 20, outline: 'soft' }, () => {
  const v = new Vox(44, 44, 9), c = 21.5, R = 21, DZ = 5;
  // legs and braces under the deck
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.4, x = c + Math.cos(a) * (R - 3), y = c + Math.sin(a) * (R - 3); v.box(x, y, 0, x + 2, y + 2, DZ, vMtSteel[1]); }
  v.cyl(c, c, 0, DZ - 1, R - 5, MT.under);
  // the deck: dark slate, a cream ring, a lemon H in the middle, edge lamps, a low rail with a gap for the steps
  v.cyl(c, c, DZ - 1, DZ + 1, R, (x, y, z) => {
    const r = Math.hypot(x + 0.5 - c, y + 0.5 - c), u = x + 0.5 - c, w = y + 0.5 - c;
    if (z < DZ) return vMtSteel[0];
    if (r > R - 1.2) return vMtSteel[2];
    if (Math.abs(r - 15) < 1.3) return MT.cream;
    if ((Math.abs(Math.abs(u) - 4.5) < 1.3 && Math.abs(w) < 7) || (Math.abs(u) < 4.5 && Math.abs(w) < 1.2)) return MT.lemon;
    return 0x3a3448;
  }, 3);
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, x = c + Math.cos(a) * (R - 0.6), y = c + Math.sin(a) * (R - 0.6); if (k % 2) v.set(x, y, DZ + 1, MT.lemon, 2); else if (Math.abs(a - Math.PI / 2) > 0.3) v.box(x, y, DZ + 1, x + 1, y + 1, DZ + 4, MT.ink); }
  for (let a = 0; a < TAU; a += 0.04) if (Math.abs(a - Math.PI / 2) > 0.3) v.set(c + Math.cos(a) * (R - 0.6), c + Math.sin(a) * (R - 0.6), DZ + 3, vMtSteel[2]);
  // a little snow blown against the rail
  v.paint((x, y, z, col, top) => top && z === DZ && Math.hypot(x + 0.5 - c, y + 0.5 - c) > R - 3.5 && hashf(x >> 1, y >> 1, 5) < 0.5 ? MT.snow : null);
  return prHazard(v, 2);
});

// ---------- wire pole ----------
def('mt_wirepole', { N: 24, col: 1.5, outline: 'soft' }, () => {
  const v = new Vox(4, 16, 46);
  v.box(1, 7, 0, 3, 9, 44, (x, y, z) => z < 10 && z % 5 < 2 ? MT.cream : MT.ink);
  v.box(1, 0, 41, 3, 16, 43, vMtSteel[1]); v.box(1, 0, 43, 3, 16, 44, MT.snow, 3);
  for (const y of [1, 14]) v.box(1, y, 43, 3, y + 1, 45, MT.cream);
  v.box(1, 7, 44, 3, 9, 46, MT.lemon, 2);
  v.ell(2, 8, 0, 3, 3, 2, MT.snow, 3);
  return prHazard(v, 3);
});
LIGHT_SRC.mt_wirepole = { c: '#ffe080', dz: 44, sz: 0.4, a: 0.6 };

// the start's lines, as room objs: the gondola line crossing behind the start at ds, a pylon out on the left at -L and
// the station on the right at S, the ropes running out past the pylon; and the wire over the chutes at ds2 between two
// poles at +-L2, sagging to MTW_SAG below the arm in the middle
const MTW_SAG = 12;
function mtStartLines(ds, L, S, reach, cabins, ds2, L2) {
  const out = cabins ? [{ m: 'mt_pylon', ds, lat: -L, rot: PL_X }, { m: 'mt_station', ds, lat: S + 20, rot: PL_X }] : [];
  if (cabins) for (const r of [-1, 1]) for (let l = -reach + 20; l < S - 8; l += 40) out.push({ m: 'mt_cable', ds: ds + r * MTL_ROPE, lat: Math.min(l, S - 28), rot: PL_X, fl: OB_NOCOL, oz0: MTL_Z - 1 });
  for (const [r, lat, k] of cabins || []) out.push({ m: 'mt_gondola_' + k, ds: ds + r * MTL_ROPE, lat, rot: PL_X + (r > 0 ? 0 : Math.PI), fl: OB_NOCOL, oz0: MTL_Z - 39 });
  for (const sd of [-1, 1]) out.push({ m: 'mt_wirepole', ds: ds2, lat: sd * L2, rot: PL_X });
  for (const r of [-6, 6]) for (let l = -L2 + 20; l < L2; l += 40) {
    const lat = Math.min(l, L2 - 20), t = lat / L2;
    out.push({ m: 'mt_cable', ds: ds2 + r, lat, rot: PL_X, fl: OB_NOCOL, oz0: Math.round(43 - MTW_SAG * (1 - t * t)) });
  }
  return out;
}
