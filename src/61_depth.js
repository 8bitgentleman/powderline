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
//  - snapped trestles (a course's snapped: [[s, lat0, lat1]]): a deck that broke, its planks and stringers sticking out
//    over the hole from both lips and sagging, splintered at the ends, planks dangling, broken bents leaning in the
//    hole and a heap of fallen timber on the floor. Render only: the hole is still a hole to the sim.
//  - water holes (X/Y with :w, or a room's water option): no depth layer at all. depthPaint paints them opaque with
//    waterPaint (60_render.js), drawDepth skips them, the rider's shadow stays on the surface.
//  - waterfalls (a course's falls: [[s, lat0, lat1]]): a curtain of water down a canyon's far wall, the face the camera
//    sees all the way in, foam and spray at its foot, the creek running as open water; depthFx sends spray up past the lip.
// Render only: the sim knows these holes through crackAt (Y) and ledgeAt (E) in 40_course.js.
const DEPTH = { on: true, camH: 560, drop: 0.42, bands: 12 };

// a course's falls or snapped: a list, or a function of the built course (Pocket Peak gives them per room, 48_mountain_run.js)
const defList = (C, k) => { const v = C.def[k]; return typeof v === 'function' ? v(C) : v || []; };
function depthInit(C) {
  const H = C.holes = [];
  reliefInit(C);
  const hwAt = (s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  // Y tokens at the same spot make one canyon; the gaps between them are bridges
  const deep = C.F.crack.filter(c => c.deep).sort((a, b) => a.s - b.s || a.l0 - b.l0);
  for (let j = 0; j < deep.length;) {
    const c = deep[j], g = [c];
    while (j + g.length < deep.length && Math.abs(deep[j + g.length].s - c.s) < 1) g.push(deep[j + g.length]);
    j += g.length;
    const lim = hwAt(c.s + c.w / 2) + 420, L0 = Math.max(g[0].l0, -lim), L1 = Math.min(g[g.length - 1].l1, lim);
    const bridges = [];
    // a room can build its bridges in stone (room deck: 'stone', Rime Temple's causeway): flags, stone piers
    const rm = typeof roomAt === 'function' ? roomAt(C, c.s + 1) : null, stone = !!(rm && rm.deck === 'stone');
    for (let k = 1; k < g.length; k++) bridges.push({ b0: g[k - 1].l1, b1: g[k].l0, stone });
    // the lip, round the hole: near edge left to right, then the far edge back
    const pts = [], n = Math.max(2, Math.ceil((L1 - L0) / 6));
    for (let k = 0; k <= n; k++) { const lat = L0 + (L1 - L0) * k / n; pts.push([crackEdge(c, lat), lat]); }
    for (let k = n; k >= 0; k--) { const lat = L0 + (L1 - L0) * k / n; pts.push([crackEdge(c, lat) + c.w, lat]); }
    // a waterfall down the far wall (the face our camera sees): the course's falls [[s, lat0, lat1]] that land in this canyon
    const falls = defList(C, 'falls').filter(([fs, a, b]) => fs >= c.s - 1 && fs <= c.s + c.w + 1 && b > L0 && a < L1).map(([, a, b]) => ({ l0: Math.max(a, L0), l1: Math.min(b, L1) }));
    // a trestle that once crossed here and broke (the course's snapped [[s, lat0, lat1]]): ends sticking out over the hole
    const snaps = defList(C, 'snapped').filter(([fs, a, b]) => fs >= c.s - 1 && fs <= c.s + c.w + 1 && b > L0 && a < L1).map(([, a, b]) => ({ l0: Math.max(a, L0), l1: Math.min(b, L1) }));
    H.push(holeMake(C, { kind: 'canyon', c, deep: c.deep, L0, L1, bridges, pts, pit: L1 - L0 < 2 * hwAt(c.s), falls, snaps, n, noTrees: !!(rm && rm.holeTrees === false), water: holeWater(C, c) }));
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
  for (let k = 0; k < (h.noTrees ? 0 : len / 22); k++) { const v = rnd(); if (Math.abs(v - cv) < 0.14) continue; h.tree.push([...toW(at(rnd(), v)), rnd() < 0.6 ? 'snowspruce1' : 'snowspruce0', rnd() * TAU]); }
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
      for (const b of h.bridges) if (lat >= b.b0 && lat <= b.b1) return (b.stone ? stoneDeck : planks)(s - e, lat - b.b0, b.b1 - lat, n1, out);
      if (lat < h.L0 || lat > h.L1) continue;
      // open water (60_render.js waterPaint): painted in the ground, opaque; nothing is drawn below it
      if (h.water) { const g = crackAt(C, s, lat), W = g && holeWater(C, g); if (W) { const e2 = crackEdge(g, lat); waterPaint(g, W, s - e2, e2 + g.w - s, crackAt.e, s, lat, n1, out); return 255; } }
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

// a stone causeway deck: big flags in a running bond, dark joints, a carved kerb along each edge, snow in the joints
function stoneDeck(u, eL, eR, n1, out) {
  const e = Math.min(eL, eR), row = Math.floor(u / 12), off = (row & 1) * 9, col = Math.floor((eL + off) / 18);
  if (e < 3) { const k = e < 1.2 ? 0.55 : 0.8; out[0] = 196 * k; out[1] = 192 * k; out[2] = 200 * k; return 255; }
  const hh = Math.sin(row * 12.9898 + col * 78.233) * 43758.5453, w = 0.86 + 0.14 * (hh - Math.floor(hh));
  out[0] = 206 * w; out[1] = 202 * w; out[2] = 206 * w;
  if (u - row * 12 < 1 || (eL + off) - col * 18 < 1) { out[0] = 120; out[1] = 116; out[2] = 128; }
  else if (n1 > 0.7) { const k = Math.min(0.7, (n1 - 0.7) * 5); out[0] += (246 - out[0]) * k; out[1] += (248 - out[1]) * k; out[2] += (252 - out[2]) * k; }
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
  rock: [134, 114, 124], rockLo: [92, 78, 98], rockHi: [178, 158, 162], snow: [238, 243, 252],
  lit: [214, 224, 242], shade: [124, 140, 182], haze: [178, 196, 228], creek: [58, 92, 128], ice: [150, 198, 226], wood: [92, 64, 46], river: [70, 150, 214],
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
    if (h.water || x1 < -20 || x0 > W + 20 || y1 < -20 || y0 > H + 20) continue;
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
  const water = h.falls && h.falls.length;
  for (const [w, col, dash] of water ? [[13, 'rgba(240,248,255,0.7)'], [10, rgbS(DC.river, 1)], [3, 'rgba(225,245,255,0.85)', 1]] : [[5.5, 'rgba(240,246,255,0.55)'], [3.6, rgbS(DC.creek, 1)], [1.2, rgbS(DC.ice, 1)]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w * kD; ctx.beginPath();
    if (dash) { ctx.setLineDash([6 * kD, 14 * kD]); ctx.lineDashOffset = -t * 40 * kD; } // ripples running downstream
    for (let k = 0; k < cr.length; k++) { const p = fl(cr[k][0], cr[k][1]); if (k) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.stroke(); ctx.setLineDash([]);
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
  const gs = snowSprite();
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
        if (hsh((k >> 2) + j * 57, 9) < (h.kind === 'ledge' ? 0.86 : 0.8)) continue;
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
    { const cx = [], cy = []; for (let k = k0; k <= k1 + 1; k++) { const p = capAt(k % m); cx.push(p.x); cy.push(p.y); } pillowCap(ctx, cx, cy, 1.7, (h.s0 | 0) + 7); }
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
  if (h.falls && h.falls.length) drawFalls(G, ctx, h, PX, PY, N, t);
  // --- bridges: trestle legs splaying down to the floor, cross braces, the deck's edge beam ---
  for (const b of h.bridges) drawTrestle(G, ctx, h, b);
  if (h.snaps && h.snaps.length) drawSnapped(G, ctx, h);
}

// A trestle that broke over this hole: everything from the bottom up, so the deck ends sit on top. All flat-coloured
// quads on whole pixels (timber like the bents), no strokes, to keep the pixel look.
function drawSnapped(G, ctx, h) {
  const C = G.C, c = h.c, D = h.deep, z0 = h.wz[0];
  const TOP = [176, 128, 84], SIDE = [118, 82, 54], DARK = [72, 50, 38], END = [236, 206, 160];
  const P = (s, lat, dd) => { const T = trackPoint(C, s, lat), p = depthProj(T.x, T.y, z0, dd); return [Math.round(p.x), Math.round(p.y)]; };
  const quad = (pts, col) => { ctx.fillStyle = rgbS(col, 1); ctx.beginPath(); pts.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); };
  // a timber from (s0, lat0, dd0) to (s1, lat1, dd1), w wide across the run, lit on top with a dark underside
  const beam = (s0, a0, d0, s1, a1, d1, w, col) => {
    const A = P(s0, a0 - w / 2, d0), B = P(s0, a0 + w / 2, d0), E = P(s1, a1 + w / 2, d1), F = P(s1, a1 - w / 2, d1);
    quad([A, B, [B[0], B[1] + 2], [E[0], E[1] + 2], E, F], DARK); quad([A, B, E, F], col);
  };
  for (const f of h.snaps) {
    const W = f.l1 - f.l0, lm = (f.l0 + f.l1) / 2, seed = (c.s | 0) + 31;
    // fallen timber in a heap on the floor, toward the near wall (where it fell from)
    for (let k = 0; k < 14; k++) {
      const s = crackEdge(c, lm) + c.w * (0.25 + 0.3 * hsh(k, seed)), lat = lm + (hsh(k, seed + 1) - 0.5) * W * 0.9, a = (hsh(k, seed + 2) - 0.5) * 2.4, L = 14 + 22 * hsh(k, seed + 3);
      beam(s - Math.cos(a) * L / 2, lat - Math.sin(a) * L / 2, D, s + Math.cos(a) * L / 2, lat + Math.sin(a) * L / 2, D, 5, k % 3 ? SIDE : TOP);
    }
    // the broken bents: two posts from the floor that stop short in splinters, leaning toward each other
    for (let k = 0; k < 2; k++) {
      const lat = lerp(f.l0 + 10, f.l1 - 10, k), s = crackEdge(c, lat) + c.w * 0.3, top = D * (0.45 + 0.15 * hsh(k, seed + 6)), lean = k ? -16 : 16;
      beam(s, lat, D, s - 4, lat + lean, top, 6, DARK);
      const t = P(s - 4, lat + lean, top); quad([[t[0] - 3, t[1] + 1], [t[0] - 1, t[1] - 4], [t[0] + 1, t[1] - 1], [t[0] + 3, t[1] - 3], [t[0] + 3, t[1] + 1]], END);
    }
    for (const [from, dir, len] of [[0, 1, 1], [1, -1, 0.5]]) { // the near lip's end (long) and the far lip's stub (short)
      const at = (lat) => crackEdge(c, lat) + from * c.w, sagAt = (u) => 1 + 7 * u * u;
      // the stringers under the deck, along the run: they run out past the planks, the outer two droop
      const SL = [];
      for (const [k, lat] of [[0, f.l0 + 5], [1, lm - 14], [2, lm + 14], [3, f.l1 - 5]]) {
        const L = (36 + 18 * hsh(k, seed + 9 + from)) * len, sag = (k % 3 ? 6 : 16 + 10 * hsh(k, seed + 10)) * len, s0 = at(lat);
        SL.push(L);
        beam(s0, lat, 7, s0 + dir * L * 0.55, lat, 7 + sag * 0.3, 6, SIDE); beam(s0 + dir * L * 0.55, lat, 7 + sag * 0.3, s0 + dir * L, lat, 7 + sag, 6, SIDE);
        const e = P(s0 + dir * L, lat, 7 + sag); quad([[e[0] - 3, e[1]], [e[0], e[1] - 3 * dir], [e[0] + 3, e[1]], [e[0] + 3, e[1] + 2], [e[0] - 3, e[1] + 2]], END);
      }
      // the deck: planks across the run in rows, like the bridges' planks. The deck tore along a ragged line, so each
      // stretch across keeps a different number of rows; a few rows are gone in the middle and a few planks hang down
      const segW = 10, nS = Math.max(1, Math.round(W / segW)), rowL = 6;
      for (let g = 0; g < nS; g++) {
        const a0 = f.l0 + W * g / nS, a1 = f.l0 + W * (g + 1) / nS, am = (a0 + a1) / 2, r = hsh(g, seed + 20 + from);
        const rows = Math.max(1, Math.round((3 + 5 * r * (0.6 + 0.4 * Math.sin(g * 1.3 + from))) * len));
        for (let q = 0; q < rows; q++) {
          if (q > 0 && q < rows - 1 && hsh(g * 7 + q, seed + 24 + from) < 0.12) continue;
          const d0 = q * rowL + 0.5, d1 = d0 + rowL - 1.2, u0 = d0 / (rowL * 8), u1 = d1 / (rowL * 8), last = q === rows - 1;
          const A = P(at(a0) + dir * d0, a0 + 0.4, sagAt(u0)), B = P(at(a1) + dir * d0, a1 - 0.4, sagAt(u0));
          // the last row splinters: its outer edge zigzags in pale fresh wood
          const C1 = P(at(a1) + dir * d1, a1 - 0.4, sagAt(u1)), D1 = P(at(a0) + dir * d1, a0 + 0.4, sagAt(u1));
          quad([A, B, [B[0], B[1] + 2], [C1[0], C1[1] + 2], C1, D1], DARK);
          quad([A, B, C1, D1], (q + g) % 2 ? TOP : [160, 114, 74]);
          if (last) {
            const zz = [];
            for (let z = 0; z <= 4; z++) { const lat = lerp(a0, a1, z / 4), dd = d1 + (z % 2 ? 2.5 : -1) * (0.5 + hsh(z + g * 5, seed + 26)); zz.push(P(at(lat) + dir * dd, lat, sagAt(u1))); }
            ctx.fillStyle = rgbS(END, 1); ctx.beginPath(); ctx.moveTo(D1[0], D1[1]); zz.forEach(z => ctx.lineTo(z[0], z[1])); ctx.lineTo(C1[0], C1[1]); ctx.closePath(); ctx.fill();
          }
        }
        // one stretch in three has a plank hanging off its torn edge by a nail, straight down
        if (r > 0.62) { const d = rows * rowL; beam(at(am) + dir * d, am, sagAt(d / (rowL * 7)), at(am) + dir * (d + 2), am + 2, sagAt(d / (rowL * 7)) + 20 + 18 * r, 8, r > 0.8 ? TOP : SIDE); }
      }
    }
  }
}

// A waterfall down a canyon's far wall: the far lip's points (the second half of the outline) between the fall's lats.
// The curtain is a glassy blue-white sheet with streaks pouring down it, thicker where it leaves the lip, foam boiling at
// the foot with a mist cloud, and a bright rim of water on the lip itself
function drawFalls(G, ctx, h, PX, PY, N, t) {
  const n = h.n, m = h.wx.length, vis = h.vis, J = Math.round(N * 0.2); // the meltwater bursts out of the wall a fifth of the way down
  for (const f of h.falls) {
    // far lip runs from k = n + 1 (lat L1) back to 2n + 1 (lat L0)
    const ks = [];
    for (let k = n + 1; k < m; k++) { const lat = h.pts[k][1]; if (lat >= f.l0 - 0.1 && lat <= f.l1 + 0.1) ks.push(k); }
    if (ks.length < 2 || !ks.some(k => vis[k])) continue;
    const k0 = ks[0], k1 = ks[ks.length - 1];
    // the outlets: a dark band of caves under the snowpack where the stream comes out of the rock
    ctx.fillStyle = 'rgba(48,40,66,0.75)'; ctx.beginPath();
    for (let k = k0; k <= k1; k++) { const y = lerp(PY[J - 1][k], PY[J][k], 0.3 + 0.4 * hsh(k, 61)); k === k0 ? ctx.moveTo(PX[J - 1][k], y) : ctx.lineTo(PX[J - 1][k], y); }
    for (let k = k1; k >= k0; k--) ctx.lineTo(PX[J][k], PY[J][k] + 1);
    ctx.closePath(); ctx.fill();
    // the sheet: from the outlets to the floor
    ctx.save();
    ctx.beginPath();
    for (let k = k0; k <= k1; k++) k === k0 ? ctx.moveTo(PX[J][k], PY[J][k] - 1) : ctx.lineTo(PX[J][k], PY[J][k] - 1);
    for (let k = k1; k >= k0; k--) ctx.lineTo(PX[N][k], PY[N][k] + 3);
    ctx.closePath();
    const top = Math.min(PY[J][k0], PY[J][k1]), bot = Math.max(PY[N][k0], PY[N][k1]);
    const g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(250,255,255,1)'); g.addColorStop(0.18, 'rgba(96,206,222,0.96)'); g.addColorStop(0.7, 'rgba(46,150,196,0.95)'); g.addColorStop(0.92, 'rgba(200,240,250,0.97)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g; ctx.fill(); ctx.clip();
    // streaks: columns across the fall, dashes pouring down at different speeds
    const cols = Math.max(10, Math.round((f.l1 - f.l0) / 1.8));
    ctx.lineCap = 'round';
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, kf = k0 + (k1 - k0) * u, k = Math.min(k1 - 1, Math.floor(kf)), a = kf - k;
      const r = hsh(i, 41), sp = 90 + r * 70, wl = 1.2 + hsh(i, 43) * 2.2;
      ctx.strokeStyle = r < 0.5 ? 'rgba(255,255,255,0.9)' : r < 0.8 ? 'rgba(190,240,250,0.75)' : 'rgba(20,96,150,0.5)';
      ctx.lineWidth = wl; ctx.setLineDash([14 + r * 22, 5 + hsh(i, 47) * 10]); ctx.lineDashOffset = -t * sp - r * 60;
      ctx.beginPath();
      for (let j = J; j <= N; j++) { const x = lerp(PX[j][k], PX[j][k + 1], a), y = lerp(PY[j][k], PY[j][k + 1], a); j > J ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
    // where it bursts out: a lumpy white lip of spouting water
    for (let k = k0; k <= k1; k++) {
      const x = PX[J][k], y = PY[J][k] + Math.sin(k * 1.7 + t * 7) * 0.8, r = 2.2 + hsh(k, 63) * 2;
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r * 0.8, 0, 0, TAU); ctx.fill();
    }
    // foam at the foot: overlapping white puffs, churning, and a mist cloud rolling up the sheet
    const gs = snowSprite(), kD = depthK(h.deep);
    for (let k = k0; k <= k1; k++) {
      const x = PX[N][k], y = PY[N][k], w = 1 + Math.sin(t * 3 + k * 2.3) * 0.25;
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 7 * kD * w, 4 * kD * w, 0, 0, TAU); ctx.fill();
      if (k % 2 === 0) { const r = (34 + 12 * Math.sin(t * 0.9 + k)) * kD, yy = y - r * (0.4 + 0.3 * Math.sin(t * 0.5 + k * 0.7)); ctx.globalAlpha = 0.4; ctx.drawImage(gs, x - r, yy - r * 0.7, r * 2, r * 1.4); ctx.globalAlpha = 1; }
    }
  }
}

// A stone causeway's piers: square stone piers every ~110 under the deck, down to the floor, in courses (a darker band
// every few metres), lit on the face the camera sees, with the deck's carved edge beam along both sides
function drawPiers(G, ctx, h, b) {
  const C = G.C, c = h.c, D = h.deep, z0 = h.wz[0], latM = (b.b0 + b.b1) / 2;
  const n = Math.max(1, Math.round(c.w / 110));
  for (let k = 0; k < n; k++) {
    const s = crackEdge(c, latM) + c.w * (k + 0.5) / n;
    const q = (ds, lat, dd) => { const P = trackPoint(C, s + ds, lat); const p = depthProj(P.x, P.y, z0, dd); return [p.x, p.y]; };
    const a = q(-8, b.b0 + 4, 2), bb = q(-8, b.b1 - 4, 2), cc = q(-8, b.b1 - 4, D), d = q(-8, b.b0 + 4, D);
    ctx.fillStyle = 'rgb(112,110,128)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bb[0], bb[1]); ctx.lineTo(cc[0], cc[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgb(84,82,100)'; ctx.lineWidth = 1;
    for (let j = 1; j < 8; j++) { const u = j / 8, l = [lerp(a[0], d[0], u), lerp(a[1], d[1], u)], r = [lerp(bb[0], cc[0], u), lerp(bb[1], cc[1], u)]; ctx.beginPath(); ctx.moveTo(Math.round(l[0]), Math.round(l[1]) + 0.5); ctx.lineTo(Math.round(r[0]), Math.round(r[1]) + 0.5); ctx.stroke(); }
  }
  ctx.strokeStyle = 'rgb(150,146,160)'; ctx.lineWidth = 3;
  for (const lat of [b.b0 + 1, b.b1 - 1]) { ctx.beginPath(); for (let u = 0; u <= 1.0001; u += 0.1) { const s = crackEdge(c, lat) + c.w * u, P = trackPoint(C, s, lat), p = depthProj(P.x, P.y, z0, 4); u ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); }
}

// A plank bridge's trestles: pairs of legs under each edge of the deck every ~30 units, splaying outward as
// they go down (so they show past the deck from above), braced, and the deck's edge beam.
function drawTrestle(G, ctx, h, b) {
  if (b.stone) return drawPiers(G, ctx, h, b);
  const C = G.C, c = h.c, D = h.deep, z0 = h.wz[0], DC = DEPTH_COL;
  const leg = (s, lat, spread) => {
    // the deck may slope (a drop across the bridge): the legs start under it wherever it is
    const P = trackPoint(C, s, lat), F = trackPoint(C, s, lat + spread);
    const a = depthProj(P.x, P.y, z0, z0 - terrainSL(C, s, lat)), ax = a.x, ay = a.y, f = depthProj(F.x, F.y, z0, D);
    return [ax, ay, f.x, f.y];
  };
  const latM = (b.b0 + b.b1) / 2, n = Math.max(1, Math.round((c.w - 16) / 46));
  const TW = [150, 104, 64]; // a deep canyon's bents: paler, fresher timber, so they stand out against the shaded rock
  for (const side of [-1, 1]) {
    const lat = side < 0 ? b.b0 + 1 : b.b1 - 1, spread = side * D * (D > 220 ? 0.16 : 0.1);
    const L = [];
    for (let k = 0; k <= n; k++) { const s = crackEdge(c, latM) + 8 + (c.w - 16) * k / n; L.push(leg(s, lat, spread)); }
    // braces first (behind the legs): an X between each pair of legs
    ctx.strokeStyle = rgbS(DC.wood, 0.85); ctx.lineWidth = 1;
    for (let k = 0; k < L.length - 1; k++) {
      const A = L[k], B = L[k + 1], at = (P, u) => [lerp(P[0], P[2], u), lerp(P[1], P[3], u)];
      for (const [u0, u1] of [[0.1, 0.5], [0.5, 0.1], [0.5, 0.9], [0.9, 0.5]]) { const p = at(A, u0), q = at(B, u1); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
    }
    // girts: level timbers tying the bents together a third and two thirds of the way down (a deep canyon gets more)
    const nG = D > 220 ? 3 : 2;
    ctx.strokeStyle = rgbS(DC.wood, 0.95); ctx.lineWidth = 1.6;
    for (let g = 1; g <= nG; g++) { const u = g / (nG + 1); ctx.beginPath(); for (let k = 0; k < L.length; k++) { const P = L[k], x = lerp(P[0], P[2], u), y = lerp(P[1], P[3], u); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    // a deep canyon: each bent is a braced frame, a plumb post under the deck's edge beside the splayed leg, an X
    // between the two in every panel down, so the slot shows timber towers and not lone sticks
    if (D > 220) {
      const I = [];
      for (let k = 0; k <= n; k++) { const s = crackEdge(c, latM) + 8 + (c.w - 16) * k / n; I.push(leg(s, lat, side * 3)); }
      const nP = 4, pt = (P, u) => [lerp(P[0], P[2], u), lerp(P[1], P[3], u)];
      for (let k = 0; k < L.length; k++) {
        const A = L[k], B = I[k];
        ctx.strokeStyle = rgbS(TW, 0.8); ctx.lineWidth = 2;
        for (let q = 0; q < nP; q++) {
          const u0 = q / nP, u1 = (q + 1) / nP, a0 = pt(A, u0), a1 = pt(A, u1), b0 = pt(B, u0), b1 = pt(B, u1);
          ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b1[0], b1[1]); ctx.moveTo(b0[0], b0[1]); ctx.lineTo(a1[0], a1[1]); ctx.stroke();
        }
        ctx.strokeStyle = rgbS(TW, 0.95); ctx.lineWidth = 2.6;
        for (let q = 1; q < nP; q++) { const a0 = pt(A, q / nP), b0 = pt(B, q / nP); ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(b0[0], b0[1]); ctx.stroke(); }
        ctx.strokeStyle = rgbS(TW, 0.9); ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(B[0], B[1]); ctx.lineTo(B[2], B[3]); ctx.stroke();
      }
    }
    // the bents: heavy squared timbers, lit on one edge
    for (const P of L) {
      ctx.strokeStyle = rgbS(D > 220 ? TW : DC.wood, 1); ctx.lineWidth = D > 220 ? 5 : 2; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(P[2], P[3]); ctx.stroke();
      ctx.strokeStyle = 'rgba(200,160,120,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(P[0] - 1.2, P[1]); ctx.lineTo(P[2] - 1.2, P[3]); ctx.stroke();
    }
    // the deck's edge beam, a few units deep, seen past the deck's side
    ctx.fillStyle = rgbS(DC.wood, 1.05); ctx.beginPath();
    const nb = 10;
    const dk = (s) => z0 - terrainSL(C, s, lat);
    for (let k = 0; k <= nb; k++) { const s = crackEdge(c, lat) - 4 + (c.w + 8) * k / nb, P = trackPoint(C, s, lat), p = depthProj(P.x, P.y, z0, dk(s)); k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    for (let k = nb; k >= 0; k--) { const s = crackEdge(c, lat) - 4 + (c.w + 8) * k / nb, P = trackPoint(C, s, lat), p = depthProj(P.x, P.y, z0, dk(s) + 6); ctx.lineTo(p.x, p.y); }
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
  if (!h || h.water) return null; // open water: the shadow lies on the surface, as on the snow
  const p = depthProj(G.rx, G.ry, h.wz[0], h.deep), x = p.x, y = p.y;
  // the ground under that screen point: still in the hole means the floor shows there
  const det = cam.a * cam.d - cam.b * cam.c, wx = (cam.d * (x - cam.e) - cam.c * (y - cam.f)) / det, wy = (-cam.b * (x - cam.e) + cam.a * (y - cam.f)) / det;
  const g = locateAny(C, wx, wy);
  return { x, y, k: depthK(h.deep), show: g.i >= 0 && !!holeAt(C, g.s, g.lat) };
}

// ----- rock and ice with height: tors (T) and gorge walls (G) -----
// Drawn like the canyons turned inside out: the top sits higher up the screen (zLift) and a little further
// from the vanishing point than the foot, so the faces toward the camera show, banded like the canyon walls,
// and the top carries its snow. They sort with the sprites by their front foot, so a rider behind one is hidden.
// Plateaus (a room's cliffTiers, 48_mountain_cliffs.js): each run of walls on a side becomes raised ground with a real
// rock face along its foot and across its ends, cut into pieces along the run like a gorge wall. The outer edge and the
// cuts draw no face. A tier stands on the one below it.
function plateauReliefs(C, R) {
  if (!C.def.rooms) return;
  const rooms = C.F.room;
  for (let j = 0; j < rooms.length; j++) {
    const def = C.def.rooms[rooms[j].name], T = def && def.cliffTiers; if (!T || !def.plateauRelief) continue;
    const s0 = rooms[j].s, OUT = CLIFF_LIM + 160;
    T.forEach((tier, t) => { for (const sd of [-1, 1]) {
      // contiguous groups of walls
      const groups = []; let g = null;
      for (const w of tier[sd]) { if (!g || w[0] > g[g.length - 1][0] + g[g.length - 1][1] * MT_CRAG + 1) groups.push(g = []); g.push(w); }
      for (const grp of groups) {
        const ga = grp[0][0], gb = grp[grp.length - 1][0] + grp[grp.length - 1][1] * MT_CRAG;
        // the top starts behind the crags (their foot plus most of their depth), so it never paints over them
        const latAt = (d) => { for (const [d0, n, l0] of grp) if (d >= d0 - 0.01 && d <= d0 + n * MT_CRAG + 0.01) return l0 + 34; return grp[0][2] + 34; };
        const lift = (t + 1) * MT_CRAG_H, PIECE = 60; // as far up the screen from the ground as the crags' tops
        for (let a = ga; a < gb - 1; a += PIECE) {
          // pieces overlap a little at the cuts, so no seam of ground shows between their tops
          const b = Math.min(gb, a + PIECE + (a + PIECE < gb ? 4 : 0)), pts = [], hs = [], open = [];
          // the foot, uphill to downhill, with a step wherever the wall moves in or out
          let prev = null;
          for (let d = a; d <= b + 0.01; d += 10) {
            const dd = Math.min(d, b), l = latAt(dd);
            if (prev != null && l !== prev) { pts.push([s0 + dd, sd * prev]); open.push(0); }
            pts.push([s0 + dd, sd * l]); open.push(0); prev = l;
          }
          const nIn = pts.length;
          pts.push([s0 + b, sd * OUT]); pts.push([s0 + a, sd * OUT]);
          // edges: foot..., (end across: a face only at the group's far end), outer (none), (start across: only at its start)
          open[nIn - 1] = b < gb - 0.01 ? 1 : 0; open.push(1); open.push(a > ga ? 1 : 0);
          // a wall inside a gorge wall has no crags (45_world drops what stands in a hole), so it has no top either
          if (gorgeAt(C, s0 + (a + b) / 2, sd * (latAt((a + b) / 2) - 30))) continue;
          // nor where the inside of a bend squeezes the run out there to under a third (cliffs' walls() skips those lengths)
          { const sm = s0 + (a + b) / 2, l = sd * (latAt((a + b) / 2) - 34), P1 = trackPoint(C, sm - 5, l), P2 = trackPoint(C, sm + 5, l);
            if (Math.hypot(P2.x - P1.x, P2.y - P1.y) < 3) continue; }
          const z0 = terrainSL(C, s0 + (a + b) / 2, sd * latAt((a + b) / 2)), L = [];
          for (let k = 0; k < pts.length; k++) { hs.push(0); L.push(lift); } // flat: the top stands exactly where the models on it do
          // keep the outline wound the same way on both sides (open flags follow their edges)
          let P = pts, O = open, Hh = hs;
          if (sd < 0) { P = pts.slice().reverse(); Hh = hs.slice().reverse(); const m = pts.length; O = new Array(m); for (let k = 0; k < m; k++) O[k] = open[(m - 2 - k + m) % m]; }
          R.push(reliefMake(C, { kind: 'plateau', q: { s: s0 + a, lat: sd * latAt(a) }, ice: false, pts: P, hs: Hh, lift: L, open: O, z0 }));
        }
      }
    } });
  }
}
// ---------- voxel tors and gorge walls ----------
// A gorge wall is a row of crags (vMtCrag, as tall as the wall) along its foot, facing the run, and a raised snow top behind
// them out to the wall's far side; a tor is one jagged voxel stack of its own. Both are plain world objects (span: they stand in
// their own hole, which keeps the sim's collision); 61_depth only draws the gorge's top.
const GORGE_TOP = 46; // the raised top starts this far behind the foot: past the crags' rock, inside their own snow
// one ground height for a whole wall, its crags and its top: the ground under its face, halfway along
function gorgeZ0(C, q) { return terrainSL(C, (q.s0 + q.s1) / 2, q.side * gorgeLine(C, q, (q.s0 + q.s1) / 2)); }
function gorgeThick(s) { return 210 + 30 * Math.sin(s * 0.011 + 1) + 12 * Math.sin(s * 0.05); }
// the wall's height on screen at s, in voxels: tapering at the two ends, in steps of 6 so the crags share models
function gorgeLift(C, q, s, z0) {
  const E = Math.min(260, (q.s1 - q.s0) / 4), u = Math.min(s - q.s0, q.s1 - s);
  const h = q.h * (0.92 + 0.05 * Math.sin(s * 0.019)) * (0.3 + 0.7 * smooth(clamp(u / E, 0, 1)));
  return Math.max(12, Math.round((dLift(z0 + h) - dLift(z0)) / 6) * 6);
}
function vTor(q, H) {
  // the outline in the tor's own frame (x down the run, y across it), blocks jittered off a grid like a crag's
  const rmax = q.r * 0.5 * 1.32, S = Math.ceil(rmax * 2) + 4, c = S / 2, v = new Vox(S, S, H + 2);
  const R = q.ice ? MT_ICE : MT_ROCK, seed = (q.s | 0) * 7 + (q.lat | 0), pts = [], G = 7;
  for (let i = -1; i <= S / G + 1; i++) for (let j = -1; j <= S / G + 1; j++) pts.push([(i + 0.5 + (hashf(i, j, seed) - 0.5) * 0.8) * G, (j + 0.5 + (hashf(j, i, seed + 1) - 0.5) * 0.8) * G, hashf(i, j, seed + 2), hashf(i, j, seed + 3)]);
  for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, rr = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), Rr = torR(q, ang);
    if (rr > Rr) continue;
    let a = 1e9, b = 1e9, P = null;
    for (const p of pts) { const d = Math.hypot(x - p[0], y - p[1]); if (d < a) { b = a; a = d; P = p; } else if (d < b) b = d; }
    // high in the middle, stepping down to the rim in blocks: each block its own height
    const pr = Math.hypot(P[0] - c, P[1] - c) / Math.max(4, torR(q, Math.atan2(P[1] - c, P[0] - c))), crack = b - a < 0.9;
    const h = Math.round(clamp(H * (1.05 - 0.55 * pr * pr + (P[2] - 0.5) * 0.4), 3, H)) - (crack ? 3 : 0), tone = R[(P[3] * 4) | 0];
    v.box(x, y, 0, x + 1, y + 1, h, (i, j, z) => (z + ((x / 5) | 0)) % 9 === 0 ? shadeCol(tone, 0.84) : tone);
    // snow lies on the higher, flatter blocks; the rest show a lit rock top
    if (!crack && (P[2] > 0.45 || pr < 0.45)) { v.set(x, y, h, MT.snowD, 3); v.set(x, y, h + 1, MT.snow, 3); }
    else v.set(x, y, h - 1, crack ? (q.ice ? 0x3c5c8c : 0x342e40) : shadeCol(tone, 1.12));
  }
  return v;
}
function voxReliefObjs(C, add, mi, mAdd) {
  const mods = {}, crag = (H, k, ice) => {
    const name = 'gorge_crag' + H + '_' + k + (ice ? 'i' : '');
    if (!MODEL_DEFS[name]) def(name, { N: 48, col: 0, outline: false, shadow: false }, () => vMtCrag(13 + k * 7, false, H, ice));
    return mods[name] != null ? mods[name] : (mods[name] = mi(name));
  };
  for (const q of C.F.tor) {
    if (q.hide) continue;
    const z0 = terrainSL(C, q.s, q.lat), H = Math.max(8, Math.round(dLift(z0 + q.h) - dLift(z0)));
    const m = vTor(q, H).toModel(); m.name = 'tor'; m.outline = false; m.shadow = true; m.h = m.n; m.col = 0; m.Nang = 48;
    const P = trackPoint(C, q.s, q.lat); add(mAdd(m), P.x, P.y, P.a, OB_NOCOL, 0, undefined, 0, true);
  }
  // a row of crags along a line of ground points (s, lat), their rock facing fs (+1: the way lat grows, -1: the other way;
  // across: 's' faces down the run's -s end), stepped by length on the ground (longer out on the outside of a bend)
  let kk = 0;
  const row = (q, z0, pt, u0, u1, face) => {
    let u = u0, A = pt(u);
    while (u < u1 - 8) {
      let u2 = u, B = A;
      while (u2 < u1 && Math.hypot(B.x - A.x, B.y - A.y) < MT_CRAG - 3) { u2 += 2; B = pt(u2); }
      const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1, um = (u + u2) / 2, M = pt(um);
      // the facing on the ground: away from the line toward the side it faces
      let fx = -dy / l, fy = dx / l; const T = trackPoint(C, M.s, M.lat + 1);
      if ((fx * (T.x - M.x) + fy * (T.y - M.y)) * face.lat + (face.s ? -(fx * Math.cos(T.a) + fy * Math.sin(T.a)) : 0) < 0) { fx = -fx; fy = -fy; }
      let rot = Math.atan2(dy, dx); if (Math.sin(rot) * fx - Math.cos(rot) * fy < 0) rot += Math.PI; // the model's rock is its -y side
      const Y = -MT_CRAG_IN + 25, H = gorgeLift(C, q, clamp(M.s, q.s0, q.s1), z0);
      add(crag(H, kk++ * 2 % 3, q.ice), (A.x + B.x) / 2 - fx * Y, (A.y + B.y) / 2 - fy * Y, rot, OB_NOCOL, 0, z0, 0, true);
      u = u2; A = B;
    }
  };
  for (const q of C.F.gorge) {
    const z0 = gorgeZ0(C, q);
    const P = (s, lat) => { const p = trackPoint(C, s, lat); return { x: p.x, y: p.y, s, lat }; };
    row(q, z0, (s) => P(s, q.side * gorgeLine(C, q, s)), q.s0 + 2, q.s1, { lat: -q.side }); // the face toward the run
    row(q, z0, (s) => P(s, q.side * (gorgeLine(C, q, s) + gorgeThick(s))), q.s0 + 2, q.s1, { lat: q.side }); // the far side
    const g0 = gorgeLine(C, q, q.s0 + 2);
    row(q, z0, (l) => P(q.s0 + 2, q.side * l), g0, g0 + gorgeThick(q.s0), { lat: 0, s: 1 }); // its uphill end, toward the camera
    // trees and now and then a hut up on the top
    const rnd = mulberry32((q.s0 | 0) * 3 + (q.side > 0 ? 1 : 0));
    for (let s3 = q.s0 + 40; s3 < q.s1 - 40; s3 += 26) for (let j = 0; j < 3; j++) { // dense: the bench reads as forest
      const g = gorgeLine(C, q, s3), w = gorgeThick(s3) - 2 * GORGE_TOP - 50, d3 = s3 + rnd() * 20, lat = q.side * (g + GORGE_TOP + 25 + (j + rnd()) / 3 * w), P = trackPoint(C, d3, lat);
      const oz = dUnlift(dLift(z0) + gorgeLift(C, q, d3, z0)), v = rnd();
      if (v < 0.2) continue;
      add(mi(v > 0.95 && !q.ice ? 'lodge' : v < 0.3 ? 'snowrock' + ((v * 31) | 0) % 3 : 'snowspruce' + ((v * 37) | 0) % 3), P.x, P.y, rnd() * TAU, OB_NOCOL, 0, oz, 0, true);
    }
  }
}
// A gorge's top is cut into pieces along the run, each sorted on its own.
function reliefInit(C) {
  const R = C.reliefs = [];
  plateauReliefs(C, R);
  // tors and gorge walls are voxel models (voxReliefObjs, placed by the world): a tor needs no relief, a gorge keeps only
  // its raised top, flat like a plateau's (Matt: extruded terrain stays pixel art). An ice cave's piers (q.hide) are the cave's
  for (const q of C.F.gorge) {
    const PIECE = 120;
    for (let sa = q.s0 + GORGE_TOP; sa < q.s1 - 1; sa += PIECE) {
      const sb = Math.min(q.s1, sa + PIECE + 4), pts = [], hs = [], open = [], lift = [];
      const ns = Math.max(2, Math.round((sb - sa) / 10)), z0 = gorgeZ0(C, q);
      for (let k = 0; k <= ns; k++) { const s = lerp(sa, sb, k / ns); pts.push([s, q.side * (gorgeLine(C, q, s) + GORGE_TOP)]); lift.push(gorgeLift(C, q, s, z0)); }
      for (let k = ns; k >= 0; k--) { const s = lerp(sa, sb, k / ns); pts.push([s, q.side * (gorgeLine(C, q, s) + gorgeThick(s) - GORGE_TOP)]); lift.push(gorgeLift(C, q, s, z0)); }
      // edge k joins point k to k+1: the cut ends and the outer edge draw nothing; a top piece overlaps the next by a little
      for (let k = 0; k < pts.length; k++) { open.push(1); hs.push(0); }
      let P = pts, L = lift;
      if (q.side < 0) { P = pts.slice().reverse(); L = lift.slice().reverse(); }
      R.push(reliefMake(C, { kind: 'plateau', q, ice: q.ice, pts: P, hs, lift: L, open, z0 }));
    }
  }
  lipReliefs(C, R);
  return R;
}
function reliefMake(C, r) {
  const m = r.pts.length;
  r.wx = new Float32Array(m); r.wy = new Float32Array(m);
  r.bx = new Float32Array(m); r.by = new Float32Array(m); r.tx = new Float32Array(m); r.ty = new Float32Array(m);
  let cx = 0, cy = 0;
  for (let k = 0; k < m; k++) { const P = trackPoint(C, r.pts[k][0], r.pts[k][1]); r.wx[k] = P.x; r.wy[k] = P.y; cx += P.x; cy += P.y; }
  r.cx = cx / m; r.cy = cy / m; r.rad = 0;
  for (let k = 0; k < m; k++) r.rad = Math.max(r.rad, Math.hypot(r.wx[k] - r.cx, r.wy[k] - r.cy));
  r.hmax = r.lift ? Math.max(...r.lift) * 1.6 : Math.max(...r.hs);
  return r;
}
// screen point of world (x, y) hh above ground at z0: lifted, and pushed a little away from the vanishing point
function reliefProj(x, y, z0, hh) {
  let sx = scrX(x, y), sy = scrY(x, y) - zLift(z0 + hh);
  if (hh > 0) { const k = DEPTH.camH / Math.max(160, DEPTH.camH - hh * 1.35), vx = V.W / 2, vy = V.ay; sx = vx + (sx - vx) * k; sy = vy + (sy - vy) * k; }
  _dp.x = sx; _dp.y = sy; return _dp;
}
// project a relief's foot and top for this frame; false when it is off screen
function reliefScreen(r) {
  const csx = scrX(r.cx, r.cy), csy = scrY(r.cx, r.cy);
  if (csx < -r.rad - 60 || csx > V.W + r.rad + 60 || csy < -r.rad - r.hmax * 1.2 - 60 || csy > V.H + r.rad + 60) return false;
  const m = r.wx.length;
  for (let k = 0; k < m; k++) {
    let p = reliefProj(r.wx[k], r.wy[k], r.z0, 0); r.bx[k] = p.x; r.by[k] = p.y;
    // (a plateau's top is lifted like the models on it, with no parallax, so it meets its crags and what stands on it)
    if (r.kind === 'plateau') { r.tx[k] = r.bx[k]; r.ty[k] = r.by[k] - (r.lift ? r.lift[k] : zLift(r.z0 + r.hs[k]) - zLift(r.z0)); continue; }
    p = reliefProj(r.wx[k], r.wy[k], r.z0, r.hs[k]); r.tx[k] = p.x; r.ty[k] = p.y;
  }
  return true;
}
function reliefItems(G, n) {
  const R = G.C.reliefs;
  for (let j = 0; j < R.length; j++) {
    const r = R[j];
    if (!(r.on = !r.q.hide && reliefScreen(r))) continue; // q.hide: drawn by someone else (an ice cave's piers, 63_cave.js)
    // (a plateau's top sorts by its uphill-most foot: its own crags and what stands on it come after it, a wall
    // further up the screen comes before and its foot goes under the raised top)
    let key = -1e9; if (r.kind === 'plateau') { key = 1e9; for (let k = 0; k < r.by.length; k++) key = Math.min(key, r.by[k]); }
    else for (let k = 0; k < r.by.length; k++) key = Math.max(key, r.by[k]);
    _item[n] = -20000 - j; _dx[n] = 0; _dy[n] = 0; _key[n] = key - 4; _ord[n] = n; n++;
  }
  return n;
}
function reliefShadows(G, sx) {
  sx.fillStyle = '#000';
  for (const r of G.C.reliefs) {
    if (!r.on || r.kind === 'plateau') continue; // (a plateau's crags cast its shadow)
    const m = r.wx.length, ox = (k) => r.hs[k] * SH_DX * 0.8, oy = (k) => r.hs[k] * SH_DY * 0.8;
    sx.beginPath();
    for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; sx.moveTo(r.bx[k], r.by[k]); sx.lineTo(r.bx[k2], r.by[k2]); sx.lineTo(r.bx[k2] + ox(k2), r.by[k2] + oy(k2)); sx.lineTo(r.bx[k] + ox(k), r.by[k] + oy(k)); sx.closePath(); }
    sx.fill();
  }
}
const RELIEF_COL = {
  rock: [[184, 166, 170], [138, 118, 128], [96, 82, 102]], ice: [[200, 236, 250], [124, 196, 232], [70, 130, 196]],
};
function drawRelief(G, ctx, r) {
  if (!r.on) return;
  if (r.kind === 'lip') { ctx.setTransform(1, 0, 0, 1, 0, 0); drawLip(G, ctx, r); return; }
  // a plateau is only its top here: the raised snow, flat like the ground's paint. Its faces are voxel crags (the room's
  // walls, drawn after it), so the rock stays pixel art like every other model (Matt)
  if (r.kind === 'plateau') {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const m = r.wx.length; ctx.beginPath(); ctx.moveTo(Math.round(r.tx[0]), Math.round(r.ty[0]));
    for (let k = 1; k < m; k++) ctx.lineTo(Math.round(r.tx[k]), Math.round(r.ty[k]));
    ctx.closePath(); ctx.fillStyle = r.col || (r.col = '#' + MT_PLATEAU.toString(16).padStart(6, '0')); ctx.fill();
    return;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const m = r.wx.length, N = 8, BX = r.bx, BY = r.by, TX = r.tx, TY = r.ty;
  let area = 0;
  for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; area += BX[k] * BY[k2] - BX[k2] * BY[k]; }
  const sgn = Math.sign(area) || 1;
  const vis = r.vis || (r.vis = new Uint8Array(m)), lit = r.lit || (r.lit = new Float32Array(m));
  const Lx = -SH_DX, Ly = -SH_DY, Ll = Math.hypot(Lx, Ly);
  for (let k = 0; k < m; k++) {
    const k2 = (k + 1) % m, ex = BX[k2] - BX[k], ey = BY[k2] - BY[k];
    const mx = (TX[k] + TX[k2] - BX[k] - BX[k2]) / 2, my = (TY[k] + TY[k2] - BY[k] - BY[k2]) / 2;
    vis[k] = !(r.open && r.open[k]) && Math.sign(ex * my - ey * mx) === sgn ? 1 : 0;
    // facing: outward from the outline on screen
    let fx = ey * sgn, fy = -ex * sgn; const f2 = Math.hypot(fx, fy) || 1;
    lit[k] = 0.8 + 0.32 * ((fx / f2 * Lx + fy / f2 * Ly) / Ll);
  }
  const PAL = r.ice ? RELIEF_COL.ice : RELIEF_COL.rock;
  const lv = (k, u) => [lerp(BX[k], TX[k], u), lerp(BY[k], TY[k], u)];
  const seed = (r.q.s | 0) + (r.q.lat | 0) * 7 + (r.pts[0][0] | 0);
  // faces, in runs of visible edges (going round the outline), band by band from the foot up
  const runs = [];
  { let st = -1; for (let k = 0; k < m; k++) if (!vis[k]) { st = k; break; }
    if (st < 0) runs.push([0, m - 1]);
    else { let k0 = -1; for (let q = 1; q <= m; q++) { const k = st + q; if (vis[k % m]) { if (k0 < 0) k0 = k; } else if (k0 >= 0) { runs.push([k0, k - 1]); k0 = -1; } } } }
  for (const [k0, k1] of runs) {
    const idx = (k) => k % m;
    const strip = (ua, ub, fill) => {
      ctx.beginPath();
      for (let k = k0; k <= k1 + 1; k++) { const p = lv(idx(k), ua); k === k0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); }
      for (let k = k1 + 1; k >= k0; k--) { const p = lv(idx(k), ub); ctx.lineTo(p[0], p[1] - 0.5); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    };
    // facets: a few edges each, lit by which way they face (sunny side bright, shade side dark), so it reads craggy
    for (let k = k0; k <= k1;) {
      const g = 2 + ((hsh(k + seed, 75) * 3) | 0), ke = Math.min(k1, k + g - 1);
      let L = 0; for (let q = k; q <= ke; q++) L += lit[idx(q)]; L = L / (ke - k + 1) * (0.92 + 0.16 * hsh(k + seed, 77));
      ctx.beginPath();
      for (let q = k; q <= ke + 1; q++) ctx.lineTo(BX[idx(q)], BY[idx(q)]);
      for (let q = ke + 1; q >= k; q--) ctx.lineTo(TX[idx(q)], TY[idx(q)]);
      ctx.closePath();
      const c = r.ice ? PAL[1] : PAL[1];
      const g2 = ctx.createLinearGradient(0, Math.min(TY[idx(k)], TY[idx(ke + 1)]), 0, Math.max(BY[idx(k)], BY[idx(ke + 1)]));
      g2.addColorStop(0, rgbS(r.ice ? PAL[0] : mixC(PAL[0], PAL[1], 0.5), L)); g2.addColorStop(1, rgbS(PAL[2], L * 0.9));
      ctx.fillStyle = g2; ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.6; ctx.stroke();
      // a dark seam where two facets meet
      ctx.strokeStyle = r.ice ? 'rgba(40,90,150,0.35)' : 'rgba(46,34,52,0.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(BX[idx(ke + 1)], BY[idx(ke + 1)]); ctx.lineTo(TX[idx(ke + 1)], TY[idx(ke + 1)]); ctx.stroke();
      k = ke + 1;
    }
    // strata over the facets (rock): thin dark and light bands
    if (!r.ice) for (let j = 1; j < N; j++) { const hh = hsh(j + seed, 3); if (hh < 0.35) strip(j / N, (j + 0.22) / N, 'rgba(60,46,66,0.28)'); else if (hh > 0.75) strip(j / N, (j + 0.18) / N, 'rgba(236,220,222,0.22)'); }
    // cracks down the face (rock) or bright streaks (ice), each with a lit edge
    for (let k = k0; k <= k1; k++) {
      const kk = idx(k);
      if (hsh(kk + seed, 21) < (r.ice ? 0.5 : 0.6)) continue;
      const u0 = hsh(kk, 23) * 0.4, u1 = Math.min(1, u0 + 0.3 + hsh(kk, 25) * 0.5), a = lv(kk, u0), b = lv(kk, u1);
      ctx.strokeStyle = r.ice ? 'rgba(240,252,255,0.7)' : 'rgba(46,36,48,0.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      if (!r.ice) { ctx.strokeStyle = 'rgba(214,198,186,0.4)'; ctx.beginPath(); ctx.moveTo(a[0] + 1, a[1]); ctx.lineTo(b[0] + 1, b[1]); ctx.stroke(); }
    }
    // snow caught on ledges, and drifted against the foot
    for (let j = 2; j < N; j++) for (let k = k0; k <= k1; k++) {
      if (hsh((idx(k) >> 1) + j * 41 + seed, 9) < 0.9) continue;
      const a = lv(idx(k), j / N), b = lv(idx(k + 1), j / N), c = lv(idx(k + 1), (j - 0.45) / N), d = lv(idx(k), (j - 0.3) / N);
      ctx.fillStyle = 'rgb(240,244,252)'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fill();
    }
    strip(0, 0.07, 'rgb(236,242,252)');
    // the ink edge along the foot
    ctx.strokeStyle = 'rgba(28,24,44,0.75)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let k = k0; k <= k1 + 1; k++) { const kk = idx(k); k === k0 ? ctx.moveTo(BX[kk], BY[kk]) : ctx.lineTo(BX[kk], BY[kk]); }
    ctx.stroke();
  }
  // the top: snow, a bluer rim where it rolls over, rock showing through here and there, an ink outline
  ctx.beginPath(); ctx.moveTo(TX[0], TY[0]); for (let k = 1; k < m; k++) ctx.lineTo(TX[k], TY[k]); ctx.closePath();
  const tcx0 = TX.reduce((a, b) => a + b, 0) / m, tcy0 = TY.reduce((a, b) => a + b, 0) / m;
  if (r.kind === 'tor' && !r.ice) {
    // the crag's top is rock; the snow sits on an inset patch, so a dark rim of rock shows round it
    ctx.fillStyle = rgbS(RELIEF_COL.rock[1], 1.05); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.beginPath();
    for (let k = 0; k < m; k++) { const f = 0.72 + 0.2 * hsh((k >> 1) + seed, 79); const x = lerp(tcx0, TX[k], f), y = lerp(tcy0, TY[k], f) - 1; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.closePath(); ctx.fillStyle = 'rgb(244,247,253)'; ctx.fill();
    ctx.strokeStyle = 'rgba(150,170,212,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  } else {
  ctx.fillStyle = r.ice ? 'rgb(232,246,255)' : 'rgb(244,247,253)'; ctx.fill();
  ctx.save(); ctx.clip();
  }
  ctx.strokeStyle = 'rgba(150,172,214,0.55)'; ctx.lineWidth = 4; ctx.beginPath();
  for (let k = 0; k < m; k++) { const k2 = (k + 1) % m; if (!vis[k] && !(r.open && r.open[k])) { ctx.moveTo(TX[k], TY[k]); ctx.lineTo(TX[k2], TY[k2]); } }
  ctx.stroke();
  const tcx = TX.reduce((a, b) => a + b, 0) / m, tcy = TY.reduce((a, b) => a + b, 0) / m;
  // wind-scoured rock showing through the snow: thin streaks across the wind (ice: blue melt pools)
  for (let j = 0; j < 2 + (r.rad / 40 | 0); j++) {
    const k = (hsh(j + seed, 31) * m) | 0, f = 0.3 + 0.55 * hsh(j + seed, 33), x = lerp(tcx, TX[k], f), y = lerp(tcy, TY[k], f), rr = 2 + 3 * hsh(j + seed, 35);
    ctx.fillStyle = r.ice ? 'rgba(130,200,238,0.55)' : 'rgba(150,134,132,0.55)'; ctx.beginPath(); ctx.ellipse(x, y, rr * 2.2, rr * 0.5, -0.3, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // puffy snow rolling over the front edges of the top
  if (r.kind !== 'tor' || r.ice) for (const [k0, k1] of runs) { const X = [], Y = []; for (let k = k0; k <= k1 + 1; k++) { X.push(TX[k % m]); Y.push(TY[k % m]); } pillowCap(ctx, X, Y, r.kind === 'gorge' ? 1.15 : 0.85, seed); }
  reliefPlume(G, ctx, r, seed);
  // a gorge's top is the mountainside above: a few trees up there, big because they are near
  if (r.kind === 'gorge' && G.W) {
    const ns = m / 2 - 1;
    const its = [];
    for (let j = 0; j < 22; j++) { // dense: the bench reads as forest, not a few dots
      const k = (hsh(j + seed, 41) * ns) | 0, f = 0.18 + 0.75 * hsh(j + seed, 43), kk = m - 1 - k;
      its.push([lerp(TY[k], TY[kk], f), lerp(TX[k], TX[kk], f), hsh(j + seed, 45)]);
    }
    its.sort((a, b) => a[0] - b[0]);
    for (const [y, x, v] of its) {
      if (v < 0.3) { // a boulder with a snow cap
        const rr = 4 + 5 * hsh(x | 0, 47);
        ctx.fillStyle = 'rgba(70,80,120,0.3)'; ctx.beginPath(); ctx.ellipse(x + rr * 0.6, y + rr * 0.3, rr * 1.1, rr * 0.55, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = rgbS(RELIEF_COL.rock[1], 0.9); ctx.beginPath(); ctx.ellipse(x, y - rr * 0.3, rr, rr * 0.75, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgb(244,247,253)'; ctx.beginPath(); ctx.ellipse(x - rr * 0.15, y - rr * 0.7, rr * 0.8, rr * 0.45, 0, 0, TAU); ctx.fill();
        continue;
      }
      const mI = G.W.mIdx[v > 0.93 && !r.ice ? 'lodge' : v < 0.65 ? 'snowspruce1' : 'snowspruce0']; // now and then a hut up on the bench
      if (mI == null) continue;
      const b = G.W.models[mI].bake, sc = 1.05 + 0.25 * v;
      ctx.drawImage(b.atlas, 0, 0, b.cw, b.ch, Math.round(x - b.ax * sc), Math.round(y - b.ay * sc), Math.round(b.cw * sc), Math.round(b.ch * sc));
    }
  }
  ctx.strokeStyle = 'rgba(28,24,44,0.85)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let k = 0; k < m; k++) { if (r.open && r.open[k]) continue; const k2 = (k + 1) % m; ctx.moveTo(TX[k], TY[k]); ctx.lineTo(TX[k2], TY[k2]); }
  ctx.stroke();
}

// Puffy snow hanging over an edge (a canyon's far lip, a rock top): overlapping pillows along a screen polyline,
// each with a blue-grey belly and a bright crown, and an icicle now and then. sc scales them (near things bigger).
function pillowCap(ctx, X, Y, sc, seed) {
  const n = X.length; if (n < 2) return;
  const P = [];
  for (let k = 0; k + 1 < n; k++) {
    const L = Math.hypot(X[k + 1] - X[k], Y[k + 1] - Y[k]), st = Math.max(1, Math.round(L / (4.5 * sc)));
    for (let q = 0; q < st; q++) {
      const f = q / st, i = P.length, r = sc * (2.6 + 2.6 * hsh(i + seed, 61));
      P.push([lerp(X[k], X[k + 1], f), lerp(Y[k], Y[k + 1], f) + r * 0.45, r, hsh(i + seed, 63)]);
    }
  }
  ctx.fillStyle = 'rgba(96,112,160,0.55)';
  for (const p of P) { ctx.beginPath(); ctx.ellipse(p[0] + 0.8, p[1] + p[2] * 0.42, p[2] * 1.05, p[2] * 0.7, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgb(206,218,240)';
  for (const p of P) { ctx.beginPath(); ctx.ellipse(p[0], p[1] + p[2] * 0.18, p[2], p[2] * 0.66, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgb(246,249,255)';
  for (const p of P) { ctx.beginPath(); ctx.ellipse(p[0] - p[2] * 0.15, p[1] - p[2] * 0.05, p[2] * 0.82, p[2] * 0.5, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(225,242,255,0.95)'; ctx.lineWidth = 1;
  for (const p of P) if (p[3] > 0.82) { const L = sc * (3 + 6 * hsh(p[0] | 0, 65)); ctx.beginPath(); ctx.moveTo(p[0] + 0.5, p[1] + p[2] * 0.6); ctx.lineTo(p[0] + 0.5, p[1] + p[2] * 0.6 + L); ctx.stroke(); }
}

// ----- spindrift: snow streaming off tops and lips in the wind -----
// The wind blows across the run (left to right) and a little down it. Tors and gorge tops smoke with it, and the
// far lip of a canyon or a ledge pours a thin veil down over its wall, where it shows against the dark rock.
function depthFx(G, dt) {
  if (!G.run || FXLEVEL.v <= 0) return;
  const C = G.C, r = G.run.rider, a = C.a[clamp(r.i, 0, C.n - 1)];
  const wx = -Math.sin(a) * 80 + Math.cos(a) * 20, wy = Math.cos(a) * 80 + Math.sin(a) * 20;
  const R = C.reliefs || [];
  for (let j = 0; j < R.length; j++) {
    const rl = R[j];
    if (!rl.on) continue;
    const m = rl.wx.length;
    // with the shared wind (57_wind.js) a top smokes harder while a gust is over it, and every streak blows its way
    const gust = WIND.on && WIND.C === C ? 0.35 + 1.6 * windGust(rl.wx[0], rl.wy[0], WIND.t) : 1;
    for (let n = fxCount(G, 'sd' + j, (1 + rl.rad * 0.02) * FXLEVEL.v * gust, dt); n > 0; n--) {
      const k = (Math.random() * m) | 0, z = rl.z0 + rl.hs[k], f = 0.6 + Math.random() * 0.8;
      if (gust !== 1) { windAt(rl.wx[k], rl.wy[k]); spawnP(2, rl.wx[k], rl.wy[k], z, WIND.u * 5 * f, WIND.v * 5 * f, -4, 0.4 + Math.random() * 0.3, 1, 0, '#ffffff', 0); continue; }
      spawnP(2, rl.wx[k], rl.wy[k], z, wx * 2.4 * f, wy * 2.4 * f, -4, 0.4 + Math.random() * 0.3, 1, 0, '#ffffff', 0);
    }
  }
  const H = C.holes || [];
  for (let j = 0; j < H.length; j++) {
    const h = H[j];
    if (!h.PX) continue;
    const m = h.wx.length, X = h.PX[0], Y = h.PY[0];
    for (let n = fxCount(G, 'hd' + j, 3 * FXLEVEL.v, dt); n > 0; n--) {
      const k = (Math.random() * m) | 0;
      if (X[k] < -10 || X[k] > V.W + 10 || Y[k] < -10 || Y[k] > V.H + 10 || !(h.vis && h.vis[k])) continue;
      spawnP(2, h.wx[k], h.wy[k], h.wz[k] + 1, wx * 1.6, wy * 1.6, -30, 0.4 + Math.random() * 0.3, 1, 0, '#ffffff', h.wz[k] - h.deep);
    }
    // waterfall spray: puffs boiling up from the foot of the fall, past the lip and over the run
    for (const f of h.falls || []) {
      const ks = []; for (let k = h.n + 1; k < m; k++) { const lat = h.pts[k][1]; if (lat >= f.l0 && lat <= f.l1) ks.push(k); }
      if (!ks.length || !ks.some(k => h.vis && h.vis[k])) continue;
      for (let n = fxCount(G, 'wf' + j, (f.l1 - f.l0) * 0.06 * FXLEVEL.v, dt); n > 0; n--) {
        const k = ks[(Math.random() * ks.length) | 0], fx = h.wx[k] + h.bx[k] * 0.9, fy = h.wy[k] + h.by[k] * 0.9;
        spawnP(0, fx, fy, h.wz[k] - h.deep * 0.9, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 120 + Math.random() * 120, 1.6 + Math.random() * 1.4, 3 + Math.random() * 3, 5, '#eef8ff', h.wz[k] - h.deep);
      }
    }
  }
}

// a soft cold-white blob for mist and plumes
let _snowSpr = null;
function snowSprite() {
  if (_snowSpr) return _snowSpr;
  _snowSpr = makeCanvas(32, 32); const x = _snowSpr.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(240,246,255,0.55)'); g.addColorStop(1, 'rgba(230,240,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return _snowSpr;
}
// the wind on screen: across the run, left to right, a little down it (as depthFx blows it)
function windScreen(G) {
  if (WIND.on && WIND.C === G.C) return windScreenDir(G); // the shared wind (57_wind.js)
  const C = G.C, a = C.a[clamp(G.run.rider.i, 0, C.n - 1)], wx = -Math.sin(a) + Math.cos(a) * 0.25, wy = Math.cos(a) + Math.sin(a) * 0.25;
  const sx = cam.a * wx + cam.c * wy, sy = cam.b * wx + cam.d * wy, l = Math.hypot(sx, sy) || 1;
  return [sx / l, sy / l];
}
// spindrift: a plume streaming off the downwind edge of a top, flowing, thinning as it goes
function reliefPlume(G, ctx, r, seed) {
  if (FXLEVEL.v <= 0 || !G.run) return;
  const [ux, uy] = windScreen(G), m = r.wx.length, t = G.time || 0, spr = snowSprite();
  // the two most downwind points of the top (a gorge: a few along its crest)
  const ks = [];
  if (r.kind === 'gorge') { for (let k = 0; k < m; k += 5) if ((r.tx[k] - r.cx) * 0 + 1 && hsh(k + seed, 51) > 0.55) ks.push(k); }
  else { let b = -1e9, b2 = -1e9, kb = 0, kb2 = 0; for (let k = 0; k < m; k++) { const d = r.tx[k] * ux + r.ty[k] * uy; if (d > b) { b2 = b; kb2 = kb; b = d; kb = k; } else if (d > b2 && Math.abs(k - kb) > 2) { b2 = d; kb2 = k; } } ks.push(kb, kb2); }
  const L = 10 + Math.min(60, r.hmax * 0.8);
  for (const k of ks) {
    const x0 = r.tx[k], y0 = r.ty[k], ph = hsh(k, seed) * 10;
    for (let j = 0; j < 7; j++) {
      const f = ((j + (t * 1.6 + ph)) % 7) / 7, d = f * L, rr = 3 + f * 10 + hsh(j, k) * 3;
      const px = x0 + ux * d - rr + Math.sin(t * 3 + j) * 1.5, py = y0 + uy * d - rr * 0.7 - f * 4;
      // (white vanishes on white snow: a blue-grey veil under it, as the board's puffs do)
      ctx.globalAlpha = 0.3 * (1 - f) * Math.min(1, f * 6); ctx.drawImage(snowSpriteB(), px + 1, py + 2, rr * 2, rr * 1.4);
      ctx.globalAlpha = 0.55 * (1 - f) * Math.min(1, f * 6); ctx.drawImage(spr, px, py, rr * 2, rr * 1.4);
    }
  }
  ctx.globalAlpha = 1;
}
let _snowSprB = null;
function snowSpriteB() {
  if (_snowSprB) return _snowSprB;
  _snowSprB = makeCanvas(32, 32); const x = _snowSprB.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(150,170,210,0.9)'); g.addColorStop(0.5, 'rgba(160,180,220,0.4)'); g.addColorStop(1, 'rgba(160,180,220,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return _snowSprB;
}

// ----- wind lips (J): a natural kicker drifted in the lee of a rock or tree -----
// Rides exactly like K1/K2 (same KICK size, groundAt); drawn here as a drift: a crescent rising to a crisp white
// cornice, a blue wind scoop under it and ripples upwind. Sorted with the rocks (a relief of kind 'lip').
function lipReliefs(C, R) {
  for (const k of C.F.kick) {
    if (!k.lip) continue;
    const K = KICK[k.size], cs = k.s + K.L * 0.55, pts = [], hs = [];
    for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; pts.push([cs + Math.cos(a) * K.L * 0.45, k.lat + Math.sin(a) * K.W * 0.45]); hs.push(K.H * 0.5 * (1 + Math.cos(a)) * 0.6); }
    R.push(reliefMake(C, { kind: 'lip', q: { s: k.s, lat: k.lat }, k, pts, hs, open: null, z0: terrainSL(C, k.s, k.lat) }));
  }
}
function drawLip(G, ctx, r) {
  const C = G.C, k = r.k, K = KICK[k.size];
  const P0 = trackPoint(C, k.s + K.L * 0.5, k.lat), x = scrX(P0.x, P0.y), y = scrY(P0.x, P0.y) - zLift(r.z0);
  const R = K.W * 0.55, lift = zLift(r.z0 + K.H) - zLift(r.z0);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-(cam.ang - P0.a) || 0);
  ctx.fillStyle = 'rgba(120,146,206,0.7)'; ctx.beginPath(); ctx.ellipse(R * 0.05, -lift * 0.7, R * 0.95, R * 0.34, 0, 0, TAU); ctx.fill(); // the scoop
  ctx.fillStyle = 'rgba(80,100,150,0.22)'; ctx.beginPath(); ctx.ellipse(R * 0.35, R * 0.35, R * 1.05, R * 0.4, 0, 0, TAU); ctx.fill(); // its shadow on the snow
  ctx.fillStyle = 'rgb(190,206,238)'; ctx.beginPath(); // the drift body, its shaded flanks
  ctx.moveTo(-R, R * 0.3); ctx.quadraticCurveTo(0, -R * 0.35 - lift * 1.6, R, R * 0.3); ctx.quadraticCurveTo(0, R * 0.95, -R, R * 0.3); ctx.fill();
  ctx.fillStyle = 'rgb(246,249,255)'; ctx.beginPath(); // the sunlit ramp
  ctx.moveTo(-R * 0.9, R * 0.26); ctx.quadraticCurveTo(0, -R * 0.3 - lift * 1.6, R * 0.9, R * 0.26); ctx.quadraticCurveTo(R * 0.1, R * 0.6, -R * 0.9, R * 0.26); ctx.fill();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(70,92,156,0.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-R, R * 0.32); ctx.quadraticCurveTo(0, -R * 0.33 - lift * 1.6, R, R * 0.32); ctx.stroke(); // the cornice's shadow line
  ctx.strokeStyle = 'rgb(255,255,255)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-R, R * 0.27); ctx.quadraticCurveTo(0, -R * 0.38 - lift * 1.6, R, R * 0.27); ctx.stroke(); // the crisp lip
  ctx.strokeStyle = 'rgba(160,180,222,0.65)'; ctx.lineWidth = 1; // wind ripples on the run-in
  for (let j = 0; j < 3; j++) { const yy = R * 0.75 + j * 6; ctx.beginPath(); ctx.moveTo(-R * 0.6, yy + 3); ctx.quadraticCurveTo(0, yy - 4, R * 0.6, yy + 3); ctx.stroke(); }
  ctx.restore();
}

// ----- chimney smoke: puffs rising off lit houses, leaning downwind (the same wind as the spindrift) -----
function drawSmoke(G, ctx, tod) {
  const W = G.W;
  if (!W._chim) {
    W._chim = [];
    for (let i = 0; i < W.ox.length; i++) {
      const nm = W.models[W.om[i]].name || '';
      if (/^(vh_|cottage|chalet|cabin|lodge|hut|house)/.test(nm) && !/roof|kick|rail|flag|wall|fence|shed|barn/.test(nm) && hsh(i, 1) >= 0.45) W._chim.push(i);
    }
  }
  if (!W._chim.length) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const t = (G.time || 0) + 3, white = snowSprite(), veil = snowSpriteB(), [wx, wy] = windScreen(G);
  // drawn over the light pass: dim it with the ambient so night smoke is a grey ghost, not a white flare
  const A = tod && tod.amb ? clamp((tod.amb[0] + tod.amb[1] + tod.amb[2]) / 765 * 1.25, 0.3, 1) : 1;
  for (const i of W._chim) {
    const x0 = scrX(W.ox[i], W.oy[i]) + (hsh(i, 2) - 0.5) * 6, y0 = scrY(W.ox[i], W.oy[i]) - zLift(W.oz[i] + (W.oh[i] || 20) * 0.95);
    if (x0 < -60 || x0 > V.W + 60 || y0 < -70 || y0 > V.H + 30) continue;
    for (let j = 0; j < 9; j++) {
      const f = ((j / 9) + t * 0.12 + hsh(i, 3)) % 1, rr = 3.5 + 12 * f;
      const x = x0 + wx * f * f * 34 + Math.sin(f * 7 + i) * 2, y = y0 - f * 44 + wy * f * f * 12;
      ctx.globalAlpha = A * 0.9 * (1 - f); ctx.drawImage(veil, x - rr, y - rr * 0.8, rr * 2, rr * 1.6);
      ctx.globalAlpha = A * 0.95 * (1 - f * 0.8); ctx.drawImage(white, x - rr * 0.85, y - rr * 0.95, rr * 1.7, rr * 1.4);
    }
  }
  ctx.globalAlpha = 1;
}
