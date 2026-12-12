// ==== 61_depth.js ====
// What lies below the ground: canyons (Y), pits (a short Y inside the piste) and ledge drops (E). The ground
// chunks leave these holes see-through (depthPaint, called from paintChunk); drawDepth, called before the
// ground, draws what is down there, so the snow round a hole hides whatever a camera above could not see.
//
// How it reads as deep from our camera (downhill is up the screen, height lifts things up it):
//  - a point dd below the lip is drawn DEPTH.drop * dd lower on the screen AND pulled toward the vanishing
//    point (the rider) by camH / (camH + dd). The second part is perspective: the floor slides slower than the
//    lip as you ride up, the far wall shows tall from far off and gives way to the floor as you come over it,
//    and side walls open up as you pass them.
//  - walls: strata bands with snow caught on ledges and a snow cap with icicles at the top; in shade (the sun
//    is behind them), hazier the deeper they go. Only walls facing the camera are drawn: the rest would be
//    under the snow anyway.
//  - the floor: dark, hazy snow, lit only where the sun gets past the rims (their shadows fall on it), a
//    frozen creek, boulders, small trees (the depth ruler), drifting mist.
//  - bridges (the gap between two Y at the same spot): planks painted in the ground, trestle legs splaying
//    down to the floor, the deck's shadow on the floor.
// Render only: the sim knows these holes through crackAt (Y) and ledgeAt (E) in 40_course.js.
const DEPTH = { on: true, camH: 560, drop: 0.42, bands: 12 };

