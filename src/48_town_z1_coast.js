// ==== 48_town_z1_coast.js ====
// Ice Coast: the coast set pieces (48_town_<id>.js) as one course, in the order the reference map rides them. Built by
// the kit's townCourse (48_town_0_kit.js). The eighth course (Matt, 2026-12-15), still found as #lab=coast. Pieces and their ideas: project files city/ideas_coast.png.
// Ice Coast: the coast pieces in the order the reference rides them (project files city/ideas_coast.png), day walking
// into dusk down to the sea. Not on the course list yet
// the coast's rail items (def.railItems, 45_world / 50_sim): a narrow bar (20 across, so on the railway's twin rails,
// 14 apart, it stands over its own rail only and the other stays open) and a gold salmon for the token
def('tn_coast_bar', { N: 48, shadow: true }, () => {
  const v = new Vox(5, 20, 30), HZ = (k) => ((k >> 2) & 1) ? 0xff8a2c : 0x1b1b20;
  for (const y of [0, 1, 18, 19]) for (let z = 0; z < 28; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, HZ(z));
  for (let y = 2; y < 18; y++) for (let z = 20; z < 27; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, HZ(y + 2));
  v.box(0, 0, 28, 5, 20, 30, 0xf4f8fc);
  return v;
});
def('tn_coast_tok', { N: 48, shadow: true }, () => {
  // a salmon leaping along the rail: gold body, darker back and rim, a forked tail, a pale belly line and a dark eye
  const v = new Vox(15, 9, 5);
  for (let x = 3; x < 13; x++) {
    const t = (x - 3) / 9, hw = Math.round(3.6 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08)));
    for (let y = 4 - hw; y <= 4 + hw; y++) for (let z = 0; z < 5; z++) {
      const r = Math.abs(y - 4) / Math.max(1, hw), zr = Math.abs(z - 2);
      if (r + zr * 0.3 > 1.15) continue;
      v.set(x, y, z, r > 0.75 || zr === 2 ? 0xb8862a : z === 4 && Math.abs(y - 4) < 1 ? 0xfff4c0 : 0xffd23f);
    }
  }
  for (const [x, y] of [[0, 1], [1, 2], [2, 3], [0, 7], [1, 6], [2, 5], [2, 4]]) for (let z = 1; z < 4; z++) v.set(x, y, z, 0xd8a22e);
  v.set(11, 3, 3, 0x1b1b20); v.set(11, 5, 3, 0x1b1b20);
  return v;
});
const ICE_COAST = townCourse(['fence', 'arena', 'hot', 'rail', 'dock', 'harbour', 'quay', 'hulls', 'refinery'],
  { id: 'coast', name: 'Ice Coast', diff: 'Intermediate', tod: 'dusk', seed: 73, cap: 8, blurb: 'Down a mountain to the frozen sea: an event arena, hot springs, a railway river, the dock drop, the harbour, a quay town, a ship graveyard and the refinery shore.',
    railItems: { bar: 'tn_coast_bar', tok: 'tn_coast_tok', tokName: 'Salmon', run: 'mv_flatcar' } },
  // links: short snow runs between the pieces, each round one banked bend (alternate sides, 45-120 deg, so the coast
  // snakes down to the sea instead of running straight; Matt 2026-12-15) with a pair of low curved rails (z 3-4, ridden
  // straight on) on the straights either side, so the run breathes between rooms. Rails stay off the bends so their
  // exits run true. No rollers or kickers here: at the pro's 550 they threw riders 1000+ into the next room's door.
  // sway: open pieces wander as well (meander, eased in at the door and out at the end); the dock's big airs, the
  // fence's switchbacks, the arena's and quay's own bends and the refinery stay true
  { lead: 's240 R220@-40,-20,10,30^3,4,4,3:wood s360 br45:700 s200 R220@40,20,-10,-30^3,4,4,3:wood s400 R200@0,-20,-30,-10^3,4,4,3:gold s460', link: 300, first: true,
    sway: { hot: 'M10:1200', rail: 'M8:1500', harbour: 'M9:1300' }, links: [ // (the hull graveyard runs straight: its hulls lie in chains down the fall line)
    's240 R220@-60,-40,-10,10^3,4,4,3:wood s300 bl85:700 s160 R220@50,30,0,-20^3,4,4,3:wood s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',     // fence -> arena
    's240 R220@40,20,-10,-30^3,4,4,3:gold s300 b26r120:650 s160 R220@-50,-30,0,20^3,4,4,3:gold s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',  // arena -> hot: back round
    's240 R220@-50,-30,0,20^3,4,4,3:wood s300 br50:800 s160 R220@60,40,10,-10^3,4,4,3:wood s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',      // hot -> rail
    's240 R220@50,30,0,-20^3,4,4,3:metal s300 b26l110:650 s160 R220@-40,-20,10,30^3,4,4,3:metal s200 R200@0,20,30,10^3,4,4,3:gold s380',  // rail -> dock: down to the shore
    's300',                                                                              // dock -> harbour (the dock's release is long already)
    's120 br80:600 s100',                                                                // harbour -> quay: round the harbour onto the quay
    's240 R220@-60,-40,-10,10^3,4,4,3:metal s300 bl90:700 s160 R220@40,20,-10,-30^3,4,4,3:metal s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',  // quay -> hulls
    's240 R220@30,10,-20,-40^3,4,4,3:metal s300 br70:700 s160 R220@-50,-30,0,20^3,4,4,3:metal s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',   // hulls -> refinery
  ] });
