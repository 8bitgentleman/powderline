// Side-on voxel diorama renderer for course-select thumbnails (mock tool).
// One world grid; items are game Vox models placed with a yaw of 0/1/2/3 quarter turns. Orthographic camera with a
// yaw and a pitch, every exposed face filled as a polygon at native resolution with a depth buffer, sun shadows by
// marching the grid, ink outline around props, 2D pixel-art sky and far ridges behind, emissive glow at night.
const fs = require('fs'), zlib = require('zlib');
const A = require('./load.js');

function shade(c, f) {
  const r = Math.min(255, ((c >> 16) & 255) * f), g = Math.min(255, ((c >> 8) & 255) * f), b = Math.min(255, (c & 255) * f);
  return (r << 16) | (g << 8) | b;
}
const mix = (a, b, t) => {
  const r = ((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t, g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t, bl = (a & 255) * (1 - t) + (b & 255) * t;
  return (r << 16) | (g << 8) | bl;
};

function rollVox(v, deg, axis) {
  const a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
  const S = Math.ceil(Math.hypot(v.sx, v.sz)) + 2, out = new A.Vox(S, v.sy, S);
  const cx = v.sx / 2, cz = v.sz / 2;
  for (let z = 0; z < S; z++) for (let y = 0; y < v.sy; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - S / 2, dz = z + 0.5 - S / 2;
    const sx = Math.floor(cx + dx * c + dz * sn), sz = Math.floor(cz - dx * sn + dz * c);
    if (sx < 0 || sz < 0 || sx >= v.sx || sz >= v.sz) continue;
    const i = v.i(sx, y, sz); if (!v.f[i]) continue; out.c[out.i(x, y, z)] = v.c[i]; out.f[out.i(x, y, z)] = v.f[i];
  }
  return out;
}
class World {
  constructor(X, Y, Z) { this.X = X; this.Y = Y; this.Z = Z; this.c = new Uint32Array(X * Y * Z); this.f = new Uint8Array(X * Y * Z); this.id = new Uint16Array(X * Y * Z); this.items = [{ name: 'terrain', outline: false }]; }
  i(x, y, z) { return x + this.X * (y + this.Y * z); }
  in(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.X && y < this.Y && z < this.Z; }
  get(x, y, z) { return this.in(x, y, z) ? this.f[this.i(x, y, z)] : 0; }
  set(x, y, z, c, fl, id) { if (!this.in(x, y, z)) return; const i = this.i(x, y, z); this.c[i] = c; this.f[i] = fl || 1; this.id[i] = id || 0; }
  // place a Vox: x,y = world position of the model's centre footprint, z = base; rot = quarter turns
  put(v, x, y, z, o = {}) {
    if (typeof v === 'string') { const d = A.MODEL_DEFS[v]; if (!d) throw new Error('no model ' + v); v = d.build(!!o.night); }
    if (o.roll) v = rollVox(v, o.roll);
    const id = this.items.length; this.items.push({ name: o.name || 'item', outline: o.outline !== false, glow: o.glow, halo: o.halo });
    const rot = ((o.rot || 0) % 4 + 4) % 4, flipX = !!o.flipX;
    const cx = v.sx / 2, cy = v.sy / 2;
    for (let k = 0; k < v.sz; k++) for (let j = 0; j < v.sy; j++) for (let i = 0; i < v.sx; i++) {
      const fl = v.f[v.i(i, j, k)]; if (!fl) continue;
      let dx = i + 0.5 - cx, dy = j + 0.5 - cy;
      if (flipX) dx = -dx;
      for (let r = 0; r < rot; r++) { const t = dx; dx = -dy; dy = t; }
      let col = v.c[v.i(i, j, k)];
      if (o.tint) col = o.tint(col, fl);
      this.set(Math.floor(x + dx), Math.floor(y + dy), Math.floor(z + k), col, fl, id);
    }
    return id;
  }
  // a terrain column up to height h (exclusive) with a colour function
  column(x, y, h, colf) { for (let z = 0; z < h; z++) this.set(x, y, z, colf(x, y, z, z === h - 1), 3, 0); }
  top(x, y) { for (let z = this.Z - 1; z >= 0; z--) if (this.get(x, y, z)) return z + 1; return 0; }
}

// ---------- camera + rasteriser ----------
function render(W, sc) {
  const w = sc.w, h = sc.h, s = sc.scale || 1;
  const yaw = sc.yaw * Math.PI / 180, pit = sc.pitch * Math.PI / 180;
  const R = [Math.cos(yaw), -Math.sin(yaw), 0];
  const F = [Math.cos(pit) * Math.sin(yaw), Math.cos(pit) * Math.cos(yaw), -Math.sin(pit)];
  const U = [Math.sin(pit) * Math.sin(yaw), Math.sin(pit) * Math.cos(yaw), Math.cos(pit)];
  const [ox, oy, oz] = sc.look; // world point at the screen centre
  const proj = (x, y, z) => { const px = x - ox, py = y - oy, pz = z - oz;
    return [w / 2 + s * (px * R[0] + py * R[1] + pz * R[2]), h / 2 - s * (px * U[0] + py * U[1] + pz * U[2]), px * F[0] + py * F[1] + pz * F[2]]; };
  const col = new Uint32Array(w * h), dep = new Float32Array(w * h).fill(1e9), idb = new Int32Array(w * h).fill(-1), emi = new Uint8Array(w * h);
  // background
  sc.bg(col, w, h);
  const L = sc.light || [-0.55, -0.6, 0.6]; const Ln = Math.hypot(...L); L[0] /= Ln; L[1] /= Ln; L[2] /= Ln;
  const faces = [ // normal, corners (offsets of the unit cube)
    [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
    [[0, 0, -1], [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]],
    [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
    [[-1, 0, 0], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]]],
    [[0, 1, 0], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]]],
    [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  ].filter(([n]) => n[0] * F[0] + n[1] * F[1] + n[2] * F[2] < 0);
  const sun = sc.sun; // direction toward the sun for shadows, or null
  const shadowed = (x, y, z) => {
    if (!sun) return false;
    let px = x + 0.5, py = y + 0.5, pz = z + 1.01;
    for (let k = 0; k < 160; k++) { px += sun[0]; py += sun[1]; pz += sun[2]; const fx = Math.floor(px), fy = Math.floor(py), fz = Math.floor(pz);
      if (fz >= W.Z || fx < 0 || fy < 0 || fx >= W.X || fy >= W.Y) return false; if (W.get(fx, fy, fz)) return true; }
    return false;
  };
  const amb = sc.ambient || ((c) => c);
  for (let z = 0; z < W.Z; z++) for (let y = 0; y < W.Y; y++) for (let x = 0; x < W.X; x++) {
    const i = W.i(x, y, z), fl = W.f[i]; if (!fl) continue;
    const base = W.c[i], id = W.id[i];
    for (const [n, cs] of faces) {
      if (W.get(x + n[0], y + n[1], z + n[2])) continue;
      let c = base;
      if (fl !== 2) {
        let f = n[2] === 1 ? 1.0 : 0.72 + 0.22 * Math.max(-1, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]));
        if (fl === 3 && n[2] !== 1) f = 0.93 + 0.05 * (n[0] * L[0] + n[1] * L[1]);
        if (n[2] === 1 && fl !== 3 && id) { // contact darkening like toModel
          if (W.get(x - 1, y, z + 1) || W.get(x + 1, y, z + 1) || W.get(x, y - 1, z + 1) || W.get(x, y + 1, z + 1)) f *= 0.88; }
        if (n[2] === 1 && shadowed(x, y, z)) f *= sc.shadowF || 0.72;
        else if (n[2] !== 1 && sun && (n[0] * sun[0] + n[1] * sun[1]) <= 0) f *= 0.96;
        c = amb(shade(c, f), x, y, z);
      }
      const P = cs.map(([a, b, d]) => proj(x + a, y + b, z + d));
      const dz = proj(x + 0.5, y + 0.5, z + 0.5)[2];
      let x0 = Math.floor(Math.min(P[0][0], P[1][0], P[2][0], P[3][0])), x1 = Math.ceil(Math.max(P[0][0], P[1][0], P[2][0], P[3][0]));
      let y0 = Math.floor(Math.min(P[0][1], P[1][1], P[2][1], P[3][1])), y1 = Math.ceil(Math.max(P[0][1], P[1][1], P[2][1], P[3][1]));
      if (x1 < 0 || y1 < 0 || x0 >= w || y0 >= h) continue;
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(h - 1, y1);
      for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
        const qx = px + 0.5, qy = py + 0.5; let inside = true, sg = 0;
        for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) & 3]; const cr = (b[0] - a[0]) * (qy - a[1]) - (b[1] - a[1]) * (qx - a[0]);
          if (Math.abs(cr) < 1e-9) continue; const sgn = cr > 0 ? 1 : -1; if (!sg) sg = sgn; else if (sg !== sgn) { inside = false; break; } }
        if (!inside) continue;
        const p = py * w + px; if (dz >= dep[p]) continue;
        dep[p] = dz; col[p] = c; idb[p] = id; emi[p] = fl === 2 ? 1 : 0;
      }
    }
  }
  // ink outline around props
  const INK = 0x161422, out = col.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x, me = idb[p];
    let best = -1, bd = 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
      const q = qy * w + qx, o = idb[q];
      if (o > 0 && o !== me && W.items[o].outline && dep[q] < dep[p] - 2 && dep[q] < bd) { best = q; bd = dep[q]; }
    }
    if (best >= 0) out[p] = mix(col[p], INK, 0.84);
  }
  // halo: a second, coloured ring outside the ink of items that ask for one (the hero rider), so it reads on any ground
  const haloIds = W.items.map((it, k) => it && it.halo ? k : -1).filter(k => k > 0);
  if (haloIds.length) {
    const ring = (src, ids) => { const m = new Uint8Array(w * h); for (let p = 0; p < w * h; p++) if (ids.has(idb[p])) m[p] = 1;
      const r1 = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (m[p]) continue;
        if ((x > 0 && m[p - 1]) || (x < w - 1 && m[p + 1]) || (y > 0 && m[p - w]) || (y < h - 1 && m[p + w])) r1[p] = 1; } return [m, r1]; };
    for (const k of haloIds) { const [m, r1] = ring(out, new Set([k]));
      const both = new Uint8Array(w * h); for (let p = 0; p < w * h; p++) both[p] = m[p] | r1[p];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (both[p]) continue;
        if ((x > 0 && both[p - 1]) || (x < w - 1 && both[p + 1]) || (y > 0 && both[p - w]) || (y < h - 1 && both[p + w])) out[p] = mix(out[p], W.items[k].halo, 0.9); }
      for (let p = 0; p < w * h; p++) if (r1[p]) out[p] = INK; }
  }
  if (sc.fx) sc.fx(out, w, h, proj, dep);
  // glow from emissive pixels (night), soft, then quantised to steps so it stays pixel art
  if (sc.glow) {
    const g = new Float32Array(w * h * 3);
    const rad = sc.glow.r || 10;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; if (!emi[p]) continue; const c = col[p];
      const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
        const d2 = (dx * dx + dy * dy) / (rad * rad); if (d2 >= 1) continue; const k = (1 - d2) * (1 - d2) * sc.glow.k; const q = (qy * w + qx) * 3; g[q] += r * k; g[q + 1] += gg * k; g[q + 2] += b * k; } }
    const st = sc.glow.steps || 6;
    for (let p = 0; p < w * h; p++) { const c = out[p]; let r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
      const q = p * 3; const qz = (v) => Math.floor(Math.min(v, 255) / 255 * st) / st * 255;
      r = Math.min(255, r + qz(g[q])); gg = Math.min(255, gg + qz(g[q + 1])); b = Math.min(255, b + qz(g[q + 2])); out[p] = (r << 16) | (gg << 8) | b; }
  }
  if (sc.post) sc.post(out, w, h, idb, dep);
  return { col: out, w, h };
}

