// ==== 58_cues.js ====
// Terrain readability cues: paint on the snow that says what a surface does before you reach it.
// The colour rules match the props: tangerine + ink marks solid things you must avoid; the cues
// below are all things you ride, so they use the rideable colours plus one warm signal red for air.
//   signal red chevrons   kickers (on the ramp; big airs also get run-in arrows on the snow)
//   blue streaks          banked berms: dashed lines along the bank, so they follow the curve
//   blue vert lines       half- and quarter-pipes: rungs up the wall, a seam at the floor, up-chevrons
//   lip boards            painted cyan chevron boards along the lip of a steep bank you can launch off
//   tangerine gores       a wedge of slanted stripes sprayed on the snow in front of a solid thing standing in the run (a tree, a
//                         house, a rock), widening from a point to its width: go round. It starts GORE_L before the
//                         thing, so the warning comes on screen before the thing does
//   surface blends        pack, powder and ice fade into each other in ragged patches; off-piste,
//                         wind-scoured snow thins out over rock outcrops and drop faces
const CUE_RED = [255, 74, 61], CUE_BLUE = [44, 150, 240], CUE_DEEP = [30, 104, 214];
const CUE_SOLID = [255, 122, 26], CUE_INK = [42, 34, 48];
const CUE = { on: true };

// smoothed surface weights along the run, so the paint can blend where the surface changes
function cuePrep(C) {
  if (C.cueI) return;
  const n = C.n, R = 16, I = new Float32Array(n), P = new Float32Array(n);
  const ci = new Float32Array(n + 1), cp = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) { ci[i + 1] = ci[i] + (C.sf[i] === 2 ? 1 : 0); cp[i + 1] = cp[i] + (C.sf[i] === 1 ? 1 : 0); }
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - R), b = Math.min(n, i + R + 1), k = b - a;
    I[i] = (ci[b] - ci[a]) / k; P[i] = (cp[b] - cp[a]) / k;
  }
  C.cueI = I; C.cueP = P;
  // the big airs, for run-in arrows
  C.cueBig = C.F.kick.filter(k => k.size >= 3);
  // cliffs you can huck (not roll-overs, not bridges): run-in arrows across the span
  C.cueCliff = C.F.drop.filter(d => !d.L && !d.bridge && d.h >= 20);
  // crevasses: jump them (Matt: make the jump read), so they get the same run-in arrows across the slot
  C.cueCrack = C.F.crack;
}

