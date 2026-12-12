// Mock layer for the CPU rivals design: draws rival riders, their trails, name tags and a race HUD.
// window.SHOT: { seed, trails: bool, riders: bool, ids: [...], ahead: {id: ds}, hud: bool, trailW, legend }
(function () {
const SH = window.SHOT;
const ids = SH.ids || RIVALS.map(p => p.id);
let cache = null;
function sim(G) {
  if (cache && cache.C === G.C) return cache;
  const C = G.C, W = G.W, tgtS = G.run.rider.s;
  const L = makeRivals(C, W, SH.seed || 1, ids);
  const stopAt = {}; for (const v of L) stopAt[v.P.id] = tgtS + ((SH.ahead || {})[v.P.id] || 0);
  const snap = {};
  for (let t = 0; t < 120 * 260 && L.some(v => !v.run.done); t++) {
    for (const v of L) {
      if (v.run.done) continue;
      const r = v.run.rider;
      stepRun(v.run, botInput(C, r, 'pro', v.mem)); r.events.length = 0;
      if ((v.run.step & 3) === 0) v.trail.push([r.x, r.y, r.z, r.air ? 1 : r.rail ? 2 : r.bail > 0 ? 3 : 0, r.s]);
      if (!snap[v.P.id] && r.s >= stopAt[v.P.id]) snap[v.P.id] = { x: r.x, y: r.y, z: r.z, a: r.a, flip: r.flip, pose: riderPose(r), gz: r.air || r.rail ? groundAt(C, r.x, r.y, r.i, r.kicks).z : r.z, s: r.s, t: v.run.t };
    }
  }
  for (const v of L) { for (const k of W.ofl.keys()) W.ofl[k] &= ~OB_GONE; }
  W.knocked.length = 0;
  return (cache = { C, L, snap });
}
const oRender = renderFrame;
renderFrame = function (G, dt) {
  oRender(G, dt);
  if (!SH.riders) return;
  const S = sim(G);
  // draw back to front by screen y
  const list = S.L.map(v => [v, S.snap[v.P.id]]).filter(x => x[1]).sort((a, b) => scrY(a[1].x, a[1].y) - scrY(b[1].x, b[1].y));
  for (const [v, p] of list) {
    V.ctx.globalAlpha = 0.22; drawStackShadowLive(V.ctx, riderModel(v.P.id, p.pose), scrX(p.x, p.y), scrY(p.x, p.y) - zLift(p.gz), p.a + cam.phi, 0, 0.9); V.ctx.globalAlpha = 1;
    drawRider(V.ctx, v.P.id, p.x, p.y, p.z, p.a, p.flip, p.pose, 1, true, p.z - p.gz);
  }
};
const oOver = PLX.overlay;
PLX.overlay = function (ctx, G, sc, layers, tgt, o) {
  const meta = oOver(ctx, G, sc, layers, tgt, o);
  const S = sim(G), Sx = (x, y, z) => [scrX(x, y) * sc, (scrY(x, y) - (z ? zLift(z) : 0)) * sc];
  const W = ctx.canvas.width, H = ctx.canvas.height;
  if (SH.trails) for (const v of S.L) {
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const pts = v.trail.filter(p => Math.abs(p[4] - tgt.s) < (SH.span || 2000));
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? v.P.col : 'rgba(10,12,20,0.7)'; ctx.lineWidth = (SH.trailW || 3) * (pass ? 1 : 1.9) * sc / 2;
      ctx.beginPath(); let pen = false, lp = null;
      for (const p of pts) { const q = Sx(p[0], p[1], 0); if (lp && Math.hypot(p[0] - lp[0], p[1] - lp[1]) > 60) pen = false; lp = p; if (!pen) { ctx.moveTo(q[0], q[1]); pen = true; } else ctx.lineTo(q[0], q[1]); }
      ctx.stroke();
    }
    // rails ridden: bright dots; airs: hollow; bails: X
    for (let i = 0; i < pts.length; i += 1) {
      const p = pts[i], q = Sx(p[0], p[1], 0);
      if (p[3] === 2 && i % 2 === 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], sc * 0.9, 0, TAU); ctx.fill(); }
      if (p[3] === 3 && (i === 0 || pts[i - 1][3] !== 3)) { ctx.strokeStyle = '#ff2b2b'; ctx.lineWidth = sc; ctx.beginPath(); ctx.moveTo(q[0] - 4 * sc, q[1] - 4 * sc); ctx.lineTo(q[0] + 4 * sc, q[1] + 4 * sc); ctx.moveTo(q[0] + 4 * sc, q[1] - 4 * sc); ctx.lineTo(q[0] - 4 * sc, q[1] + 4 * sc); ctx.stroke(); }
    }
    ctx.restore();
  }
  if (SH.tags) for (const v of S.L) {
    const p = S.snap[v.P.id]; if (!p) continue;
    const [x, y] = Sx(p.x, p.y, p.z); const yy = y - 30 * sc / 2 - airScale(p.z - p.gz) * 8 * sc;
    if (x < 0 || x > W || yy < 0 || yy > H) continue;
    const fs = Math.round(5.2 * sc); ctx.font = '800 ' + fs + 'px system-ui, sans-serif'; const tw = ctx.measureText(v.P.name).width;
    ctx.fillStyle = 'rgba(16,14,28,0.82)'; ctx.beginPath(); ctx.roundRect(x - tw / 2 - fs * 0.9, yy - fs * 0.75, tw + fs * 1.5, fs * 1.5, fs * 0.4); ctx.fill();
    ctx.fillStyle = v.P.col; ctx.beginPath(); ctx.arc(x - tw / 2 - fs * 0.35, yy, fs * 0.28, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(v.P.name, x - tw / 2 + fs * 0.1, yy + 1);
    ctx.beginPath(); ctx.moveTo(x - fs * 0.3, yy + fs * 0.75); ctx.lineTo(x + fs * 0.3, yy + fs * 0.75); ctx.lineTo(x, yy + fs * 1.15); ctx.fillStyle = 'rgba(16,14,28,0.82)'; ctx.fill();
  }
  if (SH.hud) {
    // place chip, standings ladder, run strip with rival dots
    const u = W / 236, me = G.run.rider.s;
    const field = S.L.map(v => ({ n: v.P.name, c: v.P.col, s: S.snap[v.P.id] ? S.snap[v.P.id].s : 0 })).concat([{ n: 'You', c: '#ff7a1a', s: me, you: true }]).sort((a, b) => b.s - a.s);
    const place = field.findIndex(f => f.you) + 1, ord = ['1st', '2nd', '3rd', '4th', '5th', '6th'][place - 1];
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(16,14,28,0.78)'; ctx.beginPath(); ctx.roundRect(8 * u, 10 * u, 58 * u, 26 * u, 5 * u); ctx.fill();
    ctx.font = '900 ' + 17 * u + 'px system-ui, sans-serif'; ctx.fillStyle = '#ffe14d'; ctx.fillText(ord, 13 * u, 24 * u);
    ctx.font = '700 ' + 8 * u + 'px system-ui, sans-serif'; ctx.fillStyle = '#c8c8e0'; ctx.fillText('/ ' + field.length, 45 * u, 26 * u);
    // ladder: the riders just ahead and behind, with gaps in seconds (rough: distance / 300)
    let y = 46 * u;
    for (let k = Math.max(0, place - 2); k < Math.min(field.length, place + 1); k++) {
      const f = field[k], gap = (f.s - me) / 300;
      ctx.fillStyle = f.you ? 'rgba(255,122,26,0.9)' : 'rgba(16,14,28,0.72)'; ctx.beginPath(); ctx.roundRect(8 * u, y - 7 * u, 74 * u, 14 * u, 4 * u); ctx.fill();
      ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(15 * u, y, 3 * u, 0, TAU); ctx.fill();
      ctx.font = '800 ' + 8 * u + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText((k + 1) + ' ' + f.n, 21 * u, y);
      if (!f.you) { ctx.fillStyle = gap > 0 ? '#ff9a9a' : '#9affb0'; ctx.textAlign = 'right'; ctx.fillText((gap > 0 ? '+' : '−') + Math.abs(gap).toFixed(1), 79 * u, y); ctx.textAlign = 'left'; }
      y += 16 * u;
    }
    // run strip on the right edge
    const C = G.C, x0 = W - 10 * u, yT = 60 * u, yB = H - 120 * u;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.5 * u; ctx.beginPath(); ctx.moveTo(x0, yT); ctx.lineTo(x0, yB); ctx.stroke();
    for (const f of field) {
      const fy = yB - clamp((f.s - C.startS) / (C.finishS - C.startS), 0, 1) * (yB - yT);
      ctx.fillStyle = f.c; ctx.strokeStyle = '#14101e'; ctx.lineWidth = 1.2 * u; ctx.beginPath(); ctx.arc(x0, fy, (f.you ? 4.2 : 3.2) * u, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  if (SH.legend) {
    const u = W / 600; let y = 18 * u; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(16,14,28,0.8)'; ctx.beginPath(); ctx.roundRect(8 * u, 6 * u, 170 * u, (14 * S.L.length + 26) * u, 6 * u); ctx.fill();
    ctx.font = '700 ' + 9 * u + 'px system-ui, sans-serif'; ctx.fillStyle = '#c8c8e0'; ctx.fillText(SH.legend, 14 * u, y); y += 14 * u;
    for (const v of S.L) {
      ctx.fillStyle = v.P.col; ctx.fillRect(14 * u, y - 2 * u, 18 * u, 4 * u);
      ctx.font = '800 ' + 10 * u + 'px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(v.P.name, 38 * u, y);
      ctx.font = '600 ' + 9 * u + 'px system-ui, sans-serif'; ctx.fillStyle = '#b8b8d0'; ctx.fillText(v.P.tag, 72 * u, y); y += 14 * u;
    }
    ctx.font = '600 ' + 8 * u + 'px system-ui, sans-serif'; ctx.fillStyle = '#b8b8d0'; ctx.fillText('● rail   ✕ bail', 14 * u, y);
  }
  return meta;
};
})();
