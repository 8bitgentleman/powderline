// ==== 63_cave.js ====
// Ice caves (Glasswing's Glass Caves, design docs/courses/glass_caves.md, approved mock identity/glass_caves_mock.png).
// A room with `cave: {...}` in def.rooms is under a glacier: a roof over the run, entered through a ragged snout
// with openings between ice piers, a skylight where the roof has fallen in, then the roof breaks into arches and
// you leave through a window. Room option:
//   cave: { h, ah, wh, ds1, sky: [[ds0, ds1]..], arches: [ds..], window: ds, piers: [[lat, r]..], melt: [l0, l1],
//           drips: [ds..], lines: { at: [[l0, l1]..], end: ds }, look }
//   h   roof height over the hall (air above h - RIDER_H clips the roof: you drop, and lose speed)
//   ah  arch height, wh the window's height. piers: the solid ice between the openings (write them as T tokens
//   too: `T<r>@<lat>^<h>:ice`, so they are solid). melt: the meltwater lane's lats (a room `lanes` entry makes it
//   fast). drips: where icicles hang over the lane: each glints and rings for DRIP.warn s, falls, and shatters;
//   under it as it lands = ICICLE (bail); through the shards = a hard knock. lines: the lanes between the columns,
//   for the bots (they keep to the one they came in on until end). look: false draws nothing (no glacier roof, no cave
//   light): the room's own models are the roof and only the sim's roof stays (Lantern Rampart's gatehouse hall).
// Sim (deterministic, from run time): caveInit (buildCourse), caveAir (stepAir), caveRider (stepRider),
// caveBotLat (botInput). Render: caveDrips after the sprites, caveLights into the light layer, caveDraw after
// the light (the roof is lit by the sky, not by the cave). The rider sees into the cave through a hole in the roof
// round them; past it the cave is read by what glows through the ice.

const CAVE = { riderH: 12, faceTh: 16 };
const DRIP = { per: 2.6, warn: 1.3, fall: 0.35, shard: 0.9, r: 10, rs: 13 };

function caveInit(C) {
  const R = (roomsOf(C) || []).filter(q => q.cave);
  C.caves = R.length ? R.map(q => {
    const K = Object.assign({ ah: q.cave.h, wh: q.cave.h + 40, sky: [], arches: [], piers: [], drips: [], melt: [-30, 30] }, q.cave, { s0: q.s0 });
    // roof pieces: [ds0, ds1, face thickness, height, kind]
    const P = [], a0 = K.arches.length ? K.arches[0] - 80 : K.ds1;
    let at = 0;
    for (const [x0, x1] of K.sky) { P.push([at, x0, at === 0 ? K.h : CAVE.faceTh, K.h, at === 0 ? 'mouth' : 'roof']); at = x1; }
    P.push([at, a0, CAVE.faceTh + 6, K.h, at === 0 ? 'mouth' : 'roof']);
    for (const a of K.arches) P.push([a - 24, a + 24, 22, K.ah, 'arch']);
    if (K.window != null) P.push([K.window - 30, K.window + 30, 36, K.wh, 'window']);
    K.parts = P; K.roofEnd = a0;
    // the piers are solid tors, but the snout's face is what you see of them
    for (const t of C.F.tor) if (Math.abs(t.s - K.s0) < 12 && K.piers.some(p => Math.abs(p[0] - t.lat) < 4)) t.hide = true;
    // the drips: a seeded lat across the meltwater lane and a phase each
    K.dripAt = K.drips.map((d, j) => ({ s: K.s0 + d, lat: K.melt[0] + 8 + hashf(j, 5, 2) * (K.melt[1] - K.melt[0] - 16), ph: j * 0.83 }));
    return K;
  }) : null;
}
function caveAt(C, s) { if (!C.caves) return null; for (const K of C.caves) if (s >= K.s0 - 40 && s <= K.s0 + (K.window != null ? K.window + 60 : K.ds1)) return K; return null; }
// the roof's height over the snow at s (0: open sky)
function caveRoof(C, s) {
  const K = caveAt(C, s); if (!K) return 0;
  const ds = s - K.s0;
  for (const p of K.parts) if (ds >= p[0] && ds <= p[1]) return p[3];
  return 0;
}
// a drip's state at time t: 0 hanging, 1 warning (k 0..1), 2 falling (k), 3 shards (k)
function dripState(q, t) {
  const u = ((t + q.ph) % DRIP.per + DRIP.per) % DRIP.per;
  if (u < DRIP.warn) return [1, u / DRIP.warn];
  if (u < DRIP.warn + DRIP.fall) return [2, (u - DRIP.warn) / DRIP.fall];
  if (u < DRIP.warn + DRIP.fall + DRIP.shard) return [3, (u - DRIP.warn - DRIP.fall) / DRIP.shard];
  return [0, 0];
}

