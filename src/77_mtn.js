// ==== 77_mtn.js ====
// The mountain: one voxel island that holds every course. It is the level select and the loading screen, drawn on the
// #mtn canvas; the page's half (sign, buttons, starting a run) is 78_mtn_host.js.
//
// The whole thing lives in mtnEngine(canvas, post), which touches no page and no game state, so it runs on a second
// thread (the worker gets this file and 76_mtn_data.js as text) and keeps moving while the page is busy building a
// course. Without a worker the page runs the same engine itself. It draws its own frames and is told what happened:
//   size { w, h, wide }        canvas pixels; wide: the sign stands at the left, else on top
//   open { id, drop, calm }    show a course at rest. drop: Kiko comes down to its gate on his parachute. calm: reduced motion
//   set { id } / step { d }    go to a course, or d courses round the mountain
//   grab, drag { a }, drop, tap { x, y }   a hand on it: turn by a radians, let go; tap a slope beside to go there
//   sign { r }                 where the name sign is, [x, y, w, h] in canvas pixels, for the pole to the start gate
//   ride, prog { p }           push into the run; Kiko's place on the line follows p, how much of the course is built
//   home { id, plate, ... }    the way back from a finish: the camera leaves Kiko in the finish corral, turns round over
//                              him and looks back up the mountain (see homeIn). hurry: a tap to get there sooner
//   again                      from the foot of the run: up on the lift, then into the gate at once, no ride down
//   warm { id }, stop          get a course's colours ready, stop drawing
// and says back:
//   up            the first frame is on screen
//   sel { id, dir }            another course is picked (dir: the side it came from, 0 none)
//   at { p }                   how far down the line Kiko is, 0..1, while riding
//   in                         he is at the end: start the run
//   land, home                 the way back: he has landed at the foot of the run; the move is over
//
// The look: only the picked course's zone is in full colour, the rest is quiet and clouds close the sides. MTN_GEO holds
// each course's real centre line, laid on the slopes at one shared scale (UNIT world units a cell) and turned to face
// downhill. The slopes themselves are a stack of flat slices, turned and lifted a pixel a level like the game's props.

// Where each course is: th the side of the mountain in degrees (0 east, 90 south), r its start's distance from the summit,
// its colour, and the few words on its sign. The order round the mountain follows from th (MTN_ROUND): to the right of
// First Tracks it goes from easy to hard (Matt, 2026-12-28), as measured with test/human.js (docs/course_method.md).
// The little peak, the bay, the ice floes and the boats move with their course; rerun tools/mountain.js after moving one.
const MTN_SPOT = {
  first: { th: 62, r: 24, col: 0xff7a1a, hook: 'Wide and forgiving' },
  lampline: { th: 26, r: 21, col: 0xffb52e, hook: 'Carve a lamp-lit trench' },
  glass: { th: 350, r: 19, col: 0xb36bff, hook: 'Wallride the glass wings' },
  pocket: { th: 314, r: 42, col: 0x1aa88f, hook: 'Summit to village, fast' },
  hoodoo: { th: 278, r: 36, col: 0xe8512a, hook: 'Red-rock cliff drops' },
  couloir: { th: 242, r: 22, col: 0xff3d7f, hook: 'Steep, narrow, lit up' },
  coast: { th: 206, r: 46, col: 0x2f8fd8, hook: 'Down to the frozen sea' },
  lantern: { th: 170, r: 33, col: 0xe8283f, hook: 'Ride the old wall' },
  capital: { th: 134, r: 50, col: 0x7a5cff, hook: 'Race a frozen city' },
  rime: { th: 98, r: 19, col: 0x2a50c8, hook: 'Drop into the ice temple' },
};
// the courses in order round the mountain, from First Tracks, each next one to the right of the last
const MTN_ROUND = Object.keys(MTN_SPOT).sort((a, b) => ((MTN_SPOT.first.th - MTN_SPOT[a].th + 360) % 360) - ((MTN_SPOT.first.th - MTN_SPOT[b].th + 360) % 360));