// base colour of the piste at (s, lat), with pack, powder and ice blended in ragged patches
const _cs = [0, 0, 0];
function cueSurface(C, s, lat, i, n1, n2, seed) {
  cuePrep(C);
  const wI = C.cueI[i], wP = C.cueP[i];
  let mI = C.sf[i] === 2 ? 1 : 0, mP = C.sf[i] === 1 ? 1 : 0;
  // a braid (t<len>:<surf>@lat0,lat1): inside a lane its own surface, drawn louder than a whole-run surface so
  // three lanes side by side read apart at phone zoom; its inner edges are low snow ridges with a cyan seam
  let lane = null, laneE = 0;
  for (const q of C.F.lane) if (s >= q.s0 - 40 && s <= q.s1 + 40) { lane = q; laneE = clamp(Math.min(s - q.s0, q.s1 - s) / 60 + 0.5, 0, 1); break; }
  if (lane) {
    const sf = surfAt(C, s, lat, i);
    mI = sf === 2 ? 1 : 0; mP = sf === 1 ? 1 : 0;
  } else if (CUE.on && ((wI > 0 && wI < 1) || (wP > 0 && wP < 1))) {
    // a boundary that wanders across the run, with a soft fringe
    const nb = vnoise(s * 0.018, lat * 0.035, seed + 41) * 0.7 + vnoise(s * 0.07, lat * 0.11, seed + 43) * 0.3 - 0.5;
    mI = clamp((wI - 0.5 + nb * 0.8) / 0.16 + 0.5, 0, 1);
    mP = clamp((wP - 0.5 + nb * 0.8) / 0.16 + 0.5, 0, 1);
  }
  // groomed corduroy
  const cord = ((Math.floor(lat / 2.5) & 1) ? 0.975 : 1) * (0.97 + n2 * 0.04);
  // speed you can see (feel pass, 2026-12-14): marks that run ACROSS the fall line and so stream past as you ride. Faint groomer
  // seams every ~18 units down the run (broken up by noise) and sparse ice-crystal specks, all world-locked.
  const seam = ((s + n1 * 7 + lat * 0.08) % 18 + 18) % 18 < 1.6 ? 0.955 : 1;
  const hk = Math.sin(Math.floor(s / 2) * 12.9898 + Math.floor(lat / 2) * 78.233) * 43758.5453, h = hk - Math.floor(hk);
  const speck = h < 0.014 ? 0.9 : h > 0.992 ? 1.03 : 1;
  const cordX = seam * speck;
  let r = 236 * cord * cordX, g = 242 * cord * cordX, b = 250 * cord * Math.min(1, cordX + 0.01);
  if (mP > 0) {
    const f = 0.95 + n1 * 0.08;
    r += (246 * f - r) * mP; g += (249 * f - g) * mP; b += (255 * Math.min(1, f + 0.03) - b) * mP;
  }
  if (mI > 0) {
    // ice: blue sheen, long streaks along the run; scraped thin first at its edges
    const st = vnoise(s * 0.012, lat * 0.25, seed + 3);
    r += (196 + st * 30 - r) * mI; g += (222 + st * 20 - g) * mI; b += (242 + st * 10 - b) * mI;
  }
  _cs[0] = r; _cs[1] = g; _cs[2] = b;
  if (lane && CUE.on) cueLane(C, s, lat, i, mI, mP, laneE, n1, seed);
  return _cs;
}
// a braid's lane looks: ice glares with long streaks and scratches, powder has soft pillows; the ridges between
function cueLane(C, s, lat, i, mI, mP, e, n1, seed) {
  if (mI) {
    const st = vnoise(s * 0.008, lat * 0.3, seed + 3), sc = vnoise(s * 0.05, lat * 1.3, seed + 9);
    _blend(_cs, [178 + st * 40, 212 + st * 26, 240 + st * 12], e);
    if (sc > 0.86) _blend(_cs, [250, 254, 255], 0.7 * e);
    else if (((lat + 400) % 17) < 1 && st > 0.5) _blend(_cs, [140, 190, 230], 0.45 * e);
  } else if (mP) {
    const p = vnoise(s * 0.03, lat * 0.05, seed + 11), q = vnoise(s * 0.03 + 0.4, lat * 0.05, seed + 11);
    _blend(_cs, [252, 253, 255], e);
    if (q - p > 0.08) _blend(_cs, [204, 216, 238], 0.4 * e);
    else if (p - q > 0.08) _blend(_cs, [255, 255, 255], e);
  }
  const hw = C.hw[i];
  for (const q of C.F.lane) {
    if (s < q.s0 || s > q.s1) continue;
    const w = laneWob(q, s);
    for (const L of [q.l0, q.l1]) {
      if (Math.abs(L) > hw - 6) continue; // an edge at the piste edge needs no ridge
      const d = lat - (L + w);
      if (Math.abs(d) < 5) {
        _blend(_cs, d < 0 ? [255, 255, 255] : [168, 186, 214], 0.8 * e);
        if (Math.abs(d) < 1 && ((s % 30) + 30) % 30 < 18) _blend(_cs, [40, 196, 255], 0.8 * e);
      }
    }
  }
}

// a chevron pointing toward +u: pass u = position - centre; the tip sits at u = 0, v = 0: distance into the stroke, or -1 if outside
function cueChev(u, v, half, slope, thick) {
  const av = Math.abs(v);
  if (av > half) return -1;
  const w = u + av * slope;
  return w >= 0 && w <= thick ? w : -1;
}
const _blend = (rgb, c, a) => { rgb[0] += (c[0] - rgb[0]) * a; rgb[1] += (c[1] - rgb[1]) * a; rgb[2] += (c[2] - rgb[2]) * a; };

