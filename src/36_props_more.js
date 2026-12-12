// ==== 36_props_more.js ====
// Second batch of setpiece props, added to PROPS from 35_props.js. Same contract, plus one piece
// field: hang = z. A hanging piece is drawn lifted by that height (like a banner) and, if it has a
// col, only catches a rider whose head reaches it (OB_HANG in 45_world / 50_sim).

const PR_ASPH = 0x3c4048, PR_LEMON = 0xffd23f, PR_TANG = 0xff7a1a, PR_PINK = 0xff3d7f, PR_CYAN = 0x4fd8ff;
const PR_VIO = 0x6b3df0, PR_WHITE = 0xf4f8fc, PR_INK = 0x1b1b20;

// ----- Frostbore mouth: ice-cave entrance. Two ice buttresses, an arch over the gap, a dark floor -----
// buttress 30 x 14 x 26 (x along the run)
function vCaveWall(seed) {
  const v = new Vox(30, 14, 26);
  const ice = speck([[PR_ICE, 5], [0xc8ecf8, 3], [0x7ec4e0, 2], [PR_WHITE, 1]], seed);
  for (let z = 0; z < 26; z++) {
    const t = z / 25, rx = lerp(15, 8, t * t), ry = lerp(7, 3.5, t);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 30; x++) {
      const dx = (x + 0.5 - 15) / rx, dy = (y + 0.5 - 7) / ry, w = hashf(x, z, seed) * 0.22;
      if (dx * dx + dy * dy <= 1 - w) v.set(x, y, z, ice);
    }
  }
  return v.snow(0.5, seed + 3);
}
def('prop_cavewall', { N: 32, col: 9, outline: 'soft' }, () => vCaveWall(61));
def('prop_cavewall2', { N: 32, col: 9, outline: 'soft' }, () => vCaveWall(67));
// the arch across the gap, hung at 18: icicles under a snow lip. 14 x 76 x 8
function vCaveArch() {
  const v = new Vox(14, 76, 8);
  v.box(0, 0, 2, 14, 76, 7, (x, y, z) => z === 6 ? 0xc8ecf8 : hashf(x, y, z) < 0.25 ? 0x7ec4e0 : PR_ICE);
  for (let y = 1; y < 75; y += 2) if (hashf(y, 1, 5) < 0.7) v.box(1 + ((y * 5) % 11), y, 0, 2 + ((y * 5) % 11), y + 1, 2, PR_WHITE);
  v.box(0, 0, 7, 14, 76, 8, PR_WHITE);
  return v;
}
def('prop_cavearch', { N: 32, outline: 'soft' }, () => vCaveArch());
// dark ice floor that reads as the cave's shadow. 40 x 50 x 1
function vCaveFloor() {
  const v = new Vox(40, 50, 1);
  v.box(0, 0, 0, 40, 50, 1, (x, y) => {
    const e = Math.min(x, 39 - x, y, 49 - y);
    return e < 2 ? 0x5a8fb0 : hashf(x, y, 9) < 0.1 ? 0x7ec4e0 : 0x2c4a66;
  }, 3);
  return v;
}
def('prop_cavefloor', { N: 16, outline: false, shadow: false }, () => vCaveFloor());

// ----- Creekdeck: plank bridge over a frozen creek strip; its handrails are low wood grinds -----
// deck 32 x 40 x 6 (x along the run, the creek runs across), creek tile 24 x 80 x 1
function vCreekDeck() {
  const v = new Vox(32, 40, 6);
  v.box(0, 2, 0, 32, 4, 2, PR_WOODD); v.box(0, 36, 0, 32, 38, 2, PR_WOODD);            // stringers
  v.box(0, 2, 2, 32, 38, 3, (x) => x % 4 === 3 ? PR_WOODD : x % 2 ? PR_WOOD : PR_WOOD2); // planks across
  for (const y of [1, 38]) {
    for (let x = 1; x < 32; x += 6) v.box(x, y, 3, x + 1, y + 1, 5, PR_WOODD);
    v.box(0, y, 5, 32, y + 1, 6, PR_WOOD2);                                              // handrail, bar top 5
  }
  return v.snow(0.45, 71);
}
def('prop_creekdeck', { N: 32, outline: 'soft' }, () => vCreekDeck());
function vCreek() {
  const v = new Vox(24, 80, 1);
  v.box(0, 0, 0, 24, 80, 1, (x, y) => {
    const e = Math.min(x, 23 - x);
    if (e < 2) return 0xdfeaf6;                                     // snowy banks
    const crack = Math.abs(((x * 3 + y * 7) % 23) - 11) < 1 && hashf(x, y, 4) < 0.6;
    return crack ? PR_WHITE : hashf(x >> 1, y >> 2, 6) < 0.3 ? 0x7ec4e0 : PR_ICE;
  }, 3);
  return v;
}
def('prop_creek', { N: 16, outline: false, shadow: false }, () => vCreek());

