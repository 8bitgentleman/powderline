// ==== 48_town_gorge.js ====
// Tower Gorge (town piece `gorge`, rule: architecture, night). Our own version of a rocky gorge under tall dark blocks
// (idea board: project files city/ideas_capital.png, tile 11): ideas only, no layout, landmark or name from the reference.
// As the player meets it: a rock gorge cut through the old city, rock walls (G) both sides with tall narrow apartment and
// office towers standing on both rims, lit windows and neon blades. The gorge floor snakes down in a chain of eight banked
// berms, left and right, so the run really winds. Three lines:
//   low    carve the berm chain on the cobbled floor, past steam vents (solid, hazard-banded), under two iron footbridges
//   walls  fire escapes on the gorge walls are grind rails: low at their foot (ride straight on), a stair up, a landing,
//          a second stair, a top landing and a drop back in, always on the INSIDE of the berm that follows, so the drop
//          lands you on the run. Tokens on the landings
//   high   the ledge line (the shortcut): out of berm 4 a stone stairway climbs the left wall (its handrail is the rail,
//          ridden straight on from the snow) onto a ledge of old shopfronts built into the rock. Their lemon coping is one
//          long rail along the left rim (the inside of the two big left berms that follow) with gaps between the buildings
//          to hop and tokens over the doors, then it drops back in under the second footbridge. Railing runs at
//          PH.railK x your entry speed on the inside of the bends, so held to the end it beats the carve below
// Play rule in the engine: rails are R tokens (spline rails); the fire-escape treads and the ledge blocks are room objs laid
// from the BAKED rails (objs is a function of the built course), so every tread sits under its rail and every ledge
// building stops exactly where a rail gap starts. Treads, ramp steps over 6 high, ledge blocks and vents are solid
// (hazard band at their foot) and pushed to room.botSolids so the bots steer round them.
// Models (all new): tn_gorge_tower0..5 and 0b..5b (tall narrow blocks for the rims, front and back row: lit windows per
// window, balconies with snow, a water tank or a mast, a neon strip up a corner), tn_gorge_fe<h> (a fire-escape tread at height h: grating, brackets, post with hazard foot),
// tn_gorge_ramp<h> (a step of the stone stairway up the rock), tn_gorge_ledge0..2 (shopfronts in the rock with a lemon
// coping, lit shop windows, a neon blade), tn_gorge_bridge/_bridgee (iron lattice footbridge, bay and end bay),
// tn_gorge_neon0..2 (neon blade signs, our own: HOTEL, BAR with a glass, a noodle bowl), tn_gorge_vent (steam vent),
// tn_gorge_string (a festoon of coloured bulbs slung across the gorge: the on-piste identity between the walls).
// Reused: tn_round_car0/1 (snowed-in cars against the walls), lamppost.
// Surprising: (1) scriptSeq does not count a turn's length, so events are written in real distance and tnGorgeEv
// converts them (no event may fall inside a berm: it throws). (2) The gorge walls' tops get the engine's own spruces
// (voxReliefObjs); the towers stand among them like street trees. Room objs past a wall's foot are dropped by the world
// builder (the whole far side of a G wall counts as a hole), so each rim tower is anchored just inside the foot and its
// model carries the building TN_GORGE_OFF units out behind it (vTnGorgeRim). (3) LIGHT_SRC gains entries for the neon, ledge and
// bridge lamps.

// ---------- palette and helpers ----------
const TN_GORGE_WALLS = [
  [0x6a6478, 0x605a6e, 0x746e84], // soot concrete
  [0x8a4a40, 0x7c4038, 0x965448], // dark brick
  [0x56627a, 0x4c586e, 0x606c86], // slate
  [0x9a8e7a, 0x8e826e, 0xa69a86], // old stone
  [0x5a4a6e, 0x504264, 0x645478], // plum render
  [0x4a6a70, 0x426066, 0x54747a], // teal tile
];
const tnGorgePick = (a, n, s) => a[(hashf(n, s, 13) * a.length) | 0];
const TN_GORGE_LIT = [0xffd27a, 0xf2a94e, 0xffe6a8, 0x9ad8ff]; // warm windows, now and then a cold blue tv glow
// thick snow cap on x0..x1, y0..y1 from z, a blue shaded rim
function tnGorgeCap(v, x0, y0, x1, y1, z, th) {
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) {
    const e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y), t = e === 0 ? th - 1 : th;
    for (let k = 0; k < t; k++) v.set(x, y, z + k, e === 0 ? (k === 0 ? 0xbdcfe8 : 0xdde8f6) : k === t - 1 ? (hashf(x >> 1, y >> 1, 9) < 0.12 ? 0xeef4ff : 0xf7faff) : 0xdde8f6, 3);
  }
}
const tnGorgeHaz = (u, z) => (((u + z) / 3) | 0) % 2 ? 0xff8a3c : 0x2a2436;

// a tiny pixel font for the neon (3 x 5, rows top to bottom)
const TN_GORGE_FONT = {
  H: ['101', '101', '111', '101', '101'], O: ['111', '101', '101', '101', '111'], T: ['111', '010', '010', '010', '010'],
  E: ['111', '100', '110', '100', '111'], L: ['100', '100', '100', '100', '111'], B: ['110', '101', '110', '101', '110'],
  A: ['010', '101', '111', '101', '101'], R: ['110', '101', '110', '101', '101'],
};

