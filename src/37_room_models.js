// ==== 37_room_models.js ====
// Models for course rooms (docs/course_method.md): the Glasswing glass wings, seracs, park flags and
// snowbanks. Ported from the mock-up layer (tools/mockup/layer.js). Placed by room dressing
// (47_rooms.js) or as props (Pwings, Pwingsbig, Pwingwall in 47_rooms.js).

// a glass wing: a curved fin of clear ice, leaning so its face reads from the top-down camera
function vWing(X, Y, Z, lean) {
  const v = new Vox(X, Y, Z);
  for (let z = 0; z < Z; z++) {
    const L = Math.round((X - 4) * Math.sin(Math.min(1, (z + 3) / (Z + 4)) * Math.PI) * (1 - z / (Z * 1.6))), x0 = Math.round(2 + z * 0.3);
    const y0 = Math.round(1 + z * lean);
    for (let x = x0; x < Math.min(X, x0 + L); x++) for (let y = y0; y < Math.min(Y, y0 + 3); y++) {
      const edge = x === x0 || x === x0 + L - 1 || z === Z - 1;
      const c = edge ? 0xf4ffff : hashf(x, z, 7) < 0.12 ? 0xffffff : (z / Z < 0.5 ? 0xa8e4f2 : 0xd0f4ff);
      v.set(x, y, z, c, (hashf(x, z, 9) < 0.3 || edge) ? 2 : 1);
    }
  }
  return v;
}
def('wing', { N: 48, col: 6, outline: 'soft' }, () => vWing(34, 30, 34, 0.8));
def('wingbig', { N: 64, col: 10, outline: 'soft' }, () => vWing(60, 46, 48, 0.85)); // 48 tall: the bake limit (test/props_bake.js)
def('serac', { N: 24, col: 7, outline: 'soft' }, () => {
  const v = new Vox(16, 16, 20);
  for (let k = 0; k < 5; k++) {
    const x = 1 + hashf(k, 1, 3) * 8 | 0, y = 1 + hashf(k, 2, 3) * 8 | 0, w = 5 + hashf(k, 3, 3) * 5 | 0, h = 8 + hashf(k, 4, 3) * 11 | 0;
    v.box(x, y, 0, Math.min(16, x + w), Math.min(16, y + w), h, (X, Y, Z) => Z === h - 1 ? 0xf4fbff : ((X + Z) % 5 === 0 ? 0x6fb8d8 : 0xa8dcec));
  }
  return v;
});
// park flags on a pole: rose over cyan (parkflag) or cyan over white (parkflag2)
function vParkFlag(a, b) {
  const v = new Vox(8, 2, 24);
  v.box(0, 0, 0, 1, 1, 24, 0x2a2a34);
  v.box(1, 0, 16, 8, 1, 23, (x, y, z) => (z > 19 ? a : b));
  return v;
}
def('parkflag', { N: 16, col: 0.8, knock: true }, () => vParkFlag(0xff7ab0, 0x7fd6e0));
def('parkflag2', { N: 16, col: 0.8, knock: true }, () => vParkFlag(0x7fd6e0, 0xffffff));
// a cornice lip of wind-packed snow
def('snowbank', { N: 16, col: 0, outline: 'soft' }, () => {
  const v = new Vox(20, 8, 6);
  v.ell(10, 4, 0, 10, 4, 6, (x, y, z) => z > 3 ? 0xffffff : 0xe8eff8);
  return v;
});
// wind-polished ice: flat glassy plates where the wind has scoured the snow down to ice, lying in the run.
// Non-solid, ridden straight over. (They replaced raised wind crests, which read as bones: Matt, 2026-12-11.)
function vIcePlate(seed) {
  const X = 30 + ((hashf(seed, 1, 5) * 14) | 0), Y = 18 + ((hashf(seed, 2, 5) * 8) | 0), v = new Vox(X, Y, 1), ph = hashf(seed, 3, 5) * 6;
  for (let x = 0; x < X; x++) for (let y = 0; y < Y; y++) {
    const dx = (x + 0.5 - X / 2) / (X / 2), dy = (y + 0.5 - Y / 2) / (Y / 2), an = Math.atan2(dy, dx);
    const R = 0.78 + 0.14 * Math.sin(an * 3 + ph) + 0.08 * Math.sin(an * 5 + ph * 2), d = Math.hypot(dx, dy);
    if (d > R) continue;
    const rim = d > R - 0.12, glint = ((x + y * 2 + seed) % 9) === 0 && d < R - 0.25;
    v.set(x, y, 0, rim ? 0xe4f6ff : glint ? 0xffffff : (hashf(x >> 2, y >> 2, seed) < 0.5 ? 0xa8daf0 : 0xbce6f6), 3);
  }
  return v;
}
for (let k = 0; k < 3; k++) def('iceplate' + k, { N: 24, col: 0, shadow: false, outline: false }, () => vIcePlate(k + 1));

