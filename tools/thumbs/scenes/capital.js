const L = require('../lib.js'); const { A, bands, ridge, scene, hero, shoot, pickc, snowTop, lights, OY } = L;
const PAVE = [0x8a8a9a, 0x7e7e8e];
const S = scene({
  H: (x, y) => y < 50 ? 30 - x * 0.1 : 16 - x * 0.02,
  col: (x, y, z, top) => { if (!top) return 0xc8d2e2; if (y >= 54 && y < 60 && (x % 8) < 4) return 0xffe14d; return A.hashf(x >> 3, y >> 3, 4) < 0.2 ? pickc(PAVE, x, y, z) : snowTop(x, y); },
});
const { put, at, W } = S;
// towers behind, neon, a crane
const tw = [['tn_gorge_tower1', 20, 170], ['tn_gorge_tower3', 70, 190], ['tn_gorge_tower0', 120, 176], ['tn_gorge_tower4', 168, 196], ['tn_gorge_tower5', 210, 172], ['tn_gorge_tower2', 46, 130], ['tn_gorge_tower2', 196, 126]];
for (const [n, x, y] of tw) put(n, x, y, null, { night: true });
put('tn_crane_mast', 100, 230, null, { night: true });
put('tn_gorge_neon0', 150, 116, null, { night: true }); put('tn_gorge_neon2', 30, 100, null, { night: true });
put('tn_round_fountain', 150, 80, null, { night: true });
put('tn_round_car0', 70, 70, null, { night: true, rot: 0 }); put('tn_round_lamp', 104, 60); put('tn_round_lamp', 196, 60);
// the elevated line: columns and a deck crossing the street, a lit tram on it
const EZ = 70, EY = 100;
for (let x = 0; x < 220; x++) for (let y = EY; y < EY + 10; y++) for (let z = EZ; z < EZ + 5; z++) W.set(x, y + OY, z, z === EZ + 4 ? (y === EY + 2 || y === EY + 7 ? 0x9aa4b8 : 0x3a3e50) : (z === EZ ? 0x22242e : ((x + z) % 4 ? 0x4a4e62 : 0x3e4256)), 1, 997);
for (const cx of [30, 100, 170]) for (let z = at(cx, EY + 4); z < EZ; z++) for (let dx = 0; dx < 4; dx++) for (let dy = 3; dy < 7; dy++) W.set(cx + dx, EY + dy + OY, z, 0x4a4e62, 1, 997);
for (let x = 110; x < 170; x++) for (let y = EY + 1; y < EY + 9; y++) for (let z = EZ + 5; z < EZ + 15; z++) { const win = z > EZ + 8 && z < EZ + 12 && (x % 6) > 1 && (y === EY + 1);
  W.set(x, y + OY, z, win ? 0xffe0a0 : (z > EZ + 13 ? 0xd8dce8 : 0x2f8a6e), win ? 2 : 1, 996); }
W.items[997] = { outline: true }; W.items[996] = { outline: true };
const fx = hero(S, { pose: 'grab2', x: 124, y: 24, act: 'air', lip: [94, 24], lift: 40, roll: -22, trail: 0x5ae8ff });
const ambient = lights([[150, 116, 30, 0xff5ad0, 40], [30, 100, 30, 0x5ae8ff, 40], [104, 60, 26, 0xffd890, 40], [196, 60, 26, 0xffd890, 40], [140, 100, 60, 0xffe0a0, 50, 0.4], [150, 80, 20, 0xbfe0ff, 40, 0.4], [120, 24, 30, 0xd8e4ff, 50, 0.5]], [0.42, 0.44, 0.7]);
shoot(S, 'capital', { look: [116, 86, 56], scale: 1.3, pitch: 12, sun: null, ambient, glow: { r: 5, k: 0.05, steps: 4 },
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x0e1230], [0.16, 0x161c44], [0.3, 0x1e2858], [0.44, 0x2c3a6c]]);
    for (let k = 0; k < 24; k++) { const x = (A.hashf(k, 1, 7) * w) | 0, y = (A.hashf(k, 3, 8) * h * 0.25) | 0; c[y * w + x] = 0xd8e4ff; }
    // far skyline in blocks, with a few lit windows
    for (let x = 0; x < w; x++) { const bh = 10 + ((A.hashf(x >> 3, 1, 2) * 26) | 0); for (let y = h * 0.5 - bh | 0; y < h; y++) c[y * w + x] = ((x & 3) === 1 && (y & 3) === 1 && A.hashf(x, y, 3) < 0.25) ? 0xffd890 : 0x1a1e3a; } },
}, fx);
