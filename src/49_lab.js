// ==== 49_lab.js ====
// Test courses for new terrain and props, kept off the course list. Open index.html#lab=terrain to ride one
// (it is added as the last course). Not for shipping: features prove themselves here, then the course thread
// places them on the real courses.
// Pocket Peak graduated from the lab (v0.39.0): the fourth course on the list. #lab=mountain and #dev&course=mountain still find it.
COURSES.push(MOUNTAIN);
const LAB = {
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
  // Pocket Peak's plaza on its own, at the scale Matt picked (48_mountain_plaza.js)
  // a generated course (49_gen.js): forged rooms (49_gen_forge.js) strung together by a beat-strip rhythm.
  // #lab=gen&gseed=N&theme=dawn|dusk|night, &gmode=shuffle for the first prototype (hand-built rooms reshuffled);
  // the default is one of the best seeds tools/gen-course.js --search found
  gen: (() => {
    const h = typeof location !== 'undefined' ? location.hash || '' : '', sd = h.match(/gseed=(\d+)/), th = h.match(/theme=(\w+)/), md = h.match(/gmode=(\w+)/);
    const d = genCourse({ seed: sd ? +sd[1] : 14, theme: th ? th[1] : 'dawn', mode: md ? md[1] : 'forge' });
    return Object.assign(d, { id: 'lab_gen', name: d.name });
  })(),
  plaza5: plazaLong({ id: 'lab_plaza5', name: 'Plaza 5: stretched', blurb: 'One feature at a time, a few seconds each, the sides still packed.', view: 0.7 }),
};
if (typeof location !== 'undefined' && /lab=(\w+)/.test(location.hash || '')) { const L = LAB[RegExp.$1]; if (L) COURSES.push(L); }
