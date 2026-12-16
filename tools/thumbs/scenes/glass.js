const L = require('../lib.js'); const { A, bands, ridge, scene, hero, shoot, pickc, snowTop } = L;
const ICE = [0xbfe6f6, 0xbfe6f6, 0xb4e0f4];
const S = scene({
  H: (x, y) => y < 50 ? 40 - x * 0.18 + Math.sin(x * 0.06) * 1.5 : y < 120 ? 26 - x * 0.1 + (A.hashf(x >> 3, y >> 3, 2) * 3 | 0) : 22 - Math.abs(x - 110) * 0.05 - (y - 120) * 0.3,
  col: (x, y, z, top) => { if (top) { const ice = A.hashf(x >> 4, y >> 4, 6) < (y < 50 ? 0.12 : 0.3); return ice ? pickc(ICE, x, y, z) : snowTop(x, y); } return 0xe2edf8; },
});
const { put, at } = S;
// glass wings on the ridge, seracs, ice sculpture, ice towers
put('wingbig', 120, 64, null, { rot: 0 });
put('wing', 40, 96, null, { rot: 1 }); put('wing', 190, 100, null, { rot: 3 });
put('serac', 16, 50); put('serac', 200, 40, null, { rot: 1 }); put('serac', 70, 112); put('seracglow', 150, 112);
put('serac', 176, 84, null, { rot: 2 }); put('serac', 96, 108, null, { rot: 3 });
put('snowspruce0', 8, 26); put('snowpine', 212, 60);
const fx = hero(S, { pose: 'grab3', x: 104, y: 24, act: 'air', lip: [74, 24], lift: 44, roll: 20, kick: { L: 20, H: 12, W: 22 } });
// sunset sky: gold low, violet high, a pixel sun sitting on the far ridge
shoot(S, 'glass', { look: [112, 56, 50], sun: [-0.45, 0.3, 0.85], light: [0.6, 0.5, 0.5], shadowF: 0.66,
  ambient: (c) => { const r = Math.min(255, ((c >> 16) & 255) * 1.0), g = ((c >> 8) & 255) * 0.93, b = ((c & 255) * 0.9); return (r << 16) | (g << 8) | b; },
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x3a2a6a], [0.1, 0x5a3484], [0.2, 0x8a3e8e], [0.3, 0xc8507e], [0.38, 0xf07a5e], [0.46, 0xffae4a], [0.54, 0xffd468]]);
    const sx = w * 0.72, sy = h * 0.5, r = 13; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { const py = Math.round(sy + y), px = Math.round(sx + x); if (py >= 0 && py < h && px >= 0 && px < w) c[py * w + px] = y > 4 && (y & 1) ? 0xffd468 : 0xfff2b0; }
    ridge(c, w, h, { seed: 21, base: 0.66, peaks: [[0.12, 0.18, 0.22], [0.4, 0.3, 0.16], [0.9, 0.22, 0.24]], pow: 0.9, lit: 0x8a4a86, dark: 0x5e3672, snowLit: 0xf8b8a0, snowDark: 0xb07aa8, snow: 0.36, jag: 3 }); },
}, fx);
