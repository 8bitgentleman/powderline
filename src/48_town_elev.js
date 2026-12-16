// ==== 48_town_elev.js ====
// Elevated Line (town piece, rule 'levels', night). Ideas board: city/ideas_capital.png tile 17, our own version.
// An old steel railway viaduct curves down through a snowed-in goods district. Two levels all the way:
//   HIGH  the viaduct's two tracks are the grind rails (bar top TNE_H above the snow). Get up by the brick approach
//         ramp at the top (ride straight onto either track), by the station stair rail (a handrail up the stair, along
//         the platform, then a hop across onto the near track), or by the K1 under the missing span (it throws you up
//         through the gap onto the far half). Up top: the viaduct sweeps left to right, a span is missing (jump it,
//         track to track), a stranded tram sits on the left track of the second half (its rail climbs over the tram's
//         roof, lemon roof walk: the hard line) and the line ends at buffer stops in mid-air: drop into the street.
//   LOW   the street under it: the viaduct's columns (solid, hazard-banded footings) stand in pairs in diagonal rows where
//         it crosses over, twice; over the street's middle each crossing is one long open span (TNE_OPEN), the door the
//         street line takes through the row. Past steam vents, goods wagons on the street tram line, a kicker, a
//         loading-dock box rail and the station, and out through a neck between warehouses. The small stuff (drums,
//         crates, signals, bollard pairs, kiosks) keeps to the pavement sides: a field of it across the whole width left
//         the bots no line they could hold (Winter Capital rivals, 2026-12-15).
// In this engine "up high" means a rail: the bar top is relative to the snow under it, and grinding never collides, so
// a 28-high track over a row of solid columns is a real second floor. The deck, the tram and the buffers are hung
// (oz0) and OB_NOCOL; only the columns, ramp walls, station blocks, stair, vents and warehouses are solid.
// Models (tn_elev_*): span (girder deck span), spanb (the broken end of a span), col (column with footing), abut<h>
// (brick approach ramp pieces), tram (stranded tram carriage), sta0..2 (station: ticket hall, platform, canopy),
// stair, vent (street steam vent with its plume), ware (brick goods warehouse), buffer (buffer stop), crates.
// Surprising: the viaduct geometry comes from the same lat/height arrays as the R tokens (splineAt), so the deck,
// columns and tram follow the rails exactly. LIGHT_SRC gets entries for the station, vent and tram (keys are ours).

const TNE_H = 28, TNE_DECK = 26, TNE_G = 10; // bar top, deck top (the sleepers), half the distance between the tracks
// viaduct halves: [ds0, ds1], centre lats evenly spread over it (splineAt, as the R token spreads them)
const TNE_A = { s0: 180, s1: 1260, c: [-124, -126, -124, -118, -100, -62, -10, 48, 96, 112] };
const TNE_B = { s0: 1340, s1: 2180, c: [112, 108, 84, 40, -12, -56, -78, -80] };
const TNE_TRAM = [1533, 1597]; // the stranded tram on the left track of B (tneBuild snaps it to the spans it stands on)
const tneLat = (V, ds) => splineAt(V.c, (ds - V.s0) / (V.s1 - V.s0));
// track heights: A climbs the ramp from 3 to TNE_H over its first 240, both halves kick up a little at their ends
const tneHA = (ds) => ds < 420 ? 3 + (TNE_H - 3) * (ds - 180) / 240 : ds > 1225 ? TNE_H + 3 * (ds - 1225) / 35 : TNE_H;
const tneHB = (ds, left) => {
  let h = ds > 2145 ? TNE_H + 3 * (ds - 2145) / 35 : TNE_H;
  if (left) { const [a, b] = TNE_TRAM; if (ds > a - 30 && ds < b + 26) h = TNE_H + 13 * clamp(Math.min((ds - (a - 30)) / 28, (b + 26 - ds) / 24), 0, 1); }
  return h;
};
// a rail token along a viaduct half: lats offset o from the centre, heights from hf, both sampled every step
// items: rail items (50_sim: bars to hop, tokens, gaps) along it, so no stretch of track rides ~2 s with nothing on it
function tneRail(V, o, hf, step, mat, items) {
  const n = Math.round((V.s1 - V.s0) / step), lats = [], hs = [];
  for (let k = 0; k <= n; k++) { const d = V.s0 + (V.s1 - V.s0) * k / n; lats.push(Math.round(tneLat(V, d) + o)); hs.push(Math.round(hf(d))); }
  return `R${V.s1 - V.s0}@${lats.join(',')}^${hs.join(',')}${mat ? ':' + mat : ''}${items ? '~' + items : ''}`;
}
// the station: platform ds 480..576 beside A on its right, the stair below it from 408
const TNE_ST = { s0: 480, s1: 576, y0: 22 }; // y0: the platform's track edge, out from A's centre
// open spans: no bents (columns) under these stretches of deck. Where A crosses the street's middle the girders span the
// street in one long reach, so the low line has a door through the row (the bents stand diagonally across the run there,
// and threading a pair at speed was a coin toss); B's first stretch hangs on from the bent past the missing span, so a
// rider who aimed for its tracks from the street (they're 28 up: only the K1 gets you there) rides under them, not into steel
const TNE_OPEN = [[790, 1260], [1340, 1870]];

// ---------- models ----------
const TNE = {
  girder: [0x4a5070, 0x424866, 0x545a7c], girderD: 0x30344a, rivet: 0x6a7294, rust: 0x9a5a3a, rustD: 0x7a4430,
  sleeper: [0x5a4434, 0x4e3a2c, 0x66503c], ballast: 0x6e6874, plate: 0x3a3c4e,
  brick: TN.brick, brickD: 0x6e3228, mortar: 0xb8a8a0, coping: [0xc8c2d2, 0xb9b3c4],
  tram: [0xd84a6a, 0xc8405e, 0xe05676], cream: 0xfff1dc, glass: 0x2e4462, win: 0xffd27a, winD: 0xf2a94e,
};
const tnePick = (a, n, s) => a[(hashf(n, s, 11) * a.length) | 0];
// a snow top: thick, flat (flag 3), a blue shaded rim where it meets an edge
function tneSnowTop(v, x0, y0, x1, y1, z, rimSeed) {
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) {
    const rim = x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1;
    v.set(x, y, z, rim ? (hashf(x, y, rimSeed) < 0.5 ? MT.snowB : MT.snowD) : MT.snow, 3);
  }
}
// brick by course: a brick 4 long and 2 high, offset every other course, a tone per brick, dark mortar line
const tneBrick = (u, z, s) => { const c = z >> 1, b = ((u + (c & 1) * 2) >> 2); return (z & 1) === 1 && ((u + (c & 1) * 2) & 3) === 0 ? TNE.brickD : tnePick(TNE.brick, b * 31 + c, s); };

