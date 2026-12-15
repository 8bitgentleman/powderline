# Generated courses (prototype, lab only)

Matt (2026-12-15): could new courses be generated and stay as fun as the hand-made ones, using the beat strips as
templates? This is the prototype. It is a lab course (`index.html#lab=gen`), not on the course list, not published.

## Forge mode (the default since 2026-12-15)

Matt played the first version: "you really just took existing rooms and jumbled them up... we need to be creating new
rooms by smashing together rules and elements from different rooms." So now every room is forged new
(`src/49_gen_forge.js`):

- **Elements** (`FORGE_EL`): the hand-built rooms taken apart into 2-4 s stretches of play: curved gold rails, braided
  box rails, wood rails, kinks, kickers (snow or timber), wind lips behind tors, bridged crevasses, inflatables, spoil
  mounds, log decks with a grind, tor pairs, rollers, quarter-pipe walls, a half-pipe, berm chicanes (some off-camber),
  fences, deadfall and snowpipes.
- **Rules** (`FORGE_RULES`): Rail Braid, Crevasse Field, Rock Garden, Spoil Pump, Chicane, Split Lanes, Wall Run, Cliff
  Shelf, Jib Yard. Each is an element palette plus shape modifiers (ice, powder, neck, bowl, staggered gorge benches,
  a ledge, meander, lane split).
- **A room = two rules smashed together:** their elements interleaved, their modifiers merged (clashes resolved: a
  bowl beats a neck at random, lanes drop the neck). With Split Lanes each lane gets its own discipline from a
  different rule. Payoff rooms build to a big moment (K3 over a crevasse, a mega air, a partial-cliff huck); release
  rooms space a few elements with open snow; start and finish add stands, a crowd and the finale.
- **Material** (`FORGE_MAT`: Pines, Crags, Seracs, Spoil Works, Park, Timber Yard, Glass) is drawn apart from the
  rules (two thirds from the rule's home, a third anywhere), with its own doorway model and, at night, its own lamp.
- **Course rules:** never the same primary rule or material twice in a row, never one recipe twice, no rule in more
  than three rooms, lanes in at most two.
- **Canyon Run** (Matt, 2026-12-15, on the first forge sheet: "the twisty jagged canyon runs... are hard and fun!"):
  its own rule, picked 2.5x as often, in up to four rooms; any room without lanes or a ledge becomes a canyon a third
  of the time; every gorge now snakes (the snow between elements is a bend, some banked) between tall staggered
  benches (amp 50-80, height 130-170, ice walls in icy rooms). Default lab course: dawn 17, six canyon rooms of nine.
  Sheet: project files gen/forge_dawn17_canyons.png.
- The first version is still there: `#lab=gen&gmode=shuffle`, `--mode shuffle`.

First forge search: 180 courses, all 180 finished by the pro bot; best scores 0.4-0.6 (as good as the hand-made
courses on pacing). Runs are shorter (86-112 s). Default lab course: dawn 14 (`#lab=gen`), both bots clean with
scenery. Sheet: project files gen/forge_dawn14_rooms.png.

## How the shuffle version works

`src/49_gen.js` strings **hand-built rooms** together. Nothing is made from noise:

1. **Room library.** First Tracks, Glasswing and Couloir are cut at their `Z<name>` marks: 25 rooms. A room keeps its
   script tokens and its `def.rooms` entry (ground, edge, kit, lamps, village, wing ramps...), which are all placed
   by `ds` from the room's start, so it moves to a new course unchanged. Its entry width, grade, surface and meander
   are recorded and set again where it lands. Pocket Peak is left out (its rooms lean on course-wide hooks: plaza,
   lifts, sky gondola).
2. **Measured phrases.** `node tools/gen-course.js --profile` rides each source course with the pro bot and writes
   `GEN_PROFILE`: per room its run time, beats per 10 s, longest quiet, longest air, holes. From that a room is a
   **payoff** (1.6 s+ air or a hole), a **release** (6 s+ quiet, under 3.2 beats per 10 s) or a **build**. First and
   last rooms are **start** and **finish**.
3. **Rhythm templates** (`GEN_TEMPLATES`), read off the reference strips: A = Tricky-style late rest and late climax,
   B = On Tour-style big moment early then a rest, C = even alternation with a mid-run showpiece. Grammar: no room
   twice, never two rooms from the same course in a row, never two payoffs back to back.
4. **Seams.** Between rooms: a short neck that eases to the next room's width, grade and surface, a plain arc that
   swings the line back toward the fall line (so the rooms' own turns never add up into a loop), and a checkpoint
   every second seam.
5. **Theme** (`GEN_THEMES`: dawn / dusk / night): time of day, ambient light and which courses to draw rooms from
   first. A room borrowed from another time of day takes the theme's ambient; at night a room without lamps gets
   lampposts.

## The quality gate

`node tools/gen-course.js --search 60` makes 60 seeds per theme, rides each with the pro bot and scores it (lower is
better): distance outside the reference bands (beats per 10 s, p90 gap, longest quiet, rests, biggest-air position,
last-quarter share, rail runs, berms, run time), distance of its beat-density curve from the closest reference course
(the **exemplar**), and bails. Courses that overlap themselves or that the pro bot can't finish are thrown out.
Results: [search.md](search.md). `--show <seed> <theme>` prints one course; `--strip <seed> <theme> out.svg` draws its
beat strip against First Tracks, Couloir and its exemplar.

Shoot one: `node tools/pl.js shoot gen:night:36 --room couloir_lantern`. Map: `node tools/course-map.js --lab gen`.
In the game: `#lab=gen` (seed 36, night) or `#lab=gen&gseed=25&theme=dusk`.

## What the first search showed (2026-12-15)

- 180 courses, 178 rideable. Seam arcs took overlaps from 16 of 30 to none.
- Almost every generated course lands **inside the reference bands**: scores 0.4–1.1, against First Tracks 1.9,
  Couloir 1.1 and Glasswing 0.5. Because each room is already paced, pacing is the easy part, and the score barely
  separates good from bad courses. It can't see identity or flow between rooms.
- What it can't do yet: a story or motif across rooms (each room's identity belongs to its source course), moments
  that set each other up, and new rooms. The finale is always one of three finishes.
