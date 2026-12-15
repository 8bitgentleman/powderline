// ==== 48_town_round.js ====
// Star Roundabout (town piece `round`, rule: route). Our own version of a winter capital's traffic circle (idea board:
// project files city/ideas_capital.png, tile 12): ideas only, no layout, landmark or name from the reference.
// As the player meets it: a neck between snowed-in apartment blocks (a tram stop, parked cars, double lamps), the
// blocks fall back and the run opens into a round square paved in curved setts, a frozen fountain with a lantern column
// and a lemon star on top in the middle of it. Round it either side; its stone apron steps down to a kicker. Then two
// curved city blocks (lens-shaped islands, a flatiron at each nose, a snowy courtyard inside) split the run into
// three avenues that rejoin ~800 later:
//   left   the promenade: curved handrails and a bench box, the jib line (slowest, most points)
//   middle the boulevard: the steps kicker lands here, two more kickers, the air line
//   right  the frozen tram lane: bare ice between the tram rails runs fast (room lanes boost), nothing to score
// Then the square closes in again to a second neck past a stranded trolleybus.
// Play rule in the engine: two `i...:v` islands (bots and respawns treat them as islands; villageBlock fills their
// courtyards with blockHouses), hazard bollards along their kerbs make the solid line honest (tangerine + ink = solid),
// the fountain is a prop (tnroundmon) so bots round it (botSolids), the ice lane is room `lanes` with paint of our own.
// Models (all new): tn_round_apt0..5 (curved-block segments, 3-5 storeys, shops, lit windows, roof gardens of snow),
// tn_round_nose (flatiron that points up the run, a clock and a star sign), tn_round_fountain (frozen fountain with a
// lantern column), tn_round_tram (tram shelter), tn_round_car0/1 (snowed-in cars), tn_round_bus (trolleybus),
// tn_round_lamp (double street lamp), tn_round_kiosk (hot drinks kiosk), tn_round_ctree (courtyard lime tree),
// tn_round_bollard (hazard bollard).
// Surprising: the run turns in both necks, and scriptSeq does not count a turn's length, so build() writes events in
// real distance and tnRoundSeq shifts the ones after a turn. TN_ROUND_LEN is the script length the kit expects.
// LIGHT_SRC (47_rooms.js) gains entries for the new lamps, the fountain, the shelter and the kiosk.

// ---------- models ----------
const TN_ROUND_WALLS = [
  [0xd9a45a, 0xcf9a50, 0xe2ae66], // ochre
  [0xc9706a, 0xbd6560, 0xd47c74], // rose
  [0x6f9aa8, 0x648e9c, 0x7aa6b4], // slate teal
  [0xe6d3b0, 0xdcc8a4, 0xeedcbc], // cream
  [0x8a7ab8, 0x7e6eac, 0x9686c4], // violet
  [0x9a4a3a, 0x8a3f32, 0xa85646], // brick
];
const TN_ROUND_AWN = [[0xe8507a, 0xfff1dc], [0x3cc4cc, 0xfff1dc], [0xffd84a, 0x2a2436], [0xff8a3c, 0xfff1dc], [0x7a5ad8, 0xffd84a], [0x2a8a6a, 0xfff1dc]];
const tnRoundPick = (a, n, s) => a[(hashf(n, s, 9) * a.length) | 0];
// a thick snow cap over the box x0..x1, y0..y1 from z: rounded at the rim, blue shaded on the rim
function tnRoundCap(v, x0, y0, x1, y1, z, th) {
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) {
    const e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y), t = e === 0 ? th - 1 : th;
    for (let k = 0; k < t; k++) v.set(x, y, z + k, e === 0 ? (k === 0 ? 0xbdcfe8 : 0xdde8f6) : k === t - 1 ? (hashf(x >> 1, y >> 1, 5) < 0.12 ? 0xeef4ff : 0xf7faff) : 0xdde8f6, 3);
  }
}
// the hazard plinth: tangerine and ink, a stripe every 3 along the wall
const tnRoundHaz = (u, z) => (((u + z) / 3) | 0) % 2 ? 0xff8a3c : 0x2a2436;

