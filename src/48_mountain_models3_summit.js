// ==== 48_mountain_models3_summit.js ====
// Pocket Peak's summit and start area (docs/courses/mountain/, phase 5). Style rules and palette (MT): 48_mountain_models.js.
//   mt_dj             the DJ booth: a timber deck on posts, decks and a DJ under a lit canopy, speakers at both ends. 44 x 32 x 36
//   mt_popup_<c|o>    a pop-up canopy tent, cyan or tangerine: four legs, a peaked square top, a table of hot drinks. 24 x 24 x 24
//   mt_cairn          a snow cairn in a striped knitted hat, the summit's mascot. 14 x 14 x 22
//   mt_timing         the timing tower: a lit cabin on braced legs, clock faces on three sides, aerial on the roof. 28 x 28 x 50
// The front faces -y (the run): lay them with 'in' (mtSet.put) so that face turns to the run. Both x ends are built,
// since the camera sees an x end most. The built solids (the booth, the tower) wear the hazard band at their feet.

// a little lit clock face: ink, a frame, lemon digits drawn with the gate's small font, on one face of a box
function mtsDigits(v, txt, at) {
  let u = 0;
  for (const ch of txt) {
    const rows = MTG_SMALL[ch].split(' ');
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') at(u + i, 4 - j); });
    u += rows[0].length + 1;
  }
  return u - 1;
}

// ---------- DJ booth ----------
function vMtDj() {
  const W = 44, D = 32, v = new Vox(W, D, 36), DZ = 9, CZ = DZ + 18; // DZ the deck's top, CZ the canopy's foot
  // under the deck: posts with cross braces, dark between
  v.box(2, 2, 0, W - 2, D - 2, DZ - 2, MT.under);
  for (let z = 0; z < DZ - 2; z++) for (let u = 0; u < W; u++) {
    const p = u % 11, c = p < 2 ? MT.logD : Math.abs(p - 2 - z * 1.2) < 1 ? 0x7d5233 : null;
    if (c) { v.set(u, 1, z, c); if (u < D) { v.set(1, u, z, c); v.set(W - 2, u, z, c); } }
  }
  v.box(0, 0, DZ - 2, W, D, DZ, (x, y, z) => x === 0 || y === 0 || x === W - 1 || z < DZ - 1 ? MT.logD : mtPick(MT.deck, x >> 1, 4));
  // the desk across the front: a lit equaliser on its face, turntables and a mixer on top
  v.box(8, 4, DZ, 36, 10, DZ + 7, (x, y, z) => {
    if (y === 4 && z > DZ && z < DZ + 6 && x > 9 && x < 34) { const h = 1 + ((hashf(x >> 1, 2, 9) * 5) | 0); return (x & 1) ? MT.ink : z - DZ <= h ? [MT.rose, MT.tang, MT.lemon, MT.lemon, MT.cyan][z - DZ - 1] : MT.ink; }
    return z === DZ + 6 ? MT.ink : x === 8 || x === 35 ? MT.beam : 0x26222e;
  });
  for (const x of [13, 31]) { v.cyl(x, 7, DZ + 7, DZ + 8, 2.6, 0x3a3644); v.set(x, 7, DZ + 7, MT.cream); v.set(x + 1, 6, DZ + 7, MT.rose, 2); }
  v.box(20, 5, DZ + 7, 24, 9, DZ + 8, (x, y) => (x + y) & 1 ? MT.cyan : MT.ink, 2);
  // the DJ behind it, both arms up, headphones; a friend dancing beside
  mtStamp(v, vPerson(4, 1, { hat: MT.ink, shirt: MT.violet }), 20, 12, DZ, 0);
  mtStamp(v, vPerson(7, 1, { hat: MT.lemon, shirt: MT.rose }), 30, 14, DZ, 0);
  // speaker stacks on both x ends: two cabinets each, cones on the run side and on the end
  for (const x0 of [1, W - 9]) for (const [z0, h] of [[DZ, 9], [DZ + 9, 7]]) {
    v.box(x0, 3, z0, x0 + 8, 11, z0 + h, (x, y, z) => z === z0 + h - 1 ? 0x3a3644 : 0x1b1b22);
    const cz = z0 + (h >> 1);
    v.box(x0 + 2, 2, cz - 1, x0 + 6, 3, cz + 2, 0x55555e); v.set(x0 + 4, 2, cz, MT.cream);
    const ex = x0 === 1 ? 0 : W - 1; v.box(ex, 5, cz - 1, ex + 1, 9, cz + 2, 0x55555e); v.set(ex, 7, cz, MT.cream);
  }
  // canopy: four posts, a truss along the front, a violet roof with a rose fringe, snow on it, bulbs under the front
  for (const x of [3, W - 4]) for (const y of [13, D - 3]) v.box(x, y, DZ, x + 1, y + 1, CZ, MTG.steel[0]);
  for (let x = 2; x < W - 2; x++) { v.set(x, 13, CZ - 1, MTG.steel[1]); v.set(x, 13, CZ - 3, MTG.steel[1]); if (x % 4 === 0) v.set(x, 13, CZ - 2, MTG.steel[2]); }
  for (let k = 0; k < 4; k++) v.box(1 + k, 11 + k, CZ + k, W - 1 - k, D - 1 - k, CZ + k + 1, (x, y, z) => {
    const edge = y === 11 + k || x === 1 + k || x === W - 2 - k;
    return k === 0 ? (edge && (x + y) % 3 === 0 ? -1 : MT.rose) : k === 3 ? MT.snow : edge ? MT.snowB : MT.violet;
  }, 3);
  v.box(5, 14, CZ + 4, W - 5, D - 4, CZ + 5, MT.snow, 3);
  for (let x = 4; x < W - 4; x += 4) v.set(x, 12, CZ - 1, MT.glow, 2);
  // a back wall of lit panels in our colours behind the DJ
  v.box(4, D - 3, DZ, W - 4, D - 2, CZ, (x, y, z) => z === DZ || z === CZ - 1 || x === 4 || x === W - 5 ? MT.ink : [MT.cyan, MT.rose, MT.lemon, MT.violet][(((x - 5) / 9) | 0) % 4], 2);
  return prHazard(v, 3);
}
def('mt_dj', { N: 48, col: [22, 16], outline: 'soft' }, () => vMtDj());

