// ==== 48_town_lp_6_village.js ====
// Lampline room 6, Lamplight Village (town piece lp_village, rule: levels). A village lighting up for the night,
// grown over time (47_rooms.js villageGrow): curved streets between houses on two levels, a rooftop line of flat roofs
// ridden as rails, warm light strings across the streets. Ideas only.
//
// Ride the streets (curved, narrow, houses solid either side) or get up on the rooftop line and ride it across the
// village, jumping the gap at the wide street crossing. Light strings span the main street; the lamps are warm now.

const LP_VILLAGE_LEN = 5700;
// the grown village: the main street starts on the rooftop line's side, so the way up onto the roofs (the roof kicker
// at its start) is from the street itself, not across a back lot
const LP_VILLAGE_SPEC = { ds0: 1500, ds1: 3800, seed: 67, mainLat: 15, cores: [[220, -95], [900, 135], [1670, -40]], streets: [[30, 48], [-160, 40], [175, 36]], roof: { ds0: 160, ds1: 1970, lat: 55 } };
townPiece({
  id: 'lp_village', name: 'Lamplight Village', rule: 'levels', tod: 'night', len: LP_VILLAGE_LEN, w: 300,
  what: 'A village lighting up for the night: weave its curved streets between the houses, or ride the rooftop line across it and jump the gap over the wide street.',
  build() {
    const ev = [
      [0, 'w300 g0.28'], [370, 'K2@30'], [650, 'g0.14'], [1000, 'w560'], [1700, 'g0.3'],
      [4100, 'w260'], [4400, 'K1'], [5100, 'o6'],
    ];
    const room = {
      col: '#f4e8e0', tint: 0.3, pat: 'cord', amb: LP.night, clear: true,
      village: LP_VILLAGE_SPEC,
      strings: { step: 320, off: 1500, ds1: 3900, z: 30 },
      lamps: [{ m: ['lp_lamp_w'], step: 200, d: 10, ds1: 1300, both: true }, { m: ['lp_lamp_w'], step: 200, d: 10, ds0: 3900, both: true }],
      edge: [{ m: ['snowspruce0', 'snowspruce1', 'cottage_snow'], d0: 24, rows: 2, gap: 30, skip: 0.4, ds1: 1300 }],
    };
    return { room, ev };
  },
});