// An apartment segment of a curved block: L along the run, D deep, st storeys (ground 13, then 12 each). Every face gets
// the same treatment, so it reads from any side: shop fronts under striped awnings, windows by bays (lit or dark per
// window, never per voxel), string courses, a cornice and a parapet, and a thick snow roof with chimneys and a tank.
function vTnRoundApt(L, D, st, seed) {
  const wall = TN_ROUND_WALLS[seed % TN_ROUND_WALLS.length], awn = TN_ROUND_AWN[(seed * 7 + 3) % TN_ROUND_AWN.length];
  const RZ = 13 + (st - 1) * 12, H = RZ + 12, v = new Vox(L + 4, D + 4, H), x0 = 2, y0 = 2, x1 = L + 2, y1 = D + 2;
  const trim = 0xfff1dc, dark = 0x4a4458, glass = 0x3c5878, glass2 = 0x56789a;
  // the face colour at u along the face (n: which face) and height z
  const face = (u, n, z, len) => {
    if (z < 2) return [tnRoundHaz(u, z), 1];
    if (u < 1 || u > len - 2) return [dark, 1]; // corner pilasters
    if (z < 13) { // shops: 8-wide bays, a lit window between pillars, a door now and then
      const b = ((u - 1) / 8) | 0, p = (u - 1) % 8;
      if (z === 12) return [dark, 1];
      if (p < 2) return [trim, 1];
      const door = hashf(b, n, seed + 4) < 0.25;
      if (z > 2 && z < 11) {
        if (door && p >= 4 && p <= 5) return [z > 8 ? 0xffd27a : 0x6a3a2a, z > 8 ? 2 : 1];
        if (!door && z < 10) return [p === 5 && z < 9 ? 0xf2a94e : z === 3 ? 0xf2a94e : 0xffd27a, 2];
      }
      return [tnRoundPick(wall, b, seed), 1];
    }
    const s = ((z - 13) / 12) | 0, h = (z - 13) % 12; // storey and height in it
    if (h === 0) return [trim, 1]; // string course
    if (z >= RZ - 1) return [dark, 1]; // cornice
    const b = ((u - 1) / 6) | 0, p = (u - 1) % 6, wc = tnRoundPick(wall, b + s * 5, seed + n);
    if (p >= 2 && p <= 4 && h >= 3 && h <= 9) {
      if (h === 3) return [trim, 1]; // sill
      const lit = hashf(b * 3 + n, s, seed + 11) < 0.5;
      if (p === 3 && h === 6) return [dark, 1];
      return lit ? [h > 6 ? 0xf2a94e : 0xffd27a, 2] : [h > 6 ? glass2 : glass, 1];
    }
    return [wc, 1];
  };
  for (let z = 0; z < RZ; z++) {
    for (let x = x0; x < x1; x++) { let [c, f] = face(x - x0, 0, z, L); v.set(x, y0, z, c, f); [c, f] = face(x1 - 1 - x, 2, z, L); v.set(x, y1 - 1, z, c, f); }
    for (let y = y0 + 1; y < y1 - 1; y++) { let [c, f] = face(y - y0, 1, z, D); v.set(x0, y, z, c, f); [c, f] = face(y1 - 1 - y, 3, z, D); v.set(x1 - 1, y, z, c, f); }
  }
  v.box(x0 + 1, y0 + 1, 0, x1 - 1, y1 - 1, RZ, dark); // the core
  // awnings: striped, two out from the shop windows, snow on top
  for (let x = x0 + 1; x < x1 - 1; x++) for (const [y, o] of [[y0 - 1, -1], [y1, 1]]) {
    const p = (x - x0 - 1) % 8; if (p < 2) continue;
    const c = (p >> 1) % 2 ? awn[0] : awn[1];
    v.set(x, y, 11, c); v.set(x, y + o, 10, c); v.set(x, y, 12, 0xf7faff, 3);
  }
  for (let y = y0 + 1; y < y1 - 1; y++) for (const [x, o] of [[x0 - 1, -1], [x1, 1]]) {
    const p = (y - y0 - 1) % 8; if (p < 2) continue;
    const c = (p >> 1) % 2 ? awn[0] : awn[1];
    v.set(x, y, 11, c); v.set(x + o, y, 10, c); v.set(x, y, 12, 0xf7faff, 3);
  }
  // snow on the window sills of the upper storeys (a voxel out from the wall)
  for (let s = 0; s < st - 1; s++) { const z = 13 + s * 12 + 3;
    for (let x = x0 + 1; x < x1 - 1; x++) { const p = (x - x0 - 1) % 6; if (p >= 2 && p <= 4) { v.set(x, y0 - 1, z, 0xf7faff, 3); v.set(x, y1, z, 0xf7faff, 3); } }
    for (let y = y0 + 1; y < y1 - 1; y++) { const p = (y - y0 - 1) % 6; if (p >= 2 && p <= 4) { v.set(x0 - 1, y, z, 0xf7faff, 3); v.set(x1, y, z, 0xf7faff, 3); } } }
  // parapet and the snow roof inside it
  for (let x = x0 - 1; x < x1 + 1; x++) for (let y = y0 - 1; y < y1 + 1; y++) {
    const e = x < x0 || x >= x1 || y < y0 || y >= y1; if (e) v.set(x, y, RZ - 1, dark);
    if (x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1) { v.set(x, y, RZ, trim); v.set(x, y, RZ + 1, 0xf7faff, 3); }
  }
  if (seed === 1 || seed === 4) { // a mansard: slate steps in from the parapet, lit dormers, snow on every step
    const slate = [0x56627a, 0x4a5466, 0x606c84];
    for (let k = 0; k < 6; k++) for (let x = x0 + k; x < x1 - k; x++) for (let y = y0 + k; y < y1 - k; y++) {
      if (x > x0 + k && x < x1 - k - 1 && y > y0 + k && y < y1 - k - 1) continue;
      const u = x === x0 + k || x === x1 - k - 1 ? y : x, dorm = k === 2 && (u - 1) % 6 >= 2 && (u - 1) % 6 <= 4;
      v.set(x, y, RZ + k, dorm ? 0xffd27a : mtPick(slate, (u >> 1) + k * 7, seed), dorm ? 2 : 1);
      if (hashf(x, y, k + seed) < 0.75 && !dorm) v.set(x, y, RZ + k + 1, k % 2 ? 0xf7faff : 0xdde8f6, 3);
    }
    v.box(x0 + 6, y0 + 6, RZ, x1 - 6, y1 - 6, RZ + 6, 0x4a5466);
    tnRoundCap(v, x0 + 6, y0 + 6, x1 - 6, y1 - 6, RZ + 6, 2);
    return v;
  }
  tnRoundCap(v, x0 + 1, y0 + 1, x1 - 1, y1 - 1, RZ, 2);
  // roof furniture: chimney stacks (brick, snow top, a lit pot), a round tank, a skylight
  const r = mulberry32(seed * 31 + 7);
  const nC = 1 + ((r() * 2) | 0);
  for (let k = 0; k < nC; k++) {
    const cx = x0 + 3 + ((r() * (L - 8)) | 0), cy = r() < 0.5 ? y0 + 2 : y1 - 5;
    v.box(cx, cy, RZ, cx + 3, cy + 3, RZ + 6, (x, y, z) => z === RZ + 5 ? 0x4a4458 : mtPick(TN.brick, z >> 1, k));
    tnRoundCap(v, cx, cy, cx + 3, cy + 3, RZ + 6, 1);
  }
  if (r() < 0.6 && L > 22) { // water tank on legs
    const tx = x1 - 7, ty = (y0 + y1) / 2;
    for (const [a, b] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) v.box(Math.round(tx + a), Math.round(ty + b), RZ + 2, Math.round(tx + a) + 1, Math.round(ty + b) + 1, RZ + 5, 0x3e4858);
    v.cyl(tx, ty, RZ + 5, RZ + 10, 3.2, (x, y, z) => z % 2 ? 0x8a5a3a : 0x7a4a30);
    v.cyl(tx, ty, RZ + 10, RZ + 12, t => 3.4 - t * 1.6, 0xf7faff, 3);
  } else { // a skylight with a warm glow, snow banked round it
    const sx = x0 + 4 + ((r() * (L - 14)) | 0), sy = ((y0 + y1) >> 1) - 2;
    v.box(sx - 1, sy - 1, RZ + 2, sx + 7, sy + 5, RZ + 3, 0xdde8f6, 3);
    v.box(sx, sy, RZ + 2, sx + 6, sy + 4, RZ + 4, (x, y) => (x + y) % 3 ? 0xffd27a : 0xf2a94e, 2);
  }
  return v;
}
// the segments: L, D, storeys, palette seed. Two of each height, so a block steps up and down along its curve
[[26, 22, 3, 0], [24, 22, 4, 1], [26, 22, 5, 2], [24, 22, 3, 3], [26, 22, 4, 4], [24, 22, 3, 5]]
  .forEach(([L, D, st, s], k) => def('tn_round_apt' + k, { N: 48, col: 12, outline: 'soft' }, () => vTnRoundApt(L, D, st, s)));