// ---------- pop-up canopy tent ----------
function vMtPopup(c, seed) {
  const S = 24, v = new Vox(S, S, 24), TZ = 15, cD = shadeCol(c, 0.66);
  for (const x of [2, S - 3]) for (const y of [2, S - 3]) { v.box(x, y, 0, x + 1, y + 1, TZ, MTG.steelL); v.box(x - 1, y - 1, 0, x + 2, y + 2, 1, MT.ink); }
  // the top: a valance two deep with a cream band, then a shallow pyramid to a point, snow lying on it
  v.box(0, 0, TZ, S, S, TZ + 3, (x, y, z) => x > 0 && x < S - 1 && y > 0 && y < S - 1 ? -1 : z === TZ ? ((x + y) % 4 < 2 ? cD : -1) : z === TZ + 1 ? MT.cream : c);
  for (let k = 0; k < 8; k++) v.box(k + 1, k + 1, TZ + 2 + k, S - 1 - k, S - 1 - k, TZ + 3 + k, (x, y) => {
    const ridge = Math.abs(x - y) < 1 || Math.abs(x + y - (S - 1)) < 1;
    return k > 4 && hashf(x >> 1, y >> 1, seed) < 0.7 ? MT.snow : ridge ? cD : c;
  }, 3);
  // a table with hot drinks and a steaming urn, the server behind it, a customer at the end
  v.box(5, 4, 0, 19, 8, 6, (x, y, z) => z === 5 ? MT.cream : z === 4 ? MT.ink : x === 5 || x === 18 ? MTG.steelL : c);
  for (let x = 7; x < 17; x += 2) v.set(x, 5, 6, [MT.rose, MT.cream, MT.lemon][x % 3], 1);
  v.cyl(15, 6, 6, 10, 1.6, 0xb8bcc8); v.set(15, 6, 10, MT.ink);
  mtStamp(v, vPerson(seed, 0, { hat: c === MT.cyan ? MT.lemon : MT.cyan, shirt: c }), 9, 10, 0, 0);
  mtStamp(v, vPerson(seed + 3, 1, { hat: MT.rose }), 20, 7, 0, 1);
  // a pennant on one corner
  v.box(S - 3, S - 3, TZ, S - 2, S - 2, 23, MT.ink); v.box(S - 7, S - 3, 20, S - 3, S - 2, 23, (x, y, z) => x - (S - 7) < 23 - z ? -1 : MT.lemon, 3);
  return v;
}
def('mt_popup_c', { N: 32, col: 8, outline: 'soft' }, () => vMtPopup(MT.cyan, 3));
def('mt_popup_o', { N: 32, col: 8, outline: 'soft' }, () => vMtPopup(MT.tang, 6));

// ---------- the cairn in a hat ----------
function vMtCairn() {
  const v = new Vox(14, 14, 22);
  // a heap of snow and stones: three rounded tiers
  [[3, 6.6, 3.5], [8, 5.4, 3], [12, 4.4, 2.6]].forEach(([cz, r, h], k) => v.ell(7, 7, cz, r, r, h, (x, y, z) => hashf(x >> 1, y >> 1, z + k * 7) < 0.22 ? mtPick(MT.stone, x + y, k) : z < cz - h + 1.5 ? MT.snowB : MT.snow, 3));
  // two coal eyes and a carrot-tangerine nose on the run side (-y), the same on the x ends' side so it reads end on
  for (const [x, y] of [[5, 3], [9, 3]]) v.set(x, y, 12, MT.ink);
  v.box(7, 1, 11, 8, 3, 12, MT.tang);
  // the hat: knitted stripes, a turned-up rim and a lemon bobble
  v.cyl(7, 7, 14, 16, 4.6, MT.cream);
  v.cyl(7, 7, 16, 20, t => 4.2 - t * 1.6, (x, y, z) => z % 2 ? MT.rose : MT.violet);
  v.ell(7, 7, 21, 1.8, 1.8, 1.4, MT.lemon);
  return v;
}
def('mt_cairn', { N: 24, col: 5, outline: 'soft' }, () => vMtCairn());

