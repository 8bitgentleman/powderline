const L = require('../lib.js'); const { A, bands, ridge, scene, hero, shoot, pickc, snowTop } = L;
const ROCK = [0x5a5462, 0x4e4858, 0x655e6e];
const S = scene({
  H: (x, y) => y < 50 ? 38 - x * 0.16 + Math.sin(x * 0.07) * 1.5 : y < 140 ? 24 - x * 0.06 + (A.hashf(x >> 3, y >> 3, 2) * 2 | 0)
    : Math.min(24 + (y - 140) * 1.6, 70 - Math.abs(x - 150) * 0.45 + (A.hashf(x >> 2, 3, 3) * 6 | 0)),
  col: (x, y, z, top) => { if (y >= 140) return top && A.hashf(x >> 1, y >> 1, 9) < 0.55 ? snowTop(x, y) : pickc(ROCK, x, y, z, 1); return top ? snowTop(x, y) : 0xe6eef8; },
});
const { put, at, W } = S;
put('mt_start_sign', 70, 120, null, { rot: 0, flipX: true });
put('mt_flag_c', 16, 70); put('mt_flag_o', 150, 80);
put('mt_tent_r', 196, 66); put('mt_chalet_a', 30, 118); put('mt_crag0', 196, 128); put('mt_crag1', 6, 150);
// gondola: cable across the sky with two cabins
const cz = (x) => Math.round(96 - x * 0.12);
for (let x = 0; x < 220; x++) W.set(x, 100 + L.OY, cz(x), 0x2a2838, 1, 999); W.items[999] = { outline: false };
put('mt_gondola_a', 70, 100, cz(70) - 14, { rot: 1 }); put('mt_gondola_b', 160, 100, cz(160) - 14, { rot: 1 });
put('snowspruce2', 214, 40); put('snowspruce0', 200, 24);
const fx = hero(S, { pose: 'carveR', x: 120, y: 22, act: 'carve', roll: -18, rot: 2 });
shoot(S, 'pocket', { look: [116, 72, 52], scale: 1.4, sun: [0.35, 0.3, 0.85],
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x2e86e0], [0.14, 0x46a0ea], [0.28, 0x66b6f0], [0.4, 0x8ecaf4]]);
    ridge(c, w, h, { seed: 5, base: 0.6, peaks: [[0.25, 0.04, 0.3], [0.75, 0.12, 0.26]], pow: 0.85, lit: 0x8c96b4, dark: 0x66708e, snowLit: 0xf6faff, snowDark: 0xc8d6ec, snow: 0.34, jag: 4 }); },
}, fx);
