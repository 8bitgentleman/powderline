// ==== 48_town_quay.js ====
// Town set piece: Quay Town (idea board city/ideas_coast.png tile 7, our own version). A fishing boom town on a
// curved quay street, dusk: warm windows against blue ice. It follows the Frozen Harbour, so the timber quay, its
// bollards and crab pots carry on along the water side.
//
// Play rule: architecture. The street bends three times (a berm left, an off-camber right `b-12r30`, a berm left) and
// steps down twice (a roll-over, then a stone quay wall on the hill side with a ramp round it). Two levels all the way:
//  - the ROOF LINE (water side, right): a row of canneries, net lofts, a smokehouse and the harbour bar, all on stilts,
//    all with flat snow roofs edged in cyan with lemon chevrons (rideable), each with a red or teal pitched tin annex
//    on its water side (pitched = never rideable). A timber kicker at the door pops you up onto the first roof; plank bridges join
//    the roofs; a gangway climbs onto the tall smokehouse at the second row's end. Twice the row breaks over a drop:
//    the last roof kicks up, you fly the gap and land on the next row lower down, or a K1 in the gap launches street
//    riders up onto it. The line ends on the bar's roof, kicking you back into the street.
//  - the STREET (left and middle): busy and slower to read: fish crates, sleds, parked pickups, net racks, stalls and
//    people; a timber kicker off the crates, a gold handrail along the hill-side kerb through the off-camber bend (the
//    camber drops you toward it), a boardwalk box through the market.
//  - the PIERS: where the quay ends the street opens onto the harbour ice; two timber piers (box rails) stick out over
//    it, out and back, with open water between them: hop pier to pier or ride round.
// Up the hill (left): pitched houses stacked on stone terraces, chimneys smoking.
// In the engine: the roof line is rails (roof: true, so CPU rivals treat it as one choice, like First Tracks' village)
// whose heights are worked out from the built terrain so the bar sits exactly on each roof, whatever the bank or drop
// under the stilts. Everything that has to know real distance (rails, the smoke and bot-solid prop) goes in through
// the room's cliffPrep hook (run once the course is built, before rails are baked), so bends need no conversion; only
// w/g/K/D/X tokens are in ev, outside the bends (tnQuayEv converts). Buildings are room objs NOCOL with invisible peg
// colliders down their length (hung high so the peg test catches a rider anywhere below the roof); the bots get the
// same solids through the prop's botSolids. Chimney smoke is the prop's fx emitters (drawSmoke only knows vh_ houses).
// Models (tn_quay_*): can0/can1 (cannery, red / teal tin annex), loft0/loft1 (net loft, nets drying on its end), smoke
// (two-storey smokehouse, two stacks), bar (the Salt Fish harbour bar: neon fish sign on its annex), house0..3 (hill
// houses, always pitched), terr1/terr2 (stone terraces), plank, gang (roof-to-roof gangway that climbs), box
// (pier / boardwalk deck), pierhead, lamp, pickup0/1, crates, sled, rack (net-drying rack), peg<r>, null.
// (Ice Coast tuning: row 2 ends on the smokehouse, up its gangway; with a gangway down off it the pro bot, set on
// hopping to row 3's higher roof, let go on the down slope and fell under the row.)
// Surprising: drops lift the ground before them (40_course), so buildings near a drop stand on rising ground; each
// building sits on the lowest corner of its footprint and the stilts bury into the uphill side.

const TN_QUAY_HW = 170, TN_QUAY_REAL = 3800, TN_QUAY_ROW = 74; // ROW: the roof line's lat
// bends in real distance: [at, token, length as walked, curvature (+ = right)]
const TN_QUAY_TURNS = [[380, 'b12l22:800'], [1480, 'b-12r30:600'], [2620, 'b14l26:700'], [3180, 'r12:800']].map(([d, t]) => {
  const m = t.match(/([lr])(\d+):(\d+)$/);
  return [d, t, Math.max(1, Math.round(+m[2] * Math.PI / 180 * +m[3] / STEP)) * STEP, (m[1] === 'l' ? -1 : 1) / +m[3]];
});
const tnQuayK = (d) => { for (const [a, , L, k] of TN_QUAY_TURNS) if (d >= a && d < a + L) return k; return 0; };
// how much longer the ground is at lat than on the centre line (inside of a bend: shorter)
const tnQuayF = (d, lat) => Math.max(0.5, 1 - lat * tnQuayK(d));
// events in real ds -> the kit's scriptSeq (which doesn't count a turn's own length), with the turns put in
function tnQuayEv(list) {
  for (const [d] of list) for (const [t0, , L] of TN_QUAY_TURNS) if (d > t0 && d < t0 + L) throw new Error('quay: an event at ' + d + ' falls inside a bend');
  const all = list.concat(TN_QUAY_TURNS.map(([d, t]) => [d, t])).sort((a, b) => a[0] - b[0]);
  return all.map(([d, t]) => [Math.round(d - TN_QUAY_TURNS.filter(q => q[0] < d).reduce((a, q) => a + q[2], 0)), t]);
}

// ---------- palette ----------
const TN_QUAY_C = {
  pile: [0x7d5233, 0x6e4a2e, 0x8a5d3a], beam: 0x4a2d1e, deck: [0xb98a5e, 0xae7f54, 0xc2956a], deckD: 0x5e3a24,
  cream: [0xf2e8d2, 0xe6dac0, 0xfaf2e0], red: [0xb83c3a, 0xa63432, 0xc64c46], teal: [0x2f8a8a, 0x287a7c, 0x3a9c98],
  slate: [0x4a6488, 0x40587a, 0x587298], rust: [0x8a4a30, 0x7c4028, 0x9a5638], mustard: [0xd8a23a, 0xc8922e, 0xe4b24c],
  rose: [0xd8687a, 0xc85a6c, 0xe47a8a], plum: [0x4a3258, 0x3e2a4c, 0x584068],
  tinR: [0xd0443c, 0xb43830, 0xe25a4c], tinT: [0x2aa6a0, 0x22908c, 0x3cbab2], tinB: [0x3a4a6a, 0x2e3c5a, 0x4a5a7a],
  brick: [0x9a4a3a, 0x8a3f32, 0xa85646], stone: [0x8d8a9c, 0x7d7a8c, 0x9e9bae], iron: [0x2a2436, 0x3a3448, 0x4a4458],
  snow: 0xf7faff, snowB: 0xdde8f6, icicle: 0xdff4ff, glow: 0xffd27a, glowD: 0xf2a94e, glass: 0x3c5878,
  ink: 0x2a2436, tang: 0xff8a3c, lemon: 0xffd84a, cyan: 0x4fd8ff, neonR: 0xff5aa0, neonC: 0x5ae8ff, red: 0xff3048,
  net: [0x3a6a7a, 0x7a5ad8, 0x2e8a7a], fish: [0xc8d4e0, 0xa8b8c8], tub: [0x3a7ac8, 0x2e68b0, 0x4a8ad8],
};
const tnQuayPick = (a, n, seed) => a[(hashf(n, seed, 3) * a.length) | 0];
const tnQuayHaz = (x, y, z) => (((x + y + z) >> 1) & 1 ? TN_QUAY_C.tang : TN_QUAY_C.ink);

