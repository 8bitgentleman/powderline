// ==== 66_zbuf.js ====
// RESEARCH PROTOTYPE (not wired on by default): a per-pixel depth buffer for the sprite pass.
//
// Today renderFrame sorts whole objects by one key (their foot on screen, with +-40 nudges for banners, rails
// and riders in the air) and paints them back to front. A long or tall object has one key for its whole
// body, so a rider can draw over a banner they are still uphill of, or under a rail they are standing beside.
//
// Here every sprite pixel carries its own depth instead. In this oblique view a voxel drawn at screen row Y,
// lifted k px off its foot, stands on the ground at screen row Y + k: that foot row is its depth (bigger =
// nearer the camera). The bake already paints slice k at oy - k, so a second bake with every slice filled with
// the colour k gives k per atlas pixel. A pixel is written only if it is nearer than what is there.
//
// Sprites are composited in JS into one RGBA buffer (ZB.img) and put on the canvas in one blit. Things drawn
// with canvas paths (rock reliefs, overpasses, line particles) flush the buffer and draw in sort order as before.
//
// Toggle: ZB.on (dev: #zbuf in the URL, or ZB.on = true in the console). ZB.ms: compositor time last frame.
const ZB = { on: false, active: false, W: 0, H: 0, img: null, col: null, dep: null, cv: null, cx: null,
  x0: 1e9, y0: 1e9, x1: -1, y1: -1, ms: 0, px: 0, prepMs: 0, xray: 0.28, probe: -1, log: [] };
