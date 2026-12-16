const { A, World, render, bands, ridge, fxArc, kicker } = require('../render.js');
const OY = 70, W = new World(220, 260, 130);
const HD = { red: [0xc0503a, 0xb24632, 0xca5c42], pale: [0xe0885a, 0xd67c50, 0xe8966a], deep: [0x8c3426, 0x7e2e22, 0x963a2c], rim: [0xf0dcc4, 0xe6cfb4], tq: [0x3cc4cc, 0x30b2bc, 0x52d2d8], tqL: 0xa8ecee };
const pick = (a, x, y, z) => a[(A.hashf(x >> 2, y >> 2, z >> 1) * a.length) | 0];
const strata = (x, y, z) => { const b = ((z + (A.hashf(x >> 3, 0, 1) * 2 | 0)) % 14); return b < 2 ? pick(HD.pale, x, y, z) : b < 9 ? pick(HD.red, x, y, z) : b < 11 ? pick(HD.deep, x, y, z) : pick(HD.red, x, y, z); };
const H = (x, y0) => { const y = y0 - OY;
  if (y < 46) return Math.round(30 - x * 0.16 + Math.sin(x * 0.08) * 1.5);       // the run, snow over sandstone
  if (y < 64) return Math.round(14 - x * 0.04);                                    // frozen creek
  if (y < 170) return Math.round(18 - x * 0.04 + (A.hashf(x >> 3, y >> 3, 2) * 3 | 0)); // the glade floor
  // the mesa: stepped voxel cliffs, a notch in the middle
  const notch = Math.abs(x - 140) < 26 ? 26 : 0;
  return Math.round(Math.min(18 + (y - 170) * 2.2, 36 - notch + (A.hashf(x >> 2, 7, 3) * 4 | 0) + (x < 70 ? 8 : 0)));
};
const col = (x, y, z, top) => { const y0 = y - OY;
  if (y0 >= 46 && y0 < 64) return top ? (A.hashf(x, y, 1) < 0.2 ? HD.tqL : pick(HD.tq, x, y, z)) : HD.tq[1];
  if (y0 >= 170) { if (top) return A.hashf(x >> 1, y >> 1, 8) < 0.5 ? 0xf7faff : pick(HD.rim, x, y, z); return strata(x, y, z); }
  if (top) return A.hashf(x >> 2, y >> 2, 4) < (y0 < 46 ? 0.88 : 0.72) ? (A.hashf(x, y, 5) < 0.15 ? 0xdde8f6 : 0xf7faff) : pick(HD.pale, x, y, z);
  return strata(x, y, z); };
for (let y = 0; y < W.Y; y++) for (let x = 0; x < W.X; x++) W.column(x, y, Math.max(1, H(x, y)), col);
const at = (x, y) => W.top(x, y + OY), put = (v, x, y, z, o) => W.put(v, x, y + OY, z, o);
// glade: hoodoos, fins, ponderosas, boulders
put('hd_hoodoo0', 30, 100, at(30, 100)); put('hd_hoodoo2', 64, 120, at(64, 120)); put('hd_hoodoo1', 168, 112, at(168, 112)); put('hd_hoodoo3', 206, 130, at(206, 130));
put('hd_fintall', 150, 96, at(150, 96), { rot: 1 }); put('hd_fin0', 118, 112, at(118, 112), { rot: 1 });
put('hd_ponderosa0', 70, 140, at(70, 140)); put('hd_ponderosa1', 8, 132, at(8, 132)); put('hd_ponderosa0', 168, 138, at(168, 138));
put('hd_boulder0', 196, 30, at(196, 30)); put('hd_boulder1', 14, 34, at(14, 34));
put('hd_creek_cabin_a', 196, 74, at(196, 74));
// a red-chevron kicker on the run and Kiko in the air over the creek
kicker(W, 86, 8, 30, 20, 12, (x, y) => W.top(x, y + OY), OY);
const lip = [86, 19 + OY, at(85, 19)], RX = 124, RZ = at(124, 19) + 50; put(A.vRider('player', 'grab2'), RX, 19, RZ, { rot: 2, roll: -24, halo: 0xffffff });
const arc = []; for (let t = 0; t <= 1; t += 0.004) arc.push([lip[0] + (RX - lip[0]) * t, lip[1], lip[2] + (RZ + 4 - lip[2]) * (1 - (1 - t) * (1 - t))]);
const img = render(W, {
  fx: (out, w, h, proj) => fxArc(out, w, h, proj, arc.slice(0, -40), 0xff3d54),
  w: 256, h: 144, scale: 1.7, yaw: -10, pitch: 14, look: [116, 62 + OY, 52], sun: [0.25, 0.3, 0.9], light: [-0.6, -0.5, 0.6], shadowF: 0.7,
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x1f63d8], [0.12, 0x2c74e0], [0.24, 0x3e86e6], [0.34, 0x5699ea]]);
    ridge(c, w, h, { seed: 11, base: 0.55, peaks: [[0.2, 0.22, 0.3], [0.7, 0.18, 0.36]], pow: 0.25, lit: 0xd88a6a, dark: 0xb86e56, snowLit: 0xe6a07c, snowDark: 0xc88066, snow: 0.26, jag: 2, step: 4 }); },
});
require('../lib.js').last = img;