// ---------- night light sources (Neon Couloir) ----------
// Every pool of light on the snow comes from something you can see. LIGHT_SRC (47_rooms.js) gives each of
// these its colour, the height of its lamp (the bloom) and the size of its pool.
const PALE = 0x30303c, STEEL = 0x484856;
// a lamp post with a lantern on an arm
function vLampPost(head) {
  const v = new Vox(8, 4, 26);
  v.box(0, 0, 0, 4, 4, 2, PALE);
  v.box(1, 1, 2, 3, 3, 23, STEEL);
  v.box(2, 1, 22, 7, 3, 23, STEEL);
  v.box(4, 0, 17, 8, 4, 22, (x, y, z) => (z === 21 ? PALE : head), 2);
  return v;
}
def('lamppost', { N: 16, col: 1.2 }, () => vLampPost(0xffd890));
def('lamppost_w', { N: 16, col: 1.2 }, () => vLampPost(0xf4f6ff));
def('lamppost_s', { N: 16, col: 1.2 }, () => vLampPost(0xffd2a0)); // the mill's lamps: a pale warm white (the mock), not orange sodium
// a stadium flood mast: a lattice mast with a bank of six lamps tipped toward the run
def('floodmast', { N: 24, col: 2 }, () => {
  const v = new Vox(14, 6, 46);
  v.box(4, 1, 0, 10, 5, 2, PALE);
  for (let z = 2; z < 38; z++) { v.set(5, 2, z, STEEL); v.set(8, 3, z, STEEL); if (z % 4 === 0) v.box(5, 2, z, 9, 4, z + 1, STEEL); }
  v.box(1, 1, 38, 13, 4, 39, STEEL);
  for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) v.box(1 + k * 4, 0, 39 + j * 3, 4 + k * 4, 3, 41 + j * 3, (x, y, z) => (y === 0 ? 0xfffff4 : PALE), 2);
  return v;
});
// a neon sign on two posts: a dark board with a tube outline and a chevron, in one colour
function vNeon(c) {
  const v = new Vox(28, 3, 22);
  v.box(2, 1, 0, 4, 3, 12, STEEL); v.box(24, 1, 0, 26, 3, 12, STEEL);
  v.box(0, 1, 10, 28, 3, 22, 0x1c1a2a);
  for (let x = 0; x < 28; x++) { v.set(x, 0, 10, c, 2); v.set(x, 0, 21, c, 2); }
  for (let z = 10; z < 22; z++) { v.set(0, 0, z, c, 2); v.set(27, 0, z, c, 2); }
  for (let k = 0; k < 5; k++) { v.set(10 + k, 0, 13 + k, c, 2); v.set(18 - k, 0, 13 + k, c, 2); } // a down chevron
  return v;
}
def('neon_m', { N: 24, col: 1.5 }, () => vNeon(0xff5ad0));
def('neon_c', { N: 24, col: 1.5 }, () => vNeon(0x5ae8ff));
def('neon_v', { N: 24, col: 1.5 }, () => vNeon(0xb080ff));
def('neon_a', { N: 24, col: 1.5 }, () => vNeon(0xffc060));
// a beacon pole: a striped stake with a lamp on top (pylons, crevasses)
function vBeacon(c) {
  const v = new Vox(4, 4, 18);
  v.box(1, 1, 0, 3, 3, 14, (x, y, z) => ((z >> 2) & 1 ? 0xf4f4f8 : 0xff5a3c));
  v.box(0, 0, 14, 4, 4, 18, c, 2);
  return v;
}
def('beacon_r', { N: 8, col: 0.8, knock: true }, () => vBeacon(0xff4a3a));
def('beacon_t', { N: 8, col: 0.8, knock: true }, () => vBeacon(0x40f0d8));
// a serac lit from inside: cyan-white ice with a glowing core
def('seracglow', { N: 24, col: 7, outline: 'soft' }, () => {
  const v = new Vox(16, 16, 20);
  for (let k = 0; k < 5; k++) {
    const x = 1 + hashf(k, 5, 3) * 8 | 0, y = 1 + hashf(k, 6, 3) * 8 | 0, w = 5 + hashf(k, 7, 3) * 5 | 0, h = 8 + hashf(k, 8, 3) * 11 | 0;
    v.box(x, y, 0, Math.min(16, x + w), Math.min(16, y + w), h, (X, Y, Z) => Z === h - 1 ? 0xf4ffff : ((X + Z) % 4 === 0 ? 0x8ff4ff : 0x5ad0f0), 2);
  }
  return v;
});