// ----- Boomyard crane: lattice mast, jib along the run hung at 38, site scaffold and a pipe load -----
// mast 10 x 10 x 40
function vCraneMast() {
  const v = new Vox(10, 10, 40);
  v.box(0, 0, 0, 10, 10, 2, PR_CONC);
  for (const [x, y] of [[1, 1], [8, 1], [8, 8], [1, 8]]) v.box(x, y, 2, x + 1, y + 1, 40, PR_LEMON);
  for (let z = 2; z < 40; z += 4) {
    v.line(1, 1, z, 8, 1, z + 4, 0xe0a800); v.line(8, 8, z, 1, 8, z + 4, 0xe0a800);
    v.line(1, 1, z, 1, 8, z + 4, 0xe0a800); v.line(8, 1, z, 8, 8, z + 4, 0xe0a800);
  }
  v.box(2, 2, 34, 8, 8, 39, (x, y, z) => z === 38 ? PR_WHITE : 0x2a3a50); // operator cab
  return v;
}
def('prop_cranemast', { N: 32, col: 6, outline: 'soft' }, () => vCraneMast());
// jib 76 long (downhill end +x), counter-jib with a concrete counterweight, trolley and hook block
function vCraneJib() {
  const v = new Vox(76, 8, 8);
  for (let x = 0; x < 76; x++) {
    v.set(x, 2, 2, PR_LEMON); v.set(x, 5, 2, PR_LEMON); v.set(x, 3, 5, PR_LEMON); v.set(x, 4, 5, PR_LEMON);
    if (x % 4 === 0) { v.line(x, 2, 2, x + 2, 3, 5, 0xe0a800); v.line(x, 5, 2, x + 2, 4, 5, 0xe0a800); }
  }
  v.box(0, 1, 0, 12, 7, 3, (x, y, z) => z === 2 ? PR_CONC : PR_CONC2);   // counterweight
  v.box(18, 3, 5, 20, 5, 8, PR_STEEL);                                    // apex
  v.box(56, 2, 0, 60, 6, 2, PR_TANG);                                     // trolley and hook block
  return v;
}
def('prop_cranejib', { N: 32, outline: 'soft' }, () => vCraneJib());
// tube-and-board scaffold. 24 x 12 x 20
function vScaffold() {
  const v = new Vox(24, 12, 20);
  for (let x = 0; x < 24; x += 7) for (const y of [0, 11]) v.box(x, y, 0, x + 1, y + 1, 20, PR_STEEL2);
  for (let z = 6; z < 20; z += 6) {
    v.box(0, 0, z, 22, 12, z + 1, (x, y) => y === 0 || y === 11 ? PR_STEEL : x % 3 ? PR_WOOD2 : PR_WOOD);
    v.box(0, 0, z + 2, 22, 1, z + 3, PR_TANG);                            // toe-board guard rail
  }
  v.line(0, 0, 0, 21, 0, 18, PR_STEEL);
  return v.snow(0.4, 73);
}
def('prop_scaffold', { N: 32, col: 9, outline: 'soft' }, () => vScaffold());
// strapped bundle of pipes waiting to be lifted. 20 x 10 x 6
function vPipeLoad() {
  const v = new Vox(20, 10, 6);
  v.box(0, 0, 0, 20, 10, 1, PR_WOODD);
  for (const [y, z] of [[2, 2.5], [5, 2.5], [8, 2.5], [3.5, 4.6], [6.5, 4.6]]) prLogX(v, 0, 20, y, z, 1.3, (x) => x === 0 || x === 19 ? PR_INK : PR_CYAN);
  v.box(5, 0, 1, 6, 10, 6, PR_LEMON); v.box(14, 0, 1, 15, 10, 6, PR_LEMON);
  return v.snow(0.4, 74);
}
def('prop_pipeload', { N: 32, col: 7, outline: 'soft' }, () => vPipeLoad());

// ----- Chevron boards: violet board with lemon chevrons on two posts, pointing where a fork breaks -----
// 4 x 16 x 14, board faces uphill (-x); dir +1 points right (+y)
function vChevron(dir) {
  const v = new Vox(4, 16, 14);
  for (const y of [2, 13]) v.box(2, y, 0, 3, y + 1, 13, PR_STEEL);
  v.box(1, 0, 5, 2, 16, 13, (x, y, z) => {
    if (z === 5 || z === 12) return PR_INK;
    const u = dir > 0 ? y : 15 - y, k = (u + Math.abs(z - 8.5)) % 6;
    return k < 2 ? PR_LEMON : PR_VIO;
  });
  v.box(1, 0, 13, 3, 16, 14, PR_WHITE);
  return v;
}
def('prop_chev_r', { N: 32, col: 3, outline: 'soft' }, () => vChevron(1));
def('prop_chev_l', { N: 32, col: 3, outline: 'soft' }, () => vChevron(-1));

// ----- Pump hut: squat concrete hut, lit door, cyan pipe out to the snow, roof vent. 24 x 20 x 16 -----
function vPumpHut() {
  const v = new Vox(24, 20, 16);
  v.box(1, 1, 0, 23, 19, 12, (x, y, z) => z === 0 ? PR_CONC2 : z % 5 === 0 ? PR_CONC2 : PR_CONC);
  v.box(0, 0, 12, 24, 20, 13, 0x6e7682);                                  // roof slab
  v.box(10, 0, 1, 14, 1, 8, 0xffe14d, 2);                                 // lit door, uphill face
  v.box(9, 0, 8, 15, 1, 9, PR_TANG);
  v.box(4, 0, 5, 7, 1, 8, 0x2a3a50); v.box(17, 0, 5, 20, 1, 8, 0x2a3a50); // windows
  v.box(23, 8, 2, 24, 12, 6, PR_CYAN);                                    // pipe stub out the downhill wall
  v.box(17, 14, 13, 21, 18, 16, (x, y, z) => z === 15 ? PR_INK : PR_STEEL2); // vent
  v.box(2, 2, 13, 22, 18, 14, PR_WHITE);                                  // snow on the roof
  v.cut(17, 14, 13, 21, 18, 14); v.box(17, 14, 13, 21, 18, 15, PR_STEEL2);
  return v;
}
def('prop_pumphut', { N: 32, col: 11, outline: 'soft' }, () => vPumpHut());

// ----- Skyhook pad: octagonal helipad, radio mast, parked heli -----
// pad 56 x 56 x 2
function vHelipad() {
  const v = new Vox(56, 56, 2), c = 28;
  const oct = (x, y, r) => { const dx = Math.abs(x + 0.5 - c), dy = Math.abs(y + 0.5 - c); return Math.max(dx, dy, (dx + dy) / Math.SQRT2) <= r; };
  for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) {
    if (!oct(x, y, 27.5)) continue;
    v.set(x, y, 0, PR_CONC2);
    const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
    const H = (Math.abs(x + 0.5 - c) < 9 && (Math.abs(y + 0.5 - (c - 7)) < 1.6 || Math.abs(y + 0.5 - (c + 7)) < 1.6)) || (Math.abs(x + 0.5 - c) < 1.6 && Math.abs(y + 0.5 - c) < 7);
    let col = PR_CONC;
    if (!oct(x, y, 25.5)) col = (Math.floor(Math.atan2(y - c, x - c) * 8 / Math.PI) & 1) ? PR_LEMON : PR_INK;
    else if (d > 17 && d < 19.5) col = PR_LEMON;
    else if (H) col = PR_WHITE;
    v.set(x, y, 1, col, 3);
  }
  return v;
}
def('prop_helipad', { N: 16, outline: false, shadow: false }, () => vHelipad());
// radio mast with pink and white bands, dish and beacon. 8 x 8 x 40
function vRadioMast() {
  const v = new Vox(8, 8, 40);
  v.box(1, 1, 0, 7, 7, 2, PR_CONC);
  v.cyl(4, 4, 2, 37, t => lerp(2.2, 0.8, t), (x, y, z) => (z >> 2) % 2 ? PR_PINK : PR_WHITE);
  v.ell(6, 4, 24, 1.5, 3, 3, PR_STEEL2);
  v.box(3, 3, 37, 5, 5, 40, 0xff3d3d, 2);
  return v;
}
def('prop_radiomast', { N: 32, col: 3, outline: 'soft' }, () => vRadioMast());
// small heli: violet body, lemon stripe, tail boom along +x, skids, crossed rotor. 34 x 26 x 12
function vHeli() {
  const v = new Vox(34, 26, 12);
  for (const y of [7, 18]) v.box(3, y, 0, 19, y + 1, 1, PR_INK);
  v.ell(11, 13, 5.5, 8, 5.5, 4.5, (x, y, z) => x < 6 && z > 4 ? 0x2a3a50 : z === 5 ? PR_LEMON : PR_VIO);
  v.box(18, 12, 6, 32, 14, 8, PR_VIO); v.box(30, 11, 6, 33, 15, 11, PR_LEMON);   // boom and fin
  v.box(10, 12, 10, 12, 14, 11, PR_INK);
  v.line(-1, 1, 11, 23, 25, 11, PR_STEEL); v.line(-1, 25, 11, 23, 1, 11, PR_STEEL); // rotor
  return v;
}
def('prop_heli', { N: 48, col: 11, outline: 'soft' }, () => vHeli());