// ---------- 2D background helpers ----------
function bands(col, w, h, stops) { // stops: [[y0frac, colour]...] hard bands with a 1-px stagger between them
  for (let y = 0; y < h; y++) { let c = stops[0][1]; for (const [f, cc] of stops) if (y >= f * h) c = cc;
    for (let x = 0; x < w; x++) { let cc = c; for (let k = 1; k < stops.length; k++) { const by = Math.round(stops[k][0] * h); if (y === by - 1 && (x & 1)) cc = stops[k][1]; } col[y * w + x] = cc; } }
}
function ridge(col, w, h, o) { // jagged far ridge: lit left faces, shaded right faces, snow above o.snow
  const rnd = A.mulberry32(o.seed); const H = new Float32Array(w);
  const peaks = o.peaks.map(([fx, fy, wd]) => [fx * w, fy * h, wd * w]);
  for (let x = 0; x < w; x++) { let m = o.base * h; for (const [px, py, wd] of peaks) { const d = Math.abs(x - px) / wd; if (d < 1) m = Math.min(m, py + (o.base * h - py) * Math.pow(d, o.pow || 1)); } H[x] = m; }
  // jag it in steps
  let jit = 0; for (let x = 0; x < w; x++) { if ((x % (o.step || 2)) === 0) jit = Math.round((rnd() - 0.5) * (o.jag || 3)); H[x] = Math.round(H[x] + jit); }
  for (let x = 0; x < w; x++) { const up = x > 0 ? H[x - 1] - H[x] : 0; const lit = (x < w - 1 ? H[x + 1] - H[x] : 0) <= 0; // slope down to the right = lit
    const slopeL = x > 2 ? H[x - 3] - H[x] : 0;
    for (let y = Math.max(0, H[x]); y < h; y++) { const snowLine = o.snow != null ? o.snow * h + ((A.hashf(x, 3, o.seed) * 4) | 0) : -1;
      let c = slopeL > 0 ? o.lit : o.dark; if (y < snowLine) c = slopeL > 0 ? o.snowLit : o.snowDark;
      if (y === H[x] && o.rim) c = o.rim;
      col[y * w + x] = c; } }
}
// ---------- png ----------
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
function crc(b) { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function png(path, img, up = 1) {
  const w = img.w * up, h = img.h * up, raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const c = img.col[Math.floor(y / up) * img.w + Math.floor(x / up)], o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = (c >> 16) & 255; raw[o + 1] = (c >> 8) & 255; raw[o + 2] = c & 255; } }
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
module.exports = { rollVox, A, World, render, bands, ridge, png, shade, mix };
// ---------- 2D effects drawn after the voxels (all hard pixels) ----------
// dotted arc: the air path from a lip to the rider, world points through proj
function fxArc(out, w, h, proj, pts, colr, every = 3) {
  // dashed 1-px trail: resample the path densely, 3 pixels on, 2 off
  let acc = 0, prev = null;
  for (let k = 0; k < pts.length; k++) { const [x, y] = proj(...pts[k]); if (prev) acc += Math.hypot(x - prev[0], y - prev[1]); prev = [x, y];
    if ((acc % 5) >= 3) continue; const px = Math.round(x), py = Math.round(y);
    for (const [dx, dy] of [[0, 0]]) { const qx = px + dx, qy = py + dy; if (qx >= 0 && qy >= 0 && qx < w && qy < h) out[qy * w + qx] = colr; } }
}
function fxDots(out, w, h, proj, pts, cols, size = 1) { pts.forEach((p, k) => { const [x, y] = proj(...p); const c = cols[k % cols.length];
  for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) { const qx = Math.round(x) + dx, qy = Math.round(y) + dy; if (qx >= 0 && qy >= 0 && qx < w && qy < h) out[qy * w + qx] = c; } }); }
