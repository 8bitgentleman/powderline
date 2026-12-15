// ==== 48_hoodoo_6_fins.js ====
// Hoodoo Fins (Hoodoo room `fins`, rule `route` + `jib`): out of the slot into a garden of red sandstone. Fins stand in the
// run like walls, hoodoos like slalom poles, and the snow ledges along the fin tops are rails. As the player meets it
// (len 7000):
//   0..500      the slot opens: rock everywhere under thin snow, hoodoos at the edges, a wind lip.
//   500..1300   the first fin, down the middle: its snow ledge is a rail (up at one end, off at the other). Left of it a
//               short hoodoo slalom, right of it a lip.
//   1300..2650  the hoodoo gates: five rows of pillars across the run, 80 apart, each row shifted half a gap from the last,
//               in soft snow on an easier grade (it takes the slot's speed off). Thread them low; any gap goes, none is straight.
//   2500..3700  twin fins at lat -72 and +72, a rail along each top: three lanes, two on the rock.
//   3700..4300  a left berm round a tall fin (scenery).
//   4300..5200  THE CROSS FIN: a fin across the whole run with two gaps (chevron boards), and a kicker in the middle to fly it.
//   5200..7000  the release: a rock garden, a right berm, the first seating stones of the amphitheatre at the edges.
// Play rule (route + jib): low between the rocks or up on them. The fin rails are the fast line (rails run 1.25x), the
// gates the sure one. Every fin rail climbs onto the rock from the snow and comes down onto the snow: none throws you off.
// Models: kit pieces (hd_fin*, hd_fintall, hd_hoodoo*, hd_boulder*, hd_bluff*).
const HD_FIN_RAIL_Z = 21; // the fin-top rails' height: above hd_fin0's top (19 with its snow), so riding one clears it

hoodooRoom({
  id: 'fins', name: 'Hoodoo Fins', rule: 'route', len: 7000, w: 360,
  what: 'A garden of sandstone fins and hoodoos: thread the pillars low like slalom gates, or ride the snow ledges along the fin tops as rails; then fly the fin that crosses the whole run, or find its two gaps.',
  build() {
    const objs = [], o = (m, ds, lat, rot, ex) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, ex));
    // a fin along the run from d0 to d1 at lat (the low one, so its rail clears it)
    const finAlong = (d0, d1, lat) => { for (let d = d0; d <= d1; d += 13) o('hd_fin0', d, lat + Math.sin(d * 0.011) * 1.5, 0, { ride: true }); };
    // a rail riding a fin: up from the snow 140 before it, along its top, down 120 after
    const finRail = (d0, d1, lat) => { const n = Math.max(3, Math.round((d1 - d0) / 130)), hs = [3, ...Array(n).fill(HD_FIN_RAIL_Z), 4]; return [d0 - 140, `R${d1 - d0 + 260}@${lat}^${hs.join(',')}`]; };
    // first fin
    finAlong(700, 1120, 0);
    for (const [d, l] of [[700, -110], [860, -60], [1020, -120], [1180, -70]]) o('hd_hoodoo' + (d / 160 & 3), d, l);
    // the hoodoo gates: rows of pillars every 80 across the run, each row shifted by 40 (the first leaves lat 0 open: the fin rail's exit)
    for (let k = 0; k < 5; k++) { const d = 1450 + k * 280, sh = k & 1 ? 0 : 40; for (let l = -160 + sh; l <= 160; l += 80) o('hd_hoodoo' + ((k + l / 40) & 3 ? (k & 1) : 2), d, l, 0, { br: 0, near: true }); }
    // twin fins
    finAlong(2700, 3500, -72); finAlong(2700, 3500, 72);
    o('hd_hoodoo3', 2600, -72); o('hd_hoodoo1', 2600, 72); // their noses
    // a tall fin on the inside of the berm (scenery past the edge) and more along the outside
    for (let d = 3780; d < 4200; d += 13) o('hd_fintall', d, 240 + (d - 3780) * 0.1);
    // the cross fin: segments turned across the run, two gaps of 44 at lat -100 and +80
    for (let l = -190; l <= 190; l += 12) { if (Math.abs(l + 100) < 26 || Math.abs(l - 80) < 26) continue; o('hd_fin' + ((l / 12 & 1) + 1), 4800, l, Math.PI / 2); }
    // the release: a rock garden, kept off the middle
    for (const [d, l, k] of [[5400, -140, 0], [5560, 120, 1], [5700, -110, 2], [5900, 150, 0], [6300, -150, 1], [6500, 90, 2]]) o('hd_boulder' + k, d, l);
    o('hd_hoodoo1', 5600, 30); o('hd_hoodoo0', 6000, -110);
    const ev = [
      [0, 'w360 g0.3 t:pack'],
      [200, 'J1@120'],
      finRail(700, 1120, 0),
      [800, 'J2@80'],                                        // lands you lined up with a gap in the first gate row
      [1300, 'w380 g0.2 t:pow'],
      // pillows of powder between the gate rows: pop one, or steer round
      [1590, 'U20@-40^6'], [1870, 'U20@40^6'], [2150, 'U20@-40^6'], [2430, 'U20@40^6'],
      [2650, 'g0.3 t:pack'],
      finRail(2700, 3500, -72), finRail(2700, 3500, 72),
      [3000, 'K1@0'],
      [3700, 'b24l30:900'],
      [4171, 'o6'],
      [4786, 'Pchev@-136:1 Pchev@116:-1'],                     // at the fin's ends either side of each gap, pointing into it
      [4560, 'K2@0'],
      [5200, 'br26:900'],
      [5608, 'o7'],
      [6000, 'K1@-30'],
      [6500, 'w340'],
    ];
    const room = {
      col: '#fbf6f4', tint: 0.2, pat: 'sastrugi', clear: true, objs, threshold: 'hd_hoodoo0',
      edge: [{ m: ['hd_hoodoo0', 'hd_fintall', 'hd_hoodoo2', 'hd_boulder1', 'hd_hoodoo3'], d0: 16, rows: 2, gap: 36, rowGap: 34, skip: 0.3, jit: 18 },
        { m: ['hd_bluff1', 'hd_bluff2', 'hd_bluff0'], d0: 110, rows: 1, gap: 64, skip: 0.15 }],
      paint(ds, lat, cs, on, hw) { hdNoon(cs, ds, lat); hdRockShow(ds, lat, cs, on, hw, 0.65, 66); },
    };
    return { room, ev };
  },
});