// ----- Truss bridge: two steel towers and a lattice footbridge across the run, hung at 30 -----
// tower 12 x 14 x 36
function vBridgeTower() {
  const v = new Vox(12, 14, 36);
  v.box(0, 0, 0, 12, 14, 3, PR_CONC);
  for (const [x, y] of [[1, 1], [10, 1], [10, 12], [1, 12]]) v.box(x, y, 3, x + 1, y + 1, 36, PR_PINK);
  for (let z = 3; z < 30; z += 5) { v.line(1, 1, z, 10, 12, z + 5, 0xc02a5c); v.line(10, 1, z, 1, 12, z + 5, 0xc02a5c); }
  v.box(0, 0, 30, 12, 14, 31, PR_STEEL);                                  // landing under the deck
  for (let z = 3; z < 30; z += 2) v.box(4, 13, z, 8, 14, z + 1, PR_STEEL2); // stair treads on the outer face
  v.box(5, 6, 35, 7, 8, 36, PR_LEMON, 2);
  return v.snow(0.35, 81);
}
def('prop_bridgetower', { N: 32, col: 7, outline: 'soft' }, () => vBridgeTower());
// deck segment 14 x 40 x 9 (x along the run, y across): walkway with Warren-truss sides
function vBridgeDeck() {
  const v = new Vox(14, 40, 9);
  v.box(1, 0, 0, 13, 40, 1, PR_STEEL);
  v.box(2, 0, 1, 12, 40, 2, (x, y) => y % 3 === 0 ? PR_STEEL2 : 0xbcc6d2);
  for (const x of [1, 12]) {
    v.box(x, 0, 1, x + 1, 40, 2, PR_PINK); v.box(x, 0, 8, x + 1, 40, 9, PR_PINK);
    for (let y = 0; y < 40; y += 8) { v.line(x, y, 2, x, y + 4, 7, 0xc02a5c); v.line(x, y + 4, 7, x, y + 8, 2, 0xc02a5c); }
  }
  for (let y = 4; y < 40; y += 8) v.box(1, y, 8, 13, y + 1, 9, PR_LEMON);   // top bracing
  return v.snow(0.3, 83);
}
def('prop_bridgedeck', { N: 32, outline: 'soft' }, () => vBridgeDeck());
// the footpath the bridge carries on into the trees: trodden snow, rope fence posts on both sides. 16 x 40 x 6
function vFootpath() {
  const v = new Vox(16, 40, 6);
  for (let y = 0; y < 40; y++) for (let x = 2; x < 14; x++) v.set(x, y, 0, hashf(x >> 1, y >> 1, 7) < 0.25 ? 0xb4bfce : hashf(x, y, 9) < 0.4 ? 0xcdd6e2 : 0xdfe6ef);
  for (const x of [0, 15]) for (let y = 4; y < 40; y += 12) { v.box(x, y, 0, x + 1, y + 1, 5, 0x7a5432); v.set(x, y, 5, PR_PINK); }
  for (const x of [0, 15]) for (let y = 4; y < 40; y++) if ((y - 4) % 12) v.set(x, y, 3 + ((y % 12) > 3 && (y % 12) < 9 ? 0 : 1), 0xc02a5c);
  return v;
}
def('prop_footpath', { N: 16, outline: false, shadow: false }, () => vFootpath());

// ----- Bullwheel station: lift terminal with a lemon housing and the big wheel out front -----
// 44 x 34 x 23, the wheel at the downhill end (+x)
function vLiftStation() {
  const v = new Vox(44, 34, 23), wx = 30, wy = 17;
  v.box(0, 3, 0, 26, 31, 3, PR_CONC);
  for (const [x, y] of [[4, 8], [4, 25], [20, 8], [20, 25]]) v.box(x, y, 3, x + 2, y + 2, 14, PR_STEEL);
  v.box(2, 5, 14, 40, 29, 22, (x, y, z) => z === 14 ? PR_STEEL : z === 21 ? PR_WHITE : (x + z) % 9 === 0 ? 0xe0a800 : PR_LEMON);
  v.box(2, 5, 17, 40, 6, 19, 0x2a3a50); v.box(2, 28, 17, 40, 29, 19, 0x2a3a50); // window strips
  v.box(4, 7, 22, 38, 27, 23, PR_WHITE);
  // bullwheel: dark rim, steel spokes, cyan hub, under the housing's downhill end
  for (let y = 0; y < 34; y++) for (let x = 14; x < 44; x++) {
    const d = Math.hypot(x + 0.5 - wx, y + 0.5 - wy);
    if (d > 13.5 && d <= 15.5) v.set(x, y, 12, PR_INK), v.set(x, y, 13, 0x4a4a55);
    else if (d <= 13.5 && (Math.abs((Math.atan2(y - wy, x - wx) * 6 / Math.PI + 12) % 2 - 1) > 0.82)) v.set(x, y, 12, PR_STEEL2);
  }
  v.cyl(wx, wy, 11, 15, 2.5, PR_CYAN);
  // two parked chairs on the return side
  for (const x of [8, 18]) { v.box(x, 0, 6, x + 5, 4, 8, PR_VIO); v.box(x, 0, 8, x + 1, 4, 11, PR_VIO); v.line(x + 2, 2, 11, x + 2, 5, 14, PR_STEEL); }
  return v.snow(0.25, 85);
}
def('prop_liftstation', { N: 48, col: [20, 15], outline: 'soft' }, () => vLiftStation());

