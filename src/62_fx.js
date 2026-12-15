// ==== 62_fx.js ====
// Interaction details: what the board does to the snow and what the snow (and rails, and props) do
// back. All render-side; the sim only reports the state (r.surf, r.slip, r.air, r.rail, W.knocked).
//   grooves      continuous tracks cut into the painted snow, by depth: ice gets fine scratches,
//                packed snow crisp twin edge lines, powder a soft trough, deep snow a trench, all
//                with bright thrown-up lips; carving cuts them harder
//   rooster tail spray behind the board scaled by speed and depth (ice throws chips instead)
//   rails        metal throws sparks, wood throws splinters and dust, snow-capped rails shed snow
//   contact      powder landings blow up a cloud, ice landings scatter chips, knocked props puff
//   shockwave    a stomped landing (sim 'stomp') sends a voxel ring across the snow from the rider:
//                three tiers by trick points, rays stop at kickers, solids and the piste edge, and it
//                is drawn right after the shadows so every prop and rider sits on top of it
const FXD = { on: true };

// a floor that gives way (room objs with fall, 47_rooms): when the player comes within d of a slab it shakes, sinks
// drop units over half a second throwing stone chips and dust, then is gone; it comes back when the player is far
// uphill again (a restart). Render only: the ground under it is already the lower floor in the sim
PROP_FX.fall = (e, dt) => {
  const G = GAME.G, W = G && G.W, r = G && G.run && G.run.rider; if (!W || !r) return;
  const ahead = e.s - r.s, dx = e.x - r.x, dy = e.y - r.y, near = Math.hypot(dx, dy);
  if (e.t < 0) { if (ahead > -40 && near < e.d) e.t = 0; else { if (ahead > 300) W.oz0[e.i] = e.base; return; } }
  e.t += dt; const u = e.t - e.delay;
  if (u < 0) { W.oz0[e.i] = e.base + (Math.random() - 0.5) * 1.2; return; } // the shudder before it goes
  if (u < 0.5) {
    W.oz0[e.i] = e.base - e.drop * u * u * 4;
    if (Math.random() < 0.6) { const a = Math.random() * TAU, v = 20 + Math.random() * 40; spawnP(0, e.x + Math.cos(a) * 10, e.y + Math.sin(a) * 10, e.z, Math.cos(a) * v, Math.sin(a) * v, 30 + Math.random() * 40, 0.6, 2, 6, Math.random() < 0.5 ? '#e8ecf6' : '#8a8690', e.z); }
  } else W.oz0[e.i] = -1e4; // gone: culled by the draw
  if (ahead > 300) { e.t = -1; W.oz0[e.i] = e.base; }
};

// groove strokes per surface: lateral offset from the board's centre line, width, colour, alpha
// (base, plus more when carving)
const FX_GROOVE = {
  ice: [[-2, 1, '255,255,255', 0.32, 0.4], [2, 1, '255,255,255', 0.32, 0.4], [0, 3, '150,196,232', 0.08, 0.12]],
  pack: [[0, 5, '150,170,205', 0.07, 0.1], [-2.5, 1, '118,146,186', 0.26, 0.22], [2.5, 1, '118,146,186', 0.26, 0.22]],
  pow: [[0, 7, '140,165,212', 0.2, 0.1], [0, 3, '120,148,200', 0.12, 0.08], [-4.3, 1.2, '255,255,255', 0.6, 0.2], [4.3, 1.2, '255,255,255', 0.6, 0.2]],
  deep: [[0, 10, '112,140,196', 0.3, 0.1], [0, 5, '90,118,178', 0.24, 0.1], [-6, 1.6, '255,255,255', 0.75, 0.15], [6, 1.6, '255,255,255', 0.75, 0.15]],
};
function fxGroove(G, r) {
  const T = G.fxT || (G.fxT = { on: false, surf: '', px: [], py: [], x: 0, y: 0 });
  const ground = !r.air && !r.rail && r.bail <= 0 && r.speed > 30 && r.z < r.tz + 1;
  if (!ground || r.surf !== T.surf) { T.on = false; T.surf = r.surf; if (!ground) return; }
  const st = FX_GROOVE[r.surf] || FX_GROOVE.pack;
  let x = r.x, y = r.y;
  if (r.tz) { const ta = G.C.a[r.i], d = liftS(r.tz); x += Math.cos(ta) * d; y += Math.sin(ta) * d; }
  // the board's across direction
  const nx = -Math.sin(r.a), ny = Math.cos(r.a);
  if (T.on && Math.hypot(x - T.x, y - T.y) < 2.5) return; // wait until it has moved: overlaps would darken
  const carve = clamp(r.slip / 260, 0, 1);
  if (T.on && Math.hypot(x - T.x, y - T.y) < 40) {
    // the chunks under both ends (a stroke can cross a chunk edge)
    const keys = new Set();
    for (const [qx, qy] of [[x, y], [T.x, T.y]]) for (const dx of [-12, 12]) for (const dy of [-12, 12]) keys.add(chunkKey(Math.floor((qx + dx) / CS), Math.floor((qy + dy) / CS)));
    for (const k of keys) {
      const ch = G.chunks.get(k);
      if (!ch) continue;
      const c = ch.ctx; c.lineCap = 'round';
      for (let j = 0; j < st.length; j++) {
        const [o, w, col, a0, a1] = st[j];
        c.strokeStyle = 'rgba(' + col + ',' + (a0 + a1 * carve).toFixed(3) + ')';
        c.lineWidth = w * (1 + carve * 0.35);
        c.beginPath(); c.moveTo(T.px[j] - ch.x0, T.py[j] - ch.y0); c.lineTo(x + nx * o - ch.x0, y + ny * o - ch.y0); c.stroke();
      }
    }
  }
  for (let j = 0; j < st.length; j++) { T.px[j] = x + nx * st[j][0]; T.py[j] = y + ny * st[j][0]; }
  T.x = x; T.y = y; T.on = true;
}