try { if (typeof location !== 'undefined' && /[#?&]zbuf/.test(location.href)) ZB.on = true; } catch (e) { /* worker */ }

function zbBegin(W, H) {
  if (ZB.W !== W || ZB.H !== H || !ZB.img) {
    ZB.W = W; ZB.H = H;
    ZB.cv = makeCanvas(W, H); ZB.cx = ZB.cv.getContext('2d');
    ZB.img = ZB.cx.createImageData(W, H); ZB.col = new Uint32Array(ZB.img.data.buffer);
    ZB.dep = new Float32Array(W * H);
  }
  ZB.col.fill(0); ZB.dep.fill(-1e9);
  ZB.x0 = ZB.y0 = 1e9; ZB.x1 = ZB.y1 = -1; ZB.px = 0;
  ZB.active = true; ZB.t0 = performance.now(); ZB.flushes = 0;
}
// k-coded copy of a model's strip: every opaque pixel of slice k becomes rgb(k + 1, 0, 0)
function zbKStrip(m) {
  if (m.kstrip) return m.kstrip;
  const { sw, sh, n, strip } = m, c = makeCanvas(strip.width, strip.height), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(strip, 0, 0);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let y = 0; y < c.height; y++) for (let X = 0; X < c.width; X++) {
    const p = (y * c.width + X) * 4, k = Math.min(254, (X / sw) | 0);
    if (d[p + 3] > 0) { d[p] = k + 1; d[p + 1] = 0; d[p + 2] = 0; }
  }
  x.putImageData(im, 0, 0);
  return (m.kstrip = c);
}
// CPU copies of a baked model: colour (Uint32 ABGR) and slice height per atlas pixel (0 = no voxel: outline)
function zbPrep(m) {
  const b = m.bake;
  if (b.zc) return b;
  const t0 = performance.now();
  const W = b.atlas.width, H = b.atlas.height;
  const cx = b.atlas.getContext('2d', { willReadFrequently: true });
  b.zc = new Uint32Array(cx.getImageData(0, 0, W, H).data.buffer);
  // the k bake: the same transforms as bakeModel, each slice filled with its k (later slices win, like the colour bake)
  const ks = zbKStrip(m), kc = makeCanvas(W, H), kx = kc.getContext('2d', { willReadFrequently: true });
  kx.imageSmoothingEnabled = false;
  const { sw, sh, n } = m;
  for (let i = 0; i < b.N; i++) {
    const a = i / b.N * TAU, c = Math.cos(a), s = Math.sin(a);
    const ox = (i % b.cols) * b.cw + b.ax, oy = Math.floor(i / b.cols) * b.ch + b.ay;
    for (let k = 0; k < n; k++) { kx.setTransform(c, s * SQ, -s, c * SQ, ox, oy - k); kx.drawImage(ks, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh); }
  }
  const kd = kx.getImageData(0, 0, W, H).data, zk = new Uint16Array(W * H);
  for (let i = 0, p = 0; i < W * H; i++, p += 4) zk[i] = kd[p + 3] > 110 ? kd[p] : 0;
  // outline pixels (colour but no voxel) take the height of the voxel beside them, flagged 0x8000: they test, never write
  const zc = b.zc;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (zk[i] || !zc[i]) continue;
    let k = 0;
    if (x > 0 && zk[i - 1] > k && zk[i - 1] < 0x8000) k = zk[i - 1];
    if (x < W - 1 && zk[i + 1] > k && zk[i + 1] < 0x8000) k = zk[i + 1];
    if (y > 0 && zk[i - W] > k && zk[i - W] < 0x8000) k = zk[i - W];
    if (y < H - 1 && zk[i + W] > k && zk[i + W] < 0x8000) k = zk[i + W];
    zk[i] = 0x8000 | (k || 1);
  }
  b.zk = zk;
  // per atlas row: first and last coloured pixel (most of a cell is empty)
  const r0 = new Int16Array(H), r1 = new Int16Array(H);
  for (let y = 0; y < H; y++) { let a = -1, e = -1; for (let x = 0; x < W; x++) if (zc[y * W + x]) { if (a < 0) a = x; e = x; } r0[y] = a; r1[y] = e; }
  b.zr0 = r0; b.zr1 = r1;
  ZB.prepMs += performance.now() - t0;
  return b;
}
function zbDirty(x0, y0, x1, y1) {
  if (x0 < ZB.x0) ZB.x0 = x0; if (y0 < ZB.y0) ZB.y0 = y0; if (x1 > ZB.x1) ZB.x1 = x1; if (y1 > ZB.y1) ZB.y1 = y1;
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
// a baked model at (sx, sy) like drawBaked; foot = the unlifted screen row of its ground point
function zbBaked(m, sx, sy, ang, foot) {
  const b = zbPrep(m);
  let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N;
  const ax0 = (i % b.cols) * b.cw, ay0 = ((i / b.cols) | 0) * b.ch, AW = b.atlas.width;
  const X0 = Math.round(sx) - b.ax, Y0 = Math.round(sy) - b.ay, L = foot - Math.round(sy); // depth = Y + k + (foot - drawn y)
  const W = ZB.W, H = ZB.H, col = ZB.col, dep = ZB.dep, zc = b.zc, zk = b.zk;
  const u0 = Math.max(0, -X0), u1 = Math.min(b.cw, W - X0), v0 = Math.max(0, -Y0), v1 = Math.min(b.ch, H - Y0);
  if (u0 >= u1 || v0 >= v1) return;
  zbDirty(X0 + u0, Y0 + v0, X0 + u1, Y0 + v1);
  const zr0 = b.zr0, zr1 = b.zr1;
  for (let v = v0; v < v1; v++) {
    // the row's coloured run, clipped to this cell (the run spans the whole atlas row, so clamp to the cell)
    const ar = ay0 + v; if (zr0[ar] < 0) continue;
    const ua = Math.max(u0, zr0[ar] - ax0), ub = Math.min(u1, zr1[ar] - ax0 + 1); if (ua >= ub) continue;
    let ai = ar * AW + ax0 + ua, si = (Y0 + v) * W + X0 + ua;
    for (let u = ua; u < ub; u++, ai++, si++) {
      const c = zc[ai]; if (!c) continue;
      const k = zk[ai];
      if (ZB.probe === si) ZB.log.push([m.name, k & 0x7fff, k >= 0x8000 ? 'outline' : 'vox', Y0 + v + ((k & 0x7fff) - 1) + L, dep[si], 'foot', foot, 'L', L]);
      if (k < 0x8000) { const d = Y0 + v + (k - 1) + L; if (d >= dep[si]) { dep[si] = d; col[si] = c; } }
      else { // outline: blends, never writes depth, hides behind nearer pixels
        const d = Y0 + v + (k & 0x7fff) - 1 + L; if (d >= dep[si]) zbBlend(si, c, c >>> 24);
      }
    }
  }
  ZB.px += (u1 - u0) * (v1 - v0);
}
// live stack (riders): the same geometry as drawStackLive, into scratch canvases, then composited with depth.
const _zbS = { cv: null, x: null, kc: null, kx: null };
function zbLive(m, sx, sy, ang, o, foot, alpha, xray) {
  if (!_zbS.cv) {
    _zbS.cv = makeCanvas(LS, LS); _zbS.x = _zbS.cv.getContext('2d', { willReadFrequently: true });
    _zbS.kc = makeCanvas(LS, LS); _zbS.kx = _zbS.kc.getContext('2d', { willReadFrequently: true });
  }
  const { sw, sh, n, strip } = m, ks = zbKStrip(m);
  const c = Math.cos(ang), s = Math.sin(ang);
  const roll = o.roll || 0, pitch = o.pitch || 0, sc = o.scale || 1, spread = o.spread == null ? 1 : o.spread;
  const X = _zbS.x, KX = _zbS.kx;
  for (const q of [X, KX]) { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, LS, LS); q.imageSmoothingEnabled = false; }
  const inv = spread < 0;
  for (let j = 0; j < n; j++) {
    const k = inv ? n - 1 - j : j, lx = pitch * k * sc, ly = roll * k * sc;
    const ox = lx * c - ly * s, oy = (lx * s + ly * c) * SQ;
    X.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, LAX + ox, LAY - k * spread * sc + oy);
    X.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
    KX.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, LAX + ox, LAY - k * spread * sc + oy);
    KX.drawImage(ks, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
  }
  const cd = new Uint32Array(X.getImageData(0, 0, LS, LS).data.buffer), kd = KX.getImageData(0, 0, LS, LS).data;
  const X0 = Math.round(sx) - LAX, Y0 = Math.round(sy) - LAY, L = foot - Math.round(sy);
  const W = ZB.W, H = ZB.H, col = ZB.col, dep = ZB.dep, a8 = Math.round(alpha * 255), xa = Math.round((xray || 0) * 255);
  const outline = o.outline !== false, OL = (215 << 24) | (OUTLINE[2] << 16) | (OUTLINE[1] << 8) | OUTLINE[0];
  zbDirty(Math.max(0, X0 - 1), Math.max(0, Y0 - 1), Math.min(W, X0 + LS + 1), Math.min(H, Y0 + LS + 1));
  // per pixel depth: foot row of the slice that painted it (slice height scaled with the stack)
  const kAt = (p) => { const r = kd[p * 4]; return r ? (r - 1) * spread * sc : 0; };
  for (let v = 0; v < LS; v++) {
    const Y = Y0 + v; if (Y < 0 || Y >= H) continue;
    for (let u = 0; u < LS; u++) {
      const Xs = X0 + u; if (Xs < 0 || Xs >= W) continue;
      const p = v * LS + u, cc = cd[p], si = Y * W + Xs;
      if (cc >>> 24 > 110) {
        const d = Y + kAt(p) + L; // Y + k + lift
        if (d >= dep[si]) { if (a8 >= 255) { dep[si] = d; col[si] = (cc | 0xff000000) >>> 0; } else zbBlend(si, cc, a8); }
        else if (xa) zbBlend(si, cc, xa); // seen faintly through what stands in front
      } else if (outline) {
        // outline: a transparent pixel beside an opaque one
        const nb = (u > 0 && cd[p - 1] >>> 24 > 110) ? p - 1 : (u < LS - 1 && cd[p + 1] >>> 24 > 110) ? p + 1 : (v > 0 && cd[p - LS] >>> 24 > 110) ? p - LS : (v < LS - 1 && cd[p + LS] >>> 24 > 110) ? p + LS : -1;
        if (nb < 0) continue;
        const d = Y + kAt(nb) + L;
        if (d >= dep[si] - 1) zbBlend(si, OL, Math.round(215 * alpha));
      }
    }
  }
  ZB.px += LS * LS;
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
// put what is in the buffer on the canvas (keeps the depth, so later sprites still test against it)
function zbFlush(ctx) {
  if (ZB.x1 < 0) return;
  const x0 = Math.max(0, ZB.x0), y0 = Math.max(0, ZB.y0), w = Math.min(ZB.W, ZB.x1) - x0, h = Math.min(ZB.H, ZB.y1) - y0;
  if (w > 0 && h > 0) {
    ZB.cx.putImageData(ZB.img, 0, 0, x0, y0, w, h);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ZB.cv, x0, y0, w, h, x0, y0, w, h);
    ZB.cx.clearRect(x0, y0, w, h);
    for (let y = y0; y < y0 + h; y++) ZB.col.fill(0, y * ZB.W + x0, y * ZB.W + x0 + w);
  }
  ZB.x0 = ZB.y0 = 1e9; ZB.x1 = ZB.y1 = -1; ZB.flushes++;
}
function zbEnd(ctx) { zbFlush(ctx); ZB.active = false; ZB.ms = performance.now() - ZB.t0; }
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
    zbBaked(m, _dx[i], _dy[i] - world.oz0[o] - hop, world.orot[o] + cam.phi, scrY(ox[o], oy[o]));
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
      if (!(rf.bx && rf.by) || !(x1 < ZB.x0 - 2 || x0 > ZB.x1 + 2 || y1 < ZB.y0 - 2 || y0 > ZB.y1 + 2)) zbFlush(S.ctx);
    }
    drawRelief(G, S.ctx, rf);
  } else if (o <= -9000) {
    const c = S.cars[-9000 - o];
    zbBaked(c.m, _dx[i], _dy[i] - c.lift, c.a + cam.phi, _dy[i]);
  } else if (o <= -5000) {
    const k = -5000 - o, mv = S.mvs[k], m = S.mvState[k], md = models[mv.mF[Math.round(m.b * (mv.mF.length - 1))]];
    drawBakedShadow(S.ctx, md, _dx[i] + 2, _dy[i] + 1, m.a + cam.phi); // straight onto the snow, under the buffer
    zbBaked(md, _dx[i], _dy[i], m.a + cam.phi, scrY(m.x, m.y));
  } else if (o <= -4000) {
    const d = S.rvD[-4000 - o];
    zbRider(d.look, d.x, d.y, d.z, d.a, d.flip, d.pose, 1, false, d.z - d.gz);
  } else {
    const d = S.kn[-3 - o];
    zbBaked(d.m, _dx[i], _dy[i] - d.z, d.rot + cam.phi, _dy[i]);
  }
}
