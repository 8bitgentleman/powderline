# Course method: how to make a run feel hand-crafted

Counting got us the right pacing (see [beat_analysis.md](beat_analysis.md)) and the courses still feel
sparse and generic. This page is about **composition**: what the reference courses do with their space,
and a method that forces a course to be *about* something before a single kicker is placed.
Use it with the template in [courses/TEMPLATE.md](courses/TEMPLATE.md) and the tools at the end.

Sources: the On Tour, Tricky and Snocross digests and top-down renders in the beat-strip folder (read the
zone lists and "seen from above" notes, then the renders). Ideas only: never copy a layout, name or look.

## What the reference courses do (and ours don't)

1. **A course is a string of rooms, not one biome.** Every reference run changes setting 5–9 times:
   forest, then a frozen river, then a pump-house wood, then ponds, then a dam, then a spillway, then the
   finish stands. A room lasts 10–40 s. Ours use one scenery generator from top to bottom (the same
   spruce mix, same density, same poles), so every minute looks like every other minute.
2. **Each course has a spine: one story you could tell in a sentence.** "Follow the water down from the
   reservoir through the dam." "A town at night." "A construction site taken over by a race." The rooms
   are chapters of that story and the props are its evidence. Our props are good, but they are scattered
   by gameplay need, so they don't add up to a story.
3. **A motif recurs and escalates.** One recognisable object or material threads the run (a line of tubes,
   a creek that crosses the line again and again, a bobsled chute running alongside) and its last
   appearance is the biggest. That is what a player remembers as the course's identity.
4. **Width breathes.** Necks (gullies, gates, tunnels, chutes) open into bowls and basins three to five
   times wider. Transitions between rooms happen at a neck or a threshold (bridge, gate, tunnel, drop).
   Ours vary from 200 to 380 u, which on screen looks constant.
5. **Scenery is placed in shapes, not sprinkled.** Trees come in clumps, hedgerows that make lanes, and
   walls that bound a room; rocks come as one big outcrop next to the line; man-made things come as
   vignettes of 3–8 related pieces (pump hut + pipes + tank; snowcats + helipad + fuel drums). Open
   bowls are deliberately empty and read as rests. Ours is uniform noise at ~18–70% density.
6. **Landmarks are ridden through, past or under, at close range:** a dam you go through, a bridge you
   go under, an ice cave, a stadium. Each course has 2–4 moments a player would name.
7. **Phrases.** Features sit in sequences with a build (narrowing, signs, a run-in), a payoff (the big
   air, the long rail, the landmark) and a release (open snow, a view, a slower bend). The rests in our
   pacing rules are the releases; they need something to look at.
8. **The ground itself changes:** ice sheets, frozen creeks crossing the line, boardwalks, roads, rock
   bands, groomed corduroy beside rough snow. It costs no gameplay and changes the look completely.
9. **Arenas punctuate:** start, a mid-course stand or crowd, and a finish with its own setting.

## What our camera changes

Measured with `node tools/course-frames.js` (pro bot, a frame every 0.5 s):

| | First Tracks | Glasswing | Couloir |
|---|---:|---:|---:|
| Portrait: piste covers the frame | 100% | 99% | 94% |
| Portrait: frames with no scenery at all | 27% | 42% | 43% |
| Portrait: longest run of bare frames | 4.5 s | 9 s | 10 s |
| Landscape: bare frames | 7% | 8% | 9% |

On a phone held upright the view is about 236 × 506 units and the piste is 220–380 wide, so **the piste
is the whole picture**. Everything we put "beside the course" is invisible in portrait, and the look-ahead
is about 350 u, roughly 1.2 s. So:

- **Identity has to live on the piste**: the ground's colour and texture, things in the run (clumps, rocks,
  islands, structures to ride round), things overhead (banners, cables, bridges, light strings, chairs).
- **Necks are the only way to show edges.** Narrow a room below ~220 u and its walls come into frame:
  tree walls, rock walls, log stacks, lit fences. That makes width variation an art tool, not only pacing.
- **Sightlines are short**, so a landmark must announce itself in other ways: a threshold you see 1 s
  ahead (an arch, a gate of fins, a banner), a companion that runs alongside for 10 s+, the run strip
  (show the next landmark), the announcer, and a camera that pulls back in big rooms and on big airs.