// ---------- tower: a tall narrow block for the rims ----------
// L along the run, D deep, st storeys over a 14-high ground floor. Every face the same way (the camera sees an x end
// most): a dark arcade with a lit shop, then bays of windows (lit or dark per window), balconies with a snow slab on
// every other storey, a cornice, and a roof with a water tank or a mast with a red lamp. 'blade': a vertical neon strip
// up one corner.
function vTnGorgeTower(L, D, st, seed) {
  const wall = TN_GORGE_WALLS[seed % TN_GORGE_WALLS.length], RZ = 14 + st * 11, v = new Vox(L + 4, D + 4, RZ + 22);
  const x0 = 2, y0 = 2, x1 = L + 2, y1 = D + 2, trim = 0xcfc8dc, dark = 0x2e2a3c, glass = 0x2c3c58, glass2 = 0x3c5072;
  const face = (u, n, z, len) => {
    if (u < 1 || u > len - 2) return [dark, 1]; // corner piers
    if (z < 14) { // arcade: piers every 6, a lit shop behind, a dark band over it
      if (z >= 12) return [trim, 1];
      const p = (u - 1) % 6;
      if (p < 1) return [tnGorgePick(wall, u, seed), 1];
      if (z > 1 && z < 10) return hashf((u / 6) | 0, n, seed + 3) < 0.6 ? [z < 4 ? 0xf2a94e : 0xffd27a, 2] : [glass, 1];
      return [dark, 1];
    }
    const s = ((z - 14) / 11) | 0, h = (z - 14) % 11;
    if (z >= RZ - 2) return [dark, 1]; // cornice
    if (h === 0) return [trim, 1];
    const b = ((u - 1) / 5) | 0, p = (u - 1) % 5;
    if (p >= 1 && p <= 3 && h >= 3 && h <= 8) {
      const lit = hashf(b * 7 + n, s, seed + 17);
      if (lit < 0.45) return [TN_GORGE_LIT[lit < 0.05 ? 3 : h > 6 ? 1 : 0], 2];
      return [h > 6 ? glass2 : glass, 1];
    }
    return [tnGorgePick(wall, b + s * 3, seed + n), 1];
  };
  for (let z = 0; z < RZ; z++) {
    for (let x = x0; x < x1; x++) { let [c, f] = face(x - x0, 0, z, L); v.set(x, y0, z, c, f); [c, f] = face(x1 - 1 - x, 2, z, L); v.set(x, y1 - 1, z, c, f); }
    for (let y = y0 + 1; y < y1 - 1; y++) { let [c, f] = face(y - y0, 1, z, D); v.set(x0, y, z, c, f); [c, f] = face(y1 - 1 - y, 3, z, D); v.set(x1 - 1, y, z, c, f); }
  }
  v.box(x0 + 1, y0 + 1, 0, x1 - 1, y1 - 1, RZ, dark);
  // balconies: a slab out from the wall under every other storey's middle bay, iron rail, snow on it
  for (let s = 1; s < st; s += 2) {
    const z = 14 + s * 11;
    for (const [ax, ay, ox, oy, len] of [[x0, y0 - 1, 1, 0, L], [x0, y1, 1, 0, L], [x0 - 1, y0, 0, 1, D], [x1, y0, 0, 1, D]]) {
      const m = (len >> 1) - 4;
      for (let k = m; k < m + 8; k++) {
        const x = ax + ox * k, y = ay + oy * k;
        v.set(x, y, z, 0x4a4458); v.set(x, y, z + 1, 0xf7faff, 3);
        if (k === m || k === m + 7 || k % 2 === 0) v.set(x - oy * (ax === x0 - 1 ? 1 : ax === x1 ? -1 : 0) + 0, y, z + 2, 0x2a2436);
        if (ox) { const yy = y + (ay < y0 ? -1 : 1); v.set(x, yy, z, 0x4a4458); v.set(x, yy, z + 1, 0xf7faff, 3); v.set(x, yy, z + 3, 0x2a2436); }
        else { const xx = x + (ax < x0 ? -1 : 1); v.set(xx, y, z, 0x4a4458); v.set(xx, y, z + 1, 0xf7faff, 3); v.set(xx, y, z + 3, 0x2a2436); }
      }
    }
  }
  // sills of snow on the windows
  for (let s = 0; s < st; s++) { const z = 14 + s * 11 + 3;
    for (let x = x0 + 1; x < x1 - 1; x++) if ((x - x0 - 1) % 5 >= 1 && (x - x0 - 1) % 5 <= 3) { if (!v.get(x, y0 - 1, z)) v.set(x, y0 - 1, z, 0xf7faff, 3); if (!v.get(x, y1, z)) v.set(x, y1, z, 0xf7faff, 3); }
    for (let y = y0 + 1; y < y1 - 1; y++) if ((y - y0 - 1) % 5 >= 1 && (y - y0 - 1) % 5 <= 3) { if (!v.get(x0 - 1, y, z)) v.set(x0 - 1, y, z, 0xf7faff, 3); if (!v.get(x1, y, z)) v.set(x1, y, z, 0xf7faff, 3); } }
  // parapet and snow roof
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) if (x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1) { v.set(x, y, RZ, trim); v.set(x, y, RZ + 1, 0xdde8f6, 3); }
  tnGorgeCap(v, x0 + 1, y0 + 1, x1 - 1, y1 - 1, RZ, 2);
  const r = mulberry32(seed * 41 + 5);
  if (seed % 2 === 0) { // water tank on legs: staves, a conical snow hat
    const tx = x0 + 6 + ((r() * (L - 12)) | 0), ty = y0 + 6 + ((r() * (D - 12)) | 0);
    for (const [a, b] of [[-3, -3], [2, -3], [-3, 2], [2, 2]]) v.box(tx + a, ty + b, RZ + 2, tx + a + 1, ty + b + 1, RZ + 7, 0x2a2436);
    v.cyl(tx, ty, RZ + 7, RZ + 15, 4.2, (x, y, z) => (z % 3 === 0) ? 0x3e3440 : ((Math.atan2(y - ty, x - tx) * 4) | 0) % 2 ? 0x7a4a30 : 0x8a5a3a);
    v.cyl(tx, ty, RZ + 15, RZ + 19, t => 4.6 - t * 4, 0xf7faff, 3);
  } else { // a lattice mast with a red lamp on top, a lift motor room beside it
    const mx = x1 - 6, my = y0 + 5;
    v.box(x0 + 3, y0 + 3, RZ + 2, x0 + 11, y0 + 10, RZ + 7, (x, y, z) => tnGorgePick(wall, z, 4)); tnGorgeCap(v, x0 + 3, y0 + 3, x0 + 11, y0 + 10, RZ + 7, 2);
    for (let z = RZ + 2; z < RZ + 20; z++) { v.set(mx, my, z, 0x3e4858); v.set(mx + 2, my, z, 0x3e4858); if (z % 3 === 0) v.set(mx + 1, my, z, 0x3e4858); }
    v.set(mx + 1, my, RZ + 20, 0xff4a3a, 2); v.set(mx, my, RZ + 20, 0xff4a3a, 2);
  }
  if (seed % 3 === 1) { // a neon blade up the front corner, rose and cyan
    for (let z = 18; z < RZ - 4; z++) for (const [x, y] of [[x0 - 2, y0 + 1], [x0 - 2, y0 + 2]]) {
      const ring = z % 6 < 1 || x === x0 - 2 && y === y0 + 1 && z % 2 === 0;
      v.set(x, y, z, ring ? 0xffd84a : (seed & 4) ? 0x3cc4cc : 0xe8507a, 2);
    }
  }
  return v;
}
// A tower up on a gorge wall's top. Room objs that stand past a wall's foot are dropped by the world builder (it is a
// hole to it), so the rim towers are anchored just inside the foot and carry their building OFF units out behind it:
// the model is 2 * OFF + D deep with the block in its far end, its empty near end over the run's edge. y > 0 is away
// from the run at rot 0 (right side); the left side turns it half round.
const TN_GORGE_OFF = [66, 108];
function vTnGorgeRim(L, D, st, seed, off) {
  const b = vTnGorgeTower(L, D, st, seed), sy = 2 * off + b.sy, v = new Vox(b.sx, sy, b.sz), dy = sy - b.sy;
  for (let z = 0; z < b.sz; z++) for (let y = 0; y < b.sy; y++) for (let x = 0; x < b.sx; x++) { const i = b.i(x, y, z); if (b.f[i]) v.set(x, y + dy, z, b.c[i], b.f[i]); }
  return v;
}
const TN_GORGE_TOWERS = [[30, 28, 6, 0], [26, 26, 8, 1], [32, 26, 5, 2], [28, 30, 7, 3], [26, 24, 9, 4], [30, 26, 6, 5]];
TN_GORGE_TOWERS.forEach(([L, D, st, s], k) => TN_GORGE_OFF.forEach((off, j) =>
  def('tn_gorge_tower' + k + (j ? 'b' : ''), { N: 48, col: 0, outline: 'soft', shadow: false }, () => vTnGorgeRim(L, D, j ? st + 2 : st - 1, s, off))));

