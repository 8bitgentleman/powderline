const { A, World, render, bands, ridge, fxArc, fxShadow, kicker } = require('../render.js');
const W = new World(220, 240, 110);
// foreground run: a slope falling left to right (y 0..60); behind it the ground drops to a village shelf
const H = (x, y0) => { const y = y0 - 70; const run = 44 + (220 - x) * 0.2 * 0 - x * 0.18 + Math.sin(x * 0.06) * 1.5;
  const shelf = 20 - x * 0.06 + Math.sin(x * 0.05 + y * 0.07) * 1.5;
  const t = Math.min(1, Math.max(0, (y - 52) / 16)); return run * (1 - t) + shelf * t; };
const SNOW = (x, y, z, top) => top ? (A.hashf(x, y, 5) < 0.12 ? 0xdde8f4 : 0xf6faff) : 0xe9f1fa;
for (let y = 0; y < W.Y; y++) for (let x = 0; x < W.X; x++) W.column(x, y, Math.max(1, Math.round(H(x, y))), SNOW);
for (let y = 0; y < 120; y++) for (let x = 0; x < W.X; x++) if ((y % 3) === 0) { const z = W.top(x, y) - 1; W.set(x, y, z, 0xe6eef8, 3, 0); }
const at = (x, y) => W.top(x, y + 70); const put0 = W.put.bind(W); W.put = (v, x, y, z, o) => put0(v, x, y + 70, z, o);
// village shelf
W.put('vh_chalet2', 70, 120, at(70, 120));
W.put('vh_chalet', 108, 132, at(108, 132), { rot: 1 });
W.put('vh_barn', 150, 122, at(150, 122));
W.put('vh_chapel', 190, 140, at(190, 140), { rot: 0 });
for (const [x, y, n] of [[16, 150, 'snowspruce2'], [30, 128, 'snowspruce0'], [44, 154, 'snowspruce1'], [128, 152, 'snowspruce2'], [210, 120, 'snowspruce0'], [168, 156, 'snowspruce1'], [88, 158, 'snowspruce0']]) W.put(n, x, y, at(x, y));
// chairlift: tower on the shelf with a cable and two chairs
const tz = at(40, 96); W.put('prop_lifttower', 40, 96, tz, { rot: 1 });
for (let x = 0; x < 220; x++) { const z = tz + 38 - x * 0.16 + Math.pow((x - 40) / 60, 2) * 2; W.set(x, 166, Math.round(z), 0x2a2838, 1, 999); }
W.items[999] = { outline: false };
W.put('prop_chair1', 72, 96, Math.round(tz + 38 - 72 * 0.16) - 9, { rot: 1 });
W.put('prop_chair0', 170, 96, Math.round(tz + 38 - 170 * 0.16) - 9, { rot: 1 });
// run: spruce on the left edge, flags, kicker, Kiko high in the air
W.put('snowspruce2', 10, 30, at(10, 30)); W.put('snowspruce0', 24, 50, at(24, 50));
W.put('parkflag', 66, 14, at(66, 14)); W.put('parkflag2', 66, 44, at(66, 44));
kicker(W, 92, 6, 26, 20, 12, (x, y) => W.top(x, y + 70), 70);
const lip = [92, 16 + 70, at(91, 16) + 0]; const RZ = at(126, 16) + 36; W.put(A.vRider('player', 'grab1'), 126, 16, RZ, { rot: 2, roll: 22, halo: 0xffffff, name: 'kiko' });
W.put('prop_trailsign', 176, 20, at(176, 20), { rot: 1 });
W.put('snowman', 200, 44, at(200, 44));
const arc = []; for (let t = 0; t <= 1; t += 0.004) { const x = lip[0] + (126 - lip[0]) * t; arc.push([x, lip[1], lip[2] + (RZ + 4 - lip[2]) * (1 - (1 - t) * (1 - t))]); }
const img = render(W, {
  fx: (out, w, h, proj) => {  fxShadow(out, w, h, proj, 132, 16 + 70, at(132, 16), 9, 2); fxArc(out, w, h, proj, arc.slice(0, -40), 0xff3d54, 4); },
  w: 256, h: 144, scale: 1.7, yaw: -10, pitch: 14, look: [118, 128, 46], sun: [0.45, 0.35, 0.55], light: [-0.6, -0.5, 0.6],
  bg: (c, w, h) => { bands(c, w, h, [[0, 0x3d9de6], [0.12, 0x55aeec], [0.24, 0x72bff0], [0.34, 0x92d0f3], [0.42, 0xb4e0f6]]);
    ridge(c, w, h, { seed: 3, base: 0.62, peaks: [[0.12, 0.14, 0.22], [0.45, 0.22, 0.2], [0.8, 0.06, 0.28]], lit: 0x96a9cc, dark: 0x7083ab, snowLit: 0xf4f8ff, snowDark: 0xc6d5ed, snow: 0.32, jag: 3 }); },
});
require('../lib.js').last = img;
