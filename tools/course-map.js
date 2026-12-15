// Full course maps: one PNG poster per course in build/maps/, the whole run in one picture, painted by the game's
// own code.   node tools/course-map.js [id ...] [--out build/maps] [--units 2] [--ground 4] [--force]
// Each poster has the course's true shape from above (small, left; orange ticks mark the column breaks) and the run
// unrolled into columns, read left to right, each downhill top to bottom, the centre line straight down the middle.
// --units: world units a pixel (1 = the game's own scale; 2 by default). --ground: world units per painted block of
// snow (4 by default, a sixteenth of the painter's work at full detail; the snow is soft anyway, objects stay sharp).
// No browser and no npm packages: it runs the course builder and the ground painter in node (the same script the
// paint worker runs, 64_paint_worker.js), so the snow, rooms, cues, crevasses and canyons are the game's own pixels.
// Scenery, rails and kickers are the game's voxel models, sprite-stacked in software as bakeModel does (12_stack.js)
// but straight from above: no camera tilt, each slice lifted, outlined, with its shadow.
// Only courses that changed are drawn (keys in build/maps/.keys.json: a build that changed nothing a map shows costs
// a second or two). The columns of the changed courses are drawn on every core at once, a process each.
// Left out: the time of day's light (every map is daylit, so layouts read the same), riders, lift cars and cables,
// movers, particles, and the side walls of rock and ice reliefs (61_depth.js; their footprint shows).
// PL_MAPS=1 ./build.sh runs this after the bundle (opt-in: a plain ./build.sh skips it).
// --lab <name>: add a dev-lab course (49_lab.js LAB, e.g. --lab plaza5) and draw it with the rest
// (alone if no ids are given). The build never draws lab courses.
// Each poster also gets <id>.layout.json (its columns' geometry) for overlays such as tools/course-markup.py.
const fs = require('fs'), vm = require('vm'), zlib = require('zlib'), path = require('path'), crypto = require('crypto'), os = require('os');
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const OUT = arg('--out', 'build/maps'), K = Math.max(1, Math.round(+arg('--units', 2))), FORCE = argv.includes('--force');
const GQ = Math.max(K, Math.round(+arg('--ground', Math.max(K, 4))));
const ids = argv.filter((a, i) => !a.startsWith('-') && !(i > 0 && /^--(out|units|ground|cols|lab)$/.test(argv[i - 1])));
const LABN = arg('--lab', '');
const TMP = path.join(OUT, '.parts-' + (process.env.PL_MAP_RUN || process.pid)), VER = process.env.PL_VER || '';
const noop = () => {};
// the worker's script: everything up to the sound (course building, models, world, the painter)
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).sort().map(f => 'vendor/' + f)
  .concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && f < '70_').sort().map(f => 'src/' + f));

function loadGame() {
  // a canvas that keeps what putImageData gives it: that is how a voxel model's slices come out (Vox.toModel)
  const fakeCanvas = () => {
    const cv = { width: 0, height: 0, img: null, style: {} };
    const ctx = new Proxy({}, {
      get: (o, k) => {
        if (k === 'createImageData') return (w, h) => { if (typeof w === 'object') { h = w.height; w = w.width; } return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; };
        if (k === 'getImageData') return (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
        if (k === 'putImageData') return (img) => { cv.img = img; };
        if (k === 'createRadialGradient' || k === 'createLinearGradient' || k === 'createPattern') return () => ({ addColorStop: noop });
        if (k === 'measureText') return () => ({ width: 0 });
        if (k === 'canvas') return cv;
        return k in o ? o[k] : noop;
      },
      set: (o, k, v) => { o[k] = v; return true; },
    });
    cv.getContext = () => ctx;
    return cv;
  };
  class ImageData { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } }
  const sb = { console, Math, performance, ImageData, document: { createElement: fakeCanvas }, API: null };
  vm.createContext(sb);
  vm.runInContext(files.map(f => fs.readFileSync(f, 'utf8')).join('\n') +
    '\nif (' + JSON.stringify(LABN) + ' && LAB[' + JSON.stringify(LABN) + ']) COURSES.push(LAB[' + JSON.stringify(LABN) + ']);' +
    '\nAPI = { COURSES, buildCourse, buildWorld, depthInit, chunkJob, trackPoint, locateAny, CS, SH_DX, SH_DY, OUTLINE, OB_NOCOL, OB_HANG, STEP };', sb);
  return sb.API;
}

