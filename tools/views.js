// Four-view import: a PNG drawn in any pixel editor -> the character grids carveVox (src/31_carve.js) reads.
//   node tools/views.js sheet.png [NAME]      prints `const NAME = { pal, top, side, front, back };` to paste in src/34_views.js
// The sheet: one row, TOP, SIDE, FRONT, BACK, left to right, at one pixel per voxel, on a transparent background,
// with at least one empty column between views. TOP is sx wide and sy tall (front of the model at the left, x = 0),
// SIDE sx wide and sz tall, FRONT and BACK sy wide and sz tall, bottoms level. Every colour gets a palette character;
// add `glow: '..'` by hand for the ones that should light up at night. Plain node, 8-bit RGB/RGBA PNGs, no interlace.
const fs = require('fs'), zlib = require('zlib');
const [, , file, NAME = 'NEW_VIEWS'] = process.argv;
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
console.log('const ' + NAME + ' = {\n  pal: { ' + [...pal].map(([c, k]) => k + ': 0x' + c.toString(16).padStart(6, '0')).join(', ') + ' },\n' +
  [g('top', top), g('side', side), g('front', front), g('back', back)].join('\n') + '\n};');
