// ==== 62_fx.js ====
// Interaction details: what the board does to the snow and what the snow (and rails, and props) do
// back. All render-side; the sim only reports the state (r.surf, r.slip, r.air, r.rail, W.knocked).
//   grooves      continuous tracks cut into the painted snow, by depth: ice gets fine scratches,
//                packed snow crisp twin edge lines, powder a soft trough, deep snow a trench, all
//                with bright thrown-up lips; carving cuts them harder
//   rooster tail spray behind the board scaled by speed and depth (ice throws chips instead)
//   rails        metal throws sparks, wood throws splinters and dust, snow-capped rails shed snow
//   contact      powder landings blow up a cloud, ice landings scatter chips, knocked props puff
const FXD = { on: true };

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