// ---------- buildings on the water side ----------
// One builder for the canneries, lofts, smokehouse and bar. x along the run, y across it: y = 0 faces the street,
// the flat rideable roof is y < FW, the pitched tin annex y >= FW (water side). Stilts to z 5, floor 6-7, walls from 8,
// the flat roof's surface voxel at z = top (its top face at top + 1; the rail rides 2 above that).
// The camera looks down the run, so the x ends carry the detail: the big door and sign uphill, a lit loading door downhill.
const TN_QUAY_B = {
  can0: { L: 56, W: 40, FW: 24, top: 23 }, can1: { L: 56, W: 40, FW: 24, top: 23 },
  loft0: { L: 40, W: 28, FW: 28, top: 23 }, loft1: { L: 40, W: 28, FW: 28, top: 23 },
  smoke: { L: 64, W: 40, FW: 24, top: 33 }, bar: { L: 48, W: 44, FW: 22, top: 23 },
};
const TN_QUAY_STACKS = { can0: [[40, 32, 40]], can1: [[14, 32, 40]], smoke: [[16, 33, 50], [46, 33, 50]] };
// a tiny pixel fish (the canneries' sign), 9 x 4, '#' lemon on ink
const TN_QUAY_FISH = ['  #####  ', ' #o######', ' ####### #', '  #####  '];
function vTnQuayBld(o) {
  const C = TN_QUAY_C, L = o.L, W = o.W, FW = o.FW, T = o.top, SZ = 6, Z0 = 8, aW = W - FW, cyA = FW + aW / 2;
  const roofA = (y) => T - 1 + Math.round((aW / 2 - Math.abs(y + 0.5 - cyA)) * 0.9); // the annex tin at y
  const ridge = aW ? roofA(Math.floor(cyA)) : T;
  let H = Math.max(T + 2, ridge + 4); for (const s of TN_QUAY_STACKS[o.name] || []) H = Math.max(H, s[2] + 2);
  if (o.kind === 'bar') H = Math.max(H, T + 18);
  const v = new Vox(L, W, H);
  // stilts: timber piles in rows, iron bands, the hazard band at their feet (built and solid); braces on the faces you see
  const px = []; for (let x = 1; x < L - 3; x += 7) px.push(x); px.push(L - 3);
  for (const x of px) for (const y of [1, (W >> 1) - 1, W - 3]) for (let z = 0; z < SZ; z++)
    v.box(x, y, z, x + 2, y + 2, z + 1, z < 2 ? tnQuayHaz(x, y, z) : z === 3 ? C.iron[0] : tnQuayPick(C.pile, x + y, 5));
  for (let k = 0; k < px.length - 1; k++) for (const y of [1, W - 2]) v.line(px[k] + 1, y, 2, px[k + 1], y, SZ - 1, C.pile[1]);
  for (const x of [1, L - 2]) for (let k = 0; k < 2; k++) v.line(x, k ? (W >> 1) : 1, 2, x, k ? W - 3 : (W >> 1) - 1, SZ - 1, C.pile[1]);
  // the floor: a dark beam with the deck's edge over it
  v.box(0, 0, SZ, L, W, SZ + 2, (x, y, z) => z === SZ ? C.beam : tnQuayPick(C.deck, x >> 2, 7));
  // walls: clapboard, one tone per board and per bay; trim posts at the corners and between bays
  const wTop = T - 2, storeys = Math.max(1, Math.floor((wTop - Z0 + 1) / 12));
  for (let z = Z0; z <= wTop + (aW ? 0 : 0); z++) for (let y = 0; y < W; y++) for (let x = 0; x < L; x++) {
    const ex = x === 0 || x === L - 1, ey = y === 0 || y === W - 1;
    if (!ex && !ey) continue;
    const u = ex ? y : x, bay = (u / 12) | 0, board = (z - Z0) >> 1;
    let c = tnQuayPick(o.wall, board * 5 + bay, o.seed), f = 1;
    if ((ex && ey) || (u % 12 === 0 && !ex)) c = o.trim;
    else if (z === Z0) c = o.trim;
    else if ((z - Z0) % 2 === 0 && hashf(u >> 2, board, o.seed) < 0.25) c = o.wall[1]; // the shadow under a lap
    // windows, a row per storey, on every face: cream frame, warm glass with a mullion
    const sz0 = (z - Z0) % 12, st = ((z - Z0) / 12) | 0, wu = u % 10;
    if (st < storeys && sz0 >= 3 && sz0 <= 8 && u > 2 && u < (ex ? W : L) - 3 && !(ex && aW && y >= FW && y < W - 2 && false)) {
      if (wu >= 3 && wu <= 8) {
        if (wu === 3 || wu === 8 || sz0 === 3 || sz0 === 8) c = o.trim;
        else if (wu === 5 || wu === 6 && sz0 === 6) c = 0x4a3a2a;
        else { c = hashf(u, st, o.seed + 9) < 0.82 ? C.glow : C.glass; f = c === C.glow ? 2 : 1; }
      }
    }
    v.set(x, y, z, c, f);
  }
  // the uphill end (x = 0): the big door into the flat bay and a sign over it (canneries, smokehouse); the bar's own door
  const dy0 = Math.round(FW / 2) - 6, dy1 = dy0 + 12;
  if (o.kind === 'can' || o.kind === 'smoke') {
    for (let y = dy0; y < dy1; y++) for (let z = Z0; z < Z0 + 10; z++) {
      const a = y - dy0, b = z - Z0;
      let c = y === dy0 || y === dy1 - 1 || b === 9 ? o.trim : (Math.abs(a * 0.8 - b) < 0.8 || Math.abs((11 - a) * 0.8 - b) < 0.8) ? C.beam : tnQuayPick(C.deck, a >> 1, 3);
      v.set(0, y, z, c); v.set(L - 1, y, z, b > 6 && a > 2 && a < 9 ? C.glow : c, b > 6 && a > 2 && a < 9 ? 2 : 1);
    }
    // the sign: ink board, a lemon fish
    const sz = Z0 + 11;
    for (let y = dy0 - 1; y < dy1 + 1; y++) for (let z = sz; z < sz + 6 && z < wTop; z++) {
      const fy = y - dy0 - 1, fz = sz + 4 - z, row = TN_QUAY_FISH[fz], ch = row && row[fy];
      v.set(0, y, z, ch === '#' ? C.lemon : ch === 'o' ? C.ink : C.ink, ch === '#' ? 2 : 1);
    }
  }
  if (o.kind === 'loft') {
    // nets drying down both ends: mesh with floats along the bottom, hung from a timber pole
    for (const x of [0, L - 1]) {
      for (let y = 2; y < W - 2; y++) v.set(x, y, wTop, C.beam);
      for (let y = 3; y < W - 3; y++) for (let z = Z0 + 1; z < wTop; z++) {
        const sag = Math.round(2 * Math.sin((y - 3) / (W - 7) * Math.PI));
        if (z < Z0 + 1 + sag) continue;
        const mesh = (y + z) % 3 === 0 || (y - z + 99) % 3 === 0;
        if (z === Z0 + 1 + sag && y % 4 === 1) v.set(x, y, z, (y >> 2) & 1 ? C.lemon : C.tang);
        else if (mesh) v.set(x, y, z, tnQuayPick(C.net, (y >> 3) + o.seed, 2));
      }
    }
  }
  if (o.kind === 'bar') {
    // the bar's door at the uphill end: lit, a lemon lamp over it, a bench beside it
    for (let y = 6; y < 12; y++) for (let z = Z0; z < Z0 + 9; z++) v.set(0, y, z, y === 6 || y === 11 || z === Z0 + 8 ? C.lemon : z > Z0 + 4 ? C.glow : 0x6a3a2a, y === 6 || y === 11 || z === Z0 + 8 || z > Z0 + 4 ? 2 : 1);
  }
  // the flat roof: a closing deck, the coloured fascia round it, then the ride: cyan edge, snow, lemon chevrons downhill
  for (let x = 0; x < L; x++) for (let y = 0; y < FW; y++) {
    const edge = x === 0 || x === L - 1 || y === 0 || y === FW - 1;
    v.set(x, y, T - 1, edge ? o.tin[0] : C.beam);
    const rim = x < 2 || x > L - 3 || y < 2 || y > FW - 3, m = Math.abs(y - (FW - 1) / 2);
    const chev = !rim && ((x + m * 0.8 + 40) % 12) < 3 && m < FW / 2 - 4;
    if (rim) v.set(x, y, T, C.cyan, 2); else if (chev) v.set(x, y, T, C.lemon, 2);
    else v.set(x, y, T, hashf(x >> 1, y >> 1, o.seed) < 0.6 ? C.snow : 0xf0f5fc, 3);
  }
  // the annex: a pitched tin roof along the run, gable walls at both ends, snow on the upper slope only so the colour reads
  if (aW) {
    for (let x = 0; x < L; x++) for (let y = FW; y < W; y++) {
      const rz = roofA(y), top = rz >= ridge - 1;
      for (let z = T - 1; z < rz; z++) if (x === 0 || x === L - 1) v.set(x, y, z, z > wTop ? tnQuayPick(o.wall, ((z - Z0) >> 1) * 5, o.seed) : v.get(x, y, z) ? v.col(x, y, z) : o.wall[0]);
      v.set(x, y, rz, top ? o.tin[2] : (x >> 1) & 1 ? o.tin[0] : o.tin[1]);
      const sn = top || (rz >= ridge - 3 && hashf(x >> 2, y, o.seed + 3) < 0.6);
      if (sn) v.set(x, y, rz + 1, top && hashf(x >> 1, 0, o.seed) < 0.7 ? C.snow : C.snowB, 3);
      if (y === W - 1 && hashf(x, 3, o.seed) < 0.35) v.set(x, y, rz - 1, C.icicle, 3);
    }
  }
  // smokestacks on the annex: brick, a cream band, an iron cap
  for (const [sx, sy, sh] of TN_QUAY_STACKS[o.name] || []) {
    const z0 = roofA(sy) - 1;
    v.cyl(sx, sy, z0, sh, 2.6, (x, y, z) => z === sh - 1 ? C.ink : z === sh - 4 || z === sh - 5 ? C.cream[0] : tnQuayPick(C.brick, (z >> 1) + x, 4));
  }
  // the bar's neon: a fish on an ink board standing on the annex's uphill end, facing up the run (and a second, facing down)
  if (o.kind === 'bar') {
    const by0 = FW + 1, by1 = W - 1, bz0 = T, bz1 = T + 16;
    for (const x of [1, L - 2]) for (let y = by0; y < by1; y++) for (let z = bz0; z < bz1; z++) {
      const fy = (y - by0) / (by1 - by0 - 1), fz = (z - bz0) / (bz1 - bz0 - 1), edge = y === by0 || y === by1 - 1 || z === bz0 || z === bz1 - 1;
      // the fish: an oval body outline, a tail, an eye, bubbles over it
      const ex = (fy - 0.42) / 0.3, ez = (fz - 0.45) / 0.24, e = ex * ex + ez * ez;
      let c = edge ? C.iron[1] : C.ink, f = 1;
      if (Math.abs(e - 1) < 0.35) { c = C.neonR; f = 2; }
      else if (fy > 0.74 && fy < 0.95 && Math.abs(fz - 0.45) < (fy - 0.72) * 1.3 && Math.abs(Math.abs(fz - 0.45) - (fy - 0.72) * 1.3) < 0.12) { c = C.neonC; f = 2; }
      else if (Math.abs(fy - 0.27) < 0.06 && Math.abs(fz - 0.55) < 0.08) { c = C.neonC; f = 2; }
      else if (fz > 0.8 && !edge && [0.3, 0.45, 0.6].some(b => Math.abs(fy - b) < 0.05) && ((fz * 13) | 0) % 2) { c = C.lemon; f = 2; }
      v.set(x, y, z, c, f);
    }
    for (const x of [1, L - 2]) for (const y of [by0, by1 - 1]) for (let z = T - 1; z < bz0; z++) v.set(x, y, z, C.iron[0]);
  }
  return v;
}
const TN_QUAY_BLD = {
  can0: { kind: 'can', wall: TN_QUAY_C.cream, trim: 0x4a2d1e, tin: TN_QUAY_C.tinR, seed: 11 },
  can1: { kind: 'can', wall: TN_QUAY_C.red, trim: TN_QUAY_C.cream[2], tin: TN_QUAY_C.tinT, seed: 12 },
  loft0: { kind: 'loft', wall: TN_QUAY_C.red, trim: TN_QUAY_C.cream[2], tin: TN_QUAY_C.tinR, seed: 13 },
  loft1: { kind: 'loft', wall: TN_QUAY_C.teal, trim: TN_QUAY_C.cream[2], tin: TN_QUAY_C.tinT, seed: 14 },
  smoke: { kind: 'smoke', wall: TN_QUAY_C.rust, trim: TN_QUAY_C.cream[1], tin: TN_QUAY_C.tinR, seed: 15 },
  bar: { kind: 'bar', wall: TN_QUAY_C.plum, trim: TN_QUAY_C.lemon, tin: TN_QUAY_C.tinT, seed: 16 },
};
for (const k in TN_QUAY_BLD) def('tn_quay_' + k, { N: 64, outline: 'soft' }, () => vTnQuayBld(Object.assign({ name: k }, TN_QUAY_B[k], TN_QUAY_BLD[k])));