module.exports.fxArc = fxArc; module.exports.fxDots = fxDots;
// a soft-free pixel shadow: an ellipse of ground pixels darkened one step, centred under a world point
function fxShadow(out, w, h, proj, x, y, z, rx, ry, k = 0.72) {
  const [cx, cy] = proj(x, y, z); for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) { if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
    const qx = Math.round(cx) + dx, qy = Math.round(cy) + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue; const c = out[qy * w + qx];
    out[qy * w + qx] = ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k); } }
// a kicker shaped like the game's (KICK profile), snow body, red chevron lip, written into the world
function kicker(W, x1, y0, y1, L, H, at, oy) {
  for (let y = y0; y < y1; y++) for (let x = x1 - L; x < x1; x++) { const u = (x - (x1 - L)) / L, hh = Math.max(1, Math.round(H * Math.pow(u, 1.35))); const z0 = at(x, y);
    for (let z = z0; z < z0 + hh; z++) { const top = z === z0 + hh - 1; const chev = top && (x >= x1 - 3 || ((x + Math.abs(y - (y0 + y1) / 2)) % 6 === 0 && u > 0.3));
      W.set(x, y + oy, z, chev ? 0xff3d54 : (y === y0 || y === y1 - 1) && top ? 0xdde8f4 : 0xf6faff, chev ? 1 : 3, 0); } }
}
module.exports.fxShadow = fxShadow; module.exports.kicker = kicker;