// a shed with a flat, rideable roof (First Tracks' village rooftop line). Matt's readability rule: only
// rideable roofs are flat, with a cyan border and lemon arrows pointing downhill; every other house is pitched
function vRoofShed(L, W, wall, wall2) {
  const v = new Vox(L, W, 10);
  v.box(1, 1, 0, L - 1, W - 1, 8, (x, y, z) => (z === 0 ? 0x4a3428 : (x % 6 === 0 ? wall2 : wall)));
  v.box(6, 0, 1, 10, 1, 6, 0x3a2a22); // a door
  v.box(0, 0, 8, L, W, 10, (x, y, z) => {
    if (x === 0 || x === L - 1 || y === 0 || y === W - 1) return 0x4fd8ff;
    if (z === 9) { const cx = x % 9, cy = Math.abs(y - W / 2); if (cx >= 2 && cx <= 6 && Math.abs(cx - 2 - cy * 0.5) < 1) return 0xffe14d; return 0xf6f8fc; }
    return 0xdfe6ee;
  }, 3);
  return v;
}
def('roofshed', { N: 32, col: 9, outline: 'soft' }, () => vRoofShed(28, 20, 0x8a5e3e, 0x6a4a34));
def('roofshed2', { N: 32, col: 9, outline: 'soft' }, () => vRoofShed(38, 18, 0x8a3a34, 0x6a2a26)); // a longer red barn
def('roofshed3', { N: 48, col: 14, outline: 'soft' }, () => vRoofShed(44, 34, 0x7a5236, 0x5a3a26)); // a big mill shed (Mill Row roof line)

