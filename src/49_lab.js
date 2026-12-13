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
  // setpiece props from the inspiration board (48_props_inspo.js, docs/props_inspo.md), mirrored on the way down
  props: {
    id: 'lab_props', name: 'Props Lab', diff: 'Test', tod: 'day', seed: 43, cap: 8,
    blurb: 'Test course: stair set, stone wall, wrap rail, ice festival, overhang stand.',
    script: `w260 g0.25 s500 Pstairs@0 s700 Pwall@0 s700 Pwrap@0 s700 Pfest@0 s700 Pover@0 s800
      Pwall@0:-1 s700 Pwrap@0:-1 s700 Pover@0:-1 s900`,
  },
  // the backlog props (48_props_inspo2.js), then the ones with a side mirrored
  props2: {
    id: 'lab_props2', name: 'Props Lab 2', diff: 'Test', tod: 'day', seed: 47, cap: 8,
    blurb: 'Test course: tram, rope-cone tree, hoop tunnel, footbridge, leaning deadfall, icicles, wires, buried houses.',
    script: `w260 g0.25 s500 Ptram@0 s700 Pyuki@0 s700 Phoops@0 s800 Pfoot@0 s700 Plean@0 s700 Picicle@0 s700 Pwires@0 s800 Pburied@0 s1000
      Pfoot@0:-1 s700 Plean@0:-1 s700 Picicle@0:-1 s700 Pwires@0:-1 s800 Pburied@0:-1 s1000`,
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
  // its plaza at the image's density, four ways (48_mountain_plaza.js): ride them and pick the scale
  plaza1: plazaCourse({ id: 'lab_plaza1', name: 'Plaza 1: as drawn', blurb: 'Exactly the size of the image, usual speed and camera.' }, { kl: 1, kw: 1, g: 0.24, kick: 2, bw: 0, isl: 60 }),
  plaza2: plazaCourse({ id: 'lab_plaza2', name: 'Plaza 2: slow, wide view', blurb: 'The size of the image on a gentle slope, camera pulled back.', view: 0.7 }, { kl: 1, kw: 1, g: 0.08, kick: 3, bw: 0, isl: 60 }),
  plaza3: plazaCourse({ id: 'lab_plaza3', name: 'Plaza 3: roomier', blurb: 'Twice as long and a third wider, with more in it, camera pulled back.', view: 0.7 }, { kl: 2, kw: 1.35, g: 0.15, kick: 3, bw: 4, chasm: 110, extra: true }),
  plaza4: plazaWinding({ id: 'lab_plaza4', name: 'Plaza 4: winding', blurb: 'The run zigzags through it, the ice bowl as the hairpin, camera pulled back.', view: 0.7 }),
  plaza5: plazaLong({ id: 'lab_plaza5', name: 'Plaza 5: stretched', blurb: 'One feature at a time, a few seconds each, the sides still packed.', view: 0.7 }),
};
if (typeof location !== 'undefined' && /lab=(\w+)/.test(location.hash || '')) { const L = LAB[RegExp.$1]; if (L) COURSES.push(L); }
