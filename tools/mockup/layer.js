// Throwaway room-layer prototype for mockups (not game code). Uses window.SHOT.
(function () {
const SH = window.SHOT, ROOMS = SH.rooms || [];
const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const roomAt = s => { let r = null; for (const q of ROOMS) if (s >= q.s0) r = q; return r; };
// ---------- mockup models ----------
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
def('mk_wing', { N: 48, col: 6, outline: 'soft' }, () => vWing(34, 30, 34, 0.8));
def('mk_wingbig', { N: 64, col: 10, outline: 'soft' }, () => vWing(60, 56, 60, 0.85));
def('mk_serac', { N: 24, col: 7, outline: 'soft' }, () => {
  const v = new Vox(16, 16, 20);
  for (let k = 0; k < 5; k++) {
    const x = 1 + hashf(k, 1, 3) * 8 | 0, y = 1 + hashf(k, 2, 3) * 8 | 0, w = 5 + hashf(k, 3, 3) * 5 | 0, h = 8 + hashf(k, 4, 3) * 11 | 0;
    v.box(x, y, 0, Math.min(16, x + w), Math.min(16, y + w), h, (X, Y, Z) => Z === h - 1 ? 0xf4fbff : ((X + Z) % 5 === 0 ? 0x6fb8d8 : 0xa8dcec));
  }
  return v;
});
def('mk_lanternpost', { N: 16, col: 1.5, night: true }, (n) => {
  const v = new Vox(5, 5, 30);
  v.box(2, 2, 0, 3, 3, 28, 0x3a2a22);
  for (const z of [27, 19, 11]) v.box(1, 1, z - 2, 4, 4, z, 0xffa83a, n ? 2 : 1);
  return v;
});
def('mk_lstring', { N: 32, col: 0 }, () => {
  const v = new Vox(12, 2, 3);
  for (let x = 0; x < 12; x++) v.set(x, 0, 2, 0x2a2026);
  for (const x of [2, 8]) { v.box(x, 0, 0, x + 2, 2, 2, 0xffb347, 2); }
  return v;
});
def('mk_gantry', { N: 48, col: 0 }, () => {
  const v = new Vox(40, 4, 6);
  v.box(0, 0, 3, 40, 4, 6, (x, y, z) => (x % 4 === 0) ? 0x2a2a34 : 0x3a3a48);
  for (let x = 2; x < 40; x += 6) v.box(x, 1, 0, x + 3, 3, 3, SH.gantryCol || 0xff3fa4, 2);
  return v;
});
def('mk_floodmast', { N: 16, col: 2, night: true }, () => {
  const v = new Vox(9, 9, 44);
  v.box(4, 4, 0, 5, 5, 40, 0x4a4a58);
  v.box(1, 3, 40, 8, 6, 44, (x, y, z) => z === 43 ? 0x2a2a34 : 0xfaffff, 2);
  return v;
});
def('mk_neonsign', { N: 32, col: 3, night: true }, () => {
  const v = new Vox(28, 4, 26);
  v.box(13, 1, 0, 15, 3, 14, 0x2a2a34);
  v.box(0, 0, 14, 28, 4, 26, (x, y, z) => (x === 0 || x === 27 || z === 14 || z === 25) ? 0xff3fa4 : ((x * 3 + z * 5) % 11 < 3 ? 0xffd23f : 0x9a6bff), 2);
  return v;
});
def('mk_snowbank', { N: 16, col: 0, outline: 'soft' }, () => {
  const v = new Vox(20, 8, 6);
  v.ell(10, 4, 0, 10, 4, 6, (x, y, z) => z > 3 ? 0xffffff : 0xe8eff8);
  return v;
});
def('mk_flag', { N: 16, col: 0.8 }, () => {
  const v = new Vox(8, 2, 24);
  v.box(0, 0, 0, 1, 1, 24, 0x2a2a34);
  v.box(1, 0, 16, 8, 1, 23, (x, y, z) => (z > 19 ? (SH.flagA || 0x6b3df0) : (SH.flagB || 0xffd23f)));
  return v;
});

// ---------- log-yard trick park (crazy limit) ----------
const BARK = (x, y, z) => hashf(x, y * 3 + z, 41) < 0.25 ? 0x5a3c27 : PR_WOODD;
function logY(v, x, y0, y1, z, r, c) { for (let y = y0; y < y1; y++) for (let zz = Math.floor(z - r); zz <= Math.ceil(z + r); zz++) for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) { const dx = xx + 0.5 - x, dz = zz + 0.5 - z; if (dx * dx + dz * dz <= r * r) v.set(xx, y, zz, typeof c === 'function' ? c(xx, y, zz) : c); } }
// log crib: log-cabin square, a plank deck on top you can ride (cyan lip). 40 x 40 x 20
def('mk_crib', { N: 32, col: [19, 19], outline: 'soft' }, () => {
  const v = new Vox(40, 40, 21);
  for (let k = 0; k < 5; k++) { const z = 2 + k * 3.5; if (k % 2 === 0) { prLogX(v, 0, 40, 3, z, 2, BARK); prLogX(v, 0, 40, 36.5, z, 2, BARK); } else { logY(v, 3, 0, 40, z, 2, BARK); logY(v, 36.5, 0, 40, z, 2, BARK); } }
  v.box(1, 1, 17, 39, 39, 19, (x, y) => (x + y * 7) % 9 === 0 ? PR_WOOD : PR_WOOD2);
  v.box(1, 1, 19, 39, 39, 20, (x, y) => x < 2 || x > 37 || y < 2 || y > 37 ? PR_CYAN : 0xf4f8fc);
  v.box(0, 0, 0, 40, 40, 1, (x, y) => ((x + y) >> 2) % 2 ? PR_TANG : PR_INK);
  return v.snow(0.3, 51);
});
// log ramp: logs laid across, rising to a lip with signal-red chevrons. 46 x 24 x 16
def('mk_logramp', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(46, 24, 17);
  for (let i = 0; i < 11; i++) { const x = 2 + i * 4, z = 1.5 + i * 1.3; logY(v, x, 0, 24, z, 2.2, (xx, y, zz) => y === 0 || y === 23 ? 0xd9b27c : BARK(xx, y, zz)); if (z > 4) v.box(x - 1, 2, 0, x + 1, 22, Math.floor(z - 1), PR_WOODD); }
  // chevrons on the top of the last three logs
  for (let y = 2; y < 22; y++) for (const x of [34, 38, 42]) { const m = Math.abs(y - 11.5); const xx = Math.round(x - 2 + m * 0.35); v.set(xx, y, Math.floor(1.5 + ((x - 2) / 4) * 1.3 + 2.2), 0xff3048, 3); v.set(xx + 1, y, Math.floor(1.5 + ((x - 2) / 4) * 1.3 + 2.2), 0xff3048, 3); }
  return v.snow(0.25, 52);
});
// peeled log rail on X trestles, lemon end caps. 84 x 8 x 10
def('mk_lograil', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(84, 8, 10);
  for (let x = 6; x < 84; x += 24) { v.line(x - 3, 0, 0, x + 3, 7, 7, PR_WOODD); v.line(x + 3, 0, 0, x - 3, 7, 7, PR_WOODD); }
  prLogX(v, 0, 84, 4, 7.5, 1.9, (x, y, z) => x < 3 || x > 80 ? PR_LEMON : z > 8 ? 0xf0d8a8 : (x % 9 === 0 ? 0xc89a60 : 0xe2bf88));
  return v;
});
// flat-roof shed: hazard band at the base, rideable snowy roof with a cyan lip. 58 x 32 x 16
def('mk_shed', { N: 48, col: [29, 16], outline: 'soft', night: true }, (n) => {
  const v = new Vox(58, 32, 16);
  v.box(0, 0, 0, 58, 32, 14, (x, y, z) => z < 2 ? (((x + y) >> 2) % 2 ? PR_TANG : PR_INK) : z % 3 === 0 ? PR_WOODD : PR_WOOD);
  for (let x = 6; x < 54; x += 9) for (const y of [0, 31]) v.box(x, y, 6, x + 4, y + 1, 10, n ? 0xffe14d : 0x2a2a34, n ? 2 : 1);
  v.cut(0, 10, 2, 1, 22, 11); v.cut(57, 10, 2, 58, 22, 11); // drive-through doors at both ends
  v.box(0, 0, 14, 58, 32, 15, (x, y) => x === 0 || x === 57 || y === 0 || y === 31 ? PR_CYAN : 0xf4f8fc);
  v.box(1, 1, 15, 57, 31, 16, (x, y) => hashf(x, y, 53) < 0.55 ? 0xf7fbff : -1);
  return v;
});
// conveyor: steel frame, dark belt with lemon cleats, from the snow up to shed-roof height. 76 x 12 x 18
def('mk_conveyor', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(76, 12, 19);
  for (let x = 0; x < 76; x++) { const z = Math.round(1 + x * 14 / 75); v.box(x, 1, z, x + 1, 11, z + 1, (xx, y) => y === 1 || y === 10 ? PR_STEEL2 : xx % 5 === 0 ? PR_LEMON : 0x24242c); v.set(x, 0, z + 1, PR_STEEL); v.set(x, 11, z + 1, PR_STEEL); if (x % 15 === 10) { v.box(x, 1, 0, x + 1, 2, z, PR_STEEL); v.box(x, 10, 0, x + 1, 11, z, PR_STEEL); } }
  v.box(0, 0, 0, 3, 12, 3, PR_LEMON); return v;
});
// log loader crane: braced mast, tangerine boom over the run, grapple with a log. 74 x 14 x 54
def('mk_crane', { N: 48, col: 4, outline: 'soft' }, () => {
  const v = new Vox(74, 14, 54);
  v.box(0, 0, 0, 12, 14, 4, PR_INK);
  for (let z = 4; z < 48; z++) { v.set(4, 5, z, PR_STEEL); v.set(8, 5, z, PR_STEEL); v.set(4, 9, z, PR_STEEL); v.set(8, 9, z, PR_STEEL); if (z % 6 === 0) v.box(4, 5, z, 9, 10, z + 1, PR_STEEL2); }
  v.box(2, 4, 48, 74, 10, 51, (x) => (x >> 2) % 2 ? PR_TANG : PR_INK);
  v.box(0, 3, 46, 8, 11, 53, PR_INK);
  v.box(68, 6, 22, 69, 8, 48, 0x2a2a34);
  v.box(64, 3, 19, 73, 11, 22, PR_STEEL);
  prLogX(v, 52, 74, 7, 16, 2.6, (x) => x === 52 || x === 73 ? 0xd9b27c : PR_WOODD);
  return v.snow(0.3, 54);
});
// log truck: tangerine cab, stake bed loaded with logs. 66 x 18 x 20
def('mk_truck', { N: 48, col: [33, 9], outline: 'soft' }, () => {
  const v = new Vox(66, 18, 20);
  for (const x of [8, 40, 52]) for (const y of [1, 15]) v.box(x - 3, y - 1, 0, x + 3, y + 1, 5, PR_INK);
  v.box(0, 1, 4, 66, 17, 6, PR_STEEL);
  v.box(0, 1, 6, 15, 17, 16, (x, y, z) => z > 12 && x > 2 && x < 13 ? 0x88c8e8 : z < 8 ? PR_INK : PR_TANG);
  for (let x = 18; x < 66; x += 12) for (const y of [1, 16]) v.box(x, y, 6, x + 1, y + 1, 18, PR_STEEL2);
  for (const [y, z] of [[4, 8], [8, 8], [12, 8], [6, 11.5], [10, 11.5], [8, 15]]) prLogX(v, 17, 66, y, z, 2, (x) => x === 17 || x === 65 ? 0xd9b27c : BARK(x, y, z));
  return v.snow(0.4, 55);
});
// log deck: a huge pyramid of logs, cut ends to the run, ridden as a mound. 66 x 42 x 20
def('mk_logdeck', { N: 32, col: [32, 19], outline: 'soft' }, () => {
  const v = new Vox(66, 42, 21);
  for (let row = 0; row < 6; row++) { const n = 9 - row; for (let k = 0; k < n; k++) prLogX(v, row * 2, 66 - row * 2, 4 + row * 2.2 + k * 4.4, 2.3 + row * 3.4, 2.2, (x, y, z) => x === row * 2 || x === 65 - row * 2 ? ((x + y + z) % 4 ? 0xd9b27c : 0xc0905a) : BARK(x, y, z)); }
  return v.snow(0.55, 56);
});
// log bridge: two big logs and a plank deck on cribs, spanning a line below. 110 x 16 x 20
def('mk_logbridge', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(110, 16, 20);
  for (const x0 of [0, 96]) for (let k = 0; k < 5; k++) { const z = 1.5 + k * 3.4; if (k % 2 === 0) { prLogX(v, x0, x0 + 14, 2, z, 1.8, BARK); prLogX(v, x0, x0 + 14, 13.5, z, 1.8, BARK); } else { logY(v, x0 + 2, 0, 16, z, 1.8, BARK); logY(v, x0 + 12, 0, 16, z, 1.8, BARK); } }
  prLogX(v, 0, 110, 3.5, 17, 2.2, BARK); prLogX(v, 0, 110, 12, 17, 2.2, BARK);
  v.box(0, 4, 17, 110, 12, 19, (x) => x % 4 === 0 ? PR_WOODD : PR_WOOD2);
  v.box(0, 4, 19, 110, 12, 20, (x, y) => y === 4 || y === 11 ? PR_CYAN : hashf(x, y, 57) < 0.6 ? 0xf7fbff : -1);
  return v;
});
// chevron board: the gap you're meant to take. 6 x 3 x 14
def('mk_chevron', { N: 32, col: 0 }, () => {
  const v = new Vox(4, 14, 16);
  v.box(1, 1, 0, 3, 3, 8, PR_STEEL); v.box(1, 11, 0, 3, 13, 8, PR_STEEL);
  v.box(0, 0, 8, 4, 14, 16, (x, y, z) => ((y + (z - 8) * (y < 7 ? 1 : -1)) % 6 + 6) % 6 < 3 ? PR_TANG : PR_WHITE);
  return v;
});

