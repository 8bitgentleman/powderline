// ==== 59_light.js ====
// Night light, soft and pixel-crisp (render only, never touches the sim).
//
// The classic night light adds smooth radial gradients into a light layer with 'lighter' and multiplies the frame
// by it; lamps then get a second additive gradient on top. Two things go wrong with that: overlapping pools clip to
// 255 in every channel, so an amber or magenta lamp turns white in the middle (the colour washes out), and the
// gradients are smooth vector blobs on a pixel-art frame.
//
// LIGHTFX.mode 'soft' keeps the same light sources and sprites but:
//   1. accumulates the light in headroom: everything is drawn at LGAIN = 1 / LENC into a CPU canvas, so a pixel can
//      hold up to LENC x white before it clips;
//   2. soft-caps the total light per pixel, hue-preserving: the brightest channel m goes through a knee + shoulder,
//      above the knee  T = K + (1 - K) * x / (1 + 0.68 x),  x = (m - K) / (1 - K), and all three channels scale by
//      T / m, so an amber pool stays amber instead of going white. What lands above 1 (at most ~0.19) is added back
//      as a faint honey highlight instead of being thrown away;
//   3. quantises each pool's own light (not the ambient) to Q steps per unit with a world-locked 4x4 Bayer threshold:
//      the pools become stepped rings with dithered edges, the way pixel art draws light, and the dither pattern is
//      fixed to the snow (screen pixel -> world through the inverse camera), so it doesn't crawl as you ride;
//   4. the lamps' own bloom gets the same treatment with the plain soft cap V = m / (1 + 0.68 m) (it never sums past
//      ~1.47 however many lamps overlap) and the same dither.
// Matt (2026-12-14) found the dither bands more disruptive than the smooth pools, so LIGHTFX.dither is off by default:
// soft then means the soft cap alone, pools as smooth as before, upscaled smoothly. ?glow=dither turns the bands on.
// LIGHTFX.res 4 (the default) works the smooth light at quarter resolution: its pools are soft blobs that upscale
// smoothly, and the read back of the light canvases cost ~2.3 ms a frame at half resolution on a Mac (v0.46.3).
// Dithered light works at half resolution (res 2), so the dither cells are 2 x 2 art pixels: about a fifth of the cost
// of res 1. ?glow=half forces res 2 for comparison. ?glow=full picks res 1 (1 x 1 dither, crisper, ~3-5 ms a frame in a software canvas).
// 'classic' is the old path. ?glow=classic (or #glow=classic) picks it for comparison; `pl shoot --glow` too.
//
// Cost: one pass over the light (W x H / res^2, ~118 x 255 on a phone) reading two small CPU canvases and writing
// them back, then two drawImage calls. Measured in docs/glow.md. Only on courses with night lights (tod.lights); day and dusk skip it.
// render experiments for frame-time tests on real GPUs, off unless named in the link (#perf=zbcpu,glowcpu,noclr)
const PERFX = {};
(() => { try { const m = /[?#&]perf=([\w,]+)/.exec(location.href); if (m) for (const k of m[1].split(',')) PERFX[k] = true; } catch (e) { /* node */ } })();
const LIGHTFX = { mode: 'soft', res: 4, dither: false, Q: 4, dw: 0.5, knee: 0.7, cap: 0.68, alb: 0.85, ms: 0 };
(() => { try { const m = /[?#&]glow=(\w+)/.exec(location.href); if (m) { const g = m[1]; LIGHTFX.mode = g === 'classic' ? 'classic' : 'soft'; LIGHTFX.dither = g === 'dither' || g === 'full'; if (g === 'full') LIGHTFX.res = 1; if (g === 'half') LIGHTFX.res = 2; } } catch (e) { /* node */ } })();
// what every light draw multiplies its alpha by: 1 classic, 1 / LENC while a soft light layer is being drawn
let LGAIN = 1;
const LENC = 4;
// 4x4 Bayer thresholds in (0, 1)
const BAYER4 = new Float32Array([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16));
const LF = { w: 0, h: 0, lt: null, ltx: null, bl: null, blx: null, amb: [0, 0, 0] };
function lfSize() {
  const rs = LIGHTFX.res <= 1 ? 1 : LIGHTFX.dither ? 2 : LIGHTFX.res, w = Math.ceil(V.W / rs), h = Math.ceil(V.H / rs);
  if (LF.w === w && LF.h === h && LF.rs === rs && LF.lt) return;
  LF.w = w; LF.h = h; LF.rs = rs;
  LF.lt = makeCanvas(w, h); LF.ltx = LF.lt.getContext('2d', { willReadFrequently: true });
  LF.bl = makeCanvas(w, h); LF.blx = LF.bl.getContext('2d', { willReadFrequently: true });
}
// start a soft light layer: ambient (in headroom) into LF.lt, LF.bl cleared for the lamps' bloom. Returns the light ctx
function softLightBegin(amb) {
  lfSize();
  const lx = LF.ltx, bx = LF.blx;
  LF.amb[0] = amb[0]; LF.amb[1] = amb[1]; LF.amb[2] = amb[2];
  lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.globalAlpha = 1;
  lx.fillStyle = 'rgb(' + amb.map(v => Math.round(v / LENC)).join(',') + ')'; lx.fillRect(0, 0, LF.w, LF.h);
  if (LF.rs > 1) lx.setTransform(1 / LF.rs, 0, 0, 1 / LF.rs, 0, 0);
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'source-over'; bx.globalAlpha = 1;
  bx.fillStyle = '#000'; bx.fillRect(0, 0, LF.w, LF.h);
  if (LF.rs > 1) bx.setTransform(1 / LF.rs, 0, 0, 1 / LF.rs, 0, 0);
  LGAIN = 1 / LENC;
  return lx;
}
// the shoulder on the total light's brightest channel (see the top)
function lfShoulder(m, K, c) { const x = (m - K) / (1 - K); return K + (1 - K) * x / (1 + c * x); }
// finish: soft cap, dither, then multiply the light onto the frame and add the highlights and bloom
function softLightEnd(ctx) {
  const t0 = performance.now();
  LGAIN = 1; LF.ltx.setTransform(1, 0, 0, 1, 0, 0); LF.blx.setTransform(1, 0, 0, 1, 0, 0);
  const DI = LIGHTFX.dither, RS = LF.rs, W = LF.w, H = LF.h, ld = LF.ltx.getImageData(0, 0, W, H), bd = LF.blx.getImageData(0, 0, W, H), L = ld.data, B = bd.data;
  const k = LENC / 255, ar = LF.amb[0] / 255, ag = LF.amb[1] / 255, ab = LF.amb[2] / 255;
  const ar8 = LF.amb[0], ag8 = LF.amb[1], ab8 = LF.amb[2];
  const Q = LIGHTFX.Q, DW = LIGHTFX.dw, D0 = 0.5 - 0.5 * DW, K = LIGHTFX.knee, CAP = LIGHTFX.cap, ALB = LIGHTFX.alb * 255;
  // 32-bit views: most of the frame is ambient only with no bloom, and those pixels take the fast path
  const L32 = new Uint32Array(L.buffer), B32 = new Uint32Array(B.buffer);
  const le = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;
  const pack = (r, g, b) => le ? ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0 : ((r << 24) | (g << 16) | (b << 8) | 255) >>> 0;
  const ambIn = pack(Math.round(ar8 / LENC), Math.round(ag8 / LENC), Math.round(ab8 / LENC)), ambOut = pack(ar8, ag8, ab8), black = pack(0, 0, 0);
  // screen -> world (ground plane) for the world-locked dither; offset so |0 floors (a multiple of 4 keeps the phase)
  const det = cam.a * cam.d - cam.b * cam.c, ia = cam.d / det, ic = -cam.c / det, ib = -cam.b / det, id = cam.a / det, OFF = 1 << 22;
  const TH = new Float32Array(16); for (let j = 0; j < 16; j++) TH[j] = D0 + DW * BAYER4[j];
  let i = 0;
  for (let y = 0; y < H; y++) {
    const dy = y * RS - cam.f;
    let wx = -ia * cam.e + ic * dy + OFF, wy = -ib * cam.e + id * dy + OFF;
    for (let x = 0; x < W; x++, i += 4, wx += ia * RS, wy += ib * RS) {
      const j = i >> 2, bw = B32[j];
      if (bw === black && L32[j] === ambIn) { L32[j] = ambOut; continue; }
      const t = TH[((((wy / RS) | 0) & 3) << 2) | (((wx / RS) | 0) & 3)];
      // the pools: whatever the light layer holds over the ambient
      let pr = L[i] * k - ar, pg = L[i + 1] * k - ag, pb = L[i + 2] * k - ab;
      if (pr < 0) pr = 0; if (pg < 0) pg = 0; if (pb < 0) pb = 0;
      let p = pr > pg ? pr : pg; if (pb > p) p = pb;
      let er = 0, eg = 0, eb = 0;
      if (p > 0.01) {
        const sc = DI ? Math.floor(p * Q + t) / Q / p : 1;
        let tr = ar + pr * sc, tg = ag + pg * sc, tb = ab + pb * sc;
        let m = tr > tg ? tr : tg; if (tb > m) m = tb;
        if (m > K) { const s = lfShoulder(m, K, CAP) / m; tr *= s; tg *= s; tb *= s; }
        if (tr > 1) { er = (tr - 1) * ALB; tr = 1; } if (tg > 1) { eg = (tg - 1) * ALB; tg = 1; } if (tb > 1) { eb = (tb - 1) * ALB; tb = 1; }
        L[i] = tr * 255; L[i + 1] = tg * 255; L[i + 2] = tb * 255;
      } else L32[j] = ambOut;
      L[i + 3] = 255;
      if (bw === black && er === 0 && eg === 0 && eb === 0) continue;
      // the lamps' own glow: plain soft cap, hue kept, same dither
      const br = B[i] * k, bg = B[i + 1] * k, bb = B[i + 2] * k;
      let bm = br > bg ? br : bg; if (bb > bm) bm = bb;
      if (bm > 0.01) {
        const bq = DI ? Math.floor(bm * Q + t) / Q : bm, s = bq / (1 + CAP * bq) / bm * 255;
        er += br * s; eg += bg * s; eb += bb * s;
      }
      B[i] = er; B[i + 1] = eg; B[i + 2] = eb; B[i + 3] = 255;
    }
  }
  LF.ltx.putImageData(ld, 0, 0); LF.blx.putImageData(bd, 0, 0);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = !DI; // smooth light upscales smooth; bands stay crisp
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(LF.lt, 0, 0, W * RS, H * RS);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(LF.bl, 0, 0, W * RS, H * RS);
  ctx.imageSmoothingEnabled = sm;
  ctx.globalCompositeOperation = 'source-over';
  const dt = performance.now() - t0; LIGHTFX.ms = LIGHTFX.ms ? LIGHTFX.ms * 0.95 + dt * 0.05 : dt;
}
