// ==== 48_hoodoo_1_rim.js ====
// Ponderosa Rim (Hoodoo room `rim`, rule `route`): the start. A plateau of tall pines at the top of the red-rock
// country; through the trunks you see the first bluffs. As the player meets it (len 4200):
//   0..600      the start: a wide trodden pad under the pines, flags, a gentle grade to get going.
//   600..2400   the pines close in: two lines either side of a stand of trunks (an island), the left a curved log rail
//               along a fallen ponderosa, the right two small kickers. They rejoin at a clearing.
//   2400..4200  the rim: the trees open, sandstone starts to show through the snow at the edges, a berm left and a
//               right off-camber, wind lips in the lee of boulders, the first bluffs on both sides.
// Play rule (route): a two-line warm-up. Left = jib (rail), right = air (kickers). The first taste of a branch.
// Models: hd_ponderosa*, hd_boulder*, hd_bluff* (kit).
hoodooRoom({
  id: 'rim', name: 'Ponderosa Rim', rule: 'route', len: 4200, w: 280,
  what: 'Out of the start under tall pines; a stand of trunks splits the run, a fallen-log rail on the left, two kickers on the right, then the trees open onto the rim.',
  build() {
    const objs = [], o = (m, ds, lat, rot) => objs.push({ m, ds, lat, rot: rot || 0 });
    // the stand between the two lines: big ponderosas on the island
    for (let d = 760; d < 2300; d += 46) for (const l of [-14, 14]) o('hd_ponderosa' + ((d / 46 | 0) % 2), d + (l > 0 ? 23 : 0), l + Math.sin(d * 0.02) * 6);
    // the fallen log the left rail rides along: a log lying beside the rail, look only
    o('hd_boulder1', 2480, -122); o('hd_boulder2', 2540, 96); o('hd_boulder0', 3300, 70); o('hd_boulder2', 3700, -60);
    const ev = [
      [0, 'w280 g0.18 t:pack'],
      [120, 'Pstand@-205:-1 Pstand@205'],
      [300, 'x h'],
      [600, 'g0.26'],
      [700, 'Pchev@-70:-1 Pchev@70:1'],
      [760, 'i1600@0:34'],
      [900, 'R620@-90,-100,-110,-95,-80^3,7,9,8,4:wood'],
      [1000, 'K1@95'],
      [1700, 'K1@85'],
      [1800, 'R380@-80,-90,-80^b'],
      [2400, 'w320'],
      [2500, 'bl28:700'],
      [2500 + 342, 'J1@110'],
      [3000, 'b-10r22:800'],
      [3307, 'K2@-30'],
      [3550, 'R400@40,60,70,50^3,9,9,4'],
      [3800, 'J1@-80'],
      [4000, 'K1@20'],
    ];
    const room = {
      col: '#fbf8f6', tint: 0.2, pat: 'cord', clear: true, objs,
      edge: [{ m: ['hd_ponderosa0', 'hd_ponderosa1', 'snowspruce1', 'hd_ponderosa0', 'snowpine'], d0: 12, rows: 3, gap: 24, rowGap: 22, skip: 0.2, jit: 10, ds1: 2600 },
        { m: ['hd_boulder0', 'hd_boulder2', 'snowdrift', 'hd_ponderosa1'], d0: 8, rows: 1, gap: 40, skip: 0.4, jit: 16, ds0: 2400 },
        { m: ['hd_bluff0', 'hd_bluff2', 'hd_bluff1'], d0: 70, rows: 1, gap: 64, skip: 0.15, ds0: 2700 }],
      rows: [{ m: ['parkflag', 'parkflag2'], step: 70, lats: ['L', 'R'], d: 8, ds1: 700 }],
      paint(ds, lat, cs, on, hw) {
        hdNoon(cs, ds, lat);
        if (ds > 2400) hdRockShow(ds, lat, cs, on, hw, clamp((ds - 2400) / 1200, 0, 1), 61);
      },
    };
    return { room, ev };
  },
});
