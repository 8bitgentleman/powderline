// ==== 48_mountain.js ====
// The small mountain (working name Pocket Peak): one short, packed run from a summit stadium to a dusk finish.
// This is the TERRAIN BLOCKOUT: line, widths, levels, holes, walls, rails and kickers, with stock props only where
// they mark a lane. Its own models come later. The plan it follows, piece by piece, is the annotated board in
// docs/courses/mountain/ (board.json, Matt's answers included); the piece table in its README says what went where.
// Kept in the lab (49_lab.js, #lab=mountain) so it stays off the course list until it is dressed and timed.
//
// Rules it is built on:
//   * every fork has an easy way: a way over or round each hole that needs no jump and no grind
//   * lanes are spans of lat, set by the holes between them. The lats are in the comments above each room
//   * the light is the course clock: each room's amb goes from white noon at the top to dusk at the finish
const MOUNTAIN = {
  id: 'lab_mountain', name: 'Pocket Peak', diff: 'Test', tod: 'day', seed: 59, cap: 8,
  blurb: 'Terrain blockout: a whole mountain in one short run, noon at the summit and dusk at the gate.',
  rooms: {
    summit: { col: '#fbfaf6', tint: 0.2, pat: 'cord', amb: '#ffffff', clear: true,
      edge: [{ m: ['snowrock1', 'snowrock0', 'snowdrift', 'snowrock2'], d0: 20, rows: 2, gap: 26, rowGap: 24, skip: 0.4, jit: 22, ds0: 420 }],
      rows: [{ m: ['parkflag', 'parkflag2'], step: 80, lats: ['L', 'R'], d: 8, ds1: 800 }] },
    gorge: { col: '#eaf3fc', tint: 0.3, pat: 'sastrugi', wallPat: 'ice', amb: '#fffdf6', clear: true,
      edge: [{ m: ['snowrock2', 'snowrock1', 'snowspruce1', 'snowrock0'], d0: 14, rows: 2, gap: 24, rowGap: 24, skip: 0.35, jit: 22 }] },
    merge: { col: '#e8f0fa', tint: 0.25, amb: '#fffaf0', edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine'], d0: 10, rows: 2, gap: 18, skip: 0.25 }] },
    plaza: { col: '#f8fafe', tint: 0.2, pat: 'half', wallPat: 'ice', amb: '#fff6e4', threshold: 'parkflag2',
      edge: [{ m: ['snowdrift', 'snowspruce1', 'snowdrift', 'snowrock0'], d0: 16, rows: 1, gap: 34, skip: 0.35, jit: 22 }] },
    trees: { col: '#e6eefa', tint: 0.25, pat: 'powder', amb: '#fff0d8', edge: [{ m: ['snowspruce0', 'snowspruce2', 'snowpine', 'snowspruce1'], d0: 8, rows: 3, gap: 14, skip: 0.15 }] },
    canyon: { col: '#fbeedc', tint: 0.35, pat: 'sastrugi', amb: '#ffe6c4', clear: true, threshold: 'snowrock2',
      edge: [{ m: ['snowrock2', 'snowrock1', 'snowdrift', 'snowspruce1'], d0: 18, rows: 2, gap: 24, rowGap: 22, skip: 0.35, jit: 22 }] },
    field: { col: '#fcead8', tint: 0.3, pat: 'half', wallPat: 'ice', amb: '#ffdcb8', clear: true, threshold: 'parkflag',
      edge: [{ m: ['snowdrift', 'snowrock0', 'snowspruce1', 'snowdrift'], d0: 14, rows: 2, gap: 30, rowGap: 26, skip: 0.4, jit: 24 }] },
    gully: { col: '#e8dce8', tint: 0.4, pat: 'ice', amb: '#f8ccb8', clear: true },
    slalom: { col: '#f6e2e0', tint: 0.4, pat: 'race', wallPat: 'ice', amb: '#f8c0b0', threshold: 'parkflag2',
      edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine'], d0: 18, rows: 2, gap: 20, skip: 0.25 }] },
    finish: { col: '#f0d4dc', tint: 0.45, pat: 'cord', amb: '#eeb0b4', clear: true,
      rows: [{ m: ['parkflag', 'parkflag2'], step: 60, lats: ['L', 'R'], d: 6, ds0: 100 }],
      edge: [{ m: ['snowspruce0', 'snowpine', 'snowdrift'], d0: 40, rows: 2, gap: 22, skip: 0.3 }] },
  },
  script: [
    // summit: the start bowl, then two rock bands cut the drop-in into three chutes (lat -150, 0, 150)
    `Zsummit w440 g0.24 Pstand@-280:-1 Pstand@280 s250 x s150 h s250 T46@-78^70 T46@78^70 s90 T40@-82^60 T40@82^60 s80 T30@-80^44 T30@80^44 s160 K1 K1@-150 K1@150 s420`,
    // gorge: left shelf (-240..-95) ends at a cliff onto the lower shelf; the trestle (-44..44) runs out over the gorge,
    // ends at a kicker, and the break beyond it is jumped; the right shelf (95..240) rolls down round both
    `Zgorge w480 g0.26 s260 Pchev@-70:-1 Pchev@70:1 s120 Y560:170@-95,-44 Y560:170@44,95 s420 D56@-600,-95 s420 K3 s130 Y150:170@-95,95 s420
     Q700r:45 l14:1000 s120 R240@40,90,60^m s340`,
    // merge: everything funnels into the trees, a wedge rail and a low box on the way
    `c Zmerge w230 g0.28 r16:900 s120 R180@-30^m s360 D18:200 s200 R150@20^b s340`,
    // plaza: boxes, the footbridge overhead, ice bowl right, gold rails left, the big kicker in the middle
    `Zplaza w400 g0.24 x s200 R200@-70^b R200@70^b s380 Pfoot@0 s260 K1@-80 K1@60 s460 Q620r:45 R320@-140,-110,-140^m s400 K3 s620`,
    // the chasm, edge to edge: left bridge (-144..-56), right bridge (56..144), and the long rail at -172 that
    // leaves from the plaza and lands in the trees
    `R1250@-150,-172,-172,-172,-172,-130,-90^3,12,18,14,22,10,3 s160 Pchev@-40:-1 Pchev@40:1 s120 i300@0:30 s310 Y190:200@-600,-144 Y190:200@-56,56 Y190:200@144,600 s200`,
    // trees: the bridge lanes run either side of a stand of pines and meet below it
    `c Ztrees i620@0:42 s180 K1@110 K1@-110 s440 w220 l18:800 s300 o8 s260`,
    // canyon: golden S-bends. The floor opens on the right (lat 50 and beyond) and only the purple trestle rail crosses
    // it; then the left side falls away (the ledge), painted walls on both bends
    `Zcanyon w290 g0.3 D26:160 s300 R620@60,92,92,92,60^4,14,22,14,4 K1@-60 s60 Y500:160@50,600 s560 s160 K1@-60 s340
     b34l48:560 s120 E520l:180:260 R260@50,70,40^m s560 b34r52:560 s140 R240@0^1,8,16 s460`,
    // jump field: small kicker left, the big one in the middle, ice walls right then left, an ice sheet at the bottom
    `c Zfield w360 g0.34 D30 s420 K1@-110 s260 K4 s240 Q460r:45 s420 R200@80^m Q460l:45 s420 t:ice s240 t:pack s60`,
    // gully: both walls close in to a slot, then it opens on the slalom
    `Zgully w150 g0.3 s180 G620l^130 G620r^130 s700`,
    // slalom: gates down the face, ice berms on the bends, three kickers, log rails
    `c Zslalom w300 g0.34 s160 Pslalom@0:5 s260 b30l34:620 s160 K1@-50 s380 b30r40:620 R180@60^b:wood s200 K1@50 s380 b30l30:620 R180@-60^b:wood s160 K2 s520`,
    // finish: one last hit between the stands
    `Zfinish w320 g0.32 s120 Pstand@-215:-1 Pstand@215 x s140 K2 s560 h s120 g0.2 s900`,
  ].join('\n'),
};
