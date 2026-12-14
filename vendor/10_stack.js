// ==== 12_stack.js ====
// ---------- sprite stacking ----------
// Every slice is turned by the same angle, squashed vertically (the camera tilt),
// then lifted one pixel per level. Scenery is baked once per angle into an atlas;
// cars are stacked live every frame so they can roll, pitch and jump.
const SQ = 0.72;
const OUTLINE = [22, 20, 34];
const SH_DX = 0.55, SH_DY = 0.3;

// A bake runs cell by cell (one cell = one angle): each cell's slices are stacked straight into a CPU-backed work atlas
// (no GPU readback), that cell is read back, hardened, outlined and put back, and the finished work atlas is copied
// once into the atlas that is drawn. Cells never touch each other (every cell keeps a clear 1 px margin), so this gives
// the same pixels as baking the whole atlas at once.
// bakeModel bakes now. bakeLazy only marks the model: its m.bake is baked the first time anything reads it, and
// bakeStep bakes it a few cells at a time in the background (45_world queues a course's models, 90_main pumps them),
// so building a world costs no baking at all. bakeReady(m) is m.bake if it is baked, else null (never bakes).
function bakeStart(m, N) {
  const { sw, sh, n, strip } = m;
  const R = Math.ceil(Math.hypot(sw, sh) / 2) + 1;
  const cw = 2 * R + 2, ch = Math.ceil(2 * R * SQ) + n + 3;
  const ax = R + 1, ay = ch - 2 - Math.ceil(R * SQ);
  const cols = Math.max(1, Math.min(N, Math.floor(1024 / cw)));
  const rows = Math.ceil(N / cols);
  const work = makeCanvas(cols * cw, rows * ch), ctx = work.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  const J = { m, N, i: 0, work, ctx, cw, ch, ax, ay, cols, shadow: null, sil: null, zb: null };
  // shadow atlas: the silhouettes pushed sideways as they rise
  if (m.shadow !== false) {
    const sil = makeCanvas(strip.width, strip.height), sx = sil.getContext('2d');
    sx.drawImage(strip, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, sil.width, sil.height);
    const ext = Math.ceil(n * SH_DX) + 1, exty = Math.ceil(n * SH_DY) + 1;
    const scw = 2 * R + 2 + ext, sch = Math.ceil(2 * R * SQ) + 2 + exty;
    const sax = R + 1, say = Math.ceil(R * SQ) + 1;
    const scols = Math.max(1, Math.min(N, Math.floor(1024 / scw))), srows = Math.ceil(N / scols);
    const sat = makeCanvas(scols * scw, srows * sch), c2 = sat.getContext('2d');
    c2.imageSmoothingEnabled = false;
    J.sil = sil; J.c2 = c2; J.shadow = { atlas: sat, cw: scw, ch: sch, ax: sax, ay: say, cols: scols };
  }
  if (typeof zbKeepStart === 'function') J.zb = zbKeepStart(); // a compact CPU copy for the depth-buffered sprite pass (66_zbuf.js)
  return J;
}
function bakeCell(J) {
  const { m, N, cw, ch, ax, ay, cols } = J, { sw, sh, n, strip } = m, i = J.i++;
  const ctx = J.ctx, cx0 = (i % cols) * cw, cy0 = Math.floor(i / cols) * ch;
  const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a);
  for (let k = 0; k < n; k++) {
    ctx.setTransform(c, s * SQ, -s, c * SQ, cx0 + ax, cy0 + ay - k);
    ctx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // harden alpha and outline the stack
  const img = ctx.getImageData(cx0, cy0, cw, ch), d = img.data, W = cw, H = ch;
  const solid = new Uint8Array(W * H);
  for (let q = 0, p = 3; q < W * H; q++, p += 4) { if (d[p] > 110) { solid[q] = 1; d[p] = 255; } else d[p] = 0; }
  if (m.outline !== false) {
    const oa = m.outline === 'soft' ? 120 : 215;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const q = y * W + x;
      if (!solid[q] && ((x > 0 && solid[q - 1]) || (x < W - 1 && solid[q + 1]) || (y > 0 && solid[q - W]) || (y < H - 1 && solid[q + W]))) {
        const p = q * 4; d[p] = OUTLINE[0]; d[p + 1] = OUTLINE[1]; d[p + 2] = OUTLINE[2]; d[p + 3] = oa;
      }
    }
  }
  ctx.putImageData(img, cx0, cy0);
  if (J.zb) zbKeepCell(J.zb, i, new Uint32Array(d.buffer, d.byteOffset, W * H), W, H);
  if (J.shadow) {
    const S = J.shadow, c2 = J.c2, step = n > 14 ? 2 : 1;
    const ox = (i % S.cols) * S.cw + S.ax, oy = Math.floor(i / S.cols) * S.ch + S.ay;
    for (let k = 0; k < n; k += step) {
      c2.setTransform(c, s * SQ, -s, c * SQ, ox + Math.round(k * SH_DX), oy + Math.round(k * SH_DY));
      c2.drawImage(J.sil, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
    }
  }
}
function bakeEnd(J) {
  const { m, N, work, cw, ch, ax, ay, cols, shadow } = J;
  if (shadow) J.c2.setTransform(1, 0, 0, 1, 0, 0);
  const atlas = makeCanvas(work.width, work.height); atlas.getContext('2d').drawImage(work, 0, 0);
  work.width = 0; // let the work copy go
  const b = { atlas, cw, ch, ax, ay, cols, N, shadow };
  if (J.zb) zbKeepEnd(J.zb, b);
  return b;
}
function bakeModel(m, N) {
  if (m._bakeN) { if (m._bakeN === N) return bakeFinish(m); bakeDrop(m); }
  if (m.bake && m.bake.N === N) return m.bake;
  const J = bakeStart(m, N);
  while (J.i < N) bakeCell(J);
  return (m.bake = bakeEnd(J));
}
// bake later: on first read of m.bake, or a little at a time from bakeStep
function bakeLazy(m, N) {
  if (m._bakeN) { if (m._bakeN === N) return; bakeDrop(m); }
  if (m.bake && m.bake.N === N) return;
  m._bakeN = N; m._bakeJ = null;
  Object.defineProperty(m, 'bake', { configurable: true, enumerable: true, get() { return bakeFinish(m); } });
}
function bakeDrop(m) { delete m.bake; m.bake = null; m._bakeN = 0; m._bakeJ = null; }
function bakeFinish(m) {
  const N = m._bakeN, J = m._bakeJ || bakeStart(m, N);
  while (J.i < N) bakeCell(J);
  delete m.bake; m._bakeN = 0; m._bakeJ = null;
  return (m.bake = bakeEnd(J));
}
// bake cells until performance.now() passes `until`; true once the model is baked
function bakeStep(m, until) {
  if (!m._bakeN) return true;
  const J = m._bakeJ || (m._bakeJ = bakeStart(m, m._bakeN));
  while (J.i < J.N && performance.now() < until) bakeCell(J);
  if (J.i < J.N) return false;
  bakeFinish(m); return true;
}
const bakeReady = (m) => m._bakeN ? null : m.bake;
// a bake's anchor (ax, ay) worked out from the model's size, without baking it: for culling what is off screen
function bakeBox(m) {
  if (m._box) return m._box;
  const R = Math.ceil(Math.hypot(m.sw, m.sh) / 2) + 1, ch = Math.ceil(2 * R * SQ) + m.n + 3;
  return (m._box = { ax: R + 1, ay: ch - 2 - Math.ceil(R * SQ) });
}