// ---------- fire escape tread: one 12-long piece of the stair/landing under a fire-escape rail ----------
// The rail (R token) is the handrail along its run-side edge, its bar top h above the snow. The piece: a steel grating
// h-3 high from y 1 (the rail side) to y 13 (the wall), its snow, brackets back to the wall, one post at the rail side
// with a hazard foot (solid: you can't ride through a fire escape). x along the rail.
function vTnGorgeFe(h) {
  const v = new Vox(12, 15, h + 1), z = Math.max(1, h - 3), steel = 0x3e4858, steelD = 0x2a2436, rust = 0x96502c;
  // the grating: dark steel slats across, a rust edge, snow lying on it in drifts against the wall side only
  v.box(0, 1, z - 1, 12, 14, z, (x, y) => y === 1 ? rust : x % 2 ? steel : steelD);
  for (let x = 0; x < 12; x++) for (let y = 7; y < 13; y++) if (hashf(x >> 1, y >> 1, h) < (y - 6) / 6) v.set(x, y, z, y === 7 ? 0xdde8f6 : 0xf7faff, 3);
  v.box(0, 13, z - 1, 12, 14, z + 3, steelD); // the wall-side kick plate
  // balusters from the grating up to the handrail (the rail itself is the R token's), and a mid rail
  for (const x of [0, 4, 8]) v.box(x, 1, z, x + 1, 2, h - 1, steelD);
  for (let x = 0; x < 12; x++) v.set(x, 1, z + ((h - z) >> 1), steel);
  for (const x of [0, 11]) v.line(x, 13, Math.max(0, z - 9), x, 5, z - 1, steel); // brackets back to the wall
  v.box(5, 1, 0, 7, 3, z - 1, (x, y, zz) => zz < 3 ? tnGorgeHaz(x + y, zz) : steelD); // the post, hazard foot
  if (h > 10) for (let k = 0; k < 3; k++) { v.set(1 + k * 5, 1, z - 2, 0xbfe6f2); v.set(1 + k * 5, 1, z - 3, 0xffffff); } // icicles
  return v;
}
for (let h = 4; h <= 30; h += 2) def('tn_gorge_fe' + h, { N: 32, col: h > 6 ? 5 : 0, outline: 'soft' }, () => vTnGorgeFe(h));

// ---------- the stone stairway up the rock to the ledge: one 12-long step block, top h ----------
// Coursed stone with a cream nosing and a snow tread, a hazard band at its foot on the run side (y 0); the rail is its handrail
function vTnGorgeRamp(h) {
  const v = new Vox(12, 24, h + 2), stone = TN.stone;
  for (let x = 0; x < 12; x++) for (let y = 0; y < 24; y++) for (let z = 0; z < h; z++) {
    const row = z >> 2, b = ((x + (row & 1) * 3 + y * 0) / 6) | 0;
    let c = (z & 3) === 3 ? 0x8a8498 : mtPick(stone, b * 7 + row, 5);
    if (y < 1 && z < 3) c = tnGorgeHaz(x, z);
    v.set(x, y, z, c);
  }
  for (let x = 0; x < 12; x++) for (let y = 0; y < 24; y++) v.set(x, y, h, x < 2 ? 0xfff1dc : y < 2 ? 0xdde8f6 : 0xf7faff, x < 2 ? 1 : 3);
  // a little wall lamp on the riser every other block
  if (h % 4 === 2 && h > 6) { v.set(0, 12, h - 3, 0xffd27a, 2); v.set(0, 13, h - 3, 0xffd27a, 2); }
  return v;
}
for (let h = 4; h <= 26; h += 2) def('tn_gorge_ramp' + h, { N: 32, col: h > 6 ? 8 : 0, outline: 'soft' }, () => vTnGorgeRamp(h));

