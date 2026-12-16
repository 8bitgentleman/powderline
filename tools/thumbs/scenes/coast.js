const L = require('../lib.js'); const { A, bands, ridge, scene, hero, shoot, pickc, snowTop } = L;
const SEA = [0xcfe8f2, 0xc2e0ee, 0xd8eef6], CRACK = 0x8ab8d0, QUAY = [0x6a6070, 0x5e5666, 0x766c7c];
const S = scene({
  H: (x, y) => { if (y < 46) return x < 120 ? 40 - x * 0.12 : 26 - x * 0.02; if (y < 64) return x < 120 ? 26 : 14; // quay edge
    return 10 + ((A.hashf(x >> 4, y >> 4, 2) < 0.15) ? 1 : 0); },
  col: (x, y, z, top) => { if (y < 46) return top ? snowTop(x, y) : 0xd8e4f2; if (y < 64) return top ? (x < 120 ? snowTop(x, y) : SEA[0]) : pickc(QUAY, x, y, z, 1);
    if (top) return (A.hashf(x, y >> 2, 3) < 0.05 || A.hashf(x >> 2, y, 4) < 0.04) ? CRACK : pickc(SEA, x, y, z, 3); return 0xb0d4e4; },
});
const { put, at } = S;
put('tn_harbour_trawler_a', 160, 100, null, { rot: 1 }); put('tn_hulls_iceA_0', 60, 200, null, { rot: 1 });
put('tn_harbour_light', 196, 160); put('tn_quay_house0', 14, 40); put('tn_quay_house2', 40, 60);
put('tn_refinery_flare0', 200, 220);

const fx = hero(S, { pose: 'grab4', x: 134, y: 24, act: 'air', lip: [104, 24], lift: 40, roll: 18, kick: { L: 18, H: 10, W: 20 } });
shoot(S, 'coast', { look: [116, 92, 40], scale: 1.25, sun: [-0.5, 0.4, 0.6], light: [0.5, 0.5, 0.5], shadowF: 0.72,
  ambient: (c) => { const r = Math.min(255, ((c >> 16) & 255) * 1.02), g = ((c >> 8) & 255) * 0.9, b = (c & 255) * 0.92; return (r << 16) | (g << 8) | b; },
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x2e3a78], [0.1, 0x4a4690], [0.2, 0x7a5aa0], [0.3, 0xc0709a], [0.38, 0xf0948a], [0.44, 0xffbc8a]]);
    ridge(c, w, h, { seed: 23, base: 0.47, peaks: [[0.0, 0.14, 0.3], [0.2, 0.26, 0.16]], pow: 0.9, lit: 0x7a6a9a, dark: 0x5a4c7e, snowLit: 0xf8d4d0, snowDark: 0xb8a0c4, snow: 0.3, jag: 3 }); },
}, fx);
