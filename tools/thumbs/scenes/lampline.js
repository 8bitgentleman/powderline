const L = require('../lib.js'); const { A, bands, ridge, scene, hero, shoot, pickc, snowTop, lights } = L;
const FALL = [0xb8f4ff, 0x9ae8ff, 0xdcfaff, 0x80d8f4];
const S = scene({
  H: (x, y) => { if (y < 60) return x < 118 ? 52 - x * 0.12 : 14 - (x - 118) * 0.05; if (y < 160) return 14 - x * 0.03 + (A.hashf(x >> 3, y >> 3, 2) * 2 | 0);
    return Math.min(14 + (y - 160) * 1.2, 26 + (A.hashf(x >> 3, 1, 4) * 6 | 0)); },
  col: (x, y, z, top) => { if (y < 60 && x >= 112 && x < 118 && !top) return pickc(FALL, x, y, z, 1); if (y < 60 && x < 118 && x >= 110 && z < 40 && !top) return pickc(FALL, x, y, z, 1); return top ? snowTop(x, y) : 0xd8e4f2; },
  flag: (x, y, z) => (y < 60 && x >= 110 && x < 118 && z < 44) ? 1 : 3,
});
const { put, at } = S;
// icicle curtain at the lip of the falls
for (let y = 0; y < 60; y += 12) put('prop_icicle0', 116, y + 6, at(116, y + 6) - 12);
// village below lighting up
put('vh_chalet', 140, 96, null, { night: true }); put('vh_chalet2', 186, 110, null, { night: true, rot: 1 }); put('vh_chapel', 160, 140, null, { night: true });
put('vh_modern', 206, 80, null, { night: true }); put('vh_barn', 128, 132, null, { night: true, rot: 1 });
put('lamppost', 136, 66); put('lamppost', 176, 70); put('lamppost', 208, 56);
// the groove: lamps along the run, spruce
put('lp_lamp', 30, 8); put('lp_lamp', 70, 4); put('lamppost_w', 90, 54);
put('snowspruce2', 10, 56); put('snowspruce0', 50, 58); put('snowspruce1', 200, 168); put('snowspruce0', 120, 170);
const fx = hero(S, { pose: 'grab0', x: 146, y: 26, act: 'air', lip: [116, 26], noKicker: true, lift: 46, roll: -18, trail: 0xffe14d });
const ambient = lights([[136, 66, 26, 0xffd890, 36], [176, 70, 26, 0xffd890, 36], [208, 56, 26, 0xffd890, 30], [30, 8, 70, 0xffd890, 30], [70, 4, 64, 0xffd890, 30], [90, 54, 62, 0xf4f6ff, 30], [160, 120, 20, 0xffc070, 60, 0.35], [124, 20, 24, 0x9ae8ff, 34, 1.1], [124, 44, 24, 0x9ae8ff, 30, 1.0]], [0.5, 0.6, 0.85]);
shoot(S, 'lampline', { look: [116, 66, 46], sun: null, ambient, glow: { r: 6, k: 0.08, steps: 4 },
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x14204e], [0.12, 0x1c2e66], [0.24, 0x26407e], [0.36, 0x355896], [0.46, 0x4a72aa]]);
    for (let k = 0; k < 30; k++) { const x = (A.hashf(k, 1, 7) * w) | 0, y = (A.hashf(k, 3, 8) * h * 0.3) | 0; c[y * w + x] = 0xd8e4ff; }
    ridge(c, w, h, { seed: 13, base: 0.6, peaks: [[0.2, 0.12, 0.26], [0.62, 0.2, 0.2], [0.92, 0.1, 0.2]], pow: 0.9, lit: 0x34487a, dark: 0x263660, snowLit: 0x9cb2dc, snowDark: 0x6a80b0, snow: 0.3, jag: 3 }); },
}, fx);