// ---------- png ----------
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'ascii'); data.copy(b, 8);
  b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b;
}
function png(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

const A = loadGame();
const DEPTH = [26, 32, 54]; // what shows through a canyon or crevasse where the ground is see-through
const BG = [27, 32, 48], INK = [232, 238, 248], DIM = [150, 170, 205];

// ---------- a 5 x 7 pixel font for the labels ----------
const GLYPHS = {
  A: '0111010001100011111110001100011000110001', B: '1111010001100011111010001100011000111110', C: '0111010001100001000010000100001000101110',
  D: '1111010001100011000110001100011000111110', E: '1111110000100001111010000100001000011111', F: '1111110000100001111010000100001000010000',
  G: '0111010001100001011110001100011000101111', H: '1000110001100011111110001100011000110001', I: '0111000100001000010000100001000010001110',
  J: '0011100010000100001000010100101001001100', K: '1000110010101001100010100100101000110001', L: '1000010000100001000010000100001000011111',
  M: '1000111011101011010110001100011000110001', N: '1000111001101011001110001100011000110001', O: '0111010001100011000110001100011000101110',
  P: '1111010001100011111010000100001000010000', Q: '0111010001100011000110101100101001001101', R: '1111010001100011111010100100101000110001',
  S: '0111110000100000111000001000010000111110', T: '1111100100001000010000100001000010000100', U: '1000110001100011000110001100011000101110',
  V: '1000110001100011000110001010100101000100', W: '1000110001100011010110101101011101110001', X: '1000110001010100010001010100011000110001',
  Y: '1000110001010100010000100001000010000100', Z: '1111100001000100010001000100001000011111',
  0: '0111010001100111010111001100011000101110', 1: '0010001100001000010000100001000010001110', 2: '0111010001000010001000100010001000011111',
  3: '1111100010001000001000001000011000101110', 4: '0001000110010101001011111000100001000010', 5: '1111110000111100000100001000011000101110',
  6: '0011001000100001111010001100011000101110', 7: '1111100001000100010001000010000100001000', 8: '0111010001100010111010001100011000101110',
  9: '0111010001100010111100001000010001001100', '.': '0000000000000000000000000000000110001100', '-': '0000000000000001111100000000000000000000',
  ',': '0000000000000000000000000011000010001000', ':': '0000001100011000000000110001100000000000', '/': '0000100010000100010001000010001000000000',
  "'": '0010000100010000000000000000000000000000', '(': '0001000100010000100001000001000001000001', ')': '0100000100000100001000010001000100010000',
};
// GLYPHS rows are 5 wide and 8 tall (the last row is blank or a descender)
function text(img, W, H, x, y, s, col, sc) {
  sc = sc || 2;
  for (const ch of String(s).toUpperCase()) {
    const g = GLYPHS[ch];
    if (g) for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) if (g[r * 5 + c] === '1')
      for (let b = 0; b < sc; b++) for (let a = 0; a < sc; a++) { const X = x + c * sc + a, Y = y + r * sc + b; if (X >= 0 && Y >= 0 && X < W && Y < H) img.set(col, (Y * W + X) * 3); }
    x += 6 * sc;
  }
  return x;
}