// ---------- grown village (First Tracks, 47_rooms.js villageGrow) ----------
// The rooftop line: flat-roofed chalets, the only flat roofs in the village, so a white top with a thick cyan
// border and lemon arrows (pointing downhill, +x) always means "you can ride this". Hazard band at the base.
// No chimney: the roof line's rail runs just above the roof (z 17), and nothing on the roof may stand taller.
function vChaletTop(L, W, wall, wall2, seed, n) {
  const v = new Vox(L, W, 16);
  v.box(0, 0, 0, L, W, 14, (x, y, z) => z < 2 ? (((x + y) >> 2) % 2 ? PR_TANG : PR_INK) : (x === 0 || x === L - 1 || y === 0 || y === W - 1) && z % 4 === 1 ? 0xf4f8fc : z % 2 ? wall : wall2);
  for (let x = 5; x < L - 4; x += 9) for (const y of [0, W - 1]) v.box(x, y, 6, x + 4, y + 1, 10, n ? 0xffe14d : 0x3a5a8a, n ? 2 : 1);
  v.box(0, 0, 14, L, W, 15, (x, y) => x === 0 || x === L - 1 || y === 0 || y === W - 1 ? PR_CYAN : 0xf4f8fc);
  for (let x = 0; x < L; x++) for (let y = 0; y < W; y++) {
    const edge = x < 2 || x > L - 3 || y < 2 || y > W - 3, m = Math.abs(y - (W - 1) / 2);
    const chev = !edge && ((x + m * 0.8 + 40) % 12) < 3 && m < W / 2 - 4;
    if (edge) v.set(x, y, 15, PR_CYAN, 2); else if (chev) v.set(x, y, 15, PR_LEMON, 2); else v.set(x, y, 15, hashf(x, y, seed) < 0.6 ? 0xf7fbff : 0xf4f8fc);
  }
  return v;
}
def('vh_roof', { N: 48, col: [22, 15], outline: 'soft', night: true }, (n) => vChaletTop(44, 30, 0x8a5a3a, 0x9a6a44, 61, n));
def('vh_roof2', { N: 48, col: [18, 14], outline: 'soft', night: true }, (n) => vChaletTop(36, 28, 0x5a6a7a, 0x6a7a8a, 62, n));
// snow ramp up onto the first roof, red chevrons at the lip. 40 x 20 x 15
def('vh_roofkick', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(40, 20, 15);
  for (let x = 0; x < 40; x++) { const h = Math.round(1 + x * 13 / 39); v.box(x, 0, 0, x + 1, 20, h, (xx, y, z) => z === h - 1 && x > 28 && ((Math.abs(y - 9.5) * 0.5 + x) | 0) % 5 < 2 ? 0xff3048 : z === h - 1 ? 0xf7fbff : 0xe2eaf4, 1); }
  return v;
});
// plank bridge roof to roof over a street, lemon stripe down the middle, cyan edges. 34 x 12 x 3, hung at roof height
def('vh_plank', { N: 32, col: 0 }, () => {
  const v = new Vox(34, 12, 3);
  v.box(0, 1, 0, 34, 11, 2, (x, y) => (y === 5 || y === 6) ? PR_LEMON : x % 3 === 0 ? PR_WOODD : PR_WOOD2);
  v.box(0, 0, 1, 34, 1, 3, PR_CYAN); v.box(0, 11, 1, 34, 12, 3, PR_CYAN);
  return v;
});
// every other house is pitched: each era and each builder its own style
const VH = (name, col, o) => def(name, { N: 96, col, night: true }, (n) => vHouse(Object.assign({ trim: 0xf2efe6, door: 0x5a3a26, snow: 0.92 }, o), n));
VH('vh_stone', [14, 9], { w: 26, d: 16, wallH: 8, roof: 'gable', wall: 0x8a8a90, brick: 1, roofC: 0x4a3a38, tiles: 1, chimney: 1, seed: 41 });
VH('vh_stone2', [10, 8], { w: 18, d: 14, wallH: 7, roof: 'gable', wall: 0x9a948c, brick: 1, roofC: 0x5a3a30, tiles: 1, seed: 42 });
VH('vh_chapel', [18, 10], { w: 34, d: 18, wallH: 12, floors: 1, roof: 'gable', wall: 0xe8e2d4, band: 1, trim: 0x6a4a30, roofC: 0x3a3a48, tiles: 1, seed: 43 });
VH('vh_chalet', [13, 10], { w: 24, d: 18, wallH: 11, roof: 'hip', wall: 0x8a5a34, timber: 0x4a2e1c, shutter: 0x2e6a4a, roofC: 0x3a3a42, band: 1, seed: 44 });
VH('vh_chalet2', [15, 11], { w: 28, d: 20, wallH: 11, roof: 'gable', wall: 0x9a6a3c, timber: 0x4a2e1c, shutter: 0xa8342c, roofC: 0x2e2e36, band: 1, chimney: 1, seed: 45 });
VH('vh_barn', [15, 11], { w: 28, d: 20, wallH: 8, floors: 1, roof: 'gable', wall: 0x8a2c24, timber: 0xf2efe6, roofC: 0x4a4a52, seed: 46 });
VH('vh_modern', [12, 9], { w: 22, d: 16, wallH: 10, roof: 'hip', wall: 0xe8ecf0, glass: 0x4a6a8a, roofC: 0x3a3a48, band: 1, trim: 0x2a2a34, seed: 47 });
VH('vh_modern2', [10, 8], { w: 18, d: 14, wallH: 7, roof: 'gable', wall: 0x5a6a7a, glass: 0x8ab8d8, roofC: 0x3a3a48, seed: 48 });