// ---------- the ledge: shopfronts built into the rock, their coping the high line ----------
// 40 along the run, 22 deep, 24 high. Front (y 0) to the run: hazard band at the foot, a shop with a lit window under a
// striped awning, a door, a neon blade by the door, an upper storey of windows, and the lemon coping along the front edge
// the rail rides (bar top 26). Snow on the roof and the awning. Both x ends detailed (stone with a lit stair window).
function vTnGorgeLedge(k) {
  const L = 40, D = 22, H = 24, v = new Vox(L, D + 4, H + 3), y0 = 3;
  const wall = TN_GORGE_WALLS[[1, 3, 4][k]], awn = [[0xe8507a, 0xfff1dc], [0x3cc4cc, 0xfff1dc], [0xffd84a, 0x2a2436]][k];
  const dark = 0x2e2a3c, trim = 0xfff1dc;
  for (let x = 0; x < L; x++) for (let y = y0; y < y0 + D; y++) for (let z = 0; z < H; z++) {
    const front = y === y0, end = x === 0 || x === L - 1;
    if (!front && !end) { v.set(x, y, z, dark); continue; }
    const u = front ? x : y - y0;
    let c, f = 1;
    if (z < 3 || (x === L - 1 && !front && z < 5)) c = tnGorgeHaz(u, z);
    else if (x === L - 1 && !front && z >= H - 3) c = 0xffd84a;
    else if (z < 13) {
      if (front) {
        const p = x % 20;
        if (p < 2) c = tnGorgePick(wall, x >> 2, 7);
        else if (p >= 13 && p <= 16 && z < 11) { c = z > 8 ? 0xffd27a : 0x5a3a2a; f = z > 8 ? 2 : 1; } // door with a lit fanlight
        else if (p >= 3 && p <= 11 && z > 4 && z < 11) { c = z === 5 ? 0xf2a94e : (x + z) % 7 === 0 ? 0xfff6d8 : 0xffd27a; f = 2; } // shop window
        else c = tnGorgePick(wall, (x >> 2) + z, 7);
      } else c = (z > 5 && z < 10 && y - y0 > 8 && y - y0 < 13) ? 0xffd27a : tnGorgePick(TN.stone, (u >> 2) + (z >> 2), 3), f = c === 0xffd27a ? 2 : 1;
    } else if (z === 13) c = trim;
    else if (z < H - 2) {
      const p = x % 8;
      if (front && p >= 2 && p <= 5 && z > 15 && z < 21) { const lit = hashf(x >> 3, k, 31) < 0.5; c = lit ? (z > 18 ? 0xf2a94e : 0xffd27a) : 0x2c3c58; f = lit ? 2 : 1; }
      else c = tnGorgePick(wall, (u >> 2) + z, 9);
    } else c = dark;
    v.set(x, y, z, c, f);
  }
  // the coping: lemon along the front edge (the rail rides on it), cream behind, snow on the roof
  for (let x = 0; x < L; x++) {
    v.set(x, y0, H, 0xffd84a); v.set(x, y0 + 1, H, 0xffd84a); v.set(x, y0 + 2, H, 0xffd84a); v.set(x, y0 + 3, H, 0x2a2436);
    v.set(x, y0 + D - 1, H, 0xfff1dc); v.set(x, y0 + D - 1, H + 1, 0xf7faff, 3); // the back parapet, cream under snow
    // a tar roof with snow drifted on it in patches (the roof must read from straight above, so it is not all white)
    for (let y = y0 + 4; y < y0 + D - 1; y++) { const n = vnoise(x * 0.18, y * 0.18, 90 + k); v.set(x, y, H, n > 0.5 ? 0xdde8f6 : x % 6 === 0 ? 0x2e2a3c : 0x3c3648, n > 0.5 ? 3 : 1); if (n > 0.56) v.set(x, y, H + 1, 0xf7faff, 3); }
  }
  // roof furniture: two lit skylights, a chimney, and a two-faced sign standing across the roof. On the left wall the
  // block is turned half round, so its x = L - 1 end faces up the run: that end gets the hazard foot and a lemon edge
  for (const sx of [6, 26]) { v.box(sx, y0 + 8, H, sx + 6, y0 + 14, H + 2, 0x4a4458); v.box(sx + 1, y0 + 9, H + 2, sx + 5, y0 + 13, H + 3, (x, y) => (x + y) % 3 ? 0xffd27a : 0xf2a94e, 2); }
  v.box(L - 6, y0 + D - 6, H, L - 2, y0 + D - 2, H + 9, (x, y, z) => mtPick(TN.brick, z >> 1, k)); tnGorgeCap(v, L - 6, y0 + D - 6, L - 2, y0 + D - 2, H + 9, 1);
  const sc = [0xe8507a, 0x3cc4cc, 0x7a5ad8][(k + 1) % 3];
  for (let y = y0 + 4; y < y0 + 20; y++) for (let z = H + 4; z < H + 12; z++) {
    const e = y === y0 + 4 || y === y0 + 19 || z === H + 4 || z === H + 11;
    const sv = e ? 0xffd84a : ((y + z) % 3 === 0 ? 0xfff1dc : sc); v.set(16, y, z, sv, 2); v.set(17, y, z, sv, 2);
  }
  for (const y of [y0 + 6, y0 + 17]) v.box(17, y, H, 18, y + 1, H + 5, 0x2a2436);
  for (let y = y0 + 4; y < y0 + 20; y++) v.set(16, y, H + 12, 0xf7faff, 3);
  // the awning over the shop window, striped, snow on it, out over the run side
  for (let x = 3; x < 12; x++) { const c = (x >> 1) % 2 ? awn[0] : awn[1]; v.set(x, y0 - 1, 12, c); v.set(x, y0 - 2, 11, c); v.set(x, y0 - 1, 13, 0xf7faff, 3); v.set(x, y0 - 2, 12, 0xf7faff, 3); }
  // a neon blade on a bracket beside the door: a stack of lit blocks in its colour, a lemon frame
  const nc = [0x3cc4cc, 0xe8507a, 0x7a5ad8][k];
  for (let z = 4; z < 12; z++) for (let y = 0; y < 3; y++) v.set(18, y, z, y === 0 || z === 4 || z === 11 ? 0xffd84a : (z % 2 ? nc : 0xfff1dc), 2);
  // icicles off the coping between the shop and the door
  for (let x = 1; x < L; x += 3) { const n = 1 + ((hashf(x, k, 5) * 3) | 0); for (let z = H - 1; z > H - 1 - n; z--) if (!v.get(x, y0 - 1, z)) v.set(x, y0 - 1, z, 0xbfe6f2); }
  return v;
}
for (let k = 0; k < 3; k++) def('tn_gorge_ledge' + k, { N: 48, col: 13, outline: 'soft' }, () => vTnGorgeLedge(k));