// ----- Road crossing: ploughed road across the run, crosswalk in the middle, kerb banks, a bus -----
// road tile 40 x 40 x 1 (the road runs across the run, along y)
function vRoad(zebra) {
  const v = new Vox(40, 40, 1);
  v.box(0, 0, 0, 40, 40, 1, (x, y) => {
    if (x < 2 || x > 37) return 0xdfeaf6;                           // slushy edge
    if (zebra && x > 4 && x < 35 && y % 6 < 3) return PR_WHITE;
    if (!zebra && (x === 19 || x === 20) && y % 10 < 6) return PR_LEMON;
    return hashf(x, y, 3) < 0.12 ? 0x4a4e58 : PR_ASPH;
  }, 3);
  return v;
}
def('prop_road', { N: 16, outline: false, shadow: false }, () => vRoad(false));
def('prop_roadx', { N: 16, outline: false, shadow: false }, () => vRoad(true));
// ploughed snowbank along a road edge. 6 x 40 x 4
function vKerb() {
  const v = new Vox(6, 40, 4);
  for (let y = 0; y < 40; y++) for (let x = 0; x < 6; x++) {
    const h = 4 - Math.abs(x + 0.5 - 3) * 1.1 + hashf(y >> 1, x, 5) * 0.8;
    for (let z = 0; z < h; z++) v.set(x, y, z, hashf(x, y, z) < 0.15 ? 0xbfc8d4 : hashf(x, y, z + 3) < 0.3 ? 0xdfeaf6 : PR_WHITE);
  }
  return v;
}
def('prop_kerb', { N: 16, outline: 'soft', shadow: false }, () => vKerb());
// parked bus, long axis along y. 18 x 56 x 16
function vBus() {
  const v = new Vox(18, 56, 16);
  for (const y of [8, 44]) for (const x of [1, 15]) v.box(x, y, 0, x + 2, y + 5, 4, PR_INK);
  v.box(1, 1, 2, 17, 55, 14, (x, y, z) => {
    const side = x === 1 || x === 16, end = y === 1 || y === 54;
    if (z >= 8 && z <= 11 && (side ? y % 6 > 0 && y > 4 && y < 52 : end && x > 3 && x < 14)) return 0x2a3a50;
    if (z === 5 || z === 6) return PR_LEMON;
    return z < 5 ? PR_CYAN : PR_WHITE;
  });
  v.box(2, 2, 14, 16, 54, 15, PR_WHITE);
  v.box(4, 10, 15, 14, 22, 16, PR_STEEL2);
  return v.snow(0.5, 87);
}
def('prop_bus', { N: 48, col: [9, 28], outline: 'soft' }, () => vBus());

// ----- Carpet tunnel: a ramp then a low conveyor cover; grind the flat roof as a long box -----
// ramp 24 x 16 x 11 (snow wedge from 3 to 10), cover 48 x 16 x 11 with its roof top at 10
function vCarpetRamp() {
  const v = new Vox(24, 16, 11);
  for (let x = 0; x < 24; x++) {
    const h = Math.round(lerp(3, 10, (x + 0.5) / 24));
    v.box(x, 3, 0, x + 1, 13, h + 1, (xx, y, z) => z === h ? (y === 8 || y === 7 ? 0xdfeaf6 : PR_WHITE) : 0xc8d4e2);
  }
  v.box(0, 2, 0, 24, 3, 2, PR_LEMON); v.box(0, 13, 0, 24, 14, 2, PR_LEMON);
  return v;
}
def('prop_carpetramp', { N: 32, outline: 'soft' }, () => vCarpetRamp());
function vCarpet() {
  const v = new Vox(48, 16, 11);
  v.box(0, 3, 0, 48, 13, 1, (x, y) => y === 3 || y === 12 ? PR_STEEL : x % 3 ? 0x2a2a34 : 0x3a3a46, 3); // the belt
  for (let x = 0; x < 48; x++) {
    const rib = x % 8 === 0;
    for (const y of [1, 14]) v.box(x, y, 0, x + 1, y + 1, 7, rib ? PR_LEMON : PR_VIO);
    v.box(x, 2, 7, x + 1, 3, 9, rib ? PR_LEMON : PR_VIO); v.box(x, 13, 7, x + 1, 14, 9, rib ? PR_LEMON : PR_VIO);
    v.box(x, 3, 9, x + 1, 13, 10, rib ? PR_LEMON : PR_VIO);
    v.box(x, 3, 10, x + 1, 13, 11, rib ? 0xe0a800 : (x + 2) % 8 < 4 ? 0x8d6af8 : PR_VIO);           // roof, bar top 10
  }
  return v;
}
def('prop_carpet', { N: 32, outline: 'soft' }, () => vCarpet());

// ----- Trail-sign tree: post with three run boards (lemon circle, cyan square, violet diamond) -----
// 8 x 14 x 22, boards face uphill (-x)
function vTrailSign() {
  const v = new Vox(8, 14, 22);
  v.box(4, 6, 0, 6, 8, 22, PR_WOODD);
  const board = (z, sym, dir) => {
    v.box(3, dir > 0 ? 3 : 0, z, 4, dir > 0 ? 14 : 11, z + 5, (x, y, zz) => {
      const cy = dir > 0 ? 7 : 5, dy = Math.abs(y - cy), dz = Math.abs(zz - (z + 2));
      const on = sym === 0 ? dy * dy + dz * dz <= 3 : sym === 1 ? dy <= 1.5 && dz <= 1.5 : dy + dz <= 2;
      if (on) return [PR_LEMON, PR_CYAN, PR_VIO][sym];
      const tip = dir > 0 ? y >= 12 : y <= 1;
      return tip && (zz === z || zz === z + 4) ? -1 : PR_WHITE;
    });
  };
  board(16, 0, 1); board(10, 1, -1); board(4, 2, 1);
  v.box(3, 5, 21, 7, 9, 22, PR_WHITE);
  return v;
}
def('prop_trailsign', { N: 32, col: 2, outline: 'soft' }, () => vTrailSign());

// ----- Snow camp: the blue cottage, woodpile and snowmen around a fire ring -----
// fire ring 10 x 10 x 4: stones, logs, emissive embers
function vFireRing() {
  const v = new Vox(10, 10, 4);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    const d = Math.hypot(x + 0.5 - 5, y + 0.5 - 5);
    if (d > 3.6 && d <= 5) v.box(x, y, 0, x + 1, y + 1, hashf(x, y, 2) < 0.5 ? 2 : 1, hashf(x, y, 1) < 0.4 ? 0x6a7078 : 0x808690);
    else if (d <= 3.6) v.set(x, y, 0, d < 2 ? 0xff7a1a : 0x3e2a1c, d < 2 ? 2 : 1);
  }
  v.line(2, 3, 1, 7, 6, 1, PR_WOODD); v.line(3, 7, 1, 7, 3, 1, PR_WOODD);
  v.box(4, 4, 2, 6, 6, 3, 0xffd23f, 2); v.box(5, 4, 3, 6, 5, 4, 0xff3d3d, 2);
  return v;
}
def('prop_firering', { N: 16, outline: 'soft' }, () => vFireRing());

