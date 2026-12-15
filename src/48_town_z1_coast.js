// ==== 48_town_z1_coast.js ====
// Ice Coast: the coast set pieces (48_town_<id>.js) as one course, in the order the reference map rides them. Built by
// the kit's townCourse (48_town_0_kit.js); #lab=coast. Pieces and their ideas: project files city/ideas_coast.png.
// Ice Coast: the coast pieces in the order the reference rides them (project files city/ideas_coast.png), day walking
// into dusk down to the sea. Not on the course list yet
const ICE_COAST = townCourse(['fence', 'arena', 'hot', 'rail', 'dock', 'harbour', 'quay', 'hulls', 'refinery'],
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