// ---------- footbridge: an iron lattice bay (40 across the gorge), and its end bay at the rock ----------
// x across the gorge. A plank deck with snow, two lattice side trusses (diagonals every 5), a lamp on every bay's
// middle post, icicles under the deck. The end bay has a stone pier stub and a lit lantern.
function vTnGorgeBridge(end) {
  const L = 40, W = 14, v = new Vox(L, W, 22), iron = 0x3e4858, ironD = 0x2a2436;
  v.box(0, 1, 0, L, W - 1, 2, (x, y) => x % 3 === 0 ? 0x5e3a24 : mtPick(MT.deck, x / 3 | 0, 2)); // deck planks
  for (let x = 0; x < L; x++) for (let y = 2; y < W - 2; y++) if (hashf(x >> 1, y >> 1, 77) < 0.75) v.set(x, y, 2, 0xf7faff, 3);
  for (const y of [1, W - 2]) {
    for (let x = 0; x < L; x++) { v.set(x, y, 2, ironD); v.set(x, y, 11, iron); v.set(x, y, 12, 0xf7faff, 3); }
    for (let x = 0; x < L; x += 5) { v.line(x, y, 2, x + 5, y, 11, iron); v.box(x, y, 2, x + 1, y + 1, 11, ironD); }
  }
  for (let x = 0; x < L; x += 4) for (let z = -1; z < 0; z++) v.set(x + 1, 1 + ((x / 4) % 3) * 4, 0, 0xbfe6f2);
  // a lamp on the middle post
  for (const y of [0, W - 1]) { v.box(20, y, 11, 21, y + 1, 17, ironD); v.box(19, y, 17, 22, y + 1, 19, 0xffd27a, 2); v.set(20, y, 19, 0xf7faff, 3); }
  if (end) { // the stone pier stub at x = 0 end where it meets the rock
    v.box(0, 0, -0, 6, W, 4, (x, y, z) => mtPick(TN.stone, x + y, z));
    v.box(0, 0, 4, 6, W, 5, 0xf7faff, 3);
  }
  return v;
}
def('tn_gorge_bridge', { N: 48, outline: 'soft', shadow: false }, () => vTnGorgeBridge(false));
def('tn_gorge_bridgee', { N: 48, outline: 'soft', shadow: false }, () => vTnGorgeBridge(true));

// ---------- festoon: a string of coloured bulbs slung across the gorge, one 40-long bay, sagging in the middle ----------
def('tn_gorge_string', { N: 48, outline: false, shadow: false }, () => {
  const L = 40, v = new Vox(L, 3, 12), cols = [0xffd84a, 0xe8507a, 0x3cc4cc, 0xffb060, 0x7a5ad8];
  for (let x = 0; x < L; x++) {
    const z = Math.round(10 - 7 * Math.sin(Math.PI * x / (L - 1)));
    v.set(x, 1, z, 0x2a2436); v.set(x, 1, z + 1, 0x2a2436);
    if (x % 5 === 2) { const c = cols[(x / 5 | 0) % cols.length]; v.box(x - 1, 0, z - 2, x + 1, 3, z, c, 2); }
    if (x % 9 === 4) v.set(x, 1, z + 1, 0xf7faff, 3); // snow caught on the wire
  }
  return v;
});

// ---------- neon blade signs (our own words): HOTEL, BAR with a glass, a noodle bowl ----------
// A sign hung off a wall: an ink box 4 thick, a lit tube outline, the letters or the picture in lit voxels on both
// faces, a bracket on top, snow on its top edge. x across (the face is seen from the run), z up.
function vTnGorgeNeon(k) {
  const W = 13, H = k === 0 ? 34 : 26, v = new Vox(W + 2, 6, H + 4), x0 = 1;
  const tube = [0xe8507a, 0x3cc4cc, 0xffd84a][k], glyph = [0xfff1dc, 0xffd84a, 0xe8507a][k];
  for (let x = 0; x < W; x++) for (let z = 0; z < H; z++) {
    const e = x === 0 || x === W - 1 || z === 0 || z === H - 1, ee = x === 1 || x === W - 2 || z === 1 || z === H - 2;
    for (let y = 1; y < 5; y++) v.set(x0 + x, y, z + 2, e ? 0x2a2436 : ee && (y === 1 || y === 4) ? tube : 0x1e1a2a, ee && (y === 1 || y === 4) ? 2 : 1);
  }
  const lit = (x, z) => { for (const y of [0, 5]) v.set(x0 + x, y, z + 2, glyph, 2); };
  if (k === 0 || k === 1) {
    const word = k === 0 ? 'HOTEL' : 'BAR';
    [...word].forEach((ch, i) => { const g = TN_GORGE_FONT[ch]; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r][c] === '1') { const zz = H - 4 - i * 6 - r; lit(5 + c, zz); lit(5 + c, zz); } });
    if (k === 1) { // a cocktail glass under the word
      for (let i = 0; i < 4; i++) { lit(3 + i, 3 + 6 - i); lit(9 - i, 3 + 6 - i); } lit(6, 4); lit(6, 3); lit(4, 2); lit(5, 2); lit(6, 2); lit(7, 2); lit(8, 2); lit(3, 9); lit(9, 9);
      for (let x = 4; x < 9; x++) lit(x, 9);
    }
  } else { // a noodle bowl with steam
    for (let x = 2; x < 11; x++) { const d = Math.abs(x - 6); lit(x, 6 + Math.round(3 - d * 0.6) * 0 + 0); if (d < 4) lit(x, 6 - (d < 2 ? 2 : d < 3 ? 1 : 0)); }
    for (let x = 2; x < 11; x++) lit(x, 9);
    for (let z = 11; z < 20; z++) { lit(4 + ((z >> 1) % 2), z); lit(8 - ((z >> 1) % 2), z); }
    lit(6, 22); lit(7, 22); lit(5, 22);
  }
  for (let x = 0; x < W; x++) v.set(x0 + x, 2, H + 2, 0xf7faff, 3), v.set(x0 + x, 3, H + 2, 0xf7faff, 3);
  v.box(x0 + 2, 2, H + 2, x0 + 3, 4, H + 4, 0x2a2436); v.box(x0 + W - 3, 2, H + 2, x0 + W - 2, 4, H + 4, 0x2a2436);
  return v;
}
for (let k = 0; k < 3; k++) def('tn_gorge_neon' + k, { N: 32, outline: 'soft', shadow: false }, () => vTnGorgeNeon(k));