## The method

Do these in order. Steps 1–5 are a design doc; only step 6 touches the script.

1. **Story sentence and motif.** One sentence a player could repeat. One motif that appears in at least
   three rooms and peaks near the end. One palette (ground, shadow, accent, light) that differs from the
   other courses at a glance, and how it shifts down the run.
2. **Rooms.** Cut the run into 6–9 rooms of 8–30 s. For each, pick: a name, **ground** (corduroy, powder,
   ice, sastrugi, creek, boardwalk...), **edge** (tree wall, rock wall, cornice, fence, log stacks, lights,
   open), **width** (neck, normal, bowl), **density** (0 empty to 3 packed), a **kit** of 4–8 props and
   dressing pieces, and a **light** or tint. Neighbouring rooms must differ in at least two of ground,
   edge, width and kit. Put each room boundary at a threshold.
3. **Phrases.** Give every room one job: build, payoff or release (a long room can hold one full phrase).
   Every payoff is followed by a release within 10 s. Rests (7 s+ with no beat) are releases with
   something to look at, never empty snow.
4. **Signature moments.** Three per course: one in the first third, one in the middle, the finale. Each is
   landmark + feature + framing (how the player sees it coming), with a name of 2–4 words. If you can't
   name it, it isn't one.
5. **Vignettes.** For each room, sketch 2–4 vignettes: small authored arrangements of 3–8 pieces that tell
   the story (the snowmaking crew: tank, pipe run, two guns blowing, a parked snowmobile). Only fill
   (clumps, single trees, rocks) is random, and it is clumped, not uniform.
6. **Script it.** Write the features into the rooms (the pacing rules in
   [beat_findings.md](beat_findings.md) still hold), then the room and vignette layer, then run the checks.

## Rooms must change how you ride

Matt's test (2026-12-11): a new material on the edges is not a room. **Strip the art: does the room still
ride differently from its neighbours?** If not, it is a reskin. The log yard passes, because it changes
your lines; glass wings standing beside the run do not, until they become faces you can wallride.

Give every room one **play rule** from this menu (written as `play: {rule, what}` in the plan):

| rule | what changes | examples |
|---|---|---|
| route | two or three lines with different risk and reward that split and rejoin | box line vs jump line; roof, floor and flume lines through the log yard |
| surface | grip and speed change, so carving and line choice change | powder drag, sheet ice, ruts, groomed vs rough halves |
| jib | a field of rideables dense enough that you chain them | log-yard trick park, a flume, rails off a crib deck |
| architecture | built things you ride on, not around: walls, roofs, bridges | wing wallrides, shed roofs, a log bridge over the floor line |
| levels | the room has a high and a low layer, with drops between | village rooftops vs streets, terraced log decks |
| mover | something with timing: a groomer, a conveyor, a swinging crane | the groomer's rising blade kicker |
| visibility | you can't see far, so lights and boards tell you where to go | lantern-lit apexes, snow-gun mist |
| commit | a choice you can't take back: a gap, a creek, a cliff or the ride-around | creek jumps, spiral, icefall |
| gates | slalom or hype gates that reward a precise line | gates that fill hype |
| overhead | something to grab or grind above the run | a low lift cable |
| risk | a fast line that can give way | a collapsing cornice |

Each room's "what" says, in one or two sentences, what the player does differently there. Keep each
rule to two rooms or fewer per course, and make the motif rideable at least once.

## Checklist

A course is ready to show when every box is ticked.

- [ ] Story sentence, motif and palette written; palette differs from the other two courses at a glance.
- [ ] 6–9 rooms, each 8–30 s; neighbours differ in two or more of ground, edge, width, kit.
- [ ] Every room has a play rule that differs from its neighbours; no rule used more than twice; the motif is rideable at least once.
- [ ] Strip-the-art test: described with no art words, each room still rides differently.
- [ ] Every room boundary is a threshold (neck, gate, bridge, drop, banner, change of ground).
- [ ] Width ratio widest:narrowest ≥ 2 (from the script), at least two necks below 220 u.
- [ ] Motif appears in 3+ rooms and peaks in the last third.
- [ ] Three named signature moments: first third, middle, finale; each has a framing that shows it coming.
- [ ] Every payoff has a release within 10 s; every rest has something to look at.
- [ ] Each room has 2+ vignettes; no prop sits alone without a reason.
- [ ] Frame test (portrait): ≤ 10% bare frames, no bare run over 2 s, except a room marked "empty on purpose".
- [ ] Pacing still passes `node test/bots.js`, and `node tools/beat-ours.js` stays in the beat_findings ranges.
- [ ] Someone who hasn't seen the doc can name the three moments after one run.

