// ==== tools/title.js ====
// The start screen's art, rendered from the game's own models with the course-card renderer (tools/thumbs/render.js).
//   node tools/title.js        -> src/74_title_art.js: TITLE_ART = { name: { w, h, ax, ay, src } }
// ax/ay is the sprite's anchor (a model's foot). Names starting w / p are the landscape / portrait sizes: L0..L9 the
// logo's letters (adv = how far on the next one sits), K<pose> Kiko from behind, ledge the snow he stands on.
// c0..c3 clouds, m_* landmarks. tools/title/glyphs.json holds the letter shapes: the logo font (Saira Extra Condensed
// 900) sampled 30 cells tall. Rerun after changing Kiko, a landmark or this file. The scene itself is src/75_title.js.
const fs = require('fs'), zlib = require('zlib'), ROOT = __dirname + '/..', OUT = ROOT + '/src/74_title_art.js';
const { A, World, render } = require(ROOT + '/tools/thumbs/render.js'), GL = JSON.parse(fs.readFileSync(__dirname + '/title/glyphs.json'));
const KEY = 0x01fe01, ART = {}, INK = 0x161422;
const T = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function rgba(w, h, get) { const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = get(x, y), o = y * (w * 4 + 1) + 1 + x * 4; if (c === KEY) continue; raw[o] = c >> 16; raw[o + 1] = c >> 8 & 255; raw[o + 2] = c & 255; raw[o + 3] = 255; }
  const ch = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const q = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(q)); return Buffer.concat([l, q, c]); }, ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(raw, { level: 9 })), ch('IEND', Buffer.alloc(0))]); }
// o: scale, yaw, pitch, at (point of the model to anchor on; default the middle of its foot), ink (outline), light, roll
function sprite(name, v, o = {}) {
  if (typeof v === 'string') v = A.MODEL_DEFS[v].build(true); const s = o.scale || 1, D = Math.ceil(Math.hypot(v.sx, v.sy, v.sz) * s) + 12, W = new World(v.sx + 2, v.sy + 2, v.sz + 2);
  W.items.push({ outline: false }); for (let z = 0; z < v.sz; z++) for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) { const i = v.i(x, y, z); if (v.f[i]) W.set(x + 1, y + 1, z + 1, v.c[i], v.f[i], 1); }
  const at = o.at || [v.sx / 2, v.sy / 2, 0], look = [v.sx / 2 + 1, v.sy / 2 + 1, v.sz / 2 + 1]; let P;
  const im = render(W, { w: D, h: D, scale: s, yaw: o.yaw == null ? -10 : o.yaw, pitch: o.pitch == null ? 14 : o.pitch, look, light: o.light || [-0.6, -0.5, 0.6], bg: (c) => c.fill(KEY), fx: (out, w, h, proj) => { P = proj(at[0] + 1, at[1] + 1, at[2] + 1); } });
  const src = im.col, get = (x, y) => x < 0 || y < 0 || x >= D || y >= D ? KEY : src[y * D + x], n = o.ink == null ? 1 : o.ink, col = src.slice(); let cur = src;
  for (let q = 0; q < n; q++) { const prev = cur.slice(); for (let y = 1; y < D - 1; y++) for (let x = 1; x < D - 1; x++) { const p = y * D + x; if (prev[p] === KEY && (prev[p - 1] !== KEY || prev[p + 1] !== KEY || prev[p - D] !== KEY || prev[p + D] !== KEY)) col[p] = INK; } cur = col.slice(); }
  let x0 = D, y0 = D, x1 = 0, y1 = 0; for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) if (col[y * D + x] !== KEY) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1; ART[name] = { w, h, ax: Math.round(P[0] - x0), ay: Math.round(P[1] - y0), src: 'data:image/png;base64,' + rgba(w, h, (x, y) => col[(y + y0) * D + x + x0]).toString('base64') };
}
// ---- the logo, one letter at a time: the game's logo font cut in voxels, leaning like it does today, snow on every ledge ----
const DEEP = 7, SH = 5;
function letter(c, i) { const G = GL[c], H = G.length, W = G[0].length, v = new A.Vox(W + SH + 2, DEEP + 2, H + 4), ice = i > 5, on = (x, y) => y >= 0 && y < H && x >= 0 && x < W && G[y][x] === '#';
  const face = ice ? 0x3ccdf8 : 0xffffff, low = ice ? 0x22a6e0 : 0xdce8f6, side = ice ? 0x1b56b8 : 0xff3d7f;
  for (let y = 0; y < H; y++) { const z = H - 1 - y, sh = Math.round(z / H * SH); for (let x = 0; x < W; x++) if (on(x, y)) { const top = !on(x, y - 1); for (let d = 1; d <= DEEP; d++) v.set(x + sh + 1, d, z, d === 1 ? (z < 5 ? low : face) : side, d === 1 ? 2 : 1);
        if (top) { const t = 1 + (A.hashf(x + sh >> 1, y, i + 3) < .6 ? 1 : 0); for (let k = 0; k < t; k++) for (let d = k ? 1 : 0; d <= DEEP - k + 1; d++) v.set(x + sh + 1, d, z + 1 + k, 0xffffff, 3); if (A.hashf(x + sh, y, i) < .4) v.set(x + sh + 1, 0, z, 0xf2f8ff, 3); } } }
  return v; }
