// ==== 48_town_lp_2_gate.js ====
// Lampline room 2, Rock Gate (town piece lp_gate, rule: commit). The trench ends at a notch between two rock walls;
// a big kicker in the notch launches you off a cliff into the open valley: the course's first big air. Ideas only.
//
// As the player meets it: the run necks to 170 between staggered rock walls (G ~amp), two rock pillars stand either
// side of the notch with a lamp on each, chevron boards point at the middle. The middle third is a cliff (partial D)
// with a K3 on its lip: commit to the big air. The sides roll down narrow ride-around ramps (slow, safe, no score).
// Below, the valley opens wide (380): a long release with a roller and a small kicker to settle.

const LP_GATE_LEN = 3200;
townPiece({
  id: 'lp_gate', name: 'Rock Gate', rule: 'commit', tod: 'night', len: LP_GATE_LEN, w: 260,
  what: 'The trench necks into a notch between rock walls: take the big kicker off the cliff in the middle for the first big air, or roll down a narrow ramp at either side.',
  build() {
    const ev = [
      [0, 'w170 g0.32 t:pack'],
      [150, 'G1150l^150~14 G1150r^150~14'],
      [640, 'Pchev@-50:1 Pchev@50:-1'],
      [900, 'T34@-112^110 T34@112^110'],
      [1060, 'K3'], [1150, 'D56@-48,48'],
      [1300, 'w380 g0.24'], [2000, 'o6'], [2600, 'K1@-70'],
    ];
    const room = {
      col: '#b8c4ec', tint: 0.45, pat: 'sastrugi', amb: LP.dusk, clear: true,
      objs: [{ m: 'lp_lamp', ds: 880, lat: -88, rot: 0 }, { m: 'lp_lamp', ds: 880, lat: 88, rot: Math.PI }],
      edge: [{ m: ['snowrock0', 'snowrock1', 'snowrock2'], d0: 20, rows: 2, gap: 26, skip: 0.3, jit: 16, ds0: 1300 },
        { m: ['snowspruce0', 'snowspruce1', 'snowpine'], d0: 60, rows: 2, gap: 30, skip: 0.4, jit: 30, ds0: 1500 }],
    };
    return { room, ev };
  },
});
