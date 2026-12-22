# Course script DSL

Courses are turtle scripts: a string of space-separated tokens that `buildCourse(def)` in
`src/40_course.js` walks into a centre line (sampled every 4 units) plus a feature list `C.F`.
**The comment block at the top of `40_course.js` is the canonical token reference.** This page
groups the tokens, explains how they interact, and lists the gotchas. If you add a token, update
that comment first, then this page.

## A course definition

```js
{ id: 'glass', name: 'Glasswing Ridge', diff: 'Intermediate', tod: 'dusk', seed: 23, cap: 6,
  crack: 'rock',            // optional: crevasse look (rock ravine), else ice wall
  blurb: '...',              // course-select text
  script: `w260 g0.3 ...` }
```

- `id` keys the save and ghost (`powderline.ghost.<id>`). Don't rename a shipped id.
- `tod` is `day`, `dusk` or `night` (palette in `TOD`, `60_render.js`; night lights props).
- `seed` drives scenery placement, ground paint and the grind balance noise. Changing it changes the
  pars.
- `cap` is not read by any code at the moment (it was a planned quiet-stretch cap in seconds).

All three courses live in `COURSES` at the bottom of `40_course.js`:

| id | name | difficulty | time of day | pro bot (approx.) |
|---|---|---|---|---|
| `first` | First Tracks | Beginner | day | 91 s |
| `glass` | Glasswing Ridge | Intermediate | dusk | 105 s |
| `couloir` | Neon Couloir | Expert | night | 134 s |

Run `node test/bots.js` for current numbers; HANDOFF.md records the last known ones.

## Coordinates

`s` is distance down the run. Only `s`, `l`/`r` and the banked turns move `s` forward. Everything
else is placed **at the current `s`**, so features are written just before the straight they sit on:
`K2 s800` is a kicker with 800 units of run-out after it. `@lat` is an offset to the right of the
centre line (negative = left). The piste's half-width `hw` is half of the `w` value.

## Tokens

### Line and shape

