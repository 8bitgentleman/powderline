// ==== 49_lab.js ====
// Test courses for new terrain and props, kept off the course list. Open index.html#lab=terrain to ride one
// (it is added as the last course). Not for shipping: features prove themselves here, then the course thread
// places them on the real courses.
// Pocket Peak graduated from the lab (v0.39.0): the fourth course on the list. #lab=mountain and #dev&course=mountain still find it.
COURSES.push(MOUNTAIN);
COURSES.push(HOODOO_COURSE); // the fifth course (48_hoodoo_*.js)
COURSES.push(LAMPLINE); // the sixth course (48_town_lp_*.js)
const LANTERN_COURSE = lanternCourse(); COURSES.push(LANTERN_COURSE); // Lantern Rampart (48_lantern_*.js), the seventh course, graduated from the lab v0.54.0
const LAB = {
  lampline: LAMPLINE, // the whole Lampline course, as it was found while it was lab only
  // long rails that ask something of you (50_sim stepGrind, docs/rails_ideas.md): switch-ups, hops, bars, tokens,
  // gaps, a pair to transfer between, curved rails
  rails: {
    id: 'lab_rails', name: 'Rails Lab', diff: 'Test', tod: 'day', seed: 23,
    blurb: 'Test course: long rails with bars, tokens and gaps; a pair to transfer between.',
    script: `w300 g0.3 s600 R1400@-30,-60,-20,-40~bar420,tok700,tok740,bar1000 s1700
      R1200@-55~tok500,tok540,gap800:100 R1200@55~bar400,bar900 s1500
      R1500@0,40,-40,0~bar350,tok650,gap950:90,tok1250 s1800 w300 s600`,
  },
  // canyons, pits and ledges with depth (61_depth.js), rock and ice (docs/inspo_terrain.md)
  terrain: {
    id: 'lab_terrain', name: 'Terrain Lab', diff: 'Test', tod: 'day', seed: 41, cap: 8,
    blurb: 'Test course: canyons, bridges, pits, ledges, rock and ice tors, gorge walls.',
    script: `w260 g0.3 s500 K1 s600 Pchev@-34:-1 Pchev@34:1 s150 Y160:160@-600,-28 Y160:160@28,600 s900
      w300 s300 Y150:150@-60,60 s700 T60@-110 T80@5^70 T44@110 s500 T22@-60^90 T50@60^60:ice T30@-20:ice s600
      w260 s300 T44@-100^40 s40 J2@-40 s260 T36@50^36 s40 J1@100 s260 T50@-70^50 s40 J2@20 s700
      w220 G2200l^120~60 G2200r^150~60 s300 K1 s1900 w260 s400
      w220 s200 E1500r:200 s400 K1@-20 s1100 w260 s400
      g0.34 K4 s260 Y130:240 s1100 w280 Y100:160@-600,-96 Y100:160@-48,48 Y100:160@96,600 s900
      w180 E1400l:220 s1500 w260 s600`,
  },
  // Glasswing's ice caves (63_cave.js, docs/courses/glass_caves.md): the room as approved, on its own
  ice: {
    id: 'lab_ice', name: 'Ice Cave Lab', diff: 'Test', tod: 'dusk', seed: 47, cap: 8,
    blurb: 'Test course: Glasswing ice caves (roof, colonnades, meltwater, skylight, arch run).',
    rooms: {
      dusk: { col: '#c8b8e4', tint: 0.5, pat: 'sastrugi', amb: '#c8a8d8', clear: true },
      cave: GLASS_CAVE_ROOM,
      out: { col: '#c0b0e0', tint: 0.55, pat: 'powder', amb: '#b8a0e0', clear: true },
    },
    script: 'Zdusk w320 g0.3 s500 K1 s900 ' + GLASS_CAVE_SCRIPT + ' Zout t:pack w340 s1400 g0.2 s900',
  },
  // rooms at the engine's edges (docs/engine_ideas.md): a braid (ice, pack and powder lanes side by side) and a
  // corner cut (a kicker that skips the hook below it)
  edges: {
    id: 'lab_edges', name: 'Edges Lab', diff: 'Test', tod: 'day', seed: 53, cap: 8,
    blurb: 'Test course: a braid of ice, pack and powder lanes; a corner cut across a hook.',
    script: `w260 g0.3 s600 K1 s700 w360 s300
      t2600:ice@-180,-60 t2600:pow@60,180 s160 R520@-120,-112,-124^b U40@0^8 s260 J1@118 s340 U44@10^9 s220 J2@124
      s180 R400@-118,-126^m s120 U40@-6^8 s300 J1@114 s260 U36@4^8 s200 J2@120 s700
      w240 s500 g0.34 s1100 K3 A1520:220 s40 r70:220 s260 l140:220 s260 r70:220 s1400`,
  },
  // Pocket Peak's plaza on its own, at the scale Matt picked (48_mountain_plaza.js)
  plaza5: plazaLong({ id: 'lab_plaza5', name: 'Plaza 5: stretched', blurb: 'One feature at a time, a few seconds each, the sides still packed.', view: 0.7 }),
};
// Hoodoo's rooms, each alone (48_hoodoo_0_kit.js): #lab=hoodoo_<id>
for (const id of HOODOO_ORDER) LAB['hoodoo_' + id] = hoodooLab(id);
// town set pieces (48_town_*.js): each alone as #lab=town_<id>, all of them in a row as #lab=town
for (const id in TOWN) LAB['town_' + id] = townCourse([id], { id: 'lab_town_' + id, name: 'Town: ' + TOWN[id].name, tod: TOWN[id].tod || 'day', blurb: TOWN[id].what });
// Ice Coast: the coast pieces in the order the reference rides them (project files city/ideas_coast.png), day walking
// into dusk down to the sea. Not on the course list yet
LAB.coast = townCourse(['fence', 'arena', 'hot', 'rail', 'dock', 'harbour', 'quay', 'hulls', 'refinery'],
  { id: 'lab_coast', name: 'Ice Coast', diff: 'Intermediate', tod: 'dusk', seed: 73, blurb: 'Down a mountain to the frozen sea: an event arena, hot springs, a railway river, the dock drop, the harbour, a quay town, a ship graveyard and the refinery shore.' },
  // links: short snow runs between the pieces, each round one banked bend (alternate sides, 45-120 deg, so the coast
  // snakes down to the sea instead of running straight; Matt 2026-12-15) with a pair of low curved rails (z 3-4, ridden
  // straight on) on the straights either side, so the run breathes between rooms. Rails stay off the bends so their
  // exits run true. No rollers or kickers here: at the pro's 550 they threw riders 1000+ into the next room's door.
  // sway: open pieces wander as well (meander, eased in at the door and out at the end); the dock's big airs, the
  // fence's switchbacks, the arena's and quay's own bends and the refinery stay true
  { lead: 's240 R220@-40,-20,10,30^3,4,4,3:wood s360 br45:700 s200 R220@40,20,-10,-30^3,4,4,3:wood s400 R200@0,-20,-30,-10^3,4,4,3:gold s460', link: 300, first: true,
    sway: { hot: 'M10:1200', rail: 'M8:1500', harbour: 'M9:1300', hulls: 'M9:1300' }, links: [
    's240 R220@-60,-40,-10,10^3,4,4,3:wood s300 bl85:700 s160 R220@50,30,0,-20^3,4,4,3:wood s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',     // fence -> arena
    's240 R220@40,20,-10,-30^3,4,4,3:gold s300 b26r120:650 s160 R220@-50,-30,0,20^3,4,4,3:gold s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',  // arena -> hot: back round
    's240 R220@-50,-30,0,20^3,4,4,3:wood s300 br50:800 s160 R220@60,40,10,-10^3,4,4,3:wood s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',      // hot -> rail
    's240 R220@50,30,0,-20^3,4,4,3:metal s300 b26l110:650 s160 R220@-40,-20,10,30^3,4,4,3:metal s200 R200@0,20,30,10^3,4,4,3:gold s380',  // rail -> dock: down to the shore
    's300',                                                                              // dock -> harbour (the dock's release is long already)
    's120 br80:600 s100',                                                                // harbour -> quay: round the harbour onto the quay
    's240 R220@-60,-40,-10,10^3,4,4,3:metal s300 bl90:700 s160 R220@40,20,-10,-30^3,4,4,3:metal s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',  // quay -> hulls
    's240 R220@30,10,-20,-40^3,4,4,3:metal s300 br70:700 s160 R220@-50,-30,0,20^3,4,4,3:metal s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',   // hulls -> refinery
  ] });
if (Object.keys(TOWN).length) LAB.town = townCourse(Object.keys(TOWN), { id: 'lab_town', name: 'Town Lab', blurb: 'Every town set piece in a row.' });
// Lantern Rampart (48_lantern_*.js): each room alone as #lab=lr_<id>; #lab=lantern still finds the course on the list
for (const id in LR) LAB['lr_' + id] = lrCourse([id], { id: 'lab_lr_' + id, name: 'Lantern: ' + LR[id].name, diff: 'Test', blurb: LR[id].what, lead: 'w' + (LR[id].w || 300) + ' g0.3 s500' });
LAB.lantern = LANTERN_COURSE;
if (typeof location !== 'undefined' && /lab=(\w+)/.test(location.hash || '')) { const L = LAB[RegExp.$1]; if (L && !COURSES.includes(L)) COURSES.push(L); }
