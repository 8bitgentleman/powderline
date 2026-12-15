// ==== 48_town_lp_1_groove.js ====
// Lampline room 1, The Groove (town piece lp_groove, rule: route). Our own version of the reference's opening: a carved
// trench snaking down a valley under dark cliffs, lamps on its walls. Ideas only.
//
// As the player meets it: three long trench sections (H half-pipes on a meandering line), each opening into a basin
// before the next. Two lines all the way down:
//   * the runnel: a narrow strip of carved ice down the trench floor (a braid lane, t<len>:ice). Fastest, but low grip
//     on a snaking line: hold it and you slide wide into the walls.
//   * the walls: ride up the banks, air off the lips (pipe lips launch you) for tricks and boost; curved gold rails ride
//     the floor's shoulder in the basins.
// Edge: blue lamps on both lips every 150 (lp_lamp), dark rock beyond. Ground: corduroy pack, the runnel glass-blue.
// The trench walls are the berm/pipe cross-section of 40_course.js (XK_PIPE), so no new engine piece.

const LP_GROOVE_LEN = 8600;
townPiece({
  id: 'lp_groove', name: 'The Groove', rule: 'route', tod: 'night', len: LP_GROOVE_LEN, w: 230,
  what: 'A carved trench snakes down the valley between blue lamps: hold the ice runnel on its floor (fast, slides wide on the bends) or ride the walls and air the lips for boost; the trench opens into basins of kickers and rails between sections.',
  build() {
    const ev = [
      [0, 'w230 g0.3 t:pack M7:1700'],
      [250, 'H2300'], [420, 't2050:ice@-18,18'],
      [1000, 'o5'], [1700, 'K1'],
      // basin 1: the trench opens; a wind lip under the left wall, a curved rail round to the right
      [2550, 'w360'], [2750, 'J1@-110'], [3000, 'R420@-40,-90,-110,-80^m:gold'], [3150, 'K2@70'], [3650, 'U36@-30^7'],
      [3900, 'w230'], [4100, 'H2400'], [4260, 't2150:ice@-18,18'], [4900, 'o6'], [5700, 'K1'],
      // basin 2: the run widens round a rock tor, a wind lip in its lee, a rail on the other side
      [6500, 'w380'], [6700, 'T36@0^40'], [6760, 'J2@60'], [6800, 'R360@-80,-120,-110^m:gold'], [7300, 'K2@-50'],
      [7700, 'w230'], [7900, 'M0'], [8000, 'o5'],
    ];
    // the trench's marker lights: blue pucks set into both walls every 110, never solid (they glow at blue hour)
    const H = [[250, 2550], [4100, 6500]];
    const marks = (C, RM) => {
      const out = [];
      for (const [a, b] of H) for (let d = a + 60; d < b - 40; d += 110) for (const sd of [-1, 1]) {
        const i = clamp(Math.round((RM.s0 + d) / STEP), 0, C.n - 1);
        out.push({ m: 'lp_marker', ds: d + (sd > 0 ? 55 : 0), lat: sd * C.hw[i] * 0.8, rot: 0, fl: OB_NOCOL });
      }
      return out;
    };
    const room = {
      col: '#c8d4f4', tint: 0.4, pat: 'cord', amb: LP.dusk, clear: true,
      lamps: [{ m: ['lp_lamp'], step: 150, d: 5, both: true }], objs: marks,
      edge: [{ m: ['snowrock0', 'snowrock1', 'snowrock2', 'snowspruce0'], d0: 26, rows: 2, gap: 30, rowGap: 30, skip: 0.45, jit: 20 }],
      scatter: [{ m: ['snowdrift'], per: 2, w: 0.9 }],
    };
    return { room, ev };
  },
});