// ---------- steam vent: a round iron grate in a hazard ring with an elbow stack, steam leaning down the run ----------
def('tn_gorge_vent', { N: 24, col: 6, outline: 'soft', shadow: false }, () => {
  const v = new Vox(24, 16, 34), c = 7.5;
  v.cyl(c, 8, 0, 3, 6.5, (x, y, z) => { const an = Math.atan2(y + 0.5 - 8, x + 0.5 - c); return z < 2 ? ((((an + 4) * 3) | 0) % 2 ? 0xff8a3c : 0x2a2436) : 0x4a5466; });
  v.cyl(c, 8, 3, 4, 4.6, (x, y) => (x + y) % 2 ? 0x2a2436 : 0x56627a);
  // the stack: a rusty pipe up and an elbow
  v.cyl(c + 3, 11, 0, 12, 1.6, (x, y, z) => z % 4 === 0 ? 0x2a2436 : mtPick(TN.rust, z >> 2, 3));
  v.box(c + 3, 10, 11, c + 7, 12, 13, 0x96502c);
  // the plume: round puffs, ragged at their edges, rising and drifting down the run (+x)
  for (let k = 0; k < 7; k++) {
    const z = 6 + k * 3.6, r = 2.8 + k * 0.75, cx = c + 1 + k * 1.5, cy = 8 + Math.sin(k * 1.9) * 1.2;
    v.ell(cx, cy, z, r, r * 0.9, 2.6, (x, y, zz) => { const e = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; return hashf(x, y, zz + 70) < 0.08 + e * 0.5 ? -1 : e > 0.55 ? 0xc4c0dc : 0xeeecf8; }, 2);
  }
  return v;
});

if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  tn_gorge_string: { c: '#ffb0d0', dz: 44, sz: 0.8, a: 0.35 },
  tn_gorge_neon0: { c: '#ff5a9a', dz: 20, sz: 0.9, a: 0.8 }, tn_gorge_neon1: { c: '#50e0f0', dz: 16, sz: 0.9, a: 0.8 }, tn_gorge_neon2: { c: '#ffd84a', dz: 16, sz: 0.9, a: 0.8 },
  tn_gorge_ledge0: { c: '#ffc070', dz: 8, sz: 0.9, a: 0.55 }, tn_gorge_ledge1: { c: '#ffc070', dz: 8, sz: 0.9, a: 0.55 }, tn_gorge_ledge2: { c: '#ffc070', dz: 8, sz: 0.9, a: 0.55 },
  tn_gorge_bridge: { c: '#ffd27a', dz: 18, sz: 0.7, a: 0.5 }, tn_gorge_vent: { c: '#ff9a50', dz: 2, sz: 0.5, a: 0.4 },
});

// ---------- the piece ----------
// the eight berms in real distance: [at, token]; their walked length is a whole number of STEPs
const TN_GORGE_TURNS = [[240, 'bl36:460'], [640, 'br42:440'], [1080, 'bl40:440'], [1500, 'br38:460'], [1950, 'b30l52:420'], [2440, 'br22:520'], [2760, 'b30l48:420'], [3220, 'br34:460']]
  .map(([d, t]) => { const m = t.match(/(\d+):(\d+)$/); return [d, t, Math.round(+m[1] * Math.PI / 180 * +m[2] / STEP) * STEP]; });
const TN_GORGE_REAL = 3600;
function tnGorgeEv(list) {
  for (const [d, t] of list) for (const [t0, , L] of TN_GORGE_TURNS) if (d > t0 && d < t0 + L) throw new Error('gorge: ' + t + ' at ' + d + ' falls inside a berm');
  const all = list.concat(TN_GORGE_TURNS.map(([d, t]) => [d, t])).sort((a, b) => a[0] - b[0]);
  return all.map(([d, t]) => [Math.round(d - TN_GORGE_TURNS.filter(q => q[0] < d).reduce((a, q) => a + q[2], 0)), t]);
}
// rails: { d (real ds), len, side, inset(u): how far in from the piste edge at u along it, h(u): bar top }. Fire escapes
// climb a stair, a landing, a second stair and a top landing, then drop off heading into the inside of the berm after
// them. The ledge line: up the stairway, along the shopfronts' coping, drop in
const tnGorgeFeH = (u) => u < 70 ? 4 + 10 * u / 70 : u < 130 ? 14 : u < 200 ? 14 + 10 * (u - 130) / 70 : 24;
const tnGorgeIn = (a, b, c, u0, u1) => (u) => a + (b - a) * smooth(clamp(u / u0, 0, 1)) + (c - b) * smooth(clamp((u - u1) / 80, 0, 1));
const TN_GORGE_RAILS = [
  { d: 540, len: 300, side: 1, inset: tnGorgeIn(26, 13, 34, 80, 220), h: tnGorgeFeH, items: 'tok165,tok280' },
  { d: 975, len: 280, side: -1, inset: tnGorgeIn(24, 12, 30, 80, 200), h: tnGorgeFeH, items: 'tok160' },
  { d: 1395, len: 320, side: 1, inset: tnGorgeIn(26, 13, 36, 80, 240), h: (u) => u < 230 ? tnGorgeFeH(u) : 24 + 6 * smooth(clamp((u - 230) / 60, 0, 1)), items: 'tok150,tok270' },
  { d: 3125, len: 290, side: 1, inset: tnGorgeIn(24, 12, 30, 80, 210), h: tnGorgeFeH, items: 'tok170' },
  // the ledge line: the stairway (u < 220) climbs from the snow to the coping; gaps between the shopfronts
  { d: 1830, len: 1320, side: -1, ledge: true, inset: tnGorgeIn(40, 13, 34, 200, 1200),
    h: (u) => u < 220 ? 3 + 23 * u / 220 : u > 1280 ? 26 + 4 * (u - 1280) / 40 : 26, items: 'tok280,gap440:56,tok620,gap790:60,tok960,gap1100:56,tok1230' },
];
// the R token of a rail: lats and heights sampled every step
function tnGorgeRailTok(q) {
  const n = Math.max(2, Math.round(q.len / 40)), lats = [], hs = [];
  for (let k = 0; k <= n; k++) { const u = q.len * k / n; lats.push(Math.round(q.side * (tnGorgeHw(q.d + u) - q.inset(u)))); hs.push(Math.round(q.h(u))); }
  return `R${q.len}@${lats.join(',')}^${hs.join(',')}:${q.ledge ? 'gold' : 'metal'}~${q.items}`;
}
// the run's half-width (the w tokens below, eased over 240)
const TN_GORGE_HW = 122, TN_GORGE_NECK = 96;
const tnGorgeHw = (d) => d < 600 ? TN_GORGE_HW : d < 840 ? lerp(TN_GORGE_HW, TN_GORGE_NECK, (d - 600) / 240) : d < 1400 ? TN_GORGE_NECK : d < 1640 ? lerp(TN_GORGE_NECK, TN_GORGE_HW, (d - 1400) / 240) : d < 3115 ? TN_GORGE_HW : d < 3355 ? lerp(TN_GORGE_HW, 100, (d - 3115) / 240) : 100;
const TN_GORGE_VENTS = [[140, -40], [330, 30], [760, -20], [1560, -60], [1620, 40], [2060, 30], [2380, -10], [2560, 50], [2900, 40], [3380, -20]];
const TN_GORGE_BRIDGES = [1880, 3175], TN_GORGE_STRINGS = [380, 820, 1240, 1640, 2200, 2560, 2980, 3420];