// a girder span, x along the track (24), y across (44, tracks centred on y 12 and 32), deck top at z 7. With bent:
// the column cross-beam under its middle. The girders' sides carry rivet rows and rust run-off from them
function vTneSpan(bent, broken, tram, n) {
  const L = 24, W = 44, v = new Vox(L, W, tram != null ? 25 : 13);
  for (let x = 0; x < L; x++) {
    if (broken && x > 12 + ((x * 7 + 3) % 5)) continue;
    const pan = x >> 2;
    // the two plate girders, z 1..9, ribs every 6, rivets on two rows, rust under some
    for (const y of [0, 1, W - 2, W - 1]) for (let z = 1; z < 10; z++) {
      let c = tnePick(TNE.girder, pan, y > 2 ? 3 : 4);
      if (x % 6 === 0) c = TNE.rivet;
      else if ((z === 8 || z === 3) && x % 2 === 0) c = TNE.rivet;
      else if (z < 8 && z > 3 && hashf(pan, y > 2, 21) < 0.35 && x % 6 === 2) c = z < 6 ? TNE.rustD : TNE.rust;
      if (z === 1) c = TNE.girderD;
      v.set(x, y, z, c);
    }
    // deck plate and ballast, sleepers under each track every 3
    v.box(x, 2, 4, x + 1, W - 2, 5, TNE.plate);
    v.box(x, 2, 5, x + 1, W - 2, 6, (xx, y) => hashf(xx, y, 22) < 0.2 ? 0x5a5460 : TNE.ballast);
    for (const ty of [12, 32]) if (x % 3 !== 1) v.box(x, ty - 6, 6, x + 1, ty + 6, 7, tnePick(TNE.sleeper, (x / 3 | 0) + ty, 5));
    // snow: drifted between the tracks and along both walkways, a little on the sleepers
    for (let y = 2; y < W - 2; y++) {
      const mid = y > 18 && y < 26, walk = y < 6 || y > W - 7;
      if (mid || walk) { const top = mid && y > 19 && y < 25 ? 8 : 7; for (let z = 6; z < top; z++) v.set(x, y, z, MT.snowB, 3); v.set(x, y, top, (mid ? y === 19 || y === 25 : y === 5 || y === W - 6) ? MT.snowD : MT.snow, 3); }
      else if (hashf(x, y, 23) < 0.18 && !v.get(x, y, 6)) v.set(x, y, 6, MT.snow, 3);
    }
    // girder tops: a snow cap, and the railing: posts every 6, an ink top rail
    for (const y of [0, 1, W - 2, W - 1]) v.set(x, y, 10, MT.snow, 3);
    for (const y of [1, W - 2]) { if (x % 6 === 3) { v.set(x, y, 11, TNE.girderD); } v.set(x, y, 12, MT.ink); }
  }
  // icicles off the girders' bottom flange
  for (let x = 1; x < L; x += 3) for (const y of [0, W - 1]) if (hashf(x, y, 24) < 0.4 && !(broken && x > 12)) v.set(x, y, 0, MT.snowB);
  if (bent) { // the cross-beam over the columns: deep box girder, rivets, under the deck
    for (let x = 10; x < 14; x++) for (let y = 0; y < W; y++) for (let z = 0; z < 4; z++) v.set(x, y, z, (z === 0 || x === 10 || x === 13) && y % 3 === 0 ? TNE.rivet : TNE.girderD);
  }
  if (broken) { // the torn end: bent girder ends hanging down, a lemon/ink warning board on the rail end
    for (const y of [0, 1, W - 2, W - 1]) for (let z = 0; z < 6; z++) v.set(13 + (z >> 1), y, -z + 5, TNE.rust);
    for (let y = 2; y < W - 2; y++) v.set(12, y, 8, ((y >> 1) & 1) ? MT.lemon : MT.ink);
  }
  // a section of the stranded tram on the left track (y 4..19): the tram is three of these spans long, so it bends a
  // little with the viaduct, like an articulated car
  if (tram != null) { const T = vTneTram(n); for (let z = 0; z < 18; z++) for (let y = 0; y < 16; y++) for (let x = 0; x < 22; x++) { const f = T.get(x + 22 * tram, y, z); if (f) v.set(x + 1, y + 4, z + 6, T.col(x + 22 * tram, y, z), f); } }
  return v;
}
for (let k = 0; k < 3; k++) def('tn_elev_spant' + k, { N: 64, outline: 'soft', night: true }, (n) => vTneSpan(false, false, k, n));
def('tn_elev_span', { N: 64, outline: 'soft' }, () => vTneSpan(false));
def('tn_elev_spanc', { N: 64, outline: 'soft' }, () => vTneSpan(true));
def('tn_elev_spanb', { N: 64, outline: 'soft' }, () => vTneSpan(false, true));

// a column: a concrete footing with the hazard band, a riveted steel H-column, a flared cap under the cross-beam. 8 x 8 x 20
def('tn_elev_col', { N: 16, col: 4.5, outline: 'soft' }, () => {
  const v = new Vox(8, 8, 20);
  v.box(0, 0, 0, 8, 8, 3, (x, y, z) => tnePick(TN.concrete, x + y, z));
  for (let z = 3; z < 17; z++) {
    v.box(2, 2, z, 6, 6, z + 1, (x, y) => (x === 2 || x === 5) && (y === 2 || y === 5) ? TNE.girderD : z % 4 === 0 && (x === 2 || y === 2) ? TNE.rivet : tnePick(TNE.girder, z >> 2, 7));
    if (z % 5 === 2) for (const [x, y] of [[2, 3], [5, 4]]) v.set(x, y, z, TNE.rust);
  }
  v.box(1, 1, 17, 7, 7, 18, TNE.girder[0]); v.box(0, 0, 18, 8, 8, 20, (x, y) => (x + y) % 3 === 0 ? TNE.rivet : TNE.girderD);
  v.box(0, 0, 3, 8, 8, 4, MT.snow, 3); v.box(2, 2, 3, 6, 6, 4, TNE.girderD); // snow on the footing round the column
  return prHazard(v, 3);
});