| Token | Meaning |
|---|---|
| `s<len>` | straight |
| `l<deg>:<r>`, `r<deg>:<r>` | left or right arc of radius r |
| `bl<deg>:<r>`, `b<bank>l<deg>:<r>` | banked berm (default 22°, or `b35l40:700` for 35°). Negative bank is off-camber: `b-12r30:600` tilts toward the outside |
| `w<width>` | full piste width, eased over the next 240 units |
| `g<grade>` | steepness 0.05 to 0.6, eased over the next 300 units |
| `t:pack`, `t:pow`, `t:ice` | surface from here on (see [terrain.md](terrain.md#surfaces)) |
| `t<len>:<surf>@<lat0>,<lat1>` | a **braid** lane: that surface for len units between lat0 and lat1, the rest of the width keeps its own. Lane edges sway a little; an edge inside the piste is painted as a low snow ridge with a cyan seam (paint only, you ride straight over it). Sim, paint, grooves and board sound all read `surfAt`. Example (Edges Lab): `w360 t2600:ice@-180,-60 t2600:pow@60,180` gives ice, pack and powder side by side; put rails in the ice lane and wind lips in the powder |
| `M<deg>[:<wavelength>]` | meander: the heading sways ±deg over each wavelength (default 1400), eased in. `M0` straightens. Muted automatically through tree islands and solid or gate props |

### Terrain shapes

| Token | Meaning |
|---|---|
| `H<len>[:<deg>]` | half-pipe over len (walls default 35°; lips launch you) |
| `Q<len><l\|r>[:<deg>]` | quarter-pipe wall on one side |
| `H<len>@<lat0>,<lat1>^<h>[:<look>]` | half-pipe in a span of the width only (a trough with lips at lat0 and lat1, walls h high): other lines ride on beside it. Lips launch you up and back in. `:look` paints it (`PIPE_LOOKS`). Hull Graveyard's cut-open hull. A room may taper its ends (`q.ta`, `q.tb`) or skew it across the run (`q.sk`, lat per unit of s) in its cliffPrep |
| `Q<len><l\|r>@<lat0>,<lat1>^<h>[:<look>]` | the same with one wall, rising over the span to its lip on the l or r side. Hull Graveyard's capsized hull |
| `V<len>[:<deg>]` | V-chute (sides default 12°) |
| `D<h>[:<len>][@<lat0>,<lat1>[)<r>]]` | drop: the run falls away by h, a cliff, or a rounded roll-over len long. The ground before it is lifted so the run keeps its overall line. With `@lat0,lat1` it is a **partial cliff**: only that span drops as written; the rest of the width rolls down a gentle ride-around ramp (`max(300, 10h)` long), blended over 20 units at the span's edges. Use a span past the piste edge (e.g. `@-200,15`) to cliff one whole side. `)r` (span only) bends the lip into an arc of radius r, bowing downhill at the middle (Ring Terraces). |
| `o<h>` | roller across the whole piste, h tall |
| `X<w>[@<lat0>,<lat1>][/<skew>]` | crevasse: a jagged slot w long across the run (default the whole width). Jump it or bail. Leave a gap between two `X` for a snow bridge. skew tilts it (its edge sits skew × lat further down) |
| `Y<w>:<depth>[@<lat0>,<lat1>][/<skew>]` | canyon (or pit, with a span inside the piste): a hole w long and depth deep drawn with real depth (`61_depth.js`). Fall in = bail. Several `Y` at the same s with gaps of 36+ between them get plank bridges with rope rails |
| `X...:w`, `Y...:w` | water hole: the same crevasse or canyon (same sim: fall in = bail, bridges, rims) drawn as open sea in the ice (`waterPaint`, `60_render.js`): dark blue-teal water in pixel blocks with brash and floes, a slush rim, a thin ice-shelf lip with its shadow on the water, sitting a little below the ice (no canyon walls). A room's `water` option (`47_rooms.js`) makes every hole in that room water |
| `E<len><l\|r>[:<depth>][:<width>]` | ledge: for len the piste runs along a shelf with a sheer drop on that side. Go past the edge and you bail OVER THE EDGE |
| `T<r>[@<lat>][^<h>][:ice]` | tor: a rock (or ice) mass r across and h tall (default 1.3r). Solid unless you are in the air above it. Wide+low = mesa, narrow+tall = needle; a row with gaps is a rock band |
| `G<len><l\|r>[^<h>][:ice][~<amp>]` | gorge wall: a cliff h tall (default 110) rising from that piste edge for len; shoves you back in, casts its shadow across the run. `~amp` makes it staggered rock benches that step in by up to amp, left and right out of step (a slalom between benches; this is the form that reads on a phone, a straight wall only shows a sliver) |
| `W<len>:<hw>[@<lat>..][^<h>][/<in>,<out>][:ice\|:<look>]` | **rampart** (`48_lantern_0_wall.js`): a raised wall-top strip hw half-wide and h tall (default 22) for len, following the lats (spline). Ramps up over `in` units (default 90; 0 = sheer end you can only reach from a stair or a breach kicker) and down over `out` (default 0 = sheer). Part of the mound system, so it draws lifted. From below the faces shove you back; ride off the top and you launch and fall to the snow. `:ice` glazes the top; `:<look>` paints it from `WALL_LOOKS` (the fair stalls use `:stall`). Bots ride the middle of the top and only cross to a wall that carries on once it is level (`wallBotLat`) |

### Features

| Token | Meaning |
|---|---|
| `K<size>[@lat]` | kicker: 1 small, 2 medium, 3 big air, 4 mega air (`KICK` in `30_models.js`). K3+ get red run-in arrows |
| `K<size>w[@lat]` | the same kicker built of timber (planks on a braced frame) that pops harder (`KICK_WOOD_POP`, `kickWood`) |
| `J<1\|2>[@lat]` | wind lip: a natural kicker (rides exactly like K1/K2) drawn as a snow drift with a crisp cornice and a blue scoop, no chevrons. Put it in the lee (right side, a little downhill) of a tor or a tree clump. Village houses smoke on their own (drawSmoke in 61_depth.js) |
| `U<r>[@lat][^h]` | spoil mound: a round heap r across and h tall (default r/4) in the run, part of the terrain (drawn lifted, painted as rock, rust and ore glints under snow). It lifts you over it; an ollie off its face adds its slope, and coming over its crest fast throws you. A field of them fills the middle of Couloir's Ore Line |
| `R<len>[@lat[,lat..]][^h[,h..]\|^b\|^m\|^t\|^k\|^d][:wood]` | spline rail. Several lats and heights are spread evenly along it and joined with Catmull-Rom. Height presets: `^b` box (2,3,3,2), `^m` medium ride-on (1,9,9, default), `^t` tall (2,14,16), `^k` kink (1,8,8,13), `^d` down-rail (12,6,2). Lat is clamped to hw−10, minimum radius 60. Rails starting at z ≤ 5 can be ridden straight onto. `:wood` changes material (splinters, wood grind sound); `:belt` draws it as a conveyor belt (Mill Row) |
| `i<len>[+<ds>]@<lat>:<hw>[:v\|:s]` | tree island over len: splits the run into two lines. `:v` fills it with chalets instead (a village block, 47_rooms.js); `:s` is a rock spine with a grandstand (`mt_spinestand`, solid along its length, bots round it). `+ds` starts it ds further on, so it can sit part way round the bend written in the same entry |

A room can grow a whole village instead of placing blocks by hand: the room option
`village: { ds0, ds1, seed, cores: [[ds, lat]..], streets: [[lat, w]..], roof: { ds0, ds1, lat } }`
(47_rooms.js `villageGrow`, a port of tools/mockup/villagegrow.py). Streets grow from `ds0` to `ds1` (the first
is the main street, gentle enough to ride at speed, and the bots' line); houses go up in eras around them; the
rooftop line becomes rails at z 17 over flat-roofed chalets, split into a jump at one wide street crossing, with a
kink-up finale. Keep the room's piste wide (First Tracks uses `w560`) and free of other features over the span.
| `S<len>@<lat>:<hw>` | secret lane: a groomed track peeling off behind a screen of trees, rejoining len later. Features placed at its lat sit in it. Counts as on the run, scores when found, not on the minimap |
| `h[<w>][@lat][^z]` | hanging banner, bottom z above the snow (default 30). Only hits you in the air. w 0 or omitted spans the piste |
| `B[<r>][@lat]` | inflatable: bounces you into the air (r default 13) |
| `P<kind>[@lat][:opt]` | setpiece prop (see [props.md](props.md)). kind is a short name from `PROP_TOK`; opt sets that prop's one option |
| `A<ds>[:<len>][@<lat>]` | **corner cut**, written right after a `K` kicker: the kicker's flight is no longer bent back onto the run (`throwAssist`), so it carries straight on over the trees to a landing deck ds further down the run (len long, default 140, at lat). Land anywhere on that stretch and the skipped run counts (+3000, CORNER CUT); come down off the run, or on the run in the bends short of the deck (past lip + `GAP_HOP` 300 but before ds - `GAP_SHORT` 40), and it is MISSED THE GAP, back to 240 before the kicker. The deck is painted (lemon/ink tape, red chevrons) and the flight shows as red dashes in the air. Bots and rivals ride it as a plain kicker. Use sparingly; keep `c` gates out of the skipped stretch. On a course, tune it so a plain pop at cruising speed makes it and no pop falls short (Matt, 2026-12-15; Glasswing's is `A970` over `br85:110 s90 bl170:110 s90 br85:110`). Tune it with `node test/edges.js`: plain riding must fall short |
| `c` | checkpoint gate (a split) |
| `x` | crowd here |

## Patterns that work

- **A fork:** `w300 s100 Pchev@-30:-1 Pchev@30:1 s150 i2700@0:50 ...` widens, marks both lines with
  chevron boards, then splits with a tree island. Put features at ± the lane's lat inside it.
- **A secret lane:** `S1900@-280:38 ... R260@-280^b ... K1@-280` with features at the lane's lat.
- **A berm chicane:** `bl35:600 s100 ... br35:600 s250 ...`; off-camber with a negative bank.
- **A crevasse with a snow bridge:** `X45@-300,-28 X45@28,300` leaves the middle 56 units rideable.
- **A partial cliff:** `D40@-200,15` on a 220-wide run: huck the left two-thirds, or ride the ramp on the right.
- **A spiral with an overpass:** see Gotchas; the turn and the straight after it pass under the entry.
- **Big air finale:** `K4 s260 X110 s1000`: a mega kicker straight over a crevasse.

## Rail exits

A lemon line never ends in a crash. A rider who does nothing after leaving a rail must have 1.25 s (time to see and dodge)
before anything solid or any hole. `node test/exits.js` checks every rail. If one fails, bend the rail's last lats toward
open snow or move the thing. For dressing a room scatters by itself: `def.nudge: [[s, lat, by]]` slides the nearest solid
sideways, and a log yard's `logs.skip: [[ds, lat]]` leaves a log out. On a rail, put a bar about 70 past a gap's start (one
hop clears both) or well past the landing, not in between.

## Gotchas

- `H<len>` doesn't move `s` forward. Follow it with `s<len>` or the next tokens land inside the pipe.
- No leading `c`: a checkpoint at the start gives a 2 s first split. First split should be 13–20 s in.
- A turn's length is `deg × π/180 × r`, and the meander quiet zones are computed from a pre-pass
  that only counts `s`, `l`/`r` and banked turns.
- The line **may** cross itself: every crossing becomes an overpass (see [terrain.md](terrain.md#overpasses-self-crossings)).
  A 360° spiral: `g0.4 b30r135:420 b36r135:420 s700 r90:380` after a clean entry straight of ~1000 units
  (Glasswing). Crossings under 30° throw. Keep kickers and rails off ~600 units of the upper stretch
  before the crossing and ~400 after it (the deck's ramp and roll), and off the lower stretch within ~200.
- Kickers sort at −40 against trees; check by eye if you put one in a forest.
- After changing a script, run `node test/bots.js` (times, bails, rails hit, beat gaps) and
  `node test/terrain.js`. Pacing targets are in [beat_findings.md](beat_findings.md#rules-for-powderline).