// ---------- the hill: pitched houses on stone terraces ----------
// A narrow clapboard house, ridge along the run so both gable ends face the camera; tin roof showing at the eaves under
// a thick snow cap with a blue rim; a brick chimney (smoke comes from the prop); the hazard band at its foot.
function vTnQuayHouse(o) {
  const C = TN_QUAY_C, L = o.L, W = o.W, WT = 1 + 12 * o.st, cy = W / 2;
  const rz = (y) => WT + Math.round((cy - Math.abs(y + 0.5 - cy)) * 1.05);
  const ridge = rz(Math.floor(cy)), v = new Vox(L, W, ridge + 8);
  for (let x = 1; x < L - 1; x++) for (let y = 1; y < W - 1; y++) {
    const ex = x === 1 || x === L - 2, ey = y === 1 || y === W - 2;
    if (!ex && !ey) continue;
    for (let z = 0; z < (ex ? rz(y) : WT); z++) {
      const u = ex ? y : x, board = z >> 1;
      let c = tnQuayPick(o.wall, board * 3 + (u >> 3), o.seed), f = 1;
      if (z < 2) c = tnQuayHaz(x, y, z);
      else if ((ex && ey) || z === WT - 1) c = C.cream[2];
      const sz0 = (z - 2) % 12, st = ((z - 2) / 12) | 0, wu = u % 7;
      if (st < o.st && sz0 >= 3 && sz0 <= 8 && u > 2 && u < (ex ? W : L) - 3 && wu >= 2 && wu <= 5) {
        c = wu === 2 || wu === 5 || sz0 === 3 || sz0 === 8 ? C.cream[2] : hashf(u, st, o.seed) < 0.75 ? C.glow : C.glass; f = c === C.glow ? 2 : 1;
      }
      // the door on the uphill gable, a lamp beside it
      if (x === 1 && Math.abs(y + 0.5 - cy) < 2 && z >= 2 && z < 10) { c = z === 9 ? C.cream[2] : o.door; f = 1; }
      if (x === 1 && Math.round(cy) + 3 === y && z === 9) { c = C.lemon; f = 2; }
      v.set(x, y, z, c, f);
    }
  }
  // the roof: fascia, tin, then snow except the two lowest courses; icicles at the eaves
  for (let x = 0; x < L; x++) for (let y = 0; y < W; y++) {
    const z = rz(y), eave = Math.abs(y + 0.5 - cy) > cy - 3;
    v.set(x, y, z, x === 0 || x === L - 1 ? C.beam : (x >> 1) & 1 ? o.roof[0] : o.roof[1]);
    if (!eave) { v.set(x, y, z + 1, C.snow, 3); if (Math.abs(y + 0.5 - cy) > cy - 5 || x === 0 || x === L - 1) v.set(x, y, z + 1, C.snowB, 3); else v.set(x, y, z + 2, C.snow, 3); }
    if ((y === 0 || y === W - 1) && hashf(x, y, o.seed) < 0.4) v.set(x, y, z - 1, C.icicle, 3);
  }
  const chx = L - 6, chy = Math.round(cy) + 2;
  v.box(chx, chy, rz(chy), chx + 3, chy + 3, ridge + 6, (x, y, z) => z === ridge + 5 ? C.ink : tnQuayPick(C.brick, z >> 1, 2));
  return v;
}
const TN_QUAY_HOUSES = [
  { L: 22, W: 18, st: 2, wall: TN_QUAY_C.mustard, roof: TN_QUAY_C.tinR, door: 0x4a2d1e, seed: 21 },
  { L: 22, W: 18, st: 2, wall: TN_QUAY_C.teal, roof: TN_QUAY_C.tinB, door: 0xb83c3a, seed: 22 },
  { L: 18, W: 16, st: 3, wall: TN_QUAY_C.cream, roof: TN_QUAY_C.tinT, door: 0x2f8a8a, seed: 23 },
  { L: 26, W: 18, st: 2, wall: TN_QUAY_C.rose, roof: TN_QUAY_C.tinB, door: 0x4a2d1e, seed: 24 },
];
TN_QUAY_HOUSES.forEach((o, k) => def('tn_quay_house' + k, { N: 48, col: [o.L / 2, o.W / 2], outline: 'soft' }, () => vTnQuayHouse(o)));
// a stone terrace the next row of houses stands on: dressed blocks, a snow top with a blue rim, a lit cellar door
for (const [k, H] of [[1, 15], [2, 30]]) def('tn_quay_terr' + k, { N: 48, outline: 'soft' }, () => {
  const C = TN_QUAY_C, L = 48, W = 36, v = new Vox(L, W, H + 2);
  v.box(0, 0, 0, L, W, H, (x, y, z) => {
    const course = (z / 3) | 0, blk = (((x === 0 || x === L - 1 ? y : x) + course * 3) / 6) | 0;
    if (z % 3 === 2 || (((x === 0 || x === L - 1 ? y : x) + course * 3) % 6 === 0)) return 0x6a6878;
    return tnQuayPick(C.stone, blk * 7 + course, k);
  });
  for (let x = 0; x < L; x++) for (let y = 0; y < W; y++) v.set(x, y, H, x === 0 || x === L - 1 || y === 0 || y === W - 1 ? C.snowB : C.snow, 3);
  for (const x of [0, L - 1]) v.box(x, 22, 0, x + 1, 27, 8, (xx, y, z) => z === 7 || y === 22 || y === 26 ? C.beam : C.glow, 2);
  return v;
});