// paint the cues on the piste over rgb (in place). s and lat are the snow's own course position.
function cueOverlay(C, s, lat, i, rgb, n1) {
  if (!CUE.on) return;
  if (C.gores) cueGore(C, s, lat, rgb);
  const k = C.xk[i], A = C.xa[i];
  if (A && (k === XK_WALL || k === XK_PIPE)) {
    const hw = C.hw[i], ww = hw * C.xw[i], side = k === XK_PIPE ? (lat < 0 ? -1 : 1) : Math.sign(A);
    const d = lat * side - (hw - ww), u = d / ww;
    const env = clamp(Math.abs(A) * ww / 22 - 0.15, 0, 1); // fades in and out with the wall
    if (env > 0 && u > -0.02 && u < 1) {
      const berm = k === XK_WALL && C.xw[i] > 0.7;
      // lip boards: a row of white boards with cyan chevrons (pointing down the run) and a lemon
      // edge, just inside the lip of a steep bank or quarter-pipe; drawn into the snow so they sit
      // exactly on the lip however high it is
      if (k === XK_WALL && Math.abs(A) > 0.5 && d > ww - 19 && d < ww - 3) {
        const P = 30, ph = ((s % P) + P) % P, q = d - (ww - 19);
        let c = ph < 1.2 && (Math.floor(s / P) & 1) ? [96, 106, 124] : q < 2.2 ? [255, 210, 63] : cueChev(ph - 20, q - 9, 6.5, 1.15, 5) >= 0 ? [40, 196, 255] : [246, 250, 255];
        _blend(rgb, c, clamp((Math.abs(A) - 0.5) / 0.08, 0, 1) * 0.95);
        return;
      }
      if (berm) {
        // streaks along the bank, brighter toward the lip; dashed and staggered so they read as motion
        const lines = [0.4, 0.6, 0.78, 0.9];
        for (let j = 0; j < lines.length; j++) {
          const dd = Math.abs(d - lines[j] * ww);
          if (dd > 1.1) continue;
          const ph = (s + j * 47 + (side > 0 ? 0 : 23)) % 132;
          if (ph > 100) continue;
          const tip = Math.min(ph / 8, (100 - ph) / 30, 1); // a sharp head, a longer tail
          const a = env * tip * (0.22 + 0.42 * lines[j]) * (1 - dd / 1.1 * 0.6) * (0.85 + 0.15 * n1);
          _blend(rgb, CUE_BLUE, a);
          break;
        }
      } else {
        // pipes: a seam where the floor meets the wall, rungs up the wall, chevrons pointing at the lip
        if (u > -0.02 && u < 0.03) _blend(rgb, CUE_BLUE, 0.4 * env);
        const P = 96, ph = ((s % P) + P) % P;
        if (u > 0.1 && Math.abs(ph - 2) < 1) _blend(rgb, CUE_BLUE, env * (0.12 + 0.42 * u));
        else if (u > 0.3) {
          if (cueChev(d - 0.6 * ww, ph - P / 2, 12, 0.55, 2.6) >= 0) _blend(rgb, CUE_DEEP, env * 0.42);
        }
      }
    }
  }
  // cliffs: rows of red run-in arrows across the drop span, brightest nearest the lip
  for (const d of C.cueCliff) {
    const ds = d.s - s;
    if (ds < 24 || ds > 230 || (d.part && dropW(d, lat) < 0.95)) continue;
    const v = ((lat % 64) + 96) % 64 - 32;
    for (let j = 0; j < 3; j++) {
      const w = cueChev(s - (d.s - 40 - j * 60), v, 20, 0.6, 10);
      if (w >= 0) { _blend(rgb, CUE_RED, 0.6 - j * 0.13); break; }
    }
  }
  // crevasses: three rows of red arrows before the lip, following its jagged, skewed edge, only across
  // the span that cracks (a snow bridge between two stays clean); a kicker's own arrows take over in front of it
  for (const c of C.cueCrack) {
    if (lat < c.l0 + 10 || lat > c.l1 - 10 || !crackNear(c, s, lat, -220, -22)) continue;
    const ds = crackEdge(c, lat) - s;
    if (ds < 22 || ds > 220) continue;
    const v = ((lat % 56) + 84) % 56 - 28;
    for (let j = 0; j < 3; j++) {
      const w = cueChev(36 + j * 58 - ds, v, 18, 0.6, 10);
      if (w >= 0) { _blend(rgb, CUE_RED, 0.62 - j * 0.13); break; }
    }
  }
  // big airs: three red run-in arrows on the snow, brightest nearest the ramp
  for (const kk of C.cueBig) {
    const ds = kk.s - s;
    if (ds < 20 || ds > 210) continue;
    const half = kk.k.W * 0.4, dl = lat - kk.lat;
    for (let j = 0; j < 3; j++) {
      const w = cueChev(s - (kk.s - 36 - j * 58), dl, half, 0.6, 11);
      if (w >= 0) { _blend(rgb, CUE_RED, 0.62 - j * 0.12); break; }
    }
  }
  // corner cuts (A): the landing deck on the far stretch, a lemon and ink taped box with red chevrons pointing on
  // down the run, so from the run-in you can see what you are jumping to
  for (const g of C.F.gap) {
    const u = s - g.ls, v = lat - g.lat;
    if (u < -6 || u > g.len + 6 || Math.abs(v) > g.deckW + 6) continue;
    if (Math.abs(v) > g.deckW - 4 || u < 0 || u > g.len - 4) { _blend(rgb, ((Math.floor(s / 8) + Math.floor(lat / 8)) & 1) ? [255, 210, 63] : [40, 34, 44], 0.95); continue; }
    const ph = ((u % 46) + 46) % 46;
    if (cueChev(ph - 34, v, g.deckW - 14, 0.8, 8) >= 0) _blend(rgb, CUE_RED, 0.9);
  }
}