Object.assign(PROPS, {
  cave: {
    name: 'Frostbore mouth', what: 'an ice-cave entrance: two ice buttresses with an icicled arch over the gap and a dark ice floor through it',
    role: ['landmark', 'shortcut-gate', 'obstacle'], size: [30, 14, 26], token: 'Pcave[@lat][:gap]',
    opts: { gap: 48 },
    pieces(o) {
      const g = Math.min(56, (o && o.gap) || 48), w = g / 2 + 7;
      return [
        { m: prM('prop_cavewall'), ds: 0, dl: -w, rot: 0.05, col: 9, sort: 'up' },
        { m: prM('prop_cavewall2'), ds: 0, dl: w, rot: -0.05, col: 9, sort: 'up' },
        { m: prM('prop_cavefloor'), ds: -4, dl: 0, rot: 0, col: 0, sort: 'low' },
        { m: prM('prop_cavearch'), ds: 0, dl: 0, rot: 0, col: 0, sort: 'up', hang: 18 },
      ];
    },
  },
  creekdeck: {
    name: 'Creekdeck', what: 'a plank bridge over a frozen creek strip across the run; its two handrails are low wood grinds',
    role: ['grindable', 'landmark', 'air'], size: [32, 40, 6], token: 'Pdeck[@lat][:span]',
    opts: { span: 240 },
    // span: how far the creek reaches across, centred on the run (lat 0) like the weir
    // the creek doesn't stop at the piste edge: it runs on 250 into the trees each side (their clearing comes with it)
    pieces(o) {
      const span = Math.max((o && o.span) || 240, 2 * ((o && o.hw) || 0) + 500), gl = (o && o.lat) || 0, out = [{ m: prM('prop_creekdeck'), ds: 0, dl: 0, rot: 0, col: 0, sort: 'low' }];
      for (let l = -span / 2 + 40; l < span / 2; l += 80) out.push({ m: prM('prop_creek'), ds: 1, dl: l - gl, rot: 0, col: 0, sort: 'low' });
      return out;
    },
    rails() { return [-17.5, 17.5].map(l => ({ ds: -16, len: 32, lats: [l], hs: [5, 5], mat: 'wood', bar: false })); },
    clear(o) { const h = Math.max((o && o.span) || 240, 2 * ((o && o.hw) || 0) + 500) / 2; return [-50, 30, -h, h]; },
  },
  crane: {
    name: 'Boomyard crane', what: 'a lemon tower crane with its jib along the run overhead, a scaffold and a bundle of pipes beside it',
    role: ['landmark', 'obstacle'], size: [10, 10, 40], token: 'Pcrane[@lat][:side]',
    opts: { side: 1 },
    pieces(o) {
      const sd = prSide(o);
      return [
        { m: prM('prop_cranemast'), ds: 0, dl: 0, rot: 0, col: 6, sort: 'up' },
        { m: prM('prop_cranejib'), ds: 20, dl: 0, rot: 0, col: 0, sort: 'up', hang: 38 },
        { m: prM('prop_scaffold'), ds: -24, dl: sd * 22, rot: 0, col: 9, sort: 'up' },
        { m: prM('prop_pipeload'), ds: 52, dl: -sd * 14, rot: 0.3, col: 7, sort: 'up' },
      ];
    },
  },
  chevron: {
    name: 'Chevron boards', what: 'violet boards with lemon chevrons on posts, pointing the way a fork breaks',
    role: ['landmark'], size: [4, 16, 14], token: 'Pchev[@lat][:dir]',
    opts: { dir: 1 },
    pieces(o) { return [{ m: prM((o && o.dir) < 0 ? 'prop_chev_l' : 'prop_chev_r'), ds: 0, dl: 0, rot: 0, col: 3, sort: 'up' }]; },
  },
  pumphut: {
    name: 'Pump hut', what: 'a squat concrete pump house with a lit door and a cyan pipe stub; marks a water section',
    role: ['landmark', 'obstacle'], size: [24, 20, 16], token: 'Ppump[@lat]',
    pieces() { return [{ m: prM('prop_pumphut'), ds: 0, dl: 0, rot: 0, col: 11, sort: 'up' }]; },
  },
  helipad: {
    name: 'Skyhook pad', what: 'an octagonal helipad with a parked heli and a banded radio mast; start or finish dressing',
    role: ['landmark'], size: [56, 56, 2], token: 'Ppad[@lat][:side]',
    opts: { side: 1 },
    pieces(o) {
      const sd = prSide(o);
      return [
        { m: prM('prop_helipad'), ds: 0, dl: 0, rot: 0, col: 0, sort: 'low' },
        { m: prM('prop_heli'), ds: 2, dl: 0, rot: 0.6, col: 11, sort: 'up' },
        { m: prM('prop_radiomast'), ds: 20, dl: sd * 34, rot: 0, col: 3, sort: 'up' },
      ];
    },
  },
  trussbridge: {
    name: 'Truss bridge', what: 'a pink steel footbridge on two stair towers, spanning the run at height 30; big airs under it can clip the deck',
    role: ['landmark'], size: [12, 14, 36], token: 'Pbridge[@lat][:span]',
    opts: { span: 240 },
    // span: deck length across the run, centred on the anchor lat
    pieces(o) {
      const span = (o && o.span) || 240, n = Math.max(2, Math.round(span / 40)), half = n * 20, out = [];
      for (const sd of [-1, 1]) out.push({ m: prM('prop_bridgetower'), ds: 0, dl: sd * (half + 6), rot: sd > 0 ? 0 : Math.PI, col: 7, sort: 'up' });
      for (let k = 0; k < n; k++) out.push({ m: prM('prop_bridgedeck'), ds: 0, dl: -half + 20 + 40 * k, rot: 0, col: 8, sort: 'up', hang: 30 });
      // the path goes on from the foot of each stair tower, 300 into the trees (its clearing comes with it)
      for (const sd of [-1, 1]) for (let d = half + 32; d < half + 340; d += 40) out.push({ m: prM('prop_footpath'), ds: 0, dl: sd * d, rot: 0, col: 0, sort: 'low' });
      return out;
    },
    clear(o) { const h = ((o && o.span) || 240) / 2 + 360; return [-30, 30, -h, h]; },
  },
  liftstation: {
    name: 'Bullwheel station', what: 'a lift terminal: lemon housing on legs, the big bullwheel out front, two parked chairs',
    role: ['landmark', 'obstacle'], size: [44, 34, 23], token: 'Pstation[@lat]',
    pieces() { return [{ m: prM('prop_liftstation'), ds: 0, dl: 0, rot: 0, col: 17, sort: 'up' }]; },
  },
  road: {
    name: 'Road crossing', what: 'a ploughed road across the run with a crosswalk, snowbanks along both kerbs and a parked bus off to the side',
    role: ['landmark', 'obstacle'], size: [40, 40, 1], token: 'Proad[@lat][:span]',
    opts: { span: 280 },
    // the road runs on 400 into the trees each side of the piste (its clearing comes with it), the bus parked by the verge
    pieces(o) {
      const span = Math.max((o && o.span) || 280, 2 * ((o && o.hw) || 0) + 800), gl = (o && o.lat) || 0, out = [];
      for (let l = -span / 2 + 20; l < span / 2; l += 40) {
        const zebra = Math.abs(l) < 20;
        out.push({ m: prM(zebra ? 'prop_roadx' : 'prop_road'), ds: 0, dl: l - gl, rot: 0, col: 0, sort: 'low' });
        for (const sd of [-1, 1]) out.push({ m: prM('prop_kerb'), ds: sd * 23, dl: l - gl, rot: 0, col: 0, sort: 'low' });
      }
      out.push({ m: prM('prop_bus'), ds: -2, dl: ((o && o.hw) || 110) + 90 - gl, rot: 0, col: 14, sort: 'up' });
      return out;
    },
    clear(o) { const h = Math.max((o && o.span) || 280, 2 * ((o && o.hw) || 0) + 800) / 2; return [-70, 40, -h, h]; },
  },
  carpet: {
    name: 'Carpet tunnel', what: 'a snow ramp onto a low violet conveyor cover; ride through it or grind its flat roof as a long box',
    role: ['grindable', 'landmark'], size: [24, 16, 11], token: 'Pcarpet[@lat][:pieces]',
    opts: { n: 3 },
    pieces(o) {
      const n = (o && o.n) || 3, out = [{ m: prM('prop_carpetramp'), ds: 12, dl: 0, rot: 0, col: 0, sort: 'low' }];
      for (let k = 0; k < n; k++) out.push({ m: prM('prop_carpet'), ds: 48 + 48 * k, dl: 0, rot: 0, col: 0, sort: 'low' });
      return out;
    },
    rails(o) {
      const n = (o && o.n) || 3, hs = [3];
      for (let k = 0; k < 1 + 2 * n; k++) hs.push(10);
      return [{ ds: 0, len: 24 + 48 * n, lats: [0], hs, mat: 'metal', bar: false }];
    },
  },
  trailsign: {
    name: 'Trail-sign tree', what: 'a wooden post with three run boards: lemon circle, cyan square, violet diamond',
    role: ['landmark'], size: [8, 14, 22], token: 'Psign[@lat]',
    pieces() { return [{ m: prM('prop_trailsign'), ds: 0, dl: 0, rot: 0, col: 2, sort: 'up' }]; },
  },
  snowcamp: {
    name: 'Snow camp', what: 'the blue cottage with a woodpile, a fire ring and three snowmen you can knock over',
    role: ['landmark', 'obstacle'], size: [20, 16, 21], token: 'Pcamp[@lat][:side]',
    opts: { side: 1 },
    pieces(o) {
      const sd = prSide(o);
      return [
        { m: prM('cottage_blue', o && o.night), ds: 0, dl: 0, rot: sd > 0 ? -Math.PI / 2 : Math.PI / 2, col: 10, sort: 'up' },
        { m: prM('woodpile'), ds: 18, dl: sd * 4, rot: 0, col: 5, sort: 'up' },
        { m: prM('prop_firering'), ds: -6, dl: -sd * 22, rot: 0, col: 0, sort: 'low' },
        { m: prM('snowman'), ds: -16, dl: -sd * 30, rot: 0.4, col: 3, sort: 'up' },
        { m: prM('snowman'), ds: 6, dl: -sd * 34, rot: -0.3, col: 3, sort: 'up' },
        { m: prM('snowman'), ds: -2, dl: -sd * 40, rot: 2.6, col: 3, sort: 'up' },
      ];
    },
  },
});