// how many of something to spawn this frame at a rate per second (keeps the fraction)
function fxCount(G, key, rate, dt) {
  const A = G.fxA || (G.fxA = {});
  const v = (A[key] || 0) + rate * dt, n = Math.floor(v);
  A[key] = v - n; return n;
}
const pick = (a) => a[(Math.random() * a.length) | 0];

function fxRider(G, dt) {
  if (!FXD.on) return;
  const r = G.run.rider, sp = r.speed || 0, W = G.W;
  const T = G.fxS || (G.fxS = { air: false, kn: 0 });
  // knocked props: a puff of snow where each one was hit
  if (W && W.knocked) {
    if (W.knocked.length > T.kn) for (let j = T.kn; j < W.knocked.length; j++) { const d = W.knocked[j]; burst(d.x, d.y, W.oz[d.o] || 0, 10, 80); burst(d.x, d.y, W.oz[d.o] || 0, 4, 50, '#dfe9f5', 1.1); }
    T.kn = W.knocked.length;
  }
  // a fall into open water (a water hole, 60_render.js holeWater): one splash of spray and ice chips, square pixels
  if (r.bail > 0 && r.bailCrack) {
    if (!T.spl && G.C.F.crack.includes(r.bailCrack) && holeWater(G.C, r.bailCrack)) {
      const fz = r.z - 3;
      for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 20 + Math.random() * 60; spawnP(1, r.x, r.y, fz + 1, Math.cos(a) * v + r.vx * 0.1, Math.sin(a) * v + r.vy * 0.1, 90 + Math.random() * 110, 0.5 + Math.random() * 0.4, Math.random() < 0.4 ? 2 : 1, 0, pick(['#ffffff', '#d8f0fa', '#9fd4e6', '#5aa6c2']), fz); }
      for (let i = 0; i < 6; i++) { const a = Math.random() * TAU; spawnP(0, r.x + Math.cos(a) * 4, r.y + Math.sin(a) * 4, fz, Math.cos(a) * 25, Math.sin(a) * 25, 30, 0.7, 2, 6, '#e6f6fc', fz); }
    }
    T.spl = 1;
  } else T.spl = 0;
  // landings by surface
  const grounded = !r.air && !r.rail && r.bail <= 0;
  if (T.air && grounded) {
    const fz = r.tz;
    if (r.surf === 'pow' || r.surf === 'deep') {
      const n = r.surf === 'deep' ? 22 : 14;
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 90; if (i & 1) spawnP(0, r.x, r.y, fz, Math.cos(a) * v * 0.8, Math.sin(a) * v * 0.8, 0, 0.8, 3, 9, '#c2d0e6', fz); spawnP(0, r.x, r.y, fz + 1, Math.cos(a) * v + r.vx * 0.2, Math.sin(a) * v + r.vy * 0.2, 50 + Math.random() * 70, 0.9 + Math.random() * 0.5, 3, 10, Math.random() < 0.3 ? '#e6eef9' : '#ffffff', fz); }
    } else if (r.surf === 'ice') {
      for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 90; spawnP(1, r.x, r.y, fz + 1, Math.cos(a) * v, Math.sin(a) * v, 60 + Math.random() * 60, 0.5, 1, 0, pick(['#ffffff', '#d4ecff', '#a8d8f5']), fz); }
    }
  }
  T.air = r.air || !!r.rail;
  if (r.bail > 0) return;
  // grinding
  if (r.rail) {
    const q = r.rail, back = sp > 1 ? 1 / sp : 0;
    if (q.mat === 'wood') {
      for (let i = fxCount(G, 'wood', 18 + sp * 0.05, dt); i > 0; i--) spawnP(1, r.x, r.y, r.z, -r.vx * 0.25 + (Math.random() - 0.5) * 70, -r.vy * 0.25 + (Math.random() - 0.5) * 70, 40 + Math.random() * 60, 0.6, 1, 0, pick(['#b58450', '#8a5a30', '#d9b98a']), r.tz);
      for (let i = fxCount(G, 'dust', 10, dt); i > 0; i--) spawnP(0, r.x - r.vx * back * 6, r.y - r.vy * back * 6, r.z, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 10, 0.5, 1.5, 5, '#e9dcc8', r.tz);
    } else {
      // sparks: short bright streaks thrown back and up, a few hot chips that bounce on the snow
      for (let i = fxCount(G, 'spark', 80 + sp * 0.15, dt); i > 0; i--) {
        const v = 0.25 + Math.random() * 0.35;
        spawnP(2, r.x, r.y, r.z + 1, -r.vx * v + (Math.random() - 0.5) * 120, -r.vy * v + (Math.random() - 0.5) * 120, 20 + Math.random() * 60, 0.2 + Math.random() * 0.2, Math.random() < 0.3 ? 2 : 1, 0, pick(['#fff6c8', '#ffc93c', '#ff9a1f', '#ff7a1a', '#ffffff']));
      }
      for (let i = fxCount(G, 'chip', 8, dt); i > 0; i--) spawnP(1, r.x, r.y, r.z, -r.vx * 0.3 + (Math.random() - 0.5) * 80, -r.vy * 0.3 + (Math.random() - 0.5) * 80, 50 + Math.random() * 50, 0.45, 1, 0, pick(['#ffd27a', '#ff9a3c']), r.tz);
    }
    // a snow-capped rail sheds its cap off both sides as you grind it
    if (q.snow) {
      const nx = -Math.sin(r.a), ny = Math.cos(r.a);
      for (let i = fxCount(G, 'cap', 36, dt); i > 0; i--) {
        const sd = Math.random() < 0.5 ? -1 : 1, v = 30 + Math.random() * 50;
        spawnP(Math.random() < 0.4 ? 1 : 0, r.x, r.y, r.z + 1, nx * sd * v + r.vx * 0.15, ny * sd * v + r.vy * 0.15, 30 + Math.random() * 40, 0.6, 1.5, 4, Math.random() < 0.5 ? '#ffffff' : '#e6eef9', r.tz);
      }
    }
    return;
  }
  if (r.air) return;
  // rooster tail behind the board, by depth
  if (sp > 90) {
    const ux = r.vx / sp, uy = r.vy / sp, tx = r.x - ux * 9, ty = r.y - uy * 9, f = clamp((sp - 90) / 260, 0, 1.3), fz = r.tz;
    const carve = clamp(r.slip / 260, 0, 1);
    if (r.surf === 'ice') {
      for (let i = fxCount(G, 'ice', carve * 40 * f, dt); i > 0; i--) spawnP(1, tx, ty, fz + 1, -r.vx * 0.15 + (Math.random() - 0.5) * 80, -r.vy * 0.15 + (Math.random() - 0.5) * 80, 30 + Math.random() * 40, 0.35, 1, 0, pick(['#ffffff', '#d4ecff']), fz);
    } else {
      const deep = r.surf === 'deep' ? 1.8 : r.surf === 'pow' ? 1 : 0.25;
      for (let i = fxCount(G, 'tail', (16 + carve * 20) * f * deep, dt); i > 0; i--) {
        const lv = (Math.random() - 0.5) * (30 + 40 * deep);
        const vx = -r.vx * (0.12 + Math.random() * 0.12) - uy * lv, vy = -r.vy * (0.12 + Math.random() * 0.12) + ux * lv, life = 0.5 + deep * 0.25, sz = deep > 0.5 ? 2.5 : 1.5;
        // white on white needs a shadow: a blue-grey puff on the snow under each lifted white one
        spawnP(0, tx, ty, fz, vx, vy, 0, life * 0.8, sz, 4 + deep * 3, '#c2d0e6', fz);
        spawnP(0, tx, ty, fz + 1, vx, vy, (40 + Math.random() * 50) * (0.5 + deep * 0.5), life, sz, 4 + deep * 3, Math.random() < 0.25 ? '#eef3fb' : '#ffffff', fz);
      }
    }
  }
}

