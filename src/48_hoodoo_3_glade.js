// ==== 48_hoodoo_3_glade.js ====
// Glade Braid (Hoodoo room `glade`, rule `route` + `surface`): three tree runs side by side down a forested bench, each its
// own surface (Braid lanes, t<len>:<surf>@lat0,lat1), and the surfaces swap at the clearings between the stands. As the
// player meets it (len 9800):
//   0..500      the bench opens to 420 wide; chevron boards at the two stands' noses.
//   500..2600   stand A: ice left (fast, two curved rails), pack middle (kickers), powder right (slow, wind lips and a
//               pillow line of snow mounds to pop off).
//   2600..3150  clearing 1: red rock shows, a hoodoo stands in the middle of it, the run bends right. Swap.
//   3150..5300  stand B: powder left, ice right (rails), pack middle. Out past the left trees, a secret lane: a
//               groomed cat track with a box and a kicker, back in at the end of the stand.
//   5300..5800  clearing 2: bends left. Swap.
//   5800..7900  stand C: pack left (kickers), ice middle (a long curved rail), powder right (lips).
//   7900..9800  the stands end, the bench narrows to the creek: a berm left, rollers, the first cabins at the edges.
// Play rule (route + surface): every stand is a pick between three ways of being fast. Ice is quickest if you hold your
// edge (grip 0.42, it slides), powder drags but every feature in it scores, pack is the safe middle. Rivals spread out.
// Models: kit pieces; the stands are ordinary tree islands (their trees come with the island).
const HD_GL_ISL = 76, HD_GL_IHW = 24; // the two stands: lat ±76, half-width 24 -> lanes [-210,-100] [-52,52] [100,210]
hoodooRoom({
  id: 'glade', name: 'Glade Braid', rule: 'route', len: 9800, w: 420,
  what: 'Three tree runs side by side, ice, packed and powder, split by two stands of pines; the surfaces swap at every clearing. Ice is fastest if you hold your edge, powder drags but its lips and pillows score.',
  build() {
    const objs = [], o = (m, ds, lat, rot) => objs.push({ m, ds, lat, rot: rot || 0 });
    const L = [-155, 0, 155], A = HD_GL_ISL, H = HD_GL_IHW;
    const stand = (d, len) => `i${len}@-${A}:${H} i${len}@${A}:${H}`;
    // a stand's lanes: surf per lane (left, middle, right) for len units
    const braid = (len, s) => s.map((k, j) => k === 'pack' ? '' : `t${len}:${k}@${j === 0 ? -260 : j === 1 ? -A + H + 2 : A + H + 2},${j === 0 ? -A - H - 2 : j === 1 ? A - H - 2 : 260}`).filter(Boolean).join(' ');
    // clearings: a hoodoo and boulders in the open, rock showing
    o('hd_hoodoo1', 2860, 0); o('hd_boulder1', 2800, -150); o('hd_boulder2', 2920, 170);
    o('hd_hoodoo3', 5560, -20); o('hd_boulder0', 5420, 140); o('hd_boulder2', 5520, -170);
    // the run-out: hoodoos at the edges as the bench narrows
    o('hd_hoodoo0', 8300, -180); o('hd_hoodoo2', 8700, 170); o('hd_boulder1', 9200, -120); o('hd_boulder0', 9500, 100);
    const ev = [
      [0, 'w420 g0.3 t:pack'],
      [380, `Pchev@-${A}:-1 Pchev@${A}:1`],
      // stand A: ice | pack | pow
      [500, stand(500, 2100) + ' ' + braid(2100, ['ice', 'pack', 'pow'])],
      [700, 'R700@-150,-170,-160,-130,-140^3,8,10,8,4'],
      [1650, 'R620@-140,-125,-160,-170^3,9,9,4'],
      [800, 'K1@0'], [1500, 'K2@0'], [2200, 'K1@10'],
      [760, 'J1@150'], [1200, 'U22@165^7'], [1340, 'U22@140^7'], [1480, 'U24@170^8'], [1900, 'J2@160'], [2350, 'J1@140'],
      // clearing 1
      [2700, 'r14:1200'],
      // stand B: pow | pack | ice, and the secret cat track out left
      [3150, stand(3150, 2150) + ' ' + braid(2150, ['pow', 'pack', 'ice'])],
      [3200, 'S2000@-300:34'],
      [3400, 'R620@145,160,170,150,135^3,9,11,9,4'], [4300, 'R600@140,170,160,150^3,10,10,4'],
      [3500, 'K2@0'], [4500, 'K1@0'], [5000, 'K1@-10'],
      [3350, 'J2@-160'], [3800, 'U22@-150^7'], [3940, 'U24@-170^8'], [4080, 'U22@-140^7'], [4700, 'J1@-155'],
      [3500, 'R300@-300^b'], [4400, 'K2@-300'],
      // clearing 2
      [5300, 'l16:1100'],
      // stand C: pack | ice | pow
      [5800, stand(5800, 2100) + ' ' + braid(2100, ['pack', 'ice', 'pow'])],
      [6100, 'R1000@0,20,-20,15,0^3,9,11,12,10,4'],
      [6050, 'K1@-155'], [6800, 'K2@-150'], [7500, 'K1@-160'],
      [6150, 'J2@150'], [6700, 'U24@160^8'], [6840, 'U22@140^7'], [7400, 'J1@165'],
      [7900, 'w340'],
      [8200, 'bl26:800'],
      [8200 + 363, 'o7'],
      [8900, 'K1@30'],
      [9300, 'w380 o6'],
    ];
    const room = {
      col: '#f4f6fc', tint: 0.25, pat: 'powder', clear: true, objs, threshold: 'hd_ponderosa1',
      edge: [{ m: ['hd_ponderosa0', 'snowspruce1', 'hd_ponderosa1', 'snowpine', 'snowspruce0'], d0: 10, rows: 3, gap: 22, rowGap: 22, skip: 0.2, jit: 12, ds1: 8000 },
        { m: ['hd_bluff0', 'hd_bluff1', 'hd_bluff2'], d0: 120, rows: 1, gap: 64, skip: 0.3, ds0: 7600 },
        { m: ['hd_boulder0', 'hd_ponderosa1', 'snowdrift'], d0: 10, rows: 1, gap: 40, skip: 0.4, jit: 16, ds0: 7900 }],
      paint(ds, lat, cs) {
        hdNoon(cs, ds, lat);
        const clr = (ds > 2550 && ds < 3200) || (ds > 5250 && ds < 5850) || ds > 7900;
        if (clr) hdRockShow(ds, lat, cs, 0.8, 63, 30);
      },
    };
    return { room, ev };
  },
});