// the approach ramp, a brick embankment between retaining walls with stone coping, its top h (the sleepers) and the
// tracks' ballast on it. 24 x 44 x h+2
const TNE_ABUT = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26];
for (const h of TNE_ABUT) def('tn_elev_abut' + h, { N: 64, col: h < 7 ? 0 : 13, outline: 'soft' }, () => {
  const L = 24, W = 44, v = new Vox(L, W, h + 3);
  for (let x = 0; x < L; x++) {
    for (const [y0, y1] of [[0, 3], [W - 3, W]]) for (let y = y0; y < y1; y++) for (let z = 0; z < h; z++) v.set(x, y, z, z >= h - 2 ? tnePick(TNE.coping, x >> 2, 9) : tneBrick(x + y, z, 8));
    v.box(x, 3, 0, x + 1, W - 3, h - 1, 0x5a4a44);
    v.box(x, 3, h - 1, x + 1, W - 3, h, TNE.ballast);
    for (const ty of [12, 32]) if (x % 3 !== 1) v.box(x, ty - 6, h, x + 1, ty + 6, h + 1, tnePick(TNE.sleeper, (x / 3 | 0) + ty, 5));
    for (let y = 3; y < W - 3; y++) if (!v.get(x, y, h)) v.set(x, y, h, (y > 18 && y < 26) || y < 6 || y > W - 7 ? MT.snow : TNE.ballast, 3);
    for (const y of [0, 1, 2, W - 3, W - 2, W - 1]) v.set(x, y, h, y === 2 || y === W - 3 ? MT.snowD : MT.snow, 3);
  }
  return h >= 6 ? prHazard(v, 3) : v;
});

// the stranded tram: rose body, cream window band (lit), a lemon roof walk (you grind over it), pantograph folded at
// one end, snow drifted on the roof, both cab ends with windscreen, headlamps and our own route board. 64 x 16 x 17
function vTneTram(n) {
  const L = 66, W = 16, v = new Vox(L, W, 18);
  for (let x = 2; x < L - 2; x++) {
    // bogies under the ends, skirt
    if (x < 14 || x > L - 15) v.box(x, 3, 0, x + 1, W - 3, 2, x % 5 === 0 ? 0x4a4a58 : MT.ink);
    v.box(x, 1, 2, x + 1, W - 1, 3, MT.ink);
    for (let z = 3; z < 15; z++) for (const y of [1, W - 2]) {
      let c = tnePick(TNE.tram, x >> 3, 12), f = 1;
      if (z === 6) c = TNE.cream;
      else if (z >= 8 && z <= 12) { const p = (x - 2) % 8; c = p === 0 ? TNE.cream : (n || hashf(x >> 3, y, 13) < 0.5) && hashf(x >> 3, y, 14) < 0.75 ? (z > 10 ? TNE.winD : TNE.win) : TNE.glass; f = c === TNE.win || c === TNE.winD ? 2 : 1; }
      else if (z === 13) c = TNE.cream;
      if (x % 16 === 9 && z < 8 && z > 2) c = shadeCol(c, 0.75); // door seams
      v.set(x, y, z, c, f);
    }
    v.box(x, 2, 3, x + 1, W - 2, 14, 0x3a2a34); // the inside
    // roof: grey, the lemon roof walk down the middle (the grind line), snow drifted over the rest
    v.box(x, 1, 14, x + 1, W - 1, 15, 0x8a8a9a);
    for (let y = 1; y < W - 1; y++) { const walk = y >= 6 && y <= 9; v.set(x, y, 15, walk ? (x % 4 === 0 ? MT.ink : MT.lemon) : hashf(x >> 1, y, 15) < 0.8 ? MT.snow : MT.snowB, walk ? 1 : 3); }
    if (hashf(x, 3, 16) < 0.5) v.set(x, 2, 16, MT.snow, 3);
  }
  // cab ends: windscreen, headlamps, route board (a lemon board with an ink 7), bumper
  for (const [x, dx] of [[2, 1], [L - 3, -1]]) {
    for (let y = 1; y < W - 1; y++) for (let z = 2; z < 15; z++) {
      let c = tnePick(TNE.tram, 0, 12), f = 1;
      if (z >= 8 && z <= 12 && y > 2 && y < W - 3) { c = n ? 0x6a8ab4 : TNE.glass; }
      if (z === 13 && y > 4 && y < W - 5) { c = (y === 8 || y === 9) || (y === 10 && z === 13) ? MT.ink : MT.lemon; f = 2; }
      if (z === 4 && (y === 3 || y === W - 4)) { c = 0xfff4c0; f = 2; }
      if (z === 2) c = MT.ink;
      v.set(x, y, z, c, f); v.set(x + dx, y, 2, MT.ink);
    }
  }
  // pantograph folded on its base near the uphill end
  v.box(6, 5, 15, 12, 11, 16, 0x4a4a58); v.line(6, 6, 16, 11, 6, 17, 0x2a2a34); v.line(6, 9, 16, 11, 9, 17, 0x2a2a34);
  for (let x = 2; x < L - 2; x += 3) if (hashf(x, 1, 17) < 0.5) { v.set(x, 0, 14, MT.snowB); v.set(x, W - 1, 14, MT.snowB); } // icicles
  return v;
}

