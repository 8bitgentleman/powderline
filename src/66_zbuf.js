// ==== 66_zbuf.js ====
// A per-pixel depth buffer for the sprite pass (research: docs/depth_buffer.md).
//
// Today renderFrame sorts whole objects by one key (their foot on screen, with +-40 nudges for banners, rails
// and riders in the air) and paints them back to front. A long or tall object has one key for its whole
// body, so a rider can draw over a banner they are still uphill of, or under a rail they are standing beside.
//
// Here every sprite pixel carries its own depth instead. In this oblique view a voxel drawn at screen row Y,
// lifted k px off its foot, stands on the ground at screen row Y + k: that foot row is its depth (bigger =
// nearer the camera). The bake paints slice k at oy - k, so mapping an atlas pixel back through those transforms
// finds the slice that painted it (zbCellK). A pixel is written only if it is nearer than what is there.
//
// Sprites are composited in JS into one RGBA buffer (ZB.img) and put on the canvas in one blit. Things drawn
// with canvas paths (rock reliefs, overpasses, line particles) flush the buffer and draw in sort order as before.
//
// ZB.on: set from the setting; ZB.ms: compositor time last frame; ZB.prepMs: slice-height work so far.
const ZB = { on: false, force: null, active: false, W: 0, H: 0, img: null, col: null, dep: null, cv: null, cx: null,
  x0: 1e9, y0: 1e9, x1: -1, y1: -1, ms: 0, px: 0, prepMs: 0, xray: 0.28, probe: -1, log: [], keptPx: 0, miss: 0, budget: 1.5, audit: false, pairs: {}, pairBox: {}, own: null, names: [], cur: -1, warmW: null, warmM: 0, warmI: 0 };