## Engine needs (shared by all three courses)

What the mock-ups fake in `tools/mockup/layer.js` and the rebuild has to make real:

1. **Rooms in the course def**: a `rooms` list (or a `Z<name>` token) giving each stretch its ground
   tint and pattern, off-piste tint, ambient light, night-light colour and spacing, edge type, kit and density.
2. **Ground patterns** in `paintChunk`: corduroy, half-groomed, sastrugi, sheet ice with cracks, glass ice,
   sawdust, plaza paving, race dye lines, and creeks that cross the line.
3. **Edge generators** replacing the uniform forest: tree wall, rock teeth, serac wall, chalet row, log
   stacks, flags and banks, open. Fill is clumped, by room density.
4. **Vignettes**: authored clusters placed by name and lat (a token or a list in the course def).
5. **Light**: coloured night pools per room instead of one white pool every 260 u; per-room ambient for dusk.
6. **Play pieces**: wallride faces (glass wings), building islands the bots plan around, rideable roofs
   and bridges (a second level), movers (conveyor, crane, groomer), a visibility falloff, slalom hype gates,
   a collapsing cornice. The log-yard kit (shed, conveyor, crib, log ramp, log rail, log deck, log bridge,
   crane, truck, chevron board) is prototyped in the mock-up layer.
7. **Models**: glass wing (small, giant), serac, lantern post and string, light gantry, flood mast, neon
   sign, park flag, snowbank. Prototypes are in the mock-up layer.
8. **Telegraphing**: landmark icons on the run strip; optional camera pull-back in bowls and on big airs;
   announcer room calls (new voice lines).

## Tools

- `node tools/course-frames.js` — the frame test above, per course and per checkpoint section.
- `node tools/course-sketch.js [id]` — reads `docs/courses/<id>.plan.json` (rooms, moments, motif,
  palette), lays the rooms over the real course line, draws a strip map to `docs/courses/<id>.svg`, and
  lints the plan against the checklist items it can check.
- `tools/mockup/` — the throwaway in-engine mock-up harness (before/after frames per room); see its README.
- The design docs: [courses/first.md](courses/first.md), [courses/glass.md](courses/glass.md),
  [courses/couloir.md](courses/couloir.md).

## How hard each course is, and the order on the mountain

Going right from First Tracks on the level select runs from easy to hard (Matt, 2026-12-28). Measured on v0.67.0 with
`SKILL=clean RUNS=20 node test/human.js` at `LEVEL=novice`, `decent` and `average` (60 rides a course):

| Order | Course | Label in the menu | Crashes a minute |
|---|---|---|---|
| 1 | First Tracks | Beginner | 0.84 (first because it is the opener) |
| 2 | Lampline | Intermediate | 0.72 |
| 3 | Glasswing Ridge | Intermediate | 0.68 |
| 4 | Pocket Peak | Advanced | 0.88 |
| 5 | Hoodoo | Advanced | 0.88 |
| 6 | Neon Couloir | Expert | 0.87 |
| 7 | Ice Coast | Expert (was Intermediate, Matt 2026-12-28) | 2.06 |
| 8 | Lantern Rampart | Expert | 2.68 |
| 9 | Winter Capital | Expert | 2.50 |
| 10 | Rime Temple | Expert | 3.21 |

Near ties are settled by `test/stuck.js` (plain riders on phone controls: Lampline 2.4 crashes a ride and Glasswing 4.9,
Lantern 7.7 and Capital 13.1), then the label. Pocket, Hoodoo and Couloir are level; Pocket is not beside Couloir because
Couloir's neon sign would stand in front of Pocket's start. To move a course, change its `th` in `MTN_SPOT`
(`src/77_mtn.js`), rerun `node tools/mountain.js`, and look at it and both neighbours.
