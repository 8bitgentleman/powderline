// ==== 48_hoodoo_3_glade.js ====
// Glade Braid (Hoodoo room `glade`, rule `route` + `surface`): three tree runs side by side down a forested bench, each its
// own surface (Braid lanes, t<len>:<surf>@lat0,lat1). As the player meets it (len 7800):
//   0..500      the bench opens to 420 wide; chevron boards at the stand's noses.
//   500..2300   stand A: ice left (fast, two curved rails), pack middle (kickers), powder right (slow, wind lips and a
//               pillow line of snow mounds to pop off).
//   2300..2850  clearing: red rock shows, a hoodoo stands in it, the run bends right.
//   2850..5450  THE TWIST: four short stands, each set a little left or right of the last, so the three lanes weave;
//               and the surfaces braid: every gap, each strand crosses to another lane (ice goes left, middle, right,
//               middle). Hold the ice and you cut across at every gap (a kicker sits on each ice crossing); stay put and
//               your surface changes under you. Out past the left trees, a secret cat track with a box and a kicker.
//   5450..5900  clearing: bends left.
//   5900..7800  the stands end, the bench narrows to the creek: a berm left, rollers, the first cabins at the edges.
// Play rule (route + surface): ice is quickest if you hold your edge (grip 0.42, it slides) and keep crossing, powder
// drags but every feature in it scores, pack is the safe middle. Rivals spread out. (Matt, 2026-12-15: three long
// braids in a row were boring; the twist replaced stands B and C.)
// Models: kit pieces; the stands are ordinary tree islands (their trees come with the island).
const HD_GL_ISL = 76, HD_GL_IHW = 24; // stand A: lat ±76, half-width 24 -> lanes [-210,-100] [-52,52] [100,210]
// the twist: per stand, its sideways shift and its surfaces (left, middle, right)
const HD_GL_TWIST = [[0, ['ice', 'pack', 'pow']], [30, ['pack', 'ice', 'pow']], [0, ['pack', 'pow', 'ice']], [-30, ['pow', 'ice', 'pack']]];
const HD_GL_T0 = 2800, HD_GL_SEG = 680, HD_GL_ILEN = 420;
hoodooRoom({
  id: 'glade', name: 'Glade Braid', rule: 'route', len: 7800, w: 420,
  what: 'Three tree runs side by side, ice, packed and powder. Then the twist: short stands that weave, and the surfaces braid across the lanes at every gap. Chase the ice across, or hold your lane and let the snow change under you.',
  build() {
    const objs = [], o = (m, ds, lat, rot) => objs.push({ m, ds, lat, rot: rot || 0 });
    const L = [-155, 0, 155], A = HD_GL_ISL, H = HD_GL_IHW;
    const stand = (len, off) => `i${len}@${-A + off}:${H} i${len}@${A + off}:${H}`;
    // a stand's lanes: surf per lane (left, middle, right) for len units, the islands shifted by off
    const braid = (len, s, off) => s.map((k, j) => k === 'pack' ? '' : `t${len}:${k}@${j === 0 ? -260 : -A + off + H + 2},${j === 0 ? -A + off - H - 2 : j === 1 ? A + off - H - 2 : 260}`.replace(/@(-?\d+),(-?\d+)$/, (m, a0, a1) => j === 2 ? `@${A + off + H + 2},260` : m)).filter(Boolean).join(' ');
    // clearings: a hoodoo and boulders in the open, rock showing
    o('hd_hoodoo1', 2560, 0); o('hd_boulder1', 2500, -150); o('hd_boulder2', 2620, 170);
    o('hd_hoodoo3', 5680, -20); o('hd_boulder0', 5560, 140); o('hd_boulder2', 5660, -170);
    // the run-out: hoodoos at the edges as the bench narrows
    o('hd_hoodoo0', 6300, -180); o('hd_hoodoo2', 6700, 170); o('hd_boulder1', 7200, -120); o('hd_boulder0', 7500, 100);
    const ev = [
      [0, 'w420 g0.3 t:pack'],
      [260, 'K1@0'],
      [520, `Pchev@-${A}:-1 Pchev@${A}:1`],
      // stand A: ice | pack | pow
      [500, stand(1800, 0) + ' ' + braid(1800, ['ice', 'pack', 'pow'], 0)],
      [700, 'R700@-150,-170,-160,-130,-140^3,8,10,8,4'],
      [1500, 'R620@-140,-125,-160,-170^3,9,9,4'],
      [800, 'K1@0'], [1500, 'K2@0'], [2050, 'K1@10'],
      [760, 'J1@150'], [1200, 'U22@165^7'], [1340, 'U22@140^7'], [1480, 'U24@170^8'], [1900, 'J2@160'],
      [2400, 'r14:1200'],
      [3000, 'S2000@-300:34'], [3300, 'R300@-300^b'], [4200, 'K2@-300'],
      [5500, 'l16:1100'],
      // the run-out
      [5900, 'w340'],
      [6200, 'bl26:800'],
      [6200 + 363, 'o7'],
      [5960, 'R480@-60,-80,-70,-50^3,9,9,4'],
      [6900, 'K1@30'],
      [7050, 'U22@90^7'], [7150, 'U22@60^7'], [7550, 'J1@-60'],
      [7300, 'w380 o6'],
    ];
    // the twist: four short stands, each shifted, the surfaces moving one lane at every gap (switched mid-gap)
    const lane = (off) => [(-260 - A + off - H) / 2, off, (A + off + H + 260) / 2]; // each lane's centre
    HD_GL_TWIST.forEach(([off, sf], k) => {
      const d = HD_GL_T0 + k * HD_GL_SEG, c = lane(off);
      ev.push([d, stand(HD_GL_ILEN, off)]);
      ev.push([d - 85, braid(HD_GL_SEG, sf, off)]);
      // what each strand holds here: a kicker where the ice crosses in, pillows in the powder, a kicker on the pack
      const ice = sf.indexOf('ice'), pow = sf.indexOf('pow'), pack = sf.indexOf('pack');
      if (k) ev.push([d - 60, 'K1@' + Math.round(c[ice])]);
      ev.push([d + 200, 'U22@' + Math.round(c[pow]) + '^7'], [d + 330, 'J1@' + Math.round(c[pow])]);
      ev.push([d + 260, 'K1@' + Math.round(c[pack])]);
      if (k % 2 === 0) ev.push([d + 60, 'R360@' + [0, 8, -6, 0].map(v => Math.round(c[ice] + v)).join(',') + '^3,9,9,4']);
    });
    const room = {
      col: '#f4f6fc', tint: 0.25, pat: 'powder', clear: true, objs, threshold: 'hd_ponderosa1',
      edge: [{ m: ['hd_ponderosa0', 'snowspruce1', 'hd_ponderosa1', 'snowpine', 'snowspruce0'], d0: 34, rows: 3, gap: 22, rowGap: 22, skip: 0.2, jit: 12, ds1: 6000 },
        { m: ['hd_bluff0', 'hd_bluff1', 'hd_bluff2'], d0: 120, rows: 1, gap: 64, skip: 0.3, ds0: 5600 },
        { m: ['hd_boulder0', 'hd_ponderosa1', 'snowdrift'], d0: 10, rows: 1, gap: 40, skip: 0.4, jit: 16, ds0: 5900 }],
      paint(ds, lat, cs, on, hw) {
        hdNoon(cs, ds, lat);
        const clr = (ds > 2250 && ds < 2900) || (ds > 5400 && ds < 5950) || ds > 5900;
        if (clr) hdRockShow(ds, lat, cs, on, hw, 0.8, 63);
      },
    };
    return { room, ev };
  },
});
