// ==== 45_world.js ====
// Scenery and furniture placed around a built course, in a flat grid for drawing and collisions.
const OB_KNOCK = 1, OB_GONE = 2, OB_NOCOL = 4, OB_FAN = 8, OB_HANG = 16, OB_BOUNCE = 32, OB_SPEAKER = 64, OB_SKY = 128, OB_OVER = 256; // OB_SKY: drawn after the rock walls (a lift's ropes and cabins, a tower up on a wall).
// OB_OVER: overhead decor riders pass under (finish arch, string lights, gantry and gate beams): drawn over a rider on the snow, look only
const WG = 96; // grid cell size
// zLift (60_render) as a world-time helper, and its inverse: the z whose lift is p. Stacked terrain (a plateau's crags on the
// tier below, things on a gorge's top) is placed by lift above the ground under it, so tiers meet on any slope
const dLift = (z) => z < 24 ? z : 24 + (z - 24) * 0.55, dUnlift = (p) => p < 24 ? p : 24 + (p - 24) / 0.55;
// A random stream keyed by numbers: the course seed, which kind of scatter, and the slot (s, side, row...).
// Scenery draws from these instead of one stream per course, so adding, moving or rejecting one piece never
// reshuffles the pieces after it: each slot always gets the same numbers. 47_rooms uses it too.
function rndKey(...k) {
  let h = 0x2545f491;
  for (const v of k) h = hash2(h, Math.round(v * 16), 0x9e3779b1);
  return mulberry32(h);
}

