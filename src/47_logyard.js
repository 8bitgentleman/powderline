// ==== 47_logyard.js ====
// Fallen logs lying in the run (Mill Row's log yard). A room option, built with the course so the sim and
// the bots know where every log is:
//   logs { per, w, ds0, ds1, jib }   per logs per 1000 units, within w of the half-width; jib is the share
//                                    that lie down the run (rideable: a low wood rail along the trunk), the
//                                    rest lie across it (solid: ollie them)
//     long { per, ang }              long trunks (prop_longlog, twice the length) down the run, at up to ang off its
//                                    line: each one a long low wood rail
//     jams { per, keep, n, lats }          tangles of n long trunks crossed at shallow angles and piled on each other,
//                                    lying along the run between the riding lanes (keep: [[lat, half-width]], as for
//                                    the scatter; lats: the lats to lie along). Solid: they shoulder you off, so they fence the lanes, not block them
// A log across the run is a low wall. Ride into it on the snow and it stops you: head-on at speed you wipe
// out (as with a tree), slower or glancing it trips you up and over it with speed lost, sliding along it
// it shoulders you off. In the air you clear it. A log down the run carries a rail, so riding onto its
// end grinds the trunk. No log sits on a bank, a pipe or a crevasse, near a kicker, rail, prop or island,
// or on another log. Each room's logs come from their own random stream, so they never reshuffle the rest.
// C.F.logs: [{ s, lat, th, jib, x0, y0, x1, y1 }], th the trunk's angle from the run's direction, the
// root plate at (x0, y0). Hooks: roomPlan (logYardPlan), buildWorld (logYardDress), collide (logHit),
// respawnClear (logNear), botInput (logBotJump).
const LOG_HALF = 36, LOG_R = 6, LONG_HALF = 68, LOG_MAXH = LONG_HALF + 8;

