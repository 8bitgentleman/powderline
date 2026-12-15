// ==== 48_town_lp_4_slot.js ====
// Lampline room 4, Slot Gorge (town piece lp_slot, rule: levels). Dead straight and narrow between tall dark rock:
// pure speed. Ideas only.
//
// The floor is sheet ice (fast, little grip) between gorge walls that step in and out as staggered benches. Above the
// floor on alternate sides runs the ice ledge: long tall rails (^t) a rider can jump onto and hold, quicker than the
// floor (rails run at 1.25x entry speed) but with nowhere to bail. Rollers on the floor, blue lamps on the benches,
// thinning out down the gorge.

const LP_SLOT_LEN = 8000;
townPiece({
  id: 'lp_slot', name: 'Slot Gorge', rule: 'levels', tod: 'night', len: LP_SLOT_LEN, w: 180,
  what: 'Dead straight and narrow on sheet ice between dark walls: ride the floor, or jump up onto the long ice ledge that runs along one wall, then the other, quicker but with nowhere to bail.',
  build() {
    const ev = [
      [0, 'w180 g0.38 t:ice'],
      [120, 'G7700l^160~12 G7700r^160~12'],
      [500, 'K1@20'], [700, 'R1500@-56^t:gold'],
      [2400, 'o6'], [2700, 'K1@-20'], [2900, 'R1700@56^t:gold'],
      [4800, 'o6'], [5100, 'K1@20'], [5300, 'R1700@-56^t:gold'],
      [7200, 'o5'],
    ];
    const room = {
      col: '#9cb4e4', tint: 0.5, pat: 'ice', amb: LP.deep, clear: true,
      lamps: [{ m: ['lp_lamp'], step: 340, d: 4, ds1: 6000 }],
      light: '#6aa8ff', lightLats: [-0.9, 0.9], lightStep: 420, lightA: 0.35,
    };
    return { room, ev };
  },
});
