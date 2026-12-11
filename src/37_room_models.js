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
def('parkflag', { N: 16, col: 0.8 }, () => vParkFlag(0xff7ab0, 0x7fd6e0));
def('parkflag2', { N: 16, col: 0.8 }, () => vParkFlag(0x7fd6e0, 0xffffff));
// a cornice lip of wind-packed snow
def('snowbank', { N: 16, col: 0, outline: 'soft' }, () => {
  const v = new Vox(20, 8, 6);
  v.ell(10, 4, 0, 10, 4, 6, (x, y, z) => z > 3 ? 0xffffff : 0xe8eff8);
  return v;
});
// wind crests: low curved ridges of wind-carved snow lying across the run, a blue-violet lee side.
// Non-solid, ridden straight over; the in-run texture of a wind-scoured ridge. 3 shapes
function vWindCrest(seed) {
  const L = 26 + ((hashf(seed, 1, 5) * 14) | 0), v = new Vox(L, 14, 4), ph = hashf(seed, 2, 5) * 6, A = 2.5 + hashf(seed, 3, 5) * 3;
  for (let x = 0; x < L; x++) {
    const t = x / (L - 1), yc = 7 + A * Math.sin(t * Math.PI * 1.3 + ph), h = Math.round(1 + 2.4 * Math.sin(t * Math.PI));
    for (let y = 0; y < 14; y++) {
      const d = y - yc; if (d < -3 || d > 2) continue;
      const z1 = Math.max(1, Math.round(h * (1 - Math.abs(d + 0.5) / 3.2)));
      for (let z = 0; z < z1; z++) v.set(x, y, z, d > 0.5 ? 0xc8c6ea : z === z1 - 1 ? 0xffffff : 0xeef0fa);
    }
  }
  return v;
}
for (let k = 0; k < 3; k++) def('windcrest' + k, { N: 24, col: 0, outline: 'soft', shadow: false }, () => vWindCrest(k + 1));