// the station, three blocks of one model along x (0..96): a brick ticket hall under a concrete platform (top z 26, a
// lemon safety line along its track edge at y 0), a canopy on steel posts over the track-side half of x 10..60, lamps
// under it, benches and people waiting. The street face (y 29) has arched lit windows and the door
const TNE_STW = 30;
function vTneStation(n) {
  const L = 96, W = TNE_STW, v = new Vox(L, W, 42);
  for (let x = 0; x < L; x++) {
    for (let y = 0; y < W; y++) {
      const face = y === W - 1 || x === 0 || x === L - 1, inner = y === 0;
      for (let z = 0; z < 22; z++) {
        if (!face && !inner && y > 1) continue;
        let c = tneBrick(face && y === W - 1 ? x : y + x, z, 30), f = 1;
        if (z < 2) c = tnePick(TN.concrete, x >> 2, z);
        if (y === W - 1) { // arched windows every 16, the door at x 40..48, a poster at x 72
          const p = x % 16, ar = z < 15 - (p === 5 || p === 12 ? 1 : 0);
          if (x >= 40 && x < 48 && z >= 2 && z < 16) { c = x === 40 || x === 47 || z === 15 ? MT.cream : n ? TNE.win : 0x5a4030; f = n && c === TNE.win ? 2 : 1; }
          else if (p >= 5 && p <= 12 && z >= 6 && ar) { c = p === 5 || p === 12 || z === 6 ? MT.cream : (n || hashf(x >> 4, 1, 31) < 0.4) && hashf(x >> 4, 2, 31) < 0.7 ? (z > 11 ? TNE.winD : TNE.win) : TNE.glass; f = c === TNE.win || c === TNE.winD ? 2 : 1; }
          else if (x >= 70 && x < 82 && z >= 6 && z < 14) { c = x === 70 || x === 81 || z === 6 || z === 13 ? MT.ink : (x + z) % 5 < 2 ? MT.violet : MT.rose; }
        }
        v.set(x, y, z, c, f);
      }
      if (x > 0 && x < L - 1 && y > 0 && y < W - 1) for (let z = 2; z < 21; z++) if (!v.get(x, y, z)) v.set(x, y, z, 0x4a3a36);
      // platform slab z 22..26: concrete, a lemon/ink safety line on the track edge, snow swept to the street side
      v.box(x, y, 22, x + 1, y + 1, 25, tnePick(TN.concrete, x >> 3, 33));
      const top = y < 2 ? (x % 4 < 2 ? MT.lemon : MT.ink) : y > W - 5 ? MT.snow : y < 5 ? tnePick(TN.stone, x >> 2, 34) : hashf(x, y, 35) < 0.35 ? MT.snow : tnePick(TN.stone, (x >> 2) + y, 34);
      v.set(x, y, 25, top, y > W - 5 || top === MT.snow ? 3 : 1);
    }
    // parapet on the street side of the platform
    v.set(x, W - 1, 26, x % 8 === 0 ? TNE.girderD : MT.ink); if (x % 8 === 0) v.set(x, W - 1, 27, MT.snow, 3);
  }
  // canopy: posts at y 11, a sheet roof y 1..13 at z 36..38 over x 10..60, its eaves lit underneath, snow on top
  for (let x = 12; x < 60; x += 12) { v.box(x, 11, 26, x + 1, 12, 36, TNE.girderD); v.line(x, 11, 33, x, 6, 36, TNE.girderD); }
  for (let x = 10; x < 60; x++) for (let y = 1; y < 14; y++) {
    v.set(x, y, 36, y === 1 || x === 10 || x === 59 ? MT.rose : 0x5a5070);
    v.set(x, y, 37, y === 1 || y === 13 || x === 10 || x === 59 ? MT.snowD : MT.snow, 3);
    if (x % 6 === 3 && (y === 4 || y === 10)) v.set(x, y, 35, n ? TNE.win : 0xd8c8a0, 2);
  }
  // the station board on the canopy's uphill end (violet, our own pixel name: a rail and a dot), a clock
  v.box(9, 3, 30, 10, 12, 35, (x, y, z) => z === 30 || z === 34 || y === 3 || y === 11 ? MT.cream : (z === 32 && y > 4 && y < 10) || (y === 7 && z === 33) ? MT.cream : MT.violet, 2);
  v.box(34, 6, 31, 36, 9, 34, (x, y, z) => y === 7 && z === 32 ? MT.ink : MT.cream, 2);
  // benches and people waiting
  for (const x of [20, 46, 70]) v.box(x, 18, 26, x + 8, 21, 28, (xx, y, z) => z === 27 ? 0x9a6238 : TNE.girderD);
  const folk = [[18, 6, 0], [24, 15, 1], [52, 8, 2], [66, 16, 3], [80, 7, 4]];
  for (const [x, y, i] of folk) mtStamp(v, vPerson(i + 3, i & 1), x, y, 26, i & 1 ? 1 : 0);
  // the walkway at the downhill end: steps where the track side rail crosses (just ballast)
  return prHazard(v.snow(0.1, 36), 2);
}
// the three blocks: a shared build, cut to x thirds, so each carries a collider of its own size
for (let k = 0; k < 3; k++) def('tn_elev_sta' + k, { N: 64, col: 13, outline: 'soft', night: true }, (n) => {
  const full = vTneStation(n), v = new Vox(32, TNE_STW, 42);
  for (let z = 0; z < 42; z++) for (let y = 0; y < TNE_STW; y++) for (let x = 0; x < 32; x++) { const f = full.get(x + 32 * k, y, z); if (f) v.set(x, y, z, full.col(x + 32 * k, y, z), f); }
  return v;
});
// the stair up to the platform's uphill end: brick cheek walls, snowy treads rising along x to z 25. 72 x 12 x 27
def('tn_elev_stair', { N: 64, col: 6, outline: 'soft' }, () => {
  const L = 72, W = 12, v = new Vox(L, W, 28);
  for (let x = 0; x < L; x++) {
    const h = Math.max(1, Math.round(25 * (x + 1) / L)), tread = Math.floor(h / 2) * 2 + 1;
    for (const y of [0, W - 1]) for (let z = 0; z <= h + 1; z++) v.set(x, y, z, z >= h ? tnePick(TNE.coping, x >> 2, 40) : tneBrick(x, z, 41));
    v.box(x, 1, 0, x + 1, W - 1, tread, 0x6a6470);
    v.box(x, 1, tread, x + 1, W - 1, tread + 1, (xx, y) => y < 3 || y > W - 4 ? MT.snow : x % 4 === 0 ? MT.snowD : 0x8d8a98, 3);
  }
  return prHazard(v, 2);
});

// a steam vent in the street: a hazard-banded kerb box, a steel grate, and a column of steam (pale, unshaded puffs
// that lean down the run). 12 x 12 x 34
def('tn_elev_vent', { N: 24, col: 5, outline: 'soft', shadow: false }, () => {
  const v = new Vox(18, 14, 28);
  v.box(1, 1, 0, 11, 11, 3, (x, y, z) => tnePick(TN.concrete, x + y, z));
  v.box(2, 2, 3, 10, 10, 4, (x, y) => (x + y) % 2 ? MT.ink : TNE.girderD);
  prHazard(v, 3);
  // the plume: round puffs, broken at their edges, growing and drifting down the run (+x)
  for (let k = 0; k < 6; k++) {
    const z = 6 + k * 3.2, r = 2.6 + k * 0.7, cx = 6 + k * 1.3, cy = 6 + Math.sin(k * 2.1) * 0.9;
    v.ell(cx, cy, z, r, r * 0.95, 2.4, (x, y, zz) => { const e = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; return hashf(x, y, zz + 50) < 0.1 + e * 0.5 ? -1 : e > 0.6 ? 0xc8c4e0 : 0xeeecf8; }, 2);
  }
  return v;
});