// ---------- sim ----------
// in the air under the roof: go higher than it and you clip it
function caveAir(C, r) {
  const h = caveRoof(C, r.s); if (!h) return;
  const top = terrainSL(C, r.s, r.lat) + h - CAVE.riderH;
  if (r.z > top) {
    r.z = top; if (r.vz > -40) { if (r.vz > 30) emit(r, { k: 'knock' }); r.vz = -40; }
    if (!r.roofT || r.roofT < r.airT - 0.3) { r.vx *= 0.82; r.vy *= 0.82; r.roofHits = (r.roofHits || 0) + 1; }
    r.roofT = r.airT;
  }
}
// icicles: under one as it lands is a crash; its shards knock you about
function caveRider(C, r, run) {
  const K = caveAt(C, r.s); if (!K || !K.dripAt.length || r.hitT > 0) return;
  const low = !r.air || r.z - terrainSL(C, r.s, r.lat) < 16;
  if (!low) return;
  for (const q of K.dripAt) {
    if (Math.abs(q.s - r.s) > DRIP.rs + 4) continue;
    const d = Math.hypot(q.s - r.s, q.lat - r.lat), [st, k] = dripState(q, run.t);
    if (st === 2 && k > 0.8 && d < DRIP.r) { bail(r, 'ICICLE!', false, 'icicle'); return; }
    if (st === 3 && k < 0.85 && d < DRIP.rs && !r.air && !(r.shardHit === q)) { r.shardHit = q; r.vx *= 0.7; r.vy *= 0.7; emit(r, { k: 'knock' }); }
  }
  if (r.shardHit && Math.abs(r.shardHit.s - r.s) > 30) r.shardHit = null;
}
// bots: keep out from under an icicle that will land as they pass
function caveBotLat(C, r, lat, sp) {
  // coming up to the snout: line up with the opening nearest where we are, well before the piers
  const M = C.caves.find(q => r.s > q.s0 - 160 - sp * 0.9 && r.s < q.s0 + 40);
  if (M) { const D = caveDoors(C, M); let best = D[0]; for (const d of D) if (Math.abs(d.c - r.lat) < Math.abs(best.c - r.lat)) best = d; lat = clamp(lat, best.c - best.w + 26, best.c + best.w - 26); }
  const K = caveAt(C, r.s); if (!K) return lat;
  // through the colonnade: stay in the line we came in on (the columns stand between them)
  const ds = r.s - K.s0; let L = K.lines && ds > -20 && ds < K.lines.end ? K.lines.at.reduce((b, q) => Math.abs((q[0] + q[1]) / 2 - r.lat) < Math.abs((b[0] + b[1]) / 2 - r.lat) ? q : b) : null;
  // a tor standing in our line ahead (the hall's altars and screens): change to the nearest line that is clear
  if (L && C.F.tor.length) {
    const blocked = (q) => { const c = (q[0] + q[1]) / 2; for (let d = 20; d < 60 + sp * 1.1; d += 12) { const t = torAt(C, r.s + d, c, 6); if (t) return true; } return false; };
    if (blocked(L)) { let best = null; for (const q of K.lines.at) if (q !== L && !blocked(q) && (!best || Math.abs((q[0] + q[1]) / 2 - r.lat) < Math.abs((best[0] + best[1]) / 2 - r.lat))) best = q; if (best) L = best; }
  }
  // keep to the middle of the line (low grip on the ice: a line aimed at its edge drifts into the columns)
  if (L) { const c = (L[0] + L[1]) / 2, h = (L[1] - L[0]) / 4; lat = clamp(lat, c - h, c + h); }
  for (const q of K.dripAt) {
    const dq = q.s - r.s; if (dq < -10 || dq > 100 + sp * 1.2) continue; // dripAt is in course order
    // will it land while we could be under it? (shards only knock you: ride through them)
    const eta = Math.max(0, dq) / Math.max(60, sp);
    let hot = false; for (let e = -0.18; e <= 0.181; e += 0.06) { const [st, k] = dripState(q, SIM_T + eta + e); if (st === 2 && k > 0.6 || st === 3 && k < 0.05) hot = true; }
    if (hot && Math.abs(lat - q.lat) < 26) {
      // step aside to whichever side leaves more room, inside our line
      const fit = (v) => L ? clamp(v, L[0], L[1]) : v, a = fit(q.lat - 28), b = fit(q.lat + 28);
      lat = Math.abs(a - q.lat) > Math.abs(b - q.lat) + 4 ? a : Math.abs(b - q.lat) > Math.abs(a - q.lat) + 4 ? b : (Math.abs(a - r.lat) < Math.abs(b - r.lat) ? a : b);
      break; // the nearest one that matters; the next gets its turn once this is passed
    }
  }
  return L ? clamp(lat, L[0], L[1]) : lat;
}