// ----- "you can't ride through this": a hazard band on man-made solids -----
// Solid built props get tangerine and ink stripes round their base, so their footprint reads the
// same everywhere. Rideable things (rails, boxes, decks, ramps, troughs) never carry the band; they
// keep lemon or cyan tops. Gaps you are meant to take are marked with chevron boards.
function prHazard(v, z1) {
  return v.paint((x, y, z, c, top, side) => side && z < z1 ? (((x + y + z) >> 1) & 1 ? PR_TANG : PR_INK) : null);
}
for (const [name, z1] of [['prop_pylon', 3], ['prop_watertank', 4], ['prop_lifttower', 2], ['prop_sawmill', 3],
  ['prop_snowgun', 2], ['prop_cranemast', 2], ['prop_pumphut', 3], ['prop_radiomast', 2], ['prop_bridgetower', 3],
  ['prop_liftstation', 3], ['prop_scaffold', 2]]) {
  const d = MODEL_DEFS[name], b = d.build;
  d.build = n => prHazard(b(n), z1);
}

// ----- Working groomer: a mover. It crawls up and back down a stretch of the run, blade toward
// the riders coming down, and the blade cycles up and down. Lowered, the blade is a ramp with a
// lemon arrow on it: hit it and it throws you. Raised, it is a wall with a pink X: hit it and you
// wipe out. In between it moves through GROOMER_FRAMES models: the blade rises and its two arrow
// strokes swing round into the X while the paint shifts lemon to pink, so the change reads as one
// motion. The cab is always solid. Movers live in W.movers, run on sim time (moverAt).
// 42 x 32 x 16. The blade is oversized: x 0..11 (the front, -x), 32 wide, wider than the tracks
const GROOMER_FRAMES = 6;
function vGroomer(b) {
  const v = new Vox(42, 32, 16), cy = 16, D = 2;                              // D: body offset for the deeper blade
  for (const y0 of [6, 21]) v.box(12 + D, y0, 0, 36 + D, y0 + 5, 5, (x, y, z) => z === 4 && x % 3 === 0 ? 0x4a4a55 : PR_INK);
  v.box(14 + D, 9, 4, 34 + D, 23, 10, (x, y, z) => z === 9 ? 0xff8a2c : PR_TANG);
  v.box(20 + D, 10, 10, 31 + D, 22, 14, (x, y, z) => (y === 10 || y === 21 || x === 20 + D) && z < 13 ? 0x2a3a50 : PR_TANG);
  v.box(20 + D, 10, 14, 31 + D, 22, 15, PR_WHITE);
  v.box(25 + D, 15, 15, 27 + D, 17, 16, 0xffe14d, 2);
  v.box(36 + D, 8, 1, 40 + D, 24, 4, PR_STEEL);                                // tiller
  for (const y of [11, 19]) v.box(11, y, 2 + Math.round(b * 6), 14 + D, y + 2, 4 + Math.round(b * 6), PR_STEEL); // push arms ride up
  // the mark: two strokes from the front corners. Their far ends meet at the tip (an arrow
  // pointing the way you ride) when b = 0 and cross to the far corners (an X) when b = 1
  const ink = mixCol(PR_LEMON, PR_PINK, b), seg = (px, py, ax, ay, bx, by) => {
    const vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1);
    return Math.hypot(px - ax - vx * t, py - ay - vy * t);
  };
  const ya = lerp(16, 28, b), yb = lerp(16, 4, b);
  for (let x = 0; x < 12; x++) {
    // lowered: a ramp from 1 to 6. Raised: a wall with a flat top at 13. Frames blend the profile
    const h = Math.round(lerp(1 + x * 0.45, 12 + Math.min(1, x / 3), b));
    v.box(x, 0, 0, x + 1, 32, h + 1, (xx, y, z) => {
      if (z < h) return b > 0.5 && z > 2 && ((y + z) >> 2) % 2 ? 0x9aa4b0 : 0xb8c2ce;
      if (x === 0 || y === 0 || y === 31) return ((y >> 1) & 1) ? ink : PR_INK;  // striped rim in the mark colour
      const d = Math.min(seg(x + 0.5, y + 0.5, 1.5, 4, 10.5, ya), seg(x + 0.5, y + 0.5, 1.5, 28, 10.5, yb));
      return d < 2.1 ? ink : d < 3.1 ? PR_INK : 0xd2dbe6;
    });
  }
  return v;
}
for (let k = 0; k < GROOMER_FRAMES; k++) def('prop_groomer' + k, { N: 48, col: 12, outline: 'soft' }, () => vGroomer(k / (GROOMER_FRAMES - 1)));

