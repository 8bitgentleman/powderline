// ==== 48_mountain_plaza.js ====
// The small mountain's plaza at the density of Matt's image (docs/courses/mountain/, phase 1: scale). Of the five
// scale versions first tried, Matt picked "stretched": the features one after another, a couple of seconds each,
// with the sides kept full. plazaBeats lays it down for Pocket Peak (48_mountain_run.js) and for the lab's plaza5.
// The models are the real ones (mt_*, in 48_mountain_models*.js).
// The image is drawn looking down on the page; in the game downhill is up the screen, so the plaza reads bottom to top.

// rot is added to the run's heading: 0 = drawn along the run, its back to the right
const PL_L = Math.PI, PL_R = 0, PL_X = Math.PI / 2;
const PLAZA_OUT = { col: '#f3e4ea', tint: 0.5, pat: 'cord', amb: '#fff0ec', clear: true, edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine', 'snowrock1'], d0: 14, rows: 3, gap: 22, skip: 0.25 }] };

// stretched: the features come one at a time instead of side by side (ridden, the denser versions were gone before you could
// look at them). A beat is about 600 units, three seconds: truss, boxes, ice bowl, coaster rails, kicker and chasm.
// The scenery is not stretched: each beat has its own full set on both sides, and the big piece stands by the feature.
// its cliffs (48_mountain_cliffs.js). The run between them is straight, so the walls need no course to bend round
const PLAZA_TIERS = [
  { // the step up from the run. Walls of one side follow on without gaps
    '-1': [[268, 3, 239], [460, 3, 175], [652, 2, 239], [780, 5, 175], [1100, 4, 190], [1356, 2, 254], [1484, 4, 190], [1740, 2, 254], [1868, 4, 190], [2124, 4, 254], [2592, 3, 190]],
    1: [[268, 2, 239], [396, 5, 175], [716, 2, 239], [844, 4, 175], [1100, 2, 190], [1228, 2, 254], [1356, 3, 190], [1548, 1, 254], [1612, 2, 190], [1740, 3, 254], [1932, 4, 190], [2188, 3, 254], [2592, 3, 190]],
  },
  { // a second step, out where only a desktop window sees it
    '-1': [[350, 5, 470], [670, 2, 534], [798, 4, 470], [1054, 3, 534], [1246, 6, 420], [1630, 3, 484], [1822, 7, 420], [2700, 1, 440]],
    1: [[420, 4, 430], [676, 3, 494], [868, 6, 430], [1252, 3, 494], [1444, 5, 440], [1764, 2, 504], [1892, 6, 440], [2700, 1, 440]],
  },
], PLAZA_CLIFF = cliffs(PLAZA_TIERS);

// -> { room, ev }: the lab's plaza5 and the whole run (48_mountain_run.js) both lay it down
function plazaBeats() {
  // the run is narrow through the boxes, so the sides fill more of the screen, and opens up for the bowl and the coaster line
  const HW = 135, HN = 112, hw = (d) => d < 290 ? HW : lerp(HN, HW, clamp((d - 1010) / 90, 0, 1));
  const { rows, put, folk, trees, rocks, lights, flags } = mtSet(hw, 23);
  // truss bridge between the lodges (the run is narrower here)
  put(-1, [['mt_lodge', 160, 18, 'in']]); put(1, [['mt_lodge', 160, 18, 'in']]);
  for (const sd of [-1, 1]) { folk(sd, 215, 6, 26, -12); folk(sd, 95, 5, 24, -12); trees(sd, 10, 5, 12); rocks(sd, 245, 3, 10); }
  // boxes. Front row: market and stands. Back row: chalets, trees and rock
  flags(318, 1000, 170);
  put(-1, [['board', 300, 36, 'sign'], ['mt_tent_r', 356, 26], ['mt_tent_o', 403, 30], ['mt_tent_b', 450, 26], ['stand', 545, 34, 'in'], ['stand', 625, 34, 'in'], ['mt_tent_y', 692, 28], ['mt_tent_r', 739, 32], ['roof', 825, 36, 'in'], ['mt_tent_o', 898, 28], ['stand', 985, 34, 'in'], ['snowman', 1042, 16]]);
  put(-1, [['chalet', 400, 80, 'in'], ['chalet', 720, 82, 'in']]);
  put(1, [['mt_tent_o', 320, 28], ['mt_tent_b', 367, 32], ['roof', 455, 36, 'in'], ['floodmast', 506, 30], ['stand', 570, 34, 'in'], ['stand', 650, 34, 'in'], ['mt_tent_r', 716, 28], ['mt_tent_y', 763, 32], ['mt_tent_b', 810, 28], ['board', 880, 36, 'sign'], ['roof', 965, 36, 'in'], ['mt_tent_o', 1040, 28]]);
  put(1, [['chalet', 345, 82, 'in'], ['chalet', 770, 82, 'in']]);
  lights(-1, 350, 10); lights(-1, 690, 5); lights(1, 715, 9); lights(-1, 1010, 4);
  folk(-1, 400, 8, 50); folk(-1, 495, 7, 14, 24); folk(-1, 585, 4, 40); folk(-1, 715, 7, 30); folk(-1, 910, 8, 30); folk(1, 345, 6, 30); folk(1, 516, 6, 12); folk(1, 765, 10, 55); folk(1, 900, 5, 20); folk(1, 1030, 7, 26);
  trees(-1, 470, 3); trees(-1, 800, 4); trees(-1, 925, 4, 66); trees(1, 440, 3); trees(1, 530, 3); trees(1, 850, 5, 70); rocks(-1, 320, 3, 64); rocks(1, 835, 2, 58); rocks(-1, 950, 2, 64);
  // ice bowl on the right: the lit screen and light masts over it, people along its rim, rock behind
  put(1, [['floodmast', 1120, 34], ['mt_bigscreen', 1288, 66, -0.9], ['floodmast', 1420, 34], ['board', 1540, 44, 'sign'], ['floodmast', 1690, 34]]);
  folk(1, 1180, 8, 40, 24); folk(1, 1255, 7, 30, 24); folk(1, 1375, 7, 34, 24); folk(1, 1475, 8, 34, 24); folk(1, 1610, 10, 44, 24);
  trees(1, 1150, 3, 50); trees(1, 1440, 4, 48); trees(1, 1590, 5, 48); rocks(1, 1215, 3, 46); rocks(1, 1370, 3, 50); rocks(1, 1660, 2, 52);
  // facing it and on down the coaster line: a wall of stands, broken up by the market
  flags(1150, 2330, 180);
  put(-1, [['roof', 1110, 34, 'in'], ['stand', 1192, 32, 'in'], ['stand', 1272, 32, 'in'], ['mt_tent_o', 1338, 26], ['mt_tent_r', 1385, 30], ['roof', 1472, 34, 'in'], ['stand', 1556, 32, 'in'], ['stand', 1636, 32, 'in'], ['mt_tent_b', 1702, 26], ['mt_tent_y', 1749, 30], ['roof', 1836, 34, 'in'], ['floodmast', 1888, 26], ['stand', 1945, 32, 'in'], ['stand', 2025, 32, 'in'], ['mt_tent_o', 2091, 26], ['chalet', 2180, 46, 'in'], ['mt_tent_b', 2262, 26], ['mt_tent_o', 2309, 30], ['mt_tent_r', 2356, 26]]);
  lights(-1, 1335, 5); lights(-1, 1700, 5); lights(-1, 2260, 9);
  folk(-1, 1150, 4, 14); folk(-1, 1365, 9, 36); folk(-1, 1430, 4, 10); folk(-1, 1725, 9, 36); folk(-1, 1890, 5, 12); folk(-1, 2095, 6, 20); folk(-1, 2300, 12, 60);
  trees(-1, 1400, 3, 58); trees(-1, 1700, 4, 60); trees(-1, 2085, 2, 58); rocks(-1, 1350, 2, 56);
  // right of the coaster line: chalet, market, stands, and the third lodge over the chasm
  put(1, [['mt_tent_b', 1752, 26], ['chalet', 1840, 46, 'in'], ['mt_tent_r', 1918, 26], ['mt_tent_y', 1965, 30], ['mt_tent_o', 2012, 26], ['stand', 2080, 32, 'in'], ['stand', 2160, 32, 'in'], ['roof', 2245, 34, 'in'], ['mt_lodge', 2350, 48, 'in']]);
  lights(1, 1915, 9);
  folk(1, 1775, 7, 24); folk(1, 1965, 11, 54); folk(1, 2120, 4, 40); folk(1, 2292, 7, 14); folk(1, 2385, 8, 18, 6);
  trees(1, 1900, 3, 60); trees(1, 1990, 4, 58); rocks(1, 1735, 2, 54);
  // the coaster line sways in over the snow and back out, and runs straight where it crosses the chasm. Frames follow it
  const CO = { s: 1490, len: 1110, c: [-104, -102, -82, -58, -70, -100, -104, -84, -98, -104, -104] };
  const coLat = (d) => splineAt(CO.c, (d - CO.s) / CO.len);
  for (let d = CO.s + 25; d < 2400; d += 30) rows.push(['mt_frame_a', d, coLat(d) - 0.5, Math.atan2(coLat(d + 8) - coLat(d - 8), 16)]);
  const coRail = (o) => `R${CO.len}@${CO.c.map(l => l + o).join(',')}^4,12,15,10,15,12,15,10,4`;
  for (const l of [-6, 12, 30]) rows.push(['netfence', 2408, l, PL_X]);
  for (const sd of [-1, 1]) put(sd, [['mt_fence', 2404, 2, PL_X], ['mt_fence', 2404, 34, PL_X]]);
  // after the chasm: trees on both banks
  for (const sd of [-1, 1]) { trees(sd, 2600, 3, 16); trees(sd, 2700, 4, 14); rocks(sd, 2670, 2, 18); }
  // what a desktop window shows past the stands (a phone sees about 215 to each side, a wide window 650): forest with
  // clearings and chalets in some of them, up on the plateaus. Drawn from its own random stream
  const bg = mulberry32(57), houses = [[-1, 560, 215], [-1, 1010, 235], [-1, 1250, 200], [-1, 1620, 215], [-1, 2010, 200], [1, 560, 215], [1, 1010, 190], [1, 1480, 210], [1, 2110, 210]];
  for (const [sd, d, out] of houses) { put(sd, [['chalet', d, out, 'in']]); folk(sd, d + 45, 4, 12, out - 12); }
  for (const sd of [-1, 1]) for (let d = -80; d < 2960; d += 27) for (let out = 88; out < 560; out += 30) {
    const dd = d + bg() * 22, o = out + bg() * 22, q = bg(), rot = (bg() * 4) | 0;
    if (dd > 2385 && dd < 2585) continue; // the chasm
    if (Math.abs(dd - 155) < 26 && o < 320) continue; // the bridge's footpath into the trees
    if (o < 132 && !PLAZA_CLIFF.at(dd, sd * (hw(dd) + o))) continue; // the bays at the run's level are laid by hand, above
    if (houses.some(([s, hd, ho]) => s === sd && Math.abs(dd - hd) < 62 && o > ho - 62 && o < ho + 44)) continue;
    const n = vnoise(dd * 0.011, o * 0.013 + sd * 40, 91);
    if (n < 0.33) { if (q < 0.1) put(sd, [['snowrock' + (rot % 3), dd, o, rot]]); continue; }
    if (q < 0.85) put(sd, [[q < 0.15 ? 'snowpine' : 'snowspruce' + (rot % 3), dd, o, rot]]);
  }
  const objs = mtStand(rows, PLAZA_CLIFF);
  const ev = [
    [0, 'Zplaza w210'], [150, 'Pbridge@0:200'], [290, `w${HN * 2}`],
    // the small rails are all bends, in the gold of the other curved rails (Matt: curves over straight)
    [400, 'K1@-35'], [500, 'R220@60,66,48,10,-20,-32^b:gold'], [740, 'K2@40'], [890, 'R220@-66,-62,-30,5,20,14^b:gold'],
    [1010, `w${HW * 2}`], [1120, 'Q620r:48'], [1230, 'R240@-70,-38,-15,-12,-25,-45^b:gold'],
    // the coaster line starts beside the bowl, as in the image
    [CO.s, coRail(-7) + ' ' + coRail(6)], [1600, 'K1@-5'],
    [1810, 'K1@70'], [1930, 'R190@44,26,-6,-16,-4,6^b:gold'], [2240, 'K3@6'],
    [2420, 'Y110:150@-600,-80 Y110:150@-25,50 Y110:150@110,600'],
    [2640, 'i170@15:24'],
  ];
  return { ev, room: { col: '#f3e4ea', tint: 0.5, pat: 'cord', wallPat: 'ice', amb: '#fff0ec', clear: true, objs, paint: PLAZA_CLIFF.paint, cliffAt: PLAZA_CLIFF.at, cliffTiers: PLAZA_TIERS, plateauRelief: typeof MT_RELIEF !== 'undefined' && MT_RELIEF } };
}
const PLAZA_LEN = 2840;
function plazaLong(def) {
  const { ev, room } = plazaBeats();
  return Object.assign({ diff: 'Test', tod: 'day', seed: 61, cap: 8, wide: true,
    rooms: { top: PLAZA_OUT, plaza: room, out: PLAZA_OUT },
    script: 'Ztop w210 g0.15 s520 ' + scriptSeq([...ev, [PLAZA_LEN, 'c Zout w230'], [3740, '']]) }, def);
}