// ---------- drawing voxel models from above ----------
// a model's slices turned by a, at k world units a pixel, each lifted one game pixel per level:
// put(x, y, r, g, b, level) for each pixel a slice covers (x, y from the model's foot, unlifted)
function stack(m, a, k, put, step) {
  const { sw, sh, n } = m, d = m.strip.img.data, SW = m.strip.img.width, c = Math.cos(a), s = Math.sin(a);
  const R = Math.ceil((Math.hypot(sw, sh) / 2 + 1) / k);
  for (let z = 0; z < n; z += step || 1) for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const X = (x + 0.5) * k, Y = (y + 0.5) * k;
    const ix = Math.floor(c * X + s * Y + sw / 2), iy = Math.floor(-s * X + c * Y + sh / 2);
    if (ix < 0 || iy < 0 || ix >= sw || iy >= sh) continue;
    const p = (iy * SW + z * sw + ix) * 4; if (d[p + 3] < 110) continue;
    put(x, y, d[p], d[p + 1], d[p + 2], z);
  }
}
// objects ({ m, u, v, a, z0, key } in pixels of this picture) onto img: shadows first, then back to front, outlined
function drawObjects(img, W, H, objs, k) {
  objs.sort((p, q) => p.key - q.key);
  const sh = new Uint8Array(W * H);
  for (const ob of objs) {
    if (ob.m.shadow === false) continue;
    const bu = ob.u + ob.z0 * A.SH_DX, bv = ob.v + ob.z0 * A.SH_DY;
    stack(ob.m, ob.a, k, (x, y, r, g, b, z) => {
      const X = Math.round(bu + x + z * A.SH_DX / k), Y = Math.round(bv + y + z * A.SH_DY / k);
      if (X >= 0 && Y >= 0 && X < W && Y < H) sh[Y * W + X] = 1;
    }, ob.m.n > 14 ? 2 : 1);
  }
  for (let i = 0; i < W * H; i++) if (sh[i]) { const q = i * 3; img[q] *= 0.7; img[q + 1] *= 0.72; img[q + 2] *= 0.8; }
  for (const ob of objs) {
    const m = ob.m, R = Math.ceil((Math.hypot(m.sw, m.sh) / 2 + 1) / k), L = Math.ceil(m.n / k);
    const bw = 2 * R + 3, bh = 2 * R + L + 3, ax = R + 1, ay = R + L + 1, buf = new Uint8ClampedArray(bw * bh * 4);
    stack(m, ob.a, k, (x, y, r, g, b, z) => { const p = ((ay + y - Math.round(z / k)) * bw + ax + x) * 4; buf[p] = r; buf[p + 1] = g; buf[p + 2] = b; buf[p + 3] = 255; });
    const ou = Math.round(ob.u) - ax, ov = Math.round(ob.v - ob.z0) - ay, oa = m.outline === false ? 0 : m.outline === 'soft' ? 120 / 255 : 215 / 255;
    const on = (xx, yy) => xx >= 0 && yy >= 0 && xx < bw && yy < bh && buf[(yy * bw + xx) * 4 + 3];
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const X = ou + x, Y = ov + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const p = (y * bw + x) * 4, q = (Y * W + X) * 3;
      if (buf[p + 3]) { img[q] = buf[p]; img[q + 1] = buf[p + 1]; img[q + 2] = buf[p + 2]; continue; }
      if (oa && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) for (let j = 0; j < 3; j++) img[q + j] += (A.OUTLINE[j] - img[q + j]) * oa;
    }
  }
}

// ---------- the layout of one course's poster ----------
// A title bar, the course's true shape (the run turned to go down, fitted to the columns' height), then the run in
// columns: as many as make the poster about as tall as it is wide
const MARGIN = 230;          // world units of backcountry kept past the widest piste edge
const GAP = 18, PAD = 16, TOP = 44;
function setup(def) {
  const C = A.buildCourse(def); A.depthInit(C);
  const W = A.buildWorld(C);
  let hwMax = 0; for (let i = 0; i < C.n; i++) hwMax = Math.max(hwMax, C.hw[i]);
  const LW = Math.min(900, hwMax + MARGIN);   // half width of a column, world units
  const colW = Math.ceil(2 * LW / K), ncol = Math.max(1, Math.round(Math.sqrt(C.len / K / (colW + GAP) * 0.8)));
  const colS = Math.ceil(C.len / ncol), colH = Math.ceil(colS / K);
  const P0 = A.trackPoint(C, 0, 0), P1 = A.trackPoint(C, C.len, 0), rot = Math.PI / 2 - Math.atan2(P1.y - P0.y, P1.x - P0.x);
  const rc = Math.cos(rot), rs = Math.sin(rot);
  let ou0 = Infinity, ov0 = Infinity, ou1 = -Infinity, ov1 = -Infinity;
  for (let s = 0; s <= C.len; s += 40) for (const sd of [-1, 1]) {
    const q = A.trackPoint(C, s, sd * LW), u = q.x * rc - q.y * rs, v = q.x * rs + q.y * rc;
    ou0 = Math.min(ou0, u); ou1 = Math.max(ou1, u); ov0 = Math.min(ov0, v); ov1 = Math.max(ov1, v);
  }
  const KO = Math.max((ov1 - ov0) / colH, (ou1 - ou0) / (colW * 2.2));
  return { def, C, W, LW, colW, ncol, colS, colH, rc, rs, ou0, ov0, KO, ovW: Math.ceil((ou1 - ou0) / KO), ovH: Math.ceil((ov1 - ov0) / KO) };
}

