// ==== 48_town_lp_5_falls.js ====
// Lampline room 5, Frozen Falls (town piece lp_falls, rule: commit). The gorge ends at the top of a frozen waterfall
// with the village's first warm lights below. Ideas only: here the falls are a jump off the top, not a ride beside it.
//
// A big kicker on the lip, then the run rolls over a steep ice face (a D drop with a roll-over) into a plunge pool of
// deep slush (a braid lane of powder across the whole width). Tuck and pop to clear the face and the pool and land on
// packed snow at the village's door; come up short and you ride the ice face down into the slush, slower.

const LP_FALLS_LEN = 1250, LP_FALLS_FACE = [790, 1030], LP_FALLS_POOL = 1590;
// the ground: the frozen cascade on the face (columns of pale and deep ice running down it, 2-unit blocks), then the
// plunge pool's churned grey slush with lumps of broken ice
function lpFallsPaint(ds, lat, cs) {
  const qd = Math.floor(ds / 2) * 2, ql = Math.floor(lat / 2) * 2;
  const set = (c) => { cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; };
  if (ds > LP_FALLS_FACE[0] - 10 && ds < LP_FALLS_FACE[1]) {
    const col = Math.floor((ql + 400) / 6), n = hashf(col, 3, 17), u = (qd - LP_FALLS_FACE[0]) / (LP_FALLS_FACE[1] - LP_FALLS_FACE[0]);
    const streak = vnoise(col * 0.9, qd * 0.03 + n * 9, 33);
    set(streak > 0.62 ? 0xeaf6ff : streak > 0.45 ? mtPick(LP.ice, col, 2) : u > 0.7 && n < 0.4 ? LP.iceD[0] : LP.iceD[1]);
    return;
  }
  if (ds >= LP_FALLS_FACE[1] && ds < LP_FALLS_POOL) {
    const e = Math.min(ds - LP_FALLS_FACE[1], LP_FALLS_POOL - ds), n = vnoise(qd * 0.05, ql * 0.05, 41);
    if (e < 30 && n > e / 30) return; // ragged edges
    const lump = hashf(Math.floor(qd / 6), Math.floor((ql + 999) / 6), 43) < 0.06;
    set(lump ? 0xdcecf8 : n > 0.55 ? 0xb8c4d8 : n > 0.3 ? 0xa4b0c8 : 0x96a2bc);
  }
}
townPiece({
  id: 'lp_falls', name: 'Frozen Falls', rule: 'commit', tod: 'night', len: LP_FALLS_LEN, w: 220,
  what: 'The gorge ends on the lip of a frozen waterfall: tuck and pop the big kicker to clear the ice face and the slush pool below, or come up short and ride the face down into the slush.',
  build() {
    const ev = [
      [0, 'w220 g0.32 t:pack'],
      [60, 'G900l^160 G900r^160'],
      [400, 'Pchev@-60:1 Pchev@60:-1'],
      [700, 'K3'], [LP_FALLS_FACE[0], 'D80:240'],
      [LP_FALLS_FACE[1], 't' + (LP_FALLS_POOL - LP_FALLS_FACE[1]) + ':pow@-300,300 t:pack'],
      [1100, 'w300 g0.26'],
    ];
    const room = {
      col: '#a8c0ec', tint: 0.5, pat: 'ice', amb: LP.deep, clear: true, paint: lpFallsPaint,
      edge: [{ m: ['serac', 'seracglow', 'serac'], d0: 14, rows: 2, gap: 24, skip: 0.25, ds0: 700, ds1: 1600 },
      ],
    };
    return { room, ev };
  },
});