function logYardPlan(C, R) {
  C.F.logs = [];
  for (const RM of R) {
    const e = RM.logs; if (!e) continue;
    const rnd = mulberry32((C.def.seed || 1) * 104729 + [...RM.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 11));
    const a = RM.s0 + (e.ds0 || 0), b = e.ds1 != null ? RM.s0 + e.ds1 : Math.min(RM.s1, C.endS || C.len);
    // jams first (they need the room between the lanes), then long trunks, then the short logs around them:
    // each from a stream of its own
    const lg = e.long, jm = e.jams, seed = (C.def.seed || 1) * 7919 + RM.s0;
    const ptsOf = (s, lat, th, h) => [-1, -0.5, 0, 0.5, 1].map(f => [s + f * h * Math.cos(th), lat + f * h * Math.sin(th)]);
    const push = (s, lat, th, jib, pts, oz) => {
      const A = trackPoint(C, pts[0][0], pts[0][1]), B = trackPoint(C, pts[4][0], pts[4][1]);
      const L = { s, lat, th, jib, pts, half: LONG_HALF, m: 'prop_longlog', oz, x0: A.x, y0: A.y, x1: B.x, y1: B.y };
      C.F.logs.push(L); return L;
    };
    if (jm) {
      const rj = mulberry32(seed + 77), n = Math.round((b - a) / 1000 * jm.per), keep = jm.keep || [];
      const kept = (l) => keep.some(q => Math.abs(l - q[0]) < q[1]);
      for (let k = 0; k < n; k++) {
        const s = a + rj() * (b - a), hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)], lat = jm.lats ? jm.lats[Math.floor(rj() * jm.lats.length)] + (rj() - 0.5) * 10 : (rj() * 2 - 1) * hw * 0.9;
        const m = jm.n || 3, tr = [];
        for (let j = 0; j < m; j++) {
          const th = (j & 1 ? -1 : 1) * (0.05 + rj() * 0.12), ds = (rj() - 0.5) * 40, dl = (rj() - 0.5) * 10;
          tr.push(ptsOf(s + ds, lat + dl, th, LONG_HALF).concat([[s + ds, lat + dl, th]]));
        }
        const all = tr.flatMap(p => p.slice(0, 5));
        if (all.some(([ss, ll]) => kept(ll) || !logClear(C, ss, ll, 10)) || C.F.logs.some(L => tr.some(p => logSegGap(L, p.slice(0, 5)) < 18))) continue;
        tr.forEach((p, j) => { const [ss, ll, th] = p[5]; push(ss, ll, th, false, p.slice(0, 5), j * 5).jam = true; });
      }
    }
    if (lg) {
      const rl = mulberry32(seed + 31), n = Math.round((b - a) / 1000 * lg.per);
      for (let k = 0; k < n; k++) {
        const s = a + rl() * (b - a), hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
        const lat = (rl() * 2 - 1) * hw * (e.w || 0.85), th = (rl() * 2 - 1) * (lg.ang || 0.25), cs = Math.cos(th), sn = Math.sin(th);
        const pts = ptsOf(s, lat, th, LONG_HALF);
        if (!pts.every(([ss, ll]) => logClear(C, ss, ll, 14)) || C.F.logs.some(L => logSegGap(L, pts) < 24)) continue;
        push(s, lat, th, true, pts, 0);
        const s0 = s - (LONG_HALF - 6) * cs, s1 = s + (LONG_HALF - 2) * cs;
        C.F.rail.push({ s: s0, len: s1 - s0, lats: [lat - (LONG_HALF - 6) * sn, lat + (LONG_HALF - 2) * sn], hs: [5, 5], lat: lat - (LONG_HALF - 6) * sn, mat: 'wood', bar: false, log: true });
      }
    }
    const n = Math.round((b - a) / 1000 * (e.per || 8));
    for (let k = 0; k < n; k++) {
      const s = a + rnd() * (b - a), fade = Math.min(1, (s - RM.s0) / ROOM_FADE + 0.1, (RM.s1 - s) / ROOM_FADE + 0.1), hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
      const lat = (rnd() * 2 - 1) * hw * (e.w || 0.85), jib = rnd() < (e.jib != null ? e.jib : 0.4);
      const th = jib ? (rnd() - 0.5) * 0.3 : (rnd() < 0.5 ? -1 : 1) * (Math.PI / 2 + (rnd() - 0.5) * 1.0);
      const cs = Math.cos(th), sn = Math.sin(th);
      const pts = [-1, -0.5, 0, 0.5, 1].map(f => [s + f * LOG_HALF * cs, lat + f * LOG_HALF * sn]);
      if (rnd() > fade) continue; // thin out toward the room's doors, as the scatter does
      if (!pts.every(([ss, ll]) => logClear(C, ss, ll, jib ? 12 : -6))) continue;
      if (C.F.logs.some(L => logSegGap(L, pts) < 20)) continue;
      const A = trackPoint(C, pts[0][0], pts[0][1]), B = trackPoint(C, pts[4][0], pts[4][1]);
      const L = { s, lat, th, jib, pts, x0: A.x, y0: A.y, x1: B.x, y1: B.y };
      C.F.logs.push(L);
      if (jib) { // the trunk's top, from just past the root plate to the cut end
        const s0 = s - 30 * cs, s1 = s + 34 * cs;
        C.F.rail.push({ s: s0, len: s1 - s0, lats: [lat - 30 * sn, lat + 34 * sn], hs: [5, 5], lat: lat - 30 * sn, mat: 'wood', bar: false, log: true });
      }
    }
  }
  // logs.skip [[ds, lat], ...]: leave out a solid log lying across the way off a rail (test/exits.js)
  for (const RM of R) for (const [ds, l] of (RM.logs && RM.logs.skip) || []) C.F.logs = C.F.logs.filter(L => L.jib || Math.hypot(L.s - RM.s0 - ds, L.lat - l) > 44);
  C.F.logs.sort((p, q) => p.s - q.s);
}
// somewhere a log may lie: flat ground on the run (in pad from the edge), clear of the yard's lines
function logClear(C, s, lat, pad) {
  const i = clamp(Math.round(s / STEP), 0, C.n - 1);
  if (C.xk[i] || C.xk[clamp(i - 6, 0, C.n - 1)] || C.xk[clamp(i + 6, 0, C.n - 1)]) return false; // banks, pipes, walls
  if (Math.abs(lat) > C.hw[i] - pad) return false;
  if (C.F.crack.length && crackAt(C, s, lat)) return false;
  if (typeof holeAt === 'function' && holeAt(C, s, lat)) return false;
  if (C.mb && moundZ(C, s, lat) > 0) return false; // not on a heap or a crib deck
  return !roomBusyLoose(C, s, lat);
}
// the smallest gap between a planned log's points and a placed one's
function logSegGap(L, pts) {
  let g = 1e9;
  for (const [s, l] of pts) for (const [s2, l2] of L.pts) g = Math.min(g, Math.hypot(s - s2, l - l2));
  return g;
}

