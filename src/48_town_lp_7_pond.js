// ==== 48_town_lp_7_pond.js ====
// Lampline room 7, Pond Loop (town piece lp_pond, rule: route). The run hooks round a frozen pond in the square to the
// finish. Ideas only.
//
// The street swings right, then hard left round the pond, then right again into the finish: rollers and lanterns on
// the way round. The corner cut: a big kicker before the hook flies straight over the pond ice to a landing deck on
// the far side (A, 40_course.js). Pop off it at cruising speed and you make it; roll off it without a pop and you fall
// short onto the ice, MISSED THE GAP, back before the kicker. Bots and rivals ride the street (test/lampline.js).

// ---------- the pond ----------
// a frozen pond 240 across, flush with the snow: a lumpy shore bank, a dark rim of black ice, clear blue ice with
// skate arcs scratched in it and a few cracks, warm lantern light caught in the ice near the shore. Looks only
const LP_POND_R = 120;
function vLpPond() {
  const R = LP_POND_R, S = R * 2 + 12, c = S / 2, v = new Vox(S, S, 3);
  const rnd = mulberry32(4401);
  const arcs = []; for (let k = 0; k < 9; k++) arcs.push([c + (rnd() - 0.5) * R, c + (rnd() - 0.5) * R, 14 + rnd() * 40, rnd() * TAU, 1 + rnd() * 2.5]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy);
    const edge = R * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7 + 2)), e = d - edge;
    if (e > 6) continue;
    if (e > 0) { // the shore bank: snow heaped round the ice, shaded blue on the ice side
      const h = e < 3 ? 2 : 1;
      for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? (e < 1.5 ? MT.snowB : MT.snow) : MT.snowB, 3);
      continue;
    }
    let col = e > -4 ? LP.iceD[1] : e > -8 ? LP.iceD[0] : mtPick(LP.ice, (x >> 3) + (y >> 3) * 5, 3);
    // skate arcs: thin pale scratches
    for (const q of arcs) { const r = Math.hypot(x - q[0], y - q[1]); if (Math.abs(r - q[2]) < 0.6 && Math.sin(Math.atan2(y - q[1], x - q[0]) * q[4] + q[3]) > 0.2 && e < -6) col = 0xe8f4ff; }
    // cracks: a few jagged dark lines from the rim inward
    if (e < -6 && Math.abs(Math.sin(a * 5 + 0.7)) < 0.012 * (R / Math.max(8, d)) && d > R * 0.3) col = LP.iceD[1];
    v.set(x, y, 0, col, e < -8 && hashf(x >> 2, y >> 2, 9) < 0.05 ? 2 : 3);
  }
  return v;
}
def('lp_pond', { N: 4, col: 0, outline: false, shadow: false }, () => vLpPond());

const LP_POND_LEN = 3400;
// the hook: K3 at ds 900, then right 70, left 140 round the pond, right 70; the left bend's apex is at LP_POND_APEX
const LP_POND_K = 900, LP_POND_DEG = 60, LP_POND_TR = 180, LP_POND_ST = 180, LP_POND_A = 1100;
const LP_POND_HOOK = `s40 r${LP_POND_DEG}:${LP_POND_TR} s100 o5 s${LP_POND_ST - 100} l${2 * LP_POND_DEG}:${LP_POND_TR} s100 o5 s${LP_POND_ST - 100} w320 r${LP_POND_DEG}:${LP_POND_TR}`;
const LP_POND_APEX = LP_POND_K + 40 + 2 * LP_POND_DEG * Math.PI / 180 * LP_POND_TR + LP_POND_ST; // the middle of the left bend
townPiece({
  id: 'lp_pond', name: 'Pond Loop', rule: 'route', tod: 'night', len: LP_POND_LEN, w: 260,
  what: 'The finish hooks round a frozen pond: ride the street round it over rollers between lanterns, or pop the big kicker and corner-cut straight over the ice to the deck on the far side; miss it and you go back before the kicker.',
  build() {
    const ev = [
      [0, 'w260 g0.34'], [300, 'o6'],
      [650, 'Pchev@-60:1 Pchev@60:-1'],
      [LP_POND_K, 'w240 K3@-45 A' + LP_POND_A + ':220 ' + LP_POND_HOOK],
      [1300, 'g0.2 x'], [1700, 'Pstand@-205:-1 Pstand@205'], [2400, 'x'],
    ];
    // the square: the pond inside the hook, right under the corner cut's flight (450 on from the kicker, on its line:
    // the spot farthest from the street), lanterns round its shore, chalets round the outside of the street
    const pondAt = (C, RM) => { const g = C.F.gap.find(q => q.k.s > RM.s0), K = trackPoint(C, g.k.s, g.k.lat); return [K.x + Math.cos(K.a) * 450, K.y + Math.sin(K.a) * 450]; };
    const near = (C, RM, x, y) => { const q = locateAny(C, x, y); return q.i < 0 ? null : { ds: q.s - RM.s0, lat: q.lat, off: Math.abs(q.lat) - C.hw[q.i] }; };
    const room = {
      col: '#f0e4ec', tint: 0.3, pat: 'cord', amb: LP.night, clear: true,
      objs: (C, RM) => {
        const [px, py] = pondAt(C, RM), p = near(C, RM, px, py), out = [];
        if (p) out.push({ m: 'lp_pond', ds: p.ds, lat: p.lat, rot: 0, fl: OB_NOCOL, low: true });
        for (let k = 0; k < 11; k++) { // the ring of lanterns round the shore
          const a = k / 11 * TAU + 0.3, q = near(C, RM, px + Math.cos(a) * (LP_POND_R + 14), py + Math.sin(a) * (LP_POND_R + 14));
          if (q && q.off > 6) out.push({ m: 'lanternpost', ds: q.ds, lat: q.lat, rot: 0 });
        }
        return out;
      },
      lamps: [{ m: ['lanternpost'], step: 120, d: 8, both: true }],
      // chalets round the outside of the street, none under the corner cut's flight
      edge: [{ m: ['cottage_snow', 'cottage_blue', 'lodge'], d0: 30, rows: 1, gap: 54, skip: 0.25, jit: 16, sides: [1], ds1: LP_POND_K },
        { m: ['cottage_snow', 'cottage_blue', 'lodge'], d0: 30, rows: 1, gap: 54, skip: 0.25, jit: 16, sides: [1, -1], ds0: LP_POND_K + LP_POND_A + 500 },
        { m: ['cottage_snow', 'cottage_blue', 'lodge'], d0: 30, rows: 1, gap: 54, skip: 0.25, jit: 16, sides: [-1], ds1: LP_POND_K + 200 }],
    };
    return { room, ev };
  },
});