[...'POWDERLINE'].forEach((c, i) => { const n = 'L' + i, v = letter(c, i), at = [0, 1, 0]; sprite('w' + n, v, { scale: 2, yaw: -14, pitch: 10, at, light: [.4, -.7, .5] }); sprite('p' + n, v, { scale: 1.42, yaw: -14, pitch: 10, at, light: [.4, -.7, .5] }); ART['w' + n].adv = Math.round((GL[c][0].length + 1.6) * 2 * Math.cos(.244)); ART['p' + n].adv = Math.round((GL[c][0].length + 1.4) * 1.42 * Math.cos(.244)); });
// ---- Kiko from behind, big ----
for (const p of ['ride', 'crouch', 'air', 'grab1']) for (const [k, s] of [['w', 4], ['p', 3.4]]) sprite(k + 'K' + p, A.vRider('player', p), { scale: s, yaw: -24, pitch: 16, ink: 2, at: [12.5, 8.5, 0], light: [.5, .4, .5] });
// ---- the landmarks that poke out of the clouds ----
for (const [k, m, scale, yaw] of [['glass', 'wingbig', 1.6, 20], ['hoodoo', 'hd_hoodoo3', 1.4, 20], ['lantern', 'lr_pagoda', .95, 30], ['coast', 'tn_harbour_light', 1.7, 20]]) sprite('m_' + k, m, { scale, yaw, pitch: 10 });
// ---- clouds: lumps of voxels, lit from above ----
for (let n = 0; n < 4; n++) { const X = 76, Y = 28, Z = 24, v = new A.Vox(X, Y, Z), r = (k) => A.hashf(n, k, 77), B = [[38, 14, 5, 21, 10, 14]]; for (let k = 0; k < 9; k++) B.push([15 + r(k) * 46, 10 + r(k + 20) * 8, 3 + r(k + 40) * 3, 7 + r(k + 60) * 7, 6 + r(k + 80) * 3, 5 + r(k + 90) * 9]);
  for (let z = 0; z < Z; z++) for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) for (const [a, b, c, p, q, s] of B) if (((x + .5 - a) / p) ** 2 + ((y + .5 - b) / q) ** 2 + ((z + .5 - c) / s) ** 2 <= 1) { v.set(x, y, z, z > 14 ? 0xffffff : z > 9 ? 0xf1f3fb : z > 5 ? 0xe0e4f3 : 0xced5ea, 3); break; }
  sprite('c' + n, v, { scale: 3, yaw: 0, pitch: 16, ink: 0, light: [.2, -.4, .8] }); }
// ---- the ledge Kiko stands on: a cornice of snow in big steps, with the summit flag ----
{ const X = 74, Y = 34, Z = 30, v = new A.Vox(X, Y, Z); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) { const e = 25 + 5 * Math.sin(x * .13 + 1) + 2.5 * (A.hashf(x >> 2, 1, 5) - .5) - Math.pow(Math.max(0, x - 44) / 9, 2) * 1.1; if (y > e) continue; const h = Math.round((17 + y * .2 - Math.pow(Math.max(0, x - 40) / 11, 2.2) + 1.6 * Math.sin(x * .13 + y * .16)) / 3) * 3 + 1; for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? (A.hashf(x >> 1, y >> 1, 4) < .06 ? 0xe9effa : 0xffffff) : z > h - 4 ? 0xcfdaf2 : 0xa9b9e2, 3); }
  for (const [q, s] of [['w', 4], ['p', 3.4]]) sprite(q + 'ledge', v, { scale: s, yaw: -24, pitch: 16, ink: 0, at: [30, 17, 21], light: [.5, .4, .5] }); }
fs.writeFileSync(OUT, '// ==== 74_title_art.js ====\n// generated by tools/title.js, do not edit: the start screen\'s sprites, w, h, anchor and a PNG each\nconst TITLE_ART = ' + JSON.stringify(ART).replace(/\},"/g, '},\n"') + ';\n');
console.log(Object.keys(ART).length + ' sprites, ' + (fs.statSync(OUT).size / 1024 | 0) + ' KB');
