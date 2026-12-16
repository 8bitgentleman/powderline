const L = require('../lib.js'); const { A, bands, ridge, scene, hero, shoot, pickc, snowTop, lights, fxDots, OY } = L;
const BRICK = [0x6a6874, 0x5e5c68, 0x767480], COPE = [0x9a98a2, 0x8c8a94];
const WY0 = 14, WY1 = 30; // the wall across the front
const gH = (x, y) => y < 60 ? 22 - x * 0.06 : y < 190 ? 14 - x * 0.03 + (A.hashf(x >> 3, y >> 3, 2) * 2 | 0) : Math.min(14 + (y - 190) * 1.3, 30 + (A.hashf(x >> 3, 1, 4) * 8 | 0));
const wallTop = (x) => Math.round(46 - x * 0.12);
const S = scene({
  H: (x, y) => (y >= WY0 && y < WY1) ? wallTop(x) + (y === WY0 && ((x % 11) < 6) ? 6 : y === WY0 ? 3 : y === WY1 - 1 ? 3 : 0) : gH(x, y),
  col: (x, y, z, top) => { if (y >= WY0 && y < WY1) { if (top) return (y === WY0 || y === WY1 - 1) ? COPE[(x + y) & 1] : (A.hashf(x >> 1, y >> 1, 3) < 0.7 ? snowTop(x, y) : COPE[0]);
      return ((z + ((x >> 2) & 1)) % 3 === 0) ? 0x3a3842 : pickc(BRICK, x, y, z, 1); }
    return top ? snowTop(x, y) : 0xd8e4f2; },
});
const { put, at, W } = S;
put('lr_pagoda', 40, 170); put('lr_temple', 170, 176);
put('lr_biglant', 20, 110); put('lr_biglant', 210, 104);
put('lr_pine', 10, 140); put('lr_pine', 200, 140); put('lr_pine', 96, 150);
put('lr_stallf0', 150, 120); put('lr_stallf1', 90, 126);
// lantern strings in catenaries across the fair
const lants = [];
for (const [x0, x1, y, z0, z1] of [[0, 220, 140, 46, 38]]) for (let x = x0; x < x1; x++) { const t = (x - x0) / (x1 - x0), z = Math.round(z0 + (z1 - z0) * t - Math.sin(t * Math.PI * 3) ** 2 * 6);
  W.set(x, y + OY, z, 0x2a2430, 1, 998); if (x % 7 === 0) { W.set(x, y + OY, z - 1, 0xff9a40, 2, 998); W.set(x, y + OY, z - 2, 0xff7a30, 2, 998); lants.push([x, y, z - 2, 0xffa040, 24, 0.35]); } }
W.items[998] = { outline: false };
const gx = 110, gz = wallTop(gx) + 1;
const fx = hero(S, { pose: 'grind', x: gx, y: 22, z: gz, act: 'grind', roll: -8 });
const ambient = lights([[20, 110, 30, 0xffa040, 50, 0.45], [210, 104, 30, 0xffa040, 50, 0.45], [40, 170, 40, 0xffc060, 60, 0.4], [170, 176, 30, 0xffc060, 50, 0.4], [gx, 22, 50, 0xffe0b0, 40, 0.5], ...lants], [0.42, 0.42, 0.66]);
shoot(S, 'lantern', { look: [112, 90, 50], scale: 1.2, pitch: 18, sun: null, ambient, glow: { r: 5, k: 0.035, steps: 4 },
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x120e2a], [0.14, 0x1c1640], [0.28, 0x2a1e52], [0.4, 0x3e2860]]);
    const mx = w * 0.18, my = h * 0.16, r = 9; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { const px = Math.round(mx + x), py = Math.round(my + y); c[py * w + px] = (x + 3) * (x + 3) + (y + 2) * (y + 2) < 8 ? 0xe6e0c8 : 0xfff6dc; }
    for (let k = 0; k < 30; k++) { const x = (A.hashf(k, 1, 7) * w) | 0, y = (A.hashf(k, 3, 8) * h * 0.35) | 0; c[y * w + x] = 0xd8d0ff; }
    ridge(c, w, h, { seed: 17, base: 0.6, peaks: [[0.4, 0.14, 0.2], [0.7, 0.2, 0.2], [0.95, 0.12, 0.2]], pow: 0.9, lit: 0x302a50, dark: 0x221e3c, snowLit: 0x8a84b8, snowDark: 0x5a5488, snow: 0.28, jag: 3 }); },
}, fx);