// a brick goods warehouse, its front (y 0) to the street: two loading doors (one open and lit), a row of windows, a
// painted number, sawtooth roof lights with snow on their backs, a dock with crates. 64 x 40 x 30. Both x ends detailed
def('tn_elev_ware', { N: 64, col: 22, outline: 'soft', night: true }, (n) => {
  const L = 64, W = 40, H = 20, v = new Vox(L, W, 31);
  for (let x = 0; x < L; x++) for (let y = 0; y < W; y++) {
    const face = y === 4 || y === W - 1 || x === 0 || x === L - 1;
    if (!face) { if (y > 4) v.box(x, y, 0, x + 1, y + 1, H - 1, 0x3a2a28); continue; }
    if (y < 4) continue;
    for (let z = 0; z < H; z++) {
      const u = y === 4 || y === W - 1 ? x : y;
      let c = z < 2 ? tnePick(TN.concrete, u >> 2, 50) : z >= H - 2 ? tnePick(TNE.coping, u >> 2, 51) : tneBrick(u, z, 52), f = 1;
      if (y === 4) {
        const door = (x >= 8 && x < 22) ? 0 : (x >= 40 && x < 54) ? 1 : -1;
        if (door >= 0 && z >= 2 && z < 14) {
          const dx = door ? x - 40 : x - 8;
          c = dx === 0 || dx === 13 || z === 13 ? MT.ink : door === 1 && n ? (z < 6 ? TNE.winD : TNE.win) : z % 2 ? 0x6a7288 : 0x5a6278; f = door === 1 && n && c !== MT.ink ? 2 : 1;
        } else if (z >= 14 && z < 17 && x % 8 > 1 && x % 8 < 6) { c = (n || hashf(x >> 3, 4, 53) < 0.4) && hashf(x >> 3, 5, 53) < 0.6 ? TNE.win : TNE.glass; f = c === TNE.win ? 2 : 1; }
        else if (x >= 26 && x < 36 && z >= 4 && z < 13) { // our painted goods number: a big cream 3 on an ink panel
          const px = x - 27, pz = 11 - z, on = px >= 0 && px < 8 && pz >= 0 && pz < 8 && (pz === 0 || pz === 3 || pz === 7 || px >= 6);
          c = on ? MT.cream : MT.ink;
        }
      } else if ((x === 0 || x === L - 1) && z >= 8 && z < 14 && y % 10 > 3 && y % 10 < 8) { c = n && hashf(y >> 3, x, 54) < 0.6 ? TNE.win : TNE.glass; f = c === TNE.win ? 2 : 1; }
      v.set(x, y, z, c, f);
    }
  }
  // sawtooth roof: teeth along x every 16, a glazed steep face (lit at night), snow on the long slope
  for (let x = 0; x < L; x++) { const p = x % 16; for (let y = 4; y < W; y++) {
    const top = H + Math.min(9, Math.round(p * 0.6));
    for (let z = H - 1; z < top; z++) v.set(x, y, z, 0x4a4858);
    const glass = p === 15, edge = y === 4 || y === W - 1;
    if (glass) { const lit = n && hashf(x >> 4, y >> 3, 57) < 0.3; for (let z = H; z < top + 1; z++) v.set(x, y, z, lit ? (z % 2 ? TNE.win : TNE.winD) : z % 2 ? 0x3a4a68 : 0x4a5a7c, lit ? 2 : 1); }
    else v.set(x, y, top, edge ? MT.snowD : hashf(x, y, 55) < 0.12 ? MT.snowB : MT.snow, 3);
  } }
  // the loading dock in front, crates on it, a lamp over the open door
  v.box(4, 0, 0, L - 4, 4, 4, (x, y, z) => z === 3 ? (y === 0 ? MT.lemon : MT.snow) : tnePick(TN.concrete, x >> 2, 56), 1);
  for (const [x, k] of [[10, 0], [24, 1], [30, 2], [56, 1]]) v.box(x, 0, 4, x + 5, 4, 8 + k, (xx, y, z) => z === 7 + k ? MT.snow : (xx + z) % 3 === 0 ? 0x7d5233 : 0x9a6a3c);
  v.box(46, 2, 15, 48, 4, 17, n ? 0xfff0c0 : 0xb0a890, 2);
  return prHazard(v, 2);
});
// a length of brick wall with pilasters and a snow cap, for the neck. 48 x 6 x 14
def('tn_elev_wall', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(48, 6, 15);
  for (let x = 0; x < 48; x++) {
    const pil = x % 16 < 3, d = pil ? 0 : 1;
    for (let y = d; y < 6 - d; y++) for (let z = 0; z < 13; z++) v.set(x, y, z, z > 11 ? tnePick(TNE.coping, x >> 2, 60) : tneBrick(x + y, z, 61));
    for (let y = d; y < 6 - d; y++) v.set(x, y, 13, MT.snow, 3);
    if (pil) for (let y = 0; y < 6; y++) v.set(x, y, 14, MT.snow, 3);
  }
  return v;
});
// buffer stop at the end of a track: a steel frame, a lemon/ink chevron beam, a red lamp on top. 8 x 16 x 12
def('tn_elev_buffer', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(8, 16, 12);
  v.line(0, 4, 0, 6, 4, 7, TNE.girderD); v.line(0, 11, 0, 6, 11, 7, TNE.girderD);
  v.box(5, 2, 3, 8, 14, 8, (x, y, z) => x === 7 ? (((y + z) >> 1) & 1 ? MT.lemon : MT.ink) : TNE.girder[0]);
  v.box(6, 7, 8, 8, 9, 11, 0x2a2a34); v.box(6, 7, 10, 8, 9, 12, 0xff4a3a, 2);
  return v.snow(0.4, 62);
});
// a stack of goods crates in the street. 14 x 12 x 12
def('tn_elev_crates', { N: 32, col: 6, outline: 'soft' }, () => {
  const v = new Vox(14, 12, 13);
  const cr = (x0, y0, z0, s, k) => v.box(x0, y0, z0, x0 + s, y0 + s, z0 + s, (x, y, z) => z === z0 + s - 1 ? MT.snow : x === x0 || y === y0 || x === x0 + s - 1 || y === y0 + s - 1 ? 0x6a4a2c : (z + k) % 3 === 0 ? 0x8a5a34 : 0xa67444, 1);
  cr(0, 0, 0, 7, 0); cr(7, 1, 0, 7, 1); cr(2, 5, 0, 6, 2); cr(3, 2, 7, 6, 1);
  return v;
});
// a goods van left on the street tracks: rust-red planked body on a dark frame, a sliding door, a snow roof, buffers
// and a lamp at both ends. 40 x 14 x 16
def('tn_elev_wagon', { N: 48, col: 9, outline: 'soft' }, () => {
  const L = 40, W = 14, v = new Vox(L, W, 17);
  for (let x = 1; x < L - 1; x++) {
    if (x % 13 < 4 && (x < 12 || x > 28)) v.box(x, 2, 0, x + 1, W - 2, 3, x % 13 === 1 ? 0x4a4a58 : MT.ink);
    v.box(x, 1, 3, x + 1, W - 1, 4, MT.ink);
    for (let z = 4; z < 14; z++) for (const y of [1, W - 2]) {
      let c = tnePick(TN.rust, (x >> 2) + z * 3, 70);
      if (x % 8 === 0) c = 0x6a3420;
      if (x >= 15 && x < 25 && z < 13) c = x === 15 || x === 24 ? MT.ink : z % 3 === 0 ? 0x7a4430 : 0x8a4a2e;
      if (z === 13) c = 0x5a2a1c;
      v.set(x, y, z, c);
    }
    v.box(x, 2, 4, x + 1, W - 2, 13, 0x3a2420);
    for (let y = 1; y < W - 1; y++) v.set(x, y, 14, y < 4 || y > W - 5 ? (hashf(x >> 1, y, 73) < 0.5 ? 0x7a3a24 : MT.snowB) : y === 4 || y === W - 5 ? MT.snowD : MT.snow, y < 4 || y > W - 5 ? 1 : 3);
    if (hashf(x, 0, 71) < 0.5) v.set(x, 0, 13, MT.snowB);
  }
  for (const [x, dx] of [[1, -1], [L - 2, 1]]) {
    for (let y = 1; y < W - 1; y++) for (let z = 4; z < 14; z++) v.set(x, y, z, z === 13 ? 0x5a2a1c : tnePick(TN.rust, y >> 2, 72));
    for (const y of [3, W - 4]) v.box(x + dx, y - 1, 4, x + dx + 1, y + 1, 6, TNE.girderD);
    v.box(x + dx, 6, 9, x + dx + 1, 8, 11, 0xff6a4a, 2);
  }
  return prHazard(v, 4);
});
// oil drums in a huddle, snow on their lids. 12 x 12 x 8
def('tn_elev_drums', { N: 24, col: 5, outline: 'soft' }, () => {
  const v = new Vox(12, 12, 8);
  [[3, 3, 0x3a6a8a], [8.5, 3.5, MT.tang], [5.5, 8.5, 0x3a6a8a], [9.5, 9, 0x5a5a6a]].forEach(([x, y, c], k) =>
    v.cyl(x, y, 0, 7, 2.5, (xx, yy, z) => z === 6 ? MT.snow : z % 3 === 1 ? shadeCol(c, 0.75) : c));
  return v;
});
// a kerb bollard: an ink and tangerine post with a snow cap. 3 x 3 x 7
def('tn_elev_bollard', { N: 8, col: 1.6 }, () => {
  const v = new Vox(3, 3, 7);
  v.box(0, 0, 0, 3, 3, 6, (x, y, z) => ((z >> 1) & 1) ? MT.tang : MT.ink); v.box(0, 0, 6, 3, 3, 7, MT.snow, 3);
  return v;
});
// a railway signal on a lattice post: a head with a red and a green lamp, a lemon-banded foot. 6 x 6 x 30
def('tn_elev_signal', { N: 16, col: 2, night: true }, () => {
  const v = new Vox(6, 6, 30);
  v.box(1, 1, 0, 5, 5, 2, TN.concrete[0]);
  for (let z = 2; z < 22; z++) { v.set(2, 2, z, TNE.girderD); v.set(3, 3, z, TNE.girderD); if (z % 3 === 0) v.box(2, 2, z, 4, 4, z + 1, TNE.girder[0]); }
  v.box(1, 1, 21, 5, 5, 29, MT.ink); v.box(0, 2, 26, 1, 4, 28, 0xff4a3a, 2); v.box(0, 2, 22, 1, 4, 24, 0x4aff9a, 2);
  v.box(1, 1, 29, 5, 5, 30, MT.snow, 3);
  return prHazard(v, 2);
});
// a street kiosk: a green-black hut with a lit hatch, a striped rose awning, papers on the counter, snow on the roof.
// 18 x 14 x 17 (the hatch on +y; both x ends with a poster)
def('tn_elev_kiosk', { N: 32, col: 7, outline: 'soft', night: true }, (n) => {
  const v = new Vox(18, 16, 18);
  v.box(1, 1, 0, 17, 13, 13, (x, y, z) => z < 2 ? TN.concrete[1] : (x + z) % 5 === 0 ? 0x23403a : 0x2e5048);
  v.box(4, 12, 5, 14, 13, 11, (x, y, z) => x === 4 || x === 13 || z === 10 ? MT.cream : n ? (z > 8 ? TNE.winD : TNE.win) : TNE.glass, 2);
  v.box(3, 13, 5, 15, 15, 6, (x) => x % 3 ? MT.cream : MT.ink);
  for (let x = 2; x < 16; x++) for (let k = 0; k < 3; k++) v.set(x, 13 + k, 12 - k, ((x >> 1) & 1) ? MT.rose : MT.cream);
  for (const x of [1, 16]) v.box(x, 3, 4, x + 1, 10, 10, (xx, y, z) => (y + z) % 4 < 2 ? MT.violet : MT.lemon);
  v.box(0, 0, 13, 18, 14, 14, MT.ink); tneSnowTop(v, 0, 0, 18, 14, 14, 90); v.box(4, 3, 15, 14, 11, 16, MT.snow, 3);
  return prHazard(v, 2);
});
// light pools for ours (47_rooms.js LIGHT_SRC, keyed by model name)
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  tn_elev_sta1: { c: '#ffc070', dz: 30, sz: 1.3, a: 0.7, night: 1 }, tn_elev_ware: { c: '#ffbc84', dz: 10, sz: 1.2, a: 0.45, night: 1 },
  tn_elev_spant1: { c: '#ffd090', dz: 30, sz: 0.6, a: 0.3, night: 1 }, tn_elev_signal: { c: '#ff5040', dz: 27, sz: 0.45, a: 0.7 }, tn_elev_kiosk: { c: '#ffc070', dz: 8, sz: 0.6, a: 0.5, night: 1 }, tn_elev_buffer: { c: '#ff4a3a', dz: 10, sz: 0.5, a: 0.8 },
});