// on by default (Settings > Pixel-exact depth, SAVE.set.depth, applied in applySettings). Dev: #zbuf forces it on,
// #nozbuf off, whatever the setting
try { if (typeof location !== 'undefined') { if (/[#?&]nozbuf/.test(location.href)) ZB.force = false; else if (/[#?&]zbuf/.test(location.href)) ZB.force = true; } } catch (e) { /* worker */ }

function zbBegin(W, H) {
  if (ZB.W !== W || ZB.H !== H || !ZB.img) {
    ZB.W = W; ZB.H = H;
    ZB.cv = makeCanvas(W, H); ZB.cx = ZB.cv.getContext('2d', PERFX.zbcpu ? { willReadFrequently: true } : undefined);
    ZB.img = ZB.cx.createImageData(W, H); ZB.col = new Uint32Array(ZB.img.data.buffer);
    ZB.dep = new Float32Array(W * H);
    ZB.tw = Math.ceil(W / ZB_TS); ZB.th = Math.ceil(H / ZB_TS); ZB.tile = new Uint8Array(ZB.tw * ZB.th);
  }
  ZB.col.fill(0); ZB.dep.fill(-1e9); ZB.tile.fill(0);
  if (ZB.audit) { if (!ZB.own || ZB.own.length !== W * H) ZB.own = new Int32Array(W * H); ZB.own.fill(-1); ZB.names = []; ZB.cur = -1; }
  ZB.x0 = ZB.y0 = 1e9; ZB.x1 = ZB.y1 = -1; ZB.px = 0;
  ZB.active = true; ZB.t0 = performance.now(); ZB.flushes = 0;
}
// ---- baked models: a compact CPU copy, kept at bake time ----
// bakeModel (vendor/10_stack.js) already reads its finished atlas back to harden alpha and outline it; zbKeep takes
// that pixel data before it is dropped and keeps only what is drawn: per atlas cell, per row, one run from the first to
// the last coloured pixel, as palette indices (1 byte a pixel; a model has few colours). About a fifth of an atlas is
// coloured, so this is ~0.2 bytes per atlas pixel. Slice heights (k) are worked out per cell the first time that cell is
// drawn (zbCellK), by mapping each pixel back through the bake's transforms to the voxel slices: no second bake, no readback.
function zbKeep(m, d, W, H) {
  const b = m.bake;
  if (!b) return;
  const pal = [0], idx = new Map([[0, 0]]), wide = [];
  const u32 = new Uint32Array(d.buffer, d.byteOffset, W * H);
  const cells = new Array(b.N);
  for (let i = 0; i < b.N; i++) {
    const ax0 = (i % b.cols) * b.cw, ay0 = ((i / b.cols) | 0) * b.ch;
    const u0 = new Int16Array(b.ch), len = new Int16Array(b.ch), off = new Int32Array(b.ch + 1);
    let n = 0;
    for (let v = 0; v < b.ch; v++) {
      const row = (ay0 + v) * W + ax0; let a = -1, e = -1;
      for (let u = 0; u < b.cw; u++) if (u32[row + u]) { if (a < 0) a = u; e = u; }
      off[v] = n; if (a >= 0) { u0[v] = a; len[v] = e - a + 1; n += e - a + 1; }
    }
    off[b.ch] = n;
    const px = new Uint8Array(n); let q = 0, over = false;
    for (let v = 0; v < b.ch; v++) {
      const row = (ay0 + v) * W + ax0 + u0[v];
      for (let u = 0; u < len[v]; u++) {
        const c = u32[row + u]; let j = idx.get(c);
        if (j === undefined) { j = pal.length; pal.push(c); idx.set(c, j); }
        if (j > 255) over = true;
        px[q++] = j;
      }
    }
    if (over) { // more than 255 colours: store the cell 2 bytes a pixel
      const px2 = new Uint16Array(n); q = 0;
      for (let v = 0; v < b.ch; v++) { const row = (ay0 + v) * W + ax0 + u0[v]; for (let u = 0; u < len[v]; u++) px2[q++] = idx.get(u32[row + u]); }
      cells[i] = { u0, len, off, px: px2, k: null };
    } else cells[i] = { u0, len, off, px, k: null };
  }
  b.zpal = Uint32Array.from(pal); b.zcells = cells;
  ZB.keptPx += cells.reduce((t, c) => t + c.px.length, 0);
}
// slice occupancy of a model: one bit per strip pixel (read once from the strip canvas, or from the voxels)
function zbOcc(m) {
  if (m.zocc) return m.zocc;
  const { sw, sh, n, strip } = m;
  const x = strip.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, sw * n, sh).data;
  const occ = new Uint8Array(sw * n * sh);
  for (let i = 0, p = 3; i < occ.length; i++, p += 4) occ[i] = d[p] > 0 ? 1 : 0;
  return (m.zocc = occ);
}
// k for every pixel of one cell: walk the slices from the top down, mapping the pixel back through slice k's transform
// (the same as bakeModel's: rotate by the cell's angle, squash by SQ, lift by k); the first slice with a voxel there
// painted it last. Outline pixels (no voxel) take the highest k beside them, flagged 0x80 / 0x8000: they test, never write.
function zbCellK(m, b, i) {
  const C = b.zcells[i]; if (C.k) return C.k;
  const t0 = performance.now();
  const { sw, sh, n } = m, occ = zbOcc(m), SW = sw * n;
  const a = i / b.N * TAU, c = Math.cos(a), s = Math.sin(a);
  const big = n > 126, K = big ? new Uint16Array(C.px.length) : new Uint8Array(C.px.length), FLAG = big ? 0x8000 : 0x80;
  for (let v = 0; v < b.ch; v++) {
    const L = C.len[v]; if (!L) continue;
    const o = C.off[v];
    for (let j = 0; j < L; j++) {
      const dx = C.u0[v] + j + 0.5 - b.ax;
      let k = n - 1, hit = 0;
      for (; k >= 0; k--) {
        const dy = (v + 0.5 - b.ay + k) / SQ;
        const su = Math.floor(c * dx + s * dy + sw / 2), sv = Math.floor(-s * dx + c * dy + sh / 2);
        if (su >= 0 && su < sw && sv >= 0 && sv < sh && occ[sv * SW + k * sw + su]) { hit = k + 1; break; }
      }
      K[o + j] = hit; // 0: no voxel found (an outline pixel, or a rounding edge): fixed below
    }
  }
  // pixels with no voxel: the highest k of a neighbour, flagged
  const at = (v, u) => { if (v < 0 || v >= b.ch) return 0; const uu = u - C.u0[v]; if (uu < 0 || uu >= C.len[v]) return 0; const q = K[C.off[v] + uu]; return q & FLAG ? 0 : q; };
  for (let v = 0; v < b.ch; v++) for (let j = 0; j < C.len[v]; j++) {
    const o = C.off[v] + j; if (K[o]) continue;
    const u = C.u0[v] + j, kk = Math.max(at(v, u - 1), at(v, u + 1), at(v - 1, u), at(v + 1, u), 1);
    K[o] = FLAG | kk;
  }
  C.k = K; C.flag = FLAG;
  ZB.prepMs += performance.now() - t0;
  return K;
}
// audit (pl zscan --pairs): a pixel the sort would have given to the current model but depth keeps for an earlier one
function zbAud(si) {
  const o = ZB.own[si]; if (o < 0 || o === ZB.cur) return;
  const key = ZB.names[o] + ' > ' + ZB.names[ZB.cur]; ZB.pairs[key] = (ZB.pairs[key] || 0) + 1;
  const x = si % ZB.W, y = (si / ZB.W) | 0, bx = ZB.pairBox[key] || (ZB.pairBox[key] = [x, y, x, y]);
  if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y;
}
// Props built to overlap something solid, that read right only because they were drawn after it (the sort order they
// were made under). A few px of depth bias keeps their look; keep it small, since a bias also pulls them in front of a
// rider passing close by. Found with `pl zscan <course> --pairs --pair-shots <re>` (docs/depth_buffer.md).
const ZB_BIAS = [
  [/^prop_buriedfront/, 8],  // Pburied: the lit downhill wall under each roof kicker's lip stands 2 px inside the ramp
  [/^prop_buriedgable/, 4],  // and the barge boards along its sides lean into the ramp
  [/^prop_buriedroof/, -3],  // the roof skin sits a voxel proud of the kicker, which was drawn over it: its red eaves showed through
  [/^gantrypost$/, 16],
  [/^prop_landing/, 3],      // the stair-set landings: the stairs behind lean over the lemon lip of the wall      // Couloir neon gantries: the legs stand inside the kickers under them
];
function zbBias(m) {
  if (m.zbias !== undefined) return m.zbias;
  let b = 0; const nm = m.name || ''; for (const [re, v] of ZB_BIAS) if (re.test(nm)) { b = v; break; }
  return (m.zbias = b);
}
// draw a baked model into the buffer; one without a CPU copy goes straight on the canvas, in order
function zbB(ctx, m, sx, sy, ang, foot, lean) {
  if (zbBaked(m, sx, sy, ang, foot, lean)) return;
  zbFlush(ctx); if (lean) drawBakedLean(ctx, m, sx, sy, ang, lean); else drawBaked(ctx, m, sx, sy, ang);
}
function zbDirty(x0, y0, x1, y1) {
  if (x0 < ZB.x0) ZB.x0 = x0; if (y0 < ZB.y0) ZB.y0 = y0; if (x1 > ZB.x1) ZB.x1 = x1; if (y1 > ZB.y1) ZB.y1 = y1;
  const tx0 = Math.max(0, (x0 / ZB_TS) | 0), ty0 = Math.max(0, (y0 / ZB_TS) | 0);
  const tx1 = Math.min(ZB.tw - 1, (x1 / ZB_TS) | 0), ty1 = Math.min(ZB.th - 1, (y1 / ZB_TS) | 0);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) ZB.tile[ty * ZB.tw + tx] = 1;
}
// blend src (ABGR with alpha a 0..255) over the buffer pixel
function zbBlend(i, c, a) {
  const d = ZB.col[i];
  if (!(d >>> 24)) { ZB.col[i] = (c & 0xffffff) | (a << 24); return; }
  const f = a / 255, g = 1 - f;
  const r = ((c & 255) * f + (d & 255) * g) | 0, gg = (((c >> 8) & 255) * f + ((d >> 8) & 255) * g) | 0, bb = (((c >> 16) & 255) * f + ((d >> 16) & 255) * g) | 0;
  const da = d >>> 24, na = Math.min(255, a + da * g) | 0;
  ZB.col[i] = (r | (gg << 8) | (bb << 16) | (na << 24)) >>> 0;
}
// a baked model at (sx, sy) like drawBaked; foot = the unlifted screen row of its ground point.
// lean (px, trees in the wind): rows shift like drawBakedLean's three bands (top lean px, middle half, base none)
function zbBaked(m, sx, sy, ang, foot, lean) {
  const b = m.bake;
  if (!b.zcells) { ZB.miss++; return false; } // baked before zb existed (or in a test sandbox): the caller draws it
  let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N;
  const C = b.zcells[i];
  if (!C.k) { const N = b.N; _zbQ.push([m, (i + 1) % N], [m, (i + N - 1) % N]); }
  const K = zbCellK(m, b, i), FLAG = C.flag, pal = b.zpal, px = C.px;
  const X0b = Math.round(sx) - b.ax, Y0 = Math.round(sy) - b.ay, L = foot - Math.round(sy) + zbBias(m); // depth = Y + k + (foot - drawn y)
  const W = ZB.W, H = ZB.H, col = ZB.col, dep = ZB.dep;
  const v0 = Math.max(0, -Y0), v1 = Math.min(b.ch, H - Y0);
  if (v0 >= v1 || X0b - 3 >= W || X0b + b.cw + 3 <= 0) return true;
  let dx0 = 1e9, dx1 = -1, dy0 = 1e9, dy1 = -1;
  const aud = ZB.audit; if (aud) { ZB.cur = ZB.names.length; ZB.names.push(m.name || '?'); }
  let c1 = -1, c2 = -1, half = 0;
  if (lean) { const n = m.n || 20; c2 = clamp(Math.round(b.ay - n * 0.42), 1, b.ch - 1); c1 = clamp(Math.round(b.ay - n * 0.75), 1, c2 - 1); half = (lean / 2) | 0; }
  for (let v = v0; v < v1; v++) {
    const len = C.len[v]; if (!len) continue;
    const X0 = X0b + (v < c1 ? lean : v < c2 ? half : 0);
    const ub = C.u0[v], ua = Math.max(ub, -X0), ue = Math.min(ub + len, W - X0); if (ua >= ue) continue;
    let o = C.off[v] + ua - ub, si = (Y0 + v) * W + X0 + ua;
    const Yd = Y0 + v + L - 1;
    for (let u = ua; u < ue; u++, o++, si++) {
      const c = pal[px[o]]; if (!c) continue;
      const k = K[o];
      if (ZB.probe === si) ZB.log.push([m.name, k, Yd + (k & ~FLAG), dep[si], (pal[px[o]] >>> 0).toString(16), i, px.constructor.name]);
      if (k < FLAG) { const d = Yd + k; if (d >= dep[si]) { dep[si] = d; col[si] = c; if (aud) ZB.own[si] = ZB.cur; } else if (aud) zbAud(si); }
      else { const d = Yd + (k ^ FLAG); if (d >= dep[si]) zbBlend(si, c, c >>> 24); }
    }
    if (X0 + ua < dx0) dx0 = X0 + ua; if (X0 + ue > dx1) dx1 = X0 + ue; if (dy0 > Y0 + v) dy0 = Y0 + v; dy1 = Y0 + v + 1;
  }
  if (dx1 >= 0) zbDirty(dx0, dy0, dx1, dy1);
  return true;
}
// live stack (riders): the same geometry as drawStackLive, into scratch canvases, then composited with depth.
const _zbS = { cd: new Uint32Array(0), kd: new Uint8Array(0) };
// a live model's strip as 32-bit pixels, read once
function zbStripPx(m) {
  if (m.stripPx) return m.stripPx;
  const st = m.strip, x = st.getContext ? st.getContext('2d', { willReadFrequently: true }) : null;
  let d;
  if (x) d = x.getImageData(0, 0, st.width, st.height).data;
  else { const c = makeCanvas(st.width, st.height), cx = c.getContext('2d', { willReadFrequently: true }); cx.drawImage(st, 0, 0); d = cx.getImageData(0, 0, st.width, st.height).data; }
  return (m.stripPx = new Uint32Array(d.buffer.slice(0)));
}
function zbLive(m, sx, sy, ang, o, foot, alpha, xray) {
  const { sw, sh, n, strip } = m;
  const c = Math.cos(ang), s = Math.sin(ang);
  const roll = o.roll || 0, pitch = o.pitch || 0, sc = o.scale || 1, spread = o.spread == null ? 1 : o.spread;
  const inv = spread < 0;
  // tight box: union of every slice's rotated rectangle, so only those pixels are cleared, read back and composited
  const hx = (Math.abs(c) * sw + Math.abs(s) * sh) * sc / 2 + 1, hy = (Math.abs(s) * sw + Math.abs(c) * sh) * SQ * sc / 2 + 1;
  let bx0 = LS, by0 = LS, bx1 = 0, by1 = 0;
  for (let k = 0; k < n; k++) {
    const lx = pitch * k * sc, ly = roll * k * sc, cx = LAX + lx * c - ly * s, cy = LAY - k * spread * sc + (lx * s + ly * c) * SQ;
    if (cx - hx < bx0) bx0 = cx - hx; if (cx + hx > bx1) bx1 = cx + hx;
    if (cy - hy < by0) by0 = cy - hy; if (cy + hy > by1) by1 = cy + hy;
  }
  bx0 = Math.max(0, Math.floor(bx0) - 1); by0 = Math.max(0, Math.floor(by0) - 1);
  bx1 = Math.min(LS, Math.ceil(bx1) + 1); by1 = Math.min(LS, Math.ceil(by1) + 1);
  if (bx1 <= bx0 || by1 <= by0) return;
  const BW = bx1 - bx0, BH = by1 - by0;
  // rasterise the slices in JS, as canvas drawImage does with smoothing off (nearest texel at each pixel centre):
  // a canvas draw plus getImageData stalls on the read back, which cost ~3 ms a frame on a Mac
  const sp = zbStripPx(m), SW = strip.width, NP = BW * BH;
  if (_zbS.cd.length < NP) { _zbS.cd = new Uint32Array(NP * 2); _zbS.kd = new Uint8Array(NP * 2); }
  const cd = _zbS.cd, kd = _zbS.kd; cd.fill(0, 0, NP); kd.fill(0, 0, NP);
  const A = c * sc, B = s * SQ * sc, Cm = -s * sc, D = c * SQ * sc, det = A * D - B * Cm;
  if (Math.abs(det) < 1e-9) return;
  const ia = D / det, ib = -B / det, ic = -Cm / det, id = A / det; // u = ia*dx + ic*dy, v = ib*dx + id*dy
  for (let j = 0; j < n; j++) {
    const k = inv ? n - 1 - j : j, lx = pitch * k * sc, ly = roll * k * sc;
    const ex = LAX + lx * c - ly * s, ey = LAY - k * spread * sc + (lx * s + ly * c) * SQ;
    const x0 = Math.max(bx0, Math.floor(ex - hx)), x1 = Math.min(bx1, Math.ceil(ex + hx));
    const y0 = Math.max(by0, Math.floor(ey - hy)), y1 = Math.min(by1, Math.ceil(ey + hy));
    const kb = k + 1, sx0 = k * sw;
    for (let y = y0; y < y1; y++) {
      const dy = y + 0.5 - ey, row = (y - by0) * BW - bx0;
      let u = ia * (x0 + 0.5 - ex) + ic * dy + sw / 2 + 1e-3, v = ib * (x0 + 0.5 - ex) + id * dy + sh / 2 - 1e-3; // the nudge matches Skia's nearest texel on ties
      for (let x = x0; x < x1; x++, u += ia, v += ib) {
        if (u < 0 || v < 0 || u >= sw || v >= sh) continue;
        const px = sp[(v | 0) * SW + sx0 + (u | 0)];
        if (px >>> 24) { cd[row + x] = px; kd[row + x] = kb; }
      }
    }
  }
  const X0 = Math.round(sx) - LAX + bx0, Y0 = Math.round(sy) - LAY + by0, L = foot - Math.round(sy);
  const W = ZB.W, H = ZB.H, col = ZB.col, dep = ZB.dep, a8 = Math.round(alpha * 255), xa = Math.round((xray || 0) * 255);
  const outline = o.outline !== false, OL = (215 << 24) | (OUTLINE[2] << 16) | (OUTLINE[1] << 8) | OUTLINE[0];
  zbDirty(Math.max(0, X0 - 1), Math.max(0, Y0 - 1), Math.min(W, X0 + BW + 1), Math.min(H, Y0 + BH + 1));
  // per pixel depth: foot row of the slice that painted it (slice height scaled with the stack)
  const kAt = (p) => { const r = kd[p]; return r ? (r - 1) * spread * sc : 0; };
  for (let v = 0; v < BH; v++) {
    const Y = Y0 + v; if (Y < 0 || Y >= H) continue;
    for (let u = 0; u < BW; u++) {
      const Xs = X0 + u; if (Xs < 0 || Xs >= W) continue;
      const p = v * BW + u, cc = cd[p], si = Y * W + Xs;
      if (cc >>> 24 > 110) {
        const d = Y + kAt(p) + L; // Y + k + lift
        if (d >= dep[si]) { if (a8 >= 255) { dep[si] = d; col[si] = (cc | 0xff000000) >>> 0; } else zbBlend(si, cc, a8); }
        else if (xa) zbBlend(si, cc, xa); // seen faintly through what stands in front
      } else if (outline) {
        // outline: a transparent pixel beside an opaque one
        const nb = (u > 0 && cd[p - 1] >>> 24 > 110) ? p - 1 : (u < BW - 1 && cd[p + 1] >>> 24 > 110) ? p + 1 : (v > 0 && cd[p - BW] >>> 24 > 110) ? p - BW : (v < BH - 1 && cd[p + BW] >>> 24 > 110) ? p + BW : -1;
        if (nb < 0) continue;
        const d = Y + kAt(nb) + L;
        if (d >= dep[si] - 1) zbBlend(si, OL, Math.round(215 * alpha));
      }
    }
  }
  ZB.px += BW * BH;
}
// particles with depth: square chips and puffs test against the sprites (they never write depth)
function zbParticles() {
  const W = ZB.W, H = ZB.H, dep = ZB.dep;
  for (let i = 0; i < P.n; i++) {
    const kd = P.kind[i]; if (kd !== 1 && kd !== 0) continue;
    const sx = scrX(P.x[i], P.y[i]), foot = scrY(P.x[i], P.y[i]), sy = foot - zLift(P.z[i]);
    if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
    const t = P.life[i] / P.max[i];
    let r, a, X0, Y0, w, h, shape = null;
    if (kd === 1) { r = P.size[i] | 0 || 1; a = 255; X0 = sx | 0; Y0 = sy | 0; w = h = r; }
    else { r = Math.max(1, Math.min(10, P.size[i] | 0)); a = Math.round(Math.round(Math.min(1, t * 1.6) * 5) / 5 * 0.7 * 255); X0 = (sx | 0) - r; Y0 = (sy | 0) - Math.round(r * 0.8); w = 2 * r; h = Math.round(1.6 * r); shape = true; }
    const c = zbColour(P.col[i]);
    const L = foot - (sy | 0);
    for (let v = 0; v < h; v++) {
      const Y = Y0 + v; if (Y < 0 || Y >= H) continue;
      for (let u = 0; u < w; u++) {
        const X = X0 + u; if (X < 0 || X >= W) continue;
        if (shape) { const dx = (u + 0.5 - r) / r, dy = (v + 0.5 - 0.8 * r) / (0.8 * r); if (dx * dx + dy * dy > 1) continue; }
        const si = Y * W + X, d = (sy | 0) + L; // a particle's depth is its foot: no bias (dust over a canopy floats otherwise)
        if (d >= dep[si]) zbBlend(si, c, a);
      }
    }
    zbDirty(Math.max(0, X0), Math.max(0, Y0), Math.min(W, X0 + w), Math.min(H, Y0 + h));
  }
}
const _zbCol = new Map();
function zbColour(s) {
  let c = _zbCol.get(s); if (c !== undefined) return c;
  const x = (ZB.cx || makeCanvas(1, 1).getContext('2d')); x.fillStyle = s; const h = x.fillStyle; // #rrggbb or rgba(...)
  let r = 255, g = 255, b = 255;
  if (h[0] === '#') { r = parseInt(h.slice(1, 3), 16); g = parseInt(h.slice(3, 5), 16); b = parseInt(h.slice(5, 7), 16); }
  else { const m = h.match(/[\d.]+/g); if (m) { r = +m[0]; g = +m[1]; b = +m[2]; } }
  c = (r | (g << 8) | (b << 16) | (255 << 24)) >>> 0; _zbCol.set(s, c); return c;
}
// put what is in the buffer on the canvas (keeps the depth, so later sprites still test against it).
// With a box (bx0, by0, bx1, by1) only what is waiting inside it goes out: what is drawn next with canvas paths (a rock
// relief) only has to land on top of what it overlaps. Waiting pixels are tracked in 32 px tiles (ZB.tile, set by
// zbDirty), so a box with nothing new in it costs nothing; Pocket Peak draws a dozen or more reliefs a frame, and
// putting the whole buffer out before each was most of the depth pass (2026-12-15, Matt's 120 Hz chop).
const ZB_TS = 32;
function zbFlush(ctx, bx0, by0, bx1, by1) {
  if (ZB.x1 < 0) return;
  const box = bx0 !== undefined;
  const X0 = Math.max(0, box ? Math.floor(bx0) : 0), Y0 = Math.max(0, box ? Math.floor(by0) : 0);
  const X1 = Math.min(ZB.W, box ? Math.ceil(bx1) : ZB.W), Y1 = Math.min(ZB.H, box ? Math.ceil(by1) : ZB.H);
  if (X1 <= X0 || Y1 <= Y0) return;
  const tw = ZB.tw, T = ZB.tile, tx0 = (X0 / ZB_TS) | 0, ty0 = (Y0 / ZB_TS) | 0, tx1 = ((X1 - 1) / ZB_TS) | 0, ty1 = ((Y1 - 1) / ZB_TS) | 0;
  let ux0 = 1e9, uy0 = 1e9, ux1 = -1, uy1 = -1;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const k = ty * tw + tx; if (!T[k]) continue;
    const ax = tx * ZB_TS, ay = ty * ZB_TS;
    if (ax < ux0) ux0 = ax; if (ay < uy0) uy0 = ay; if (ax + ZB_TS > ux1) ux1 = ax + ZB_TS; if (ay + ZB_TS > uy1) uy1 = ay + ZB_TS;
    if (ax >= X0 && ay >= Y0 && ax + ZB_TS <= X1 && ay + ZB_TS <= Y1 || !box) T[k] = 0; // a tile half in the box keeps waiting
  }
  ZB.flushes++;
  if (ux1 < 0) return;
  const x0 = Math.max(X0, ux0), y0 = Math.max(Y0, uy0), w = Math.min(X1, ux1) - x0, h = Math.min(Y1, uy1) - y0;
  if (w > 0 && h > 0) zbPut(ctx, x0, y0, w, h);
  if (!box) { ZB.x0 = ZB.y0 = 1e9; ZB.x1 = ZB.y1 = -1; }
}
function zbPut(ctx, x0, y0, w, h) {
  ZB.cx.putImageData(ZB.img, 0, 0, x0, y0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ZB.cv, x0, y0, w, h, x0, y0, w, h);
  if (!PERFX.noclr) ZB.cx.clearRect(x0, y0, w, h);
  for (let y = y0; y < y0 + h; y++) ZB.col.fill(0, y * ZB.W + x0, y * ZB.W + x0 + w);
}
function zbEnd(ctx, G) { zbFlush(ctx); ZB.active = false; ZB.ms = performance.now() - ZB.t0; if (G) zbWarm(G); }
// slice heights for cells not drawn yet, a little each frame (ZB.budget ms), so turning the camera into a new angle
// finds them ready: first the angles either side of cells just drawn, then every model of the world in turn
const _zbQ = [];
function zbWarm(G) {
  const t0 = performance.now(), lim = ZB.budget;
  while (_zbQ.length && performance.now() - t0 < lim) { const [m, i] = _zbQ.pop(); const b = m.bake; if (b && b.zcells && !b.zcells[i].k) zbCellK(m, b, i); }
  const W = G.W; if (!W || !W.models) return;
  if (W !== ZB.warmW) { ZB.warmW = W; ZB.warmM = 0; ZB.warmI = 0; }
  while (ZB.warmM < W.models.length && performance.now() - t0 < lim) {
    const m = W.models[ZB.warmM], b = m && m.bake;
    if (!b || !b.zcells || ZB.warmI >= b.N) { ZB.warmM++; ZB.warmI = 0; continue; }
    if (!b.zcells[ZB.warmI].k) zbCellK(m, b, ZB.warmI);
    ZB.warmI++;
  }
}
function zbRider(look, x, y, z, a, flip, pose, alpha, outline, h, scl, xray) {
  // models stack their slices 1:1 above their base, but the rider is lifted by zLift(z), which squeezes heights over
  // 24: standing on a rail 30 up, the rider is drawn ~3 px lower than the rail top. Give the depth back what the
  // squeeze took, or the rail would hide the feet of whoever grinds it.
  const m = riderModel(look, pose), sy0 = scrY(x, y), foot = sy0 + (z - zLift(z));
  zbLive(m, scrX(x, y), sy0 - zLift(z), a + cam.phi, { spread: Math.cos(flip), pitch: Math.sin(flip) * 0.9, scale: airScale(h) * (scl || 1), outline }, foot, alpha, xray);
}
// one sorted item of renderFrame's sprite list, the zb way (mirrors the canvas branch there)
function zbItem(G, _u, i, S) {
  const o = _item[i], { models, om, ofl, ox, oy, world } = S;
  if (o >= 0) {
    let m = models[om[o]];
    if (ofl[o] & OB_FAN) {
      const dxw = ox[o] - G.rx, dyw = oy[o] - G.ry;
      if (dxw * dxw + dyw * dyw < 320 * 320 && ((S.tAnim + world.oph[o] * 0.05) & 1)) m = models[om[o] + 1] || m;
    }
    const hop = ofl[o] & OB_SPEAKER ? Math.round(G.beat.pulse * 3) : 0;
    const x = _dx[i], y = _dy[i] - world.oz0[o] - hop, a = world.orot[o] + cam.phi, foot = scrY(ox[o], oy[o]);
    // trees lean and pole flags turn in the shared wind (57_wind.js), drawn through the buffer
    if (!WIND.on || !windDraw(G, S.ctx, world, o, m, x, y, a, S.dt, foot)) zbB(S.ctx, m, x, y, a, foot);
    if (m.def && m.def.clock) drawClock(G, S.ctx, m, x, y, a, foot, true); // live run time (65_clock.js)
  } else if (o === -1) {
    if (S.fallA > 0.02) zbRider('player', G.rx, G.ry, S.fallZ, S.spinA, G.rflip, S.pose, S.fallA, S.fallP < 0.5, S.fallP >= 0 ? 0 : G.rz - G.rgz, S.fallP >= 0 ? 1 - 0.8 * S.fallP : 1, S.fallP < 0 ? ZB.xray : 0);
  } else if (o === -2) {
    const gh = S.gh; zbRider('ghost', gh.x, gh.y, gh.z, gh.a, gh.flip, gh.pose, 0.45, false, gh.z - gh.gz);
  } else if (o <= -20000) {
    const rf = G.C.reliefs[-20000 - o];
    if (rf.on) { // flush only if it overlaps what is waiting in the buffer (order only matters where things overlap)
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const A of [rf.bx, rf.tx]) if (A) for (let k = 0; k < A.length; k++) { if (A[k] < x0) x0 = A[k]; if (A[k] > x1) x1 = A[k]; }
      for (const A of [rf.by, rf.ty]) if (A) for (let k = 0; k < A.length; k++) { if (A[k] < y0) y0 = A[k]; if (A[k] > y1) y1 = A[k]; }
      // a lip draws past its outline (scoop, shadow): flush it whole. Faces and plateaus stay inside theirs, so only that box
      if (!(rf.bx && rf.by) || rf.kind === 'lip') zbFlush(S.ctx);
      else if (!(x1 < ZB.x0 - 2 || x0 > ZB.x1 + 2 || y1 < ZB.y0 - 2 || y0 > ZB.y1 + 2)) zbFlush(S.ctx, x0 - 4, y0 - 4, x1 + 4, y1 + 4);
    }
    drawRelief(G, S.ctx, rf);
  } else if (o <= -9000) {
    const c = S.cars[-9000 - o];
    zbB(S.ctx, c.m, _dx[i], _dy[i] - c.lift, c.a + cam.phi, _dy[i]);
  } else if (o <= -5000) {
    const k = -5000 - o, mv = S.mvs[k], m = S.mvState[k], md = models[mv.mF[Math.round(m.b * (mv.mF.length - 1))]];
    drawBakedShadow(S.ctx, md, _dx[i] + 2, _dy[i] + 1, m.a + cam.phi); // straight onto the snow, under the buffer
    zbB(S.ctx, md, _dx[i], _dy[i], m.a + cam.phi, scrY(m.x, m.y));
  } else if (o <= -4000) {
    const d = S.rvD[-4000 - o];
    zbRider(d.look, d.x, d.y, d.z, d.a, d.flip, d.pose, 1, false, d.z - d.gz);
  } else {
    const d = S.kn[-3 - o];
    zbB(S.ctx, d.m, _dx[i], _dy[i] - d.z, d.rot + cam.phi, _dy[i]);
  }
}