// ---------- glass wing ramps (Glasswing, 47_rooms.js roomWings) ----------
// A kicker you ride up at an angle: a glass quarter-pipe face (its shape is the kicker profile, so the
// picture is the ground you ride), cyan chevrons up the face, a white lip, and a glass wing blade standing at
// its outer end (fins -1: at y 0, 1: at y W-1, 2: both, the giant final launch). Lemon foot on the blades.
function vWingRamp(k, fins, FH) {
  // the blades lean far out (like the wings at the crest) so their glass face reads from above: M voxels of room
  // each side keeps the ramp centred in the model
  const L = k.L, M = Math.round(FH * 0.8) + 3, W = k.W, cy = (W - 1) / 2, X = Math.round((L + 2) * 1.6), D = (X - L - 2) >> 1, v = new Vox(X, W + 2 * M, Math.max(k.H + 4, FH));
  for (let x = 0; x < L; x++) {
    const h = Math.max(1, Math.round(kickProfile(x + 1, k)));
    for (let y = 0; y < W; y++) v.box(x + D, y + M, 0, x + D + 1, y + M + 1, h, (xx, yy, z) => {
      if (y < 2 || y > W - 3) return 0xe8fbff;
      if (z === h - 1 && x >= L - 2) return 0xffffff;
      if (z === h - 1 && ((x + Math.abs(y - cy) * 0.7) % 14) < 3 && x > 4) return PR_CYAN;
      if (z === h - 1 && hashf(x, y, 77) < 0.05) return 0xffffff;
      return z < h * 0.5 ? 0x9adcf0 : 0xc8f0ff;
    });
  }
  // (the blades are 1.6 times the ramp's length, so the ramp sits D in from the model's ends)
  // the blades: a wing's outline (wide in the middle, swept to a point at the top), standing on the ramp's outer
  // edge and leaning out over the snow: lemon foot, cyan chevrons up the face, white edges
  for (const side of fins === 2 ? [-1, 1] : [fins]) for (let z = 0; z < FH; z++) {
    const Lz = Math.round((X - 4) * Math.sin(Math.min(1, (z + 3) / (FH + 4)) * Math.PI) * (1 - z / (FH * 1.6))), x0 = Math.round(2 + z * 0.3);
    const yb = side < 0 ? M - Math.round(z * 0.8) : M + W - 3 + Math.round(z * 0.8);
    for (let x = x0; x < Math.min(X, x0 + Lz); x++) for (let y = Math.max(0, yb); y < Math.min(W + 2 * M, yb + 3); y++) {
      const edge = x === x0 || x === x0 + Lz - 1 || z === FH - 1, chev = ((x + z * 0.9) % 12) < 2.5 && z > 2;
      const c = z < 2 ? PR_LEMON : edge ? 0xf4ffff : chev ? PR_CYAN : hashf(x, z, 71) < 0.1 ? 0xffffff : z < FH * 0.5 ? 0xa8e4f2 : 0xd0f4ff;
      v.set(x, y, z, c, (edge || chev || z < 2) ? 2 : 1);
    }
  }
  return v;
}

// ---------- Couloir: lantern strings (Lantern Switchbacks) and neon gantries (the Trident) ----------
// a span of string lights, hung across the run (12 long, drawn along x). Visual only: the light is a pool
def('lstring', { N: 32, col: 0, night: true }, () => {
  const v = new Vox(12, 2, 3);
  for (let x = 0; x < 12; x++) v.set(x, 0, 2, 0x2a2026);
  for (const x of [2, 8]) v.box(x, 0, 0, x + 2, 2, 2, 0xffb347, 2);
  return v;
});
// the post at each end of a string: dark timber, three warm lanterns
def('lanternpost', { N: 16, col: 1.5, night: true }, (n) => {
  const v = new Vox(5, 5, 30);
  v.box(2, 2, 0, 3, 3, 28, 0x3a2a22);
  for (const z of [27, 19, 11]) v.box(1, 1, z - 2, 4, 4, z, 0xffa83a, n ? 2 : 1);
  return v;
});
// a neon gantry beam over a lane, in pieces 40 long: dark truss, bulbs of the lane's colour underneath
const vGantry = (col) => { const v = new Vox(40, 4, 6); v.box(0, 0, 3, 40, 4, 6, (x) => (x % 4 === 0) ? 0x2a2a34 : 0x3a3a48); for (let x = 2; x < 40; x += 6) v.box(x, 1, 0, x + 3, 3, 3, col, 2); return v; };
def('gantry_m', { N: 48, col: 0 }, () => vGantry(0xff3fa4));
def('gantry_a', { N: 48, col: 0 }, () => vGantry(0xffb347));
def('gantry_v', { N: 48, col: 0 }, () => vGantry(0xa070ff));
// its legs: steel, a hazard band at the base (a built solid), cyan cap under the beam
def('gantrypost', { N: 16, col: 2.5 }, () => {
  const v = new Vox(5, 5, 40);
  v.box(1, 1, 0, 4, 4, 38, (x, y, z) => z < 3 ? ((z + x) % 2 ? PR_TANG : PR_INK) : z % 6 === 0 ? PR_STEEL2 : PR_STEEL);
  v.box(0, 0, 38, 5, 5, 40, PR_CYAN, 2);
  return v;
});

