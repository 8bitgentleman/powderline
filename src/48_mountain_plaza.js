// ==== 48_mountain_plaza.js ====
// The small mountain's plaza, laid out again at the density of Matt's image (docs/courses/mountain/, phase 1: scale).
// One table of what stands where, in image pixels, turned into lab courses so the scale can be picked by riding:
//   plaza1  as drawn        the image 1:1 (one image px = PLAZA_U world units), the game's usual speed and camera
//   plaza2  slow, wide view the same plaza on a gentle grade with the camera pulled back
//   plaza3  roomier         twice as long, a third wider, the gaps filled with more of the same, camera pulled back
//   plaza5  stretched       the same features one after another, a couple of seconds each, with the sides kept full
//   plaza4  winding         the run zigzags through it: two turns, the ice bowl as the hairpin between two traverses
// The pl_* models are plain stand-ins that only hold a size and a place. plaza5 has the real ones (mt_*, in
// 48_mountain_models*.js). The versions Matt doesn't pick get deleted.
// The image is drawn looking down on the page; in the game downhill is up the screen, so the plaza reads bottom to top.
const PLAZA_U = 0.41;

// ---------- stand-ins ----------
const PL_WALL = 0xa98a6c, PL_DECK = 0xc4a585, PL_ROOF = 0xf4f7fc, PL_DARK = 0x565e6e;
// a lodge on a raised deck: deck w x d, the house h x e on its back half
function plLodge(w, d, hw, hd, wall) {
  const v = new Vox(w, d, 46), x0 = (w - hw) >> 1, y0 = d - hd;
  v.box(0, 0, 0, w, d, 10, (x, y, z) => z === 9 ? ((x >> 2) & 1 ? PL_DECK : 0xb69675) : (x % 12 < 2 || y % 12 < 2) ? PL_WALL : 0x6d5a4a);
  for (let x = 0; x < w; x += 6) v.box(x, 0, 10, x + 1, 1, 14, PL_WALL);
  v.box(0, 0, 13, w, 1, 14, PL_WALL);
  v.box(x0, y0, 10, x0 + hw, d, 10 + wall, (x, y, z) => y === y0 && z > 13 && z < 10 + wall - 3 && x % 8 > 2 ? 0x59718c : PL_WALL);
  for (let k = 0; k < hd / 2; k++) { const z = 10 + wall + Math.round(k * 0.7); if (z > 44) break; v.box(Math.max(0, x0 - 2), y0 + k, 10 + wall, Math.min(w, x0 + hw + 2), d - k, z + 1, PL_ROOF); }
  return v;
}
def('pl_lodge', { N: 48, col: [42, 28], outline: 'soft' }, () => plLodge(84, 56, 68, 40, 14));
def('pl_chalet', { N: 48, col: [32, 24], outline: 'soft' }, () => plLodge(64, 48, 50, 34, 11));
def('pl_roofstand', { N: 48, col: [30, 16], outline: 'soft' }, () => {
  const v = new Vox(60, 32, 34);
  for (let r = 0; r < 7; r++) v.box(0, r * 4, 0, 60, r * 4 + 4, r * 3 + 3, (x, y, z) => z === r * 3 + 2 && hashf(x, r, 5) < 0.45 ? [0xff7a5c, 0x4fa8d8, 0xffd23f, 0x3a3f5c][(hashf(x, r, 6) * 4) | 0] : 0x9aa4b2);
  for (const x of [1, 57]) v.box(x, 28, 0, x + 2, 30, 32, PL_DARK);
  v.box(0, 14, 32, 60, 32, 34, PL_ROOF);
  return v;
});
const plBoard = (w, h, up, face, glow) => { const v = new Vox(w, 4, up + h); for (const x of [2, w - 4]) v.box(x, 1, 0, x + 2, 3, up + h, PL_DARK); v.box(0, 0, up, w, 4, up + h, (x, y, z) => y === 0 && x > 1 && x < w - 2 && z > up && z < up + h - 1 ? face(x, z - up) : PL_DARK, glow ? 2 : 0); return v; };
def('pl_screen', { N: 48, col: [24, 2] }, () => plBoard(48, 24, 12, (x, z) => ((x >> 3) + (z >> 2)) % 3 ? 0x5fd6d0 : 0xff8ac4, true));
def('pl_board', { N: 48, col: [17, 2] }, () => plBoard(34, 20, 8, (x, z) => (x + z) % 14 < 7 ? 0xff9a3c : 0x7a5ad8));
[['r', 0xe8476a], ['o', 0xff9a3c], ['b', 0x3cb4cc]].forEach(([k, c]) => def('pl_tent_' + k, { N: 24, col: 7 }, () => {
  const v = new Vox(18, 18, 18);
  for (const x of [1, 16]) for (const y of [1, 16]) v.box(x, y, 0, x + 1, y + 1, 10, PL_DARK);
  for (let q = 0; q < 8; q++) v.box(q, q, 10 + q, 18 - q, 18 - q, 11 + q, c);
  return v;
}));
[['c', 0x35bcb4], ['m', 0xd84aa8], ['o', 0xff9a3c], ['r', 0xe8476a]].forEach(([k, c]) => def('pl_flag_' + k, { N: 24, col: 1.5 }, () => {
  const v = new Vox(9, 2, 34); v.box(0, 0, 0, 1, 2, 34, 0x2a2a34); v.box(1, 0, 6, 9, 1, 33, (x, y, z) => (z % 9) < 2 ? 0xffffff : c); return v;
}));
// one cross frame of the coaster line, under its two rails
def('pl_frame', { N: 24, col: 0 }, () => { const v = new Vox(3, 22, 10); for (const y of [1, 19]) v.box(0, y, 0, 2, y + 2, 10, 0x6b3df0); v.box(0, 1, 6, 2, 21, 8, 0xe8476a); return v; });