// the line (lane between the columns) nearest lat, while s is before the end of the colonnade
function caveLine(C, s, lat) {
  const K = C.caves && C.caves.find(q => q.lines && s > q.s0 - 600 && s < q.s0 + q.lines.end);
  if (!K) return null;
  return K.lines.at.reduce((b, q) => Math.abs((q[0] + q[1]) / 2 - lat) < Math.abs((b[0] + b[1]) / 2 - lat) ? q : b);
}
// bots: a rail in the colonnade is worth chasing only from its own line (crossing over means riding through a column)
function caveRailOk(C, r, c) {
  const K = C.caves.find(q => q.lines && c.s > q.s0 - 40 && c.s < q.s0 + q.lines.end);
  if (!K) return true;
  return caveLine(C, r.s, r.lat) === caveLine(C, c.s, c.lat0);
}

// ---------- render ----------
const caveHw = (C, s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
const caveSP = (C, s, lat, z) => { const p = trackPoint(C, s, lat); return [scrX(p.x, p.y), scrY(p.x, p.y) - zLift(terrainSL(C, s, lat) + z)]; };
function cavePoly(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) x.lineTo(pts[k][0], pts[k][1]); x.closePath(); }
const CV = { rc: null, mk: null, tp: null, pat: null };
function caveCanv(c) { return !c || c.width !== V.W || c.height !== V.H ? makeCanvas(V.W, V.H) : c; }
// the glacier's top, lit by the low sun: soft drifts in a tile that repeats seamlessly
function cavePat(ctx) {
  if (CV.pat) return CV.pat;
  const N = 192, cv = makeCanvas(N, N), x = cv.getContext('2d'), im = x.createImageData(N, N), T = Math.PI * 2 / N;
  for (let j = 0; j < N * N; j++) {
    const X = j % N, Y = (j / N) | 0, h = hashf(X, Y, 17), v = 0.5 + 0.22 * Math.sin(X * T * 3 + 2 * Math.sin(Y * T * 2)) * Math.sin(Y * T * 5 + 1) + 0.12 * Math.sin((X * 2 + Y * 7) * T);
    let c = v > 0.64 ? [242, 238, 251] : v < 0.36 ? [226, 220, 242] : [234, 229, 247];
    if (h < 0.04) c = [255, 255, 255]; if (h > 0.99) c = [200, 196, 232];
    im.data.set([c[0], c[1], c[2], 255], j * 4);
  }
  x.putImageData(im, 0, 0);
  return (CV.pat = ctx.createPattern(cv, 'repeat'));
}
// the openings between the piers and the walls
function caveDoors(C, K) {
  if (K._doors) return K._doors;
  const hw = caveHw(C, K.s0), ps = K.piers.slice().sort((a, b) => a[0] - b[0]), D = [];
  let l = -hw;
  ps.concat([[hw + 0.01, 0]]).forEach(([c, r], k) => { const a = l, b = c - r / 2; if (b - a > 20) D.push({ c: (a + b) / 2, w: (b - a) / 2, h: [0.55, 0.8, 0.5, 0.7][k % 4], k: 3 + k * 4 }); l = c + r / 2; });
  return (K._doors = D);
}
// the mouth: a ragged glacier snout. Serac teeth along the top, banded old ice, cracks, a face that bulges in and
// out, torn openings of different sizes, ice rubble and drifts at its foot (Matt: rough, never a stone portal)
const mBulge = (l) => 12 * Math.sin(l * 0.021 + 1) + 7 * Math.sin(l * 0.067 + 4) + 4 * (hashf(Math.floor(l / 13), 2, 43) - 0.5);
const mTop = (H, l) => H + 4 + 9 * Math.sin(l * 0.043) + 6 * Math.sin(l * 0.17 + 2) + Math.max(0, hashf(Math.floor(l / 7), 1, 41) - 0.55) * 46;
function doorZ(D, H, l) {
  const t = (l - D.c + D.w) / (2 * D.w); if (t <= 0 || t >= 1) return 0;
  const lop = Math.pow(t, 0.8 + 0.5 * (hashf(D.k, 1, 3) - 0.5));
  return H * D.h * Math.pow(Math.sin(Math.PI * lop), 0.55) * (1 + 0.16 * Math.sin(l * 0.31 + D.k) + 0.14 * (hashf(Math.floor(l / 4), D.k, 7) - 0.5));
}
function caveMouth(x, C, K) {
  const s0 = K.s0, H = K.h, w = caveHw(C, s0) + 420, st = 3, DOORS = caveDoors(C, K);
  const at = (l, z) => caveSP(C, s0 + mBulge(l), l, z);
  const T = [], B = [];
  for (let l = -w; l <= w; l += st) { T.push(at(l, mTop(H, l))); B.push(at(l, 0)); }
  const body = T.concat(B.slice().reverse());
  // the foot: a skirt of broken ice and old snow slumped off the face, fading into the run's snow
  { const A = [];
    for (let l = -w; l <= w; l += st) A.push(caveSP(C, s0 + mBulge(l) - 14 - 8 * hashf(Math.floor(l / 6), 3, 77) - 4 * Math.sin(l * 0.09), l, 0));
    const mb = B[B.length >> 1], ma = A[A.length >> 1], gs = x.createLinearGradient(0, mb[1] - 2, 0, ma[1]);
    gs.addColorStop(0, '#8cc4e4'); gs.addColorStop(0.45, '#cfe8f6'); gs.addColorStop(1, 'rgba(240,244,255,0)');
    cavePoly(x, B.concat(A.slice().reverse())); x.fillStyle = gs; x.fill(); }
  cavePoly(x, body);
  const m = T[T.length >> 1], g = x.createLinearGradient(0, m[1], 0, B[B.length >> 1][1]);
  g.addColorStop(0, '#c4ecfa'); g.addColorStop(0.25, '#7fbde0'); g.addColorStop(0.7, '#3f74b0'); g.addColorStop(1, '#2a4f8c');
  x.fillStyle = g; x.fill();
  x.save(); cavePoly(x, body); x.clip();
  for (let k = 0; k < 9; k++) { // old ice in bands that sag and pinch
    const z0 = H * (0.1 + k * 0.1);
    x.strokeStyle = k % 3 === 0 ? 'rgba(230,250,255,0.55)' : k % 3 === 1 ? 'rgba(30,60,120,0.45)' : 'rgba(150,210,240,0.5)'; x.lineWidth = k % 2 ? 1 : 2;
    x.beginPath(); let on = false;
    for (let l = -w; l <= w; l += 6) {
      if (hashf(Math.floor(l / 40), k, 19) < 0.25) { on = false; continue; }
      const q = at(l, z0 + 5 * Math.sin(l * 0.03 + k) + 3 * Math.sin(l * 0.11 + k * 2));
      on ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); on = true;
    }
    x.stroke();
  }
  x.lineWidth = 1;
  for (let j = 0; j < 26; j++) { // cracks, a bright edge beside each
    const l0 = -w + 2 * w * hashf(j, 1, 51); let l = l0, z = mTop(H, l0) - 2;
    const pts = [];
    while (z > H * (0.15 + 0.5 * hashf(j, 2, 51))) { pts.push(at(l, z)); l += (hashf(j, z | 0, 52) - 0.5) * 8; z -= 5 + hashf(j, z | 0, 53) * 6; }
    if (pts.length < 2) continue;
    x.strokeStyle = '#1d3a74'; x.beginPath(); pts.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke();
    x.strokeStyle = 'rgba(235,252,255,0.7)'; x.beginPath(); pts.forEach((q, k) => k ? x.lineTo(q[0] + 1, q[1]) : x.moveTo(q[0] + 1, q[1])); x.stroke();
  }
  x.restore();
  x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.beginPath(); T.forEach((q, k) => k ? x.lineTo(q[0], q[1] + 1) : x.moveTo(q[0], q[1] + 1)); x.stroke();
  x.fillStyle = '#f4f8ff';
  for (let l = -w; l < w; l += 11) if (hashf(Math.floor(l), 3, 47) < 0.4) { const q = at(l, mTop(H, l)); x.beginPath(); x.ellipse(q[0], q[1] + 2, 4 + hashf(l, 4, 47) * 5, 2.5, 0, 0, Math.PI * 2); x.fill(); }
  for (const D of DOORS) { // torn openings into the dark, teal deep inside, broken icicles off their lips
    const O = [];
    for (let l = D.c - D.w; l <= D.c + D.w; l += 2) O.push(at(l, doorZ(D, H, l)));
    cavePoly(x, O);
    const p0 = at(D.c, 0), p1 = at(D.c, H * D.h), gd = x.createLinearGradient(0, p0[1], 0, p1[1]);
    gd.addColorStop(0, '#1e4a78'); gd.addColorStop(0.35, '#0e1634'); gd.addColorStop(1, '#070a1e');
    x.fillStyle = gd; x.fill();
    x.globalAlpha = 0.55; x.drawImage(roomGlow('#30f0d8'), p0[0] - 26, p0[1] - 30, 52, 28); x.globalAlpha = 1;
    x.lineWidth = 2; x.strokeStyle = '#1a2c5c'; x.beginPath(); O.forEach((q, k) => k ? x.lineTo(q[0], q[1] + 2) : x.moveTo(q[0], q[1] + 2)); x.stroke();
    x.lineWidth = 1; x.strokeStyle = '#e8fbff'; x.beginPath(); O.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke();
    x.fillStyle = '#dff6ff';
    for (let l = D.c - D.w + 6; l < D.c + D.w - 6; l += 3) {
      if (hashf(l, D.k, 61) < 0.55) continue;
      const q = at(l, doorZ(D, H, l)), L = 3 + hashf(l, D.k, 62) * 10;
      x.beginPath(); x.moveTo(q[0] - 1.5, q[1]); x.lineTo(q[0] + 1.5, q[1]); x.lineTo(q[0] + (hashf(l, 1, 63) - 0.5) * 2, q[1] + L); x.fill();
    }
  }
  for (let j = 0; j < 70; j++) { // fallen blocks and drifts along the foot, clear of the openings
    const l = -w + 2 * w * hashf(j, 5, 71), d = -4 - hashf(j, 6, 71) * 22, r = 2 + hashf(j, 7, 71) * 6;
    if (DOORS.some(D => Math.abs(l - D.c) < D.w * 0.7)) continue;
    const q = caveSP(C, s0 + mBulge(l) + d, l, 0), cz = zLift(r * 0.9);
    x.fillStyle = hashf(j, 8, 71) < 0.5 ? '#9fd6ee' : '#d9f3ff';
    x.beginPath(); x.moveTo(q[0] - r, q[1]); x.lineTo(q[0] - r * 0.6, q[1] - cz); x.lineTo(q[0] + r * 0.5, q[1] - cz * 1.1); x.lineTo(q[0] + r, q[1]); x.closePath(); x.fill();
    x.fillStyle = '#ffffff'; x.fillRect(q[0] - r * 0.6, q[1] - cz - 1, r, 1);
  }
  x.fillStyle = '#eef4ff';
  for (let l = -w; l < w; l += 9) { if (DOORS.some(D => Math.abs(l - D.c) < D.w * 0.85)) continue; const q = at(l, 0); x.beginPath(); x.ellipse(q[0], q[1] + 1, 6 + hashf(l, 9, 72) * 6, 3, 0, Math.PI, 0); x.fill(); }
}
// the hole the rider sees the cave through: irregular, ahead of them, closing as the roof gives way to arches
function caveBubble(G, C, K) {
  const r = G.run.rider, ds = r.s - K.s0;
  if (ds < -40 || ds > K.roofEnd + 20) return null;
  const k = clamp((ds + 40) / 140, 0, 1) * clamp((K.roofEnd + 20 - ds) / 200, 0, 1);
  if (k <= 0) return null;
  const cx = scrX(G.rx, G.ry), cy = scrY(G.rx, G.ry) - zLift(G.rgz) - V.H * 0.17, rx = Math.min(V.W * 0.5, 170) * k, ry = Math.min(V.H * 0.33, 170) * k;
  const pts = [];
  for (let j = 0; j < 56; j++) { const t = j / 56 * Math.PI * 2, f = 1 + 0.07 * Math.sin(3 * t + 1) + 0.05 * Math.sin(7 * t) + 0.05 * (hashf(j, 3, 9) - 0.5); pts.push([cx + Math.cos(t) * rx * f, cy + Math.sin(t) * ry * f]); }
  return { pts, cx, cy };
}
function caveRoofDraw(ctx, G, K) {
  const C = G.C, r = G.run.rider;
  const parts = K.parts.filter(p => K.s0 + p[1] > r.s - 500 && K.s0 + p[0] < r.s + 1000);
  if (!parts.length) return;
  CV.rc = caveCanv(CV.rc); CV.mk = caveCanv(CV.mk); CV.tp = caveCanv(CV.tp);
  const x = CV.rc.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, V.W, V.H);
  // 1. the glacier's top over each piece, crevassed and drifted
  for (const [a, b, th, h, kind] of parts) {
    const L = [], R = [];
    // the snout bulges toward the camera by up to 26: start its roof there so no ground shows between face and roof
    for (let s = K.s0 + a - (kind === 'mouth' ? 28 : 0); s <= K.s0 + b + 0.1; s += 6) { const w = caveHw(C, s) + 420; L.push(caveSP(C, s, -w, h)); R.push(caveSP(C, s, w, h)); }
    cavePoly(x, L.concat(R.reverse()));
    const p = cavePat(x); p.setTransform(new DOMMatrix([1, 0, 0, 1, Math.round(scrX(0, 0)) % 192, Math.round(scrY(0, 0) - zLift(h)) % 192])); x.fillStyle = p; x.fill();
    x.lineWidth = 1;
    for (let s = Math.ceil((K.s0 + a) / 40) * 40; s < K.s0 + b - 10; s += 40) {
      if (hashf(s, 1, 31) < 0.45) continue;
      const w = caveHw(C, s), l0 = -w - 60 + hashf(s, 2, 31) * w, l1 = l0 + 60 + hashf(s, 3, 31) * w * 1.2;
      for (const [col, dy] of [['#7f7cc4', 0], ['#ffffff', -1]]) {
        x.strokeStyle = col; x.beginPath();
        for (let l = l0; l <= l1; l += 8) { const q = caveSP(C, s + Math.sin(l * 0.07 + s) * 6, l, h); l === l0 ? x.moveTo(q[0], q[1] + dy) : x.lineTo(q[0], q[1] + dy); }
        x.stroke();
      }
    }
  }
  // 2. glow through the ice: the meltwater lane and the wall lamps light the roof from below
  x.globalCompositeOperation = 'source-atop';
  const mid = (K.melt[0] + K.melt[1]) / 2;
  for (let s = Math.floor(r.s / 30) * 30 - 300; s < r.s + 900; s += 30) {
    if (s < K.s0 || s > K.s0 + K.roofEnd) continue;
    const q = caveSP(C, s, mid, K.h); x.globalAlpha = 0.16; x.drawImage(roomGlow('#30e0e8'), q[0] - 50, q[1] - 22, 100, 44);
    if (Math.round(s / 30) % 9 === 0) for (const sd of [-1, 1]) { const q2 = caveSP(C, s, sd * (caveHw(C, s) - 4), K.h); x.globalAlpha = 0.35; x.drawImage(roomGlow('#40e0f0'), q2[0] - 40, q2[1] - 18, 80, 36); }
  }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  // 3. faces toward the camera: the mouth, the downhill edge of each hole, the arches, the window
  for (const [a, b, th, h, kind] of parts) {
    if (kind === 'mouth') { caveMouth(x, C, K); continue; }
    const s = K.s0 + a, w = caveHw(C, s) + 420, n = 120, T = [], B = [];
    for (let j = 0; j <= n; j++) { const l = -w + 2 * w * j / n; T.push(caveSP(C, s, l, h)); B.push(caveSP(C, s, l, h - th)); }
    cavePoly(x, T.concat(B.slice().reverse()));
    const g = x.createLinearGradient(0, T[n >> 1][1], 0, B[n >> 1][1]);
    g.addColorStop(0, '#d8f4ff'); g.addColorStop(0.15, '#8ccbea'); g.addColorStop(1, '#3a6aa8');
    x.fillStyle = g; x.fill();
    x.globalAlpha = 0.35;
    for (let j = 0; j < n; j++) { if (hashf(j, a, 5) < 0.5) continue; x.strokeStyle = hashf(j, a, 6) < 0.5 ? '#ffffff' : '#2a4a88'; x.beginPath(); x.moveTo(T[j][0] + 2, T[j][1] + 2); x.lineTo(B[j][0] + 2, B[j][1] - 1); x.stroke(); }
    x.globalAlpha = 1;
    x.fillStyle = '#e8fbff';
    for (let j = 0; j < n; j++) { const L = 2 + hashf(j, a, 7) * (th > 30 ? 6 : 9); x.beginPath(); x.moveTo(B[j][0] - 2, B[j][1]); x.lineTo(B[j][0] + 2, B[j][1]); x.lineTo(B[j][0], B[j][1] + L); x.fill(); }
    if (kind === 'window') { x.strokeStyle = '#ffc890'; x.lineWidth = 2; x.beginPath(); T.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); x.lineWidth = 1; }
  }
  // 4. the cutaway: the rider sees down through the roof round them; its far rim shows the ice's thickness
  const bb = caveBubble(G, C, K);
  if (bb) {
    const m = CV.mk.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, V.W, V.H);
    const thp = zLift(K.h) - zLift(K.h - CAVE.faceTh);
    m.drawImage(CV.rc, 0, 0); m.drawImage(CV.rc, 0, thp);
    x.globalCompositeOperation = 'destination-out'; cavePoly(x, bb.pts); x.fill(); x.globalCompositeOperation = 'source-over';
    const t = CV.tp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, V.W, V.H);
    for (let j = 0; j < bb.pts.length; j++) {
      const p = bb.pts[j], q = bb.pts[(j + 1) % bb.pts.length]; if (p[1] > bb.cy + 4) continue;
      const g = t.createLinearGradient(0, p[1], 0, p[1] + thp);
      g.addColorStop(0, '#eaffff'); g.addColorStop(0.2, '#7ec2e6'); g.addColorStop(1, '#2c5898');
      t.fillStyle = g; t.beginPath(); t.moveTo(p[0], p[1]); t.lineTo(q[0], q[1]); t.lineTo(q[0], q[1] + thp); t.lineTo(p[0], p[1] + thp); t.closePath(); t.fill();
      t.fillStyle = '#e8fbff'; const L = 3 + hashf(j, 4, 1) * 9; t.beginPath(); t.moveTo(p[0] - 1.5, p[1] + thp); t.lineTo(p[0] + 1.5, p[1] + thp); t.lineTo(p[0], p[1] + thp + L); t.fill();
    }
    t.strokeStyle = '#ffffff'; t.lineWidth = 1; cavePoly(t, bb.pts); t.stroke();
    t.globalCompositeOperation = 'destination-in'; t.drawImage(CV.mk, 0, 0); t.globalCompositeOperation = 'source-over';
    x.drawImage(CV.tp, 0, 0);
  }
  ctx.drawImage(CV.rc, 0, 0);
}
// after the sprites (in the cave's own light): icicles glinting, falling and lying shattered on the meltwater
function caveDrips(ctx, G) {
  const C = G.C, K = caveAt(C, G.run.rider.s); if (!K) return;
  const t0 = G.run.t || 0;
  for (const q of K.dripAt) {
    if (Math.abs(q.s - G.run.rider.s) > 700) continue;
    const [st, k] = dripState(q, t0), g = caveSP(C, q.s, q.lat, 0);
    if (st === 1) {
      const rr = 14 - 8 * k;
      ctx.strokeStyle = (Math.floor(k * 10) & 1) ? '#ffffff' : '#40e8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(g[0], g[1], rr, rr * SQ, 0, 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
      ctx.fillStyle = 'rgba(20,40,90,' + (0.15 + 0.35 * k).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(g[0], g[1], 3 + 3 * k, (3 + 3 * k) * SQ, 0, 0, Math.PI * 2); ctx.fill();
    } else if (st === 2) {
      const z = K.h * (1 - k * k), p = caveSP(C, q.s, q.lat, z);
      ctx.fillStyle = 'rgba(20,40,90,0.5)'; ctx.beginPath(); ctx.ellipse(g[0], g[1], 6, 6 * SQ, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eafcff'; ctx.beginPath(); ctx.moveTo(p[0] - 3, p[1] - 16); ctx.lineTo(p[0] + 3, p[1] - 16); ctx.lineTo(p[0], p[1]); ctx.fill();
      ctx.strokeStyle = '#6ab8e0'; ctx.beginPath(); ctx.moveTo(p[0], p[1] - 16); ctx.lineTo(p[0], p[1] - 2); ctx.stroke();
    } else if (st === 3) {
      ctx.globalAlpha = 1 - k * k;
      for (let j = 0; j < 9; j++) { const a = hashf(q.ph * 10 | 0, j, 8) * 6.28, rd = 4 + hashf(q.ph * 10 | 0, j, 9) * 11 * Math.min(1, k * 4 + 0.3); const p = caveSP(C, q.s + Math.sin(a) * rd, q.lat + Math.cos(a) * rd, 0); ctx.fillStyle = j & 1 ? '#ffffff' : '#9ad8f0'; ctx.fillRect(p[0] - 1, p[1] - 1, 3, 2); }
      ctx.globalAlpha = 1;
    }
  }
}
// the light layer: meltwater glow under the roof, the skylight's warm pool, dusk coming in between the arches
function caveLights(lx, G, r) {
  const C = G.C, K = caveAt(C, r.s) || caveAt(C, r.s + 700); if (!K || K.look === false) return;
  const one = (s, lat, c, w, h, a) => { const q = caveSP(C, s, lat, 0); if (q[0] < -200 || q[0] > V.W + 200 || q[1] < -200 || q[1] > V.H + 200) return; lx.globalAlpha = a * LGAIN; lx.drawImage(roomGlow(c), q[0] - w / 2, q[1] - h / 2, w, h); };
  const mid = (K.melt[0] + K.melt[1]) / 2, A = K.arches.concat(K.window != null ? [K.window] : []);
  for (let s = Math.floor(r.s / 40) * 40 - 400; s < r.s + 900; s += 40) {
    const ds = s - K.s0; if (ds < 0 || ds > (K.window != null ? K.window : K.ds1) + 200) continue;
    if (ds < K.roofEnd && !K.sky.some(([a, b]) => ds > a - 20 && ds < b)) one(s, mid, '#30f0e0', 90, 50, 0.45);
    for (const [x0, x1] of K.sky) if (ds > x0 && ds < x1) one(s, 0, '#ff9c84', 320, 150, 0.34);
    if (ds > K.roofEnd + 40) { const k = clamp((ds - K.roofEnd) / Math.max(1, (K.window || ds) - K.roofEnd), 0, 1); for (const a of A) if (Math.abs(ds - a) > 30 && Math.abs(ds - a) < 130) for (const l of [-80, 80]) one(s, l, '#f0c8f8', 200, 120, 0.12 + 0.25 * k); }
  }
  lx.globalAlpha = 1;
}
// after the light: the roof (lit by the sky), shafts of sunset through the skylight, the meltwater's shimmer
function caveDraw(ctx, G, r) {
  const C = G.C, K = caveAt(C, r.s) || caveAt(C, r.s + 900) || caveAt(C, r.s - 500); if (!K || K.look === false) return;
  caveRoofDraw(ctx, G, K);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x0, x1] of K.sky) for (let s = K.s0 + x0 + 30; s < K.s0 + x1 - 20; s += 22) {
    if (Math.abs(s - r.s) > 900) continue;
    for (let l = -caveHw(C, s) + 30; l < caveHw(C, s) - 20; l += 52) {
      const top = caveSP(C, s, l, K.h), bot = caveSP(C, s - 30, l + 14, 0), g = ctx.createLinearGradient(0, top[1], 0, bot[1]);
      g.addColorStop(0, 'rgba(255,170,140,0.06)'); g.addColorStop(1, 'rgba(255,170,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(top[0] - 10, top[1]); ctx.lineTo(top[0] + 10, top[1]); ctx.lineTo(bot[0] + 14, bot[1]); ctx.lineTo(bot[0] - 14, bot[1]); ctx.fill();
    }
  }
  const t = G.time || 0, mid = (K.melt[0] + K.melt[1]) / 2, mw = K.melt[1] - K.melt[0];
  ctx.strokeStyle = 'rgba(120,255,240,0.35)'; ctx.lineWidth = 1;
  for (let s = Math.floor(r.s / 26) * 26 - 300; s < r.s + 700; s += 26) {
    const ds = s - K.s0; if (ds < 0 || ds > (K.sky.length ? K.sky[0][0] : K.roofEnd)) continue;
    const l = mid + (hashf(s, 2, 4) - 0.5) * mw * 0.8, o = ((t * 60 + hashf(s, 3, 4) * 40) % 40) - 20, a = caveSP(C, s + o, l, 0), b = caveSP(C, s + o + 10, l, 0);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}
