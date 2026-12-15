# Generated courses (prototype, lab only)

Matt (2026-12-15): could new courses be generated and stay as fun as the hand-made ones, using the beat strips as
templates? This is the prototype. It is a lab course (`index.html#lab=gen`), not on the course list, not published.

## How it works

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
