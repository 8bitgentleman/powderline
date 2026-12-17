// Four-view import: a 1:1 PNG of four views -> the character grids carveVox (src/31_carve.js) reads. Props are
// normally written as grids in code (docs/carve.md); this is for when the views already exist as an image.
//   node tools/views.js sheet.png [NAME]      prints `const NAME = { pal, top, side, front, back };` to paste in src/34_views.js
//   node tools/views.js sheet.png NAME --write --model prop_x [--round Z] [--glow ab] [--col R|HX,HY] [--n 48]
//       writes it into src/34_views.js (replacing an earlier NAME) with a def() for the model if it has none; then
//       `node tools/pl.js turn prop_x --views NAME` shows the drawn views and the carved model at 8 angles.
// The sheet: one row, TOP, SIDE, FRONT, BACK, left to right, at one pixel per voxel, on a transparent background,
// with at least one empty column between views. TOP is sx wide and sy tall (front of the model at the left, x = 0),
// SIDE sx wide and sz tall, FRONT and BACK sy wide and sz tall, bottoms level. Every colour gets a palette character;
// add `glow: '..'` by hand for the ones that should light up at night. Plain node, 8-bit RGB/RGBA PNGs, no interlace.
const fs = require('fs'), zlib = require('zlib');
const argv = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { const k = argv[i].slice(2), v = argv[i + 1]; if (v == null || v.startsWith('--')) opt[k] = true; else { opt[k] = v; i++; } } else pos.push(argv[i]); }
const [file, NAME = 'NEW_VIEWS'] = pos;
if (!file) { console.error('usage: node tools/views.js sheet.png [NAME]'); process.exit(1); }

function readPng(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error('need 8-bit, non-interlaced'); }
    else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0; if (!bpp) throw new Error('need an RGB or RGBA PNG');
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(w * h * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], row = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? row[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      row[i] = (row[i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f]) & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) out[(y * w + x) * 4 + k] = k < bpp ? row[x * bpp + k] : 255;
    prev = row;
  }
  return { w, h, d: out };
}

const img = readPng(fs.readFileSync(file)), A = (x, y) => img.d[(y * img.w + x) * 4 + 3] > 127;
// split into views at empty columns, then crop each to its drawn rows
const views = []; let x0 = -1;
for (let x = 0; x <= img.w; x++) {
  let any = false; if (x < img.w) for (let y = 0; y < img.h; y++) if (A(x, y)) { any = true; break; }
  if (any && x0 < 0) x0 = x; else if (!any && x0 >= 0) { views.push([x0, x - 1]); x0 = -1; }
}
if (views.length !== 4) { console.error('found ' + views.length + ' views, need 4 (TOP, SIDE, FRONT, BACK) with empty columns between'); process.exit(1); }
const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=?@^~<>', pal = new Map();
const key = (x, y) => { const i = (y * img.w + x) * 4, c = (img.d[i] << 16) | (img.d[i + 1] << 8) | img.d[i + 2]; if (!pal.has(c)) pal.set(c, chars[pal.size]); return pal.get(c); };
const grids = views.map(([a, b]) => {
  let y0 = img.h, y1 = -1;
  for (let y = 0; y < img.h; y++) for (let x = a; x <= b; x++) if (A(x, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const rows = [];
  for (let y = y0; y <= y1; y++) { let s = ''; for (let x = a; x <= b; x++) s += A(x, y) ? key(x, y) : '.'; rows.push(s); }
  return rows;
});
if (pal.size > chars.length) { console.error('too many colours (' + pal.size + ')'); process.exit(1); }
const [top, side, front, back] = grids;
if (top[0].length !== side[0].length || front[0].length !== top.length || side.length !== front.length || back.length !== front.length)
  console.error('warning: sizes disagree: top ' + top[0].length + 'x' + top.length + ', side ' + side[0].length + 'x' + side.length + ', front ' + front[0].length + 'x' + front.length + ', back ' + back[0].length + 'x' + back.length);
const g = (n, rows) => '  ' + n + ': [\n' + rows.map(r => "    '" + r + "',").join('\n') + '\n  ],';
const block = 'const ' + NAME + ' = {\n  pal: { ' + [...pal].map(([c, k]) => k + ': 0x' + c.toString(16).padStart(6, '0')).join(', ') + ' },\n' +
  (opt.glow ? "  glow: '" + opt.glow + "',\n" : '') + [g('top', top), g('side', side), g('front', front), g('back', back)].join('\n') + '\n};';
if (!opt.write) { console.log(block); process.exit(0); }
// --write: into src/34_views.js, replacing an earlier block of the same name, plus a def() for the model
const path = require('path'), dst = path.join(__dirname, '..', 'src', '34_views.js');
let src = fs.readFileSync(dst, 'utf8');
const at = src.indexOf('const ' + NAME + ' = {');
if (at >= 0) src = src.slice(0, at) + block + src.slice(src.indexOf('\n};', at) + 3);
else src = src.replace(/\n*$/, '\n\n// ' + NAME + ': imported from ' + path.basename(file) + ' by tools/views.js\n' + block + '\n');
if (opt.model && !src.includes("def('" + opt.model + "'")) {
  const col = opt.col ? (String(opt.col).includes(',') ? '[' + opt.col + ']' : opt.col) : '[' + Math.ceil(top[0].length / 2) + ', ' + Math.ceil(top.length / 2) + ']';
  src += "def('" + opt.model + "', { N: " + (opt.n || 48) + ', col: ' + col + ", outline: 'soft' }, () => carveVox(" + NAME + (opt.round ? ', { round: ' + (opt.round === true ? 'true' : +opt.round) + ' }' : '') + '));\n';
}
fs.writeFileSync(dst, src);
console.log('wrote ' + NAME + (opt.model ? ' and ' + opt.model : '') + ' to src/34_views.js (' + top[0].length + ' x ' + top.length + ' x ' + side.length + ', ' + pal.size + ' colours)');