function tnGorgeBuild() {
  const bots = [];
  // the room's objects need the built course: the rails' baked lines, the gorge walls' tops
  const objs = (C, R) => {
    const out = [], s0 = R.s0, O = (m, ds, lat, rot, o) => out.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
    bots.length = 0;
    const hwAt = (s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
    // the rails as baked: treads, stairway steps and shopfronts laid along them
    for (const G of TN_GORGE_RAILS) {
      const q = C.F.rail.find(r => Math.abs(r.s - (s0 + G.d)) < 6 && Math.sign(r.lats[0]) === G.side);
      if (!q || !q.cum) continue;
      const gaps = (q.items || []).filter(it => it.kind === 'gap');
      let lastU = -99;
      for (let k = 0; k < q.n; k++) {
        const u = q.cum[k]; if (u - lastU < 12 && k < q.n - 1) continue;
        if (u > q.L - 6) break;
        lastU = u;
        const s = q.s + k * q.ds, lat = q.la[k], h = splineAt(q.hs, k / (q.n - 1));
        const kb = Math.min(q.n - 1, k + 2), ka = Math.max(0, k - 2), rot = Math.atan2(q.la[kb] - q.la[ka], (kb - ka) * q.ds);
        if (!G.ledge) { // fire-escape tread, its grating toward the wall
          const hh = clamp(Math.round(h / 2) * 2, 4, 30);
          O('tn_gorge_fe' + hh, s - s0, lat + G.side * 8, rot + (G.side < 0 ? Math.PI : 0));
          if (hh > 6) bots.push({ ds: s - s0, lat: lat + G.side * 8, r: 7 });
        } else if (u < 230) { // the stone stairway, wide steps out toward the wall
          const hh = clamp(Math.round((h - 2) / 2) * 2, 4, 26);
          O('tn_gorge_ramp' + hh, s - s0, lat - 11, rot + Math.PI);
          if (hh > 6) bots.push({ ds: s - s0, lat: lat - 11, r: 11 });
        }
      }
      if (G.ledge) { // shopfronts along the coping, 40 long, stopping at every gap; one at each end of each run
        let u = 236; const end = q.L - 30;
        while (u < end) {
          const g = gaps.find(it => u + 40 > it.u - 2 && u < it.u + it.len + 2);
          if (g) { u = g.u + g.len + 2; continue; }
          const R2 = railAt(q, u + 20, {}), k = R2.k, s = q.s + k * q.ds, lat = q.la[k];
          const kb = Math.min(q.n - 1, k + 2), ka = Math.max(0, k - 2), rot = Math.atan2(q.la[kb] - q.la[ka], (kb - ka) * q.ds);
          O('tn_gorge_ledge' + ((hashf(k, 3, 7) * 3) | 0), s - s0, lat - 9, rot + Math.PI);
          bots.push({ ds: s - s0 - 12, lat: lat - 9, r: 13 }, { ds: s - s0 + 12, lat: lat - 9, r: 13 });
          // a neon sign hung off the ledge's face every other shop
          u += 41;
        }
      }
    }
    // the rims: tall blocks on both gorge tops, a second row behind, neon blades on the edge facing in
    const rnd = mulberry32(83);
    for (const q of C.F.gorge) {
      if (q.s0 < s0 - 10 || q.s0 > s0 + TN_GORGE_REAL) continue;
      for (const [j, step, ph] of [[0, 34, 0], [1, 40, 17]]) {
        for (let s = q.s0 + 60 + ph; s < q.s1 - 50; s += step + rnd() * 8) {
          const foot = gorgeLine(C, q, s), lat = q.side * (foot - 6), z = mtGorgeTop(C, s, q.side * (foot + TN_GORGE_OFF[j]));
          if (!z) continue;
          O('tn_gorge_tower' + ((rnd() * 6) | 0) + (j ? 'b' : ''), s - s0, lat, (q.side < 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.1, { z, fl: OB_NOCOL });
        }
      }
    }
    // neon blades hung on the rock faces at the foot of the walls (seen from the run), where no rail or ledge runs
    for (const [d, sd, k] of [[200, -1, 0], [420, 1, 1], [880, 1, 2], [1260, -1, 1], [1700, -1, 0], [2200, 1, 2], [2620, 1, 0], [3000, 1, 1], [3460, -1, 2]]) {
      O('tn_gorge_neon' + k, d, sd * (hwAt(s0 + d) - 2), sd < 0 ? Math.PI / 2 : -Math.PI / 2, { fl: OB_NOCOL, oz0: 14 });
    }
    // footbridges across the gorge, high over the run, end bays into the rock
    for (const d of TN_GORGE_BRIDGES) {
      const hw = hwAt(s0 + d) + 40, n = Math.ceil(2 * hw / 40);
      for (let j = 0; j < n; j++) {
        const l = -hw + 20 + j * (2 * hw) / n, e = j === 0 || j === n - 1;
        O(e ? 'tn_gorge_bridgee' : 'tn_gorge_bridge', d, l, Math.PI / 2 + (j === n - 1 ? Math.PI : 0), { fl: OB_NOCOL | OB_OVER, oz0: 66 });
      }
    }
    // festoons slung across the gorge between the bridges
    for (const d of TN_GORGE_STRINGS) {
      const hw = hwAt(s0 + d) + 6, n = Math.ceil(2 * hw / 40);
      for (let j = 0; j < n; j++) O('tn_gorge_string', d + (j % 2) * 3, -hw + 20 + j * (2 * hw) / n, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 40 });
    }
    // steam vents in the floor
    for (const [d, l] of TN_GORGE_VENTS) { O('tn_gorge_vent', d, l, 0); bots.push({ ds: d, lat: l, r: 8 }); }
    // cars snowed in against the walls where no rail runs, folk on the ledge roofs and the bridges
    for (const [d, sd, k, a] of [[300, 1, 0, 0.2], [455, -1, 1, -0.1], [1180, 1, 0, 0.15], [1700, 1, 1, -0.2], [2250, 1, 0, 0.1], [2500, 1, 1, 0.25], [3000, -1, 0, -0.15], [3420, 1, 1, 0.2]]) {
      const l = sd * (tnGorgeHw(d) - 16);
      O('tn_round_car' + k, d, l, a + (sd < 0 ? Math.PI : 0)); bots.push({ ds: d, lat: l, r: 12 });
    }
    // lamps along the foot of the walls where the floor is open
    for (let d = 60; d < TN_GORGE_REAL - 40; d += 130) for (const sd of [-1, 1]) {
      if (TN_GORGE_RAILS.some(G => G.side === sd && d > G.d - 30 && d < G.d + G.len + 20)) continue;
      O('lamppost', d + (sd > 0 ? 65 : 0), sd * (tnGorgeHw(d + (sd > 0 ? 65 : 0)) - 4), sd > 0 ? Math.PI : 0);
    }
    // in a course an earlier room may have seeded C.F.botSolid already (kit tnBotSolids, at cliffPrep, before these
    // objs ran and filled bots): then add ours to it here, once. Alone, 51_bots.js reads room.botSolids when it seeds
    bots.sort((a, b) => b.ds - a.ds); // far first, nearest last: in botInput's pass the last solid to move the line wins
    if (C.F.botSolid && !C.F.botSolid.tnGorge) { C.F.botSolid.tnGorge = true; for (const q of bots) C.F.botSolid.push({ s: s0 + q.ds, lat: q.lat, r: q.r }); }
    return out;
  };
  // the floor: an old cobbled street under the snow, scree at the foot of the walls, wet dark rings round the vents
  const paint = (d, lat, cs) => {
    const hw = tnGorgeHw(d), e = hw - Math.abs(lat), n = vnoise(d * 0.03, lat * 0.03, 521);
    let r = cs[0], g = cs[1], b = cs[2];
    if (n > 0.6) { // setts showing through, a few patches where the snow is thin
      const row = Math.floor(d / 5), u = (lat + 1000 + (row & 1) * 3) / 6, k = hashf(row, Math.floor(u), 61), seam = d % 5 < 0.9 || u - Math.floor(u) < 0.15;
      const st = seam ? [120, 112, 140] : k < 0.5 ? [170, 160, 186] : [184, 176, 198], t = Math.min(0.45, (n - 0.6) * 8);
      r += (st[0] - r) * t; g += (st[1] - g) * t; b += (st[2] - b) * t;
    }
    if (e < 16 && e > -20) { // scree and rock bits fallen off the walls
      const h = hashf(Math.floor(d / 3), Math.floor((lat + 1000) / 3), 63);
      if (h < 0.14 * (1 - e / 16)) { r = r * 0.55 + 30; g = g * 0.55 + 26; b = b * 0.55 + 40; }
    }
    for (const [vd, vl] of TN_GORGE_VENTS) { const dd = Math.hypot(d - vd, lat - vl); if (dd < 22) { const k = dd < 12 ? 0.62 : dd < 22 && hashf(Math.floor(d), Math.floor(lat), 65) < 0.5 ? 0.82 : 1; r *= k; g *= k; b *= k * 1.05; } }
    // under each footbridge, its shadow across the run
    for (const bd of TN_GORGE_BRIDGES) if (d > bd + 20 && d < bd + 34) { r *= 0.8; g *= 0.8; b *= 0.86; }
    cs[0] = r; cs[1] = g; cs[2] = Math.min(255, b);
  };
  const ev = [
    [0, `w${TN_GORGE_HW * 2} g0.3`], [40, 'G3480l^110 G3480r^110'], [120, 'K1@0'],
    ...TN_GORGE_RAILS.map(q => [q.d, tnGorgeRailTok(q)]),
    [600, `w${TN_GORGE_NECK * 2}`], [1400, `w${TN_GORGE_HW * 2}`], [2650, 'K1@30'], [3115, 'w200'],
  ];
  const room = {
    col: '#d6d4e8', tint: 0.35, pat: 'half', offTint: 0.3, amb: '#4a4690', clear: true, objs, paint, botSolids: bots,
    light: ['#ff5aa0', '#4ad8e8', '#ffc070'], lightLats: [-0.86, 0.86], lightStep: 230, lightA: 0.45,
  };
  return { room, ev: tnGorgeEv(ev) };
}

townPiece({
  id: 'gorge', name: 'Tower Gorge', rule: 'architecture', w: 244, tod: 'night',
  len: Math.round(TN_GORGE_REAL - TN_GORGE_TURNS.reduce((a, q) => a + q[2], 0)),
  what: 'A rock gorge through the old city, towers on both rims: carve a chain of eight berms on the floor, grind the fire escapes up the walls, or take the stairway up onto the ledge of shopfronts and rail the rim, hopping the gaps, the fast line.',
  build: tnGorgeBuild,
});