function drawBaked(ctx, m, sx, sy, ang) {
  const b = m.bake;
  let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N;
  ctx.drawImage(b.atlas, (i % b.cols) * b.cw, ((i / b.cols) | 0) * b.ch, b.cw, b.ch, Math.round(sx) - b.ax, Math.round(sy) - b.ay, b.cw, b.ch);
}
function drawBakedShadow(ctx, m, sx, sy, ang) {
  const b = m.bake, s = b.shadow; if (!s) return;
  let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N;
  ctx.drawImage(s.atlas, (i % s.cols) * s.cw, ((i / s.cols) | 0) * s.ch, s.cw, s.ch, Math.round(sx) - s.ax, Math.round(sy) - s.ay, s.cw, s.ch);
}

// live stack with outline, for things that turn smoothly.
// When the stack is inverted (spread < 0, mid-flip) slices paint top-down so the board's base layer
// ends up on top: you see the belly. Scale grows the footprint and the stack height together.
const LS = 128, LAX = 64, LAY = 70;
const _scr = makeCanvas(LS, LS), _scrx = _scr.getContext('2d');
const _sil = makeCanvas(LS, LS), _silx = _sil.getContext('2d');
function drawStackLive(ctx, m, sx, sy, ang, o) {
  o = o || {};
  const { sw, sh, n, strip } = m;
  const c = Math.cos(ang), s = Math.sin(ang);
  const roll = o.roll || 0, pitch = o.pitch || 0, sc = o.scale || 1, spread = o.spread == null ? 1 : o.spread;
  _scrx.setTransform(1, 0, 0, 1, 0, 0); _scrx.clearRect(0, 0, LS, LS); _scrx.imageSmoothingEnabled = false;
  const inv = spread < 0;
  for (let j = 0; j < n; j++) {
    const k = inv ? n - 1 - j : j;
    // roll shifts upper slices across the car, pitch along it
    const lx = pitch * k * sc, ly = roll * k * sc;
    const ox = lx * c - ly * s, oy = (lx * s + ly * c) * SQ;
    _scrx.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, LAX + ox, LAY - k * spread * sc + oy);
    _scrx.drawImage(strip, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
  }
  const X = Math.round(sx) - LAX, Y = Math.round(sy) - LAY;
  if (o.silhouette) {
    _silx.globalCompositeOperation = 'copy'; _silx.drawImage(_scr, 0, 0);
    _silx.globalCompositeOperation = 'source-in'; _silx.fillStyle = o.silhouette; _silx.fillRect(0, 0, LS, LS);
    ctx.drawImage(_sil, X, Y);
    return;
  }
  if (o.outline !== false) {
    _silx.globalCompositeOperation = 'copy'; _silx.drawImage(_scr, 0, 0);
    _silx.globalCompositeOperation = 'source-in'; _silx.fillStyle = 'rgb(22,20,34)'; _silx.fillRect(0, 0, LS, LS);
    ctx.drawImage(_sil, X - 1, Y); ctx.drawImage(_sil, X + 1, Y); ctx.drawImage(_sil, X, Y - 1); ctx.drawImage(_sil, X, Y + 1);
  }
  ctx.drawImage(_scr, X, Y);
}
function drawStackShadowLive(ctx, m, sx, sy, ang, lift, scale) {
  const { sw, sh, n } = m;
  if (!m.sil) {
    m.sil = makeCanvas(m.strip.width, m.strip.height); const x = m.sil.getContext('2d');
    x.drawImage(m.strip, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, m.sil.width, m.sil.height);
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  lift = lift || 0; const sc = scale || 1;
  for (let k = 0; k < n; k += 2) {
    ctx.setTransform(c * sc, s * SQ * sc, -s * sc, c * SQ * sc, Math.round(sx + (k + lift) * SH_DX), Math.round(sy + (k + lift) * SH_DY));
    ctx.drawImage(m.sil, k * sw, 0, sw, sh, -sw / 2, -sh / 2, sw, sh);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