function depthInit(C) {
  const H = C.holes = [];
  const hwAt = (s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  // Y tokens at the same spot make one canyon; the gaps between them are bridges
  const deep = C.F.crack.filter(c => c.deep).sort((a, b) => a.s - b.s || a.l0 - b.l0);
  for (let j = 0; j < deep.length;) {
    const c = deep[j], g = [c];
    while (j + g.length < deep.length && Math.abs(deep[j + g.length].s - c.s) < 1) g.push(deep[j + g.length]);
    j += g.length;
    const lim = hwAt(c.s + c.w / 2) + 420, L0 = Math.max(g[0].l0, -lim), L1 = Math.min(g[g.length - 1].l1, lim);
    const bridges = [];
    for (let k = 1; k < g.length; k++) bridges.push({ b0: g[k - 1].l1, b1: g[k].l0 });
    // the lip, round the hole: near edge left to right, then the far edge back
    const pts = [], n = Math.max(2, Math.ceil((L1 - L0) / 6));
    for (let k = 0; k <= n; k++) { const lat = L0 + (L1 - L0) * k / n; pts.push([crackEdge(c, lat), lat]); }
    for (let k = n; k >= 0; k--) { const lat = L0 + (L1 - L0) * k / n; pts.push([crackEdge(c, lat) + c.w, lat]); }
    H.push(holeMake(C, { kind: 'canyon', c, deep: c.deep, L0, L1, bridges, pts, pit: L1 - L0 < 2 * hwAt(c.s) }));
  }
  for (const q of C.F.ledge) {
    const pts = [], n = Math.max(2, Math.ceil((q.s1 - q.s0) / 8));
    for (let k = 0; k <= n; k++) { const s = q.s0 + (q.s1 - q.s0) * k / n; pts.push([s, q.side * ledgeNear(C, q, s)]); }
    for (let k = n; k >= 0; k--) { const s = q.s0 + (q.s1 - q.s0) * k / n; pts.push([s, q.side * ledgeFar(C, q, s)]); }
    // keep it turning the same way round as a canyon's lip (the wall test below relies on it)
    if (q.side < 0) pts.reverse();
    H.push(holeMake(C, { kind: 'ledge', q, deep: q.deep, bridges: [], pts }));
  }
  return H;
}

// world points, the lip height, the span along the run, and what lies on the floor (all from the course seed)
function holeMake(C, h) {
  const m = h.pts.length;
  h.wx = new Float32Array(m); h.wy = new Float32Array(m); h.wz = new Float32Array(m); h.bx = new Float32Array(m); h.by = new Float32Array(m);
  h.s0 = Infinity; h.s1 = -Infinity;
  for (let k = 0; k < m; k++) {
    const [s, lat] = h.pts[k], P = trackPoint(C, s, lat);
    h.wx[k] = P.x; h.wy[k] = P.y; h.wz[k] = terrainSL(C, s, lat);
    // batter: walls lean back as they go down, so the foot sits further into the hole than the lip. A ledge's
    // shelf-side face leans a lot (from above you see it as a band of rock below the lip, as in a cliff seen
    // from its top); everything else a little
    let bl = 0, bs = 0;
    if (h.kind === 'ledge') { const inner = k < m / 2 === (h.q.side > 0); bl = (inner ? 0.42 : -0.12) * h.q.side * h.deep; }
    else { const near = k <= m / 2 - 1; bs = (near ? 0.06 : -0.1) * h.deep; }
    const B = trackPoint(C, s + bs, lat + bl); h.bx[k] = B.x - P.x; h.by[k] = B.y - P.y;
    h.s0 = Math.min(h.s0, s); h.s1 = Math.max(h.s1, s);
  }
  const rnd = mulberry32(C.def.seed * 131 + Math.round(h.s0));
  // a point on the floor: u across the long way (0..1), v the short way (0 near lip .. 1 far lip)
  const at = h.kind === 'canyon'
    ? (u, v) => { const lat = lerp(h.L0, h.L1, u); return [crackEdge(h.c, lat) + v * h.c.w, lat]; }
    : (u, v) => { const s = lerp(h.q.s0, h.q.s1, u), a = ledgeNear(C, h.q, s), b = ledgeFar(C, h.q, s); return [s, h.q.side * lerp(Math.min(a, b), b, v)]; };
  const toW = ([s, lat]) => { const P = trackPoint(C, s, lat); return [P.x, P.y]; };
  const len = h.kind === 'canyon' ? h.L1 - h.L0 : h.q.s1 - h.q.s0;
  // a frozen creek winding along the floor
  h.creek = [];
  const cv = 0.35 + rnd() * 0.3, cph = rnd() * 6;
  for (let u = 0; u <= 1.0001; u += 6 / len) h.creek.push(toW(at(u, cv + 0.18 * Math.sin(u * len * 0.012 + cph) + 0.06 * Math.sin(u * len * 0.05))));
  // snow patches and talus, boulders, trees
  h.blot = []; h.rock = []; h.tree = [];
  for (let k = 0; k < len / 9; k++) h.blot.push([...toW(at(rnd(), rnd())), 6 + rnd() * 16, rnd()]);
  for (let k = 0; k < len / 40; k++) { const v = rnd() < 0.5 ? rnd() * 0.25 : 0.75 + rnd() * 0.25; h.rock.push([...toW(at(rnd(), v)), 2 + rnd() * 4]); }
  for (let k = 0; k < len / 22; k++) { const v = rnd(); if (Math.abs(v - cv) < 0.14) continue; h.tree.push([...toW(at(rnd(), v)), rnd() < 0.6 ? 'snowspruce1' : 'snowspruce0', rnd() * TAU]); }
  h.mist = Array.from({ length: Math.ceil(len / 120) + 1 }, () => [rnd(), rnd(), 0.6 + rnd() * 0.6]);
  h.mistAt = at; h.toW = toW;
  return h;
}

// ----- ground paint: holes, snow caps on the lips, plank decks -----
// Returns the alpha for this ground pixel (0 = see the depth layer through it) with its colour in out,
// or -1 when this pixel is nothing to do with a hole.
function depthPaint(C, s, lat, n1, out) {
  const H = C.holes;
  for (let j = 0; j < H.length; j++) {
    const h = H[j];
    if (s < h.s0 - 30 || s > h.s1 + 30) continue;
    if (h.kind === 'canyon') {
      if (lat < h.L0 - 3 || lat > h.L1 + 3) continue;
      const c = h.c, e = crackEdge(c, lat), us = s - e, uf = e + c.w - s;
      if (us <= 0 || uf <= 0) continue;
      for (const b of h.bridges) if (lat >= b.b0 && lat <= b.b1) return planks(s - e, lat - b.b0, b.b1 - lat, n1, out);
      if (lat < h.L0 || lat > h.L1) continue;
      // the near lip's cornice hangs out over the drop; the far lip has a thinner cap; the ends a rim
      const ed = Math.min(lat - h.L0, h.L1 - lat);
      if (us < 2.6 || ed < 1.6) { snowCap(out, Math.min(us, ed) / 2.6, n1); return 255; }
      if (uf < 1.4) { snowCap(out, 0.3, n1); return 255; }
      return 0;
    } else {
      const q = h.q;
      if (s <= q.s0 || s >= q.s1) continue;
      const d = lat * q.side, a = ledgeNear(C, q, s), b = ledgeFar(C, q, s);
      if (d <= a || d >= b) continue;
      if (d - a < 2.8) { snowCap(out, (d - a) / 2.8, n1); return 255; }
      if (b - d < 1.6) { snowCap(out, 0.3, n1); return 255; }
      return 0;
    }
  }
  return -1;
}
// a snow cap on a lip: bright, a touch blue at its outer edge, where it curls over
function snowCap(out, t, n1) {
  const k = 0.97 + n1 * 0.05;
  out[0] = (250 - 30 * t) * k; out[1] = (252 - 20 * t) * k; out[2] = 255 - 6 * t;
}
// a plank deck: boards across the run with dark seams, snow drifted on some, rope and posts along both edges
function planks(u, eL, eR, n1, out) {
  const e = Math.min(eL, eR), board = Math.floor(u / 4), f = u - board * 4;
  // the rope rail and its posts along each edge
  if (e < 1.4) { const post = Math.floor(u) % 20 < 2; out[0] = post ? 52 : 92; out[1] = post ? 36 : 70; out[2] = post ? 30 : 54; return 255; }
  const hh = Math.sin(board * 12.9898 + (eL < eR ? 0 : 3.1)) * 43758.5453, w = 0.8 + 0.2 * (hh - Math.floor(hh));
  out[0] = 176 * w; out[1] = 124 * w; out[2] = 82 * w;
  if (f < 0.9) { out[0] = 92; out[1] = 64; out[2] = 48; } // the gap between boards
  else if (n1 > 0.74 && e > 6) { const k = Math.min(0.6, (n1 - 0.74) * 5); out[0] += (242 - out[0]) * k; out[1] += (246 - out[1]) * k; out[2] += (252 - out[2]) * k; } // drifted snow
  if (e < 2.6) { out[0] *= 0.78; out[1] *= 0.78; out[2] *= 0.8; }
  return 255;
}

// ----- the depth layer -----
const _dp = { x: 0, y: 0 };
// screen position of world (x, y) dd below a lip at height z0
function depthProj(x, y, z0, dd) {
  let sx = scrX(x, y), sy = scrY(x, y) - zLift(z0) + DEPTH.drop * dd;
  if (dd > 0) { const k = DEPTH.camH / (DEPTH.camH + dd), vx = V.W / 2, vy = V.ay; sx = vx + (sx - vx) * k; sy = vy + (sy - vy) * k; }
  _dp.x = sx; _dp.y = sy; return _dp;
}
const depthK = (dd) => DEPTH.camH / (DEPTH.camH + dd);
// a lip point k of hole h, dd down its wall (leaning back with the batter)
const holeProj = (h, k, dd) => { const f = dd / h.deep; return depthProj(h.wx[k] + h.bx[k] * f, h.wy[k] + h.by[k] * f, h.wz[k], dd); };
const rgbS = (c, k) => 'rgb(' + Math.round(c[0] * k) + ',' + Math.round(c[1] * k) + ',' + Math.round(c[2] * k) + ')';
const mixC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hsh = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// colours, by time of day (the scene's ambient multiply darkens dusk and night on top of these)
const DEPTH_COL = {
  rock: [140, 120, 114], rockLo: [98, 86, 92], rockHi: [170, 152, 140], snow: [238, 243, 252],
  lit: [214, 224, 242], shade: [124, 140, 182], haze: [178, 196, 228], creek: [58, 92, 128], ice: [150, 198, 226], wood: [92, 64, 46],
};

function drawDepth(G, ctx, tod) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const W = V.W, H = V.H, C = G.C;
  for (const h of C.holes) {
    // only holes near the screen: test the lip and the floor
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const m = h.wx.length;
    for (let k = 0; k < m; k += 3) {
      for (const dd of [0, h.deep]) { const p = holeProj(h, k, dd); if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
    }
    if (x1 < -20 || x0 > W + 20 || y1 < -20 || y0 > H + 20) continue;
    drawHole(G, ctx, h, tod);
  }
}

function drawHole(G, ctx, h, tod) {
  const m = h.wx.length, D = h.deep, N = DEPTH.bands, t = G.time || 0, Wv = V.W, Hv = V.H;
  const DC = DEPTH_COL, kD = depthK(D);
  // screen points at each band depth: depths ease so bands get taller toward the bottom
  const dz = (j) => D * Math.pow(j / N, 1.15);
  const PX = h.PX || (h.PX = Array.from({ length: N + 1 }, () => new Float32Array(m))), PY = h.PY || (h.PY = Array.from({ length: N + 1 }, () => new Float32Array(m)));
  for (let j = 0; j <= N; j++) { const dd = dz(j); for (let k = 0; k < m; k++) { const p = holeProj(h, k, dd); PX[j][k] = p.x; PY[j][k] = p.y; } }
  const FX = PX[N], FY = PY[N];
  // turning sense of the lip on screen (the wall test compares against it)
  let area = 0;
  for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; area += PX[0][k] * PY[0][k2] - PX[0][k2] * PY[0][k]; }
  const sgn = Math.sign(area) || 1;
  const z0 = h.wz[0];
  const fl = (x, y) => depthProj(x, y, z0, D);
  const poly = (X, Y) => { ctx.beginPath(); ctx.moveTo(X[0], Y[0]); for (let k = 1; k < m; k++) ctx.lineTo(X[k], Y[k]); ctx.closePath(); };
  // --- the floor ---
  ctx.save();
  poly(FX, FY); ctx.clip();
  const hazeT = clamp(0.18 + D / 500, 0.2, 0.55);
  ctx.fillStyle = rgbS(mixC(DC.shade, DC.haze, hazeT * 0.5), 1); ctx.fillRect(0, 0, Wv, Hv);
  // sunlit where the rims let it in: the floor outline shifted by the rims' shadow length
  const ox = D * SH_DX * kD * 0.9, oy = D * SH_DY * kD * 0.9;
  ctx.fillStyle = rgbS(mixC(DC.lit, DC.haze, hazeT * 0.4), 1);
  ctx.beginPath(); ctx.moveTo(FX[0] + ox, FY[0] + oy); for (let k = 1; k < m; k++) ctx.lineTo(FX[k] + ox, FY[k] + oy); ctx.closePath(); ctx.fill();
  // snow patches and talus
  for (const b of h.blot) { const p = fl(b[0], b[1]); if (p.x < -40 || p.x > Wv + 40 || p.y < -40 || p.y > Hv + 40) continue; ctx.fillStyle = b[3] < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(70,84,120,0.13)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, b[2] * kD, b[2] * kD * SQ * 0.8, 0, 0, TAU); ctx.fill(); }
  // the frozen creek: dark water under clear ice, a bright edge where the light catches it
  const cr = h.creek;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, col] of [[5.5, 'rgba(240,246,255,0.55)'], [3.6, rgbS(DC.creek, 1)], [1.2, rgbS(DC.ice, 1)]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w * kD; ctx.beginPath();
    for (let k = 0; k < cr.length; k++) { const p = fl(cr[k][0], cr[k][1]); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.stroke();
  }
  // bridges' shadows on the floor
  for (const b of h.bridges) {
    ctx.fillStyle = rgbS(DC.shade, 0.92); ctx.globalAlpha = 0.85; ctx.beginPath();
    const c = h.c, n = 8;
    for (let k = 0; k <= n; k++) { const lat = lerp(b.b0, b.b1, k / n), P = trackPoint(G.C, crackEdge(c, lat) - 8, lat), p = fl(P.x, P.y); k ? ctx.lineTo(p.x + ox, p.y + oy) : ctx.moveTo(p.x + ox, p.y + oy); }
    for (let k = n; k >= 0; k--) { const lat = lerp(b.b0, b.b1, k / n), P = trackPoint(G.C, crackEdge(c, lat) + c.w + 8, lat), p = fl(P.x, P.y); ctx.lineTo(p.x + ox, p.y + oy); }
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  // boulders and trees, back to front: small, because they are far below (the ruler for the depth)
  const items = [];
  for (const r of h.rock) { const p = fl(r[0], r[1]); if (p.x > -20 && p.x < Wv + 20 && p.y > -20 && p.y < Hv + 30) items.push([p.y, 0, p.x, r[2]]); }
  const Wd = G.W;
  for (const tr of h.tree) { const p = fl(tr[0], tr[1]); if (p.x > -30 && p.x < Wv + 30 && p.y > -10 && p.y < Hv + 60) items.push([p.y, 1, p.x, tr[2], tr[3]]); }
  items.sort((a, b) => a[0] - b[0]);
  for (const it of items) {
    if (!it[1]) {
      const r = it[3] * kD;
      ctx.fillStyle = 'rgba(40,40,60,0.25)'; ctx.beginPath(); ctx.ellipse(it[2] + r * 0.5, it[0] + r * 0.35, r, r * 0.6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgbS(DC.rockLo, 1); ctx.beginPath(); ctx.ellipse(it[2], it[0], r, r * 0.7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgbS(DC.snow, 1); ctx.beginPath(); ctx.ellipse(it[2] - r * 0.15, it[0] - r * 0.3, r * 0.75, r * 0.4, 0, 0, TAU); ctx.fill();
    } else {
      const mI = Wd && Wd.mIdx[it[3]];
      if (mI == null) continue;
      const md = Wd.models[mI], b = md.bake, k = kD * 0.8;
      let a = Math.round((it[4] + cam.phi) / TAU * b.N) % b.N; if (a < 0) a += b.N;
      ctx.drawImage(b.atlas, (a % b.cols) * b.cw, ((a / b.cols) | 0) * b.ch, b.cw, b.ch, Math.round(it[2] - b.ax * k), Math.round(it[0] - b.ay * k), Math.round(b.cw * k), Math.round(b.ch * k));
    }
  }
  // haze over everything down there, then mist drifting along the floor
  ctx.fillStyle = rgbS(DC.haze, 1); ctx.globalAlpha = hazeT * 0.55; ctx.fillRect(0, 0, Wv, Hv); ctx.globalAlpha = 1;
  const gs = glowSprite();
  for (const ms of h.mist) {
    const u = (ms[0] + t * 0.004 * ms[2]) % 1, [s, lat] = h.mistAt(u, 0.25 + ms[1] * 0.5), P = trackPoint(G.C, s, lat), p = depthProj(P.x, P.y, z0, D * 0.7);
    const r = 70 * ms[2] * kD;
    ctx.globalAlpha = 0.16 + 0.08 * Math.sin(t * 0.7 + ms[1] * 6); ctx.drawImage(gs, p.x - r, p.y - r * 0.55, r * 2, r * 1.1);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // --- the walls that face the camera ---
  // a lip segment's wall shows when its foot (on the floor) falls inside the hole on screen
  const vis = h.vis || (h.vis = new Uint8Array(m)), lit = h.lit || (h.lit = new Float32Array(m));
  const Lx = -SH_DX, Ly = -SH_DY, Ll = Math.hypot(Lx, Ly);
  for (let k = 0; k < m; k++) {
    const k2 = (k + 1) % m, ax = PX[0][k], ay = PY[0][k], bx = PX[0][k2], by = PY[0][k2];
    const off = Math.max(ax, bx, FX[k], FX[k2]) < -4 || Math.min(ax, bx, FX[k], FX[k2]) > Wv + 4 || Math.max(ay, by, FY[k], FY[k2]) < -4 || Math.min(ay, by) > Hv + 4;
    const mx = (FX[k] + FX[k2]) / 2 - (ax + bx) / 2, my = (FY[k] + FY[k2]) / 2 - (ay + by) / 2;
    vis[k] = !off && Math.sign((bx - ax) * my - (by - ay) * mx) === sgn ? 1 : 0;
    // which way it faces on screen: a little light if toward the sun (low, behind the far walls)
    let fx = -(by - ay) * sgn, fy = (bx - ax) * sgn; const f2 = Math.hypot(fx, fy) || 1;
    lit[k] = 0.78 + 0.28 * ((fx / f2 * Lx + fy / f2 * Ly) / Ll);
  }
  // runs of visible segments, each drawn band by band as one strip (no seams between segments)
  for (let k0 = 0; k0 < m; k0++) {
    if (!vis[k0] || (k0 > 0 && vis[k0 - 1])) continue;
    let k1 = k0; while (k1 + 1 < m && vis[k1 + 1]) k1++;
    const strip = (ja, jb, ua, ub, fill) => { // band edge ja (frac ua of the way to the next) to jb
      ctx.beginPath();
      for (let k = k0; k <= k1 + 1; k++) { const kk = k % m; const x = lerp(PX[ja][kk], PX[ja + 1 > N ? N : ja + 1][kk], ua), y = lerp(PY[ja][kk], PY[ja + 1 > N ? N : ja + 1][kk], ua); k === k0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      for (let k = k1 + 1; k >= k0; k--) { const kk = k % m; const x = lerp(PX[jb][kk], PX[jb + 1 > N ? N : jb + 1][kk], ub), y = lerp(PY[jb][kk], PY[jb + 1 > N ? N : jb + 1][kk], ub) + 0.5; ctx.lineTo(x, y); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    };
    let L = 0; for (let k = k0; k <= k1; k++) L += lit[k]; L /= (k1 - k0 + 1);
    // strata: warm grey rock in bands of light and dark, darker and hazier toward the foot
    for (let j = 0; j < N; j++) {
      const u = (j + 0.5) / N, r = hsh(j, 3), base = r < 0.3 ? DC.rockLo : r > 0.75 ? DC.rockHi : DC.rock;
      strip(j, j, 0, 1, rgbS(mixC(mixC(base, DC.rockLo, u * 0.55), DC.haze, u * hazeT), L));
    }
    // block faces: cracks down the wall (dark) with a lit edge beside each, some running several bands
    for (let k = k0; k <= k1; k++) {
      if (hsh(k, 21) < 0.62) continue;
      const ja = (hsh(k, 23) * N * 0.7) | 0, jb = Math.min(N, ja + 2 + ((hsh(k, 25) * 5) | 0));
      ctx.strokeStyle = 'rgba(40,30,44,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PX[ja][k], PY[ja][k]); for (let j = ja + 1; j <= jb; j++) ctx.lineTo(PX[j][k] + (hsh(k, j) - 0.5) * 1.5, PY[j][k]); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,184,176,0.35)';
      ctx.beginPath(); ctx.moveTo(PX[ja][k] + 1, PY[ja][k]); for (let j = ja + 1; j <= jb; j++) ctx.lineTo(PX[j][k] + 1 + (hsh(k, j) - 0.5) * 1.5, PY[j][k]); ctx.stroke();
    }
    // snow caught on ledges: short runs along the top of some bands
    for (let j = 1; j < N - 1; j++) {
      const u = j / N, col = rgbS(mixC(DC.snow, DC.haze, u * hazeT * 0.9), 1);
      for (let k = k0; k <= k1; k++) {
        if (hsh((k >> 2) + j * 57, 9) < (h.kind === 'ledge' ? 0.84 : 0.72)) continue;
        let ke = k; while (ke < k1 && (ke - k) < 6 && hsh(((ke + 1) >> 2) + j * 57, 9) >= 0.72) ke++;
        ctx.beginPath(); ctx.moveTo(PX[j][k], PY[j][k]);
        for (let q = k + 1; q <= ke + 1; q++) ctx.lineTo(PX[j][q % m], PY[j][q % m]);
        for (let q = ke + 1; q >= k; q--) { const f = q === k || q === ke + 1 ? 0.1 : 0.35 + 0.25 * hsh(q, j); ctx.lineTo(lerp(PX[j][q % m], PX[j + 1][q % m], f), lerp(PY[j][q % m], PY[j + 1][q % m], f)); }
        ctx.closePath(); ctx.fillStyle = col; ctx.fill();
        k = ke + 1;
      }
    }
    // the snow cap over the top, scalloped, with a blue shadow line under it and icicles
    ctx.beginPath();
    for (let k = k0; k <= k1 + 1; k++) { const kk = k % m; k === k0 ? ctx.moveTo(PX[0][kk], PY[0][kk] - 0.5) : ctx.lineTo(PX[0][kk], PY[0][kk] - 0.5); }
    const capAt = (kk) => holeProj(h, kk, 2.5 + 3.5 * hsh(kk, 13));
    for (let k = k1 + 1; k >= k0; k--) { const p = capAt(k % m); ctx.lineTo(p.x, p.y); }
    ctx.closePath(); ctx.fillStyle = rgbS(DC.snow, 1); ctx.fill();
    ctx.strokeStyle = 'rgba(120,150,200,0.7)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let k = k0; k <= k1 + 1; k++) { const p = capAt(k % m); k === k0 ? ctx.moveTo(p.x, p.y + 0.5) : ctx.lineTo(p.x, p.y + 0.5); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(225,242,255,0.9)';
    for (let k = k0; k <= k1; k++) {
      if (hsh(k, 17) < 0.6) continue;
      const p = capAt(k), x = p.x, y = p.y, ic = holeProj(h, k, 2.5 + 3.5 * hsh(k, 13) + 3 + 8 * hsh(k, 19));
      ctx.beginPath(); ctx.moveTo(x + 0.5, y); ctx.lineTo(ic.x + 0.5, ic.y); ctx.stroke();
    }
    k0 = k1;
  }
  // under the near lip: the overhang's shadow falls on whatever shows just past it
  ctx.strokeStyle = 'rgba(30,36,64,0.45)'; ctx.lineWidth = 7; ctx.beginPath();
  for (let k = 0; k < m; k++) { if (vis[k]) continue; const k2 = (k + 1) % m; ctx.moveTo(PX[0][k], PY[0][k] - 2); ctx.lineTo(PX[0][k2], PY[0][k2] - 2); }
  ctx.stroke();
  // --- bridges: trestle legs splaying down to the floor, cross braces, the deck's edge beam ---
  for (const b of h.bridges) drawTrestle(G, ctx, h, b);
}

// A plank bridge's trestles: pairs of legs under each edge of the deck every ~30 units, splaying outward as
// they go down (so they show past the deck from above), braced, and the deck's edge beam.
function drawTrestle(G, ctx, h, b) {
  const C = G.C, c = h.c, D = h.deep, z0 = h.wz[0], DC = DEPTH_COL;
  const leg = (s, lat, spread) => {
    const P = trackPoint(C, s, lat), F = trackPoint(C, s, lat + spread);
    const a = depthProj(P.x, P.y, z0, 0), ax = a.x, ay = a.y, f = depthProj(F.x, F.y, z0, D);
    return [ax, ay, f.x, f.y];
  };
  const latM = (b.b0 + b.b1) / 2, n = Math.max(1, Math.round((c.w - 16) / 46));
  for (const side of [-1, 1]) {
    const lat = side < 0 ? b.b0 + 1 : b.b1 - 1, spread = side * D * 0.1;
    const L = [];
    for (let k = 0; k <= n; k++) { const s = crackEdge(c, latM) + 8 + (c.w - 16) * k / n; L.push(leg(s, lat, spread)); }
    // braces first (behind the legs): an X between each pair of legs
    ctx.strokeStyle = rgbS(DC.wood, 0.85); ctx.lineWidth = 1;
    for (let k = 0; k < L.length - 1; k++) {
      const A = L[k], B = L[k + 1], at = (P, u) => [lerp(P[0], P[2], u), lerp(P[1], P[3], u)];
      for (const [u0, u1] of [[0.1, 0.5], [0.5, 0.1], [0.5, 0.9], [0.9, 0.5]]) { const p = at(A, u0), q = at(B, u1); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
    }
    for (const P of L) {
      ctx.strokeStyle = rgbS(DC.wood, 1); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[2], P[3]); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,160,120,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(P[0] - 0.8, P[1]); ctx.lineTo(P[2] - 0.8, P[3]); ctx.stroke();
    }
    // the deck's edge beam, a few units deep, seen past the deck's side
    ctx.fillStyle = rgbS(DC.wood, 1.05); ctx.beginPath();
    const nb = 10;
    for (let k = 0; k <= nb; k++) { const s = crackEdge(c, lat) - 4 + (c.w + 8) * k / nb, P = trackPoint(C, s, lat), p = depthProj(P.x, P.y, z0, 0); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    for (let k = nb; k >= 0; k--) { const s = crackEdge(c, lat) - 4 + (c.w + 8) * k / nb, P = trackPoint(C, s, lat), p = depthProj(P.x, P.y, z0, 6); ctx.lineTo(p.x, p.y); }
    ctx.closePath(); ctx.fill();
  }
}

// Where the rider's shadow falls when they are over a hole: on the floor far below, small, or nowhere when
// that bit of floor is hidden under a lip. Returns null when the rider is not over a hole (shadow as usual),
// else { x, y, k, show }.
function depthShadowAt(G) {
  const C = G.C, q = locateAny(C, G.rx, G.ry);
  if (q.i < 0) return null;
  const hc = holeAt(C, q.s, q.lat);
  if (!hc) return null;
  const h = C.holes.find(h => h.c === hc || h.q === hc || (h.c && h.c.s === hc.s && hc.deep));
  if (!h) return null;
  const p = depthProj(G.rx, G.ry, h.wz[0], h.deep), x = p.x, y = p.y;
  // the ground under that screen point: still in the hole means the floor shows there
  const det = cam.a * cam.d - cam.b * cam.c, wx = (cam.d * (x - cam.e) - cam.c * (y - cam.f)) / det, wy = (-cam.b * (x - cam.e) + cam.a * (y - cam.f)) / det;
  const g = locateAny(C, wx, wy);
  return { x, y, k: depthK(h.deep), show: g.i >= 0 && !!holeAt(C, g.s, g.lat) };
}
