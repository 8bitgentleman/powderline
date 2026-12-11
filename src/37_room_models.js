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
// wind crests: low curved ridges of wind-carved snow lying across the run, a blue-violet lee side.
// Non-solid, ridden straight over; the in-run texture of a wind-scoured ridge. 3 shapes
function vWindCrest(seed) {
  const L = 44 + ((hashf(seed, 1, 5) * 22) | 0), v = new Vox(L, 14, 4), ph = hashf(seed, 2, 5) * 6, A = 2.5 + hashf(seed, 3, 5) * 3;
  for (let x = 0; x < L; x++) {
    const t = x / (L - 1), yc = 7 + A * Math.sin(t * Math.PI * 1.1 + ph), h = Math.round(1 + 2 * Math.sin(t * Math.PI));
    for (let y = 0; y < 14; y++) {
      const d = y - yc; if (d < -4 || d > 3) continue;
      const z1 = Math.max(1, Math.round(h * (1 - Math.abs(d + 0.5) / 3.2)));
      for (let z = 0; z < z1; z++) v.set(x, y, z, d > 0.5 ? 0xd4d2f0 : z === z1 - 1 ? 0xffffff : 0xeef0fa);
    }
  }
  return v;
}
for (let k = 0; k < 3; k++) def('windcrest' + k, { N: 24, col: 0, outline: 'soft', shadow: false }, () => vWindCrest(k + 1));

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
def('lamppost_s', { N: 16, col: 1.2 }, () => vLampPost(0xffb048)); // sodium, the mill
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