// The flatiron at the nose of a block: a wedge whose rounded tip points up the run (x = 0), five storeys, a café under a
// rose awning round the tip, a clock on the tip's top storey, and a lemon star sign on the roof: the piece's name.
function vTnRoundNose() {
  const L = 50, W = 46, cy = 23, H = 13 + 4 * 12, v = new Vox(L, W, H + 16);
  const hw = (x) => Math.min(20, 3 + x * 0.62 - (x < 3 ? (3 - x) * 0.6 : 0)); // half-width at x: the tip is round
  const wall = TN_ROUND_WALLS[3], trim = 0xfff1dc, dark = 0x4a4458;
  const RZ = H;
  for (let x = 0; x < L; x++) {
    const w = hw(x);
    for (let y = 0; y < W; y++) {
      const dy = Math.abs(y + 0.5 - cy); if (dy > w) continue;
      const edge = dy > w - 1.2 || x === 0 || x === L - 1;
      for (let z = 0; z < RZ; z++) {
        if (!edge) { v.set(x, y, z, dark); continue; }
        // u along the outline: from the tip back along each side; the end face across y
        const u = x === L - 1 ? y : Math.round(x * 1.1 + (y < cy ? 0 : 60)), sideS = y < cy ? 0 : 1;
        let c, f = 1;
        if (z < 2) c = tnRoundHaz(u, z);
        else if (z < 13) {
          const p = u % 7;
          if (z === 12) c = dark; else if (z === 11 && x < 30) c = (u >> 1) % 2 ? 0xe8507a : trim; // the café awning band
          else if (p < 2) c = trim; else if (z > 2 && z < 10) { c = z < 4 ? 0xf2a94e : 0xffd27a; f = 2; } else c = mtPick(wall, u >> 3, 2);
        } else {
          const s = ((z - 13) / 12) | 0, h = (z - 13) % 12, p = u % 6;
          if (h === 0) c = trim; else if (z >= RZ - 2) c = dark;
          else if (x < 4 && s === 3 && h > 1) c = wall[0]; // the clock storey on the tip
          else if (p >= 2 && p <= 4 && h >= 3 && h <= 9) {
            if (h === 3) c = trim; else { const lit = hashf(u / 6 | 0, s * 2 + sideS, 23) < 0.55; c = lit ? (h > 6 ? 0xf2a94e : 0xffd27a) : (h > 6 ? 0x56789a : 0x3c5878); f = lit ? 2 : 1; }
          } else c = mtPick(wall, (u / 6 | 0) + s * 5, 3);
        }
        v.set(x, y, z, c, f);
      }
    }
  }
  // the clock: a round face on the tip, ink hands at ten to two, a lit rim
  const cz = 13 + 3 * 12 + 6;
  for (let y = 0; y < W; y++) for (let z = cz - 6; z <= cz + 6; z++) {
    const d = Math.hypot(y + 0.5 - cy, z + 0.5 - cz - 0.5); if (d > 5.6) continue;
    const c = d > 4.6 ? 0x2a2436 : (Math.abs(y + 0.5 - cy) < 0.8 && z > cz && z < cz + 5) || (z === cz && y + 0.5 - cy > 0 && y + 0.5 - cy < 4) ? 0x2a2436 : 0xfff6d8;
    v.set(0, y, z, c, d > 4.6 ? 1 : 2); v.set(1, y, z, 0x4a4458);
  }
  // a parapet and the snow roof
  for (let x = 0; x < L; x++) for (let y = 0; y < W; y++) {
    const dy = Math.abs(y + 0.5 - cy), w = hw(x); if (dy > w) continue;
    const e = dy > w - 1.2 || x === 0 || x === L - 1;
    if (e) { v.set(x, y, RZ, trim); v.set(x, y, RZ + 1, 0xdde8f6, 3); }
    else { v.set(x, y, RZ, 0xdde8f6, 3); v.set(x, y, RZ + 1, hashf(x >> 1, y >> 1, 4) < 0.1 ? 0xeef4ff : 0xf7faff, 3); }
  }
  // the star sign: an eight-point star lying on a steel frame above the roof, lemon and lit, readable from straight up
  const sx = 16, sz = RZ + 8;
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) v.box(sx + a, cy + b, RZ + 2, sx + a + 1, cy + b + 1, sz, 0x3e4858);
  for (let x = sx - 10; x <= sx + 10; x++) for (let y = cy - 10; y <= cy + 10; y++) {
    const dx = x + 0.5 - sx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
    const R = 4 + 6 * Math.pow(Math.abs(Math.cos(an * 4)), 3);
    if (r > R) continue;
    v.set(x, y, sz, r > R - 1.2 ? 0xff8a3c : 0xffd84a, 2); v.set(x, y, sz - 1, 0x3e4858);
  }
  // chimney at the back
  v.box(L - 8, cy - 2, RZ, L - 4, cy + 2, RZ + 7, (x, y, z) => mtPick(TN.brick, z >> 1, 1)); tnRoundCap(v, L - 8, cy - 2, L - 4, cy + 2, RZ + 7, 1);
  return v;
}
def('tn_round_nose', { N: 48, col: 14, outline: 'soft' }, () => vTnRoundNose());