PROPS.groomer = {
  name: 'Working groomer', what: 'a snowcat crawling up and back down the run, blade toward you, blade cycling up and down: launch off it',
  role: ['air', 'obstacle', 'mover'], size: [42, 32, 16], token: 'Pgroomer[@lat][:len]',
  opts: { len: 260 },
  // drawn by the mover system, so no static pieces
  pieces() { return []; },
  // what the bake test and contact sheet show in place of pieces
  preview() { const out = []; for (let k = 0; k < GROOMER_FRAMES; k++) out.push({ m: prM('prop_groomer' + k), ds: 0, dl: 40 * k, rot: 0, col: 12, sort: 'up' }); return out; },
  // blade cycle: down 45% (ramp), rise 10%, up 35% (wall), fall 10%
  mover(o) { return { len: (o && o.len) || 260, speed: 24, period: 3.2, cyc: [0.45, 0.1, 0.35, 0.1] }; },
};

// where a mover is at sim time t: s along the run, heading a, blade b (0 lowered .. 1 raised). It shuttles uphill
// from s0 + len to s0 and backs down again, always nose (blade) uphill
function moverAt(C, mv, t) {
  const span = mv.len / mv.speed, k = ((t + mv.phase) / span) % 2, u = k < 1 ? k : 2 - k;
  const s = mv.s0 + mv.len * (1 - (u < 0 ? u + 1 : u));
  const P = trackPoint(C, clamp(s, 0, C.len), mv.lat);
  return { s, x: P.x, y: P.y, a: P.a, b: bladeAt(mv, t) };
}
// how far the blade is raised at time t: 0 = ramp, 1 = wall, eased through the transitions
function bladeAt(mv, t) {
  const c = mv.cyc, f = (((t + mv.phase) % mv.period) + mv.period) % mv.period / mv.period;
  if (f < c[0]) return 0;
  if (f < c[0] + c[1]) return smooth((f - c[0]) / c[1]);
  if (f < c[0] + c[1] + c[2]) return 1;
  return 1 - smooth((f - c[0] - c[1] - c[2]) / c[3]);
}

// ===== Lift lines =====
// Plift and Pgondola place a whole lift: a station with its bullwheel at each end, towers 220 apart
// between them, two haul cables strung over the sheaves with a sag in each span, and chairs or
// gondola cabins running round the loop: uphill on the -dl cable, back down on the +dl one. Cables
// are hanging pieces (hang = their lowest point); the cars are drawn per frame from sim time by
// liftCars (W.lifts), with no collision: they ride far above any jump. Lift lines sit off-piste,
// and buildWorld clears the forest out of their corridor.
// a cable span piece: one voxel thick, len along x, from z0 to z1 (above its own floor) with sag
const _cableSeg = {};
// th: thickness across (2 for spans that cross the run: a 1-voxel line across the screen drops out
// when the stack is squashed to SQ)
function cableSegModel(len, z0, z1, th) {
  th = th || 1;
  const k = len + ':' + z0 + ':' + z1 + ':' + th;
  if (_cableSeg[k]) return _cableSeg[k];
  const v = new Vox(len, th, Math.max(z0, z1) + 1);
  for (let x = 0; x < len; x++) for (let y = 0; y < th; y++) v.set(x, y, Math.round(lerp(z0, z1, (x + 0.5) / len)), x % 9 === 0 ? 0x4a4e58 : y ? 0x30323c : 0x22242c);
  const m = v.toModel({}); m.name = 'cable' + k; m.Nang = 32; m.h = Math.max(z0, z1) + 1;
  return (_cableSeg[k] = m);
}
// cable height at distance u along a line with anchors [{ds, z}]: straight between anchors less a
// parabolic sag of 4% of the span at mid-span
function liftZ(anchors, ds) {
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    if (ds <= b.ds || i === anchors.length - 2) {
      const t = clamp((ds - a.ds) / (b.ds - a.ds), 0, 1);
      return lerp(a.z, b.z, t) - (b.ds - a.ds) * 0.04 * 4 * t * (1 - t);
    }
  }
  return anchors[0].z;
}
// the lift tower without the static demo chair (cars run on the cable now). Sheave tops at 36
function vLiftTowerBare() {
  const v = vLiftTower();
  v.cut(0, 23, 22, 9, 31, 34);
  return v;
}
def('prop_lifttower_bare', { N: 32, col: 3, outline: 'soft' }, () => prHazard(vLiftTowerBare(), 2));
// gondola tower: taller tapered mast in cyan and white bands, a wide yoke with big sheave trains,
// cables at dl +-13.5 on top at 44. 12 x 33 x 47
function vGondolaTower() {
  const v = new Vox(12, 33, 47), cx = 6, cy = 16.5;
  v.box(2, 11, 0, 10, 22, 3, PR_CONC);
  v.cyl(cx, cy, 3, 42, t => lerp(3, 1.8, t), (x, y, z) => (z >> 2) % 3 === 0 ? PR_CYAN : (z >> 2) % 3 === 1 ? PR_WHITE : PR_STEEL);
  v.box(4, 1, 41, 8, 32, 43, PR_STEEL);                                     // yoke
  for (const y0 of [0, 26]) v.box(2, y0, 43, 10, y0 + 7, 45, (x, y, z) => x % 3 === 0 ? PR_INK : PR_STEEL2); // sheave trains
  v.box(5, 15, 43, 7, 18, 47, PR_PINK); v.box(5, 16, 46, 7, 17, 47, 0xff3d3d, 2); // beacon mast
  return prHazard(v.snow(0.3, 91), 3);
}
def('prop_gondolatower', { N: 32, col: 4, outline: 'soft' }, () => vGondolaTower());
// a chair: grip on the cable at the top, hanger down, violet seat with a back and a lemon footrest.
// 8 x 9 x 10, grip at z 9
function vChair(seed) {
  const v = new Vox(8, 9, 10), seat = [PR_VIO, PR_PINK, PR_CYAN][seed % 3];
  v.box(3, 4, 8, 5, 5, 10, PR_INK); v.box(4, 4, 3, 5, 5, 8, PR_STEEL);       // grip and hanger
  v.box(1, 1, 3, 7, 8, 4, seat); v.box(6, 1, 4, 7, 8, 7, seat);               // seat and back (back uphill, +x)
  v.box(0, 1, 0, 1, 8, 1, PR_LEMON); v.box(0, 4, 1, 1, 5, 3, PR_STEEL);       // footrest
  return v;
}
for (let i = 0; i < 3; i++) def('prop_chair' + i, { N: 16, outline: 'soft', shadow: false }, () => vChair(i));
// a gondola cabin: hanger arm from the grip, rounded cabin with a window band and a white roof.
// 11 x 10 x 15, grip at z 14
function vGondolaCab(seed) {
  const v = new Vox(11, 10, 15), body = [PR_PINK, PR_CYAN, PR_LEMON, PR_VIO][seed % 4];
  v.box(5, 4, 12, 7, 6, 15, PR_INK); v.box(5, 4, 9, 6, 6, 12, PR_STEEL);
  for (let z = 0; z < 9; z++) {
    const inset = z === 0 || z === 8 ? 1 : 0;
    v.box(inset, inset, z, 11 - inset, 10 - inset, z + 1, (x, y) => {
      if (z === 8) return PR_WHITE;
      if (z >= 4 && z <= 6 && (x === 0 || x === 10 || y === 0 || y === 9)) return 0x2a3a50; // windows
      return z === 1 ? shadeCol(body, 0.8) : body;
    });
  }
  return v;
}
for (let i = 0; i < 4; i++) def('prop_gondolacab' + i, { N: 16, outline: 'soft', shadow: false }, () => vGondolaCab(i));