// ---------- Couloir: the Ore Line (a mine room, original design) ----------
// a mine portal in a rock face: dark adit under a timber frame (posts, cap, lemon-and-ink striped lintel),
// a hazard lamp each side. Opening faces +x (turned toward the run). 30 x 44 x 26
def('mine_portal', { N: 48, col: [12, 20], outline: 'soft', night: true }, (n) => {
  const v = new Vox(30, 44, 26);
  v.ell(10, 22, 0, 14, 22, 24, (x, y, z) => hashf(x, y * 3 + z, 81) < 0.3 ? 0x4a4e5e : hashf(x, z, 82) < 0.5 ? 0x5a5e70 : 0x3e4252);
  v.cut(14, 14, 0, 30, 30, 15);                                                            // the adit
  v.box(14, 15, 0, 20, 29, 14, 0x0a0a10);                                                  // dark inside
  for (const y of [13, 29]) v.box(20, y, 0, 23, y + 2, 16, 0x5a3a24);                      // posts
  v.box(20, 12, 15, 23, 32, 18, (x, y) => ((y >> 1) % 2 ? PR_LEMON : PR_INK));             // striped cap
  for (const y of [9, 34]) { v.box(21, y, 0, 22, y + 1, 12, PR_STEEL); v.box(20, y - 1, 12, 23, y + 2, 14, n ? 0xffb030 : 0xd08a30, 2); }
  return v.snow(0.5, 83);
});
// the headframe over the shaft: two raking timber legs and a tall braced tower, a sheave wheel on top, a lamp. 36 x 26 x 48
def('headframe', { N: 64, col: [12, 12], outline: 'soft', night: true }, (n) => {
  const v = new Vox(36, 26, 48);
  v.box(0, 0, 0, 22, 26, 3, (x, y) => ((x + y) >> 2) % 2 ? PR_TANG : PR_INK);             // collar, banded
  for (const [x, y] of [[3, 3], [3, 22], [18, 3], [18, 22]]) v.box(x, y, 3, x + 2, y + 2, 44, 0x5a3a24);
  for (let z = 6; z < 44; z += 7) { v.box(3, 3, z, 20, 5, z + 1, 0x6a4a2c); v.box(3, 21, z, 20, 23, z + 1, 0x6a4a2c); v.box(3, 3, z, 5, 23, z + 1, 0x6a4a2c); v.box(18, 3, z, 20, 23, z + 1, 0x6a4a2c); }
  for (let k = 0; k < 40; k++) { const t = k / 39; v.box(Math.round(34 - t * 15), 6, Math.round(t * 42), Math.round(36 - t * 15), 8, Math.round(t * 42) + 2, 0x4a2e1c); v.box(Math.round(34 - t * 15), 18, Math.round(t * 42), Math.round(36 - t * 15), 20, Math.round(t * 42) + 2, 0x4a2e1c); }
  v.box(2, 2, 44, 22, 24, 45, PR_STEEL);
  for (let a = 0; a < 40; a++) { const t = a / 40 * TAU; v.set(11 + Math.round(Math.cos(t) * 5), 12, 45 + Math.round(1.5 + Math.sin(t) * 1.4), PR_STEEL2); }
  v.box(9, 11, 45, 13, 14, 48, PR_LEMON);
  v.box(10, 0, 30, 13, 3, 33, n ? 0xffc060 : 0xd0a050, 2);
  return v;
});
// an ore cart: a riveted steel tub heaped with ore, on four wheels, a lemon buffer. 16 x 10 x 10
def('orecart', { N: 32, col: [8, 6], outline: 'soft' }, () => {
  const v = new Vox(16, 10, 10);
  for (const x of [3, 12]) for (const y of [0, 9]) v.box(x - 1, y, 0, x + 2, y + 1, 3, PR_INK);
  v.box(1, 1, 2, 15, 9, 3, PR_STEEL);
  v.box(1, 1, 3, 15, 9, 8, (x, y, z) => z === 7 && (x === 1 || x === 14 || y === 1 || y === 8) ? 0x8a3a2a : (x + z) % 4 === 0 ? 0x6a2a24 : 0x9a4a30);
  v.ell(8, 5, 7, 6, 3.5, 3, (x, y, z) => hashf(x, y * 3 + z, 84) < 0.25 ? 0xc87a3a : 0x3a3440);
  v.box(0, 3, 3, 1, 7, 5, PR_LEMON); v.box(15, 3, 3, 16, 7, 5, PR_LEMON);
  return v.snow(0.25, 85);
});
// a 12-long piece of ore track: sleepers every 6 under two continuous steel rails. 12 x 24 x 3 (x along the track)
def('oretrack', { N: 32, col: 0, shadow: false, outline: false }, () => {
  const v = new Vox(12, 24, 3);
  for (const x of [1, 7]) v.box(x, 1, 0, x + 3, 23, 1, (xx, y) => hashf(xx, y, 86) < 0.3 ? 0x3a2a1e : 0x4a3424);
  for (const y of [5, 17]) { v.box(0, y, 1, 12, y + 2, 2, PR_STEEL); v.box(0, y, 2, 12, y + 2, 3, 0xb8c4d4); }
  return v;
});
// a timber trestle bent under a raised stretch of ore track: two legs and a cross brace. 4 x 26 x 14
def('oretrestle', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(4, 26, 14);
  for (const y of [3, 21]) v.box(1, y, 0, 3, y + 2, 14, 0x5a3a24);
  v.line(1, 3, 1, 2, 22, 12, 0x4a2e1c); v.line(1, 22, 1, 2, 3, 12, 0x4a2e1c);
  v.box(0, 1, 12, 4, 25, 14, 0x6a4a2c);
  return v;
});
// the ore bin (tipple): a timber hopper on legs with a chute, lit; stands beside the run. 30 x 26 x 34
def('orebin', { N: 48, col: [12, 12], outline: 'soft', night: true }, (n) => {
  const v = new Vox(30, 26, 34);
  for (const [x, y] of [[2, 2], [2, 22], [24, 2], [24, 22]]) v.box(x, y, 0, x + 2, y + 2, 18, (xx, yy, z) => z < 3 ? ((z + xx) % 2 ? PR_TANG : PR_INK) : 0x5a3a24);
  for (let z = 18; z < 32; z++) { const i = Math.round((32 - z) * 0.35); v.box(i, i, z, 30 - i, 26 - i, z + 1, (x, y) => x === i || y === i || x === 29 - i || y === 25 - i ? (z % 3 ? 0x7a5236 : 0x5a3a24) : -1); }
  v.box(4, 4, 30, 26, 22, 32, (x, y) => hashf(x, y, 87) < 0.3 ? 0xc87a3a : 0x3a3440);
  v.line(28, 13, 18, 30, 13, 10, PR_STEEL2); v.line(28, 12, 18, 30, 12, 10, PR_STEEL2);
  v.box(12, 0, 24, 18, 1, 28, n ? 0xffc060 : 0x5a5a60, n ? 2 : 1);
  return v.snow(0.4, 88);
});
// a spoil heap: dark crushed rock with rusty streaks under a skin of snow, scatter beside the tracks. 22 x 16 x 7
def('spoilheap', { N: 24, col: 0, outline: 'soft', shadow: false }, () => {
  const v = new Vox(22, 16, 7);
  v.ell(11, 8, 0, 10.5, 7.5, 6.5, (x, y, z) => z > 4 && hashf(x, y, 89) < 0.6 ? 0xeef2fa : hashf(x, y * 2 + z, 90) < 0.2 ? 0xa85a2a : 0x3a3646);
  return v;
});