// ---------- the roof line's pieces ----------
// a plank bridge roof to roof, hung at roof height: boards across, cyan edge boards, rope rail posts. 24 x 14 x 5
def('tn_quay_plank', { N: 48, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(24, 14, 5);
  v.box(0, 1, 0, 24, 13, 1, C.beam);
  v.box(0, 1, 1, 24, 13, 2, (x, y) => x % 3 === 0 ? C.deckD : y === 6 || y === 7 ? C.lemon : tnQuayPick(C.deck, x, 4));
  v.box(0, 0, 1, 24, 1, 3, C.cyan, 2); v.box(0, 13, 1, 24, 14, 3, C.cyan, 2);
  for (let x = 1; x < 24; x += 8) { v.box(x, 0, 3, x + 1, 1, 5, C.beam); v.box(x, 13, 3, x + 1, 14, 5, C.beam); }
  return v;
});
// a gangway that climbs 10 over its length (roof onto a taller roof): battens across, cyan edges. 32 x 14 x 14
def('tn_quay_gang', { N: 48, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(32, 14, 16);
  for (let x = 0; x < 32; x++) {
    const z = Math.round(x * 10 / 31);
    v.box(x, 1, z, x + 1, 13, z + 1, C.beam);
    v.box(x, 1, z + 1, x + 1, 13, z + 2, (xx, y) => x % 3 === 0 ? C.deckD : y === 6 || y === 7 ? C.lemon : tnQuayPick(C.deck, x, 5));
    v.box(x, 0, z + 1, x + 1, 1, z + 3, C.cyan, 2); v.box(x, 13, z + 1, x + 1, 14, z + 3, C.cyan, 2);
  }
  return v;
});
// pier / boardwalk deck: planks across on piles out of the ice, cyan rub rails (rideable: the deck is a box rail,
// its top at 6). 24 x 14 x 7
def('tn_quay_box', { N: 48, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(24, 14, 7);
  for (const x of [2, 20]) for (const y of [1, 11]) v.box(x, y, 0, x + 2, y + 2, 4, (xx, yy, z) => z === 0 ? C.icicle : tnQuayPick(C.pile, x + y, 2));
  v.box(0, 0, 4, 24, 14, 5, C.beam);
  v.box(0, 0, 5, 24, 14, 6, (x, y) => y === 0 || y === 13 ? C.cyan : x % 4 === 0 ? C.deckD : tnQuayPick(C.deck, x >> 1, 6), 1);
  for (let x = 0; x < 24; x++) for (const y of [0, 13]) v.set(x, y, 5, C.cyan, 2);
  for (let x = 3; x < 24; x += 7) for (let y = 3; y < 11; y++) if (hashf(x, y, 4) < 0.5) v.set(x, y, 6, C.snow, 3); // snow in the board gaps
  return v;
});
// the pier's head: a square deck, a timber lamp post with a lantern, bollards, a lemon life ring. 22 x 22 x 30
def('tn_quay_pierhead', { N: 48, outline: 'soft', shadow: true }, () => {
  const C = TN_QUAY_C, v = new Vox(22, 22, 30);
  for (const x of [1, 10, 19]) for (const y of [1, 10, 19]) v.box(x, y, 0, x + 2, y + 2, 4, tnQuayPick(C.pile, x + y, 1));
  v.box(0, 0, 4, 22, 22, 5, C.beam);
  v.box(0, 0, 5, 22, 22, 6, (x, y) => x === 0 || x === 21 || y === 0 || y === 21 ? C.cyan : y % 4 === 0 ? C.deckD : tnQuayPick(C.deck, y >> 1, 8));
  v.box(16, 16, 6, 18, 18, 26, C.beam); v.box(14, 16, 24, 18, 17, 25, C.beam);
  v.box(13, 15, 20, 16, 18, 24, (x, y, z) => z === 23 ? C.ink : C.glow, 2);
  for (const [x, y] of [[3, 3], [3, 17], [17, 3]]) { v.cyl(x + 1, y + 1, 6, 9, 1.6, C.iron[0]); v.cyl(x + 1, y + 1, 9, 10, 2, C.snow, 3); }
  for (let a = 0; a < 16; a++) v.set(Math.round(9 + 2.5 * Math.cos(a / 16 * TAU)), 21, Math.round(12 + 2.5 * Math.sin(a / 16 * TAU)), a % 4 < 2 ? C.lemon : C.red);
  for (let z = 6; z < 15; z++) v.set(9, 21, z, z === 6 ? C.beam : 0);
  return v;
});
// a quay lamp: a timber post, an arm, a hung lantern. Solid (small)
def('tn_quay_lamp', { N: 16, col: 2, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(9, 5, 24);
  v.box(1, 1, 0, 4, 4, 2, (x, y, z) => tnQuayHaz(x, y, z));
  v.box(2, 2, 2, 3, 3, 22, C.beam); v.box(2, 2, 21, 8, 3, 22, C.beam);
  v.box(6, 1, 15, 9, 4, 20, (x, y, z) => z === 19 || z === 15 ? C.ink : C.glow, 2);
  v.set(2, 2, 22, C.snow, 3);
  return v;
});

