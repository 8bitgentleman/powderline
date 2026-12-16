const { A, World, render, bands, ridge, shade, mix, fxDots } = require('../render.js');
const OY = 70, W = new World(220, 250, 120);
const H = (x, y0) => { const y = y0 - OY; const run = 40 - x * 0.2 + Math.sin(x * 0.07) * 1.2;
  const ledge = 22 - x * 0.08 + (A.hashf(x >> 3, y >> 3, 4) * 3 | 0) + (y > 140 ? Math.min((y - 140) * 1.4, 8 + Math.abs(x - 118) * 0.55 + (A.hashf(x >> 2, 1, 3) * 6 | 0)) : 0);
  const t = Math.min(1, Math.max(0, (y - 50) / 10)); return run * (1 - t) + ledge * t; };
const ROCK = [0x2c283e, 0x29253a, 0x302b44];
const col = (x, y, z, top) => { const y0 = y - OY; if (top && (y0 < 60 || A.hashf(x >> 2, y >> 2, 9) < 0.22)) return A.hashf(x, y, 5) < 0.12 ? 0xdde8f4 : 0xf6faff;
  return y0 < 58 ? 0xe9f1fa : ROCK[(A.hashf(x >> 1, y >> 1, z >> 1) * 3) | 0]; };
for (let y = 0; y < W.Y; y++) for (let x = 0; x < W.X; x++) W.column(x, y, Math.max(1, Math.round(H(x, y))), col);
const at = (x, y) => W.top(x, y + OY), put = (v, x, y, z, o) => W.put(v, x, y + OY, z, o);
// mine works on the ledge
put('headframe', 46, 92, at(46, 92), { night: true });
put('mine_portal', 14, 120, at(14, 120), { night: true, rot: 3 });
put('neon_m', 150, 74, at(150, 74)); put('neon_c', 186, 82, at(186, 82));
put('floodmast', 120, 112, at(120, 112));
put('oretrestle', 86, 100, at(96, 104), { night: true, rot: 1 });
put('orecart', 30, 64, at(30, 64), { rot: 0 });
put('lamppost', 76, 64, at(76, 64)); put('lamppost', 196, 66, at(196, 66));
put('spoilheap', 140, 120, at(140, 120));
for (const [x, y, n] of [[206, 112, 'snowrock2'], [126, 62, 'snowrock0'], [8, 70, 'snowrock1']]) put(n, x, y, at(x, y));
// rail down the run with Kiko grinding it
const rl = 70, rx = 82, ry = 22; const rv = A.vRail(rl, 'steel');
// lay the rail along the slope by hand: posts + bar following the ground
for (let i = 0; i < rl; i++) { const x = rx + i, zg = at(x, ry); const zt = Math.round(at(rx, ry) + 9 - i * 0.2);
  for (let dy = 0; dy < 3; dy++) for (let z = zt - 1; z <= zt; z++) W.set(x, ry + OY + dy, z, (z === zt) ? 0xffe14d : 0x8a94a6, 1, 1);
  if (i % 18 === 1 || i === rl - 2) for (let z = zg; z < zt - 1; z++) W.set(x, ry + OY + 1, z, 0x3a4250, 1, 1); }
W.items[1] = { outline: true };
const gx = rx + 30, gz = Math.round(at(rx, ry) + 9 - 30 * 0.2) + 1; put(A.vRider('player', 'grind'), gx, ry + 1, gz, { rot: 2, roll: -12, halo: 0xffffff });
// night lighting: violet ambient, warm/neon pools near the lights
const lights = [[46 + 0, 92 + OY, 50, 0xffc070, 60], [150, 74 + OY, 40, 0xff5ad0, 36], [186, 82 + OY, 40, 0x5ae8ff, 36], [120, 112 + OY, 74, 0xfff4d8, 70], [76, 64 + OY, 60, 0xffd890, 34], [196, 66 + OY, 50, 0xffd890, 34], [112, 22 + OY, 40, 0xbfd8ff, 30], [100, 40 + OY, 34, 0xd8e4ff, 46]];
const ambient = (c, x, y, z) => { let r = ((c >> 16) & 255) * 0.42, g = ((c >> 8) & 255) * 0.4, b = (c & 255) * 0.66;
  for (const [lx, ly, lz, lc, rad] of lights) { const d = Math.hypot(x - lx, y - ly, (z - lz) * 0.7) / rad; if (d >= 1) continue; const k = (1 - d) * 0.6;
    r += ((c >> 16) & 255) * ((lc >> 16) & 255) / 255 * k; g += ((c >> 8) & 255) * ((lc >> 8) & 255) / 255 * k; b += (c & 255) * (lc & 255) / 255 * k; }
  // quantise light so the pools read as stepped pixel bands
  const q = (v) => Math.min(255, Math.round(v / 12) * 12); return (q(r) << 16) | (q(g) << 8) | q(b); };
const sparks = []; for (let k = 0; k < 26; k++) { const t = A.hashf(k, 2, 3), u = A.hashf(k, 5, 1); sparks.push([gx - 6 - t * 16, ry + OY - 1, gz - 1 + u * 3 + t * 6]); }
const img = render(W, {
  fx: (out, w, h, proj) => fxDots(out, w, h, proj, sparks, [0xffe14d, 0xff9a2a, 0xffffff], 2),
  w: 256, h: 144, scale: 1.7, yaw: -10, pitch: 14, look: [112, 64 + OY, 44], sun: null, light: [-0.6, -0.5, 0.6], ambient,
  glow: { r: 7, k: 0.07, steps: 4 },
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x120e26], [0.16, 0x1a1434], [0.3, 0x261a46], [0.42, 0x382357]]);
    for (let k = 0; k < 40; k++) { const x = (A.hashf(k, 1, 2) * w) | 0, y = (A.hashf(k, 3, 4) * h * 0.4) | 0; c[y * w + x] = A.hashf(k, 5, 6) < 0.3 ? 0xffe9b0 : 0xb8b4e0; }
    ridge(c, w, h, { seed: 7, base: 0.62, peaks: [[0.1, 0.06, 0.2], [0.38, 0.16, 0.16], [0.62, 0.02, 0.2], [0.9, 0.12, 0.2]], pow: 0.8, lit: 0x3a3358, dark: 0x2a2442, snowLit: 0x8a86b8, snowDark: 0x5c5888, snow: 0.3, jag: 5, step: 2 }); },
});
require('../lib.js').last = img;