// The fountain: our own monument. Three rings of stone steps, a basin frozen over (cracked ice, icicles spilling over
// the coping), a stone column with a mid bowl hung with icicles, a lantern cage at the top lit warm, and a lemon star
// lying flat on its cap so it reads from straight overhead. Four small lamps on the rim. 72 x 72 x 70
function vTnRoundFountain() {
  const S = 72, c = 36, v = new Vox(S, S, 70);
  const stone = TN.stone, stoneD = 0x8a8498, cream = 0xfff1dc, ice = 0xbfe6f2, iceD = 0x8cc8e0;
  // steps: each ring's tread lighter, its riser darker; snow drifted on the up-run side
  const rings = [[35, 0, 2], [31, 2, 4], [27, 4, 6]];
  for (const [r, z0, z1] of rings) v.cyl(c, c, z0, z1, r, (x, y, z) => {
    const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
    if (z === z1 - 1 && d < r - 1) { const an = Math.atan2(y + 0.5 - c, x + 0.5 - c); return Math.cos(an) < -0.2 && hashf((an * 9) | 0, z, 3) < 0.7 ? 0xf7faff : mtPick(stone, ((an * r / 3) | 0) + z, 4); }
    return z === z1 - 1 ? stone[2] : stoneD;
  });
  // basin wall with a cream coping, ice inside
  v.cyl(c, c, 6, 12, 24, (x, y, z) => { const d = Math.hypot(x + 0.5 - c, y + 0.5 - c); return d < 21 ? null : z === 11 ? cream : mtPick(stone, ((Math.atan2(y - c, x - c) * 8) | 0) + z, 6); });
  v.cyl(c, c, 6, 10, 21, (x, y, z) => {
    if (z < 9) return iceD;
    const a = Math.sin((x * 0.7 + y * 0.4)) * Math.sin(y * 0.5 - x * 0.2);
    return Math.abs(a) < 0.06 ? 0xffffff : hashf(x >> 1, y >> 1, 8) < 0.2 ? 0xd8f2fa : ice;
  });
  // icicles over the coping, frozen spill down the steps every 30 degrees
  for (let k = 0; k < 24; k++) {
    const an = k / 24 * TAU, x = Math.round(c + Math.cos(an) * 24.5), y = Math.round(c + Math.sin(an) * 24.5), len = 2 + ((hashf(k, 1, 2) * 4) | 0);
    for (let z = 11; z > 11 - len; z--) v.set(x, y, z, z === 11 - len + 1 ? 0xffffff : ice, 1);
    if (k % 3 === 0) for (let r = 25; r < 31; r++) { const xx = Math.round(c + Math.cos(an) * r), yy = Math.round(c + Math.sin(an) * r); v.set(xx, yy, r < 28 ? 4 : 2, ice); }
  }
  // the column: banded stone, a bowl halfway up with icicles, a lantern at the top
  v.cyl(c, c, 10, 52, t => t < 0.05 ? 4.5 : 2.6, (x, y, z) => z % 8 === 0 ? cream : mtPick(stone, z >> 2, 7));
  v.cyl(c, c, 26, 29, t => 4 + t * 6, (x, y, z) => z === 28 ? 0xdde8f6 : stone[0]);
  v.cyl(c, c, 29, 30, 8.5, ice); v.cyl(c, c, 30, 31, 7, 0xf7faff, 3);
  for (let k = 0; k < 12; k++) { const an = k / 12 * TAU, x = Math.round(c + Math.cos(an) * 9.5), y = Math.round(c + Math.sin(an) * 9.5); for (let z = 28; z > 23 - (k % 3); z--) v.set(x, y, z, z < 24 ? 0xffffff : ice); }
  // lantern cage
  v.cyl(c, c, 52, 54, 5, 0x2a2436);
  for (const [a, b] of [[-4, -4], [3, -4], [-4, 3], [3, 3]]) v.box(c + a, c + b, 54, c + a + 1, c + b + 1, 62, 0x2a2436);
  v.box(c - 3, c - 3, 54, c + 3, c + 3, 62, (x, y, z) => (z === 58) ? 0xf2a94e : 0xffd27a, 2);
  v.cyl(c, c, 62, 64, t => 6 - t * 2, 0x2a2436);
  v.cyl(c, c, 64, 65, 4, 0xf7faff, 3);
  // the star, flat on the cap, a little bigger than the cap so its points show
  for (let x = c - 11; x <= c + 11; x++) for (let y = c - 11; y <= c + 11; y++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
    const R = 3.5 + 7.5 * Math.pow(Math.abs(Math.cos(an * 2.5)), 4);
    if (r <= R) v.set(x, y, 66, r > R - 1.3 ? 0xff8a3c : 0xffd84a, 2);
  }
  v.box(c, c, 65, c + 1, c + 1, 66, 0xffd84a, 2);
  // four lamps on the coping
  for (let k = 0; k < 4; k++) { const an = k / 4 * TAU + Math.PI / 4, x = Math.round(c + Math.cos(an) * 23), y = Math.round(c + Math.sin(an) * 23);
    v.box(x, y, 12, x + 1, y + 1, 19, 0x2a2436); v.box(x - 1, y - 1, 19, x + 2, y + 2, 21, 0xffd27a, 2); v.set(x, y, 21, 0x2a2436); }
  return v;
}
def('tn_round_fountain', { N: 32, col: 30, outline: 'soft' }, () => vTnRoundFountain());

// Tram shelter: steel frame, glass back with a glint, a bench, a lit cyan sign at the up-run end with our tram mark,
// a snow slab roof. 34 x 12 x 24
function vTnRoundTram() {
  const L = 34, D = 12, v = new Vox(L, D, 25), steel = 0x3e4858, glass = 0x8cb8d4;
  for (const x of [1, L - 2]) for (const y of [1, D - 2]) v.box(x, y, 0, x + 1, y + 1, 19, steel);
  for (let x = 2; x < L - 2; x++) for (let z = 2; z < 17; z++) v.set(x, D - 2, z, (x + z) % 9 === 0 ? 0xffffff : z === 2 || z === 16 ? steel : glass);
  for (let y = 3; y < D - 2; y++) for (let z = 2; z < 17; z++) v.set(L - 2, y, z, (y + z) % 7 === 0 ? 0xffffff : glass);
  v.box(5, 6, 5, L - 6, 9, 6, 0x9a6238); v.box(6, 8, 6, L - 7, 9, 9, 0x8c5730); // bench
  v.box(0, 0, 19, L, D, 21, 0x4a4458); tnRoundCap(v, 0, 0, L, D, 21, 3);
  // sign on a post at the up-run end: cyan panel, a white tram drawn on it, lit
  v.box(2, 0, 0, 3, 1, 26, steel);
  for (let y = -2; y < 5; y++) for (let z = 15; z < 23; z++) {
    const yy = y + 2, inner = yy > 0 && yy < 6 && z > 15 && z < 22;
    const tram = inner && ((z >= 17 && z <= 20 && yy >= 1 && yy <= 5) || (z === 21 && yy === 3)) && !(z === 19 && (yy === 2 || yy === 4));
    v.set(2, y + 2, z, tram ? 0xffffff : inner ? 0x3cc4cc : 0x2a2436, inner ? 2 : 1);
  }
  return v;
}
def('tn_round_tram', { N: 32, col: 8, outline: 'soft' }, () => vTnRoundTram());

