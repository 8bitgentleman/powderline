// ==== 48_town_lp_5_falls.js ====
// Lampline room 5, Frozen Falls (town piece lp_falls, rule: commit). The gorge ends at the top of a frozen waterfall
// with the village's first warm lights below. Ideas only: here the falls are a jump off the top, not a ride beside it.
//
// A big kicker on the lip, then the run rolls over a steep ice face (a D drop with a roll-over) into a plunge pool of
// deep slush (a braid lane of powder across the whole width). Tuck and pop to clear the face and the pool and land on
// packed snow at the village's door; come up short and you ride the ice face down into the slush, slower.

const LP_FALLS_LEN = 1250;
townPiece({
  id: 'lp_falls', name: 'Frozen Falls', rule: 'commit', tod: 'night', len: LP_FALLS_LEN, w: 220,
  what: 'The gorge ends on the lip of a frozen waterfall: tuck and pop the big kicker to clear the ice face and the slush pool below, or come up short and ride the face down into the slush.',
  build() {
    const ev = [
      [0, 'w220 g0.32 t:pack'],
      [60, 'G900l^160 G900r^160'],
      [400, 'Pchev@-60:1 Pchev@60:-1'],
      [700, 'K3'], [790, 'D80:240'],
      [1030, 't560:pow@-300,300 t:pack'],
      [1100, 'w300 g0.26'],
    ];
    const room = {
      col: '#a8c0ec', tint: 0.5, pat: 'ice', amb: LP.deep, clear: true,
      edge: [{ m: ['serac', 'seracglow', 'serac'], d0: 14, rows: 2, gap: 24, skip: 0.25, ds0: 700, ds1: 1600 },
      ],
    };
    return { room, ev };
  },
});