function mtnEngine(cv, post, flip) { // flip: called when a frame is drawn, before 'up' is said
  const GEO = MTN_GEO, HEROES = MTN_HEROES, SPOT = MTN_SPOT;
  const N = 256, CEN = 128, TER = 5, ZTOP = 200, UNIT = 735, KS = 1.23; // KS: the island against its first draft
  const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smooth = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const RAD = Math.PI / 180;
  const mix = (a, b, t) => (Math.round(lerp(a >> 16, b >> 16, t)) << 16) | (Math.round(lerp(a >> 8 & 255, b >> 8 & 255, t)) << 8) | Math.round(lerp(a & 255, b & 255, t));
  // each zone: four snow tones (lit to shaded), five rock bands from the foot of a step up, contour and index-contour ink
  const ZONE = {
    first: { t: [0xffffff, 0xf3f8fe, 0xdbe8f6, 0xbdd2ea], w: [0x4a7a62, 0x5c8f70, 0x6fa583, 0xcfe6da, 0xffffff], l: [0x86b89a, 0x2f6b54] },
    capital: { t: [0xe9e4f6, 0xd8d0ec, 0xc2b8de, 0xa89cc8], w: [0x3c3a5c, 0x4c4a70, 0x5e5a86, 0x7a74a4, 0xcfc6ea], l: [0x7a70a8, 0x3a3260] },
    lampline: { t: [0xfff6de, 0xfbe8c4, 0xecd0a4, 0xd4b088], w: [0x5a3b2e, 0x74503a, 0x8e6446, 0xb88858, 0xffefcf], l: [0xc08a50, 0x6a4026] },
    lantern: { t: [0xfff0ea, 0xf8dcd4, 0xe8bcb4, 0xcf9a98], w: [0x4a1f2c, 0x6b2a36, 0x8a3640, 0xb04a48, 0xffe2d8], l: [0xb85a54, 0x64202c] },
    glass: { t: [0xeafeff, 0xc8f6fb, 0x9feaf4, 0x74d4e8], w: [0x1f8fb4, 0x35b0d0, 0x5accE4, 0x8ee6f2, 0xe6feff], l: [0x38b4d0, 0x14708f] },
    coast: { t: [0xffffff, 0xe6f3fb, 0xc4dff0, 0x9cc3dd], w: [0x2c5a80, 0x3c7099, 0x5088b0, 0x84b0cc, 0xf2faff], l: [0x5a94bc, 0x1f4a70] },
    rime: { t: [0xf0f0ff, 0xd9dcfb, 0xb9bff0, 0x949ee0], w: [0x1f2f8a, 0x2c42a8, 0x3f5ac8, 0x7088e0, 0xe8ecff], l: [0x5a6cd0, 0x1c2a7a] },
    couloir: { t: [0xd9cdf0, 0xc0b0e0, 0xa090c8, 0x8070a8], w: [0x1e1630, 0x2a2042, 0x382c56, 0x4a3c70, 0xc8b8e8], l: [0x6a589a, 0x241a40] },
    hoodoo: { t: [0xf39a5c, 0xe88448, 0xd66c38, 0xbc5430], w: [0x7a2a1c, 0xa03a24, 0xc2502e, 0xdc6e40, 0xffb880], l: [0xa8452a, 0x5e2014] },
    pocket: { t: [0xffe4f0, 0xffcbe0, 0xf2a8cc, 0xd888b8], w: [0x1c6f74, 0x23898a, 0x2fa8a0, 0x6fd0bc, 0xfff0f6], l: [0xd070a0, 0x7a2c68] },
    top: { t: [0xffffff, 0xeef5fe, 0xcfdff4, 0xa8c0e2], w: [0x2a3566, 0x3a487e, 0x4e5e98, 0x7c8ec0, 0xf4f9ff], l: [0x7d9ad0, 0x2c3f78] },
  };
  const ORDER = Object.keys(SPOT);
  // what a voxel is, so one zone can be lit and the rest drawn quiet: step tops, walls, the foot of a step, a course's
  // giant landmark, its small company (only there when its zone is lit), the sea
  const TOP = 0, WALL = 1, FOOT = 2, GIANT = 3, SMALL = 4, SEA = 5;
  const M = (() => {
    const F = new Float32Array(N * N), at = (x, y) => clamp(Math.round(y), 0, N - 1) * N + clamp(Math.round(x), 0, N - 1);
    const pk = { x: CEN + SPOT.pocket.r * KS * Math.cos(SPOT.pocket.th * RAD), y: CEN + SPOT.pocket.r * KS * Math.sin(SPOT.pocket.th * RAD) }, off = (a, id) => ((a - SPOT[id].th) % 360 + 540) % 360 - 180; // off: degrees round from a course's side
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - CEN, dy = y - CEN, a = Math.atan2(dy, dx), r = Math.hypot(dx, dy);
      const edge = 116 + 11 * (noise(3 + 2.2 * Math.cos(a), 3 + 2.2 * Math.sin(a), 5) - 0.5) * 2 - 11 * Math.exp(-(((off(a / RAD, 'capital') - 6) / 9) ** 2)); // a bay by the city
      const fa = 1 + .07 * Math.cos(a * 5 + .6) + .05 * Math.cos(a * 9 + 2), u = clamp(1 - r / edge), us = clamp(1 - r * fa / edge);
      let h = u > 0 ? 3 * clamp(u * 12) + 36 * u + 78 * Math.pow(us, 1.95) : 0;
      const ridge = 1 - Math.abs(noise(x / 17, y / 17, 9) * 2 - 1); h += (ridge - 0.55) * 16 * clamp(u * 3.2) * clamp((r - 12) / 22) + (noise(x / 6, y / 6, 4) - 0.5) * 4 * clamp(u * 5) * clamp(r / 30);
      const d2 = Math.hypot(x - pk.x, y - pk.y), h2 = 72 * Math.pow(clamp(1 - d2 / 32), .95); if (h2 > 0 && u > 0) h = Math.log(Math.exp(h / 5) + Math.exp(h2 / 5)) * 5; // the little peak
      F[y * N + x] = u > 0 ? Math.max(1.2, h) : 0;
    }
    // the runs: each course's real shape, turned to point down its side of the mountain; the snow is cut so it always falls
    const runs = {}, cutRuns = {}, near = new Float32Array(N * N).fill(99);
    for (const id in SPOT) {
      const s = SPOT[id], G = GEO[id].pts, n = G.length, a0 = Math.atan2(G[n - 1][1] - G[0][1], G[n - 1][0] - G[0][0]), rot = s.th * RAD - a0;
      const sx = CEN + s.r * KS * Math.cos(s.th * RAD), sy = CEN + s.r * KS * Math.sin(s.th * RAD), P = [];
      const Q = G.map(([x, y]) => { const u = (x - G[0][0]) / UNIT, v = (y - G[0][1]) / UNIT; return [sx + u * Math.cos(rot) - v * Math.sin(rot), sy + u * Math.sin(rot) + v * Math.cos(rot)]; });
      let z = 1e9; for (let i = 0; i < n - 1; i++) { const L = Math.max(1, Math.ceil(Math.hypot(Q[i + 1][0] - Q[i][0], Q[i + 1][1] - Q[i][1]) * 2)); for (let k = 0; k < L; k++) P.push([lerp(Q[i][0], Q[i + 1][0], k / L), lerp(Q[i][1], Q[i + 1][1], k / L)]); }
      { let e = P.findIndex(p => F[at(p[0], p[1])] < 2.5); if (e > 20) { cutRuns[id] = 1 - e / P.length; P.length = e - 3; } } for (const p of P) { z = Math.min(z, Math.max(3, F[at(p[0], p[1])])); p[2] = z; }
      const best = new Map(); for (const p of P) for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const x = Math.round(p[0]) + i, y = Math.round(p[1]) + j; if (x < 0 || y < 0 || x >= N || y >= N) continue; const d = Math.hypot(x - p[0], y - p[1]), k = y * N + x, b = best.get(k); if (!b || d < b[0]) best.set(k, [d, p[2]]); }
      for (const [k, [d, pz]] of best) { near[k] = Math.min(near[k], d); if (F[k] > 0) F[k] = lerp(pz, F[k], smooth(clamp((d - 2) / 4))); }
      runs[id] = P;
    }
    // terraces: one contour every TER levels
    const H = new Uint8Array(N * N); for (let k = 0; k < N * N; k++) H[k] = F[k] <= 0 ? 1 : 2 + Math.floor(F[k] / TER) * TER;
    for (const id in runs) for (const p of runs[id]) p[2] = H[at(p[0], p[1])];
    // the zone a spot belongs to: the nearest side by angle, with a ragged edge
    const zone = (x, y) => { const dx = x - CEN, dy = y - CEN, r = Math.hypot(dx, dy) + (noise(x / 7, y / 7, 15) - .5) * 14; if (r < 20) return 'top'; const a = Math.atan2(dy, dx) / RAD + (noise(x / 8, y / 8, 21) - .5) * 16; let b, bd = 999;
      for (const id of ORDER) { if (id === 'capital' && r < 44 || id === 'pocket' && r < 32) continue; const d = Math.abs(off(a, id)) - (id === 'capital' ? 6 : 0); if (d < bd) { bd = d; b = id; } } return b; };
    // voxels, slice by slice: [cell, colour, emissive, zone, kind]
    const real = []; for (let z = 0; z < ZTOP; z++) real.push([]);
    let zid = 'top', kind = TOP; const lights = [], light = (a) => lights.push([...a, zid]);
    const set = (x, y, z, c, e) => { x = Math.round(x); y = Math.round(y); z |= 0; if (x < 0 || y < 0 || x >= N || y >= N || z < 0 || z >= ZTOP) return; real[z].push([y * N + x, c, e || 0, zid, kind]); };
    const zAt = (x, y) => H[at(x, y)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x, h = H[k], r = Math.hypot(x - CEN + 0.5, y - CEN + 0.5); if (r > 127) continue;
      const nb = (i, j) => { const u = x + i, v = y + j; return u < 0 || v < 0 || u >= N || v >= N ? 0 : H[v * N + u]; };
      if (h === 1) { zid = 'sea'; kind = SEA; // sea: shallow rings by the shore, floes off the north-west
        let d = 99; for (let q = 1; q < 9 && d === 99; q++) for (const [i, j] of [[q, 0], [-q, 0], [0, q], [0, -q], [q * .7, q * .7], [-q * .7, q * .7], [q * .7, -q * .7], [-q * .7, -q * .7]]) if (nb(Math.round(i), Math.round(j)) > 1) { d = q; break; }
        const a = Math.atan2(y - CEN, x - CEN) / RAD, ice = Math.abs(off(a, 'coast')) < 42 && noise(x / 4, y / 4, 31) > 0.5;
        const c = ice ? (hash(x >> 1, y >> 1, 3) < .2 ? 0xd4e8f6 : 0xf0f8ff) : d < 3 ? 0x7fd4ea : d < 6 ? 0x4fb4dc : 0x3796c8; set(x, y, 0, c); continue; }
      const gx = F[at(x + 1, y)] - F[at(x - 1, y)], gy = F[at(x, y + 1)] - F[at(x, y - 1)], sl = Math.hypot(gx, gy) / 2, lit = -(gx + gy) * -0.18;
      const lo = Math.min(nb(1, 0), nb(-1, 0), nb(0, 1), nb(0, -1)), zn = zone(x, y), Z0 = ZONE[zn], ter = (h - 2) / TER | 0;
      let t = Z0.t[lit > .5 ? 0 : lit > -.15 ? 1 : lit > -.75 ? 2 : 3];
      if (zn === 'capital' && (x % 7 === 0 || y % 7 === 0)) t = Z0.t[3]; // streets
      if (zn === 'first' && near[k] < 7 && ((x + y) & 3) === 0) t = Z0.t[2]; // groomed
      if (zn === 'hoodoo' && noise(x / 5, y / 5, 8) > .62) t = 0xfff4ea;
      if (near[k] < 2.4) t = 0xffffff; else if (near[k] < 3.4) t = 0xdce8f5;
      if (lo < h) { const idx = ter % 4 === 0 ? 1 : 0; t = Z0.l[idx]; }
      const lo8 = Math.min(lo, nb(1, 1), nb(-1, 1), nb(1, -1), nb(-1, -1));
      for (let z = Math.max(1, Math.min(lo8 - TER - 1, h - 1)); z < h; z++) { const q = (z - 2) % TER; let c;
        if (z === h - 1) c = t; else { const f = (lit > 0 ? 1 : lit > -.7 ? .86 : .72);
          const qq = (q < 0 ? 0 : q) + (0), b = qq < 2 ? mix(Z0.w[qq], Z0.t[2], .3) : qq === 2 ? Z0.w[3] : Z0.t[qq === 3 ? 3 : 1]; c = mul(b, f); }
        zid = zn; kind = z === h - 1 ? (lo < h ? WALL : TOP) : q < 1 ? FOOT : WALL; set(x, y, z, c); }
    }
    // ---- things on it ----
    const box = (x, y, z, w, d, h, c, e) => { for (let k = 0; k < h; k++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) set(x + i, y + j, z + k, typeof c === 'function' ? c(i, j, k) : c, e); };
    const clear = (x, y, d = 3.4) => near[at(x, y)] > d && H[at(x, y)] > 1;
    const flat = (x, y, w, d) => { let m = 0; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) m = Math.max(m, zAt(x + i, y + j)); return m; };
    const plinth = (x, y, w, d, z) => { for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) for (let q = zAt(x + i, y + j); q < z; q++) set(x + i, y + j, q, 0xdfeaf6); };
    const lamp = (x, y, z, c, r) => { set(x, y, z, c, 1); light([x, y, z, c, r || 7]); };
    const house = (x, y, w, d, h, wall, roof, s) => { x |= 0; y |= 0; const z = flat(x, y, w, d); plinth(x, y, w, d, z); box(x, y, z, w, d, h, (i, j, k) => k === 1 && (i + j) % 2 && hash(i + x, j + y, 7) < .75 ? 0xffd76a : wall, 0);
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) if (i === 0 || j === 0 || i === w - 1 || j === d - 1) if ((i + j) % 2 && hash(i + x, j + y, 7) < .75) set(x + i, y + j, z + 1, 0xffd76a, 1);
      for (let k = 0; k * 2 < d + 1; k++) box(x, y + k, z + h + k, w, Math.max(1, d - 2 * k), 1, s ? roof : (i, j) => (hash(x + i, y + j, k) < .75 ? 0xffffff : roof)); if (hash(x, y, 2) < .5) light([x + w / 2, y + d, z + 1, 0xffc65a, 6]); };
    const side = (id, f, d) => { const P = runs[id], i = clamp(Math.round(f * (P.length - 1)), 2, P.length - 3), a = P[i - 2], b = P[i + 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [P[i][0] - (b[1] - a[1]) / L * d, P[i][1] + (b[0] - a[0]) / L * d]; };
    const HC = []; const hero = (key, x, y, o = {}) => { zid = o.zone || 'sea'; kind = o.giant ? GIANT : SMALL; const m = HEROES[key], b = atob(m.d), n = b.length; x = Math.round(x); y = Math.round(y); const R = m.R, foot = new Set(); for (let i = 0; i < n; i += 4) if (b.charCodeAt(i + 2) < (o.giant ? 5 : 2)) foot.add((b.charCodeAt(i) - R) + ',' + (b.charCodeAt(i + 1) - R)); { const X = {}, Y = {}; for (const f of foot) { const [i, j] = f.split(',').map(Number); (X[j] = X[j] || []).push(i); (Y[i] = Y[i] || []).push(j); } for (const j in X) for (let i = Math.min(...X[j]); i <= Math.max(...X[j]); i++) if (!Y[i] || (+j >= Math.min(...Y[i]) && +j <= Math.max(...Y[i]))) foot.add(i + ',' + j); } let z = 0; const zs = []; for (const f of foot) { const [i, j] = f.split(',').map(Number); zs.push(zAt(x + i, y + j)); } zs.sort((p, q) => p - q); z = o.z != null ? o.z : zs[Math.floor(zs.length * (o.sink == null ? .75 : o.sink))] || zAt(x, y);
      if (!o.float) for (const f of foot) { const [i, j] = f.split(',').map(Number); for (let q = zAt(x + i, y + j); q < z; q++) set(x + i, y + j, q, ZONE[o.zone || 'top'].t[q === z - 1 ? 0 : 2 + ((q - 2) / TER & 1)]); }
      let lit = 0, lx = 0, ly = 0, lz = 0, lc = 0; for (let i = 0; i < n; i += 4) { const c = m.pal[b.charCodeAt(i + 3)], X = x + b.charCodeAt(i) - R, Y = y + b.charCodeAt(i + 1) - R, Zz = z + b.charCodeAt(i + 2); set(X, Y, Zz, c & 0xffffff, c > 0xffffff); if (c > 0xffffff) { lit++; lx += X; ly += Y; lz += Zz; lc = c & 0xffffff; } }
      if (lit > 6) light([lx / lit, ly / lit, lz / lit, o.glow || lc, o.gr || 14]); HC.push([x, y, R * .8]); return z; };
    const free = (x, y) => HC.every(([a, b, r]) => Math.hypot(a - x, b - y) > r);
    const TREEC = { lantern: [0xc23a2c, 0x9a2a28], lampline: [0x3a6a50, 0x2a5040], coast: [0x3a6a7a, 0x2a5060], first: [0x3a8a62, 0x286a4a], pocket: [0x2f8f80, 0x1f6f68], glass: [0x4ab4c4, 0x2f8fa4], rime: [0x4a5cc0, 0x3444a0], top: [0x2f6e58, 0x24563f] };
    const tree = (x, y, z, h, zc = TREEC.top) => { for (let k = 0; k < h; k++) { const w = k === 0 ? 0 : k < h - 2 ? 1 : 0; const c = k === h - 1 ? 0xffffff : zc[k % 2]; set(x, y, z + k, k ? c : 0x5a3b28); if (w) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + i, y + j, z + k, c); } };
    // ---- one giant landmark a course; the small company only shows when its zone is lit ----
    const by = side, G = (key, id, f, d, o) => hero(key, ...by(id, f, d), Object.assign({ zone: id, giant: 1, sink: .5 }, o)), S = (key, id, f, d, o) => hero(key, ...by(id, f, d), Object.assign({ zone: id }, o)), small = (id) => { zid = id; kind = SMALL; };
    G('g_first', 'first', .7, 25, { sink: .35 }); S('fch1', 'first', .9, -15); S('fch1', 'first', .45, -14);
    G('g_glass', 'glass', .66, -31); S('wing2', 'glass', .3, 15); S('wing1', 'glass', .9, 22);
    G('g_couloir', 'couloir', .5, 25, { gr: 34 }); S('frame', 'couloir', .85, -20); S('neonc', 'couloir', .25, -16, { gr: 16 });
    { const [x, y] = by('pocket', 0, 0), th = SPOT.pocket.th * RAD; hero('g_pocket', x - 9 * Math.cos(th), y - 9 * Math.sin(th), { zone: 'pocket', giant: 1, sink: .3 }); } S('gonda', 'pocket', .5, 17); S('tent', 'pocket', .95, -14); S('pch', 'pocket', .95, 17);
    G('g_hoodoo', 'hoodoo', .5, 19); G('g_hoodoo2', 'hoodoo', .72, -20); S('hd0', 'hoodoo', .95, 16);
    G('g_lampline', 'lampline', .88, 13, { glow: 0xffc870, gr: 34 }); for (let f = .1; f < .85; f += .18) for (const d of [-7, 7]) if (!(f > .7 && d > 0)) S('lampb', 'lampline', f, d, { glow: 0xffb050, gr: 11 }); S('lch1', 'lampline', .72, -17, { glow: 0xffc870 }); S('lch2', 'lampline', .95, -18, { glow: 0xffc870 });
    G('g_lantern', 'lantern', .6, -28, { gr: 24 }); S('lant', 'lantern', .95, 17, { glow: 0xff9a3a, gr: 26 }); S('wtower', 'lantern', .3, 11, { glow: 0xff8a3a });
    { small('lantern'); let last = 0; for (let f = 0; f <= .8; f += .005) { const [x, y] = by('lantern', f, 9), z = zAt(x, y), T = z + 8; for (let j = 0; j < 4; j++) box(x, y + j - 1, z - 3, 3, 1, T - z + 3, 0x8a7478); if ((++last) % 5 < 2) box(x, y - 1, T, 2, 1, 2, 0xb8a4a4); } }
    G('g_coast', 'coast', .82, 25, { glow: 0xffe9a8, gr: 40 }); S('quay', 'coast', .62, -15); S('quay2', 'coast', .84, -16);
    for (const [k, th, r] of [['trawl', SPOT.coast.th - 15, 121], ['trawl2', SPOT.coast.th + 14, 122]]) hero(k, CEN + r * Math.cos(th * RAD), CEN + r * Math.sin(th * RAD), { z: 1, float: 1, zone: 'coast' });
    G('g_rime', 'rime', .97, 23, { glow: 0x7fd8ff }); for (let f = .12; f < 1; f += .2) for (const d of [-10, 10]) if (!(f > .4 && d > 0)) S('pillar', 'rime', f, d);
    // Winter Capital: three giant towers over a low city
    const tower = (X, Y, w, d, h, c, on, big) => { zid = 'capital'; kind = big ? GIANT : SMALL; X = Math.round(X); Y = Math.round(Y); const z = flat(X, Y, w, d); plinth(X, Y, w, d, z); box(X, Y, z, w, d, h, c);
      for (let k = 2; k < h - 2; k += 3) for (let q = 0; q < Math.max(w, d); q++) if (q % 3) for (const [a, b] of [[q, 0], [q, d - 1], [0, q], [w - 1, q]]) if (a < w && b < d) for (let u = 0; u < 2; u++) set(X + a, Y + b, z + k + u, on, big ? 0 : 1);
      box(X, Y, z + h, w, d, 1, 0xf4f8fd); if (big) { box(X + (w >> 1), Y + (d >> 1), z + h, 1, 1, 12, 0x1a1626); set(X + (w >> 1), Y + (d >> 1), z + h + 12, 0xff3d7f, 1); } light([X + w / 2, Y + d, z + h / 2, on, big ? 24 : 12]); HC.push([X + w / 2, Y + d / 2, w]); };
    for (const [f, d, w, h, c, on, big] of [[.5, 15, 11, 62, 0x5a4a98, 0xffd76a, 1], [.3, 27, 9, 46, 0x3f4a8a, 0x7fe8ff, 1], [.35, -13, 9, 24, 0x7a4a98, 0xff8ad8, 1], [.8, -15, 7, 20, 0x4a5488, 0xffd76a], [.98, -26, 7, 14, 0x6a4a88, 0x7fe8ff]]) { const [x, y] = by('capital', f, d); tower(x - w / 2, y - w / 2, w, w, h, c, on, big); }
    zid = 'top'; kind = WALL;
    // the horn: a crooked spire that leans out over the island, so you always know which way you face
    { const z0 = zAt(CEN, CEN) - 12, HT = 50, lean = (t) => 20 * t * t, ax = Math.cos(70 * RAD), ay = Math.sin(70 * RAD); const rad = (t, a) => Math.max(.8, 15 * Math.pow(1 - t, .8) * (1 + .13 * Math.cos(a * 3 + 1 + t * 2) + .07 * Math.cos(a * 7)));
      for (let k = 0; k < HT; k++) { const st = Math.floor(k / TER) * TER, t = st / HT, cx = CEN + ax * lean(t), cy = CEN + ay * lean(t), tn = (st + TER) / HT, nx = CEN + ax * lean(tn), ny = CEN + ay * lean(tn); for (let j = -18; j <= 40; j++) for (let i = -18; i <= 40; i++) { const x = CEN + i, y = CEN + j, d = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx), R = rad(t, a); if (d > R) continue; if (d < R - 3.2 && k % TER < TER - 1) continue;
          const q = k % TER, lit = -(Math.cos(a) + Math.sin(a)); kind = q === TER - 1 && d <= R - 1.1 ? TOP : q === 0 ? FOOT : WALL; let c = q === TER - 1 ? (d > R - 1.1 ? ZONE.top.l[(k / TER | 0) % 4 === 0 ? 1 : 0] : ZONE.top.t[lit > .3 ? 0 : lit > -.7 ? 1 : 2]) : mul(q === 0 ? ZONE.top.w[2] : q === 1 ? ZONE.top.w[3] : ZONE.top.t[q === 2 ? 3 : 1], lit > 0 ? 1.03 : lit > -.8 ? .9 : .76); set(x, y, z0 + k, c); } }
      const tx = CEN + ax * lean(.96), ty = CEN + ay * lean(.96); kind = GIANT; box(tx, ty, z0 + HT - 2, 1, 1, 14, 0x1a1626); box(tx + 1, ty, z0 + HT + 5, 9, 3, 6, 0xff3d7f, 1); }
    for (let n = 0; n < 7600; n++) { const x = 4 + hash(n, 1, 2) * 248, y = 4 + hash(n, 3, 4) * 248, z = zAt(x, y), a = Math.atan2(y - CEN, x - CEN) / RAD; if (z < 7 || z > 70 || !clear(x, y, 4) || !free(x, y)) continue; const zn = zone(x, y); if (!TREEC[zn] || zn === 'glass' || zn === 'rime') continue; if (Math.abs(off(a, 'capital')) < 18 && Math.hypot(x - CEN, y - CEN) > 72) continue; if (noise(x / 9, y / 9, 12) < .56) continue; zid = zn; kind = SMALL; tree(x, y, z, 5 + (hash(n, 5, 6) * 5 | 0), TREEC[zn]); }
    let zmax = 0; for (let z = 0; z < ZTOP; z++) if (real[z].length) zmax = z;
    // the lowest and highest level drawn at each cell, so a close look only draws the slices it can see
    const lo = new Uint8Array(N * N).fill(255), hi = new Uint8Array(N * N); real.forEach((L, z) => { for (const v of L) { if (z < lo[v[0]]) lo[v[0]] = z; hi[v[0]] = z; } });
    return { H, runs, cutRuns, real, lights, zmax: zmax + 1, lo, hi };
  })();
  function mul(c, f) { return (Math.min(255, (c >> 16) * f) << 16) | (Math.min(255, (c >> 8 & 255) * f) << 8) | Math.min(255, (c & 255) * f); }
  const hex = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  // ---- slices per time of day ----
  const TOD = {
    day: { m: [1, 1, 1], sky: [0x3f9fe8, 0x5cb4f0, 0x7cc8f6, 0x9fdaf9], glow: 0 },
    dusk: { m: [1.02, .78, .86], sky: [0x3a2a6a, 0x6b3a8a, 0xb84a88, 0xf0785a], glow: .35 },
    night: { m: [.5, .53, .88], sky: [0x0d1030, 0x141a44, 0x1c2658, 0x26346c], glow: .62 },
  };
  // Two stacks per time of day. quiet: the whole island in a few close tones of the sky, big shapes only. lit: one course's
  // zone in full colour, cropped to its box and laid over the quiet one, so only the run you picked shouts.
  const HUSH = { day: [0x86b4dc, .74], dusk: [0x744684, .74], night: [0x232c5e, .76] };
  const SL = {};
  const GIANTC = { first: 0x8a6248, glass: 0x9fe4ee, couloir: 0x4a3c70, pocket: 0x5c6f8a, hoodoo: 0xb85a38, lampline: 0x7a6248, lantern: 0x8a3c40, coast: 0xb8c4d0, capital: 0x5a5490, rime: 0x9aa8dc, top: 0xe0608c };
  function quietOf(c, zn, k, tod, cap) { const [to, t] = HUSH[tod]; if (k === SEA) return mulT(c, tod);
    const b = k === GIANT ? (cap ? mix(GIANTC[zn] || c, 0xffffff, .45) : GIANTC[zn] || c) : k === TOP ? ZONE[zn].t[1] : k === WALL ? mix(ZONE[zn].t[2], ZONE[zn].w[2], .45) : ZONE[zn].w[2]; return mix(mulT(b, tod), to, k === GIANT ? t - .06 : t); }
  const roof = new Map(); M.real.forEach((L, z) => { for (const v of L) if (v[4] === GIANT) roof.set(v[0], z); });
  const BYZONE = {}; M.real.forEach((L, z) => { for (const v of L) { const Q = BYZONE[v[3]] || (BYZONE[v[3]] = Array.from({ length: M.zmax }, () => [])); Q[z].push(v); } });
  // each slice is cropped to what is on it, so the high ones cost next to nothing to draw
  function build(tod, only) { const s = (only ? BYZONE[only] : M.real.slice(0, M.zmax)).map((L, z) => { let x0 = N, y0 = N, x1 = 0, y1 = 0; const K = only ? L : L.filter((v) => v[4] !== SMALL); if (!K.length) return null;
      for (const [k] of K) { const x = k % N, y = k / N | 0; if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; }
      const W = x1 - x0, D = y1 - y0, cv = document.createElement('canvas'); cv.width = W; cv.height = D; const g = cv.getContext('2d'), im = g.createImageData(W, D), d = im.data;
      for (const [k, c, e, zn, kd] of K) { const q = only ? (e ? c : litT(c, tod)) : quietOf(c, zn, kd, tod, roof.get(k) === z), o = (((k / N | 0) - y0) * W + k % N - x0) * 4; d[o] = q >> 16; d[o + 1] = q >> 8 & 255; d[o + 2] = q & 255; d[o + 3] = 255; }
      g.putImageData(im, 0, 0); cv.x0 = x0; cv.y0 = y0; return cv; }); return { s }; }
  function slices(tod, only) { const k = tod + (only || ''); if (SL[k]) return SL[k]; if (only) { const old = Object.keys(SL).filter((q) => SL[q].lit); if (old.length > 11) delete SL[old[0]]; } const A = build(tod, only); A.lit = !!only; if (only) A.top = A.s.reduce((m, c, z) => c ? z : m, 0); return (SL[k] = A); }
  // ---- clouds: chunky voxel puffs, stacked slice by slice with the mountain so whatever stands in front of one covers it ----
  // They hold their place on screen while the mountain turns behind them. They float part way up, so the foot of the
  // mountain and the sea stay clear. The side facing you has none and solid puffs cover the rest. view.fog 0..1 grows them in.
  const PUFF_H = 11, PUFF_S = 64, PUFFS = {};
  function puffs(tod) { // [shape][level] canvases
    if (PUFFS[tod]) return PUFFS[tod]; const out = [];
    for (let v = 0; v < 5; v++) { const lobes = []; for (let k = 0; k < 6; k++) lobes.push([(hash(v, k, 41) - .5) * 34, (hash(v, k, 42) - .5) * 16, 8 + hash(v, k, 43) * 8, .55 + hash(v, k, 44) * .45]); lobes.push([0, 0, 16, 1]); const L = [];
      for (let k = 0; k < PUFF_H; k++) { const cv = document.createElement('canvas'); cv.width = cv.height = PUFF_S; const g = cv.getContext('2d'), u = k / (PUFF_H - 1); const c = [0x9cbcdc, 0xb4d0ea, 0xcfe3f5, 0xdcebf8][Math.min(3, Math.floor(u * 4))]; g.fillStyle = hex(mix(mulT(c, tod), TOD[tod].sky[2], tod === 'day' ? .15 : .55));
        for (let y = 0; y < PUFF_S; y += 2) for (let x = 0; x < PUFF_S; x += 2) { const px = x + 1 - PUFF_S / 2, py = y + 1 - PUFF_S / 2; for (const [lx, ly, R, hh] of lobes) { const q = u / hh; if (q > 1) continue; if (Math.hypot(px - lx, py - ly) < R * Math.sqrt(1 - q * q * .92)) { g.fillRect(x, y, 2, 2); break; } } } L.push(cv); }
      out.push(L); }
    return (PUFFS[tod] = out);
  }
  const BANKS = (() => { const B = []; // [angle from the side facing you, distance out, height, size, shape]
    for (const m of [-1, 1]) [[56, 88, 26, .8], [60, 62, 44, .85], [74, 100, 28, .95], [78, 74, 46, 1.05], [92, 96, 32, 1.05], [96, 62, 58, 1.05], [112, 100, 34, 1], [118, 72, 54, 1.05], [138, 92, 40, 1], [160, 80, 50, 1]].forEach(([a, r, z, k], n) => B.push([m * a, r + (m > 0 ? 4 : 0), z, k, (n + (m > 0 ? 2 : 0)) % 5]));
    return B; })();
  // view: { x, y, z (what sits at the screen point sx, sy), yaw, zoom, tod, zones, routes, fog, t }
  const SQ0 = .56, LIFT0 = .95; // how far the ground is tipped towards you, and how tall a level is, in cells (view.sqy, view.lift: another tilt)
  function projector(v) { const c = Math.cos(v.yaw), s = Math.sin(v.yaw), Z = v.zoom, SQY = v.sqy || SQ0, LIFT = v.lift || LIFT0; return (x, y, z) => { const dx = x - v.x, dy = y - v.y, zz = (z - v.z) * LIFT; return [v.sx + Z * (dx * c - dy * s), v.sy + Z * ((dx * s + dy * c) * SQY - zz)]; }; }
  // The time of day can be between two: view.tod is a name, or weights such as { day: .3, night: .7 }.
  const weights = (t) => typeof t === 'string' ? { [t]: 1 } : t;
  const blendT = (W, f) => { let R = 0, G = 0, B = 0; for (const q in W) { const c = f(q), k = W[q]; R += (c >> 16) * k; G += (c >> 8 & 255) * k; B += (c & 255) * k; } return (Math.round(R) << 16) | (Math.round(G) << 8) | Math.round(B); };
  // view.zones: [{ id, lit 0..1, out }], the runs in full colour. The colour pours down from the top as lit grows, and with
  // out set it drains away downhill too. view.routes: [{ id, a, b, done }], the part of a line that is drawn.
  function drawMountain(g, w, h, v) {
    const W = weights(v.tod), days = Object.keys(W).filter((q) => W[q] > .004).sort((a, b) => W[b] - W[a]); let sum = 0; const A = days.map((q) => { sum += W[q]; return [slices(q), W[q] / sum, q]; });
    const zones = v.zones.filter((q) => q.lit > 0).map((q) => ({ ...q, O: slices(GEO[q.id].tod, q.id) })), SOFT = 8;
    const Z = v.zoom, c = Math.cos(v.yaw) * Z, s = Math.sin(v.yaw) * Z, P = projector(v), SQY = v.sqy || SQ0, LIFT = v.lift || LIFT0;
    g.imageSmoothingEnabled = false;
    // close up: only the cells and slices on screen
    let near = null, z0 = 0, z1 = M.zmax; if (Z > 5) { const r = Math.hypot(Math.max(v.sx, w - v.sx), Math.max(v.sy, h - v.sy) / SQY) / Z + 6 + 40 * LIFT / SQY, a = Math.max(0, Math.floor(v.x - r)), b = Math.max(0, Math.floor(v.y - r)), e = Math.min(N, Math.ceil(v.x + r)), f = Math.min(N, Math.ceil(v.y + r)); near = [a, b, e, f]; z0 = 255; z1 = 0;
      for (let y = b; y < f; y++) for (let x = a; x < e; x++) { const k = y * N + x; if (M.hi[k] > z1) z1 = M.hi[k]; if (M.lo[k] < z0) z0 = M.lo[k]; } z1 = Math.min(M.zmax, z1 + 1); }
    const put = (C) => { if (!near) { g.drawImage(C, C.x0 - v.x, C.y0 - v.y); return; } const a = Math.max(C.x0, near[0]), b = Math.max(C.y0, near[1]), W = Math.min(C.x0 + C.width, near[2]) - a, D = Math.min(C.y0 + C.height, near[3]) - b; if (W > 0 && D > 0) g.drawImage(C, a - C.x0, b - C.y0, W, D, a - v.x, b - v.y, W, D); };
    const fogAt = [], F = v.fog || 0; // the puffs' levels, by slice
    if (F > 0) { const S = days.map((q) => puffs(q)), c0 = Math.cos(v.yaw), s0 = Math.sin(v.yaw), T = v.t || 0; BANKS.forEach(([a, r, z, k, sh], n) => { const w = (90 + a + Math.sin(T * .13 + n * 1.7) * 2) * RAD, X = Math.cos(w) * r, Y = Math.sin(w) * r; // turned back into the map's own frame
      const x = CEN + X * c0 + Y * s0, y = CEN - X * s0 + Y * c0, g0 = clamp(F * 1.5 - hash(n, 7, 7) * .5), sz = k * smooth(g0); if (sz < .15) return; const z1 = Math.round(z + Math.sin(T * .4 + n) * 1.2) + 1; for (let q = 0; q < PUFF_H; q++) (fogAt[Math.max(0, z1 + q)] || (fogAt[Math.max(0, z1 + q)] = [])).push([x, y, z1 + q, sz, S.map((p) => p[sh][q])]); }); }
    const base = P(v.x, v.y, 0)[1], dy = Z * LIFT, reps = Math.max(1, Math.ceil(dy * .999)), yOf = (z) => Math.round(base - z * dy);
    const slab = (z, col) => { g.setTransform(c, s * SQY, -s, c * SQY, v.sx, base - z * dy); g.fillStyle = col; g.beginPath(); g.arc(CEN - v.x, CEN - v.y, 127, 0, 7); g.fill(); }; // what it stands on
    for (let k = -8; k < 0; k++) slab(k, hex(blendT(W, (q) => mulT(k > -3 ? 0x2f86b8 : 0x1c5c8c, q))));
    for (let z = z0; z < z1; z++) { const y0 = yOf(z), tall = Math.max(1, y0 - yOf(z + 1)); // as many times as it takes to reach the next slice
      for (let q = 0; q < tall; q++) { g.setTransform(c, s * SQY, -s, c * SQY, v.sx, y0 - q);
        for (const [Q, al] of A) if (Q.s[z]) { g.globalAlpha = al; put(Q.s[z]); }
        for (const { O, lit, out } of zones) if (O.s[z]) { const front = (lit2) => clamp((lit2 * (O.top + SOFT) - (O.top - z)) / SOFT), al = out ? 1 - front(1 - lit) : front(lit); if (al > 0) { g.globalAlpha = al; put(O.s[z]); } } g.globalAlpha = 1; }
      if (fogAt[z]) for (const [x, y, zz, sz, ims] of fogAt[z]) { const [X, Y] = P(x, y, zz), q = Z * sz * PUFF_S / 2; g.setTransform(1, 0, 0, 1, 0, 0); for (let e = 0; e < reps; e++) ims.forEach((im, i) => { g.globalAlpha = A[i][1]; g.drawImage(im, Math.round(X - q), Math.round(Y - q * SQY - e), Math.round(2 * q), Math.round(2 * q * SQY)); }); g.globalAlpha = 1; } }
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const { id, lit } of zones) { const gl = TOD[GEO[id].tod].glow * lit; if (!gl) continue; g.globalCompositeOperation = 'lighter'; const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw); for (const [x, y, z, col, r, zn] of M.lights) { if (zn !== id) continue; const f = ((x - CEN) * sn + (y - CEN) * cs) / 40; if (f < 0) continue; const [px, py] = P(x, y, z), R = r * Z; g.globalAlpha = gl * Math.min(1, f) * .5; g.drawImage(glowSprite(col), px - R, py - R * .8, 2 * R, 1.6 * R); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const q of v.routes) route(g, P, v, q);
    return P;
  }
  // One look for every run: white core, the course's colour, a dark edge; a start gate at the top, a chequered flag at the
  // foot. a..b: the part drawn. done: the part already ridden, filled with the course's colour.
  function route(g, P, v, { id, a, b, done }) { if (b <= a) return; const R = M.runs[id], n = Math.floor(b * R.length), col = hex(SPOT[id].col), r = Math.max(2, Math.round(v.zoom * 1.5)), Q = []; let q0 = null;
    for (let i = Math.floor(a * R.length); i < n; i++) { const q1 = P(...R[i]), st = q0 ? Math.max(1, Math.ceil(Math.hypot(q1[0] - q0[0], q1[1] - q0[1]))) : 1; for (let e = 1; e <= st; e++) Q.push([q0 ? lerp(q0[0], q1[0], e / st) : q1[0], q0 ? lerp(q0[1], q1[1], e / st) : q1[1], i / R.length]); q0 = q1; }
    for (const [grow, c] of [[4, '#161422'], [2, col], [0, '#fff']]) { const k = r + grow; for (const [x, y, u] of Q) { g.fillStyle = !grow && done && u < done ? col : c; g.fillRect(Math.round(x - k / 2), Math.round(y - k / 2), k, k); } }
    const post = (x, y, hh) => { g.fillStyle = '#161422'; g.fillRect(x - 1, y - hh, 3, hh + 1); };
    if (a < .08) { const [x, y] = P(...R[0]).map(Math.round), W = 6 + r; post(x - W, y, 13); post(x + W, y, 13); g.fillStyle = '#161422'; g.fillRect(x - W - 1, y - 17, 2 * W + 3, 7); g.fillStyle = col; g.fillRect(x - W, y - 16, 2 * W + 1, 5); }
    if (b >= 1) { const [x, y] = P(...R[R.length - 1]).map(Math.round); g.fillStyle = '#161422'; g.fillRect(x, y - 18, 2, 19); g.fillRect(x + 1, y - 19, 14, 11); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? '#161422' : '#fff'; g.fillRect(x + 2 + i * 3, y - 18 + j * 3, 3, 3); } } }
  function litT(c, t) { return t === 'night' ? mix(mulT(c, t), c, .6) : mulT(c, t); }
  function mulT(c, t) { const m = TOD[t].m, q = (v) => Math.min(255, Math.round(v)); return (q((c >> 16) * m[0]) << 16) | (q((c >> 8 & 255) * m[1]) << 8) | q((c & 255) * m[2]); }
  const GS = {}; function glowSprite(c) { if (GS[c]) return GS[c]; const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), G = g.createRadialGradient(16, 16, 0, 16, 16, 16); G.addColorStop(0, hex(c)); G.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = G; g.fillRect(0, 0, 32, 32); return (GS[c] = cv); }

  // ---- sky, snow and Kiko ----
  function sky(g, w, h, tod, hor = .62) {
    const W = weights(tod); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let k = 0; k < 4; k++) { const y = Math.round(h * hor * k / 4); g.fillStyle = hex(blendT(W, (q) => TOD[q].sky[k])); g.fillRect(0, y, w, h - y); if (k) for (let x = 0; x < w; x += 2) g.fillRect(x, y - 1, 1, 1); }
    if (W.night) { g.globalAlpha = W.night; for (let n = 0; n < 60; n++) { g.fillStyle = hash(n, 1, 1) < .3 ? '#fff' : '#8a96d0'; g.fillRect(hash(n, 2, 1) * w | 0, hash(n, 3, 1) * h * hor * .9 | 0, 1, 1); } g.globalAlpha = 1; }
  }
  function snowfall(g, w, h, t, n = 26) {
    g.fillStyle = '#fff';
    for (let i = 0; i < n; i++) { const v = 14 + hash(i, 1, 6) * 26, x = (hash(i, 2, 6) * w + Math.sin(t * .8 + i) * 6 + t * 7) % w, y = (hash(i, 3, 6) * h + t * v) % h; g.globalAlpha = .45 + .5 * hash(i, 4, 6); g.fillRect(x | 0, y | 0, i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
    g.globalAlpha = 1;
  }
  // Kiko's frames (MTN_RIDER), one canvas each, on a white copy of himself one pixel fatter so he reads on any slope
  const FR = { ride: 0, grind: 1, crouch: 2, tuck: 3, flip: [4, 16], spin: [20, 12] };
  const KIKO = (() => {
    const { S, n, pal, d } = MTN_RIDER, b = atob(d), px = new Uint8Array(S * S * n); let at = 0;
    for (let i = 0; i < b.length; i += 2) { px.fill(b.charCodeAt(i + 1), at, at + b.charCodeAt(i)); at += b.charCodeAt(i); }
    return Array.from({ length: n }, (_, f) => {
      const c = document.createElement('canvas'), W = S + 2; c.width = c.height = W; const g = c.getContext('2d'), im = g.createImageData(W, W), q = im.data;
      const put = (x, y, v) => { const o = (y * W + x) * 4; q[o] = v >> 16; q[o + 1] = v >> 8 & 255; q[o + 2] = v & 255; q[o + 3] = 255; };
      for (const halo of [1, 0]) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = px[(f * S + y) * S + x]; if (!v) continue; if (halo) { put(x, y + 1, 0xffffff); put(x + 2, y + 1, 0xffffff); put(x + 1, y, 0xffffff); put(x + 1, y + 2, 0xffffff); } else put(x + 1, y + 1, pal[v - 1]); }
      g.putImageData(im, 0, 0); return c;
    });
  })();
  function rider(g, f, x, y, dir) { x = Math.round(x); y = Math.round(y); if (dir < 0) { g.setTransform(-1, 0, 0, 1, x, y); g.drawImage(KIKO[f], -24, -24); g.setTransform(1, 0, 0, 1, 0, 0); } else g.drawImage(KIKO[f], x - 24, y - 24); }

  // ---- Kiko's trip from one gate to the next ----
  // k holds where he is on the mountain: th (angle, never wrapped), r and z.
  //   chute: the next gate is lower. lift: it is higher, so a hook on a cable takes him up. flip: about level, one big air.
  // A new trip can start from wherever the last one had got to.
  const TAU = 2 * Math.PI, nearTo = (a, to) => a + Math.round((to - a) / TAU) * TAU, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const ease = (a, b, t) => smooth(clamp((t - a) / (b - a)));
  const gateOf = (id) => { const [x, y, z] = M.runs[id][0]; return { th: Math.atan2(y - CEN, x - CEN), r: Math.hypot(x - CEN, y - CEN), z }; };
  const atGate = (id) => ({ ...gateOf(id), id, u: 1, open: 0, hook: 0, land: 9 });
  const footOf = (id) => { const R = M.runs[id], [x, y, z] = R[R.length - 1]; return { th: Math.atan2(y - CEN, x - CEN), r: Math.hypot(x - CEN, y - CEN), z }; };
  function trip(k, id, face) { // face: the angle that will be at the front, never wrapped, so he goes round the same way as the mountain
    const b = gateOf(id); b.th = nearTo(b.th, face);
    const a = { th: k.th, r: k.r, z: k.z }; if (Math.abs(b.th - a.th) > Math.PI) a.th = nearTo(a.th, b.th);
    const dz = b.z - a.z, far = Math.abs(b.th - a.th), moving = k.u < 1;
    // the lift is only for a short hop that starts at a gate: a cable strung half way round the mountain is a mess
    return { ...k, foot: false, th: a.th, id, a, b, mode: dz < -10 ? 'chute' : dz > 10 && !moving && far < 1.2 ? 'lift' : 'flip', moving, u: 0, T: clamp(.95 + far * .28, 1.05, 1.6), land: 0 };
  }
  function pathAt(k, u) {
    const { a, b } = k, e = k.moving ? 1 - (1 - u) ** 2.2 : smooth(u), hop = Math.sin(Math.PI * u);
    const z = k.mode === 'flip' ? lerp(a.z, b.z, e) + 30 * hop : k.mode === 'lift' ? lerp(a.z, b.z, e) + 7 * hop : k.sky ? lerp(a.z, b.z, 1 - (1 - u) ** 1.6) : lerp(a.z, b.z, smooth(clamp((u - .12) / .88))) + 15 * Math.sin(Math.PI * clamp(u / .55));
    return { th: lerp(a.th, b.th, e), r: lerp(a.r, b.r, e) + (k.sky ? 0 : 9 * hop), z };
  }
  function stepTrip(k, dt) {
    if (k.u >= 1) { k.land += dt; k.open = Math.max(0, k.open - dt / .12); k.hook = 0; return; }
    k.u = Math.min(1, k.u + dt / k.T); Object.assign(k, pathAt(k, k.u)); if (k.u >= 1) { Object.assign(k, k.b); k.sky = false; }
    const on = k.mode === 'chute' && (k.sky || k.u > .2) && k.u < .95; k.open = clamp(k.open + (on ? dt / .22 : -dt / .12)); k.hook = k.mode === 'lift' ? 1 : 0;
  }
  const world = (P, q) => P(CEN + q.r * Math.cos(q.th), CEN + q.r * Math.sin(q.th), q.z);
  function drawKiko(g, P, k, t, yaw) {
    let [x, y] = world(P, k); if (Math.sin(k.th + yaw) < -.25) return; // round the back
    const col = SPOT[k.id].col, dir = k.b && k.b.th > k.a.th ? -1 : 1, ink = '#161422', dot = (X, Y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(X), Math.round(Y), w, h); };
    if (k.hook) { // the cable, from where he got on to the next gate
      let p0 = null; for (let i = 0; i <= 30; i++) { const p = world(P, pathAt(k, i / 30)); if (p0) { const n = Math.ceil(Math.hypot(p[0] - p0[0], p[1] - p0[1])); for (let e = 0; e < n; e++) dot(lerp(p0[0], p[0], e / n), lerp(p0[1], p[1], e / n) - 47, 2, 2, ink); } p0 = p; }
      for (const u of [0, 1]) { const [X, Y] = world(P, pathAt(k, u)); dot(X - 2, Y - 50, 5, 51, ink); dot(X - 1, Y - 49, 3, 49, hex(col)); }
      dot(x - 5, y - 50, 11, 7, ink); dot(x - 4, y - 49, 9, 5, '#ffe14d'); dot(x - 1, y - 43, 3, 13, ink); dot(x - 8, y - 32, 17, 4, ink); dot(x - 7, y - 31, 15, 2, '#ffe14d');
    }
    if (k.open > 0) { // the parachute, in the next run's colour
      const o = smooth(k.open), sway = Math.sin(t * 5) * 2.5 * o, RX = Math.round(7 + 17 * o), RY = Math.round(5 + 12 * o), cx = x - sway, cy = y - 26 - 13 * o;
      for (const m of [-1, -.35, .35, 1]) for (let e = 0; e <= 1; e += .06) dot(lerp(cx + m * RX * .92, x + m * 4, e), lerp(cy, y - 17, e), 1, 1, ink);
      for (const pass of [0, 1]) for (let j = -RY; j <= 2; j++) { const u = j > 0 ? 1 : Math.sqrt(1 - (j / RY) ** 2), w = Math.round(RX * u); for (let i = -w; i <= w; i++) { const gore = Math.floor((i / Math.max(1, w) + 1) * 2.499); if (!pass) dot(cx + i - 1, cy + j - 1, 3, 3, ink); else if (j <= 0 || (i + RX) % 10 < 7) dot(cx + i, cy + j, 1, 1, gore % 2 ? '#ffffff' : hex(j < -RY * .55 ? mix(col, 0xffffff, .3) : col)); } }
      x += sway * .4;
    }
    let f; if (k.u >= 1) f = k.land < .16 || (k.land > 1 && Math.sin(t * 2.4) > .7) ? FR.crouch : FR.ride;
    else if (k.mode === 'flip') f = k.u < .1 ? FR.crouch : FR.flip[0] + clamp(Math.floor(smooth(clamp((k.u - .1) / .8)) * 16), 0, 15);
    else f = k.u < .1 && !k.sky ? FR.crouch : k.mode === 'lift' ? FR.ride : k.open < .5 ? FR.tuck : FR.ride;
    if (k.u >= 1 && k.land < .45) for (let n = 0; n < 14; n++) { const q = k.land / .45, a = hash(n, 3, 3) * 2 - 1, s = q < .6 ? 3 : 2; dot(x + a * (6 + 24 * q) - 1, y - Math.sin(Math.PI * Math.min(1, q * 1.1)) * (4 + 12 * hash(n, 5, 5)), s, s, n % 3 ? '#ffffff' : '#cfe3f5'); } // the stomp
    rider(g, f, x, y - 12, dir);
  }

  // ---- state, and stepping it ----
  const IDS = Object.keys(SPOT), DAYS = ['day', 'dusk', 'night'], only = (d) => Object.fromEntries(DAYS.map((q) => [q, q === d ? 1 : 0]));
  const g = cv.getContext('2d', { alpha: false });
  const S = { on: false, w: 0, h: 0, wide: false, calm: false, id: '', v: null, vel: {}, yawT: 0, w3: {}, Z: {}, k: null, arm: 1, sign: null, pins: [], held: false, go: false, ride: null, t: 0, old: null, first: true };
  // the camera over a course, and where on the screen it looks
  const target = (id) => { const R = M.runs[id], m = R[R.length >> 1]; return { x: lerp(CEN, m[0], .55), y: lerp(CEN, m[1], .55), z: lerp(46, m[2], .6), yaw: (90 - SPOT[id].th) * RAD, zoom: 1.25 }; };
  const scale = () => S.wide ? S.h / 270 : Math.min(S.w / 180, S.h / 330); // the pictures were tuned at 480 x 270 and 180 x 360
  const cam = () => S.wide ? [.68, .54, .9 * scale()] : [.5, .58, scale()];
  // everything at rest on one course
  function settle(id) {
    S.id = id; S.v = target(id); S.vel = {}; S.yawT = S.v.yaw; S.w3 = only(GEO[id].tod); S.Z = { [id]: { lit: 1, a: 0, b: 1 } };
    S.k = atGate(id); S.k.th = nearTo(S.k.th, Math.PI / 2 - S.yawT); S.arm = 1; S.go = false; S.ride = null;
  }
  // Change course. Nothing is cut: the camera, Kiko, the light and the colour all head for the new one from wherever they
  // are now, so a second press half way through simply bends the move.
  function setCourse(id) {
    if (S.ride || S.H) return;
    if (id === S.id) { S.yawT = S.v.yaw + wrap(target(id).yaw - S.v.yaw); return; }
    S.go = false; const turn = wrap(target(id).yaw - S.yawT), yaw = S.v.yaw;
    if (S.calm) { snap(); settle(id); if (S.held) S.v.yaw = S.yawT = yaw; }
    else { S.id = id; S.yawT += turn; S.k = trip(S.k, id, Math.PI / 2 - S.yawT); slices(GEO[id].tod, id); slices(GEO[id].tod); const z = S.Z[id]; S.Z[id] = { lit: z ? z.lit : 0, a: 0, b: 0 }; }
    post({ k: 'sel', id, dir: S.calm ? 0 : turn > 0 ? 1 : -1 });
  }
  // reduced motion: keep the last picture and fade it out over the new one
  function snap() { const c = document.createElement('canvas'); c.width = S.w; c.height = S.h; c.getContext('2d').drawImage(cv, 0, 0); S.old = { c, a: 1 }; }
  // whichever course is nearest the front, sticking to the picked one until another is clearly nearer
  const front = () => { const a = 90 - S.v.yaw / RAD, off = (k) => Math.abs(((a - SPOT[k].th) % 360 + 540) % 360 - 180), b = IDS.reduce((b, k) => off(k) < off(b) ? k : b); return off(b) + 4 < off(S.id) ? b : S.id; };
  function spring(q, to, dt, w) { const d = S.v[q] - to, u = ((S.vel[q] || 0) + w * d) * dt, e = Math.exp(-w * dt); S.vel[q] = ((S.vel[q] || 0) - w * u) * e; S.v[q] = to + (d + u) * e; } // soft start and stop
  // the pole from the name sign to the start gate (canvas pixels); arm 0..1, how much of it is there
  function pole(x, y) {
    const r = S.sign; if (!r || S.arm <= 0) return; const [X, Y, W, H] = r; g.fillStyle = '#161422';
    if (S.wide) { if (y > Y && y < Y + H) g.fillRect(X + W - 1, Math.round(clamp(y, Y + 3, Y + H - 4)), Math.round(Math.max(0, x - 9 - X - W) * S.arm), 2); }
    else g.fillRect(Math.round(clamp(x, X + 3, X + W - 4)), Y + H - 1, 2, Math.round(Math.max(0, y - Y - H) * S.arm));
  }
  // a frame of picking
  function pick(dt) {
    const T = target(S.id), v = S.v, d = dt * (S.go ? 1.8 : 1), k = S.k, [cx, cy, cz] = cam();
    for (const q of ['x', 'y', 'z']) spring(q, T[q], d, 5);
    if (!S.held) spring('yaw', S.yawT + (S.calm ? 0 : Math.sin(S.t * .4) * .05), d, 5);
    spring('zoom', T.zoom - .15 * clamp(Math.abs(S.vel.yaw || 0) / 1.6), d, 7);
    stepTrip(k, d);
    { const q = GEO[S.id].tod, a = S.w3[q], b = Math.min(1, a + d / .95); for (const o of DAYS) S.w3[o] = o === q ? b : a < 1 ? S.w3[o] * (1 - b) / (1 - a) : 0; }
    for (const id in S.Z) { // the colour pours down the new run as Kiko gets there and drains off the old one
      const z = S.Z[id];
      if (id === S.id) { if (k.u > .4 || S.held) z.lit = Math.min(1, z.lit + d / .65); if (k.u >= 1) z.b = Math.min(1, z.b + d / .4); }
      else { z.a = Math.min(z.b, z.a + d / .3); z.lit -= d / .55; if (z.lit <= 0 && z.a >= z.b) delete S.Z[id]; }
    }
    S.arm = k.u < 1 ? Math.max(0, S.arm - d / .15) : Math.min(1, S.arm + d / .25);
    sky(g, S.w, S.h, S.w3);
    const P = drawMountain(g, S.w, S.h, { x: v.x, y: v.y, z: v.z, yaw: v.yaw, sx: Math.round(S.w * cx), sy: Math.round(S.h * cy), zoom: v.zoom * cz, tod: S.w3, fog: 1, t: S.calm ? 0 : S.t,
      zones: Object.entries(S.Z).map(([id, z]) => ({ id, lit: Math.max(0, z.lit), out: id !== S.id })), routes: Object.entries(S.Z).map(([id, z]) => ({ id, a: z.a, b: z.b })) });
    const at = MTN_ROUND.indexOf(S.id), n = MTN_ROUND.length; // where to tap for the run either side
    S.pins = [at - 1, at + 1].map((q) => { const id = MTN_ROUND[(q + n) % n], p = M.runs[id][M.runs[id].length * .4 | 0], [x, y] = P(p[0], p[1], p[2] + 6); return { id, x, y }; });
    const [x, y] = P(...M.runs[S.id][0]); pole(x, y - 14); drawKiko(g, P, k, S.t, v.yaw);
    if (S.go && k.u >= 1 && S.Z[S.id].b >= 1) { S.go = false; S.ride = { t: 0, p: S.p || 0, at: 0, said: -1, quick: S.quick }; S.quick = false; }
  }
  // a frame of riding in: the same camera, pushed into the run. He keeps carving and hopping on the clock, so a slow part
  // of the build slows him down but never stops the picture.
  function rideIn(dt) {
    const Q = S.ride, id = S.id, R = M.runs[id], [cx, cy, cz] = cam(), Z = scale(), v = S.v; Q.t += dt;
    if (Q.quick && Q.p >= 1) { // a run that is already built: straight into its gate
      const k = ease(0, .6, Q.t), r = R[0], zm = Math.exp(lerp(Math.log(v.zoom * cz), Math.log(9 * Z), k)), P = projector({ ...v, zoom: v.zoom * cz, sx: Math.round(S.w * cx), sy: Math.round(S.h * cy) }), p = P(...r); sky(g, S.w, S.h, GEO[id].tod);
      const P2 = drawMountain(g, S.w, S.h, { x: r[0], y: r[1], z: r[2], sx: lerp(p[0], S.w / 2, k), sy: lerp(p[1], S.h * .6, k), yaw: v.yaw, zoom: zm, tod: GEO[id].tod, fog: 1 - k, t: S.t, zones: [{ id, lit: 1 }], routes: [{ id, a: 0, b: 1 }] });
      const q = P2(...r); rider(g, FR.crouch, q[0], q[1] - 12, 1); if (Q.t >= .6 && !Q.over) { Q.over = true; post({ k: 'in' }); } return;
    }
    if (Q.t > .55) Q.at = Math.min(Q.p >= 1 ? 1 : .97, Q.at + Math.min(dt / .85, Math.max(0, Q.p - Q.at) * (1 - Math.exp(-dt * 5)) + (Q.p >= 1 ? dt * .5 : .012 * dt * (1 - Q.at))));
    const k = S.calm ? 1 : ease(.1, 1.1, Q.t), ride = Q.at, pi = Math.min(R.length - 1, Math.floor(ride * R.length)), here = R[pi], mid = R[R.length >> 1], to = (q) => lerp(mid[q], here[q], .7), tod = GEO[id].tod;
    sky(g, S.w, S.h, tod);
    const P = drawMountain(g, S.w, S.h, { x: lerp(v.x, to(0), k), y: lerp(v.y, to(1), k), z: lerp(v.z, to(2), k), sx: Math.round(S.w * lerp(cx, .5, k)), sy: Math.round(S.h * lerp(cy, S.wide ? .52 : .6, k)), yaw: v.yaw, zoom: lerp(v.zoom * cz, (S.wide ? 2.1 : 1.8) * Z, k), tod, fog: 1 - ease(0, 1, Q.t), t: S.calm ? 0 : S.t, zones: [{ id, lit: 1 }], routes: [{ id, a: 0, b: 1, done: ride }] });
    const G0 = P(...R[0]); pole(G0[0], G0[1] - 14);
    const [x, y] = P(...here), q = P(...R[Math.min(R.length - 1, pi + 5)]), hop = Math.max(0, Q.t - .55) * 3.5, air = S.calm || ride > .97 ? 0 : Math.max(0, Math.sin(hop)), dir = q[0] < x ? -1 : 1;
    if (air < .15 && Q.t > .55 && !S.calm) for (let k = 0; k < 9; k++) { g.fillStyle = '#fff'; g.fillRect(Math.round(x - dir * (4 + hash(k, S.t * 20 | 0, 1) * 16)), Math.round(y - hash(k, S.t * 20 | 0, 2) * 9), 2, 2); }
    rider(g, Q.t < .55 ? FR.crouch : air > .15 ? FR.spin[0] + clamp(Math.floor(hop % Math.PI / Math.PI * 12), 0, 11) : FR.tuck, x, y - 12 - air * 16, dir);
    if (!S.calm) snowfall(g, S.w, S.h, S.t);
    const said = Math.floor(ride * 100); if (said !== Q.said) { Q.said = said; post({ k: 'at', p: ride }); }
    if (ride >= 1 && !Q.over) { Q.over = true; post({ k: 'in' }); }
  }
  // ---- the way back from a finish ----
  // One move with no cut, all of it hung on Kiko's spot. plate is the game's own picture of the finish, much wider than
  // the screen and without Kiko. It lies on the snow at the foot of his run, so at t = 0 the screen looks just as the game
  // left it. He jumps; the camera goes up with him, the picture breaks up into the mountain's blocks, and because the game
  // looks downhill and the mountain looks uphill the camera comes round half a turn while it is overhead. Then it tips
  // back to the level select's own view, he lands, and the line he rode lights up from his feet to the start gate.
  //   m: { id, calm, plate, px, py (his spot on it), sq (how far the game tips the ground), q (canvas pixels a game unit),
  //        cell (game units a mountain cell), x, y (his spot on the canvas), kiko, kx, ky (his picture and its spot) }
  const HOME = { JUMP: .2, LAND: 2.15, END: 2.75, BLOCK: 26 }; // s; BLOCK: game units a block of the picture breaks into
  function homeStart(m) {
    const R = M.runs[m.id], n = R.length, a = R[Math.max(0, n - 14)], b = R[n - 1], T = target(m.id), yaw0 = -Math.PI / 2 - Math.atan2(b[1] - a[1], b[0] - a[0]);
    const c = document.createElement('canvas'); c.width = m.plate.width; c.height = m.plate.height; const pg = c.getContext('2d'); pg.drawImage(m.plate, 0, 0);
    // the order its blocks go in: from the outside in, raggedly
    const B = [], D = HOME.BLOCK; for (let y = 0; y < c.height; y += D) for (let x = 0; x < c.width; x += D) { const d = Math.hypot(x + D / 2 - m.px, (y + D / 2 - m.py) / m.sq) / (Math.min(c.width, c.height / m.sq) * .62); B.push([1 - clamp(d * .72 + (hash(x / D, y / D, 77) - .5) * .5, 0, 1), x, y]); }
    B.sort((p, q) => p[0] - q[0]);
    S.H = { ...m, t: 0, rate: 1, c, pg, B, at: 0, f: b, yaw0, yaw1: yaw0 + wrap(T.yaw - yaw0), res: 1 };
    S.k = { ...footOf(m.id), id: m.id, u: 1, open: 0, hook: 0, land: 9, foot: true }; S.k.th = nearTo(S.k.th, Math.PI / 2 - S.yawT);
    S.Z = { [m.id]: { lit: 1, a: 1, b: 1 } }; S.arm = 0;
  }
  function homeIn(dt) {
    const H = S.H, id = S.id, T = target(id), [cx, cy, cz] = cam(), Z1 = T.zoom * cz, f = H.f; H.t += dt * H.rate; const t = H.t;
    const end = projector({ x: T.x, y: T.y, z: T.z, yaw: T.yaw, sx: Math.round(S.w * cx), sy: Math.round(S.h * cy), zoom: Z1 })(...f); // where his spot is in the level select's view
    const Z0 = H.q * H.cell, up = ease(HOME.JUMP, 2.2, t), zoom = Math.exp(lerp(Math.log(Z0), Math.log(Z1), up)), yaw = lerp(H.yaw0, H.yaw1, ease(.55, 2.1, t));
    const over = ease(HOME.JUMP, .9, t), tip = ease(1.05, 2.25, t), sqy = lerp(lerp(H.sq, .97, over), SQ0, tip), lift = lerp(.1, LIFT0, tip);
    const sx = lerp(H.x, end[0], up), sy = lerp(H.y, end[1], up);
    // the picture first at the game's own fineness, then at the mountain's, changed while everything is moving
    const whole = zoom / Z0 > .62, res = whole ? 3 : 1; if (H.res !== res) { H.res = res; cv.width = S.w * res; cv.height = S.h * res; }
    const v = { x: f[0], y: f[1], z: f[2], yaw, zoom: zoom * res, sqy, lift, sx: sx * res, sy: sy * res, tod: GEO[id].tod, fog: ease(1.5, 2.4, t), t: S.t, zones: [{ id, lit: 1 }], routes: [] };
    const line = ease(HOME.LAND, HOME.END, t); if (t > 1.75) v.routes.push({ id, a: Math.min(.985, 1 - line), b: 1 });
    let P = projector(v); if (!whole) { sky(g, S.w, S.h, v.tod); P = drawMountain(g, S.w, S.h, v); }
    // the game's picture, lying on the snow
    const gone = clamp((t - .5) / .85); while (H.at < H.B.length && H.B[H.at][0] < gone * 1.02) { const [, x, y] = H.B[H.at++]; H.pg.clearRect(x, y, HOME.BLOCK, HOME.BLOCK); }
    if (gone < 1) { const k = v.zoom / H.cell, c = Math.cos(yaw - H.yaw0) * k, s = Math.sin(yaw - H.yaw0) * k; g.imageSmoothingEnabled = false; g.setTransform(c, sqy * s, -s / H.sq, sqy * c / H.sq, v.sx, v.sy); g.drawImage(H.c, -H.px, -H.py); g.setTransform(1, 0, 0, 1, 0, 0); }
    // Kiko: the game's own picture of him until he springs, then his turning frames
    const j = clamp((t - HOME.JUMP) / (HOME.LAND - HOME.JUMP)), hop = Math.sin(Math.PI * j), X = v.sx, Y = v.sy;
    if (t < HOME.LAND) {
      const wd = Math.max(3, Math.round((9 - 4 * hop) * res * lerp(1.5, 1, up))); g.fillStyle = '#161422'; g.globalAlpha = .28; for (let q = -2; q <= 2; q++) { const l = wd * Math.sqrt(1 - q * q / 7); g.fillRect(Math.round(X - l), Math.round(Y + q * res), Math.round(2 * l), res); } g.globalAlpha = 1;
      if (t < HOME.JUMP) { const sq = 1 - .22 * Math.sin(Math.PI * clamp(t / HOME.JUMP)), k = H.q * res; g.imageSmoothingEnabled = false; g.drawImage(H.kiko, X - H.kx * k, Y - H.ky * k * sq, H.kiko.width * k, H.kiko.height * k * sq); }
      else { const k = res * lerp(.8, 1, up) * (1 + .55 * hop), F = KIKO[FR.spin[0] + Math.floor(clamp(j * 1.02, 0, .999) * 18) % 12], w = Math.round(50 * k); g.imageSmoothingEnabled = false; g.drawImage(F, Math.round(X - w * .48), Math.round(Y - (12 + 34 * hop) * res - w * .48), w, w); }
      if (t > HOME.JUMP && t < .75) for (let n = 0; n < 16; n++) { const q = (t - HOME.JUMP) / .55, a = hash(n, 1, 9) * TAU, r = (6 + 34 * q * (.5 + hash(n, 2, 9))) * res; g.fillStyle = n % 3 ? '#fff' : '#cfe3f5'; const d = (q < .6 ? 3 : 2) * res; g.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * .6 - Math.sin(Math.PI * q) * 9 * res), d, d); }
    } else { if (!H.down) { H.down = true; S.k.land = 0; post({ k: 'land' }); } S.k.land += dt; drawKiko(g, P, S.k, S.t, yaw); }
    if (t >= HOME.END) { S.H = null; S.Z = { [id]: { lit: 1, a: 0, b: 1 } }; S.v = T; S.vel = {}; post({ k: 'home' }); }
  }
  // get the other courses' colours ready while nothing moves, nearest first
  let idle = 0;
  function ready() {
    const at = MTN_ROUND.indexOf(S.id), n = MTN_ROUND.length;
    for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5]) { const id = MTN_ROUND[(at + d + n) % n], t = GEO[id].tod; if (!SL[t]) { slices(t); puffs(t); return; } if (!SL[t + id]) { slices(t, id); return; } }
  }

  // ---- frames ----
  let last = 0;
  const next = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(() => f(performance.now()), 16);
  function loop(now) {
    if (!S.on) return; next(loop);
    if (now - last < 14 || !S.w) return; // 60 a second is plenty
    const dt = Math.min(.1, (now - last) / 1000); last = now; S.t += dt;
    if (S.H) homeIn(dt); else if (S.ride) rideIn(dt); else pick(dt);
    if (S.old) { S.old.a -= dt / .4; if (S.old.a > 0) { g.globalAlpha = S.old.a; g.drawImage(S.old.c, 0, 0); g.globalAlpha = 1; } else S.old = null; }
    if (flip) flip(); if (S.first) { S.first = false; post({ k: 'up' }); }
    idle = !S.ride && !S.H && !S.held && S.k.u >= 1 && S.k.land > .6 ? idle + dt : 0; if (idle > .12) { idle = 0; ready(); }
  }
  const DO = {
    size(m) { S.w = m.w; S.h = m.h; { const q = S.H ? S.H.res : 1; cv.width = S.w * q; cv.height = S.h * q; } S.wide = m.wide; if (S.on && S.id) { last = 0; S.old = null; } },
    warm(m) { const t = GEO[m.id].tod; slices(t); puffs(t); slices(t, m.id); },
    open(m) {
      if (S.H) { S.H = null; cv.width = S.w; cv.height = S.h; } S.calm = m.calm; settle(m.id); S.held = false; S.old = null; S.first = true; S.p = 0;
      if (m.drop && !m.calm) { const b = { ...S.k }; S.k = { ...S.k, a: { th: b.th, r: b.r, z: b.z + 120 }, b: { th: b.th, r: b.r, z: b.z }, z: b.z + 120, mode: 'chute', sky: true, moving: false, u: 0, T: 2.3, land: 0, open: 1 }; S.Z[m.id] = { lit: 1, a: 0, b: 0 }; S.arm = 0; }
      if (!S.on) { S.on = true; last = performance.now() - 16; next(loop); }
    },
    home(m) {
      DO.open({ id: m.id, calm: m.calm }); if (m.calm) { S.k = { ...S.k, ...footOf(m.id), foot: true }; S.k.th = nearTo(S.k.th, Math.PI / 2 - S.yawT); post({ k: 'land' }); post({ k: 'home' }); return; }
      homeStart(m);
    },
    hurry() { if (S.H) S.H.rate = 2.4; },
    again() { if (!S.k.foot) { S.go = true; return; } S.k = trip(S.k, S.id, Math.PI / 2 - S.yawT); S.k.T = .95; S.go = S.quick = true; S.p = 0; },
    stop() { S.on = false; },
    set(m) { setCourse(m.id); }, step(m) { const n = MTN_ROUND.length; setCourse(MTN_ROUND[(MTN_ROUND.indexOf(S.id) + m.d + n) % n]); },
    sign(m) { S.sign = m.r; },
    // drag the mountain round: whichever run comes to the front lights up under your hand; let go and it settles there
    grab() { if (!S.ride) S.held = true; },
    drag(m) { if (!S.held) return; S.vel.yaw = 0; S.v.yaw -= m.a; S.yawT = S.v.yaw; const id = front(); if (id !== S.id) { setCourse(id); S.yawT = S.v.yaw; } },
    drop() { if (!S.held) return; S.held = false; setCourse(S.id); },
    tap(m) { let b, bd = 26 * Math.max(1, scale()); for (const p of S.pins) { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; b = p.id; } } if (b) setCourse(b); },
    // Ride while still on the move: hurry, then go
    ride() { S.held = false; S.go = true; S.quick = false; S.p = 0; if (S.k.foot) { S.k = trip(S.k, S.id, Math.PI / 2 - S.yawT); } if (S.id) setCourse(S.id); },
    prog(m) { S.p = m.p; if (S.ride) S.ride.p = m.p; },
  };
  return { msg: (m) => DO[m.k](m), S, M };
}

