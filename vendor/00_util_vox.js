// ==== 00_util.js ====
'use strict';
// ---------- maths ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
function angDiff(a, b) { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return d; }
function smooth(t) { return t * t * (3 - 2 * t); }

// ---------- seeded random ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// integer hash of 2 ints -> uint32
function hash2(x, y, s) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
const hashf = (x, y, s) => hash2(x, y, s) / 4294967296;
// smooth value noise 0..1
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) / 4294967296;
}
function fbm(x, y, s, oct) {
  let v = 0, amp = 0.5, tot = 0;
  for (let i = 0; i < oct; i++) { v += vnoise(x, y, s + i * 101) * amp; tot += amp; x *= 2.03; y *= 2.03; amp *= 0.5; }
  return v / tot;
}

// ---------- colour ----------
function hex(c) { // '#rrggbb' or number -> number
  if (typeof c === 'number') return c;
  if (c.length === 4) return parseInt(c[1] + c[1] + c[2] + c[2] + c[3] + c[3], 16);
  return parseInt(c.slice(1), 16);
}
function shadeCol(c, f) {
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  if (f <= 1) { r *= f; g *= f; b *= f; }
  else { const t = f - 1; r += (255 - r) * t; g += (255 - g) * t; b += (255 - b) * t; }
  return (clamp(r | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(b | 0, 0, 255);
}
function mixCol(a, b, t) {
  const r = lerp((a >> 16) & 255, (b >> 16) & 255, t), g = lerp((a >> 8) & 255, (b >> 8) & 255, t), bl = lerp(a & 255, b & 255, t);
  return ((r | 0) << 16) | ((g | 0) << 8) | (bl | 0);
}
function cssCol(c, a) {
  if (a === undefined) return '#' + c.toString(16).padStart(6, '0');
  return 'rgba(' + ((c >> 16) & 255) + ',' + ((c >> 8) & 255) + ',' + (c & 255) + ',' + a + ')';
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fmtTime(t, short) {
  if (t == null || !isFinite(t)) return '--:--.--';
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}
function fmtDelta(d) { return (d < 0 ? '-' : '+') + Math.abs(d).toFixed(2); }

// ==== 10_vox.js ====
// ---------- voxel volumes that become sprite stacks ----------
// A Vox is a small 3D grid. toModel() cuts it into flat slices (one per z level),
// shades the visible faces, and lays the slices side by side in one strip canvas:
// ground slice on the left, top slice on the right.
class Vox {
  constructor(sx, sy, sz) {
    this.sx = sx; this.sy = sy; this.sz = sz;
    this.c = new Uint32Array(sx * sy * sz);
    this.f = new Uint8Array(sx * sy * sz); // 0 empty, 1 solid, 2 emissive (no shading), 3 flat (no side shading)
  }
  in(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz; }
  i(x, y, z) { return x + this.sx * (y + this.sy * z); }
  get(x, y, z) { return this.in(x, y, z) ? this.f[this.i(x, y, z)] : 0; }
  col(x, y, z) { return this.c[this.i(x, y, z)]; }
  set(x, y, z, c, fl) {
    x |= 0; y |= 0; z |= 0;
    if (!this.in(x, y, z)) return;
    const i = this.i(x, y, z);
    if (typeof c === 'function') { c = c(x, y, z); if (c == null || c < 0) return; }
    this.c[i] = c; this.f[i] = fl || 1;
  }
  del(x, y, z) { if (this.in(x, y, z)) this.f[this.i(x | 0, y | 0, z | 0)] = 0; }
  box(x0, y0, z0, x1, y1, z1, c, fl) { // half open
    for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.set(x, y, z, c, fl);
    return this;
  }
  cut(x0, y0, z0, x1, y1, z1) {
    for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.del(x, y, z);
    return this;
  }
  ell(cx, cy, cz, rx, ry, rz, c, fl) {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++)
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1) this.set(x, y, z, c, fl);
        }
    return this;
  }
  // vertical cylinder / cone: r may be a number or a function of t (0 at z0, 1 at z1)
  cyl(cx, cy, z0, z1, r, c, fl) {
    for (let z = z0; z < z1; z++) {
      const t = z1 - z0 > 1 ? (z - z0) / (z1 - z0 - 1) : 0;
      const rr = typeof r === 'function' ? r(t) : r;
      if (rr <= 0) continue;
      for (let y = Math.floor(cy - rr); y <= Math.ceil(cy + rr); y++)
        for (let x = Math.floor(cx - rr); x <= Math.ceil(cx + rr); x++) {
          const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
          if (dx * dx + dy * dy <= rr * rr) this.set(x, y, z, c, fl);
        }
    }
    return this;
  }
  line(x0, y0, z0, x1, y1, z1, c, fl) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 1) * 2;
    for (let k = 0; k <= n; k++) { const t = k / n; this.set(Math.round(lerp(x0, x1, t)), Math.round(lerp(y0, y1, t)), Math.round(lerp(z0, z1, t)), c, fl); }
    return this;
  }
  // repaint visible voxels: fn(x,y,z,colour,top,side) -> new colour or undefined
  paint(fn) {
    for (let z = 0; z < this.sz; z++) for (let y = 0; y < this.sy; y++) for (let x = 0; x < this.sx; x++) {
      const i = this.i(x, y, z); if (!this.f[i]) continue;
      const top = !this.get(x, y, z + 1);
      const side = !this.get(x - 1, y, z) || !this.get(x + 1, y, z) || !this.get(x, y - 1, z) || !this.get(x, y + 1, z);
      if (!top && !side) continue;
      const r = fn(x, y, z, this.c[i], top, side);
      if (r != null) { if (r < 0) this.f[i] = 0; else this.c[i] = r; }
    }
    return this;
  }
  // snow on every upward face
  snow(amount, seed) {
    return this.paint((x, y, z, c, top) => (top && hashf(x, y, (seed || 7) + z) < amount) ? (hashf(x + 9, y, z) < 0.25 ? 0xdfeaf6 : 0xf7fbff) : null);
  }
  toModel(o) {
    o = o || {};
    const { sx, sy, sz } = this;
    const sw = sx + 2, sh = sy + 2;
    const strip = makeCanvas(sw * sz, sh);
    const ctx = strip.getContext('2d');
    const img = ctx.createImageData(sw * sz, sh);
    const d = img.data;
    const grain = o.grain || 0, lx = -0.55, ly = -0.83;
    let top = 0;
    for (let z = 0; z < sz; z++) for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      const i = this.i(x, y, z), fl = this.f[i]; if (!fl) continue;
      if (z > top) top = z;
      let c = this.c[i];
      if (fl !== 2) {
        const up = !this.get(x, y, z + 1);
        let nx = 0, ny = 0;
        if (!this.get(x - 1, y, z)) nx -= 1; if (!this.get(x + 1, y, z)) nx += 1;
        if (!this.get(x, y - 1, z)) ny -= 1; if (!this.get(x, y + 1, z)) ny += 1;
        let f;
        if (up) {
          f = 1.0;
          // contact shadow where a taller neighbour stands next to this top face
          let tall = 0;
          if (this.get(x - 1, y, z + 1)) tall++; if (this.get(x + 1, y, z + 1)) tall++;
          if (this.get(x, y - 1, z + 1)) tall++; if (this.get(x, y + 1, z + 1)) tall++;
          if (tall) f = 0.86;
          if (fl !== 3 && (nx || ny)) { const l = Math.hypot(nx, ny) || 1; f += 0.07 * (nx * lx + ny * ly) / l; }
        } else if (fl === 3) {
          f = 0.9;
        } else {
          const l = Math.hypot(nx, ny) || 1;
          f = 0.74 + 0.15 * (nx * lx + ny * ly) / l;
        }
        if (!o.noGround && z < 2 && !up) f *= 0.9;
        if (grain) f *= 1 + (hashf(x, y, z * 31 + 5) - 0.5) * grain;
        c = shadeCol(c, f);
      }
      const p = ((y + 1) * sw * sz + z * sw + x + 1) * 4;
      d[p] = (c >> 16) & 255; d[p + 1] = (c >> 8) & 255; d[p + 2] = c & 255; d[p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // slice occupancy for the depth buffer (66_zbuf zbOcc), kept now: reading a GPU canvas back later stalls a frame
    const n = top + 1, W = sw * n, SW = sw * sz, zocc = new Uint8Array(W * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < W; x++) zocc[y * W + x] = d[(y * SW + x) * 4 + 3] ? 1 : 0;
    return { strip, sw, sh, n, zocc };
  }
}