// Snowed-in car: a little rounded hatchback in our palette, wheels lost in the drift, a thick cap on the roof and
// bonnet, lamps at both ends. 24 x 13 x 13
function vTnRoundCar(body, bodyD) {
  const v = new Vox(26, 15, 13), x0 = 1, y0 = 1;
  for (let x = 0; x < 24; x++) for (let y = 0; y < 13; y++) {
    const ex = Math.min(x, 23 - x), ey = Math.min(y, 12 - y);
    if (ex + ey < 2) continue;
    const roof = x > 6 && x < 19, h = roof ? 9 : 5;
    for (let z = 1; z < h; z++) {
      let c = z < 3 ? bodyD : body;
      if (roof && z > 5 && (ey === 0 || ex <= 7)) c = 0x3c5878; // glass band
      if (z === 3 && ey > 1 && ex === 0) c = x < 12 ? 0xfff6d8 : 0xe8507a; // head and tail lamps
      v.set(x0 + x, y0 + y, z, c, z === 3 && ex === 0 && ey > 1 && x < 12 ? 2 : 1);
    }
  }
  for (const xx of [5, 18]) for (const yy of [0, 12]) v.box(x0 + xx - 2, y0 + yy, 0, x0 + xx + 2, y0 + yy + 1, 3, 0x2a2436);
  tnRoundCap(v, x0 + 7, y0 + 1, x0 + 19, y0 + 12, 9, 3);
  tnRoundCap(v, x0 + 1, y0 + 2, x0 + 7, y0 + 11, 5, 2); tnRoundCap(v, x0 + 19, y0 + 2, x0 + 23, y0 + 11, 5, 1);
  // drift banked along one side and the up-run end
  for (let x = 0; x < 26; x++) for (let z = 0; z < 5 - Math.abs(x - 12) / 4; z++) v.set(x, 14, z, z > 2 ? 0xf7faff : 0xdde8f6, 3);
  return v;
}
def('tn_round_car0', { N: 32, col: 8, outline: 'soft' }, () => vTnRoundCar(0xe8507a, 0xb83a60));
def('tn_round_car1', { N: 32, col: 8, outline: 'soft' }, () => vTnRoundCar(0x3cc4cc, 0x2a8a9a));

// Trolleybus stranded in the snow: cream and teal, a lit window band, two trolley poles reaching up off the roof,
// snow thick on top. 62 x 16 x 26
function vTnRoundBus() {
  const L = 62, D = 16, v = new Vox(L, D, 27), teal = 0x2a8a9a, cream = 0xfff1dc;
  for (let x = 0; x < L; x++) for (let y = 0; y < D; y++) {
    const ex = Math.min(x, L - 1 - x), ey = Math.min(y, D - 1 - y); if (ex + ey < 1) continue;
    for (let z = 2; z < 17; z++) {
      const sh = ex === 0 || ey === 0;
      let c = z < 6 ? teal : z < 7 ? cream : z < 13 ? (sh ? ((x % 7 === 0 && ey === 0) ? cream : 0xffd27a) : 0x4a4458) : z < 14 ? cream : teal, f = 1;
      if (sh && z >= 7 && z < 13 && c === 0xffd27a) { f = 2; if (z > 10) c = 0xf2a94e; if (hashf(x / 7 | 0, y, 3) < 0.35) { c = 0x3c5878; f = 1; } }
      if (ex === 0 && z >= 7 && z < 13) { c = 0x3c5878; f = 1; } // windscreens
      if (ex === 0 && z === 4 && ey > 2) { c = 0xfff6d8; f = 2; }
      v.set(x, y, z, c, f);
    }
  }
  for (const xx of [10, 48]) for (const yy of [0, D - 1]) v.box(xx - 3, yy, 0, xx + 3, yy + 1, 4, 0x2a2436);
  tnRoundCap(v, 1, 1, L - 1, D - 1, 17, 3);
  for (const y of [5, 10]) v.line(40, y, 19, 8, y, 26, 0x2a2436);
  v.box(38, 4, 18, 44, 12, 20, 0x3e4858);
  for (let x = 0; x < L; x++) for (let z = 0; z < 4; z++) v.set(x, D - 1, z, 0xf7faff, 3);
  return v;
}
def('tn_round_bus', { N: 48, col: 12, outline: 'soft' }, () => vTnRoundBus());

// Double street lamp: an iron post on a stepped foot, a scroll bracket, two warm lanterns. 13 x 5 x 30
function vTnRoundLamp() {
  const v = new Vox(13, 5, 30), iron = 0x2a2436;
  v.box(4, 0, 0, 9, 5, 2, 0x4a4458); v.box(5, 1, 2, 8, 4, 4, iron); v.box(6, 1, 4, 8, 3, 24, (x, y, z) => z % 6 === 0 ? 0xfff1dc : 0x4a5466); v.box(5, 1, 9, 8, 4, 10, 0xfff1dc);
  for (const o of [-1, 1]) { v.line(6.5, 2, 23, 6.5 + o * 4, 2, 25, iron); v.set(6 + o * 5, 2, 25, iron); v.set(6 + o * 5, 2, 24, iron);
    v.box(6 + o * 5 - 1, 1, 21, 6 + o * 5 + 2, 4, 24, (x, y, z) => z === 21 ? 0xf2a94e : 0xffd27a, 2); v.box(6 + o * 5 - 1, 1, 24, 6 + o * 5 + 2, 4, 25, 0xf7faff, 3); }
  v.box(6, 2, 24, 7, 3, 28, iron); v.set(6, 2, 28, 0xffd84a, 2);
  return v;
}
def('tn_round_lamp', { N: 16, col: 1.5 }, () => vTnRoundLamp());