// the worker's side: made of this file and the data, so it knows nothing else (78_mtn_host.js starts it)
function mtnServe() {
  let E = null, free = 2; const q = [];
  // send: the page can't show a canvas that a worker draws on (in-app browsers), so each frame goes over as a picture. At
  // most two are on their way at once: a busy page skips frames, it never gets a queue of old ones
  const over = () => { const cv = new OffscreenCanvas(1, 1), out = new OffscreenCanvas(1, 1), g = out.getContext('2d', { alpha: false }); let must = true; const say = (o) => { if (o.k === 'up') must = true; self.postMessage(o); };
    return mtnEngine(cv, say, () => { if (!free && !must) return; must = false; if (free) free--; if (out.width !== cv.width || out.height !== cv.height) { out.width = cv.width; out.height = cv.height; } g.drawImage(cv, 0, 0); const b = out.transferToImageBitmap(); self.postMessage({ k: 'pic', b }, [b]); }); };
  self.onmessage = (e) => { const m = e.data; if (m.k === 'got') { free = Math.min(2, free + 1); return; } if (m.send) { E = over(); q.splice(0).forEach(E.msg); } else if (m.canvas) { E = mtnEngine(m.canvas, (o) => self.postMessage(o)); q.splice(0).forEach(E.msg); } else if (E) E.msg(m); else q.push(m); };
}