function buildWorld(C) {
  const def = C.def, seed = def.seed || 1; let rnd = rndKey(seed, 0);
  const night = def.tod === 'night';
  // oz: the terrain height the object stands on; oz0: how far above that it hangs (banners)
  const W = { C, t: 0, emit: [], movers: [], lifts: [], models: [], mIdx: {}, ox: [], oy: [], orot: [], om: [], ofl: [], ocol: [], oh: [], oph: [], oz: [], oz0: [] };
  const mi = (name) => {
    if (W.mIdx[name] != null) return W.mIdx[name];
    const m = getModel(name, night); bakeModel(m, m.Nang);
    W.models.push(m); return (W.mIdx[name] = W.models.length - 1);
  };
  const mAdd = (m) => { bakeModel(m, m.Nang || 64); W.models.push(m); return W.models.length - 1; };
  // nothing stands in a canyon, pit or ledge drop (61_depth.js draws what is down there). A rail may cross one:
  // span = true keeps it (phase 0)
  const holes = C.F.ledge.length || C.F.tor.length || C.F.gorge.length || C.F.crack.some(c => c.deep);
  const inHole = (x, y) => { const q = locateAny(C, x, y); return q.i >= 0 && !!holeAt(C, q.s, q.lat); };
  const add = (m, x, y, rot, fl, col, oz, oz0, span) => {
    if (!span && holes && inHole(x, y)) return;
    const md = W.models[m];
    W.oz.push(oz != null ? oz : terrainAt(C, x, y)); W.oz0.push(oz0 || 0);
    W.ox.push(x); W.oy.push(y); W.orot.push(rot); W.om.push(m); W.ofl.push(fl || (md.knock ? OB_KNOCK : 0));
    W.ocol.push(col != null ? col : (typeof md.col === 'number' ? md.col : md.col ? Math.max(md.col[0], md.col[1]) * 0.7 : 0));
    W.oh.push(md.h); W.oph.push(span ? 0 : (hash2(Math.round(x * 4), Math.round(y * 4), seed) & 63)); // phase from the spot, not a stream
    roomLightAdd(W, md, x, y, W.oz[W.oz.length - 1] + (oz0 || 0)); // lamps, floods, neon (47_rooms.js)
  };
  const at = (s, lat) => trackPoint(C, s, lat);
  const hwAt = (s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  // keep scenery out of islands' open lanes and off the piste
  const onPiste = (x, y) => {
    const q = locateAny(C, x, y);
    if (q.i < 0) return false;
    if (Math.abs(q.lat) < C.hw[q.i] + 18) return true;
    for (const L of C.F.secret) if (q.s > L.s0 - 30 && q.s < L.s1 + 30 && Math.abs(q.lat - secretLat(L, clamp(q.s, L.s0, L.s1))) < L.hw + 16) return true;
    return false;
  };

  // lift lines (Plift, Pgondola) get a cleared corridor through the forest, station to station
  // props that cross the run (38_props_over) size their spans from the piste half-width at the anchor
  // and clear their own rectangle [ds0, ds1, dl0, dl1]
  const liftCor = [];
  for (const p of C.F.prop) p.o.hw = hwAt(p.s);
  for (const p of C.F.prop) {
    const PK = PROPS[p.kind], L = PK.line ? PK.line(p.o) : null, A = L && L.anchors;
    const R = L && L.clear || PK.clear && PK.clear(p.o) || L && [A[0].ds - 40, A[A.length - 1].ds + 40, -30, 30];
    if (R) liftCor.push({ s0: p.s + R[0], s1: p.s + R[1], l0: p.lat + R[2], l1: p.lat + R[3] });
    if (L) W.lifts.push(Object.assign(L, { s: p.s, lat: p.lat, mCar: Array.from({ length: L.nCar }, (_, k) => mi(L.car + k)) }));
  }
  const liftClear = (s, lat) => liftCor.some(c => s > c.s0 && s < c.s1 && lat > c.l0 && lat < c.l1);
  // forest
  const TREES = ['snowspruce0', 'snowspruce1', 'snowspruce2', 'snowspruce1', 'snowpine', 'snowspruce0'];
  for (let s = -300; s < C.len + 400; s += 12) {
    for (const side of [-1, 1]) {
      rnd = rndKey(seed, 1, s, side); // one stream per slot
      if (roomClears(C, s)) continue; // the room's own edge replaces the forest (47_rooms.js)
      const hw = hwAt(s), base = hw + 30;
      const d = base + Math.pow(rnd(), 0.75) * 560;
      const p = 0.18 + (d - base) / 560 * 0.55;
      if (rnd() > p * 0.55) continue;
      const P = at(clamp(s, 0, C.len), side * d);
      if (s < 0) { P.x += Math.cos(P.a) * s; P.y += Math.sin(P.a) * s; }
      if (onPiste(P.x, P.y)) continue;
      const r = rnd();
      const name = d < base + 50 ? (r < 0.45 ? 'snowdrift' : r < 0.75 ? 'snowrock' + ((rnd() * 3) | 0) : TREES[(rnd() * 6) | 0])
        : r < 0.08 ? 'snowrock' + ((rnd() * 3) | 0) : r < 0.12 ? 'barebirch' + ((rnd() * 2) | 0) : TREES[(rnd() * 6) | 0];
      const jx = (rnd() - 0.5) * 8, jy = (rnd() - 0.5) * 8, rot = rnd() * TAU;
      if (!liftClear(s, side * d)) add(mi(name), P.x + jx, P.y + jy, rot);
    }
  }
  // secret lanes hide behind a screen of trees between them and the piste
  for (const L of C.F.secret) {
    for (let s = L.s0 + L.E * 0.6; s < L.s1 - L.E * 0.6; s += 13) {
      rnd = rndKey(seed, 2, s, L.lat);
      const ml = secretLat(L, s), sg = Math.sign(ml), a = hwAt(s) + 48, b = Math.abs(ml) - L.hw - 18;
      for (let j = 0; j < 2; j++) {
        if (b <= a || rnd() < 0.15) continue;
        const P = at(s + rnd() * 8, sg * (a + rnd() * (b - a)));
        if (!onPiste(P.x, P.y)) add(mi(rnd() < 0.85 ? TREES[(rnd() * 6) | 0] : 'snowrock' + ((rnd() * 3) | 0)), P.x, P.y, rnd() * TAU);
      }
    }
  }
  // crevasse hazard markers: poles along the near lip (not on the old flat look, 0)
  if (typeof CRACK_LOOK === 'undefined' || CRACK_LOOK !== 0) for (const c of C.F.crack) {
    for (let lat = Math.max(c.l0, -260) + 6; lat < Math.min(c.l1, 260) - 6; lat += 30) {
      const s = crackEdge(c, lat) - 12, P = at(s, lat); add(mi('snowpole'), P.x, P.y, 0);
    }
  }
  // piste edge poles
  for (let s = 200; s < C.finishS; s += 210) for (const side of [-1, 1]) {
    if (C.F.secret.some(L => s > L.s0 - 40 && s < L.s1 + 40 && Math.sign(L.lat) === side)) continue; // a secret lane's mouth stays open
    const P = at(s, side * (hwAt(s) + 10)); add(mi('snowpole'), P.x, P.y, 0);
  }
  // tree islands that split the run
  for (const isl of C.F.island) {
    rnd = rndKey(seed, 3, isl.s0, isl.lat);
    if (isl.v) { villageBlock(C, isl, { add, mi, at, rnd }); continue; } // a block of chalets (47_rooms.js)
    if (isl.stand) { // a rock spine with a grandstand on it, long side along the run (48_mountain_models5_setpieces.js)
      // the model's own collider is one circle; a hidden rock in each craggy end makes the spine solid along its length
      const sm = (isl.s0 + isl.s1) / 2, P = at(sm, isl.lat), a = C.a[clamp(Math.round(sm / STEP), 0, C.n - 1)];
      add(mi('mt_spinestand'), P.x, P.y, a, 0, isl.hw);
      for (const d of [-50, 50]) { const Q = at(sm + d, isl.lat); add(mi('snowrock0'), Q.x, Q.y, a, 0, isl.hw * 0.65); }
      continue;
    }
    for (let s = isl.s0 + 60; s < isl.s1 - 40; s += 16) {
      const k = 1 - Math.pow(Math.abs((s - isl.s0) / (isl.s1 - isl.s0) * 2 - 1), 4); // taper the ends
      const w = isl.hw * k;
      rnd = rndKey(seed, 3, s, isl.lat);
      for (let j = 0; j < 2; j++) {
        if (rnd() < 0.25) continue;
        const P = at(s + rnd() * 10, isl.lat + (rnd() * 2 - 1) * w * 0.8);
        add(mi(rnd() < 0.8 ? TREES[(rnd() * 6) | 0] : 'snowrock' + ((rnd() * 2) | 0)), P.x, P.y, rnd() * TAU);
      }
    }
  }
  // park features: drawn as objects, ridden through groundAt / rails
  for (const k of C.F.kick) {
    if (k.lip) continue; // J: a wind lip is drawn as a drift with the rock and ice (61_depth.js), not as a kicker model
    const m = mAdd(kickerModel(k.size, k.wood));
    add(m, k.x + k.cs * (k.k.L / 2 + 1), k.y + k.sn * (k.k.L / 2 + 1), k.a, OB_NOCOL, 0, k.z0);
  }
  // rails: a chain of short straight pieces along the baked spline, each sloped end to end
  const segIdx = new Map();
  const RI = Object.assign({ bar: 'rail_bar', tok: 'rail_tok' }, def.railItems || {});
  for (const r of C.F.rail) {
    // rail items (50_sim stepGrind): a bar on its posts, a token hung at hop height; a gap leaves pieces out
    const gaps = r.items ? r.items.filter(it => it.kind === 'gap') : [];
    if (r.items) for (const it of r.items) {
      if (it.kind === 'gap' || it.kind === 'run') continue;
      const R = railAt(r, it.u, {}), g = terrainAt(C, R.x, R.y), ta = Math.atan2(R.ty, R.tx);
      if (it.kind === 'bar') add(mi(RI.bar), R.x, R.y, ta, OB_NOCOL, 0, g, Math.max(0, R.z - g - 8), true);
      else add(mi(RI.tok), R.x, R.y, ta, OB_NOCOL | OB_OVER, 0, R.z, 16, true);
      it.oi = W.ox.length - 1;
    }
    if (r.bar === false) continue; // a prop rail whose model draws its own bar
    const inGap = (u0, u1) => gaps.some(it => u1 > it.u && u0 < it.u + it.len);
    for (let k = 0, st = 4; k < r.n - 1; k += st) {
      // near a gap, pieces one sample long, so the gap's ends are where they are ridden
      st = gaps.length && inGap(r.cum[k] - 40, r.cum[Math.min(k + 4, r.n - 1)] + 40) ? 1 : 4;
      const e = Math.min(k + st, r.n - 1), dx = r.px[e] - r.px[k], dy = r.py[e] - r.py[k];
      if (inGap(r.cum[k], r.cum[e])) continue;
      const mx = (r.px[k] + r.px[e]) / 2, my = (r.py[k] + r.py[e]) / 2, span = !!holes && inHole(mx, my);
      // over a hole there is no snow to stand posts on: a bare bar, hung at its own height
      const oz = span ? Math.min(r.pz[k], r.pz[e]) - 2 : terrainAt(C, mx, my);
      const md = railSegModel(Math.round(Math.hypot(dx, dy)) + 2, Math.max(1, r.pz[k] - oz), Math.max(1, r.pz[e] - oz), fxRailMat(C, r));
      if (!segIdx.has(md)) segIdx.set(md, mAdd(md));
      const m = segIdx.get(md);
      add(m, mx, my, Math.atan2(dy, dx), OB_NOCOL, 0, oz, 0, span);
    }
  }
  railRunLines(C, W, mi); // carts rolling along rails (48_movers.js)
  // setpiece props: pieces from PROPS at their anchor. Low pieces (troughs, fences, logs) are ridden
  // like rails and kickers, so they never collide; upright ones with a radius are solid like trees
  const propIdx = new Map();
  for (const p of C.F.prop) {
    const PK = PROPS[p.kind];
    // movers (the working groomer): their state is a function of sim time, see moverAt
    if (PK.mover) W.movers.push(Object.assign(PK.mover(p.o), { s0: p.s, lat: p.lat, phase: (p.s * 0.37) % 5, mF: Array.from({ length: GROOMER_FRAMES }, (_, k) => mi('prop_groomer' + k)) }));
    for (const pc of PK.pieces(p.o)) {
      if (!propIdx.has(pc.m)) propIdx.set(pc.m, mAdd(pc.m));
      const s = p.s + pc.ds, lat = p.lat + pc.dl, P = at(s, lat), low = pc.sort === 'low';
      // hang: drawn lifted by that height and only hit by a rider whose head reaches it
      const fl = low ? OB_NOCOL : pc.hang ? OB_HANG : 0;
      add(propIdx.get(pc.m), P.x, P.y, P.a + pc.rot, fl, low ? 0 : pc.col, terrainSL(C, clamp(s, 0, C.len), lat), pc.hang || 0);
      if (pc.fx) { const h = P.a + pc.rot; W.emit.push({ L: PK.line ? W.lifts.find(q => q.s === p.s && q.lat === p.lat) : null, kind: pc.fx.kind, x: P.x + Math.cos(h) * pc.fx.dx, y: P.y + Math.sin(h) * pc.fx.dx, z: W.oz[W.oz.length - 1] + pc.fx.dz, a: h }); }
    }
  }
  // banners strung across the run: cloth pieces that only catch you in the air, on two poles
  for (const b of C.F.hang) {
    const hw = hwAt(b.s), half = b.w ? b.w / 2 : hw + 14, P0 = at(b.s, 0);
    b.half = half;
    const seg = mAdd(bannerModel(b.z)), post = mAdd(bannerPostModel(b.z));
    for (let l = -half + 6; l <= half - 6 + 0.1; l += 12) {
      const P = at(b.s, b.lat + l);
      add(seg, P.x, P.y, P0.a + Math.PI / 2, OB_HANG, 7, terrainSL(C, b.s, b.lat + l), b.z);
    }
    for (const side of [-1, 1]) { const P = at(b.s, b.lat + side * half); add(post, P.x, P.y, P0.a, 0, 2); }
  }
  // inflatables
  for (const b of C.F.bounce) {
    const P = at(b.s, b.lat);
    b.x = P.x; b.y = P.y;
    add(mAdd(inflatableModel(b.r)), P.x, P.y, P.a, OB_BOUNCE, b.r);
  }
  // gates
  // a gate where the piste is about to widen (a new room's w) stands at the wider edge, clear of lines that
  // already hug the new edge (Couloir's mine rails at -125 put a pole in a rival's path)
  const gate = (s, name) => { for (const side of [-1, 1]) { const P = at(s, side * (Math.max(hwAt(s), hwAt(s + 120)) + 6)); add(mi(name), P.x, P.y, P.a + Math.PI / 2); } };
  // a course that builds its own start and finish gates (def.ownGates: Pocket Peak's trusses) skips the stock poles
  if (!def.ownGates) gate(C.startS, 'gate_ice');
  for (const g of C.F.gate) if (g.s > C.startS + 50) gate(g.s, 'gate_hot');
  if (!def.ownGates) gate(C.finishS, 'gate_fin');
  // crowds: a fence, fans behind it and some noise
  for (const cr of C.F.crowd) {
    for (const side of [-1, 1]) {
      for (let s = cr.s - 140; s < cr.s + 160; s += 18) {
        const hw = hwAt(s), P = at(s, side * (hw + 22));
        if (onPiste(P.x, P.y)) continue;
        rnd = rndKey(seed, 4, s, side);
        add(mi('netfence'), P.x, P.y, P.a);
        for (let j = 0; j < 2; j++) {
          if (rnd() < 0.3) continue;
          const f = (rnd() * 6) | 0, Q = at(s + rnd() * 16, side * (hw + 34 + rnd() * 30));
          add(mi('fan' + f), Q.x, Q.y, P.a + (side > 0 ? Math.PI : 0) + Math.PI / 2, OB_FAN, 2);
          mi('fanup' + f);
        }
      }
      const P = at(cr.s, side * (hwAt(cr.s) + 80)); add(mi('speaker'), P.x, P.y, P.a + (side > 0 ? Math.PI : 0) + Math.PI / 2, OB_SPEAKER);
      W.emit.push({ kind: 'note', x: P.x, y: P.y, z: W.oz[W.oz.length - 1] + 18, a: P.a, last: -1 });
    }
  }
  { const P = at(60, -(hwAt(60) + 170)); add(mi('lodge'), P.x, P.y, P.a + Math.PI / 2); }
  { const P = at(C.startS - 40, hwAt(0) + 60); add(mi('icehut'), P.x, P.y, P.a); }
  { const P = at(C.finishS + 220, hwAt(C.finishS) + 150); add(mi('cottage_snow'), P.x, P.y, P.a + Math.PI / 2); }

  // rooms: edges, rows and clumps of their own (47_rooms.js)
  roomDress(C, W, { add, mi, at, hwAt, onPiste, rnd: rndKey(seed, 5), clear: liftClear });
  logYardDress(C, W, { add, mi }); // fallen logs (47_logyard.js)
  voxReliefObjs(C, add, mi, mAdd); // tors and gorge walls as voxel rock (61_depth.js)
  if (def.sky) def.sky(C, W, { add, mi }); // what runs over the whole course in world space: Pocket Peak's gondola (48_mountain_models3_lift.js)
  // the finish corral, on its own stream
  finishCorral(C, W, add, mi, at, hwAt, rndKey(seed, 6));

  // def.nudge [[s, lat, by], ...]: slide the solid standing nearest (s, lat) sideways by `by`. For dressing that a room
  // scatters by itself and that lands where a rail lets you off (test/exits.js)
  for (const [s, lat, by] of def.nudge || []) {
    const P = at(s, lat); let k = -1, d0 = 24;
    for (let i = 0; i < W.ox.length; i++) if (W.ocol[i] && !(W.ofl[i] & OB_NOCOL)) { const d = Math.hypot(W.ox[i] - P.x, W.oy[i] - P.y); if (d < d0) { d0 = d; k = i; } }
    if (k < 0) continue;
    const q = locateAny(C, W.ox[k], W.oy[k]), Q = at(q.s, q.lat + by);
    W.oz[k] += terrainAt(C, Q.x, Q.y) - terrainAt(C, W.ox[k], W.oy[k]); W.ox[k] = Q.x; W.oy[k] = Q.y;
  }

  // grid
  const n = W.ox.length;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, W.ox[i]); y0 = Math.min(y0, W.oy[i]); x1 = Math.max(x1, W.ox[i]); y1 = Math.max(y1, W.oy[i]); }
  W.gx0 = Math.floor(x0 / WG); W.gy0 = Math.floor(y0 / WG);
  W.gw = Math.floor(x1 / WG) - W.gx0 + 1; W.gh = Math.floor(y1 / WG) - W.gy0 + 1;
  const cnt = new Int32Array(W.gw * W.gh + 1);
  const cellOf = (i) => (Math.floor(W.oy[i] / WG) - W.gy0) * W.gw + Math.floor(W.ox[i] / WG) - W.gx0;
  for (let i = 0; i < n; i++) cnt[cellOf(i) + 1]++;
  for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i - 1];
  W.gstart = cnt.slice();
  W.gitems = new Int32Array(n);
  const fill = cnt.slice();
  // keep each cell's items sorted by nothing in particular; drawing sorts by screen y
  for (let i = 0; i < n; i++) W.gitems[fill[cellOf(i)]++] = i;
  W.ofl = Uint16Array.from(W.ofl); W.oz = Float32Array.from(W.oz); W.oz0 = Float32Array.from(W.oz0);
  W.knocked = [];
  C.gores = solidGores(C, W); // the stripes painted in front of solid things (58_cues.js)
  return W;
}