// ---------- the street ----------
// a parked pickup: cab uphill, its bed full of fish tubs; snow on the cab roof and hood, lights on. 34 x 17 x 15
for (const [k, body] of [[0, TN_QUAY_C.red], [1, TN_QUAY_C.teal]]) def('tn_quay_pickup' + k, { N: 48, col: [16, 8], outline: 'soft' }, () => {
  const C = TN_QUAY_C, L = 34, W = 17, v = new Vox(L, W, 15);
  for (const x0 of [5, 24]) for (const y of [0, 1, W - 2, W - 1]) for (let x = x0; x < x0 + 6; x++) for (let z = 0; z < 6; z++) if (Math.hypot(x + 0.5 - x0 - 3, z + 0.5 - 3) < 3.1) v.set(x, y, z, Math.hypot(x + 0.5 - x0 - 3, z + 0.5 - 3) < 1.3 ? 0x8a8a9a : C.ink);
  v.box(1, 2, 3, L - 1, W - 2, 8, (x, y, z) => z === 3 ? C.ink : z === 7 && (y === 2 || y === W - 3) ? body[2] : tnQuayPick(body, z, 3));
  v.box(0, 3, 3, 1, W - 3, 6, C.iron[1]); v.box(L - 1, 3, 3, L, W - 3, 6, C.iron[1]); // bumpers
  for (const y of [3, W - 4]) { v.set(0, y, 6, 0xfff0b0, 2); v.set(L - 1, y, 6, 0xff3048, 2); }
  // the cab
  v.box(6, 2, 8, 17, W - 2, 14, (x, y, z) => z === 13 ? tnQuayPick(body, 1, 4) : (z >= 9 && z <= 12 && (x === 6 || x === 16 || y === 2 || y === W - 3)) ? (x === 6 && z >= 10 ? 0x9cc8e8 : C.glass) : body[0]);
  v.box(7, 3, 14, 16, W - 3, 15, C.snow, 3); v.box(1, 3, 8, 6, W - 3, 9, C.snow, 3);
  // the bed: tubs of fish on ice, a coil of line
  for (const [x, y] of [[19, 3], [19, 9], [26, 3], [26, 9]]) v.box(x, y, 8, x + 6, y + 5, 11, (xx, yy, z) => z === 10 && xx > x && xx < x + 5 && yy > y && yy < y + 4 ? (hashf(xx, yy, x) < 0.5 ? C.fish[0] : 0xdff4ff) : tnQuayPick(C.tub, x + y, 1));
  for (let a = 0; a < 12; a++) v.set(Math.round(31 + 1.5 * Math.cos(a / 12 * TAU)), Math.round(8 + 1.5 * Math.sin(a / 12 * TAU)), 8, C.lemon);
  return v;
});
// fish boxes stacked on a pallet (the pallet's edge painted with the hazard band): blue tubs, ice and fish on top. 16 x 14 x 11
def('tn_quay_crates', { N: 32, col: 7, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(16, 14, 11);
  v.box(0, 0, 0, 16, 14, 1, (x, y, z) => x === 0 || x === 15 || y === 0 || y === 13 ? tnQuayHaz(x, y, z) : C.deckD);
  const box = (x0, y0, z0, k) => {
    for (let x = x0; x < x0 + 7; x++) for (let y = y0; y < y0 + 6; y++) for (let z = z0; z < z0 + 3; z++) {
      const rim = x === x0 || x === x0 + 6 || y === y0 || y === y0 + 5;
      if (z === z0 + 2 && !rim) v.set(x, y, z, hashf(x, y, k) < 0.45 ? C.fish[(x + y) & 1] : 0xdff4ff, 1);
      else v.set(x, y, z, k === 3 ? C.lemon : tnQuayPick(C.tub, k + z, 2));
    }
  };
  box(1, 1, 1, 0); box(8, 1, 1, 1); box(1, 7, 1, 2); box(8, 7, 1, 0); box(1, 1, 4, 3); box(8, 4, 4, 1); box(4, 4, 7, 2);
  return v;
});
// a hand sled with a tub of fish lashed on. 20 x 9 x 7
def('tn_quay_sled', { N: 32, col: 4, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(20, 9, 7);
  for (const y of [0, 8]) { v.box(1, y, 0, 18, y + 1, 1, C.iron[0]); v.set(18, y, 1, C.iron[0]); v.set(19, y, 2, C.iron[0]); for (const x of [3, 9, 15]) v.set(x, y, 1, C.beam); }
  v.box(1, 0, 2, 19, 9, 3, (x) => x % 3 === 0 ? C.deckD : tnQuayPick(C.deck, x, 2));
  v.box(4, 1, 3, 14, 8, 6, (x, y, z) => z === 5 && x > 4 && x < 13 && y > 1 && y < 7 ? (hashf(x, y, 9) < 0.5 ? C.fish[0] : 0xdff4ff) : C.tub[0]);
  v.line(19, 4, 3, 19, 4, 6, C.lemon); v.line(14, 0, 4, 14, 8, 4, C.lemon);
  return v;
});
// fish-oil barrels on a pallet (hazard-band edge): rust and teal drums, iron hoops, snow on the lids. 14 x 14 x 10
def('tn_quay_barrels', { N: 32, col: 6, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(14, 14, 10);
  v.box(0, 0, 0, 14, 14, 1, (x, y, z) => x === 0 || x === 13 || y === 0 || y === 13 ? tnQuayHaz(x, y, z) : C.deckD);
  for (const [cx, cy, k] of [[3.5, 3.5, 0], [10, 4, 1], [4, 10, 1], [10.5, 10.5, 0]]) {
    const body = k ? C.tinT : C.rust;
    v.cyl(cx, cy, 1, 9, 3.1, (x, y, z) => z === 3 || z === 7 ? C.iron[0] : tnQuayPick(body, (x + z) >> 2, k));
    v.cyl(cx, cy, 9, 10, 2.6, hashf(cx, cy, 2) < 0.6 ? C.snow : C.snowB, 3);
  }
  return v;
});
// a heap of net with floats, dumped on the quay: low, solid. 16 x 12 x 5
def('tn_quay_netpile', { N: 32, col: 6, outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(16, 12, 5);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 12; y++) {
    const d = Math.hypot((x + 0.5 - 8) / 8, (y + 0.5 - 6) / 6); if (d > 1) continue;
    const h = Math.max(1, Math.round((1 - d) * 5 + hashf(x >> 1, y >> 1, 4) * 1.5));
    for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 && hashf(x, y, 9) < 0.12 ? ((x + y) & 1 ? C.lemon : C.tang) : tnQuayPick(C.net, ((x + y * 3) >> 2) + z, 7));
  }
  return v;
});
// a net-drying rack: two posts (hazard band at the foot), a pole, nets hung with floats; a wall along the run. 30 x 6 x 18
def('tn_quay_rack', { N: 48, col: [15, 3], outline: 'soft' }, () => {
  const C = TN_QUAY_C, v = new Vox(30, 6, 18);
  for (const x of [1, 27]) v.box(x, 2, 0, x + 2, 4, 17, (xx, y, z) => z < 2 ? tnQuayHaz(xx, y, z) : tnQuayPick(C.pile, z >> 2, 3));
  v.box(0, 2, 16, 30, 4, 17, C.beam);
  for (let x = 3; x < 27; x++) {
    const sag = Math.round(3 * Math.sin((x - 3) / 23 * Math.PI)), lo = 3 + sag;
    for (let z = lo; z < 16; z++) for (const y of [2, 3]) {
      if ((x + z + y) % 3 === 0 || (x - z + 99) % 3 === 0) v.set(x, y, z, tnQuayPick(C.net, (x >> 3) + y, 4));
    }
    if (x % 4 === 1) v.set(x, 2, lo, (x >> 2) & 1 ? C.lemon : C.tang);
    if (hashf(x, 1, 7) < 0.5) v.set(x, 2, 17, C.snow, 3);
  }
  return v;
});
// invisible colliders (radius r) and a null piece for the smoke emitters
for (const r of [8, 12, 16]) def('tn_quay_peg' + r, { N: 1, col: r, outline: false }, () => new Vox(1, 1, 1));
def('tn_quay_null', { N: 1, outline: false, shadow: false }, () => new Vox(1, 1, 1));

Object.assign(LIGHT_SRC, {
  tn_quay_can0: { c: '#ffb060', dz: 10, sz: 0.9, a: 0.3 }, tn_quay_can1: { c: '#ffb060', dz: 10, sz: 0.9, a: 0.3 },
  tn_quay_smoke: { c: '#ffb060', dz: 12, sz: 1, a: 0.3 }, tn_quay_bar: { c: '#ff5aa0', dz: 30, sz: 0.6, a: 0.3, buzz: 1 },
  tn_quay_lamp: { c: '#ffb050', dz: 18, sz: 1, a: 0.85 }, tn_quay_pierhead: { c: '#ffb050', dz: 22, sz: 1.1, a: 0.85 },
  tn_quay_pickup0: { c: '#fff0b0', dz: 6, sz: 0.5, a: 0.5 }, tn_quay_pickup1: { c: '#fff0b0', dz: 6, sz: 0.5, a: 0.5 },
});

// the smoke emitters and the bots' solids, as one prop laid at the room's door by cliffPrep (pieces and solids in real ds)
Object.assign(PROPS, {
  tn_quay_fx: {
    name: 'Quay Town smoke and solids', what: 'chimney smoke over Quay Town and the solids the bots steer round',
    role: ['scenery'], size: [1, 1, 1], token: 'Ptnquayfx', opts: {},
    pieces(o) { return (o.smoke || []).map(([ds, dl, dz]) => ({ m: getModel('tn_quay_null'), ds, dl, rot: 0, col: 0, sort: 'low', fx: { kind: 'smoke', dx: 0, dz } })); },
    botSolids(o) { return o.bots || []; },
  },
});
Object.assign(PROP_TOK, { tnquayfx: ['tn_quay_fx', null] });

