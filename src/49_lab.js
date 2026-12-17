// ==== 49_lab.js ====
// Test courses for new terrain and props, kept off the course list. Open index.html#lab=terrain to ride one
// (it is added as the last course). Not for shipping: features prove themselves here, then the course thread
// places them on the real courses.
// Pocket Peak graduated from the lab (v0.39.0): the fourth course on the list. #lab=mountain and #dev&course=mountain still find it.
COURSES.push(MOUNTAIN);
COURSES.push(HOODOO_COURSE); // the fifth course (48_hoodoo_*.js)
COURSES.push(LAMPLINE); // the sixth course (48_town_lp_*.js)
const LANTERN_COURSE = lanternCourse(); COURSES.push(LANTERN_COURSE); // Lantern Rampart (48_lantern_*.js), the seventh course, graduated from the lab v0.54.0
COURSES.push(ICE_COAST, WINTER_CAPITAL); // the eighth and ninth: the town courses (48_town_z1_coast.js, 48_town_z2_capital.js)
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
  // a generated course (49_gen.js): forged rooms (49_gen_forge.js) strung together by a beat-strip rhythm.
  // #lab=gen&gseed=N&theme=dawn|dusk|night, &gmode=shuffle for the first prototype (hand-built rooms reshuffled);
  // the default is one of the best seeds tools/gen-course.js --search found
  gen: (() => {
    const h = typeof location !== 'undefined' ? location.hash || '' : '', sd = h.match(/gseed=(\d+)/), th = h.match(/theme=(\w+)/), md = h.match(/gmode=(\w+)/);
    const d = genCourse({ seed: sd ? +sd[1] : 17, theme: th ? th[1] : 'dawn', mode: md ? md[1] : 'forge' });
    return Object.assign(d, { id: 'lab_gen', name: d.name });
  })(),
  plaza5: plazaLong({ id: 'lab_plaza5', name: 'Plaza 5: stretched', blurb: 'One feature at a time, a few seconds each, the sides still packed.', view: 0.7 }),
};
// Hoodoo's rooms, each alone (48_hoodoo_0_kit.js): #lab=hoodoo_<id>
for (const id of HOODOO_ORDER) LAB['hoodoo_' + id] = hoodooLab(id);
// town set pieces (48_town_*.js): each alone as #lab=town_<id>, all of them in a row as #lab=town
for (const id in TOWN) LAB['town_' + id] = townCourse([id], { id: 'lab_town_' + id, name: 'Town: ' + TOWN[id].name, tod: TOWN[id].tod || 'day', blurb: TOWN[id].what });
// Ice Coast and Winter Capital, the town courses, as they were found while they were lab only
LAB.coast = ICE_COAST; LAB.capital = WINTER_CAPITAL;
if (Object.keys(TOWN).length) LAB.town = townCourse(Object.keys(TOWN), { id: 'lab_town', name: 'Town Lab', blurb: 'Every town set piece in a row.' });
// Lantern Rampart (48_lantern_*.js): each room alone as #lab=lr_<id>; #lab=lantern still finds the course on the list
for (const id in LR) LAB['lr_' + id] = lrCourse([id], { id: 'lab_lr_' + id, name: 'Lantern: ' + LR[id].name, diff: 'Test', blurb: LR[id].what, lead: 'w' + (LR[id].w || 300) + ' g0.3 s500' });
LAB.lantern = LANTERN_COURSE;
if (typeof location !== 'undefined' && /lab=(\w+)/.test(location.hash || '')) { const L = LAB[RegExp.$1]; if (L && !COURSES.includes(L)) COURSES.push(L); }