// visit objects near a point
function forNear(W, x, y, r, fn) {
  const gx0 = Math.max(0, Math.floor((x - r) / WG) - W.gx0), gx1 = Math.min(W.gw - 1, Math.floor((x + r) / WG) - W.gx0);
  const gy0 = Math.max(0, Math.floor((y - r) / WG) - W.gy0), gy1 = Math.min(W.gh - 1, Math.floor((y + r) / WG) - W.gy0);
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
    const c = gy * W.gw + gx;
    for (let j = W.gstart[c]; j < W.gstart[c + 1]; j++) fn(W.gitems[j]);
  }
}

// one piece of a rail: the bar's top voxel sits at the rider's z (h0 at the start, h1 at the end);
// low pieces are drawn as a solid box so ride-on ramps read as something you can step onto
function vRailSeg(len, h0, h1, mat) {
  const snow = typeof mat === 'string' && mat.endsWith('+snow'); if (snow) mat = mat.slice(0, -5); // a snow cap (62_fx)
  if (mat === 'belt') return vBeltSeg(len, h0, h1);
  const wood = mat === 'wood', v = new Vox(len, 3, Math.max(h0, h1) + 2);
  const gold = mat === 'gold'; // the wrap rail's gold: curved feature rails (Matt: curves over straight)
  const bar = gold ? 0xf2b630 : wood ? 0x9a6a3c : snow ? 0x5a6474 : 0xd2dbe6, hi = gold ? 0xffd86a : wood ? 0xb58450 : 0xf4f8fc, post = gold ? 0xb07818 : wood ? 0x6a4a2c : 0x3a4250;
  const box = Math.max(h0, h1) < 5;
  for (let x = 0; x < len; x++) {
    const h = Math.max(1, Math.round(lerp(h0, h1, (x + 0.5) / len)));
    v.box(x, 0, box ? 0 : h - 1, x + 1, 3, h + 1, (xx, y, z) => z === h && y === 1 ? hi : box && z < h - 1 ? post : bar);
  }
  if (!box) { const x = len >> 1, h = Math.round(lerp(h0, h1, 0.5)); v.box(x - 1, 1, 0, x + 1, 2, h - 1, post); }
  if (snow) for (let x = 0; x < len; x++) {
    const h = Math.max(1, Math.round(lerp(h0, h1, (x + 0.5) / len))), lump = hashf(x, len, h0) < 0.3;
    v.box(x, 0, h + 1, x + 1, 3, h + 2, (xx, y) => (y === 1 || lump) ? 0xf6faff : -1);
    if (lump || hashf(x, h1, 5) < 0.5) v.set(x, 1, h, 0xe6eef8);
  }
  return v;
}
// a conveyor belt (rail material 'belt', Mill Row's roof line): a dark rubber belt with lemon cleats between
// steel side frames, idler rollers, A-frame legs down to the snow under the raised stretches. The bar top is the belt
function vBeltSeg(len, h0, h1) {
  const v = new Vox(len, 14, Math.max(h0, h1) + 3);
  for (let x = 0; x < len; x++) {
    const h = Math.max(1, Math.round(lerp(h0, h1, (x + 0.5) / len)));
    v.box(x, 0, Math.max(0, h - 2), x + 1, 1, h + 2, x % 6 === 0 ? 0x5a6474 : 0x3a4250); v.box(x, 13, Math.max(0, h - 2), x + 1, 14, h + 2, x % 6 === 0 ? 0x5a6474 : 0x3a4250);
    v.box(x, 1, h, x + 1, 13, h + 1, (xx, y) => (xx + 2 * Math.abs(y - 6.5)) % 8 < 2 ? 0xffd23f : 0x26262e);
    if (h > 2) v.box(x, 1, h - 1, x + 1, 13, h, x % 4 === 0 ? 0x8e96a0 : -1);
    if (x % 16 === 8 && h > 3) { v.line(x, 1, 0, x, 3, h - 1, 0x3a4250); v.line(x, 12, 0, x, 10, h - 1, 0x3a4250); v.box(x, 2, h - 2, x + 1, 12, h - 1, 0x5a6474); }
  }
  return v;
}
const _railSegs = {};
function railSegModel(len, h0, h1, mat) {
  h0 = Math.round(h0); h1 = Math.round(h1);
  const k = len + ':' + h0 + ':' + h1 + ':' + mat;
  if (!_railSegs[k]) { const m = vRailSeg(len, h0, h1, mat).toModel({}); m.name = 'rail' + k; m.Nang = 32; _railSegs[k] = m; }
  return _railSegs[k];
}