// ---------- timing tower ----------
function vMtTiming() {
  const S = 28, v = new Vox(S, S, 50), CZ = 26, RZ = CZ + 13; // the cabin's floor and roof
  // legs: four timber posts, battered in, an X brace on each face
  for (let z = 0; z < CZ; z++) {
    const i = 2 + Math.round(z * 0.12);
    for (const x of [i, S - 2 - i]) for (const y of [i, S - 2 - i]) v.box(x, y, z, x + 2, y + 2, z + 1, z % 6 === 0 ? MT.beam : MT.log[1]);
    const p = (z % 13) / 13;
    for (let u = i; u < S - i; u++) {
      const t = (u - i) / (S - 2 * i);
      if (Math.abs(t - p) < 0.05 || Math.abs(1 - t - p) < 0.05) { v.set(u, i, z, MT.logD); v.set(u, S - 1 - i, z, MT.logD); v.set(i, u, z, MT.logD); v.set(S - 1 - i, u, z, MT.logD); }
    }
  }
  // a ladder up the +y face
  for (let z = 1; z < CZ; z++) { v.set(12, S - 3, z, MTG.steelL); v.set(15, S - 3, z, MTG.steelL); if (z % 3 === 0) v.box(12, S - 3, z, 16, S - 2, z + 1, MTG.steelL); }
  // the cabin: plank floor with a rail round it, walls of glass all round, lit
  v.box(1, 1, CZ - 2, S - 1, S - 1, CZ, (x, y, z) => z === CZ - 1 ? mtPick(MT.deck, x >> 1, 7) : MT.logD);
  for (let z = CZ; z < RZ; z++) for (let x = 4; x < S - 4; x++) for (let y = 4; y < S - 4; y++) {
    const ex = Math.min(x - 4, S - 5 - x), ey = Math.min(y - 4, S - 5 - y); if (ex > 0 && ey > 0) continue;
    const u = ex === 0 ? y : x, h = z - CZ, post = (u - 4) % 7 === 0;
    v.set(x, y, z, h < 4 ? mtPick(MT.log, u >> 2, 3) : h === 4 || h === 11 || post ? MT.cream : h > 8 ? MT.glow : MT.glowD, h > 4 && h < 11 && !post ? 2 : 1);
  }
  for (let u = 1; u < S - 1; u += 3) for (const [x, y] of [[u, 1], [u, S - 2], [1, u], [S - 2, u]]) v.box(x, y, CZ, x + 1, y + 1, CZ + 4, MT.beam);
  for (let u = 1; u < S - 1; u++) for (const [x, y] of [[u, 1], [u, S - 2], [1, u], [S - 2, u]]) v.set(x, y, CZ + 4, MT.log[2]);
  // a timekeeper at the glass
  mtStamp(v, vPerson(9, 0, { hat: MT.tang, shirt: MT.cyan }), 9, 6, CZ, 0);
  // flat roof over the rail, a thick snow cap, an aerial and a beacon
  v.box(0, 0, RZ, S, S, RZ + 2, (x, y, z) => z === RZ ? MT.beam : MT.logD);
  v.box(0, 0, RZ + 2, S, S, RZ + 5, (x, y, z) => Math.min(x, y, S - 1 - x, S - 1 - y) < 1 && z > RZ + 2 ? -1 : z === RZ + 2 ? MT.snowD : z === RZ + 3 ? MT.snowB : MT.snow, 3);
  v.box(20, 20, RZ + 5, 21, 21, 50, MT.ink); v.box(19, 19, 48, 22, 22, 50, MT.rose, 2);
  // clock faces hung under the roof on the run side and both x ends: ink, lemon digits
  const face = (put) => { for (let a = 0; a < 18; a++) for (let b = 0; b < 8; b++) put(a, b, a === 0 || a === 17 || b === 0 || b === 7 ? MTG.steelL : MT.ink, 1); mtsDigits(v, '0:00', (i, j) => put(3 + i, 1 + j + 1, MT.lemon, 2)); };
  face((a, b, c, f) => v.set(S - 6 - a, 0, CZ + 4 + b, c, f));     // -y, read from the front: x runs right to left
  face((a, b, c, f) => v.set(0, 5 + a, CZ + 4 + b, c, f));         // -x end
  face((a, b, c, f) => v.set(S - 1, S - 6 - a, CZ + 4 + b, c, f)); // +x end
  return prHazard(v, 3);
}
def('mt_timing', { N: 48, col: [12, 12], outline: 'soft' }, () => vMtTiming());
