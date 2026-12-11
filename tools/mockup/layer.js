// Throwaway room-layer prototype for mockups (not game code). Uses window.SHOT.
(function () {
const SH = window.SHOT, ROOMS = SH.rooms || [];
const hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const roomAt = s => { let r = null; for (const q of ROOMS) if (s >= q.s0) r = q; return r; };
// ---------- mockup models ----------
def('mk_wing', { N: 48, col: 6, outline: 'soft' }, () => {
  const v = new Vox(34, 8, 46);
  for (let z = 0; z < 46; z++) {
    const L = Math.round(30 * Math.sin(Math.min(1, (z + 4) / 50) * Math.PI) * (1 - z / 70)), x0 = Math.round(2 + z * 0.35);
    for (let x = x0; x < Math.min(34, x0 + L); x++) for (let y = 2; y < 6; y++) {
      const edge = x === x0 || x === x0 + L - 1 || z === 45;
      const face = y === 2 ? 0xffc6a8 : y === 5 ? 0x9fe2f0 : 0xc8f4ff;
      v.set(x, y + Math.round(Math.sin(z * 0.15) * 1), z, edge ? 0xf4ffff : (hashf(x, z, 7) < 0.12 ? 0xffffff : face), (hashf(x, z, 9) < 0.25 || edge) ? 2 : 1);
    }
  }
  return v;
});
def('mk_wingbig', { N: 64, col: 10, outline: 'soft' }, () => {
  const v = new Vox(56, 12, 80);
  for (let z = 0; z < 80; z++) {
    const L = Math.round(52 * Math.sin(Math.min(1, (z + 6) / 86) * Math.PI) * (1 - z / 120)), x0 = Math.round(2 + z * 0.4);
    for (let x = x0; x < Math.min(56, x0 + L); x++) for (let y = 3; y < 9; y++) {
      const edge = x === x0 || x === x0 + L - 1 || z === 79;
      const face = y === 3 ? 0xffb894 : y === 8 ? 0x8fd6ee : 0xc0f0ff;
      v.set(x, y + Math.round(Math.sin(z * 0.1) * 2), z, edge ? 0xf4ffff : (hashf(x, z, 7) < 0.1 ? 0xffffff : face), (hashf(x, z, 9) < 0.3 || edge) ? 2 : 1);
    }
  }
  return v;
});
def('mk_serac', { N: 24, col: 7, outline: 'soft' }, () => {
  const v = new Vox(16, 16, 20);
  for (let k = 0; k < 5; k++) {
    const x = 1 + hashf(k, 1, 3) * 8 | 0, y = 1 + hashf(k, 2, 3) * 8 | 0, w = 5 + hashf(k, 3, 3) * 5 | 0, h = 8 + hashf(k, 4, 3) * 11 | 0;
    v.box(x, y, 0, Math.min(16, x + w), Math.min(16, y + w), h, (X, Y, Z) => Z === h - 1 ? 0xf4fbff : ((X + Z) % 5 === 0 ? 0x6fb8d8 : 0xa8dcec));
  }
  return v;
});
def('mk_lanternpost', { N: 16, col: 1.5, night: true }, (n) => {
  const v = new Vox(5, 5, 30);
  v.box(2, 2, 0, 3, 3, 28, 0x3a2a22);
  for (const z of [27, 19, 11]) v.box(1, 1, z - 2, 4, 4, z, 0xffa83a, n ? 2 : 1);
  return v;
});
def('mk_lstring', { N: 32, col: 0 }, () => {
  const v = new Vox(12, 2, 3);
  for (let x = 0; x < 12; x++) v.set(x, 0, 2, 0x2a2026);
  for (const x of [2, 8]) { v.box(x, 0, 0, x + 2, 2, 2, 0xffb347, 2); }
  return v;
});
def('mk_gantry', { N: 48, col: 0 }, () => {
  const v = new Vox(40, 4, 6);
  v.box(0, 0, 3, 40, 4, 6, (x, y, z) => (x % 4 === 0) ? 0x2a2a34 : 0x3a3a48);
  for (let x = 2; x < 40; x += 6) v.box(x, 1, 0, x + 3, 3, 3, SH.gantryCol || 0xff3fa4, 2);
  return v;
});
def('mk_floodmast', { N: 16, col: 2, night: true }, () => {
  const v = new Vox(9, 9, 44);
  v.box(4, 4, 0, 5, 5, 40, 0x4a4a58);
  v.box(1, 3, 40, 8, 6, 44, (x, y, z) => z === 43 ? 0x2a2a34 : 0xfaffff, 2);
  return v;
});
def('mk_neonsign', { N: 32, col: 3, night: true }, () => {
  const v = new Vox(28, 4, 26);
  v.box(13, 1, 0, 15, 3, 14, 0x2a2a34);
  v.box(0, 0, 14, 28, 4, 26, (x, y, z) => (x === 0 || x === 27 || z === 14 || z === 25) ? 0xff3fa4 : ((x * 3 + z * 5) % 11 < 3 ? 0xffd23f : 0x9a6bff), 2);
  return v;
});
def('mk_snowbank', { N: 16, col: 0, outline: 'soft' }, () => {
  const v = new Vox(20, 8, 6);
  v.ell(10, 4, 0, 10, 4, 6, (x, y, z) => z > 3 ? 0xffffff : 0xe8eff8);
  return v;
});
def('mk_flag', { N: 16, col: 0.8 }, () => {
  const v = new Vox(8, 2, 24);
  v.box(0, 0, 0, 1, 1, 24, 0x2a2a34);
  v.box(1, 0, 16, 8, 1, 23, (x, y, z) => (z > 19 ? (SH.flagA || 0x6b3df0) : (SH.flagB || 0xffd23f)));
  return v;
});
// ---------- objects ----------
const bw = buildWorld;
buildWorld = function (C) {
  const W = bw(C), night = C.def.tod === 'night', rnd = mulberry32(99);
  W.ofl = Array.from(W.ofl); W.oz = Array.from(W.oz); W.oz0 = Array.from(W.oz0);
  const mi = (name) => { if (W.mIdx[name] != null) return W.mIdx[name]; const m = getModel(name, night); bakeModel(m, m.Nang); W.models.push(m); return (W.mIdx[name] = W.models.length - 1); };
  const hwAt = s => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  const add = (name, s, lat, rot, fl, oz0, col) => {
    const P = trackPoint(C, clamp(s, 0, C.len), lat), m = mi(name), md = W.models[m];
    W.oz.push(terrainSL(C, clamp(s, 0, C.len), lat)); W.oz0.push(oz0 || 0);
    W.ox.push(P.x); W.oy.push(P.y); W.orot.push(P.a + (rot || 0)); W.om.push(m); W.ofl.push(fl || 0);
    W.ocol.push(col != null ? col : (typeof md.col === 'number' ? md.col : md.col ? Math.max(md.col[0], md.col[1]) * 0.7 : 0));
    W.oh.push(md.h); W.oph.push((rnd() * 64) | 0);
  };
  const pick = a => a[(rnd() * a.length) | 0];
  // clear the stock scenery inside the mock span if asked (so the new edge reads)
  if (SH.clear) for (let o = 0; o < W.ox.length; o++) {
    const q = locateAny(C, W.ox[o], W.oy[o]);
    if (q.i >= 0 && SH.clear.some(([a, b]) => q.s > a && q.s < b) && /snow(spruce|pine|rock|drift)|barebirch/.test(W.models[W.om[o]].name)) { W.ox[o] = -1e6; W.oy[o] = -1e6; }
  }
  for (const e of SH.extra || []) {
    if (e.type === 'wall') for (let s = e.s0; s < e.s1; s += e.gap || 9) for (const sd of e.sides || [-1, 1]) for (let row = 0; row < (e.rows || 2); row++) {
      if (rnd() < (e.skip || 0.1)) continue;
      const d = hwAt(s) + (e.d0 || 4) + row * (e.rowGap || 14) + rnd() * (e.jit || 10);
      add(pick(e.m), s + rnd() * 6, sd * d, rnd() * TAU, 0, 0, e.col);
    }
    if (e.type === 'clump') for (let k = 0; k < (e.n || 7); k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * (e.r || 30); add(pick(e.m), e.s + Math.cos(a) * r, e.lat + Math.sin(a) * r, rnd() * TAU, 0, 0, e.col); }
    if (e.type === 'row') for (let s = e.s0; s < e.s1; s += e.step) for (const lat of e.lats) add(pick(e.m), s, lat === 'L' ? -(hwAt(s) + (e.d || 10)) : lat === 'R' ? hwAt(s) + (e.d || 10) : lat, e.rot || 0, e.fl || 0, e.oz0 || 0, e.col);
    if (e.type === 'obj') add(e.m, e.s, e.lat, e.rot || 0, e.fl || 0, e.oz0 || 0, e.col);
    if (e.type === 'string') { const hw = hwAt(e.s); for (let l = -hw - 8; l <= hw + 8; l += 12) add('mk_lstring', e.s + Math.sin(l * 0.02) * 6, l, Math.PI / 2, OB_HANG | OB_NOCOL, e.z || 28, 0); for (const sd of [-1, 1]) add('mk_lanternpost', e.s, sd * (hw + 12), 0, 0, 0); }
    if (e.type === 'gantry') { for (let l = e.l0; l < e.l1; l += 40) add('mk_gantry', e.s, l + 20, Math.PI / 2, OB_HANG | OB_NOCOL, e.z || 34, 0); }
  }
  // rebuild the grid (same as buildWorld's tail)
  const n = W.ox.length; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { if (W.ox[i] < -1e5) continue; x0 = Math.min(x0, W.ox[i]); y0 = Math.min(y0, W.oy[i]); x1 = Math.max(x1, W.ox[i]); y1 = Math.max(y1, W.oy[i]); }
  for (let i = 0; i < n; i++) if (W.ox[i] < -1e5) { W.ox[i] = x0; W.oy[i] = y0; W.om[i] = mi('snowpole'); W.ofl[i] = OB_GONE | OB_NOCOL; }
  W.gx0 = Math.floor(x0 / WG); W.gy0 = Math.floor(y0 / WG); W.gw = Math.floor(x1 / WG) - W.gx0 + 1; W.gh = Math.floor(y1 / WG) - W.gy0 + 1;
  const cnt = new Int32Array(W.gw * W.gh + 1), cellOf = i => (Math.floor(W.oy[i] / WG) - W.gy0) * W.gw + Math.floor(W.ox[i] / WG) - W.gx0;
  for (let i = 0; i < n; i++) cnt[cellOf(i) + 1]++;
  for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i - 1];
  W.gstart = cnt.slice(); W.gitems = new Int32Array(n); const fill = cnt.slice();
  for (let i = 0; i < n; i++) W.gitems[fill[cellOf(i)]++] = i;
  W.ofl = Uint8Array.from(W.ofl); W.oz = Float32Array.from(W.oz); W.oz0 = Float32Array.from(W.oz0);
  return W;
};
// ---------- ground ----------
const pc = paintChunk;
paintChunk = function (G, cx, cy) {
  const ch = pc(G, cx, cy), C = G.C, img = ch.ctx.getImageData(0, 0, CS, CS), d = img.data, gn = CS / GRID + 1;
  const gs = new Float32Array(gn * gn), gl = new Float32Array(gn * gn);
  for (let gy = 0; gy < gn; gy++) for (let gx = 0; gx < gn; gx++) { const q = locateAny(C, ch.x0 + gx * GRID, ch.y0 + gy * GRID), k = gy * gn + gx; gs[k] = q.i < 0 ? -1e4 : q.s; gl[k] = q.i < 0 ? 1e4 : q.lat; }
  for (let py = 0; py < CS; py++) for (let px = 0; px < CS; px++) {
    const fy = py / GRID, iy = Math.min(gn - 2, fy | 0), ty = fy - iy, fx = px / GRID, ix = Math.min(gn - 2, fx | 0), tx = fx - ix;
    const k00 = iy * gn + ix, k10 = k00 + 1, k01 = k00 + gn, k11 = k01 + 1;
    if (gs[k00] < -1e3 || gs[k10] < -1e3 || gs[k01] < -1e3 || gs[k11] < -1e3 || Math.abs(gs[k00] - gs[k11]) > 200) continue;
    const s = (gs[k00] * (1 - tx) + gs[k10] * tx) * (1 - ty) + (gs[k01] * (1 - tx) + gs[k11] * tx) * ty;
    const lat = (gl[k00] * (1 - tx) + gl[k10] * tx) * (1 - ty) + (gl[k01] * (1 - tx) + gl[k11] * tx) * ty;
    const R = roomAt(s); if (!R) continue;
    const hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)], on = Math.abs(lat) < hw;
    const p = (py * CS + px) * 4; let r = d[p], g = d[p + 1], b = d[p + 2];
    if (r < 60 && g < 60) continue; // crevasse slots and dark paint stay
    const col = hx(R.col), t = on ? (R.tint ?? 0.6) : (R.offTint ?? 0.35);
    r = r * (1 - t) + r * col[0] / 255 * t; g = g * (1 - t) + g * col[1] / 255 * t; b = b * (1 - t) + b * col[2] / 255 * t;
    let f = 1; const L = lat + 1000, h = hashf(Math.floor(s / 2), Math.floor(L / 2), 5);
    const pat = on ? R.pat : R.offPat;
    if (pat === 'cord') f = (L % 5) < 2.2 ? 0.92 : 1.02;
    else if (pat === 'half') f = lat < -10 ? ((L % 5) < 2.2 ? 0.92 : 1.02) : lat < 0 ? 1.04 : 0.95 + h * 0.08;
    else if (pat === 'sastrugi') { const w = Math.sin(s * 0.11 + 3 * Math.sin(lat * 0.025) + lat * 0.03); if (w > 0.8) { r *= 0.9; g *= 0.93; b = Math.min(255, b * 1.02); } else if (w > 0.55) f = 1.04; }
    else if (pat === 'ice' || pat === 'glass') {
      const ic = pat === 'glass' ? [150, 205, 240] : [175, 215, 230], k = pat === 'glass' ? 0.6 : 0.45;
      r += (ic[0] - r) * k; g += (ic[1] - g) * k; b += (ic[2] - b) * k;
      if (Math.sin((s + lat * 0.7) * 0.045) > 0.93) f = 1.12;
      if (Math.abs(Math.sin(s * 0.013 + lat * 0.031 + 2 * Math.sin(lat * 0.011)) * Math.sin(s * 0.0071 - lat * 0.047 + 1.5 * Math.sin(s * 0.004))) < 0.006) f = 0.78;
      if (pat === 'glass' && h < 0.01) { r = 255; g = 255; b = 255; }
    }
    else if (pat === 'sawdust') { const h2 = hashf(Math.floor(s / 5), Math.floor(L / 5), 11); if (h < 0.012 || (h2 < 0.05 && h < 0.04)) { r = r * 0.8 + 26; g = g * 0.8 + 16; b = b * 0.8 + 6; } }
    else if (pat === 'plaza') { f = ((s % 22) < 1.4 || (L % 22) < 1.4) ? 0.86 : 1; if (!(Math.abs(lat) < hw - 40)) f = 1; }
    else if (pat === 'powder') { f = 0.97 + 0.06 * Math.sin(s * 0.03 + lat * 0.05) * Math.sin(lat * 0.02); if (h < 0.006) f = 1.15; }
    else if (pat === 'race') { const m = Math.abs(Math.abs(lat) - hw * 0.55); if (m < 1.6 && (Math.floor(s / 14) & 1)) { r = 70; g = 140; b = 255; } }
    r *= f; g *= f; b *= f;
    for (const sc of R.creeks || []) { const dd = s - (sc + 40 * Math.sin(lat * 0.017 + sc)); const a = Math.abs(dd); if (a < 15) { if (a < 11) { r = 70 + 30 * Math.sin(lat * 0.2 + dd); g = 125; b = 150; if (hashf(Math.floor(lat), Math.floor(dd), 3) < 0.05) { r = 220; g = 240; b = 250; } } else { r = 250; g = 252; b = 255; } } }
    d[p] = r; d[p + 1] = g; d[p + 2] = b;
  }
  ch.ctx.putImageData(img, 0, 0);
  return ch;
};
// ---------- light (night pools per room, ambient per room) ----------
const glowC = {};
const glowOf = (c) => { if (glowC[c]) return glowC[c]; const cv = makeCanvas(64, 64), x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); const [R, G, B] = hx(c); gr.addColorStop(0, `rgba(${R},${G},${B},1)`); gr.addColorStop(0.5, `rgba(${R},${G},${B},.45)`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (glowC[c] = cv); };
window.MOCK = {
  tod(G) { const t = TOD[G.C.def.tod], R = roomAt(G.run.rider.s); if (!R) return t; const o = Object.assign({}, t); if (R.amb) o.amb = hx(R.amb); if (R.light) { o.lights = true; if (!o.amb) o.amb = [255, 255, 255]; } return o; },
  lights(lx, gs, G, r, scrX, scrY) {
    for (let s = Math.floor((r.s - 400) / 130) * 130; s < r.s + 900; s += 130) {
      if (s < 0 || s > G.C.len) continue;
      const R = roomAt(s); if (!R || !R.light) continue;
      const step = R.lightStep || 260; if (Math.round(s / 130) % Math.round(step / 130)) continue;
      const hw = G.C.hw[clamp(Math.round(s / STEP), 0, G.C.n - 1)];
      for (const fr of R.lightLats || [-0.7, 0.7]) {
        const lat = fr * hw, Pt = trackPoint(G.C, s, lat), px = scrX(Pt.x, Pt.y), py = scrY(Pt.x, Pt.y);
        if (px < -150 || px > V.W + 150 || py < -150 || py > V.H + 150) continue;
        const c = Array.isArray(R.light) ? R.light[(Math.round(s / step) + (fr > 0 ? 1 : 0)) % R.light.length] : R.light, sz = R.lightSize || 1;
        lx.globalAlpha = R.lightA || 0.8; lx.drawImage(glowOf(c), px - 110 * sz, py - 70 * sz, 220 * sz, 140 * sz);
      }
    }
    for (const e of SH.lightsAt || []) { const Pt = trackPoint(G.C, e.s, e.lat), px = scrX(Pt.x, Pt.y), py = scrY(Pt.x, Pt.y) - (e.z || 0); lx.globalAlpha = e.a || 0.9; lx.drawImage(glowOf(e.c), px - e.r, py - e.r * 0.7, e.r * 2, e.r * 1.4); }
  },
};
let src = renderFrame.toString();
src = src.replace(/tod = TOD\[G\.C\.def\.tod\]/, 'tod = MOCK.tod(G)');
src = src.replace(/\/\/ the piste is floodlit[\s\S]*?lx\.globalAlpha = 1;/, 'MOCK.lights(lx, gs, G, r, scrX, scrY); lx.globalAlpha = 1;');
renderFrame = (0, eval)('(' + src + ')');
})();