// ---------- one column: the ground from the game's painter, then the objects ----------
function renderColumn(L, c) {
  const { C, W, LW, colW, colS, colH } = L, G = { C }, CS = A.CS, cache = new Map();
  const ground = (x, y, out, o) => {
    const wx = Math.floor(x), wy = Math.floor(y), cx = Math.floor(wx / CS), cy = Math.floor(wy / CS), key = cx * 100003 + cy;
    let d = cache.get(key); if (!d) { d = A.chunkJob(G, cx, cy).pixels(GQ).slice(); cache.set(key, d); }
    const px = wx - cx * CS, py = wy - cy * CS, p = ((py - py % GQ) * CS + (px - px % GQ)) * 4, a = d[p + 3] / 255;
    out[o] = d[p] * a + DEPTH[0] * (1 - a); out[o + 1] = d[p + 1] * a + DEPTH[1] * (1 - a); out[o + 2] = d[p + 2] * a + DEPTH[2] * (1 - a);
  };
  const s0 = c * colS, img = new Uint8ClampedArray(colW * colH * 3);
  for (let v = 0; v < colH; v++) {
    const s = s0 + (v + 0.5) * K;
    if (s > C.len) { for (let u = 0; u < colW; u++) img.set(BG, (v * colW + u) * 3); continue; }
    for (let u = 0; u < colW; u++) { const p = A.trackPoint(C, s, LW - (u + 0.5) * K); ground(p.x, p.y, img, (v * colW + u) * 3); }
  }
  const objs = [];
  for (let o = 0; o < W.ox.length; o++) {
    const m = W.models[W.om[o]]; if (!m || !m.strip || !m.strip.img) continue;
    const q = A.locateAny(C, W.ox[o], W.oy[o]); if (q.i < 0) continue;
    if (q.s < s0 - 60 || q.s > s0 + colS + 60 || Math.abs(q.lat) > LW + 60) continue;
    // turned with the run: the run's direction points down the column
    const v = (q.s - s0) / K;
    objs.push({ m, u: (LW - q.lat) / K, v, a: W.orot[o] - C.a[q.i] + Math.PI / 2, z0: W.oz0[o] / K, key: v - ((W.ofl[o] & A.OB_NOCOL ? 40 : 0) - (W.ofl[o] & A.OB_HANG ? 40 : 0)) / K });
  }
  drawObjects(img, colW, colH, objs, K);
  return img;
}