// off-piste: wind-scoured snow over rock, in outcrops away from the run and on drop faces.
// dEdge is how far past the piste edge this is; rgb is the powder colour, changed in place.
const CUE_ROCK = [92, 98, 112], CUE_ROCK2 = [128, 134, 146];
function cueOffPiste(C, s, lat, i, dEdge, nx, ny, rgb, seed, dropF) {
  if (!CUE.on) return;
  let m = 0;
  if (dEdge > 60) {
    const n = vnoise(nx * 0.006, ny * 0.006, seed + 51) * 0.65 + vnoise(nx * 0.03, ny * 0.03, seed + 53) * 0.35;
    m = (n - 0.68) / 0.12 * Math.min(1, (dEdge - 60) / 100);
  }
  // a drop's face shows rock where it runs off the piste
  if (dropF > 0 && dEdge > 6) {
    const n = vnoise(nx * 0.05, ny * 0.05, seed + 57);
    m = Math.max(m, dropF * Math.min(1, (dEdge - 6) / 20) * 1.6 + n - 0.9);
  }
  // raised off-piste snow beside walls is drawn lifted: keep rock off it (it would show the lift's seams)
  m *= clamp(1 - Math.max(Math.abs(C.dk[i * 2]), Math.abs(C.dk[i * 2 + 1])) / 6, 0, 1);
  if (m <= 0) return;
  // fringe: scoured, bluer, thinner snow; then rock with snow caught in its cracks
  const scour = clamp(m * 2.2, 0, 1);
  _blend(rgb, [214, 224, 238], scour * 0.6);
  const rk = clamp((m - 0.55) / 0.3, 0, 1);
  if (rk > 0) {
    const fl = vnoise(nx * 0.12, ny * 0.12, seed + 59), crack = vnoise(nx * 0.35, ny * 0.2, seed + 61);
    const c = fl > 0.5 ? CUE_ROCK2 : CUE_ROCK;
    _blend(rgb, c, rk * (crack > 0.78 ? 0.35 : 1));
  }
}

// kicker ramps: red chevrons painted along the ramp, pointing off the lip. Small kickers get one
// soft chevron, big airs a bold stack.
function cueKicker(v, k, size, wood) {
  if (!CUE.on) return;
  const cy = (k.W - 1) / 2, big = size >= 3;
  // on timber the pale small-kicker pink gets lost in the planks: full signal red, a stroke thicker
  const col = big || wood ? 0xff4a3d : 0xff9a8c, half = k.W * (big ? 0.4 : 0.28), th = big ? 6 : wood ? 3 : 2;
  const at = big ? [0.4, 0.72] : [0.62];
  for (let x = 0; x < k.L; x++) {
    const h = Math.max(1, Math.round(kickProfile(x + 1, k)));
    for (let y = 2; y < k.W - 2; y++) {
      for (const f of at) if (cueChev(x - f * k.L, y - cy, half, 0.7, th) >= 0) { v.set(x, y, h - 1, col, 2); break; }
    }
  }
}