// ---------- layout ----------
// The roof runs: each a row of buildings [kind, gap before it (on the ground), 'up' / 'down' for a climbing gangway].
// Each starts a little past a kicker at the roofs' lat (a timber K1 at the door, a K1 in each drop's gap)
const TN_QUAY_RUNS = [
  { at: 250, b: [['can0', 0], ['loft1', 22], ['can1', 26], ['loft0', 22], ['can0', 40], ['loft1', 22], ['can1', 22], ['loft0', 26], ['can0', 22], ['loft1', 30], ['can1', 22], ['loft0', 22]],
    it: [['gap', 4], ['tok', 0.72], ['tok', 0.72, 40]] },
  { at: 1262, b: [['can1', 0], ['loft0', 22], ['can0', 22], ['loft1', 30], ['can1', 22], ['loft0', 22], ['can0', 22], ['loft0', 22], ['can1', 22], ['smoke', 32, 'up']],
    it: [['gap', 3], ['bar', 0.74]] },
  // (row 3 starts at 2470, not 2400: there its first roof stood 6 above row 2's, and the pro bot, set on hopping up
  // to the higher row, let go of row 2 early and fell into the street)
  { at: 2470, b: [['can0', 0], ['loft1', 22], ['can1', 22], ['loft0', 26], ['can0', 22], ['loft1', 22], ['can1', 40], ['loft0', 22], ['bar', 30]],
    it: [['tok', 0.22], ['tok', 0.22, 40], ['gap', 6]] },
];
// it: the row's rail items (50_sim stepGrind): ['tok' | 'bar', fraction of the rail, + units], or ['gap', j]: the plank
// bridge onto building j is out (no planks, a gap in the rail: hop it or drop into the street). A hop carries ~280 along
// the rail: keep a bar 400+ past the item before it, or the hop for that one is still in the air when the bar comes
// the street's hand-placed things: [model, ds, lat, rot]
const TN_QUAY_STREET = [
  ['tn_quay_crates', 300, -118, 0.3], ['tn_quay_sled', 318, -96, 0.1], ['tn_quay_crates', 540, 34, 1.2], ['tn_quay_pickup0', 760, -112, 0.15],
  ['tn_quay_crates', 832, -88, 0.1], ['tn_quay_sled', 980, -66, 0.4], ['tn_quay_crates', 1010, 34, 0.7],
  ['tn_quay_crates', 1400, -100, 0.2], ['tn_quay_sled', 1430, -104, -0.3], ['tn_quay_crates', 1620, -96, 2.1], ['tn_quay_pickup1', 1700, -108, -0.1],
  ['tn_quay_rack', 1900, -42, 0.05], ['tn_quay_rack', 1990, 50, -0.05], ['tn_quay_rack', 2070, -72, 0.1], ['tn_quay_pickup0', 2160, -110, 0.05],
  ['tn_quay_crates', 2900, -112, 1.4], ['tn_quay_crates', 2990, -110, 0.3],
  ['tn_quay_pickup1', 3020, -112, 0.2], ['tn_quay_crates', 3300, -100, 0.4], ['tn_quay_sled', 3420, -70, 0.2], ['tn_quay_crates', 3640, -100, 0.9],
];
// market stalls in the berm, along the hill side
const TN_QUAY_STALLS = [[2560, -128, 'mt_tent_r'], [2610, -132, 'mt_tent_b'], [2700, -134, 'mt_tent_o'], [2760, -130, 'mt_tent_r']];
// the low lines: [ds, len, lats, hs, mat, bar, model laid along it or null]
const TN_QUAY_LOW = [
  [1300, 420, [-126, -134, -142, -138, -122], [4, 6, 6, 6, 6], 'gold', true, null],          // the hill-side kerb handrail through the off-camber bend
  [2680, 160, [-40, -48, -60, -72], [4, 6, 6, 6], 'wood', false, 'tn_quay_box'],              // the market boardwalk
  [3370, 170, [30, 66, 104, 134], [4, 6, 6, 6], 'wood', false, 'tn_quay_box'],                // pier 1, out
  [3600, 170, [150, 126, 92, 56], [4, 6, 6, 6], 'wood', false, 'tn_quay_box'],                // pier 2, back in
];

