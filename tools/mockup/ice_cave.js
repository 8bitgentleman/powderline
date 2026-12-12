// Throwaway mock layer (not game code): Glasswing ice caves on the lab course lab_ice (49_lab.js).
// Draws what the engine can't yet: the glacier roof over the cave with a cutaway round the rider, the mouth's
// ice face with three doors, a skylight with a shaft of sunset light, the roof breaking into arches on the way
// out, the exit window, icicles that telegraph and drop on the meltwater lane, and glow through the ice.
// Spec comes from rooms.cave.cave. Use: node tools/pl.js shoot lab:ice --s 2000 --mock tools/mockup/ice_cave.js
(function () {
let GG = null;
const _tod = roomTod; roomTod = function (G, base) { GG = G; return _tod(G, base); };
const hw = (C, s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
const SP = (C, s, lat, z) => { const p = trackPoint(C, s, lat); return [scrX(p.x, p.y), scrY(p.x, p.y) - zLift(terrainSL(C, s, lat) + z)]; };
const cave = (C) => { const R = roomsOf(C); const q = R && R.find(q => q.cave); return q ? { s0: q.s0, ...q.cave } : null; };
const ROOF_TH = 16;
// roof pieces along the run: [ds0, ds1, faceThickness, height]
function roofParts(K) {
  const out = [], a0 = K.arches[0] - 80;
  let at = 0;
  for (const [x0, x1] of K.sky) { out.push([at, x0, at === 0 ? K.h : ROOF_TH, K.h]); at = x1; }
  out.push([at, a0, ROOF_TH + 6, K.h]);
  for (const a of K.arches) out.push([a - 24, a + 24, 26, K.h]);
  out.push([K.window - 30, K.window + 30, 40, K.h + 30]);
  return out;
}
let rc = null, mk = null, tp = null, pat = null;
function canv(c) { if (!c || c.width !== V.W || c.height !== V.H) { c = makeCanvas(V.W, V.H); } return c; }
function noisePat(ctx) {
  if (pat) return pat;
  const N = 192, cv = makeCanvas(N, N), x = cv.getContext('2d'), im = x.createImageData(N, N), T = Math.PI * 2 / N;
  for (let j = 0; j < N * N; j++) {
    const X = j % N, Y = (j / N) | 0, h = hashf(X, Y, 17), v = 0.5 + 0.22 * Math.sin(X * T * 3 + 2 * Math.sin(Y * T * 2)) * Math.sin(Y * T * 5 + 1) + 0.12 * Math.sin((X * 2 + Y * 7) * T);
    let c = v > 0.64 ? [242, 238, 251] : v < 0.36 ? [226, 220, 242] : [234, 229, 247];
    if (h < 0.04) c = [255, 255, 255]; if (h > 0.99) c = [200, 196, 232];
    im.data.set([c[0], c[1], c[2], 255], j * 4);
  }
  x.putImageData(im, 0, 0);
  return (pat = ctx.createPattern(cv, 'repeat'));
}
function poly(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) x.lineTo(pts[k][0], pts[k][1]); x.closePath(); }
// the rider's view into the cave: an irregular hole in the roof, ahead of the rider
function bubble(G, C, K) {
  const r = G.run.rider, ds = r.s - K.s0;
  if (ds < -40 || ds > K.arches[0] - 60) return null;
  const k = clamp((ds + 40) / 140, 0, 1) * clamp((K.arches[0] - 60 - ds) / 200, 0, 1);
  const cx = scrX(G.rx, G.ry), cy = scrY(G.rx, G.ry) - zLift(G.rgz) - V.H * 0.17, rx = Math.min(V.W * 0.5, 170) * k, ry = Math.min(V.H * 0.33, 170) * k;
  const pts = [];
  for (let j = 0; j < 56; j++) { const t = j / 56 * Math.PI * 2, f = 1 + 0.07 * Math.sin(3 * t + 1) + 0.05 * Math.sin(7 * t) + 0.05 * (hashf(j, 3, 9) - 0.5); pts.push([cx + Math.cos(t) * rx * f, cy + Math.sin(t) * ry * f]); }
  return { pts, cx, cy, rx, ry };
}
// the mouth: a ragged glacier snout, not a wall. Serac teeth along the top, banded old ice, cracks, a face that
// bulges in and out, three torn openings of different sizes, ice rubble and drifts at its foot
const DOORS = [{ c: -118, w: 50, h: 0.52, k: 3 }, { c: 4, w: 40, h: 0.8, k: 7 }, { c: 116, w: 46, h: 0.46, k: 11 }];
const mBulge = (l) => 12 * Math.sin(l * 0.021 + 1) + 7 * Math.sin(l * 0.067 + 4) + 4 * (hashf(Math.floor(l / 13), 2, 43) - 0.5);
const mTop = (H, l) => H + 4 + 9 * Math.sin(l * 0.043) + 6 * Math.sin(l * 0.17 + 2) + Math.max(0, hashf(Math.floor(l / 7), 1, 41) - 0.55) * 46;
function doorZ(D, H, l) { // the opening's height at l (0 outside it): torn, lopsided, never a clean arch
  const t = (l - D.c + D.w) / (2 * D.w); if (t <= 0 || t >= 1) return 0;
  const lop = Math.pow(t, 0.8 + 0.5 * (hashf(D.k, 1, 3) - 0.5));
  return H * D.h * Math.pow(Math.sin(Math.PI * lop), 0.55) * (1 + 0.16 * Math.sin(l * 0.31 + D.k) + 0.14 * (hashf(Math.floor(l / 4), D.k, 7) - 0.5));
}
function drawMouth(x, C, K) {
  const s0 = K.s0, H = K.h, w = hw(C, s0) + 420, st = 3;
  const at = (l, z) => SP(C, s0 + mBulge(l), l, z);
  const T = [], B = [];
  for (let l = -w; l <= w; l += st) { T.push(at(l, mTop(H, l))); B.push(at(l, 0)); }
  // the body of the face, deep blue at the foot
  poly(x, T.concat(B.slice().reverse()));
  const m = T[T.length >> 1], g = x.createLinearGradient(0, m[1], 0, B[B.length >> 1][1]);
  g.addColorStop(0, '#c4ecfa'); g.addColorStop(0.25, '#7fbde0'); g.addColorStop(0.7, '#3f74b0'); g.addColorStop(1, '#2a4f8c');
  x.fillStyle = g; x.fill();
  x.save(); poly(x, T.concat(B.slice().reverse())); x.clip();
  // old ice in bands that sag and pinch, some lighter, some dirty blue
  for (let k = 0; k < 9; k++) {
    const z0 = H * (0.1 + k * 0.1);
    x.strokeStyle = k % 3 === 0 ? 'rgba(230,250,255,0.55)' : k % 3 === 1 ? 'rgba(30,60,120,0.45)' : 'rgba(150,210,240,0.5)'; x.lineWidth = k % 2 ? 1 : 2;
    x.beginPath(); let on = false;
    for (let l = -w; l <= w; l += 6) {
      const gap = hashf(Math.floor(l / 40), k, 19) < 0.25;
      const q = at(l, z0 + 5 * Math.sin(l * 0.03 + k) + 3 * Math.sin(l * 0.11 + k * 2));
      if (gap) { on = false; continue; } on ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); on = true;
    }
    x.stroke();
  }
  // cracks: dark jagged lines down the face, a bright edge beside each
  for (let j = 0; j < 26; j++) {
    const l0 = -w + 2 * w * hashf(j, 1, 51); let l = l0, z = mTop(H, l0) - 2;
    const pts = [];
    while (z > H * (0.15 + 0.5 * hashf(j, 2, 51))) { pts.push(at(l, z)); l += (hashf(j, z | 0, 52) - 0.5) * 8; z -= 5 + hashf(j, z | 0, 53) * 6; }
    if (pts.length < 2) continue;
    x.strokeStyle = '#1d3a74'; x.lineWidth = 1; x.beginPath(); pts.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke();
    x.strokeStyle = 'rgba(235,252,255,0.7)'; x.beginPath(); pts.forEach((q, k) => k ? x.lineTo(q[0] + 1, q[1]) : x.moveTo(q[0] + 1, q[1])); x.stroke();
  }
  x.restore();
  // snow lying on the serac teeth
  x.strokeStyle = '#ffffff'; x.lineWidth = 2; x.beginPath(); T.forEach((q, k) => k ? x.lineTo(q[0], q[1] + 1) : x.moveTo(q[0], q[1] + 1)); x.stroke();
  x.fillStyle = '#f4f8ff';
  for (let l = -w; l < w; l += 11) if (hashf(Math.floor(l), 3, 47) < 0.4) { const q = at(l, mTop(H, l)); x.beginPath(); x.ellipse(q[0], q[1] + 2, 4 + hashf(l, 4, 47) * 5, 2.5, 0, 0, Math.PI * 2); x.fill(); }
  // the openings: torn holes into the dark, glowing teal deep in, broken icicles off their lips
  for (const D of DOORS) {
    const O = [];
    for (let l = D.c - D.w; l <= D.c + D.w; l += 2) O.push(at(l, doorZ(D, H, l)));
    poly(x, O);
    const p0 = at(D.c, 0), p1 = at(D.c, H * D.h), gd = x.createLinearGradient(0, p0[1], 0, p1[1]);
    gd.addColorStop(0, '#1e4a78'); gd.addColorStop(0.35, '#0e1634'); gd.addColorStop(1, '#070a1e');
    x.fillStyle = gd; x.fill();
    x.globalAlpha = 0.55; x.drawImage(roomGlow('#30f0d8'), p0[0] - 26, p0[1] - 30, 52, 28); x.globalAlpha = 1;
    // a ragged lip: bright where light catches it, a dark inner shadow under it
    x.strokeStyle = '#1a2c5c'; x.lineWidth = 2; x.beginPath(); O.forEach((q, k) => k ? x.lineTo(q[0], q[1] + 2) : x.moveTo(q[0], q[1] + 2)); x.stroke();
    x.strokeStyle = '#e8fbff'; x.lineWidth = 1; x.beginPath(); O.forEach((q, k) => k ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke();
    x.fillStyle = '#dff6ff';
    for (let l = D.c - D.w + 6; l < D.c + D.w - 6; l += 3) {
      if (hashf(l, D.k, 61) < 0.55) continue;
      const q = at(l, doorZ(D, H, l)), L = 3 + hashf(l, D.k, 62) * 10;
      x.beginPath(); x.moveTo(q[0] - 1.5, q[1]); x.lineTo(q[0] + 1.5, q[1]); x.lineTo(q[0] + (hashf(l, 1, 63) - 0.5) * 2, q[1] + L); x.fill();
    }
  }
  // fallen blocks and drifts along the foot
  for (let j = 0; j < 70; j++) {
    const l = -w + 2 * w * hashf(j, 5, 71), d = -4 - hashf(j, 6, 71) * 22, r = 2 + hashf(j, 7, 71) * 6;
    if (DOORS.some(D => Math.abs(l - D.c) < D.w * 0.55)) continue;
    const q = SP(C, s0 + mBulge(l) + d, l, 0), cz = zLift(r * 0.9);
    x.fillStyle = hashf(j, 8, 71) < 0.5 ? '#9fd6ee' : '#d9f3ff';
    x.beginPath(); x.moveTo(q[0] - r, q[1]); x.lineTo(q[0] - r * 0.6, q[1] - cz); x.lineTo(q[0] + r * 0.5, q[1] - cz * 1.1); x.lineTo(q[0] + r, q[1]); x.closePath(); x.fill();
    x.fillStyle = '#ffffff'; x.fillRect(q[0] - r * 0.6, q[1] - cz - 1, r, 1);
  }
  x.fillStyle = '#eef4ff';
  for (let l = -w; l < w; l += 9) { if (DOORS.some(D => Math.abs(l - D.c) < D.w * 0.8)) continue; const q = at(l, 0); x.beginPath(); x.ellipse(q[0], q[1] + 1, 6 + hashf(l, 9, 72) * 6, 3, 0, Math.PI, 0); x.fill(); }
}
function drawRoof(ctx, G) {
  const C = G.C, K = cave(C); if (!K) return;
  const r = G.run.rider;
  rc = canv(rc); mk = canv(mk); tp = canv(tp);
  const x = rc.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, V.W, V.H);
  const parts = roofParts(K).filter(p => K.s0 + p[1] > r.s - 500 && K.s0 + p[0] < r.s + 1000);
  if (!parts.length) return;
  const H = K.h;
  // 1. roof tops: the glacier seen from above, lit by the low sun
  for (const [a, b, th, h] of parts) {
    const L = [], R = [];
    for (let s = K.s0 + a; s <= K.s0 + b + 0.1; s += 6) { const w = hw(C, s) + 420; L.push(SP(C, s, -w, h)); R.push(SP(C, s, w, h)); }
    poly(x, L.concat(R.reverse()));
    const p = noisePat(x); p.setTransform(new DOMMatrix([1, 0, 0, 1, Math.round(scrX(0, 0)) % 192, Math.round(scrY(0, 0) - zLift(H)) % 192])); x.fillStyle = p; x.fill();
    // crevasses and wind drifts across the roof
    x.lineWidth = 1;
    for (let s = Math.ceil((K.s0 + a) / 40) * 40; s < K.s0 + b - 10; s += 40) {
      if (hashf(s, 1, 31) < 0.45) continue;
      const w = hw(C, s), l0 = -w - 60 + hashf(s, 2, 31) * w, l1 = l0 + 60 + hashf(s, 3, 31) * w * 1.2;
      x.strokeStyle = '#7f7cc4'; x.beginPath();
      for (let l = l0; l <= l1; l += 8) { const q = SP(C, s + Math.sin(l * 0.07 + s) * 6, l, h); l === l0 ? x.moveTo(q[0], q[1]) : x.lineTo(q[0], q[1]); }
      x.stroke();
      x.strokeStyle = '#ffffff'; x.beginPath();
      for (let l = l0; l <= l1; l += 8) { const q = SP(C, s + Math.sin(l * 0.07 + s) * 6, l, h); l === l0 ? x.moveTo(q[0], q[1] - 1) : x.lineTo(q[0], q[1] - 1); }
      x.stroke();
    }
  }
  // 2. glow through the ice: the meltwater lane and the wall lamps light the roof from below
  x.globalCompositeOperation = 'source-atop';
  for (let s = Math.floor(r.s / 30) * 30 - 300; s < r.s + 900; s += 30) {
    if (s < K.s0 || s > K.s0 + K.arches[0]) continue;
    const q = SP(C, s, 0, H); x.globalAlpha = 0.16; x.drawImage(roomGlow('#30e0e8'), q[0] - 50, q[1] - 22, 100, 44);
    if (Math.round(s / 30) % 9 === 0) for (const sd of [-1, 1]) { const q2 = SP(C, s, sd * (hw(C, s) - 4), H); x.globalAlpha = 0.35; x.drawImage(roomGlow('#40e0f0'), q2[0] - 40, q2[1] - 18, 80, 36); }
  }
  x.globalAlpha = 1;
  // 3. faces looking at the camera: the mouth (full height, three doors), the downhill edge of each hole, the arches
  x.globalCompositeOperation = 'source-over';
  for (const [a, b, th, h] of parts) {
    if (a === 0) { drawMouth(x, C, K); continue; }
    const s = K.s0 + a, w = hw(C, s) + 420, n = 120, T = [], B = [];
    for (let j = 0; j <= n; j++) { const l = -w + 2 * w * j / n; T.push(SP(C, s, l, h)); B.push(SP(C, s, l, h - th)); }
    poly(x, T.concat(B.slice().reverse()));
    const g = x.createLinearGradient(0, T[n >> 1][1], 0, B[n >> 1][1]);
    g.addColorStop(0, '#d8f4ff'); g.addColorStop(0.15, '#8ccbea'); g.addColorStop(1, '#3a6aa8');
    x.fillStyle = g; x.fill();
    // vertical streaks in the ice
    x.globalAlpha = 0.35;
    for (let j = 0; j < n; j++) { if (hashf(j, a, 5) < 0.5) continue; x.strokeStyle = hashf(j, a, 6) < 0.5 ? '#ffffff' : '#2a4a88'; x.beginPath(); x.moveTo(T[j][0] + 2, T[j][1] + 2); x.lineTo(B[j][0] + 2, B[j][1] - 1); x.stroke(); }
    x.globalAlpha = 1;
    // icicles off the face's lower edge
    x.fillStyle = '#e8fbff';
    for (let j = 0; j < n; j++) { const L = 2 + hashf(j, a, 7) * (th > 30 ? 6 : 9); x.beginPath(); x.moveTo(B[j][0] - 2, B[j][1]); x.lineTo(B[j][0] + 2, B[j][1]); x.lineTo(B[j][0], B[j][1] + L); x.fill(); }
    // the exit window glows gold on its rim: the sunset beyond
    if (a === K.window - 30) { x.strokeStyle = '#ffc890'; x.lineWidth = 2; x.beginPath(); x.moveTo(T[0][0], T[0][1]); for (const q of T) x.lineTo(q[0], q[1]); x.stroke(); x.lineWidth = 1; }
  }
  // 4. the cutaway: the rider sees down through the roof round them; the cut edge shows the ice's thickness
  const bb = bubble(G, C, K);
  if (bb) {
    const m = mk.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, V.W, V.H);
    const thp = zLift(H) - zLift(H - ROOF_TH);
    m.drawImage(rc, 0, 0); m.drawImage(rc, 0, thp);
    x.globalCompositeOperation = 'destination-out'; poly(x, bb.pts); x.fill(); x.globalCompositeOperation = 'source-over';
    const t = tp.getContext('2d'); t.setTransform(1, 0, 0, 1, 0, 0); t.clearRect(0, 0, V.W, V.H);
    // the far side of the hole faces the camera: a band of blue ice from the rim down, icicles off it
    t.lineCap = 'round';
    for (let j = 0; j < bb.pts.length; j++) {
      const p = bb.pts[j], q = bb.pts[(j + 1) % bb.pts.length]; if (p[1] > bb.cy + 4) continue;
      const g = t.createLinearGradient(0, p[1], 0, p[1] + thp);
      g.addColorStop(0, '#eaffff'); g.addColorStop(0.2, '#7ec2e6'); g.addColorStop(1, '#2c5898');
      t.fillStyle = g; t.beginPath(); t.moveTo(p[0], p[1]); t.lineTo(q[0], q[1]); t.lineTo(q[0], q[1] + thp); t.lineTo(p[0], p[1] + thp); t.closePath(); t.fill();
      t.fillStyle = '#e8fbff'; const L = 3 + hashf(j, 4, 1) * 9; t.beginPath(); t.moveTo(p[0] - 1.5, p[1] + thp); t.lineTo(p[0] + 1.5, p[1] + thp); t.lineTo(p[0], p[1] + thp + L); t.fill();
    }
    t.strokeStyle = '#ffffff'; t.lineWidth = 1; poly(t, bb.pts); t.stroke();
    t.globalCompositeOperation = 'destination-in'; t.drawImage(mk, 0, 0); t.globalCompositeOperation = 'source-over';
    x.drawImage(tp, 0, 0);
  }
  ctx.drawImage(rc, 0, 0);
}
// interior, before the light: icicles that telegraph and drop on the meltwater lane
function drawDrips(ctx, G) {
  const C = G.C, K = cave(C); if (!K) return;
  const t0 = G.run.t || G.time || 0;
  K.drips.forEach((d, i) => {
    const s = K.s0 + d, lat = (hashf(i, 5, 2) - 0.5) * 50, per = 2.6, t = ((t0 + i * 0.83) % per + per) % per;
    if (Math.abs(s - G.run.rider.s) > 700) return;
    const g = SP(C, s, lat, 0);
    if (t < 1.3) { // a glint on the roof and a ring on the ice: it's coming
      const k = t / 1.3, rr = 14 - 8 * k;
      ctx.strokeStyle = (Math.floor(t * 8) & 1) ? '#ffffff' : '#40e8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(g[0], g[1], rr, rr * SQ, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(20,40,90,' + (0.15 + 0.35 * k).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(g[0], g[1], 3 + 3 * k, (3 + 3 * k) * SQ, 0, 0, Math.PI * 2); ctx.fill();
    } else if (t < 1.65) { // falling
      const u = (t - 1.3) / 0.35, z = K.h * (1 - u * u), q = SP(C, s, lat, z);
      ctx.fillStyle = 'rgba(20,40,90,0.5)'; ctx.beginPath(); ctx.ellipse(g[0], g[1], 6, 6 * SQ, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eafcff'; ctx.beginPath(); ctx.moveTo(q[0] - 3, q[1] - 16); ctx.lineTo(q[0] + 3, q[1] - 16); ctx.lineTo(q[0], q[1]); ctx.fill();
      ctx.strokeStyle = '#6ab8e0'; ctx.beginPath(); ctx.moveTo(q[0], q[1] - 16); ctx.lineTo(q[0], q[1] - 2); ctx.stroke();
    } else { // shattered: shards on the lane for a moment (solid in the real build)
      const k = (t - 1.65) / (per - 1.65);
      ctx.globalAlpha = 1 - k * k;
      for (let j = 0; j < 9; j++) { const a = hashf(i, j, 8) * 6.28, rd = 4 + hashf(i, j, 9) * 11 * Math.min(1, k * 4 + 0.3); const q = SP(C, s + Math.sin(a) * rd, lat + Math.cos(a) * rd, 0); ctx.fillStyle = j & 1 ? '#ffffff' : '#9ad8f0'; ctx.fillRect(q[0] - 1, q[1] - 1, 3, 2); }
      ctx.globalAlpha = 1;
    }
  });
}
const _dp = drawParticles; drawParticles = function (ctx) { _dp(ctx); if (GG) drawDrips(ctx, GG); };
// light layer: the skylight's pool, the meltwater glow, dusk light coming in between the arches
const _rl = roomLights; roomLights = function (lx, G, r) {
  _rl(lx, G, r);
  const C = G.C, K = cave(C); if (!K) return;
  const one = (s, lat, c, w, h, a) => { const q = SP(C, s, lat, 0); if (q[0] < -200 || q[0] > V.W + 200 || q[1] < -200 || q[1] > V.H + 200) return; lx.globalAlpha = a; lx.drawImage(roomGlow(c), q[0] - w / 2, q[1] - h / 2, w, h); };
  for (let s = Math.floor(r.s / 40) * 40 - 400; s < r.s + 900; s += 40) {
    const ds = s - K.s0; if (ds < 0 || ds > K.window + 200) continue;
    if (ds < K.sky[0][0] - 20) one(s, 0, '#30f0e0', 90, 50, 0.45);
    for (const [x0, x1] of K.sky) if (ds > x0 && ds < x1) one(s, 0, '#ff9c84', 320, 150, 0.34);
    if (ds > K.arches[0] - 40) { const k = clamp((ds - K.arches[0] + 40) / (K.window - K.arches[0]), 0, 1); for (const a of K.arches.concat([K.window])) if (Math.abs(ds - a) > 30 && Math.abs(ds - a) < 130) { for (const l of [-80, 80]) one(s, l, '#f0c8f8', 200, 120, 0.12 + 0.25 * k); } }
  }
  lx.globalAlpha = 1;
};
// after the light: the roof (lit by the sun, not the cave), then shafts of sunset light through the skylight
const _rb = roomBloom; roomBloom = function (ctx, G, r) {
  _rb(ctx, G, r);
  const C = G.C, K = cave(C); if (!K) return;
  drawRoof(ctx, G);
  ctx.globalCompositeOperation = 'lighter';
  for (const [x0, x1] of K.sky) for (let s = K.s0 + x0 + 30; s < K.s0 + x1 - 20; s += 22) {
    if (Math.abs(s - r.s) > 900) continue;
    for (let l = -hw(C, s) + 30; l < hw(C, s) - 20; l += 34) {
      const top = SP(C, s, l, K.h), bot = SP(C, s - 30, l + 14, 0), g = ctx.createLinearGradient(0, top[1], 0, bot[1]);
      g.addColorStop(0, 'rgba(255,170,140,0.06)'); g.addColorStop(1, 'rgba(255,190,150,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(top[0] - 10, top[1]); ctx.lineTo(top[0] + 10, top[1]); ctx.lineTo(bot[0] + 14, bot[1]); ctx.lineTo(bot[0] - 14, bot[1]); ctx.fill();
    }
  }
  // meltwater shimmer along the lane
  const t = G.time || 0;
  ctx.strokeStyle = 'rgba(120,255,240,0.35)'; ctx.lineWidth = 1;
  for (let s = Math.floor(r.s / 26) * 26 - 300; s < r.s + 700; s += 26) {
    const ds = s - K.s0; if (ds < 0 || ds > K.sky[0][0]) continue;
    const l = (hashf(s, 2, 4) - 0.5) * 60, o = ((t * 60 + hashf(s, 3, 4) * 40) % 40) - 20, a = SP(C, s + o, l, 0), b = SP(C, s + o + 10, l, 0);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
};
})();
