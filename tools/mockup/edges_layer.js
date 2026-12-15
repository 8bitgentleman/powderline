// Throwaway mock layer for docs/engine_ideas.md (not game code): four rooms that live at an engine edge.
// Used by `node tools/pl.js shoot <course> --script '...' --mock tools/mockup/edges_layer.js --mockdata <json>`,
// where the json sets SHOT.idea = 'bowl' | 'braid' | 'whiteout' | 'gap' and that idea's numbers.
// It wraps cueSurface / cueOverlay (ground paint) and renderFrame (screen overlay). The sim is untouched, so the
// rider's physics in a shot are the stock ones: these are pictures of the idea, not the idea working.
(function () {
const SH = window.SHOT, I = SH.idea;
const _surf = cueSurface, _over = cueOverlay, _frame = renderFrame;
const mix = (rgb, c, a) => { rgb[0] += (c[0] - rgb[0]) * a; rgb[1] += (c[1] - rgb[1]) * a; rgb[2] += (c[2] - rgb[2]) * a; };
const BLUE = [64, 140, 230], DEEP = [38, 84, 170], RED = [232, 52, 60], LEMON = [255, 210, 63], CYAN = [40, 196, 255];

// ---------- 1. bowl: the base slope drawn, so a climb reads as a climb ----------
// height of the base slope down the run (descending), from the grade: h(s) = -sum(gr * STEP)
let H = null;
function baseH(C) {
  if (H && H.C === C) return H;
  const h = new Float32Array(C.n); for (let i = 1; i < C.n; i++) h[i] = h[i - 1] - C.gr[i] * STEP;
  const B = SH.bowl, i0 = Math.round(B.s0 / STEP), i1 = Math.round(B.s1 / STEP);
  let lo = 1e9; for (let i = i0; i <= i1; i++) lo = Math.min(lo, h[i]);
  return (H = { C, h, lo, top: Math.max(h[i0] , h[i1]) - lo, i0, i1 });
}
if (I === 'bowl') {
  // dig the basin for real: the run between the rims sinks below the chord joining them, so the climb out is a face
  // that looks at the camera and the drop-in hides the floor until you are over its lip
  const _bake = bakeTerrain;
  bakeTerrain = function (C) {
    _bake(C);
    H = null; const B = baseH(C), K = SH.bowl.k || 0.6;
    for (let i = B.i0; i <= B.i1; i++) { const t = (i - B.i0) / (B.i1 - B.i0); C.gz[i] += K * (B.h[i] - (B.h[B.i0] + (B.h[B.i1] - B.h[B.i0]) * t)); }
  };
  cueSurface = function (C, s, lat, i, n1, n2, seed) {
    const rgb = _surf(C, s, lat, i, n1, n2, seed), B = baseH(C);
    if (i < B.i0 || i > B.i1) return rgb;
    const d = clamp((B.h[i] - B.lo) / B.top, 0, 1); // 0 at the bottom, 1 at the rims
    const fade = clamp(Math.min(i - B.i0, B.i1 - i) / 40, 0, 1);
    // the bowl floor sits in its own shade, the rims catch the light
    mix(rgb, [150, 178, 222], (1 - d) * 0.55 * fade);
    // contour rungs across the run, every 5 units of height: they bunch where it is steep and spread on the flat
    if (B.rim == null) { B.rim = -1; let seenUp = false; for (let k = B.i0; k <= B.i1; k++) { if (C.gr[k] < 0) seenUp = true; else if (seenUp) { B.rim = k * STEP; break; } } }
    // the rim: a lemon lip line, where a fast rider leaves the bowl with air to spare
    if (B.rim > 0 && Math.abs(s - B.rim) < 3) { mix(rgb, LEMON, 0.95); return rgb; }
    const ph = ((B.h[i] - B.lo) / 5) % 1, up = C.gr[i] < 0;
    if (Math.abs(ph - 0.5) < 0.05 + 0.04 * n1) mix(rgb, up ? DEEP : BLUE, 0.5 * fade);
    // the climb: a pipe-style seam down the middle and up-chevrons every 40 units toward the rim
    if (up) {
      const u = ((s % 44) + 44) % 44 - 22, v = lat;
      const w = cueChev(u, v, 26, 0.9, 4);
      if (w >= 0 && Math.abs(lat) < 70) mix(rgb, DEEP, 0.55 * fade);
    }
    return rgb;
  };
}

// ---------- 2. braid: three surfaces side by side ----------
if (I === 'braid') {
  const B = SH.braid; // { s0, s1, cuts: [l0, l1] } left of l0 ice, right of l1 powder
  cueSurface = function (C, s, lat, i, n1, n2, seed) {
    const rgb = _surf(C, s, lat, i, n1, n2, seed);
    if (s < B.s0 || s > B.s1) return rgb;
    const e = clamp(Math.min(s - B.s0, B.s1 - s) / 120, 0, 1), [l0, l1] = B.cuts;
    const wob = vnoise(s * 0.01, 1, seed + 5) * 10 - 5;
    if (lat < l0 + wob) {
      // ice: glare, long streaks down the run, scratches
      const st = vnoise(s * 0.008, lat * 0.3, seed + 3), sc = vnoise(s * 0.05, lat * 1.3, seed + 9);
      mix(rgb, [178 + st * 40, 212 + st * 26, 240 + st * 12], e);
      if (sc > 0.86) mix(rgb, [250, 254, 255], 0.7 * e);
      if (((lat + 400) % 17) < 1 && st > 0.5) mix(rgb, [140, 190, 230], 0.5 * e);
    } else if (lat > l1 + wob) {
      // powder: brighter, soft pillows with blue-grey undersides, a deep trough line
      const p = vnoise(s * 0.03, lat * 0.05, seed + 11), q = vnoise(s * 0.03 + 0.4, lat * 0.05, seed + 11);
      mix(rgb, [252, 253, 255], e);
      if (q - p > 0.07) mix(rgb, [196, 210, 236], 0.55 * e);
      else if (p - q > 0.07) mix(rgb, [255, 255, 255], e);
    }
    // the dividers: a low snow ridge (lit edge, shadow edge) with a dashed cyan seam
    for (const L of [l0, l1]) {
      const d = lat - (L + wob);
      if (Math.abs(d) < 5) {
        mix(rgb, d < 0 ? [255, 255, 255] : [168, 186, 214], 0.8 * e);
        if (Math.abs(d) < 1 && (s % 30) < 18) mix(rgb, CYAN, 0.8 * e);
      }
    }
    return rgb;
  };
}

// ---------- 4. gap: a landing deck painted on the arm you jump to ----------
if (I === 'gap') {
  const G2 = SH.gap; // { kickS, landS, landLen, halfW }
  cueOverlay = function (C, s, lat, i, rgb, n1) {
    _over(C, s, lat, i, rgb, n1);
    const u = s - G2.landS;
    if (u < -10 || u > G2.landLen || Math.abs(lat) > G2.halfW) return;
    const edge = Math.abs(lat) > G2.halfW - 4 || u < -6 || u > G2.landLen - 4;
    if (edge) { mix(rgb, ((Math.floor(s / 8) + Math.floor(lat / 8)) & 1) ? LEMON : [40, 34, 44], 0.95); return; }
    const ph = ((u % 40) + 40) % 40;
    if (cueChev(ph - 30, lat, G2.halfW - 14, 0.8, 7) >= 0) mix(rgb, RED, 0.9);
  };
}

// ---------- screen layer ----------
renderFrame = function (G, dt) {
  _frame(G, dt);
  const ctx = V.ctx, W = V.W, Hh = V.H, C = G.C, r = G.run.rider;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (I === 'whiteout') whiteout(ctx, G, W, Hh);
  if (I === 'gap') gapArc(ctx, G);
};

// ---------- 3. whiteout: the run ahead fades out; only lit markers punch through ----------
function whiteout(ctx, G, W, Hh) {
  const C = G.C, r = G.run.rider, WO = SH.whiteout;
  const rx = scrX(r.x, r.y), ry = scrY(r.x, r.y);
  // a white veil, clear round the rider and thick ahead: you see ~WO.clear world units
  const g = ctx.createRadialGradient(rx, ry - 30, WO.clear * 0.35, rx, ry - 30, WO.clear * 1.25);
  g.addColorStop(0, 'rgba(236,242,250,0)'); g.addColorStop(0.55, 'rgba(236,242,250,0.78)'); g.addColorStop(1, 'rgba(240,245,252,0.96)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
  // blowing snow: whole-pixel streaks across the screen
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 160; k++) { const x = rnd() * W | 0, y = rnd() * Hh | 0, l = 3 + rnd() * 9 | 0; ctx.fillStyle = 'rgba(255,255,255,' + (0.5 + rnd() * 0.5).toFixed(2) + ')'; ctx.fillRect(x, y, l, 1); }
  // markers that punch through: lamp-topped poles along the safe line, brighter the nearer; red where the run drops
  const s0 = r.s - 60;
  for (let s = Math.ceil(s0 / WO.step) * WO.step; s < r.s + WO.far; s += WO.step) {
    for (const side of [-1, 1]) {
      const i = clamp(Math.round(s / STEP), 0, C.n - 1), P = trackPoint(C, s, side * (C.hw[i] - 12));
      const x = Math.round(scrX(P.x, P.y)), y0 = Math.round(scrY(P.x, P.y));
      const near = clamp(1 - (s - r.s) / WO.far, 0.15, 1);
      const hot = WO.danger && s > WO.danger[0] && s < WO.danger[1];
      const col = hot ? [255, 70, 60] : [255, 176, 60];
      const gl = ctx.createRadialGradient(x, y0 - 14, 0, x, y0 - 14, 10 + 6 * near);
      gl.addColorStop(0, 'rgba(' + col + ',' + (0.55 * near).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = gl; ctx.fillRect(x - 18, y0 - 32, 36, 36);
      ctx.fillStyle = 'rgba(40,36,48,' + (0.25 + 0.6 * near).toFixed(2) + ')'; ctx.fillRect(x, y0 - 12, 2, 12);
      ctx.fillStyle = 'rgb(' + col + ')'; ctx.fillRect(x - 1, y0 - 16, 4, 4);
      ctx.fillStyle = 'rgba(255,255,230,0.9)'; ctx.fillRect(x, y0 - 15, 2, 2);
    }
  }
  // rivals' tail lights ahead: something to follow
  for (const d of (WO.rivals || [])) {
    const P = trackPoint(C, r.s + d[0], d[1]), x = Math.round(scrX(P.x, P.y)), y = Math.round(scrY(P.x, P.y));
    const gl = ctx.createRadialGradient(x, y - 4, 0, x, y - 4, 12);
    gl.addColorStop(0, 'rgba(255,61,127,0.7)'); gl.addColorStop(1, 'rgba(255,61,127,0)');
    ctx.fillStyle = gl; ctx.fillRect(x - 14, y - 18, 28, 28); ctx.fillStyle = '#ff3d7f'; ctx.fillRect(x - 2, y - 5, 4, 3);
  }
}

// ---------- 4. gap: the flight line, shown as a row of tall flag poles under it and the shadow on the snow ----------
function gapArc(ctx, G) {
  const C = G.C, G2 = SH.gap;
  const A = trackPoint(C, G2.kickS + 30, 0), B = trackPoint(C, G2.landS + G2.landLen * 0.4, 0);
  const n = 26;
  for (let k = 1; k < n; k++) {
    const t = k / n, x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t, z = 4 * G2.peak * t * (1 - t) + 10 * (1 - t);
    const sx = Math.round(scrX(x, y)), sy = Math.round(scrY(x, y));
    // ground shadow dashes
    if (k % 2) { ctx.fillStyle = 'rgba(60,70,110,0.45)'; ctx.fillRect(sx - 2, sy - 1, 4, 2); }
    // the flight line in the air: signal red dashes
    const ay = Math.round(sy - zLift(z));
    ctx.fillStyle = '#e8343c'; ctx.fillRect(sx - 1, ay - 1, 3, 3);
  }
}
})();
