// ==== 48_town_z2_capital.js ====
// Winter Capital: the capital set pieces (48_town_<id>.js) as one night course, in the order the reference beat strip
// rides them: a star-fort start, the airport apron, the tower gorge, the star roundabout, the floe river and bridge,
// the crane works, the frozen mall, the elevated line and the glass dome garden at the finish. Built by the kit's
// townCourse (48_town_0_kit.js). The ninth course (Matt, 2026-12-15), still found as #lab=capital. Ideas: project files city/ideas_capital.png.
// Links: short snow runs between pieces, each round one banked bend on alternating sides (90-120 deg on a 560 radius, so
// the city winds instead of running straight, the Ice Coast lesson: ~26 deg/km over the course) with low curved rails
// either side of the bend. The gorge brings its own eight berms and the roundabout its own circle, so the links next to
// them are short. Sway: the crane works and the elevated line meander as well; the apron keeps its own three bends only
// (a meander there put its K2 and jet wings off the bots' line at a course's pace).
const WINTER_CAPITAL = townCourse(['fort', 'apron', 'gorge', 'round', 'floe', 'crane', 'mall', 'elev', 'dome'],
  { id: 'capital', railItems: { run: 'mv_flatcar' }, name: 'Winter Capital', diff: 'Expert', tod: 'night', seed: 91, cap: 8, blurb: 'A night run through a frozen city: out of a star fort, across the airport apron, down a gorge of towers, round the star roundabout, over the floe river, through the crane works and the frozen mall, under the elevated line to the glass dome garden.' },
  { link: 300, first: true,
    sway: { crane: 'M7:1400', elev: 'M8:1300' }, links: [
    's240 R220@-50,-30,0,20^3,4,4,3:metal s300 br120:560 s160 R220@40,20,-10,-30^3,4,4,3:metal s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',   // fort -> apron
    's240 R220@50,30,0,-20^3,4,4,3:metal s300 bl105:560 s300',                                                                                  // apron -> gorge (the gorge winds itself)
    's300 br90:600 s200',                                                                                                                       // gorge -> round
    's240 R220@-60,-40,-10,10^3,4,4,3:gold s300 bl100:560 s160 R220@50,30,0,-20^3,4,4,3:gold s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',       // round -> floe
    's240 R220@40,20,-10,-30^3,4,4,3:wood s300 br110:560 s160 R220@-50,-30,0,20^3,4,4,3:wood s200 R200@0,20,30,10^3,4,4,3:gold s420',          // floe -> crane
    's240 R220@-40,-20,10,30^3,4,4,3:metal s300 bl100:560 s160 R220@60,40,10,-10^3,4,4,3:metal s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',     // crane -> mall
    's240 R220@50,30,0,-20^3,4,4,3:gold s300 br90:560 s160 R220@-40,-20,10,30^3,4,4,3:gold s200 R200@0,20,30,10^3,4,4,3:gold s420',          // mall -> elev
    's240 R220@-50,-30,0,20^3,4,4,3:metal s300 bl110:560 s160 R220@40,20,-10,-30^3,4,4,3:metal s200 R200@0,-20,-30,-10^3,4,4,3:gold s420',     // elev -> dome
  ] });