// Hot drinks kiosk: an octagon with a striped rose and cream roof under snow, a lit hatch with cups on the counter. 20 x 20 x 26
function vTnRoundKiosk() {
  const v = new Vox(20, 20, 27), c = 10;
  v.cyl(c, c, 0, 14, 8, (x, y, z) => { const an = Math.atan2(y + 0.5 - c, x + 0.5 - c);
    if (z < 2) return tnRoundHaz(((an + 4) * 6) | 0, z);
    if (Math.cos(an) < -0.6 && z > 4 && z < 11) return z === 5 ? 0x9a6238 : z === 6 && ((an * 20) | 0) % 2 ? 0xfff1dc : 0xffd27a; // the hatch faces up the run
    return ((an * 8 / TAU + 8) | 0) % 2 ? 0x2a8a6a : 0x247a5e; });
  v.cyl(c, c, 14, 21, t => 10 - t * 8.5, (x, y, z) => { const an = Math.atan2(y + 0.5 - c, x + 0.5 - c); return (((an + Math.PI) / TAU * 12) | 0) % 2 ? 0xe8507a : 0xfff1dc; });
  v.cyl(c, c, 15, 22, t => 9 - t * 8, 0xf7faff, 3);
  v.box(c, c, 22, c + 1, c + 1, 26, 0x2a2436); v.set(c, c, 26, 0xffd84a, 2);
  return v;
}
def('tn_round_kiosk', { N: 32, col: 9, outline: 'soft' }, () => { const v = vTnRoundKiosk(); v.paint((x, y, z, col) => { if (col === 0xffd27a) v.f[v.i(x, y, z)] = 2; }); return v; });

// Courtyard lime: a bare crown over a round iron grate, snow along the boughs. 22 x 22 x 30
def('tn_round_ctree', { N: 16, col: 4 }, () => {
  const v = new Vox(22, 22, 30), c = 11, r = mulberry32(19), bark = 0x5a4a44;
  v.cyl(c, c, 0, 1, 5, (x, y) => (x + y) % 2 ? 0x2a2436 : 0x4a4458);
  v.cyl(c, c, 0, 16, 1.3, bark);
  for (let k = 0; k < 9; k++) { const an = k / 9 * TAU + r() * 0.5, z0 = 12 + r() * 8, len = 5 + r() * 4;
    const x1 = c + Math.cos(an) * len, y1 = c + Math.sin(an) * len, z1 = Math.min(29, z0 + len);
    v.line(c, c, z0, x1, y1, z1, bark);
    for (let j = 0; j < 3; j++) { const a2 = an + (r() - 0.5) * 1.6; v.line(x1, y1, z1, x1 + Math.cos(a2) * 3, y1 + Math.sin(a2) * 3, Math.min(29, z1 + 2), 0x6b5a4c); } }
  return v.snow(0.55, 21);
});

// Hazard bollard: ink and tangerine bands, a snow cap. The solid kerb of the blocks. 3 x 3 x 8
def('tn_round_bollard', { N: 8, col: 3 }, () => {
  const v = new Vox(3, 3, 9);
  v.box(0, 0, 0, 3, 3, 8, (x, y, z) => ((z >> 1) % 2 ? 0xff8a3c : 0x2a2436));
  v.box(0, 0, 8, 3, 3, 9, 0xf7faff, 3);
  return v;
});

// the new light sources
Object.assign(LIGHT_SRC, {
  tn_round_lamp: { c: '#ffc070', dz: 24, sz: 1, a: 0.85 },
  tn_round_fountain: { c: '#ffd88a', dz: 58, sz: 2.2, a: 0.9 },
  tn_round_tram: { c: '#7ae0ff', dz: 18, sz: 0.6, a: 0.6 },
  tn_round_kiosk: { c: '#ffb060', dz: 10, sz: 0.8, a: 0.6 },
  tn_round_nose: { c: '#ffd27a', dz: 6, sz: 1.3, a: 0.5 },
});

// the fountain as a prop, so bots round it (botSolids) and the meander stays out of the square
Object.assign(PROPS, {
  tn_round_mon: {
    name: 'Star fountain', what: 'a frozen fountain with a lantern column in the middle of the round square',
    role: ['obstacle', 'landmark'], size: [72, 72, 70], token: 'Ptnroundmon[@lat]', opts: {},
    pieces() { return [{ m: getModel('tn_round_fountain'), ds: 0, dl: 0, rot: 0, col: 30, sort: 'up' }]; },
    botSolids() { return [{ ds: 0, dl: 0, r: 44 }]; },
  },
});
Object.assign(PROP_TOK, { tnroundmon: ['tn_round_mon', null] });

// ---------- the piece ----------
// turns in real distance [at, len (as walked: a whole number of STEPs), token]
const TN_ROUND_TURNS = [[60, 124, 'l10:720'], [2300, 148, 'r12:700']];
const TN_ROUND_REAL = 2600, TN_ROUND_LEN = TN_ROUND_REAL - TN_ROUND_TURNS.reduce((a, t) => a + t[1], 0);
// real distance -> script distance (scriptSeq does not count a turn's length)
const tnRoundD = (d) => d - TN_ROUND_TURNS.reduce((a, [at, L]) => a + (d >= at + L ? L : d > at ? d - at : 0), 0);
// the run's half-width at real distance d (the w tokens below, eased over 240)
const tnRoundHw = (d) => d < 250 ? 110 : d < 490 ? lerp(110, 270, (d - 250) / 240) : d < 1960 ? 270 : d < 2200 ? lerp(270, 110, (d - 1960) / 240) : 110;
// the round square: the fountain at MON_D, the blocks between the avenues from ISL0 to ISL1
const TN_ROUND = { MON: 720, ISL0: 1000, ISL1: 1800, IL: 128, IHW: 54, LANE: [186, 270], KICK: 905 };
// a block's facade offset from its middle at d: round nose, full, tapered tail
function tnRoundFacade(d) {
  const { ISL0, ISL1 } = TN_ROUND, a = d - ISL0, b = ISL1 - d;
  if (a < 86) return 0;
  return Math.min(44, 24 + (a - 86) * 0.3, 16 + Math.max(0, b - 30) * 0.4);
}

