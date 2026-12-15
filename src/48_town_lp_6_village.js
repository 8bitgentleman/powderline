// ==== 48_town_lp_6_village.js ====
// Lampline room 6, Lamplight Village (town piece lp_village, rule: levels). A village lighting up for the night,
// grown over time (47_rooms.js villageGrow): curved streets between houses on two levels, a rooftop line of flat roofs
// ridden as rails, warm light strings across the streets. Ideas only.
//
// Ride the streets (curved, narrow, houses solid either side) or get up on the rooftop line and ride it across the
// village, jumping the gap at the wide street crossing. Light strings span the main street; the lamps are warm now.

const LP_VILLAGE_LEN = 5400;
townPiece({
  id: 'lp_village', name: 'Lamplight Village', rule: 'levels', tod: 'night', len: LP_VILLAGE_LEN, w: 300,
  what: 'A village lighting up for the night: weave its curved streets between the houses, or ride the rooftop line across it and jump the gap over the wide street.',
  build() {
    const ev = [
      [0, 'w300 g0.28'], [500, 'K1@-50'], [800, 'w560'],
      [3800, 'w260'], [4100, 'K1'], [4800, 'o6'],
    ];
    const room = {
      col: '#f4e8e0', tint: 0.3, pat: 'cord', amb: LP.night, clear: true,
      village: { ds0: 1200, ds1: 3500, seed: 23, cores: [[220, -95], [900, 135], [1670, -40]], streets: [[-10, 48], [-175, 40], [165, 36]], roof: { ds0: 160, ds1: 1970, lat: 55 } },
      strings: { step: 320, off: 1200, ds1: 3600, z: 30 },
      lamps: [{ m: ['lp_lamp_w'], step: 200, d: 10, ds1: 1100, both: true }, { m: ['lp_lamp_w'], step: 200, d: 10, ds0: 3600, both: true }],
      edge: [{ m: ['snowspruce0', 'snowspruce1', 'cottage_snow'], d0: 24, rows: 2, gap: 30, skip: 0.4, ds1: 1100 }],
    };
    return { room, ev };
  },
});