// rooftop line: flat-roofed chalet, rideable snowy roof with cyan lip, hazard band. 44 x 30 x 16
def('mk_chalettop', { N: 48, col: [22, 15], outline: 'soft', night: true }, (n) => {
  const v = new Vox(44, 30, 17);
  v.box(0, 0, 0, 44, 30, 14, (x, y, z) => z < 2 ? (((x + y) >> 2) % 2 ? PR_TANG : PR_INK) : (x === 0 || x === 43 || y === 0 || y === 29) && z % 4 === 1 ? 0xf4f8fc : z % 2 ? 0x8a5a3a : 0x9a6a44);
  for (let x = 5; x < 40; x += 9) for (const y of [0, 29]) v.box(x, y, 6, x + 4, y + 1, 10, n ? 0xffe14d : 0x3a5a8a, n ? 2 : 1);
  v.box(0, 0, 14, 44, 30, 15, (x, y) => x === 0 || x === 43 || y === 0 || y === 29 ? PR_CYAN : 0xf4f8fc);
  v.box(1, 1, 15, 43, 29, 16, (x, y) => hashf(x, y, 61) < 0.6 ? 0xf7fbff : -1);
  v.box(30, 20, 15, 34, 24, 17, 0x8a3a2a); // chimney stub
  for (let x = 0; x < 44; x++) for (let y = 0; y < 30; y++) {
    const edge = x < 2 || x > 41 || y < 2 || y > 27, m = Math.abs(y - 14.5);
    const chev = !edge && ((x + m * 0.8 + 40) % 12) < 3 && m < 11.0;
    if (edge) v.set(x, y, 15, PR_CYAN, 2); else if (chev) v.set(x, y, 15, PR_LEMON, 2); else v.set(x, y, 15, 0xf7fbff);
  }
  return v;
});
def('mk_chalettop2', { N: 48, col: [18, 14], outline: 'soft', night: true }, (n) => {
  const v = new Vox(36, 28, 17);
  v.box(0, 0, 0, 36, 28, 14, (x, y, z) => z < 2 ? (((x + y) >> 2) % 2 ? PR_TANG : PR_INK) : (x === 0 || x === 35 || y === 0 || y === 27) && z % 4 === 1 ? 0xf4f8fc : z % 2 ? 0x5a6a7a : 0x6a7a8a);
  for (let x = 4; x < 32; x += 8) for (const y of [0, 27]) v.box(x, y, 6, x + 4, y + 1, 10, n ? 0xffe14d : 0x3a5a8a, n ? 2 : 1);
  v.box(0, 0, 14, 36, 28, 15, (x, y) => x === 0 || x === 35 || y === 0 || y === 27 ? PR_CYAN : 0xf4f8fc);
  v.box(1, 1, 15, 35, 27, 16, (x, y) => hashf(x, y, 62) < 0.6 ? 0xf7fbff : -1);
  for (let x = 0; x < 36; x++) for (let y = 0; y < 28; y++) {
    const edge = x < 2 || x > 33 || y < 2 || y > 25, m = Math.abs(y - 13.5);
    const chev = !edge && ((x + m * 0.8 + 40) % 12) < 3 && m < 10.0;
    if (edge) v.set(x, y, 15, PR_CYAN, 2); else if (chev) v.set(x, y, 15, PR_LEMON, 2); else v.set(x, y, 15, 0xf7fbff);
  }
  return v;
});
// snow ramp up onto a roof, red chevrons at the lip. 40 x 20 x 15
def('mk_roofkick', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(40, 20, 15);
  for (let x = 0; x < 40; x++) { const h = Math.round(1 + x * 13 / 39); v.box(x, 0, 0, x + 1, 20, h, (xx, y, z) => z === h - 1 && x > 28 && ((Math.abs(y - 9.5) * 0.5 + x) | 0) % 5 < 2 ? 0xff3048 : z === h - 1 ? 0xf7fbff : 0xe2eaf4, 1); }
  return v;
});
// plank bridge from roof to roof (hung at roof height). 34 x 12 x 3
def('mk_plank', { N: 32, col: 0 }, () => {
  const v = new Vox(34, 12, 3);
  v.box(0, 1, 0, 34, 11, 2, (x, y) => (y === 5 || y === 6) ? PR_LEMON : x % 3 === 0 ? PR_WOODD : PR_WOOD2);
  v.box(0, 0, 1, 34, 1, 3, PR_CYAN); v.box(0, 11, 1, 34, 12, 3, PR_CYAN);
  return v;
});
// wing wall: a tall glass fin you wallride, concave face toward +y; lemon foot, cyan chevrons up the face, white lip. 110 x 34 x 36
def('mk_wingwall', { N: 64, col: 0, outline: 'soft' }, () => {
  const v = new Vox(110, 34, 36);
  for (let x = 0; x < 110; x++) {
    const t = x / 109, H = Math.round(4 + 32 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.1)), 0.7));
    for (let z = 0; z < H; z++) {
      const q = Math.min(1, z / 35), y = Math.round(33 - 30 * (1 - Math.sqrt(1 - q * q)) - z * 0.25);
      for (let yy = Math.max(0, y - 3); yy <= y; yy++) {
        const lip = z >= H - 2, chev = ((x + Math.abs(z - 14) * 0.9) % 14) < 3 && z > 3 && z < H - 3;
        v.set(x, yy, z, lip ? 0xffffff : z < 3 ? PR_LEMON : chev ? PR_CYAN : hashf(x, z, 71) < 0.08 ? 0xffffff : (z < 14 ? 0x9adcf0 : 0xc8f0ff), (lip || chev || z < 3) ? 2 : 1);
      }
    }
  }
  return v;
});