function tnRoundBuild() {
  const T = TN_ROUND, objs = [], O = (m, ds, lat, rot, fl) => objs.push({ m, ds, lat, rot: rot || 0, fl });
  const apt = (k) => 'tn_round_apt' + (k % 6);
  let ak = 0;
  // a row of segments along a curve lat(d), from d0 to d1, every step: rot follows the curve
  const row = (d0, d1, latF, step = 25) => { for (let d = d0; d <= d1; d += step) { const l = latF(d), sl = (latF(d + 4) - latF(d - 4)) / 8; O(apt((hashf(ak++, (d / 7) | 0, 61) * 6) | 0), d, l, Math.atan(sl)); } };
  // the square: a ring of blocks round the fountain that bows out past the run's edge, and the necks' street walls
  const RING = 400, ringLat = (d, sd) => sd * Math.max(tnRoundHw(d) + 26, Math.sqrt(Math.max(0, RING * RING - (d - T.MON) * (d - T.MON))) * 0.92);
  for (const sd of [-1, 1]) {
    row(20, 1000, d => ringLat(d, sd));
    row(1020, 1800, d => sd * 296);
    row(1820, 2600, d => sd * (tnRoundHw(d) + 26));
    // lamps on the kerb of the square and the necks
    for (let d = 80 + (sd > 0 ? 45 : 0); d < 2580; d += 90) O('tn_round_lamp', d, sd * (tnRoundHw(d) + 8), sd > 0 ? Math.PI : 0);
  }
  // the second ring of roofs behind: what a wide window shows
  for (const sd of [-1, 1]) row(40, 2560, d => sd * (d > 300 && d < 2050 ? Math.max(336, Math.abs(ringLat(d, 1)) + 34) : tnRoundHw(d) + 62), 27);
  // the blocks between the avenues: a flatiron at the nose, curved facades both sides, a short end block, bollards on the kerb
  for (const sd of [-1, 1]) {
    const L = sd * T.IL;
    O('tn_round_nose', T.ISL0 + 62, L, 0);
    for (const f of [-1, 1]) {
      row(T.ISL0 + 104, T.ISL1 - 30, d => L + f * tnRoundFacade(d), 23);
      // the kerb: bollards from the nose round to the tail
      for (let d = T.ISL0 + 40; d < T.ISL1 - 12; d += 11) {
        const nose = d < T.ISL0 + 100 ? Math.min(20, 3 + (d - T.ISL0 - 37) * 0.62) + 4 : 0;
        O('tn_round_bollard', d, L + f * Math.max(nose, tnRoundFacade(d) + 13));
      }
      for (let d = T.ISL0 + 150; d < T.ISL1 - 60; d += 120) O('tn_round_lamp', d, L + f * (tnRoundFacade(d) + 14), f > 0 ? Math.PI : 0);
    }
    O('tn_round_apt3', T.ISL1 - 22, L, Math.PI / 2);
    for (let l = -12; l <= 12; l += 8) O('tn_round_bollard', T.ISL1 - 6, L + l);
  }
  // traffic refuges round the ring, between the lines the bots ride: a kerb of bollards round a snowy planter and a lamp
  for (const [d, l] of [[380, -118], [380, 118], [520, -185], [520, 185], [890, -200], [890, 200]]) {
    O('tn_round_lamp', d, l, 0); O('tn_round_ctree', d + 16, l, 0);
    for (let k = 0; k < 10; k++) { const an = k / 10 * TAU; O('tn_round_bollard', d + 8 + Math.cos(an) * 22, l + Math.sin(an) * 13); }
  }
  // a ring of lamps round the fountain, clear of the lines round it
  for (const a of [50, 90, 130]) for (const sd of [-1, 1]) O('tn_round_lamp', T.MON + Math.cos(a * Math.PI / 180) * 118, sd * Math.sin(a * Math.PI / 180) * 118, sd * a * Math.PI / 180);
  // a trolleybus stranded on the ring, cars parked round it
  O('tn_round_bus', 470, -205, -0.55); O('tn_round_car0', 430, 196, 0.5); O('tn_round_car1', 700, 236, 1.4); O('tn_round_car0', 735, -240, 1.6);
  // the square's furniture: kiosks, a tram stop and cars at the kerb, benches of cars round the ring
  O('tn_round_tram', 150, -(110 + 14), Math.PI); O('tn_round_kiosk', 330, 214, 0); O('tn_round_kiosk', 560, -300, 0);
  O('tn_round_car0', 600, 232, 0.3); O('tn_round_car1', 860, -236, -0.25); O('tn_round_car1', 200, 124, 0);
  O('tn_round_tram', 1300, 282, 0); O('tn_round_car0', 1560, 280, 0); O('tn_round_car0', 1700, -282, Math.PI);
  O('tn_round_kiosk', 1900, -250, 0); O('tn_round_car1', 2060, 196, 0.4);
  O('tn_round_tram', 2330, 124, 0); O('tn_round_bus', 2480, -150, Math.PI - 0.08); O('tn_round_car0', 2540, 126, 0);
  // ground: curved setts round the fountain, coursed setts elsewhere, snow over most of it; the ring's lane lines,
  // zebra crossings at the avenue mouths, the boulevard's centre line, the tram lane's ice and rails, ruts in the necks
  const paint = (d, lat, cs) => {
    const n = vnoise(d * 0.028, lat * 0.028, 311), n2 = vnoise(d * 0.07, lat * 0.07, 312), al = Math.abs(lat);
    const dm = d - T.MON, rr = Math.hypot(dm, lat), hw = tnRoundHw(d);
    const inIsl = d > T.ISL0 && d < T.ISL1 && Math.abs(al - T.IL) < T.IHW;
    const ice = d > T.ISL0 - 20 && d < T.ISL1 + 20 && lat > T.LANE[0] && lat < T.LANE[1];
    let r = cs[0], g = cs[1], b = cs[2];
    // pavement showing through: more where the snow is thin, and along the kerbs
    // crisp patches (a soft edge reads as cloud shadow at night), a cleared strip along every kerb
    const kerb = (al > hw - 14 && al < hw + 40) || (d > T.ISL0 + 20 && d < T.ISL1 - 10 && Math.abs(al - T.IL) < T.IHW + 12 && Math.abs(al - T.IL) > T.IHW - 4);
    let bare = Math.max(n > 0.56 ? 0.85 : n > 0.53 ? (n - 0.53) / 0.03 * 0.85 : 0, kerb && n2 > 0.28 ? 0.8 : 0);
    if (ice) bare = 0;
    if (bare > 0) {
      let k, kd;
      if (rr < 420 && d < T.ISL0) { // curved setts round the fountain
        const ring = Math.floor(rr / 5), an = Math.atan2(lat, dm), u = an * rr / 6 + (ring % 2) * 0.5;
        k = hashf(ring, Math.floor(u), 41); kd = (rr % 5 < 0.9) || (u - Math.floor(u) < 0.14);
      } else { // coursed setts across the run
        const row = Math.floor(d / 4), u = (lat + 1000) / 7 + (row % 2) * 0.5;
        k = hashf(row, Math.floor(u), 43); kd = (d % 4 < 0.8) || (u - Math.floor(u) < 0.12);
      }
      const st = kd ? [150, 144, 166] : k < 0.33 ? [200, 194, 212] : k < 0.66 ? [188, 182, 202] : [212, 206, 222];
      r += (st[0] - r) * bare; g += (st[1] - g) * bare; b += (st[2] - b) * bare;
    }
    // the fountain's stone apron stepping down to the kicker
    if (dm > 30 && dm < T.KICK - T.MON && al < 34 - (dm - 30) * 0.05) { const e = (dm % 12) < 1.6; const c = e ? 150 : 214; r += (c - r) * 0.55; g += (c - 4 - g) * 0.55; b += (c + 12 - b) * 0.55; }
    // lane lines: white dashes round the ring at two radii, lemon at the fountain kerb
    if (d < T.ISL0 - 30 && d > 300) {
      const an = Math.atan2(lat, dm);
      for (const R0 of [150, 250]) if (Math.abs(rr - R0) < 1.6 && Math.floor(an * R0 / 14) % 2 === 0) { r = 238; g = 240; b = 250; }
      if (rr > 36 && rr < 41) { const k = Math.floor((Math.atan2(lat, dm) + Math.PI) * 38 / 6) % 2; r = k ? 255 : 42; g = k ? 138 : 36; b = k ? 60 : 54; } // the fountain's kerb: solid
    }
    // zebra crossings across the three avenue mouths and the exit
    for (const zd of [T.ISL0 - 14, T.ISL1 + 40]) if (Math.abs(d - zd) < 12 && Math.floor((lat + 1000) / 6) % 2 === 0 && !inIsl) { r = r * 0.3 + 240 * 0.7; g = g * 0.3 + 242 * 0.7; b = b * 0.3 + 250 * 0.7; }
    // the boulevard's centre line
    if (d > T.ISL0 + 20 && d < T.ISL1 && al < 1.2 && Math.floor(d / 18) % 2 === 0) { r = 238; g = 240; b = 250; }
    // the tram lane: bare blue ice, cracks and glints, two dark rails set in it, a lemon kerb line along its inner edge
    if (ice) {
      r += (150 - r) * 0.62; g += (204 - g) * 0.62; b += (240 - b) * 0.62;
      if (Math.abs(Math.sin(d * 0.021 + lat * 0.05 + 2 * Math.sin(lat * 0.03)) * Math.sin(d * 0.009 - lat * 0.04)) < 0.008) { r *= 0.8; g *= 0.85; b *= 0.92; }
      if (hashf(Math.floor(d / 3), Math.floor(lat / 3), 77) < 0.012) { r = 250; g = 254; b = 255; }
      for (const rl of [210, 216, 240, 246]) if (Math.abs(lat - rl) < 0.9) { r = 74; g = 84; b = 102; }
      if (Math.abs(lat - T.LANE[0] - 2) < 1.4) { r = 255; g = 214; b = 80; }
    }
    // the necks: a pair of tyre ruts each way
    if ((d < 300 || d > 2150) && [-56, -44, 44, 56].some(q => Math.abs(lat - q) < 3)) { r *= 0.9; g *= 0.9; b *= 0.93; }
    cs[0] = r; cs[1] = g; cs[2] = b;
  };
  // the course: real distances, shifted past the turns for scriptSeq
  const ev = [
    [0, 'g0.32'], ...TN_ROUND_TURNS.map(([d, , t]) => [d, t]),
    [250, 'w540'], [420, 'g0.26'], [T.MON, 'Ptnroundmon@0'], [T.KICK, 'K2@0'],
    // right island first, so the pro bot takes the rail line and the clean bot the boulevard (51_bots island order)
    [T.ISL0, `i${T.ISL1 - T.ISL0}@${T.IL}:${T.IHW}:v i${T.ISL1 - T.ISL0}@${-T.IL}:${T.IHW}:v`],
    // the promenade: curved handrails and a bench box
    [1090, 'R280@-208,-236,-246,-226^m:gold'], [1470, 'R170@-236,-218,-208^b'], [1640, 'R150@-212,-238,-230^m:gold'],
    // the boulevard: two more kickers
    [1270, 'K1@0'], [1540, 'K2@-6'],
    // the square again, then the exit neck
    [1900, 'R180@40,12,-22^b:gold'], [1960, 'w220'], [2100, 'g0.32'], [2470, 'K1@0'],
  ].map(([d, t]) => [tnRoundD(d), t]);
  const room = {
    col: '#e4e8f4', tint: 0.3, offTint: 0.3, amb: '#5a62a6', clear: true, objs, paint,
    light: ['#ffc070', '#ffdca0'], lightLats: [-0.84, 0, 0.84], lightStep: 260, lightA: 0.45,
    lanes: [{ l0: T.LANE[0], l1: T.LANE[1], boost: 0.09, ds0: T.ISL0 - 20, ds1: T.ISL1 + 20 }],
    blockHouses: ['tn_round_ctree', 'tn_round_ctree', 'snowspruce1'],
  };
  return { room, ev };
}

townPiece({
  id: 'round', name: 'Star Roundabout', rule: 'route', len: TN_ROUND_LEN, w: 220, tod: 'night',
  what: 'Round the frozen fountain, then pick an avenue between the city blocks: handrails on the left, kickers down the middle, a fast tram lane of bare ice on the right.',
  build: tnRoundBuild,
});