// ---------- the poster: columns, the true shape (sampled from the columns), labels ----------
function assemble(L, cols) {
  const { def, C, LW, colW, ncol, colS, colH, rc, rs, ou0, ov0, KO, ovW, ovH } = L;
  const PW = PAD + ovW + GAP * 2 + ncol * colW + (ncol - 1) * GAP + PAD, PH = TOP + colH + PAD + 22;
  const img = new Uint8ClampedArray(PW * PH * 3);
  for (let i = 0; i < PW * PH; i++) img.set(BG, i * 3);
  const X0 = PAD + ovW + GAP * 2;
  for (let c = 0; c < ncol; c++) {
    const x0 = X0 + c * (colW + GAP);
    for (let v = 0; v < colH; v++) img.set(cols[c].subarray(v * colW * 3, (v + 1) * colW * 3), ((TOP + v) * PW + x0) * 3);
    text(img, PW, PH, x0, TOP + colH + 6, Math.round(c * colS) + ' - ' + Math.round(Math.min(C.len, (c + 1) * colS)), DIM);
  }
  for (let v = 0; v < ovH; v++) for (let u = 0; u < ovW; u++) {
    const U = ou0 + (u + 0.5) * KO, V = ov0 + (v + 0.5) * KO, q = A.locateAny(C, U * rc + V * rs, -U * rs + V * rc);
    if (q.i < 0 || Math.abs(q.lat) > LW || q.s < 0 || q.s >= C.len) continue;
    const c = Math.min(ncol - 1, Math.floor(q.s / colS)), cv = Math.min(colH - 1, Math.floor((q.s - c * colS) / K)), cu = Math.min(colW - 1, Math.floor((LW - q.lat) / K));
    img.set(cols[c].subarray((cv * colW + cu) * 3, (cv * colW + cu) * 3 + 3), ((TOP + v) * PW + PAD + u) * 3);
  }
  // column breaks marked on the shape, so the two halves of the poster can be matched up
  for (let c = 1; c < ncol; c++) for (let l = -LW; l <= LW; l += KO / 2) {
    const p = A.trackPoint(C, c * colS, l), u = Math.round(((p.x * rc - p.y * rs) - ou0) / KO), v = Math.round(((p.x * rs + p.y * rc) - ov0) / KO);
    if (u >= 0 && v >= 0 && u < ovW && v < ovH) img.set([255, 92, 40], ((TOP + v) * PW + PAD + u) * 3);
  }
  text(img, PW, PH, PAD, TOP + ovH + 6, 'whole course', DIM);
  const x = text(img, PW, PH, PAD, 12, def.name, INK, 3);
  text(img, PW, PH, x + 18, 18, [def.diff, def.tod, Math.round(C.len) + ' units long', K + ' units a pixel', VER].filter(Boolean).join('  /  '), DIM);
  const file = path.join(OUT, def.id + '.png');
  // the layout beside it, so a markup overlay (grid, labels) can find any (s, lat) on the poster:
  // x = x0 + c * (colW + gap) + (LW - lat) / K, y = top + (s - c * colS) / K, c = floor(s / colS)
  fs.writeFileSync(path.join(OUT, def.id + '.layout.json'), JSON.stringify({ x0: X0, top: TOP, colW, gap: GAP, colS, colH, ncol, LW, K, PW, PH, len: C.len }));
  fs.writeFileSync(file + '.tmp', png(PW, PH, img)); fs.renameSync(file + '.tmp', file);
  // a sidecar for markup sheets (grid, room names, features): where the columns sit, and what is where by s and lat.
  // A point (s, lat) is at x = X0 + c * (colW + GAP) + (LW - lat) / K, y = TOP + (s - c * colS) / K, c = floor(s / colS)
  const F = C.F, R = (F.room || []).map((m, k, L) => ({ id: m.name, s0: m.s, s1: k + 1 < L.length ? L[k + 1].s : C.len }));
  fs.writeFileSync(path.join(OUT, def.id + '.json'), JSON.stringify({ PW, PH, X0, TOP, GAP, colW, colH, colS, ncol, K, LW, len: C.len,
    rooms: R,
    kick: F.kick.map(k => ({ s: k.s, lat: k.lat, size: k.size, lip: !!k.lip, cut: !!k.gap })), gap: (F.gap || []).map(g => ({ s: g.s, ls: g.ls, len: g.len })),
    rail: F.rail.map(q => ({ s: q.s, len: q.len, lat: q.lat, items: (q.items || []).length })), gate: F.gate.map(g => g.s) }));
  // where things are on the poster, for overlays (tools/course-markup.py): column c shows s from c * colS, x = X0 +
  // c * (colW + GAP) + (LW - lat) / K, y = TOP + (s - c * colS) / K
  fs.writeFileSync(path.join(OUT, def.id + '.layout.json'), JSON.stringify({ id: def.id, name: def.name, len: C.len, X0, TOP, GAP, colW, colH, colS, ncol, LW, K, PW, PH }));
  return file + '  ' + PW + ' x ' + PH + ' px, ' + ncol + ' columns';
}

// ---------- a worker: some columns of one course, written raw to build/maps/.parts ----------
if (process.env.PL_MAP_CHILD) {
  const L = setup(A.COURSES.find(d => d.id === ids[0]));
  for (const c of arg('--cols', '').split(',').map(Number)) fs.writeFileSync(path.join(TMP, L.def.id + '.' + c + '.rgb'), renderColumn(L, c));
  process.exit(0);
}