// ----- gores: which solid things get one -----
// Only what you would meet with nothing to warn you: the first solid thing after a clear stretch (nothing within GORE_CLEAR
// up the run, GORE_SIDE either side), standing in the run rather than along its edge. So a village gets them where its
// blocks start, not at every woodpile inside. Things side by side share one. A gore stops short of a
// kicker's ramp, a crevasse or a rail, which have paint and rules of their own. Worked out where the world is built
// (45_world.js) and kept on the course as C.gores [{ s0, s1, lat, hw }]; the paint worker is sent the list (64_paint_worker.js).
const GORE_L = 200, GORE_MIN = 70, GORE_CLEAR = 260, GORE_EDGE = 26, GORE_SIDE = 60;
function solidGores(C, W) {
  const S = [], out = [];
  for (let o = 0; o < W.ox.length; o++) {
    if (!W.ocol[o] || W.ofl[o] & (OB_NOCOL | OB_HANG | OB_BOUNCE | OB_KNOCK)) continue;
    const q = locateAny(C, W.ox[o], W.oy[o]);
    if (q.i >= 0 && Math.abs(q.lat) < C.hw[q.i] && q.s > C.startS + 300 && q.s < C.finishS - 60) S.push({ s: q.s - W.ocol[o], lat: q.lat, r: W.ocol[o] + 3 });
  }
  for (const t of C.F.tor) S.push({ s: t.s - t.r, lat: t.lat, r: t.r + 3 });
  S.sort((a, b) => a.s - b.s);
  const inRun = S.filter(q => C.hw[clamp(Math.round(q.s / STEP), 0, C.n - 1)] - Math.abs(q.lat) >= GORE_EDGE);
  const front = inRun.filter((q, k) => {
    for (let j = k - 1; j >= 0 && inRun[j].s > q.s - GORE_CLEAR; j--) if (q.s - inRun[j].s > 30 && Math.abs(inRun[j].lat - q.lat) < GORE_SIDE) return false;
    return true;
  });
  for (const q of front) {
    const g = out.find(g => Math.abs(g.s1 - q.s) < 60 && q.lat - q.r < g.l1 + 28 && q.lat + q.r > g.l0 - 28);
    if (g) { g.s1 = Math.min(g.s1, q.s); g.l0 = Math.min(g.l0, q.lat - q.r); g.l1 = Math.max(g.l1, q.lat + q.r); } else out.push({ s1: q.s, l0: q.lat - q.r, l1: q.lat + q.r });
  }
  return out.map(g => {
    const lat = (g.l0 + g.l1) / 2, hw = (g.l1 - g.l0) / 2 + 3;
    let s0 = g.s1 - GORE_L;
    const cut = (e, l, w) => { if (e < g.s1 && e > s0 && Math.abs(l - lat) < w + hw) s0 = e; };
    for (const k of C.F.kick) cut(k.s + k.k.L + 8, k.lat, k.k.W / 2);
    for (const c of C.F.crack) if (lat > c.l0 && lat < c.l1) cut(crackEdge(c, lat) + (c.w || 0) + 12, lat, 0);
    for (const r of C.F.rail) if (Math.abs(r.lat1 - lat) < hw + 10) cut(r.s + r.len + 10, lat, 0);
    return { s0, s1: g.s1 - 3, lat, hw };
  }).filter(g => g.s1 - g.s0 >= GORE_MIN);
}
// look-up by course position for the painter: gores per GORE_B units
const GORE_B = 128;
function goresAt(C, s) {
  if (C.goreIdx === undefined || C.goreIdx.of !== C.gores) {
    const m = C.goreIdx = { of: C.gores, b: new Map() };
    for (const g of C.gores || []) for (let k = Math.floor(g.s0 / GORE_B); k <= Math.floor(g.s1 / GORE_B); k++) { if (!m.b.has(k)) m.b.set(k, []); m.b.get(k).push(g); }
  }
  return C.goreIdx.b.get(Math.floor(s / GORE_B));
}
function cueGore(C, s, lat, rgb) {
  const L = goresAt(C, s);
  if (L) for (const g of L) {
    if (s < g.s0 || s > g.s1) continue;
    const t = (s - g.s0) / (g.s1 - g.s0), w = 3 + (g.hw - 3) * t, v = Math.abs(lat - g.lat);
    if (v > w) continue;
    // the hazard band's slanted stripes, sprayed on like piste dye: tangerine with a thin ink edge, snow showing between.
    // Never chevrons: those mean "this way" everywhere else
    const ph = (((s + (lat - g.lat) * 0.8) % 17) + 17) % 17, worn = 0.75 + 0.35 * vnoise(s * 0.2, lat * 0.2, 77);
    if (ph < 8) _blend(rgb, CUE_SOLID, Math.min(1, (0.6 + 0.3 * t) * worn));
    else if (ph < 9.5) _blend(rgb, CUE_INK, (0.3 + 0.35 * t) * worn);
    return;
  }
}