// snow caps: about a third of metal rails carry a cap of snow (never prop rails, which draw their own bar)
function fxRailMat(C, q) {
  q.snow = FXD.on && q.mat !== 'wood' && hashf(q.idx, C.def.seed, 71) < 0.34;
  return q.snow ? (q.mat || 'metal') + '+snow' : q.mat;
}

// ----- stomp shockwave (Matt 2026-12-13; ideas, not code, from his ShockwaveMod for another game) -----
// A stomped landing (sim: PH.stomp*, the trick event's stomp flag) throws a ring of little voxel snow blocks out
// from under the rider. Its size comes from the trick's points: tier 1 a low ring; tier 2 taller blocks with ice
// tips, a fleck "lead line" that outruns it and a few thrown chunks; tier 3 adds a smaller echo ring and sun tips.
// The crest is a breaking wave (a step down behind it) broken up by angle-seamless noise that drifts as it grows.
// It follows the rider (a pinned ring is outrun at once). Rivals' stomps get one too (90_main rivalShow): 72% size,
// at most tier 2, no camera punch, crest tips in the rival's jacket colour. Matt's rules: voxels like everything else, subtle, and
// never over a prop: each ray out from the rider stops at the first kicker, solid object or piste edge, and the
// blocks are drawn right after the shadows, under every sprite.
const SHOCK = { list: [], m: null };
const SHOCK_TIERS = [null,
  { r1: 34, dur: 0.9, bump: 1.6, jag: 0.25, ice: false, lead: false, echo: false, chips: 0 },
  { r1: 50, dur: 1.1, bump: 2.4, jag: 0.4, ice: true, lead: true, echo: false, chips: 6 },
  { r1: 64, dur: 1.2, bump: 3.2, jag: 0.55, ice: true, lead: true, echo: true, chips: 12, gold: true }];