// ---------- the piece ----------
function tneBuild() {
  const HW = 180, HN = 135, hw = (d) => d < 2300 ? HW : lerp(HW, HN, clamp((d - 2300) / 240, 0, 1));
  const objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL;
  // the viaduct: spans stepped by their own length along the curve, a bent of two columns under every third
  let tramK = 0; const bents = []; // the bents' middles: the bots steer round a pair of columns as one piece
  const deck = (V, hf, first, last) => {
    let ds = V.s0 + 12, k = 0;
    while (ds < V.s1 + 2) {
      const lat = tneLat(V, ds), sl = (tneLat(V, ds + 4) - tneLat(V, ds - 4)) / 8, rot = Math.atan(sl), h = hf(ds);
      if (h >= TNE_DECK - 1) {
        const bent = k % 3 === 1 && !TNE_OPEN.some(([a, b]) => ds > a && ds < b), tp = V === TNE_B && ds > TNE_TRAM[0] && tramK < 3 ? tramK++ : -1, broken = (last && ds > V.s1 - 26) ? 0 : (first && ds < V.s0 + 20) ? Math.PI : -1;
        if (tp === 0) TNE_TRAM[0] = ds - 11; if (tp === 2) TNE_TRAM[1] = ds + 11;
        put(tp >= 0 ? 'tn_elev_spant' + tp : broken >= 0 ? 'tn_elev_spanb' : bent ? 'tn_elev_spanc' : 'tn_elev_span', ds, lat, rot + (broken > 0 ? broken : 0), { fl: NC, oz0: TNE_DECK - 7 });
        if (bent) { for (const sd of [-1, 1]) put('tn_elev_col', ds - Math.sin(rot) * sd * 19, lat + Math.cos(rot) * sd * 19, rot); bents.push([ds, lat]); }
        k++;
      } else { // the ramp: brick embankment pieces, their tops just under the tracks
        const a = TNE_ABUT.reduce((b, x) => Math.abs(x - (h - 2)) < Math.abs(b - (h - 2)) ? x : b, 2);
        put('tn_elev_abut' + a, ds, lat, rot, a < 7 ? { fl: NC } : {});
      }
      ds += 23 / Math.sqrt(1 + sl * sl);
    }
  };
  deck(TNE_A, tneHA, false, true); deck(TNE_B, (d) => tneHB(d, false), true, false);
  // B's end: buffer stops on both tracks, red lamps
  { const d = TNE_B.s1 - 6, l = tneLat(TNE_B, d); for (const sd of [-1, 1]) put('tn_elev_buffer', d, l + sd * TNE_G, 0, { fl: NC, oz0: TNE_DECK }); }
  // the station beside A: three blocks, then the stair in front of the uphill one
  for (let k = 0; k < 3; k++) { const d = TNE_ST.s0 + 16 + 32 * k; put('tn_elev_sta' + k, d, tneLat(TNE_A, d) + TNE_ST.y0 + TNE_STW / 2); }
  { const d = TNE_ST.s0 - 36; put('tn_elev_stair', d, tneLat(TNE_A, d) + TNE_ST.y0 + 22); }
  // folk on the street by the station door and at the vents
  [[530, 82, 0], [536, 88, 1], [544, 80, 2], [1040, -88, 3], [1840, 150, 4], [1846, 156, 5]].forEach(([d, o, i]) => put('fan' + i, d, (i < 3 ? tneLat(TNE_A, d) + TNE_ST.y0 + TNE_STW : 0) + (i < 3 ? o - 78 : o), i, { fl: NC | OB_FAN })); // folk: a crowd you brush past (OB_FAN), the three at the door close to the station's face
  // street: the low line's furniture, dealt out down the run but kept off the viaduct's footprint, the kicker run-ins,
  // the station, the box rail and the landing under the buffers (a seeded stream, so it is the same every build)
  const KS = [[300, 40], [780, 70], [1288, 112], [2440, -30]], placed = [];
  const busy = (d, l, r) => {
    for (const V of [TNE_A, TNE_B]) if (d > V.s0 - 20 && d < V.s1 + 20 && Math.abs(l - tneLat(V, clamp(d, V.s0, V.s1))) < 30 + r) return true;
    // the station and its stair, and the run-in to the stair rail (it starts at ds 408 out by the stair's foot)
    if (d > 220 && d < 620 && l > tneLat(TNE_A, d) + 14 && l < tneLat(TNE_A, d) + 70 + r) return true;
    if (KS.some(([kd, kl]) => d > kd - 150 && d < kd + 110 && Math.abs(l - kl) < 44 + r)) return true;
    // and their landings: at a course's pace (~550) a K1 here flies 300-400, so keep a lane past each kicker clear
    if (KS.some(([kd, kl]) => d >= kd + 110 && d < kd + 520 && Math.abs(l - kl) < 52 + r)) return true;
    if (d > 2170 && d < 2420 && Math.abs(l + 80) < 70) return true; // the drop off the buffers lands here
    if (d > 1580 && d < 1860 && Math.abs(l - 138) < 26 + r) return true; // the dock box rail
    if (Math.abs(l) > hw(d) - 26) return true;
    return placed.some(([pd, pl]) => Math.hypot(pd - d, pl - l) < 32 + r);
  };
  const pairs = []; // bollard pairs: one solid each for the bots, not two posts to steer between
  const rs = mulberry32(17), tl = (d) => 40 + 70 * Math.sin(d / 420);
  for (const [d, l] of [[350, 92], [640, 10], [1010, -110], [1440, -40], [1720, 70], [1980, 60], [2330, 30]]) if (!busy(d, l, 4)) { put('tn_elev_vent', d, l); placed.push([d, l]); }
  for (let d = 60; d < 2320; d += 26 + rs() * 22) {
    for (let t = 0; t < 4; t++) {
      const q = rs(), wag = q < 0.16, l = wag ? tl(d) : (rs() * 2 - 1) * (hw(d) - 30), r = wag ? 18 : 6;
      // the small stuff stands along the pavements; the middle of the street is the wagons', the vents' and the columns'
      // (a field of drums and posts across the whole width left the street no line the bots could hold at speed)
      if (busy(d, l, r) || (!wag && Math.abs(l) < 92)) continue;
      if (wag) put('tn_elev_wagon', d, l, Math.atan(70 / 420 * Math.cos(d / 420)));
      else if (q < 0.36) put('tn_elev_drums', d, l, rs() * TAU);
      else if (q < 0.54) put('tn_elev_crates', d, l, rs() * TAU);
      else if (q < 0.68) put('tn_elev_signal', d, l, Math.PI / 2);
      else if (q < 0.82) { put('tn_elev_bollard', d, l - 6, 0, { pair: true }); put('tn_elev_bollard', d, l + 6, 0, { pair: true }); pairs.push([d, l]); }
      else if (q < 0.88) { put('tn_elev_kiosk', d, l, rs() < 0.5 ? 0 : Math.PI); put('fan' + ((rs() * 6) | 0), d + 4, l + 14, rs() * TAU, { fl: NC | OB_FAN }); }
      else if (q < 0.94) put('fan' + ((rs() * 6) | 0), d, l, rs() * TAU, { fl: NC | OB_FAN });
      else put('snowman', d, l, rs() * TAU);
      placed.push([d, l]); break;
    }
  }
  // kerb bollards along both pavements
  for (let d = 30; d < 2600; d += 38) for (const sd of [-1, 1]) put('tn_elev_bollard', d, sd * (hw(d) - 22), 0, { kerb: true });
  for (let d = 120; d < 2560; d += 190) for (const sd of [-1, 1]) { const l = sd * (hw(d) - 6); put('lamppost', d + (sd > 0 ? 95 : 0), l, sd > 0 ? Math.PI : 0); }
  // warehouses along both edges, facing the street; brick walls make the neck at the end
  for (const sd of [-1, 1]) for (let d = sd < 0 ? 40 : 90; d < 2300; d += 72) put('tn_elev_ware', d, sd * (hw(d) + 26), sd < 0 ? Math.PI : 0);
  for (const sd of [-1, 1]) for (let d = 2340; d < 2700; d += 48) put('tn_elev_wall', d, sd * (hw(d) + 6), 0);
  for (const sd of [-1, 1]) for (let d = 2340; d < 2700; d += 96) put('tn_elev_ware', d + 24, sd * (hw(d) + 50), sd < 0 ? Math.PI : 0);
  // neon on the warehouse fronts for colour down the street
  for (const [d, l, m] of [[300, -172, 'neon_a'], [900, 172, 'neon_c'], [1500, -172, 'neon_m'], [2100, 172, 'neon_v']]) put(m, d, l, l < 0 ? Math.PI / 2 : -Math.PI / 2);

  // ground: the viaduct's shadow lies across the street (a darker band under the deck), tram tracks in the setts
  const paint = (ds, lat, cs) => {
    for (const V of [TNE_A, TNE_B]) {
      if (ds < V.s0 + (V === TNE_A ? 240 : 0) || ds > V.s1) continue;
      const d = Math.abs(lat - tneLat(V, ds) - 6);
      if (d < 24) { const k = d > 21 ? 0.86 : 0.74; for (let j = 0; j < 3; j++) cs[j] *= k; cs[2] = Math.min(255, cs[2] * 1.08); }
    }
    const e = hw(ds) - Math.abs(lat);
    if (e < 20) { const k = e > 18 ? 0.62 : 1.06; for (let j = 0; j < 3; j++) cs[j] = Math.min(255, cs[j] * k); return; } // pavement and its kerb
    const row = Math.floor(ds / 5), col = Math.floor((lat + (row & 1) * 4) / 8); // setts under the snow
    if ((ds % 5 < 0.9 || ((lat + (row & 1) * 4) % 8 + 8) % 8 < 0.9) && hashf(row, col, 81) < 0.55) for (let j = 0; j < 3; j++) cs[j] *= 0.93;
    const tl = 40 + 70 * Math.sin(ds / 420), q = Math.abs(lat - tl);
    if (Math.abs(q - 7) < 1.2) for (let j = 0; j < 3; j++) cs[j] *= 0.55;
  };
  const ev = [
    [0, 'w360 g0.3'],
    // the tracks carry items staggered between the two (hop a bar on one or step across to the other), at least ~250
    // apart on each; the right track of A has goods wagons rolling down it instead (48_movers.js rail riders: hop them)
    // apart on each: at a course's pace a hop carries you ~150 and the next needs room to clear a bar
    [TNE_A.s0, tneRail(TNE_A, -TNE_G, tneHA, 40, '', 'tok330,bar620,tok900') + ' ' + tneRail(TNE_A, TNE_G, tneHA, 40, '', 'run115:3')],
    [300, 'K1@40'],
    // the station stair rail: up the stair, along the platform, then a hop across onto A's near track
    [TNE_ST.s0 - 72, (() => { const lats = [], hs = [], ys = [23, 23, 23, 23, 23, 22, 18, 11, 4]; for (let k = 0; k < 9; k++) { const d = TNE_ST.s0 - 72 + 24 * k; lats.push(Math.round(tneLat(TNE_A, d) + TNE_ST.y0 + ys[k])); hs.push(Math.round(k < 3 ? 3 + 25 * k / 3 : TNE_H)); } return `R192@${lats.join(',')}^${hs.join(',')}:gold`; })()],
    [780, 'K2@70'],
    [1288, 'K1@112'],
    [TNE_B.s0, tneRail(TNE_B, -TNE_G, (d) => tneHB(d, true), 20, '', 'tok120,tok480,bar720') + ' ' + tneRail(TNE_B, TNE_G, (d) => tneHB(d, false), 40, '', 'tok200,gap430:44,tok650')],
    [1600, 'R240@128,142,148,142,126^b:gold'],
    [2300, 'w270'], [2440, 'K2@-30'],
  ];
  // the solids in the street for the bots (room.botSolids, read by 51_bots.js or the kit's tnBotSolids)
  // the columns go in as one solid per bent (a bot threading between the two of a pair at speed clips one), near: the
  // bents stand in a diagonal row, so a bot weighs only the next one or two (51_bots.js), or it never crosses the line
  const botSolids = tnObjSolids(objs, 0, hw, 6, q => q.m !== 'tn_elev_col' && !q.pair && !q.kerb).map(([ds, lat, r]) => ({ ds, lat, r }));
  for (const [ds, lat] of bents) botSolids.push({ ds, lat, r: 26 });
  for (const [ds, lat] of pairs) botSolids.push({ ds, lat, r: 9 });
  botSolids.sort((a, b) => b.ds - a.ds); // far first: botInput takes them in list order, so the nearest has the last word
  return { ev, room: { col: '#cfcbe0', tint: 0.4, pat: 'half', amb: '#4e4a8e', light: ['#ffb070', '#7ad0ff'], lightLats: [-0.9, 0.9], lightStep: 260, lightA: 0.4, clear: true, objs, paint, botSolids } };
}
townPiece({
  id: 'elev', name: 'Elevated Line', rule: 'levels', len: 2600, w: 360, tod: 'night',
  what: 'Ride the old railway viaduct as the high line (two curving tracks, a missing span to jump, a stranded tram to grind over, a drop off the buffers), or weave the street under it between its columns.',
  build: tneBuild,
});
