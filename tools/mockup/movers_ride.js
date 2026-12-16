// Throwaway clip helper for the movers (not game code): the bot rides as a player who uses them. Ahead of a geyser it
// steers for the one that will be blowing when it gets there; ahead of a beat gate it holds the line onto the gate
// (sluice, drawbridge, portcullis) instead of steering round. Physics untouched: only the bot's steering changes.
// `node tools/pl.js clip <course> --s <s> --mock tools/mockup/movers_ride.js`
(function () {
const SH = window.SHOT || {}, _bot = botInput, _bw = buildWorld;
// SH.shift { kind: seconds }: the same gate on a different beat (to film each state without riding a different line)
if (SH.shift) buildWorld = function (C) { const W = _bw.apply(this, arguments); for (const L of W.lifts) if (SH.shift[L.kind] != null) L.phase += SH.shift[L.kind]; return W; };
botInput = function (C, r, skill, mem) {
  const inp = _bot(C, r, skill, mem);
  if (r.rail || r.air || !SIM_W) return inp;
  const sp = Math.max(60, Math.hypot(r.vx, r.vy));
  let aim = null;
  for (const L of SIM_W.lifts) {
    const d = L.s - r.s; if (d < 20 || d > (SH.reach || 420)) continue;
    if (L.kind === 'geyser') { const e = geyE(L, SIM_W.t + d / sp); if (e > 0.85) { aim = L.lat; break; } }
    else if (SH.gates && (L.kind === 'sluice' || L.kind === 'drawbridge' || L.kind === 'portcullis') && (SH.gateLat == null || L.lat === SH.gateLat)) { aim = L.lat; break; }
  }
  if (aim == null) return inp;
  const P = trackPoint(C, r.s + Math.min(160, 60 + sp * 0.3), aim), want = Math.atan2(P.y - r.y, P.x - r.x);
  inp.steer = clamp(angDiff(want, Math.atan2(r.vy, r.vx)) * 3, -1, 1);
  return inp;
};
})();