// the hill side's house fronts: a wandering line, stepping into the street and back, held back along the kerb rail
function tnQuayHill(ds) {
  let f = -TN_QUAY_HW + 26 + 14 * Math.sin(ds * 0.0071 + 1) + 8 * Math.sin(ds * 0.019);
  const away = (a, b) => smooth(clamp(Math.min(ds - a, b - ds) / 60, 0, 1));
  f = lerp(f, -TN_QUAY_HW + 4, Math.max(away(1250, 2130), away(2210, 2330), away(2520, 2800)));
  return f;
}
// the plan, worked out once per built course: buildings sitting on the terrain, the roof rails level with their roofs
function tnQuayPlan(C, s0) {
  if (C._tnQuay && C._tnQuay.s0 === s0) return C._tnQuay;
  const T = (d, lat) => terrainSL(C, s0 + d, lat);
  const objs = [], rails = [], bots = [], smoke = [];
  const O = (m, ds, lat, rot, x) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, x));
  TN_QUAY_RUNS.forEach((run, ri) => {
    // pack the row: each building takes L of ground at its own lat, so ds stretches or shrinks round the bends
    const items = []; let d = run.at;
    run.b.forEach(([k, gap, gang], j) => {
      const B = TN_QUAY_B[k], rl = Math.round(TN_QUAY_ROW + 3 * Math.sin(j * 0.9 + ri * 2)), bl = rl + (B.W - B.FW) / 2;
      d += gap / tnQuayF(d, rl);
      const len = B.L / tnQuayF(d + B.L / 2, bl), mid = d + len / 2;
      // stand on the lowest corner of the footprint
      let bz = 1e9; for (const u of [-0.5, 0, 0.5]) for (const w of [-0.5, 0.5]) bz = Math.min(bz, T(mid + u * len, bl + w * B.W));
      items.push({ k, B, d0: d, d1: d + len, mid, rl, bl, bz, roof: bz + B.top + 1, gang });
      d += len;
    });
    // the rail's absolute height and lat along the row (bridges: straight across between the roofs)
    const at = (x) => {
      if (x <= items[0].d0) return [items[0].roof + 2, items[0].rl];
      for (let j = 0; j < items.length; j++) {
        const it = items[j];
        if (x <= it.d1) return [it.roof + 2, it.rl];
        const nx = items[j + 1];
        if (nx && x < nx.d0) { const u = (x - it.d1) / (nx.d0 - it.d1); return [lerp(it.roof, nx.roof, u) + 2, lerp(it.rl, nx.rl, u)]; }
      }
      const e = items[items.length - 1]; return [e.roof + 2, e.rl];
    };
    const r0 = items[0].d0 + 2, r1 = items[items.length - 1].d1 - 3;
    const n = Math.max(3, Math.round((r1 - r0) / 16) + 1), lats = [], hs = [];
    for (let q = 0; q < n; q++) {
      const x = r0 + (r1 - r0) * q / (n - 1);
      const [z, l] = at(x);
      lats.push(Math.round(l)); hs.push(Math.max(1, Math.round(z - T(x, l))));
    }
    // the row's last roof kicks up and throws you clear
    hs[n - 1] += 7; hs[n - 2] += 2;
    // items go by length along the rail, which round a bend is longer than the ds it spans (tnQuayF)
    const RL = Math.round(r1 - r0), out = new Set((run.it || []).filter(q => q[0] === 'gap').map(q => q[1]));
    const arc = (x) => { let u = 0; for (let y = r0; y < x; y += 4) u += Math.min(4, x - y) * tnQuayF(y + 2, at(y + 2)[1]); return u; };
    const its = (run.it || []).map(([k, f, du]) => k === 'gap' ? { kind: 'gap', u: Math.round(arc(items[f - 1].d1)) - 2, len: Math.round(arc(items[f].d0) - arc(items[f - 1].d1)) + 4 }
      : { kind: k, u: Math.round(arc(r0 + f * RL) + (du || 0)), len: 0 }).sort((a, b) => a.u - b.u);
    rails.push({ s: s0 + r0, len: RL, lats, hs, lat: lats[0], mat: 'metal', roof: true, items: its.length ? its : null });
    // the buildings, their pegs, bot solids and chimney smoke; the bridges between them
    items.forEach((it, j) => {
      const B = it.B;
      O('tn_quay_' + it.k, it.mid, it.bl, 0, { fl: OB_NOCOL, z: it.bz });
      const pr = B.W >= 36 ? 16 : 12, len = it.d1 - it.d0;
      for (let u = it.d0 + pr * 0.8; u <= it.d1 - pr * 0.8 + 0.1; u += Math.max(8, (len - pr * 1.6) / Math.max(1, Math.round((len - pr * 1.6) / 12)))) {
        O('tn_quay_peg' + pr, u, it.bl, 0, { z: it.bz + 18 }); if (j > 1 || ri) bots.push({ ds: u, dl: it.bl, r: B.W / 2 + 4, row: 1 }); // not the door row's first two: the bots fly onto the roof off the K1w (pushed off its lat by the next building's pegs, a pro landed behind the row)
      }
      for (const [sx, sy, sh] of TN_QUAY_STACKS[it.k] || []) {
        const ds = it.mid + (sx + 0.5 - B.L / 2) / tnQuayF(it.mid, it.bl), dl = it.bl + sy + 0.5 - B.W / 2;
        smoke.push([ds, dl, it.bz + sh - T(ds, dl)]);
      }
      const nx = items[j + 1]; if (!nx) return;
      const g0 = it.d1, g1 = nx.d0, gap = g1 - g0;
      if (nx.gang) {
        const up = nx.gang === 'up', lo = up ? it : nx;
        O('tn_quay_gang', (g0 + g1) / 2, (it.rl + nx.rl) / 2, up ? 0 : Math.PI, { fl: OB_NOCOL, z: lo.roof - 2 });
      } else if (!out.has(j + 1)) {
        const np = Math.max(1, Math.round(gap / 22));
        for (let q = 0; q < np; q++) { const x = g0 + gap * (q + 0.5) / np, [z, l] = at(x); O('tn_quay_plank', x, l, Math.atan2(nx.rl - it.rl, gap), { fl: OB_NOCOL, z: z - 2 - 3 }); }
      }
    });
    // people on the bar's step
    if (items[items.length - 1].k === 'bar') { const b = items[items.length - 1]; for (let q = 0; q < 4; q++) O('fan' + q, b.d0 - 8 - (q & 1) * 9, b.bl - 12 + q * 6, 3.1 + q); }
  });
  // the low lines and what is laid along them
  for (const [ds, len, lats, hs, mat, bar, m] of TN_QUAY_LOW) {
    rails.push({ s: s0 + ds, len, lats, hs, lat: lats[0], mat, bar });
    if (!m) continue;
    for (let u = 12; u < len - 4; u += 22) {
      const l = splineAt(lats, u / len), sl = (splineAt(lats, (u + 4) / len) - splineAt(lats, (u - 4) / len)) / 8;
      O(m, ds + u, l, Math.atan(sl), { low: true });
    }
  }
  O('tn_quay_pierhead', 3370 + 170 + 12, 140, 0, { low: true }); O('tn_quay_pierhead', 3600 - 12, 154, 0, { low: true });
  // the street
  for (const [m, ds, lat, rot] of TN_QUAY_STREET) { O(m, ds, lat, rot); bots.push({ ds, dl: lat, r: m.includes('pickup') ? 16 : m.includes('rack') ? 17 : 9 }); }
  for (const [ds, lat, m] of TN_QUAY_STALLS) { O(m, ds, lat, Math.PI / 2); bots.push({ ds, dl: lat, r: 10 }); }
  const rnd = mulberry32(5153);
  // the busy street: clusters of fish boxes, barrels, net heaps, sleds and fishermen, every so often along the hill
  // side, leaving the middle clear (the fast line, and the bots' line) and the roofs' side to the kicker lanes; kept off the kicker run-ins and landings, the low rails and the pier ice
  { const R2 = mulberry32(7717), lanes = [[-116, -76]], KO = [[150, TN_QUAY_ROW], [860, -40], [1200, TN_QUAY_ROW], [2335, TN_QUAY_ROW]];
    const kinds = ['tn_quay_crates', 'tn_quay_crates', 'tn_quay_barrels', 'tn_quay_netpile', 'tn_quay_sled'];
    let li = 1;
    for (let ds = 200; ds < TN_QUAY_REAL - 60; ds += 26 + R2() * 26) {
      li = 0;
      const [a, b] = lanes[li], lat = a + R2() * (b - a);
      if (KO.some(([d, l]) => ds > d - 520 && ds < d + 120 && Math.abs(l - lat) < (l > 0 ? 75 : 50))) continue;
      if (TN_QUAY_LOW.some(([d, len, ls]) => ds > d - 40 && ds < d + len + 30 && ls.some(l => Math.abs(l - lat) < 34))) continue;
      if (ds > 3320 && lat > -10) continue;
      // the bots cut the inside of a bend: keep its inside lane clear (and a little before and after it)
      { const k = tnQuayK(ds) || tnQuayK(ds + 120) || tnQuayK(ds - 80); if ((k < 0 && lat < -60) || (k > 0 && lat > -20)) continue; }
      if (TN_QUAY_STREET.some(q => Math.hypot(q[1] - ds, q[2] - lat) < 40)) continue;
      const n = 1 + (R2() * 3.6 | 0);
      for (let q = 0; q < n; q++) {
        const m = kinds[(R2() * kinds.length) | 0], dd = ds + (q - (n - 1) / 2) * 16 + (R2() - 0.5) * 4, ll = clamp(lat + (R2() - 0.5) * 14, a, b);
        O(m, dd, ll, R2() * TAU); bots.push({ ds: dd, dl: ll, r: 9 });
      }
      if (R2() < 0.6) { const dd = ds + (R2() - 0.5) * 20, ll = lat + (R2() < 0.5 ? -14 : 14); O('fan' + ((R2() * 6) | 0), dd, ll, R2() * TAU); bots.push({ ds: dd, dl: ll, r: 4 }); }
    }
  }
  // people along the street's edges: fishermen, folk at the stalls
  for (let ds = 90; ds < TN_QUAY_REAL - 60; ds += 50 + rnd() * 60) {
    const lat = tnQuayHill(ds) + 8 + rnd() * 10;
    const m = 'fan' + ((rnd() * 6) | 0), rot = rnd() * TAU;
    if (ds > 1715 && ds < 2130) continue; // where the kerb rail lets you off
    O(m, ds, lat, rot); bots.push({ ds, dl: lat, r: 4 });
  }
  for (const [ds, lat] of TN_QUAY_STALLS) for (let q = 0; q < 2; q++) O('fan' + ((rnd() * 6) | 0), ds + (rnd() - 0.5) * 30, lat + 16 + rnd() * 6, -Math.PI / 2 + (rnd() - 0.5));
  // the hill: a row of houses at the street's edge, terraces with houses stepping up behind it
  const HW = TN_QUAY_HW;
  for (let ds = 20; ds < TN_QUAY_REAL - 20;) {
    const k = (rnd() * 4) | 0, H = TN_QUAY_HOUSES[k], f = tnQuayF(ds, -HW);
    if (!(ds > 2235 && ds < 2310) && !TN_QUAY_STALLS.some(s => Math.abs(s[0] - ds) < 34)) {
      const lat = tnQuayHill(ds) - H.W / 2 - rnd() * 3;
      O('tn_quay_house' + k, ds, lat, (rnd() - 0.5) * 0.12); bots.push({ ds, dl: lat, r: 12 });
      if (rnd() < 0.55) smoke.push([ds + (H.L / 2 - 4.5) / f, lat + 3.5, H.st * 12 + 1 + H.W / 2 + 6]);
    }
    ds += (H.L + 6 + rnd() * 16) / f;
  }
  for (const [tier, lat0] of [[1, -HW - 40], [2, -HW - 80]]) {
    const Ht = tier === 1 ? 15 : 30;
    for (let ds = 24 + tier * 13; ds < TN_QUAY_REAL; ds += 46 / tnQuayF(ds, lat0)) {
      const tz = T(ds, lat0);
      O('tn_quay_terr' + tier, ds, lat0, 0, { z: tz, fl: OB_NOCOL });
      const k = (rnd() * 4) | 0, H = TN_QUAY_HOUSES[k];
      if (rnd() < 0.85) {
        const dd = ds + (rnd() - 0.5) * 10, ll = lat0 + (rnd() - 0.5) * 6;
        O('tn_quay_house' + k, dd, ll, (rnd() - 0.5) * 0.1, { z: tz + Ht, fl: OB_NOCOL });
        if (rnd() < 0.45) smoke.push([dd + (H.L / 2 - 4.5), ll + 3.5, Ht + H.st * 12 + 1 + H.W / 2 + 6]);
      }
    }
  }
  // the kerb lamps, and lamps on the quay edge between the rows
  for (let ds = 110; ds < TN_QUAY_REAL; ds += 150) { const l = tnQuayHill(ds) + 6; O('tn_quay_lamp', ds, l, Math.PI); bots.push({ ds, dl: l, r: 3 }); }
  // the quay's water edge: bollards and crab pots past the buildings, the sea ice beyond with a few frozen-in boats
  // (the strip behind the row is ridden too, so these are bot solids as well)
  for (let ds = 30; ds < 3300; ds += 64) { O('tn_harbour_bollard', ds, HW - 6, 0); bots.push({ ds, dl: HW - 6, r: 3 }); }
  for (let ds = 80; ds < 3300; ds += 90 + rnd() * 60) { const l = HW - 22 + rnd() * 8; O('tn_harbour_pots', ds, l, rnd() * TAU); bots.push({ ds, dl: l, r: 6 }); }
  for (let ds = 40; ds < 3250; ds += 96) O('tn_harbour_piles', ds, HW + 3, 0, { low: true });
  // behind the row: fishermen mending nets, a rack, boats hauled up on the quay
  for (let ds = 140; ds < 3250; ds += 120 + rnd() * 120) {
    const q = rnd();
    if (q < 0.35) { const l = HW - 44 + rnd() * 6; O('tn_quay_rack', ds, l, (rnd() - 0.5) * 0.2); bots.push({ ds, dl: l, r: 17 }); }
    else if (q < 0.6) { O('tn_harbour_skiff', ds, HW - 40, rnd() * 0.4 - 0.2); bots.push({ ds, dl: HW - 40, r: 9 }); }
    else { O('tn_quay_netpile', ds, HW - 46, rnd() * TAU); O('fan' + ((rnd() * 6) | 0), ds + 10, HW - 36, rnd() * TAU); bots.push({ ds, dl: HW - 46, r: 6 }, { ds: ds + 10, dl: HW - 36, r: 4 }); }
  }
  for (let ds = 60; ds < TN_QUAY_REAL; ds += 160 + rnd() * 140) O(rnd() < 0.6 ? 'tn_harbour_slab' : 'tn_harbour_skiff', ds, HW + 50 + rnd() * 160, rnd() * TAU);
  // the bots: the K1s in the drops' gaps launch only riders who line up for them from the roofs' side; a bot that
  // finds itself under the row there (after a reset) takes the street instead
  for (const d of [1200, 2335]) bots.push({ ds: d + 20, dl: TN_QUAY_ROW, r: 16 });
  // the row's solids last, so the bots' dodging ends on them (a crate dodged toward the row must not win)
  bots.sort((a, b) => (a.row || 0) - (b.row || 0));
  C._tnQuay = { s0, objs, rails, bots, smoke };
  return C._tnQuay;
}