// build a lift's pieces and line spec. kind 'chair' or 'gondola'; n towers
function liftSpec(kind, n) {
  const gond = kind === 'gondola', sp = gond ? 260 : 220, top = gond ? 44 : 35, stZ = 13;
  const last = sp * (n - 1), anchors = [{ ds: -72, z: stZ }];
  for (let k = 0; k < n; k++) anchors.push({ ds: sp * k, z: top });
  anchors.push({ ds: last + 72, z: stZ });
  return { kind, n, sp, anchors, dl: 13.5, car: gond ? 'prop_gondolacab' : 'prop_chair', nCar: gond ? 4 : 3,
    hang: gond ? 14 : 9, spacing: gond ? 130 : 55, speed: gond ? 34 : 42 };
}
function liftPieces(L) {
  const out = [], tower = L.kind === 'gondola' ? 'prop_gondolatower' : 'prop_lifttower_bare';
  out.push({ m: prM('prop_liftstation'), ds: -80, dl: 0, rot: 0, col: 17, sort: 'up' });
  out.push({ m: prM('prop_liftstation'), ds: L.anchors[L.anchors.length - 1].ds + 8, dl: 0, rot: Math.PI, col: 17, sort: 'up' });
  for (let k = 0; k < L.n; k++) out.push({ m: prM(tower), ds: L.sp * k, dl: 0, rot: 0, col: L.kind === 'gondola' ? 4 : 3, sort: 'up' });
  // cables: each span cut into pieces of at most 40, each hung at its own lowest point
  const A = L.anchors;
  for (const sd of [-1, 1]) for (let i = 0; i < A.length - 1; i++) {
    const n = Math.ceil((A[i + 1].ds - A[i].ds) / 40), len = (A[i + 1].ds - A[i].ds) / n;
    for (let j = 0; j < n; j++) {
      const d0 = A[i].ds + len * j, z0 = liftZ(A, d0 + 0.01), z1 = liftZ(A, d0 + len - 0.01), lo = Math.floor(Math.min(z0, z1));
      out.push({ m: cableSegModel(Math.round(len) + 1, Math.round(z0 - lo), Math.round(z1 - lo)), ds: d0 + len / 2, dl: sd * L.dl, rot: 0, col: 0, sort: 'up', hang: lo });
    }
  }
  return out;
}
// every car on a lift at time t: [{ s, lat, z (cable height), up }] relative to the lift's anchor
function liftCars(L, t, out) {
  const A = L.anchors, d0 = A[0].ds, tot = A[A.length - 1].ds - d0, n = Math.floor(tot / L.spacing);
  for (const sd of [-1, 1]) for (let j = 0; j < n; j++) {
    // sd -1: uphill (s falling), sd +1: downhill; the two cables carry the loop in step
    let u = (j * L.spacing + sd * t * L.speed) % tot; if (u < 0) u += tot;
    if (u < 10 || u > tot - 10) continue;                                   // inside the bullwheel house
    out.push({ ds: d0 + u, dl: sd * L.dl, z: liftZ(A, d0 + u), k: (j * 7 + (sd > 0 ? 3 : 0)) % L.nCar });
  }
  return out;
}
Object.assign(PROPS.lifttower, {
  name: 'Chairlift', what: 'a whole chairlift: bullwheel station at each end, towers 220 apart, two cables with sag and chairs running round the loop',
  role: ['landmark'], size: [44, 34, 23], token: 'Plift[@lat][:towers]',
  opts: { n: 3 },
  pieces(o) { return liftPieces(liftSpec('chair', (o && o.n) || 3)); },
  line(o) { return liftSpec('chair', (o && o.n) || 3); },
});
PROPS.gondola = {
  name: 'Gondola', what: 'a gondola line: bullwheel stations, tall cyan-banded towers 260 apart and cabins on the cables',
  role: ['landmark'], size: [44, 34, 23], token: 'Pgondola[@lat][:towers]',
  opts: { n: 3 },
  pieces(o) { return liftPieces(liftSpec('gondola', (o && o.n) || 3)); },
  line(o) { return liftSpec('gondola', (o && o.n) || 3); },
};
