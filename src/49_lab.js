// ==== 49_lab.js ====
// Test courses for new terrain and props, kept off the course list. Open index.html#lab=terrain to ride one
// (it is added as the last course). Not for shipping: features prove themselves here, then the course thread
// places them on the real courses.
// a lab script from a prelude, events [ds, tokens] placed by distance from the prelude's end, and a coda
function labSeq(pre, ev, post) {
  let at = 0, out = pre;
  for (const [d, t] of ev.slice().sort((a, b) => a[0] - b[0])) { if (d > at) out += ' s' + (d - at); at = Math.max(at, d); out += ' ' + t; }
  return out + ' ' + post;
}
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
  // Glasswing ice caves (design: docs/courses/glass_caves.md). Mock only: the roof, skylights, arches and icicles
  // are drawn by tools/mockup/ice_cave.js from rooms.cave.cave; walls (G), pillars (T) and lanes are real
  ice: {
    id: 'lab_ice', name: 'Ice Cave Lab', diff: 'Test', tod: 'dusk', seed: 47, cap: 8,
    blurb: 'Test course: Glasswing ice caves (roof, colonnades, meltwater, skylight, arch run).',
    rooms: {
      dusk: { col: '#c8b8e4', tint: 0.5, pat: 'sastrugi', amb: '#c8a8d8', clear: true },
      cave: { col: '#9ec4e8', tint: 0.55, pat: 'ice', amb: '#4a5aa0', light: '#40e0f0', lightLats: [-0.97, 0.97], lightStep: 260, lightA: 0.55, clear: true,
        // the middle door: frozen meltwater, fastest, icicles drop on it
        lanes: [{ l0: -38, l1: 38, pat: 'glass', boost: 0.06, ds1: 1500 }],
        cave: { h: 80, ds1: 3500, sky: [[1520, 2060]], arches: [2200, 2470, 2740, 3010, 3280], window: 3500,
          doors: [-118, 0, 118], melt: [-38, 38], drips: [300, 520, 760, 980, 1240], cols: [-56, 56] },
        edge: [{ m: ['serac', 'seracglow', 'serac'], d0: 10, rows: 2, gap: 20, skip: 0.2 }] },
      out: { col: '#c0b0e0', tint: 0.55, pat: 'powder', amb: '#b8a0e0', clear: true },
    },
    script: labSeq('Zdusk w320 g0.3 s500 K1 s900', [
      [0, 'Zcave t:ice G3500l^80:ice G3500r^80:ice T34@-59^80:ice T34@59^80:ice'],
      ...[150, 320, 490, 660, 830, 1000, 1170, 1340].map(d => [d, 'T15@-56^80:ice T15@56^80:ice']),
      [250, 'R260@-110:wood'], [800, 'R260@-110:wood'], [330, 'K1@110'], [720, 'K1@110'], [1100, 'K1@110'],
      [1700, 'K2@0'], [2340, 'K1@-40'], [2600, 'T20@90^60:ice'], [2610, 'T20@-95^50:ice'], [2880, 'K1@40'], [3150, 'R240@0'], [3440, 'K3@0'],
    ], 'Zout t:pack w340 s1400 g0.2 s900'),
  },
};
if (typeof location !== 'undefined' && /lab=(\w+)/.test(location.hash || '')) { const L = LAB[RegExp.$1]; if (L) COURSES.push(L); }