// ---------- ground paint ----------
// the quay's planks under the buildings (water side), the packed street with sled ruts, the hill kerb, and the
// harbour ice past the quay's edge (and, where the quay ends, in front of the piers)
const tnQuayQuayIn = (ds) => ds < 3300 ? TN_QUAY_ROW - 20 : lerp(TN_QUAY_ROW - 20, 6, smooth(clamp((ds - 3300) / 90, 0, 1)));
const tnQuayQuayOut = (ds) => ds < 3300 ? TN_QUAY_HW : lerp(TN_QUAY_HW, 12, smooth(clamp((ds - 3260) / 110, 0, 1)));
function tnQuayPaint(ds, lat, cs) {
  const HW = TN_QUAY_HW, set = (c, k) => { cs[0] += (c[0] - cs[0]) * k; cs[1] += (c[1] - cs[1]) * k; cs[2] += (c[2] - cs[2]) * k; };
  const qi = tnQuayQuayIn(ds), qo = tnQuayQuayOut(ds);
  if (lat > qo) {
    // the harbour ice: long drifts, dark refrozen cracks, open water far out
    if (lat - qo < 4) { set([60, 44, 36], 0.9); return; }
    set([196, 226, 240], 0.55);
    const dr = vnoise(ds * 0.006, lat * 0.035, 53);
    if (dr > 0.62) set([248, 251, 255], Math.min(0.6, (dr - 0.62) * 4));
    const rc = Math.abs(Math.sin(ds * 0.011 + lat * 0.019 + 2 * Math.sin(lat * 0.017)));
    if (rc < 0.04) set([110, 150, 180], 0.6);
    if (lat > HW + 120 && vnoise(ds * 0.008, lat * 0.01, 57) > 0.56) { const b = Math.sin(ds * 0.2 + lat * 0.05) > 0.8; cs[0] = b ? 74 : 34; cs[1] = b ? 134 : 74; cs[2] = b ? 168 : 110; }
    return;
  }
  if (lat > qi) {
    // the quay: weathered planks along the run, staggered joints, snow drifted in streaks; a dark cap beam at the edge
    if (qo - lat < 3.2) { cs[0] = 74; cs[1] = 52; cs[2] = 40; return; }
    const L = lat + 2000, pl = Math.floor(L / 4), joint = ((ds + pl * 37) % 58) < 1.4;
    // swept boards show in short patches where the snow has been cleared off (patches a few planks across, not streaks)
    const snow = vnoise(ds * 0.03, Math.floor(L / 4) * 0.45, 41) > 0.3 - 0.12 * clamp((qo - lat) / 60, 0, 1) || ds > 3200;
    const wood = tnQuayPick([[150, 122, 100], [138, 110, 90], [162, 134, 110]], pl, 6);
    if (!snow && (L % 4 < 0.7 || joint)) { set([92, 70, 56], 0.55); return; }
    if (!snow) set(wood, 0.6); else if (L % 4 < 0.7) set([150, 160, 190], 0.22);
    return;
  }
  const hf = tnQuayHill(ds);
  if (lat < hf + 6) {
    // the hill kerb: dressed stone, then the steps of the yards behind
    if (lat > hf + 1) { set(tnQuayPick([[150, 146, 162], [138, 134, 150], [160, 156, 172]], Math.floor(ds / 7), 2), 0.85); if (Math.floor(ds / 7) * 7 + 0.8 > ds) set([90, 86, 100], 0.6); return; }
    return;
  }
  // the street: packed snow trodden warm-grey, sled and tyre ruts along it, a shaded strip under the stilts' edge
  set([222, 220, 226], 0.35);
  // duckboard crossings from the houses to the canneries: boards laid across the street, a dark seam every 3
  { const u = (ds + 1000 - 280) % 330; if (u < 14 && !(ds > 1040 && ds < 1220) && !(ds > 2200 && ds < 2340)) {
    if (u < 1 || u > 13) { set([70, 52, 44], 0.7); return; }
    set(Math.floor(u / 3) % 2 ? [150, 118, 92] : [138, 108, 84], vnoise(ds * 0.08, lat * 0.06, 71) > 0.62 ? 0.25 : 0.8); if (Math.floor(u) % 3 === 0) set([80, 60, 48], 0.5); return; } }
  if (lat > qi - 6) { set([150, 160, 190], 0.35); return; }
  for (const r of [-104, -96, -24, -16, 30]) { const rl = r + 6 * Math.sin(ds * 0.004 + r); if (Math.abs(lat - rl) < 1.3) { set([176, 178, 196], 0.55); return; } }
  if (vnoise(ds * 0.05, lat * 0.05, 61) > 0.7) set([206, 196, 190], 0.3); // trodden, sanded patches
}

// ---------- the piece ----------
townPiece({
  id: 'quay', name: 'Quay Town', rule: 'architecture', tod: 'dusk', w: 2 * TN_QUAY_HW,
  len: Math.round(TN_QUAY_REAL - TN_QUAY_TURNS.reduce((a, q) => a + q[2], 0)),
  what: 'A fishing town on a curved quay street that bends and steps down: ride the busy street, or take the gangway up onto the flat cyan-edged roofs of the canneries and grind the roof line, plank to plank, over the drops and onto the bar; then hop the piers over open water.',
  build() {
    const room = {
      col: '#dfe4f2', tint: 0.3, pat: null, offTint: 0.3, amb: '#6a68a8', clear: true,
      paint: tnQuayPaint,
      cliffPrep(C, s0) {
        const P = tnQuayPlan(C, s0);
        for (const r of P.rails) C.F.rail.push(r);
        // the bots' solids ride on the prop's botSolids, which 51_bots.js reads only when it seeds C.F.botSolid: in a
        // course where an earlier room has seeded it already (kit tnBotSolids), they go straight on the list
        if (C.F.botSolid) for (const q of P.bots) C.F.botSolid.push({ s: s0 + q.ds, lat: q.dl, r: q.r });
        C.F.prop.push({ s: s0, kind: 'tn_quay_fx', lat: 0, o: { smoke: P.smoke, bots: C.F.botSolid ? [] : P.bots }, gate: false });
      },
      objs: (C, R) => tnQuayPlan(C, R.s0).objs,
    };
    const ev = [
      [0, `w${2 * TN_QUAY_HW} g0.3 t:pack`],
      [150, `K1w@${TN_QUAY_ROW}`],
      [860, 'K1w@-40'],
      [1100, 'D18:70'],
      [1200, `K1@${TN_QUAY_ROW}`],
      [2270, 'D20@-170,-20'],
      [2335, `K1@${TN_QUAY_ROW}`],
      [3552, 'X44@96,600'],
    ];
    return { room, ev: tnQuayEv(ev) };
  },
});