// ---------- the layout ----------
// [model, x, y, rot] in image px. rot is added to the run's heading: 0 = drawn along the run, its back to the right
const PL_L = Math.PI, PL_R = 0, PL_X = Math.PI / 2;
const PLAZA_OBJS = [
  // the two lodges on their decks, either end of the footbridge
  ['pl_lodge', 100, 190, PL_L], ['pl_lodge', 705, 170, PL_R],
  ['pl_flag_c', 246, 65, PL_X], ['pl_flag_m', 570, 75, PL_X], ['pl_flag_o', 257, 335, PL_X], ['pl_flag_r', 575, 345, PL_X],
  // left bank: billboard, tents, two stands; the second one roofed
  ['pl_board', 55, 340, -2.2], ['pl_tent_r', 122, 372, 0], ['pl_tent_o', 100, 432, 0], ['prop_bleachers', 78, 545, PL_L],
  ['pl_tent_b', 93, 660, 0], ['pl_roofstand', 72, 770, PL_L],
  ['lanternpost', 150, 400, 0], ['lanternpost', 248, 375, 0], ['lanternpost', 595, 855, 0], ['lanternpost', 680, 848, 0],
  ...[162, 190, 218, 240].map(x => ['lstring', x, 392, PL_X]), ...[610, 638, 666].map(x => ['lstring', x, 852, PL_X]),
  // right bank: the lit screen over the bowl, light mast, chalet
  ['pl_screen', 703, 365, -0.9], ['floodmast', 768, 520, 0], ['pl_chalet', 765, 740, PL_R],
  ['snowrock0', 605, 325, 0], ['snowrock1', 632, 350, 1], ['snowrock0', 600, 372, 2], ['snowrock1', 655, 735, 0], ['snowrock2', 625, 742, 1],
  // the chasm's near lip
  ...[372, 415, 458].map(x => ['netfence', x, 892, PL_X]),
  // trees
  ['snowspruce1', 60, 868, 0], ['snowspruce0', 98, 900, 1], ['snowspruce0', 620, 35, 0], ['snowspruce1', 665, 18, 1], ['snowpine', 178, 8, 0], ['snowspruce1', 215, 12, 2],
  ['snowspruce1', 62, 1085, 0], ['snowspruce0', 84, 1120, 1], ['snowspruce2', 48, 1145, 2], ['snowspruce1', 88, 1175, 0], ['snowspruce0', 60, 1195, 1], ['snowspruce2', 86, 1228, 2],
  ['snowspruce1', 655, 1020, 0], ['snowspruce0', 690, 1025, 1], ['snowspruce2', 665, 1135, 2], ['snowspruce1', 648, 1185, 0], ['snowspruce0', 676, 1220, 1],
];
// knots of people: [x, y, how many, spread px]
const PLAZA_CROWD = [[110, 250, 5, 40], [190, 355, 6, 22], [630, 200, 4, 40], [612, 785, 6, 26], [655, 790, 7, 26], [125, 725, 4, 20], [95, 405, 3, 18], [705, 700, 4, 20]];
// more of the same, for the roomier version
const PLAZA_EXTRA = {
  objs: [['pl_tent_o', 60, 455, 0], ['pl_tent_b', 108, 480, 0], ['prop_bleachers', 70, 615, PL_L], ['pl_tent_r', 120, 690, 0], ['pl_chalet', 55, 880, PL_L], ['pl_board', 700, 600, -0.8], ['pl_tent_o', 690, 800, 0],
    ['pl_tent_r', 720, 830, 0], ['prop_bleachers', 755, 620, PL_R], ['pl_roofstand', 750, 455, PL_R], ['pl_flag_c', 240, 560, PL_X], ['pl_flag_m', 575, 560, PL_X], ['pl_flag_c', 240, 780, PL_X], ['pl_flag_o', 580, 780, PL_X],
    ['snowman', 700, 860, 0], ['pl_tent_b', 660, 265, 0], ['snowspruce1', 40, 700, 0], ['snowspruce0', 790, 560, 1], ['snowspruce2', 785, 840, 0]],
  crowd: [[100, 520, 6, 30], [110, 640, 8, 30], [700, 540, 6, 30], [690, 660, 8, 34], [620, 290, 5, 26], [105, 830, 8, 30], [640, 830, 8, 30]],
};
function plazaPeople(list, seed) {
  const rnd = mulberry32(seed), out = [];
  for (const [x, y, n, r] of list) for (let k = 0; k < n; k++) out.push(['fan' + ((rnd() * 6) | 0), x + (rnd() * 2 - 1) * r, y + (rnd() * 2 - 1) * r, rnd() * TAU]);
  return out;
}
// o: kl, kw (how much longer and wider than the image), g grade, kick the middle kicker's size, extra
function plazaCourse(def, o) {
  const X = (x) => Math.round((x - 405) * PLAZA_U * o.kw), Y = (y) => Math.round(y * PLAZA_U * o.kl), hw = Math.round(122 * o.kw);
  const x = (a) => a.map(X).join(','), L = (a, b) => Y(b) - Y(a);
  const c0 = 905, cw = Math.min(L(905, 1065), o.chasm || 999), ev = [
    [0, 'Zplaza w' + Math.round(170 * o.kw)], [Y(20), `R${L(0, 75)}@${X(320)}^b`], [Y(140), 'w' + hw * 2],
    [Y(205), `Pbridge@0:${Math.max(160, Math.round(150 * o.kw))}`],
    [Y(340), `K1@${X(335)}`], [Y(320), `R${L(320, 418)}@${X(475)}^b`],
    [Y(390), `Q${L(390, 705)}r:48`],
    // left: the coaster line (two rails side by side over the chasm) and the lines of coloured rails beside it
    [Y(490), `R${L(490, 1110)}@${x([177, 180, 178, 182, 178, 178])}^4,12,15,12,15,10,4 R${L(545, 1110)}@${x([209, 206, 211, 208, 209, 209])}^4,12,15,12,15,10,4`],
    [Y(530), `R${L(530, 640)}@${X(122)}^b`], [Y(660), `R${L(660, 1110)}@${x([122, 120, 122, 124])}^b`],
    [Y(580), `R${L(580, 880)}@${x([238, 238, 262, 305])}^b`], // ends on the left bridge, never at the lip
    [Y(735) - KICK[o.kick].L, `K${o.kick}@${X(415)}`],
    // the chasm, edge to edge but for two plank bridges
    [Y(c0), `Y${cw}:150@-600,${X(262) - o.bw} Y${cw}:150@${X(347) + o.bw},${X(503) - o.bw} Y${cw}:150@${X(600) + o.bw},600`],
    [Y(1248), `c Zout g${o.g} w220`], [Y(1248) + 900, ''],
  ];
  // the far side: pines between the two lanes, after where the kicker lands
  ev.push([Y(1065) + (o.isl || 0), `i${Math.max(130, L(1065, 1248))}@${X(455)}:24`]);
  // cliffs down both sides
  for (const [lx, ly, r] of [[-60, 470, 46], [-50, 640, 52], [-60, 830, 46], [850, 290, 46], [870, 420, 44], [860, 560, 48], [-30, 1180, 50], [830, 1060, 44], [840, 1190, 50]]) ev.push([Math.max(0, Y(ly) - r), `T${r}@${X(lx)}^${r + 14}`]);
  if (o.extra) ev.push([Y(480), `K1@${X(320)}`], [Y(520), `R${L(520, 600)}@${X(500)}^m`], [Y(560), `R${L(560, 640)}@${X(330)}^m`], [Y(830), `K1@${X(300)} K1@${X(550)}`]);
  const list = PLAZA_OBJS.concat(plazaPeople(PLAZA_CROWD, 7), o.extra ? PLAZA_EXTRA.objs.concat(plazaPeople(PLAZA_EXTRA.crowd, 9)) : []);
  for (let y = 590; y < 900; y += 52 / o.kl) list.push(['pl_frame', 193, y, 0]);
  const objs = list.map(([m, px, py, rot]) => ({ m, ds: py * PLAZA_U * o.kl, lat: (px - 405) * PLAZA_U * o.kw, rot }));
  return Object.assign({ diff: 'Test', tod: 'day', seed: 61, cap: 8,
    rooms: { top: PLAZA_OUT, plaza: { col: '#f3e4ea', tint: 0.5, pat: 'cord', wallPat: 'ice', amb: '#fff0ec', clear: true, objs }, out: PLAZA_OUT },
    script: `Ztop w220 g${o.g} s${(o.in || 520) - 110} K1@${X(470)} s110 ` + scriptSeq(ev) }, def);
}
const PLAZA_OUT = { col: '#f3e4ea', tint: 0.5, pat: 'cord', amb: '#fff0ec', clear: true, edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine', 'snowrock1'], d0: 14, rows: 3, gap: 22, skip: 0.25 }] };

// the winding one is laid by hand: the same pieces along a zigzag, so the next leg's features show across the infield.
// [model, ds, lat, rot] in world units from the room's start
function plazaWinding(def) {
  // straight 0-320 | right 80 deg to 543 | traverse 1 to 903 | ice hairpin left to 1378 | traverse 2 to 1738 | right to 1961 | straight, kicker, chasm
  const T1 = 543, H = 903, T2 = 1378, E = 1961;
  const rows = [
    ['pl_lodge', 88, -128, PL_L], ['pl_lodge', 88, 128, PL_R], ['pl_flag_c', 30, -84, PL_X], ['pl_flag_m', 30, 84, PL_X], ['pl_flag_o', 150, -84, PL_X], ['pl_flag_r', 150, 84, PL_X],
    ['pl_board', 190, -105, -2.2], ['pl_tent_r', 225, -100, 0], ['pl_tent_o', 255, -96, 0], ['snowspruce1', 290, -120, 0], ['pl_tent_b', 190, 100, 0],
    // traverse 1: infield on the left (stands looking up at it), chalet and screen on the uphill side
    ['prop_bleachers', T1 + 60, -100, PL_L], ['pl_tent_o', T1 + 108, -92, 0], ['prop_bleachers', T1 + 160, -100, PL_L], ['pl_tent_r', T1 + 208, -92, 0], ['prop_bleachers', T1 + 260, -100, PL_L], ['pl_flag_c', T1 + 310, -84, PL_X],
    ['pl_chalet', T1 + 80, 118, PL_R], ['pl_screen', T1 + 170, 108, -0.6], ['floodmast', T1 + 215, 96, 0], ['pl_tent_b', T1 + 245, 98, 0], ['snowspruce0', T1 + 285, 100, 0], ['snowspruce1', T1 + 310, 112, 1],
    // hairpin: light masts round the outside, people in the eye of it
    ['pl_flag_m', H + 60, 92, PL_X], ['floodmast', H + 150, 100, 0], ['pl_flag_o', H + 240, 100, PL_X], ['floodmast', H + 330, 100, 0], ['pl_flag_r', H + 420, 92, PL_X], ['pl_tent_b', H + 237, -120, 0],
    // traverse 2: the same infield from below, roofed stand and billboard on the downhill side
    ['pl_roofstand', T2 + 90, -104, PL_L], ['pl_tent_r', T2 + 140, -92, 0], ['pl_tent_o', T2 + 165, -96, 0], ['pl_roofstand', T2 + 225, -104, PL_L], ['pl_flag_c', T2 + 300, -84, PL_X],
    ['pl_board', T2 + 60, 100, -0.8], ['snowspruce1', T2 + 100, 104, 0], ['snowspruce2', T2 + 125, 112, 1], ['pl_chalet', T2 + 210, 118, PL_R], ['pl_tent_b', T2 + 270, 98, 0], ['pl_flag_m', T2 + 310, 84, PL_X],
    // the infield between the two traverses
    ['pl_chalet', T1 + 110, -168, PL_L], ['snowspruce1', T1 + 60, -158, 0], ['snowspruce0', T1 + 30, -150, 1], ['snowspruce2', T1 + 165, -172, 2], ['pl_tent_b', T1 + 200, -160, 0], ['pl_tent_r', T1 + 232, -168, 0], ['floodmast', T1 + 262, -158, 0], ['snowspruce1', T1 + 320, -150, 0], ['snowspruce0', T1 + 340, -165, 1], ['snowman', T1 + 290, -150, 0], ['pl_tent_o', T1 + 20, -185, 0],
    // the last straight: netting between the bridges, pines at the corners
    ['netfence', E + 282, -14, PL_X], ['netfence', E + 282, 4, PL_X], ['netfence', E + 282, 22, PL_X],
    ['pl_tent_o', E + 90, -140, 0], ['prop_bleachers', E + 150, -145, PL_L], ['pl_tent_r', E + 200, -138, 0], ['snowspruce1', E + 250, -140, 0], ['pl_chalet', E + 190, 160, PL_R], ['snowspruce0', E + 250, 145, 1],
  ];
  const rnd = mulberry32(11);
  const folk = (ds, lat, n, r) => { for (let k = 0; k < n; k++) rows.push(['fan' + ((rnd() * 6) | 0), ds + (rnd() * 2 - 1) * r, lat + (rnd() * 2 - 1) * 7, rnd() * TAU]); };
  folk(60, -98, 4, 22); folk(T1 + 215, -145, 9, 34); folk(T1 + 130, -140, 7, 26); folk(T1 + 300, -135, 6, 22); folk(60, 98, 4, 22); folk(225, 94, 5, 16); folk(T1 + 110, -112, 6, 12); folk(T1 + 210, -112, 6, 12); folk(T1 + 130, 92, 6, 18); folk(H + 237, -104, 10, 40); folk(T2 + 152, -114, 7, 20); folk(T2 + 160, 94, 7, 18); folk(E + 100, 138, 8, 20);
  for (let d = 20; d < 330; d += 24) rows.push(['pl_frame', T2 + d, -45, 0]);
  const ev = [
    [0, 'Zplaza w150'], [20, 'R46@-34^b K1@30'], [88, 'Pbridge@0:160'], [160, 'K1@-30'], [170, 'R60@32^b'],
    [T1 + 50, 'R110@-40^b'], [T1 + 90, 'K1@20'], [T1 + 210, 'R110@-40^b'],
    [T2 + 20, 'R330@-52^4,12,15,12,15,10,4 R330@-38^4,12,15,12,15,10,4'], [T2 + 70, 'R90@45^b'], [T2 + 180, 'K1@20'], [T2 + 230, 'R90@48^b'],
    [E + 10, 'w240'], [E + 60, 'R60@-80^b R60@80^b'], [E + 160, 'K3@4'],
    [E + 290, 'Y70:150@-230,-64 Y70:150@-22,36 Y70:150@78,230'], [E + 270, 'T50@-225^64 T50@225^64'], [E + 440, 'i150@20:24'], [E + 600, 'c Zout w220'], [E + 1500, ''],
  ];
  // the line itself, cut in between the events at the turns
  const turns = { 320: ['r80:160', 543], [H]: ['b45l160:170', T2], [T2 + 360]: ['r80:160', E] };
  let at = 0, sc = '';
  const go = (to) => { while (at < to) { const k = Object.keys(turns).map(Number).find(q => q >= at && q < to); if (k == null) { sc += ' s' + (to - at); at = to; } else { if (k > at) sc += ' s' + (k - at); sc += ' ' + turns[k][0]; at = turns[k][1]; } } };
  for (const [d, k] of ev) { go(d); sc += ' ' + k; }
  return Object.assign({ diff: 'Test', tod: 'day', seed: 61, cap: 8,
    rooms: { top: PLAZA_OUT, plaza: { col: '#f3e4ea', tint: 0.5, pat: 'cord', wallPat: 'ice', amb: '#fff0ec', clear: true, objs: rows.map(([m, ds, lat, rot]) => ({ m, ds, lat, rot })) }, out: PLAZA_OUT },
    script: 'Ztop w160 g0.14 s520' + sc }, def);
}

// stretched: the features come one at a time instead of side by side (ridden, plaza1 to plaza3 were gone before you could
// look at them). A beat is about 600 units, three seconds: truss, boxes, ice bowl, coaster rails, kicker and chasm.
// The scenery is not stretched: each beat has its own full set on both sides, and the big piece stands by the feature.
// ---------- cliffs and plateaus ----------
// The run sits between two steps up. A side's cliff is a list of walls [from, how many lengths, lat of its foot], each tier
// its own list. Where the next wall stands further in, its near end turns and runs across the screen out to the last one:
// that face looks straight at the camera, so it is what shows the height. Where the next wall stands further out, the
// plateau ends and leaves a bay at the run's level, with a chalet or the big screen in it.
// The raised ground is paint: height only ever lifts things up the screen, and one sheet of level snow lifted looks the
// same as before. What stands on it is lifted (z in objs), and the paint runs on past a plateau's far end by its height.
const CLIFF = [
  { // the step up from the run. Walls of one side follow on without gaps
    '-1': [[268, 3, 239], [460, 3, 175], [652, 2, 239], [780, 5, 175], [1100, 4, 190], [1356, 2, 254], [1484, 4, 190], [1740, 2, 254], [1868, 4, 190], [2124, 4, 254], [2592, 3, 190]],
    1: [[268, 2, 239], [396, 5, 175], [716, 2, 239], [844, 4, 175], [1100, 2, 190], [1228, 2, 254], [1356, 3, 190], [1548, 1, 254], [1612, 2, 190], [1740, 3, 254], [1932, 4, 190], [2188, 3, 254], [2592, 3, 190]],
  },
  { // a second step, out where only a desktop window sees it
    '-1': [[350, 5, 470], [670, 2, 534], [798, 4, 470], [1054, 3, 534], [1246, 6, 420], [1630, 3, 484], [1822, 7, 420], [2700, 1, 440]],
    1: [[420, 4, 430], [676, 3, 494], [868, 6, 430], [1252, 3, 494], [1444, 5, 440], [1764, 2, 504], [1892, 6, 440], [2700, 1, 440]],
  },
];
// zLift squeezes anything over 24, so these are the heights that land MT_CRAG_H and twice that up the screen
const CLIFF_Z = [0, 53, 126], CLIFF_LIM = 700, CLIFF_FAR = 46;
// the ground at (d, lat): how many steps up it is, and in cliffAt.near how far it is from the closest wall or far end
function cliffAt(d, lat) {
  const sd = lat < 0 ? -1 : 1, a = Math.abs(lat); let up = 0, near = 1e3;
  for (const T of CLIFF) {
    let on = false;
    for (const [d0, n, l0] of T[sd]) {
      const d1 = d0 + n * MT_CRAG; if (d < d0 - 60 || d > d1 + 60) continue;
      const dd = Math.max(d0 - d, d - d1), dl = l0 - a;
      if (dd < 0 && dl < 0) on = true;
      near = Math.min(near, dl > 0 || dd > 0 ? Math.hypot(Math.max(0, dd), Math.max(0, dl)) : Math.min(-dd, -dl));
    }
    if (on) up++;
  }
  cliffAt.near = near; return up;
}
// every length of wall: [model, d, lat, rot, z]
function cliffWalls() {
  const out = []; let q = 0; const crag = () => 'mt_crag' + (q++ * 2 % 3);
  const X = -MT_CRAG_IN + 33, Y = -MT_CRAG_IN + 25; // from a wall's foot to the middle of the model, along it and back from it
  CLIFF.forEach((T, t) => { for (const sd of [-1, 1]) {
    let end = -1, last = CLIFF_LIM;
    for (const [d0, n, l0] of T[sd]) {
      const prev = d0 <= end ? last : CLIFF_LIM, turn = l0 < prev, rot = sd < 0 ? PL_L : PL_R, z = CLIFF_Z[t];
      if (turn) {
        out.push(['mt_crag_turn', d0 + X, sd * (l0 + X), sd < 0 ? -PL_X : 0, z]);
        for (let l = l0 + MT_CRAG; l < prev - 8; l += MT_CRAG) out.push([crag(), d0 + Y, sd * (l + X), -PL_X, z]);
      }
      for (let k = turn ? 1 : 0; k < n; k++) out.push([crag(), d0 + X + k * MT_CRAG, sd * (l0 + Y), rot, z]);
      end = d0 + n * MT_CRAG; last = l0;
    }
  } });
  return out;
}
// ground paint: a plateau is brighter, cleaner snow than the run; the ground under a wall and past a far end is in its shade
const PLATEAU_RGB = [MT_PLATEAU >> 16, MT_PLATEAU >> 8 & 255, MT_PLATEAU & 255];
function cliffPaint(d, lat, cs) {
  const far = CLIFF_FAR + 6 - vnoise(lat * 0.045, 3, 62) * 18; // the brink of a far end wanders
  const here = cliffAt(d, lat), near = cliffAt.near, up = Math.max(here, cliffAt(d - far, lat)); // a plateau's far end stands up the screen over the ground behind it
  if (up) { const f = 1 - 0.03 * Math.max(0, vnoise(d * 0.02, lat * 0.02, 61) - 0.6) / 0.4; for (let k = 0; k < 3; k++) cs[k] = PLATEAU_RGB[k] * f; return; }
  const past = cliffAt(d - far - 12, lat) ? 0.16 : 0, m = 1 - Math.max(past, near < 16 ? 0.26 * (1 - near / 16) : 0);
  if (m < 1) { cs[0] *= m; cs[1] *= m * 1.01; cs[2] *= Math.min(1, m * 1.05); }
}

function plazaLong(def) {
  // the run is narrow through the boxes, so the sides fill more of the screen, and opens up for the bowl and the coaster line
  const HW = 135, HN = 112, hw = (d) => d < 290 ? HW : lerp(HN, HW, clamp((d - 1010) / 90, 0, 1));
  const rows = [], rnd = mulberry32(23);
  // put things on one side (sd -1 left, 1 right), out from the edge of the run. About 100 is on screen in the boxes, 80 after
  // a name in VARY takes the next of its versions, so no two in a row match
  const VARY = { stand: ['mt_stand_a', 'mt_stand_b'], roof: ['mt_roofstand_a', 'mt_roofstand_b'], chalet: ['mt_chalet_a', 'mt_chalet_b'], board: ['mt_board_a', 'mt_board_b', 'mt_board_c'] }, used = {};
  const pick = (m) => { const v = VARY[m]; return v ? v[(used[m] = (used[m] || 0) + 1) % v.length] : m; };
  const put = (sd, list) => { for (const [m, ds, out, rot] of list) rows.push([pick(m), ds, sd * (hw(ds) + out), rot === 'in' ? (sd < 0 ? PL_L : PL_R) : rot === 'sign' ? (sd < 0 ? -2.2 : -0.8) : rot || 0]); };
  const folk = (sd, ds, n, r, out = 10) => { for (let k = 0; k < n; k++) { const d = ds + (rnd() * 2 - 1) * r; rows.push(['fan' + ((rnd() * 6) | 0), d, sd * (hw(d) + out + (rnd() * 2 - 1) * 5), rnd() * TAU]); } };
  const trees = (sd, ds, n, out = 78) => { for (let k = 0; k < n; k++) { const d = ds + k * 15 + rnd() * 8; rows.push(['snowspruce' + (k % 3), d, sd * (hw(d) + out + rnd() * 20), k % 4]); } };
  const rocks = (sd, ds, n, out = 62) => { for (let k = 0; k < n; k++) { const d = ds + k * 11; rows.push(['snowrock' + (k % 3), d, sd * (hw(d) + out + rnd() * 14), k]); } };
  // a string of bulbs along the edge between two posts
  const lights = (sd, a, n) => { const b = a + n * 11.5; put(sd, [['lanternpost', a - 4, 15], ['lanternpost', b - 7, 15]]); for (let k = 0; k < n; k++) put(sd, [['lstring', a + k * 11.5, 15]]); };
  const flags = (from, to, gap) => { let k = 0; for (let d = from; d <= to; d += gap, k++) for (const sd of [-1, 1]) put(sd, [['mt_flag_' + 'cmor'[(k + (sd > 0 ? 2 : 0)) % 4], d, 6, PL_X]]); };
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
  put(1, [['floodmast', 1120, 34], ['mt_screen', 1288, 40, -0.9], ['floodmast', 1420, 34], ['board', 1540, 44, 'sign'], ['floodmast', 1690, 34]]);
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
    if (o < 132 && !cliffAt(dd, sd * (hw(dd) + o))) continue; // the bays at the run's level are laid by hand, above
    if (houses.some(([s, hd, ho]) => s === sd && Math.abs(dd - hd) < 62 && o > ho - 62 && o < ho + 44)) continue;
    const n = vnoise(dd * 0.011, o * 0.013 + sd * 40, 91);
    if (n < 0.33) { if (q < 0.1) put(sd, [['snowrock' + (rot % 3), dd, o, rot]]); continue; }
    if (q < 0.85) put(sd, [[q < 0.15 ? 'snowpine' : 'snowspruce' + (rot % 3), dd, o, rot]]);
  }
  // stand it all on its own level, and drop the trees and stones that would be in the rock, on its brink or behind a far end
  const objs = cliffWalls().map(([m, ds, lat, rot, z]) => ({ m, ds, lat, rot, z: z || undefined }));
  for (const [m, ds, lat, rot] of rows) {
    const up = cliffAt(ds, lat), near = cliffAt.near;
    if (/^snow(spruce|rock|pine)/.test(m) && (near < (up ? 36 : 12) || cliffAt(ds - CLIFF_FAR - 10, lat) > up)) continue;
    objs.push({ m, ds, lat, rot, low: m === 'mt_frame_a', z: up ? CLIFF_Z[up] : undefined });
  }
  const ev = [
    [0, 'Zplaza w210'], [150, 'Pbridge@0:200'], [290, `w${HN * 2}`],
    // the small rails are all bends, in the gold of the other curved rails (Matt: curves over straight)
    [400, 'K1@-35'], [500, 'R220@60,66,48,10,-20,-32^b:gold'], [740, 'K2@40'], [890, 'R220@-66,-62,-30,5,20,14^b:gold'],
    [1010, `w${HW * 2}`], [1120, 'Q620r:48'], [1230, 'R240@-70,-38,-15,-12,-25,-45^b:gold'],
    // the coaster line starts beside the bowl, as in the image
    [CO.s, coRail(-7) + ' ' + coRail(6)], [1600, 'K1@-5'],
    [1810, 'K1@70'], [1930, 'R190@44,26,-6,-16,-4,6^b:gold'], [2240, 'K3@6'],
    [2420, 'Y110:150@-600,-80 Y110:150@-25,50 Y110:150@110,600'],
    [2640, 'i170@15:24'], [2840, 'c Zout w230'], [3740, ''],
  ];
  return Object.assign({ diff: 'Test', tod: 'day', seed: 61, cap: 8, wide: true,
    rooms: { top: PLAZA_OUT, plaza: { col: '#f3e4ea', tint: 0.5, pat: 'cord', wallPat: 'ice', amb: '#fff0ec', clear: true, objs, paint: cliffPaint }, out: PLAZA_OUT },
    script: 'Ztop w210 g0.15 s520 ' + scriptSeq(ev) }, def);
}
