// ==== 48_town_lp_4_slot.js ====
// Lampline room 4, Slot Gorge (town piece lp_slot, rule: levels). A narrow canyon of tall dark rock that snakes
// (a meander plus three hard bends between the ledges): pure speed, but you have to steer it. Ideas only.
//
// The floor is sheet ice (fast, little grip) between gorge walls that step in and out as staggered benches. Above the
// floor on alternate sides runs the ice ledge: long tall rails (^t) a rider can jump onto and hold, quicker than the
// floor (rails run at 1.25x entry speed) but with nowhere to bail. Each ledge has rail items (tokens to hop for,
// a bar to hop, a gap to clear) so nothing on it runs more than about a second and a half without something to do. Rollers on the floor, blue lamps on the benches,
// thinning out down the gorge.

const LP_SLOT_LEN = 8000;
townPiece({
  id: 'lp_slot', name: 'Slot Gorge', rule: 'levels', tod: 'night', len: LP_SLOT_LEN, w: 180,
  what: 'A narrow snaking canyon on sheet ice between dark walls: ride the floor, or jump up onto the long ice ledge that runs along one wall, then the other, quicker but with nowhere to bail.',
  build() {
    const ev = [
      [0, 'w180 g0.38 t:ice M14:1500'],
      [120, 'G7700l^160~22 G7700r^160~22'],
      [500, 'K1@20'], [700, 'R1500@-56^t:gold~tok420,tok460,bar850,gap1120:90'],
      [2280, 'l34:420'], [2400, 'o6'], [2700, 'K1@-20'], [2900, 'R1700@56^t:gold~bar450,tok850,tok890,gap1250:100'],
      [4680, 'r38:420'], [4800, 'o6'], [5100, 'K1@20'], [5300, 'R1700@-56^t:gold~tok400,tok440,gap800:90,bar1300'],
      [7050, 'l30:400'], [7200, 'o5'], [7700, 'M0'],
    ];
    const room = {
      col: '#9cb4e4', tint: 0.5, pat: 'ice', amb: LP.deep, clear: true,
      lamps: [{ m: ['lp_lamp'], step: 340, d: 4, ds1: 6000 }],
      light: '#6aa8ff', lightLats: [-0.9, 0.9], lightStep: 420, lightA: 0.35,
    };
    return { room, ev };
  },
});
