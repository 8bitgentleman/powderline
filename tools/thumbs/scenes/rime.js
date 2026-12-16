const L = require('../lib.js'); const { A, bands, ridge, scene, hero, shoot, pickc, snowTop } = L;
const ICE = [0xcfe6f4, 0xbcdcf0, 0xdcecf8], STEP = [0x2c3e86, 0x26367a, 0x34488e];
const S = scene({
  H: (x, y) => { if (y < 50) return 36 - x * 0.14 + Math.sin(x * 0.06) * 1.2;
    if (y < 80) return 16 + Math.max(0, Math.min(5, ((y - 50) / 6) | 0)) * 3; // temple steps up to the hall
    return y < 220 ? 31 : Math.min(31 + (y - 220) * 1.4, 40 + (A.hashf(x >> 3, 1, 4) * 6 | 0)); },
  col: (x, y, z, top) => { if (y >= 50 && y < 80) return top ? (A.hashf(x >> 1, y, 3) < 0.6 ? snowTop(x, y) : pickc(STEP, x, y, z, 1)) : pickc(STEP, x, y, z, 1);
    if (y >= 220) return top ? snowTop(x, y) : pickc(ICE, x, y, z, 2); return top ? (A.hashf(x >> 3, y >> 3, 6) < 0.18 ? ICE[0] : snowTop(x, y)) : 0xdae6f2; },
});
const { put, at } = S;
// the pillar hall: two rows of pillars with lintels, the colossus behind
for (const y of [110, 150]) { for (let x = 4; x < 220; x += 40) if (Math.abs(x - 124) > 24 || y === 150) put('tn_rt_pillar0', x, y); }
put('tn_rt_colossus', 124, 196);
put('tn_rt_hall_brazier', 84, 90); put('tn_rt_hall_brazier', 164, 90);
put('tn_rt_fallen0', 40, 40, null, { rot: 1 });  put('tn_rt_lantern', 150, 46);
const fx = hero(S, { pose: 'grab1', x: 120, y: 24, act: 'air', lip: [90, 24], lift: 54, roll: 22 });
// midnight sun: low gold sun near the horizon, pale pink sky
shoot(S, 'rime', { look: [116, 96, 60], scale: 1.15, sun: [-0.6, 0.45, 0.5], light: [0.6, 0.5, 0.5], shadowF: 0.74,
  ambient: (c) => { const r = Math.min(255, ((c >> 16) & 255) * 1.0), g = ((c >> 8) & 255) * 0.95, b = (c & 255) * 0.97; return (r << 16) | (g << 8) | b; },
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x5a7ec8], [0.12, 0x7a92d0], [0.22, 0xa8a8d8], [0.32, 0xe2b8c8], [0.4, 0xffd0b0], [0.46, 0xffe2b0]]);
    const sx = w * 0.16, sy = h * 0.42, r = 9; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) c[Math.round(sy + y) * w + Math.round(sx + x)] = 0xfff6d8;
    ridge(c, w, h, { seed: 31, base: 0.5, peaks: [[0.55, 0.3, 0.2], [0.85, 0.24, 0.22]], pow: 0.9, lit: 0xc8d4ee, dark: 0x9aaad4, snowLit: 0xf8fbff, snowDark: 0xd2dcf0, snow: 0.38, jag: 3 }); },
}, fx);