// a piece of hanging banner, 12 long, drawn lifted by its hang height: violet cloth with lemon
// chevrons and a dark rope along the top
const _banners = {};
function bannerModel(z) {
  if (_banners.seg) return _banners.seg;
  const v = new Vox(12, 2, 9);
  v.box(0, 0, 0, 12, 2, 8, (x, y, z) => z === 0 ? 0x3c2a6a : ((x + (z > 3 ? 7 - z : z)) % 6 < 2 ? 0xffd23f : 0x6b3fd0));
  v.box(0, 0, 8, 12, 2, 9, 0x1b1b20);
  const m = v.toModel({}); m.name = 'banner'; m.Nang = 32; m.h = 9;
  return (_banners.seg = m);
}
function bannerPostModel(z) {
  const k = 'post' + z;
  if (_banners[k]) return _banners[k];
  const v = new Vox(2, 2, z + 10);
  v.box(0, 0, 0, 2, 2, z + 10, (x, y, zz) => zz > z + 8 ? 0xffd23f : 0x2a2a34);
  const m = v.toModel({}); m.name = k; m.Nang = 8; m.h = z + 10;
  return (_banners[k] = m);
}
// ----- the finish corral (FINISH_* in 40_course): a checkered arch over the line, net fences down both sides
// of the flat run-out and across its far end, fans behind them. A finished rider carves to a stop in here
// (finishInput in 50_sim). The arch is decor only (no collision): nobody should be smacked by the finish.
function finishCorral(C, W, add, mi, at, hwAt, rnd) {
  const F0 = C.finishS, F1 = C.len - 70, ARCH_Z = 34;
  if (!C.def.ownGates) { const hw = hwAt(F0), half = hw + 16, P0 = at(F0, 0), seg = mi('finish_banner'), post = mi('finish_post');
    for (let l = -half + 6; l <= half - 6 + 0.1; l += 12) { const P = at(F0, l); add(seg, P.x, P.y, P0.a + Math.PI / 2, OB_NOCOL | OB_OVER, 0, terrainSL(C, F0, l), ARCH_Z); }
    for (const side of [-1, 1]) { const P = at(F0, side * half); add(post, P.x, P.y, P0.a, 0, 3); } }
  // side fences, a little inside the edge from just past the line, then the end fence across the run
  for (let s = F0 + 60; s < F1; s += 18) for (const side of [-1, 1]) {
    const P = at(s, side * (hwAt(s) - 6)); add(mi('netfence'), P.x, P.y, P.a);
    if (s < F0 + 420 && rnd() < 0.55) { const Q = at(s + rnd() * 12, side * (hwAt(s) + 6 + rnd() * 26)), f = (rnd() * 6) | 0; add(mi('fan' + f), Q.x, Q.y, Q.a + (side > 0 ? Math.PI : 0) + Math.PI / 2, OB_FAN | OB_NOCOL, 2); mi('fanup' + f); }
  }
  { const hw = hwAt(F1), P0 = at(F1, 0);
    for (let l = -hw + 6; l <= hw - 6; l += 18) { const P = at(F1, l); add(mi('netfence'), P.x, P.y, P0.a + Math.PI / 2); }
    for (let l = -hw + 20; l <= hw - 20; l += 16) if (rnd() < 0.6) { const Q = at(F1 + 12 + rnd() * 20, l + (rnd() - 0.5) * 8), f = (rnd() * 6) | 0; add(mi('fan' + f), Q.x, Q.y, P0.a + Math.PI, OB_FAN | OB_NOCOL, 2); mi('fanup' + f); } }
}
// a finish arch: checkered cloth, ink rails top and bottom; tall striped posts
def('finish_banner', { N: 32, col: 0 }, () => { const v = new Vox(12, 2, 10); v.box(0, 0, 0, 12, 2, 10, (x, y, z) => z === 0 || z === 9 ? 0x0f1420 : z === 1 || z === 8 ? 0xff3d7f : ((x >> 1) + ((z - 2) >> 1)) & 1 ? 0x0f1420 : 0xf4f8fc); return v; });
def('finish_post', { N: 16, col: 3 }, () => { const v = new Vox(4, 4, 46); v.box(1, 1, 0, 3, 3, 46, (x, y, z) => z > 42 ? 0xffd23f : (z >> 2) & 1 ? 0x0f1420 : 0xf4f8fc); return v; });

// an inflatable pillow: a squat tangerine dome with white gores and a lemon valve on top
const _infl = {};
function inflatableModel(r) {
  if (_infl[r]) return _infl[r];
  const h = Math.round(r * 0.9) + 2, c = r + 1, v = new Vox(2 * r + 2, 2 * r + 2, h + 1);
  v.ell(c, c, 0, r, r, h, (x, y, z) => {
    const g = Math.atan2(y + 0.5 - c, x + 0.5 - c) / TAU * 8;
    return z < 1 ? 0xc85a1a : (Math.abs(g - Math.round(g)) < 0.12 ? 0xf4f8fc : 0xff8a2c);
  });
  v.cyl(c, c, h - 1, h + 1, 1.6, 0xffd23f);
  const m = v.toModel({}); m.name = 'infl' + r; m.Nang = 16; m.h = h;
  return (_infl[r] = m);
}