function logYardDress(C, W, api) {
  if (!C.F.logs || !C.F.logs.length) return;
  // span = true: these adds take no phase off the shared stream, so nothing placed after them moves
  for (const L of C.F.logs) {
    const x = (L.x0 + L.x1) / 2, y = (L.y0 + L.y1) / 2; // a jam's upper trunks lie on the ones under them
    api.add(api.mi(L.m || 'prop_deadfall'), x, y, Math.atan2(L.y1 - L.y0, L.x1 - L.x0), OB_NOCOL, 0, L.oz ? terrainAt(C, x, y) + L.oz : undefined, 0, true);
  }
}

// on the snow: a log in the way stops you (see the top). True when it put you down.
function logHit(C, r, sp) {
  const LS = C.F.logs;
  for (let j = 0; j < LS.length; j++) {
    const L = LS[j];
    if (L.s < r.s - LOG_MAXH) continue;
    if (L.s > r.s + LOG_MAXH) break;
    const ex = L.x1 - L.x0, ey = L.y1 - L.y0, l2 = ex * ex + ey * ey, ln = Math.sqrt(l2);
    const u = ((r.x - L.x0) * ex + (r.y - L.y0) * ey) / l2;
    if (u < 0 || u > 1) continue;
    const d = ((r.x - L.x0) * -ey + (r.y - L.y0) * ex) / ln;
    if (Math.abs(d) >= LOG_R) continue;
    const sd = d < 0 ? -1 : 1, nx = -ey / ln * sd, ny = ex / ln * sd, vn = -(r.vx * nx + r.vy * ny); // speed into the trunk
    r.x = L.x0 + ex * u + nx * LOG_R; r.y = L.y0 + ey * u + ny * LOG_R;
    if (vn <= 0) continue;
    if (vn > 90 || (sp < 120 && vn > 15)) { // slow, you step up and over it
      if (sp > 140 && vn > Math.max(140, sp * PH.headOn) && !(r.hitT > 0)) { bail(r, 'WIPEOUT', false, 'hit:log'); return true; }
      // tripped: over the trunk with a stumble, a fair bit of speed left in the bark
      r.vx *= 0.72; r.vy *= 0.72;
      const lift = Math.max(0, 45 - vn * 0.72); r.vx -= nx * lift; r.vy -= ny * lift; // enough across to land past it
      emit(r, { k: 'scrape' });
      launch(r, 70 + vn * 0.25, 'log');
      return true;
    }
    r.vx += nx * vn; r.vy += ny * vn; // along it: shouldered off
  }
  return false;
}

// a log within pad of (s, lat), measured along and across the run
function logNear(C, s, lat, pad) {
  for (const L of C.F.logs || []) {
    const H = L.half || LOG_HALF;
    if (Math.abs(L.s - s) > H + pad) continue;
    const cs = Math.cos(L.th), sn = Math.sin(L.th), ds = s - L.s, dl = lat - L.lat;
    const u = clamp(ds * cs + dl * sn, -H, H);
    if (Math.hypot(ds - u * cs, dl - u * sn) < pad) return true;
  }
  return false;
}

// bots: a log across our line coming up, load an ollie and let go just before it (as for a crevasse)
function logBotJump(C, r, sp, inp) {
  for (const L of C.F.logs || []) {
    if (L.s < r.s - LOG_MAXH) continue;
    const ahead = Math.max(48, sp * 0.55);
    if (L.s > r.s + ahead + LOG_MAXH) break;
    const cs = Math.cos(L.th), sn = Math.sin(L.th);
    if (Math.abs(sn) < 0.3) continue; // down the run: grind it or pass it
    const u = (r.lat - L.lat) / sn;
    if (Math.abs(u) > (L.half || LOG_HALF) + 14) continue;
    const d = L.s + u * cs - r.s;
    if (d > -LOG_R && d < ahead) { inp.jump = d > 10 + sp * 0.05; if (r.onKick) inp.jump = true; return true; }
  }
  return false;
}