// village builders: each era/owner its own house style (built with the game's vHouse)
const VH = (name, col, o) => def(name, { N: 96, col, night: true }, (n) => vHouse(Object.assign({ trim: 0xf2efe6, door: 0x5a3a26, snow: 0.92 }, o), n));
VH('mk_h_stone', [14, 9], { w: 26, d: 16, wallH: 8, roof: 'gable', wall: 0x8a8a90, brick: 1, roofC: 0x4a3a38, tiles: 1, chimney: 1, seed: 41 });
VH('mk_h_stone2', [10, 8], { w: 18, d: 14, wallH: 7, roof: 'gable', wall: 0x9a948c, brick: 1, roofC: 0x5a3a30, tiles: 1, seed: 42 });
VH('mk_h_chapel', [18, 10], { w: 34, d: 18, wallH: 12, floors: 1, roof: 'gable', wall: 0xe8e2d4, band: 1, trim: 0x6a4a30, roofC: 0x3a3a48, tiles: 1, seed: 43 });
VH('mk_h_chalet', [13, 10], { w: 24, d: 18, wallH: 11, roof: 'hip', wall: 0x8a5a34, timber: 0x4a2e1c, shutter: 0x2e6a4a, roofC: 0x3a3a42, band: 1, seed: 44 });
VH('mk_h_chalet2', [15, 11], { w: 28, d: 20, wallH: 11, roof: 'gable', wall: 0x9a6a3c, timber: 0x4a2e1c, shutter: 0xa8342c, roofC: 0x2e2e36, band: 1, chimney: 1, seed: 45 });
VH('mk_h_barn', [15, 11], { w: 28, d: 20, wallH: 8, floors: 1, roof: 'gable', wall: 0x8a2c24, timber: 0xf2efe6, roofC: 0x4a4a52, seed: 46 });
VH('mk_h_modern', [12, 9], { w: 22, d: 16, wallH: 10, roof: 'hip', wall: 0xe8ecf0, glass: 0x4a6a8a, roofC: 0x3a3a48, band: 1, trim: 0x2a2a34, seed: 47 });
VH('mk_h_modern2', [10, 8], { w: 18, d: 14, wallH: 7, roof: 'gable', wall: 0x5a6a7a, glass: 0x8ab8d8, roofC: 0x3a3a48, seed: 48 });
// ---------- objects ----------
const bw = buildWorld;
buildWorld = function (C) {
  const W = bw(C), night = C.def.tod === 'night', rnd = mulberry32(99);
  W.ofl = Array.from(W.ofl); W.oz = Array.from(W.oz); W.oz0 = Array.from(W.oz0);
  const mi = (name) => { if (W.mIdx[name] != null) return W.mIdx[name]; const m = getModel(name, night); bakeModel(m, m.Nang); W.models.push(m); return (W.mIdx[name] = W.models.length - 1); };
  const hwAt = s => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  const add = (name, s, lat, rot, fl, oz0, col) => {
    const P = trackPoint(C, clamp(s, 0, C.len), lat), m = mi(name), md = W.models[m];
    W.oz.push(terrainSL(C, clamp(s, 0, C.len), lat)); W.oz0.push(oz0 || 0);
    W.ox.push(P.x); W.oy.push(P.y); W.orot.push(P.a + (rot || 0)); W.om.push(m); W.ofl.push(fl || 0);
    W.ocol.push(col != null ? col : (typeof md.col === 'number' ? md.col : md.col ? Math.max(md.col[0], md.col[1]) * 0.7 : 0));
    W.oh.push(md.h); W.oph.push((rnd() * 64) | 0);
  };
  const pick = a => a[(rnd() * a.length) | 0];
  // clear the stock scenery inside the mock span if asked (so the new edge reads)
  if (SH.clear) for (let o = 0; o < W.ox.length; o++) {
    const q = locateAny(C, W.ox[o], W.oy[o]);
    if (q.i >= 0 && SH.clear.some(([a, b]) => q.s > a && q.s < b) && /snow(spruce|pine|rock|drift)|barebirch/.test(W.models[W.om[o]].name)) { W.ox[o] = -1e6; W.oy[o] = -1e6; }
  }
  for (const e of SH.extra || []) {
    if (e.type === 'wall') for (let s = e.s0; s < e.s1; s += e.gap || 9) for (const sd of e.sides || [-1, 1]) for (let row = 0; row < (e.rows || 2); row++) {
      if (rnd() < (e.skip || 0.1)) continue;
      const d = hwAt(s) + (e.d0 || 4) + row * (e.rowGap || 14) + rnd() * (e.jit || 10);
      add(pick(e.m), s + rnd() * 6, sd * d, rnd() * TAU, 0, 0, e.col);
    }
    if (e.type === 'clump') for (let k = 0; k < (e.n || 7); k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * (e.r || 30); add(pick(e.m), e.s + Math.cos(a) * r, e.lat + Math.sin(a) * r, rnd() * TAU, 0, 0, e.col); }
    if (e.type === 'row') for (let s = e.s0; s < e.s1; s += e.step) for (const lat of e.lats) add(pick(e.m), s, lat === 'L' ? -(hwAt(s) + (e.d || 10)) : lat === 'R' ? hwAt(s) + (e.d || 10) : lat, e.rot || 0, e.fl || 0, e.oz0 || 0, e.col);
    if (e.type === 'obj') add(e.m, e.s, e.lat, e.rot || 0, e.fl || 0, e.oz0 || 0, e.col);
    if (e.type === 'string') { const hw = hwAt(e.s); for (let l = -hw - 8; l <= hw + 8; l += 12) add('mk_lstring', e.s + Math.sin(l * 0.02) * 6, l, Math.PI / 2, OB_HANG | OB_NOCOL, e.z || 28, 0); for (const sd of [-1, 1]) add('mk_lanternpost', e.s, sd * (hw + 12), 0, 0, 0); }
    if (e.type === 'gantry') { for (let l = e.l0; l < e.l1; l += 40) add('mk_gantry', e.s, l + 20, Math.PI / 2, OB_HANG | OB_NOCOL, e.z || 34, 0); }
  }
  // rebuild the grid (same as buildWorld's tail)
  const n = W.ox.length; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { if (W.ox[i] < -1e5) continue; x0 = Math.min(x0, W.ox[i]); y0 = Math.min(y0, W.oy[i]); x1 = Math.max(x1, W.ox[i]); y1 = Math.max(y1, W.oy[i]); }
  for (let i = 0; i < n; i++) if (W.ox[i] < -1e5) { W.ox[i] = x0; W.oy[i] = y0; W.om[i] = mi('snowpole'); W.ofl[i] = OB_GONE | OB_NOCOL; }
  W.gx0 = Math.floor(x0 / WG); W.gy0 = Math.floor(y0 / WG); W.gw = Math.floor(x1 / WG) - W.gx0 + 1; W.gh = Math.floor(y1 / WG) - W.gy0 + 1;
  const cnt = new Int32Array(W.gw * W.gh + 1), cellOf = i => (Math.floor(W.oy[i] / WG) - W.gy0) * W.gw + Math.floor(W.ox[i] / WG) - W.gx0;
  for (let i = 0; i < n; i++) cnt[cellOf(i) + 1]++;
  for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i - 1];
  W.gstart = cnt.slice(); W.gitems = new Int32Array(n); const fill = cnt.slice();
  for (let i = 0; i < n; i++) W.gitems[fill[cellOf(i)]++] = i;
  W.ofl = Uint8Array.from(W.ofl); W.oz = Float32Array.from(W.oz); W.oz0 = Float32Array.from(W.oz0);
  return W;
};
// ---------- ground ----------
let _pb = null;
function MOCK_pathDist(s, lat) {
  if (!SH.paths) return 1e9;
  if (!_pb) { _pb = {}; for (const p of SH.paths) for (let k = 0; k < p.pts.length - 1; k++) { const a = p.pts[k], b = p.pts[k + 1], seg = [a[0], a[1], b[0], b[1], p.w / 2]; for (let q = Math.floor((Math.min(a[0], b[0]) - 30) / 64); q <= Math.floor((Math.max(a[0], b[0]) + 30) / 64); q++) (_pb[q] = _pb[q] || []).push(seg); } }
  let dm = 1e9; for (const g of _pb[Math.floor(s / 64)] || []) { const ds = g[2] - g[0], dl = g[3] - g[1], L2 = ds * ds + dl * dl || 1, t = Math.max(0, Math.min(1, ((s - g[0]) * ds + (lat - g[1]) * dl) / L2)); dm = Math.min(dm, Math.hypot(s - g[0] - t * ds, lat - g[1] - t * dl) - g[4]); }
  return dm;
}
const pc = paintChunk;
paintChunk = function (G, cx, cy) {
  const ch = pc(G, cx, cy), C = G.C, img = ch.ctx.getImageData(0, 0, CS, CS), d = img.data, gn = CS / GRID + 1;
  const gs = new Float32Array(gn * gn), gl = new Float32Array(gn * gn);
  for (let gy = 0; gy < gn; gy++) for (let gx = 0; gx < gn; gx++) { const q = locateAny(C, ch.x0 + gx * GRID, ch.y0 + gy * GRID), k = gy * gn + gx; gs[k] = q.i < 0 ? -1e4 : q.s; gl[k] = q.i < 0 ? 1e4 : q.lat; }
  for (let py = 0; py < CS; py++) for (let px = 0; px < CS; px++) {
    const fy = py / GRID, iy = Math.min(gn - 2, fy | 0), ty = fy - iy, fx = px / GRID, ix = Math.min(gn - 2, fx | 0), tx = fx - ix;
    const k00 = iy * gn + ix, k10 = k00 + 1, k01 = k00 + gn, k11 = k01 + 1;
    if (gs[k00] < -1e3 || gs[k10] < -1e3 || gs[k01] < -1e3 || gs[k11] < -1e3 || Math.abs(gs[k00] - gs[k11]) > 200) continue;
    const s = (gs[k00] * (1 - tx) + gs[k10] * tx) * (1 - ty) + (gs[k01] * (1 - tx) + gs[k11] * tx) * ty;
    const lat = (gl[k00] * (1 - tx) + gl[k10] * tx) * (1 - ty) + (gl[k01] * (1 - tx) + gl[k11] * tx) * ty;
    const R = roomAt(s); if (!R) continue;
    const hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)], on = Math.abs(lat) < hw;
    const p = (py * CS + px) * 4; let r = d[p], g = d[p + 1], b = d[p + 2];
    if (r < 60 && g < 60) continue; // crevasse slots and dark paint stay
    const col = hx(R.col), t = on ? (R.tint ?? 0.6) : (R.offTint ?? 0.35);
    r = r * (1 - t) + r * col[0] / 255 * t; g = g * (1 - t) + g * col[1] / 255 * t; b = b * (1 - t) + b * col[2] / 255 * t;
    let f = 1; const L = lat + 1000, h = hashf(Math.floor(s / 2), Math.floor(L / 2), 5);
    const pat = on ? R.pat : R.offPat;
    if (pat === 'cord') f = (L % 5) < 2.2 ? 0.92 : 1.02;
    else if (pat === 'half') f = lat < -10 ? ((L % 5) < 2.2 ? 0.92 : 1.02) : lat < 0 ? 1.04 : 0.95 + h * 0.08;
    else if (pat === 'sastrugi') { const w = Math.sin(s * 0.11 + 3 * Math.sin(lat * 0.025) + lat * 0.03); if (w > 0.8) { r *= 0.9; g *= 0.93; b = Math.min(255, b * 1.02); } else if (w > 0.55) f = 1.04; }
    else if (pat === 'ice' || pat === 'glass') {
      const ic = pat === 'glass' ? [150, 205, 240] : [175, 215, 230], k = pat === 'glass' ? 0.6 : 0.45;
      r += (ic[0] - r) * k; g += (ic[1] - g) * k; b += (ic[2] - b) * k;
      if (Math.sin((s + lat * 0.7) * 0.045) > 0.93) f = 1.12;
      if (Math.abs(Math.sin(s * 0.013 + lat * 0.031 + 2 * Math.sin(lat * 0.011)) * Math.sin(s * 0.0071 - lat * 0.047 + 1.5 * Math.sin(s * 0.004))) < 0.006) f = 0.78;
      if (pat === 'glass' && h < 0.01) { r = 255; g = 255; b = 255; }
    }
    else if (pat === 'sawdust') { const h2 = hashf(Math.floor(s / 5), Math.floor(L / 5), 11); if (h < 0.012 || (h2 < 0.05 && h < 0.04)) { r = r * 0.8 + 26; g = g * 0.8 + 16; b = b * 0.8 + 6; } }
    else if (pat === 'yard') {
      const h2 = hashf(Math.floor(s / 5), Math.floor(L / 5), 11); if (h < 0.01 || (h2 < 0.04 && h < 0.03)) { r = r * 0.85 + 18; g = g * 0.85 + 12; b = b * 0.85 + 6; }
      for (const t of SH.ruts || []) { const c = t.b + t.A * Math.sin(s * t.k + t.ph), dd = Math.abs(Math.abs(lat - c) - 6); if (dd < 1.8) { r *= 0.8; g *= 0.83; b *= 0.9; } else if (dd < 2.6) f = 1.05; }
    }
    else if (pat === 'plaza') { f = ((s % 22) < 1.4 || (L % 22) < 1.4) ? 0.9 : 1; r *= 1.0; g *= 0.98; b *= 0.95; }
    else if (pat === 'village') {
      let dm = MOCK_pathDist(s, lat); for (const ln of SH.lanes || []) dm = Math.min(dm, Math.abs(lat - (ln.b + ln.A * Math.sin(s * ln.k + ln.ph))) - ln.w);
      if (dm < 0) { const c = hashf(Math.floor(s / 4), Math.floor(L / 4), 13); r = 196 + c * 22; g = 188 + c * 20; b = 182 + c * 18; if (dm > -2.5) { r = 120; g = 112; b = 118; } }
      else if (dm < 5) f = 0.9;
    }
    else if (pat === 'powder') { f = 0.97 + 0.06 * Math.sin(s * 0.03 + lat * 0.05) * Math.sin(lat * 0.02); if (h < 0.006) f = 1.15; }
    else if (pat === 'race') { const m = Math.abs(Math.abs(lat) - hw * 0.55); if (m < 1.6 && (Math.floor(s / 14) & 1)) { r = 70; g = 140; b = 255; } }
    r *= f; g *= f; b *= f;
    for (const sc of R.creeks || []) { const dd = s - (sc + 40 * Math.sin(lat * 0.017 + sc)); const a = Math.abs(dd); if (a < 15) { if (a < 11) { r = 70 + 30 * Math.sin(lat * 0.2 + dd); g = 125; b = 150; if (hashf(Math.floor(lat), Math.floor(dd), 3) < 0.05) { r = 220; g = 240; b = 250; } } else { r = 250; g = 252; b = 255; } } }
    d[p] = r; d[p + 1] = g; d[p + 2] = b;
  }
  ch.ctx.putImageData(img, 0, 0);
  return ch;
};
// ---------- light (night pools per room, ambient per room) ----------
const glowC = {};
const glowOf = (c) => { if (glowC[c]) return glowC[c]; const cv = makeCanvas(64, 64), x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); const [R, G, B] = hx(c); gr.addColorStop(0, `rgba(${R},${G},${B},1)`); gr.addColorStop(0.5, `rgba(${R},${G},${B},.45)`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (glowC[c] = cv); };
window.MOCK = {
  tod(G) { const t = TOD[G.C.def.tod], R = roomAt(G.run.rider.s); if (!R) return t; const o = Object.assign({}, t); if (R.amb) o.amb = hx(R.amb); if (R.light) { o.lights = true; if (!o.amb) o.amb = [255, 255, 255]; } return o; },
  lights(lx, gs, G, r, scrX, scrY) {
    for (let s = Math.floor((r.s - 400) / 130) * 130; s < r.s + 900; s += 130) {
      if (s < 0 || s > G.C.len) continue;
      const R = roomAt(s); if (!R || !R.light) continue;
      const step = R.lightStep || 260; if (Math.round(s / 130) % Math.round(step / 130)) continue;
      const hw = G.C.hw[clamp(Math.round(s / STEP), 0, G.C.n - 1)];
      for (const fr of R.lightLats || [-0.7, 0.7]) {
        const lat = fr * hw, Pt = trackPoint(G.C, s, lat), px = scrX(Pt.x, Pt.y), py = scrY(Pt.x, Pt.y);
        if (px < -150 || px > V.W + 150 || py < -150 || py > V.H + 150) continue;
        const c = Array.isArray(R.light) ? R.light[(Math.round(s / step) + (fr > 0 ? 1 : 0)) % R.light.length] : R.light, sz = R.lightSize || 1;
        lx.globalAlpha = R.lightA || 0.8; lx.drawImage(glowOf(c), px - 110 * sz, py - 70 * sz, 220 * sz, 140 * sz);
      }
    }
    for (const e of SH.lightsAt || []) { const Pt = trackPoint(G.C, e.s, e.lat), px = scrX(Pt.x, Pt.y), py = scrY(Pt.x, Pt.y) - (e.z || 0); lx.globalAlpha = e.a || 0.9; lx.drawImage(glowOf(e.c), px - e.r, py - e.r * 0.7, e.r * 2, e.r * 1.4); }
  },
};
let src = renderFrame.toString();
src = src.replace(/tod = TOD\[G\.C\.def\.tod\]/, 'tod = MOCK.tod(G)');
src = src.replace(/\/\/ the piste is floodlit[\s\S]*?lx\.globalAlpha = 1;/, 'MOCK.lights(lx, gs, G, r, scrX, scrY); lx.globalAlpha = 1;');
renderFrame = (0, eval)('(' + src + ')');
})();