// ---------- the main process: which courses changed, share out their columns, put each poster together ----------
// A course's key hashes its own shape and data, every object in its world with its model's pixels, and the code
// that paints (vendor/ and src/ up to the sound, except 40_course.js, whose effect is in the course data, and the
// physics and rivals, which draw nothing here)
const t0 = Date.now();
const code = crypto.createHash('sha1').update('units ' + K + ' ground ' + GQ);
for (const f of files.concat([__filename])) if (!/\/(40_course|50_sim|51_run|51_bots|52_rivals)\.js$/.test(f)) code.update(f).update(fs.readFileSync(f));
const codeKey = code.digest('hex');
if (LABN && !A.COURSES.some(d => d.id === 'lab_' + LABN)) { console.error('course-map: no lab course ' + LABN); process.exit(1); }
const all = A.COURSES.map(d => d.id), want = ids.length ? ids : LABN ? ['lab_' + LABN] : all, bad = want.filter(id => !all.includes(id));
if (bad.length) { console.error('course-map: no course ' + bad.join(', ') + ' (have ' + all.join(', ') + ')'); process.exit(1); }
const keyFile = path.join(OUT, '.keys.json');
let keys = {}; try { keys = JSON.parse(fs.readFileSync(keyFile, 'utf8')); } catch (e) {}
const mHash = new Map(), todo = [];
for (const def of A.COURSES.filter(d => want.includes(d.id))) {
  const L = setup(def), { C, W } = L, h = crypto.createHash('sha1').update(codeKey);
  h.update(JSON.stringify(def, (k, v) => typeof v === 'function' ? String(v) : v));
  for (const k of Object.keys(C).sort()) { const v = C[k]; if (ArrayBuffer.isView(v)) h.update(k).update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); }
  try { h.update(JSON.stringify(C.F)); } catch (e) {}
  for (const k of ['ox', 'oy', 'orot', 'oz0', 'ofl', 'om']) h.update(JSON.stringify(Array.from(W[k])));
  for (const m of W.models) {
    if (!mHash.has(m)) mHash.set(m, m.strip && m.strip.img ? crypto.createHash('sha1').update(m.strip.img.data).digest('hex') : '-');
    h.update(mHash.get(m));
  }
  L.key = h.digest('hex').slice(0, 16);
  if (FORCE || keys[def.id] !== L.key || !fs.existsSync(path.join(OUT, def.id + '.png'))) todo.push(L);
}
if (!todo.length) { console.log('course maps up to date in ' + OUT + '/ (' + want.join(', ') + '; checked in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)'); process.exit(0); }
fs.mkdirSync(TMP, { recursive: true });
console.log('course maps -> ' + OUT + '/ (' + todo.map(L => L.def.id).join(', ') + ' changed' + (want.length > todo.length ? ', ' + (want.length - todo.length) + ' unchanged' : '') + ')');
// jobs: a column each, run on every core at once (each process builds its course again, about a second)
const cores = Math.max(1, os.cpus().length), jobs = [];
for (const L of todo) { L.left = L.ncol; for (let c = 0; c < L.ncol; c++) jobs.push({ L, cs: [c] }); }
const { spawn } = require('child_process');
let running = 0, failed = 0;
const next = () => {
  if (!jobs.length) { if (!running) finish(); return; }
  const { L, cs } = jobs.shift(); running++;
  const p = spawn(process.execPath, [__filename, L.def.id, '--out', OUT, '--units', String(K), '--ground', String(GQ), '--cols', cs.join(',')].concat(LABN ? ['--lab', LABN] : []),
    { env: Object.assign({}, process.env, { PL_MAP_CHILD: '1', PL_MAP_RUN: String(process.pid) }), stdio: 'inherit' });
  p.on('exit', (code) => {
    running--;
    if (code) { failed++; L.bad = true; }
    if (--L.left === 0 && !L.bad) {
      const cols = []; for (let c = 0; c < L.ncol; c++) { const f = path.join(TMP, L.def.id + '.' + c + '.rgb'); cols.push(new Uint8Array(fs.readFileSync(f))); fs.unlinkSync(f); }
      console.log('  ' + assemble(L, cols) + ', ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
      try { keys = JSON.parse(fs.readFileSync(keyFile, 'utf8')); } catch (e) {}
      keys[L.def.id] = L.key; fs.writeFileSync(keyFile, JSON.stringify(keys, null, 1));
    }
    next();
  });
};
const finish = () => {
  try { fs.rmdirSync(TMP); } catch (e) {}
  console.log('course maps done in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s' + (failed ? ', ' + failed + ' jobs failed' : ''));
  if (failed) process.exit(1);
};
for (let i = 0; i < Math.min(cores, jobs.length); i++) next();