const SHOCK_RAYS = 64, SHOCK_STEP = 6, SHOCK_K = 18; // rays, sample spacing along a ray, samples (reach 102)
const shockGz = (gzs, b, rr) => gzs[b * SHOCK_K + Math.min(SHOCK_K - 1, Math.round(rr / SHOCK_STEP))];
function shockModels() {
  if (SHOCK.m) return SHOCK.m;
  const SNOW = 0xf7fbff, SNOW2 = 0xe3edf8, ICE = 0xbfe9ff, ICE2 = 0x8fd6f5, SUNC = 0xffe08a;
  const mk = (name, w, h, tip) => {
    if (!MODEL_DEFS[name]) def(name, { N: 16, outline: false, shadow: false }, () => {
      const v = new Vox(w, w, h);
      v.box(0, 0, 0, w, w, h, (x, y, z) => z === h - 1 ? (tip && hashf(x, y, h) < 0.5 ? tip : SNOW) : hashf(x + z, y, 7) < 0.25 ? SNOW2 : SNOW);
      if (w > 2 && h > 1) v.del(w - 1, w - 1, h - 1); // a chipped corner: a broken block, not a brick
      return v;
    });
    const m = getModel(name); bakeModel(m, 16); return m;
  };
  const M = { snow: [], ice: [], sun: [], rv: {} };
  for (let h = 1; h <= 7; h++) { M.snow[h] = mk('shk_s' + h, 3, h); M.ice[h] = mk('shk_i' + h, 3, h, ICE); M.sun[h] = mk('shk_g' + h, 3, h, SUNC); }
  M.chip = mk('shk_chip', 2, 2); M.fleck = mk('shk_fleck', 1, 1, ICE2);
  return (SHOCK.m = M);
}
// who: a rival's index in G.rivals (its ring follows it, smaller, tipped in its jacket colour); none = the player
function shockStart(G, pts, who) {
  if (!FXD.on || FXLEVEL.v <= 0) return;
  const rv = who != null && who >= 0, tier = Math.min(rv ? 2 : 3, pts >= 2500 ? 3 : pts >= 1000 ? 2 : 1);
  shockModels();
  SHOCK.list.push({ t0: G.time, tier, who: rv ? who : -1, seed: 3 + (SHOCK.list.length * 17.3 + G.time * 7.1) % 61 });
  if (SHOCK.list.length > 6) SHOCK.list.shift();
  if (!rv) cam.shake = Math.max(cam.shake, 0.2 + 0.12 * tier); // the camera punch on the hit: yours only
}
// a rival's ring: the snow blocks, with tips in its jacket colour where the player's have ice
function shockRivalSet(id) {
  const M = shockModels(); if (M.rv[id]) return M.rv[id];
  const col = (RIDER_LOOKS[id] || {}).jacket || 0xbfe9ff, set = [];
  for (let h = 1; h <= 7; h++) {
    const name = 'shk_' + id + h;
    if (!MODEL_DEFS[name]) def(name, { N: 16, outline: false, shadow: false }, () => {
      const v = new Vox(3, 3, h);
      v.box(0, 0, 0, 3, 3, h, (x, y, z) => z === h - 1 ? (hashf(x, y, h) < 0.55 ? col : 0xf7fbff) : hashf(x + z, y, 7) < 0.25 ? 0xe3edf8 : 0xf7fbff);
      if (h > 1) v.del(2, 2, h - 1);
      return v;
    });
    set[h] = getModel(name); bakeModel(set[h], 16);
  }
  return (M.rv[id] = set);
}
// the snow height at (x, y), or null where a wave can't pass: off the piste, on a kicker, inside a solid object
function shockGround(G, r, x, y) {
  const C = G.C, W = G.W, q = locate(C, x, y, r.i);
  if (Math.abs(q.lat) > C.hw[q.i] + 4) return null;
  const g = groundAt(C, x, y, q.i, r.kicks); if (g.kick) return null;
  let hit = false;
  forNear(W, x, y, 40, (o) => { if (hit || W.ofl[o] & (OB_GONE | OB_NOCOL)) return; const rad = W.ocol[o]; if (rad && Math.hypot(x - W.ox[o], y - W.oy[o]) < rad + 2) hit = true; });
  return hit ? null : g.z;
}
const SHOCK_RV = 0.72; // a rival's ring is this much of the player's
function drawShocks(G, ctx) {
  const L = SHOCK.list;
  for (let i = L.length - 1; i >= 0; i--) if (G.time - L[i].t0 > SHOCK_TIERS[L[i].tier].dur + 0.4) L.splice(i, 1);
  if (!L.length) return;
  const M = shockModels(), items = [];
  // one centre per rider with a ring going: the player, or a rival drawn this frame (G.rvDraw, 60_render)
  for (const who of new Set(L.map(w => w.who))) {
    const rv = who >= 0, d = rv ? G.rvDraw && G.rvDraw[who] : null;
    if (rv && !d) continue;
    const r = rv ? G.rivals[who].run.rider : G.run.rider, cx = rv ? d.x : G.rx, cy = rv ? d.y : G.ry, gz0 = rv ? d.gz : G.rgz, k = rv ? SHOCK_RV : 1;
    const ws = L.filter(w => w.who === who), set = rv ? shockRivalSet(r.look) : null;
    // rays out from the rider, once per frame for the widest ring: how far each one gets, and the snow height there
    let rMax = 0;
    for (const w of ws) { const o = SHOCK_TIERS[w.tier]; rMax = Math.max(rMax, 4 + o.r1 * k * 1.3 * shockEase(Math.min(1, (G.time - w.t0) / o.dur))); }
    // gzs: the snow height every SHOCK_STEP along each ray, so blocks sit on slopes and raised ground
    const lim = G.shockLim || (G.shockLim = new Float32Array(SHOCK_RAYS)), gzs = G.shockGz || (G.shockGz = new Float32Array(SHOCK_RAYS * SHOCK_K));
    for (let b = 0; b < SHOCK_RAYS; b++) {
      const th = b / SHOCK_RAYS * TAU, c = Math.cos(th), s = Math.sin(th);
      lim[b] = 1e9; gzs[b * SHOCK_K] = gz0;
      for (let q = 1; q < SHOCK_K; q++) {
        const rr = q * SHOCK_STEP; if (rr > rMax + SHOCK_STEP) { gzs[b * SHOCK_K + q] = gzs[b * SHOCK_K + q - 1]; continue; }
        const gz = shockGround(G, r, cx + c * rr, cy + s * rr);
        if (gz == null) { lim[b] = rr - 3; for (; q < SHOCK_K; q++) gzs[b * SHOCK_K + q] = gzs[b * SHOCK_K + q - 1]; break; }
        gzs[b * SHOCK_K + q] = gz;
      }
    }
    for (const w of ws) {
      const o0 = SHOCK_TIERS[w.tier], o = rv ? Object.assign({}, o0, { r1: o0.r1 * k, bump: o0.bump * 0.85, gold: false, chips: o0.chips >> 1, set }) : o0, t = G.time - w.t0;
      shockRing(items, M, cx, cy, o, t, w.seed, 'main', lim, gzs);
      if (o.echo) shockRing(items, M, cx, cy, Object.assign({}, o, { r1: o.r1 * 0.7, dur: o.dur * 0.8, bump: o.bump * 0.7 }), t - o.dur * 0.22, w.seed + 36.6, 'echo', lim, gzs);
      if (o.lead && FXLEVEL.v > 0.5) shockRing(items, M, cx, cy, Object.assign({}, o, { r1: o.r1 * 1.3, dur: o.dur * 0.55 }), t, w.seed + 6.2, 'lead', lim, gzs);
      for (let q = 0; q < o.chips; q++) { // a few chunks thrown out on arcs
        const th = hashf(q, 2, w.seed | 0) * TAU, v = 50 + hashf(q, 3, 5) * 50, vz = 40 + hashf(q, 4, 5) * 50, tt = t - 0.04;
        if (tt < 0) continue;
        const z = vz * tt - 160 * tt * tt, dd = 6 + v * tt, b = Math.round(th / TAU * SHOCK_RAYS) % SHOCK_RAYS;
        if (z < -1 || dd >= lim[b]) continue;
        items.push({ x: cx + Math.cos(th) * dd, y: cy + Math.sin(th) * dd, z: shockGz(gzs, b, dd) + Math.max(0, z), m: M.chip, a: th * 3 + tt * 9 });
      }
    }
  }
  for (const it of items) { it.sx = scrX(it.x, it.y); it.sy = scrY(it.x, it.y) - zLift(it.z); }
  items.sort((p, q) => p.sy - q.sy);
  for (const it of items) { if (ZB.active) zbB(ctx, it.m, it.sx, it.sy, it.a + cam.phi, scrY(it.x, it.y)); else drawBaked(ctx, it.m, it.sx, it.sy, it.a + cam.phi); }
}
const shockEase = (f) => 1 - Math.pow(1 - f, 2.2); // fast out, slow settle
function shockRing(items, M, cx, cy, o, t, seed, kind, lim, gzs) {
  if (t < 0) return; const f = Math.min(1, t / o.dur); if (f >= 1) return;
  const R = 4 + (o.r1 - 4) * shockEase(f), drift = t * 0.6, N = Math.max(12, Math.round(TAU * R / (kind === 'lead' ? 3.5 : 3)));
  for (let i = 0; i < N; i++) {
    const th = (i + (kind === 'echo' ? 0.5 : 0)) / N * TAU, c = Math.cos(th), s = Math.sin(th);
    const n = vnoise(seed + drift + c * 2.2, seed * 0.7 + s * 2.2, 9);
    let sp = vnoise(seed + 31.7 + drift * 1.6 + c * 4.4, seed + 17.3 + s * 4.4, 9); sp = sp * sp * sp;
    const crest = Math.max(0, o.bump * (1 - f) * (1 + o.jag * (n - 0.5) * 2 + o.jag * 3.5 * sp));
    const rr = R * (1 + o.jag * 0.1 * (vnoise(seed + 71 + c * 1.5, seed + 54 + s * 1.5, 9) - 0.5) * 2);
    const b = Math.round(th / TAU * SHOCK_RAYS) % SHOCK_RAYS;
    if (rr >= lim[b]) continue;
    const x = cx + c * rr, y = cy + s * rr, gz = shockGz(gzs, b, rr);
    if (kind === 'lead') { if (!(i & 1) && hashf(i, (t * 10) | 0, 3) >= f) items.push({ x, y, z: gz, m: M.fleck, a: th }); continue; }
    const h = Math.min(7, Math.round(crest)); if (h < 1) continue;
    const set = h >= 4 && o.gold ? M.sun : h >= 3 && o.set ? o.set : h >= 3 && o.ice ? M.ice : M.snow;
    items.push({ x, y, z: gz, m: set[h], a: th + hashf(i, 1, seed | 0) });
    // the breaking wave's long back: a lower block just behind the crest
    if (h >= 3) items.push({ x: cx + c * (rr - 3), y: cy + s * (rr - 3), z: gz, m: M.snow[Math.max(1, h - 2)], a: th });
  }
}
