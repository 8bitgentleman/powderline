// Throwaway clip helper (not game code): scripted on-rail moves for the bot, for `pl clip --eval "window.ACTS=[...];$(cat tools/mockup/rail_acts.js)"`.
// ACTS: [{ rail: <C.F.rail idx>, u: <units along it>, gk: 1-4 (switch-up) | hop: true | xfer: -1|1 (transfer) | spin: -1|1 (hop spin) }]
(function () {
  const _b = botInput;
  botInput = function (C, r, skill, mem) {
    const inp = _b(C, r, skill, mem);
    if (!r.rail) { mem.acts = null; return inp; }
    mem.acts = mem.acts || new Set();
    const idx = r.rail.idx;
    for (const A of window.ACTS || []) {
      if (A.rail !== idx || mem.acts.has(A) || r.railU < A.u) continue;
      mem.acts.add(A);
      if (A.gk) inp.gk = A.gk;
      if (A.hop || A.xfer != null) { inp.hop = true; if (A.xfer != null) inp.xfer = A.xfer; }
      if (A.spin) { inp.hop = true; inp.xfer = 0; mem.spin = A.spin; }
    }
    if (r.hopOn && mem.spin) { inp.steer = Math.abs(r.hopSpin) > Math.PI * 0.85 ? 0 : mem.spin; }
    if (!r.hopOn && !inp.hop) mem.spin = 0;
    return inp;
  };
})();
