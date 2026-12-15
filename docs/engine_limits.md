# Engine limits: where the edges are, and what courses live there

A read of `src/` (main `9155530`, v0.46.0) for the things the engine assumes without saying so. Each limit has the
code that sets it, how cheap it is to push, and room ideas that would sit right at that edge. Every idea is meant
to change how you ride, not just how a room looks (Matt's rule), and all of it stays voxel / pixel art.

Probes were real: course scripts run through the headless bots (`test/_load.js`) and shot with
`node tools/pl.js shoot first --script '...'`. Nothing in `src/` was changed.

![Four probes](img/limits/probes_sheet.jpg)
*Left to right: (1) a 900-unit uphill (`g-0.12`) looks exactly like a downhill; (5) hairpin arms 120 apart, and you
can't jump the gap; (4) a crossing inside a bend breaks the paint (the blue wedges); (7) a `w1400` bowl on a phone is
blank snow.*

## The one big assumption

Everything is **one centre line**. A course is a turtle walk sampled every 4 units, and the whole world is addressed
as `(s, lat)`: distance down that line and offset across it. Gravity, the camera, the painted terrain height,
rails, islands, secret lanes, bots, rivals and race order all read it. Almost every limit below is that one choice
seen from a different side. The line is not going away, but most of these edges can be pushed without touching it.

## Ranked list

Ranked by how much new play the edge opens, divided by what it costs. **Cheap** = a token or a render pass, days at
most. **Medium** = new sim code in `50_sim` / `51_bots` plus bot support. **Expensive** = changes how `s` or the
ground works.

### 1. Gravity follows the line, not the ground. Uphill works, but you can't see it. *Cheap*

- `50_sim.js:105`: `g = PH.fall * C.gr[i]` pushes along the centre line's tangent. The base slope is never height:
  `C.gz` only holds local bumps (drops, pipes, mounds), so the painted ground is flat however steep the grade.
- The DSL says `g` is 0.05 to 0.6, but nothing enforces it. Probe: `g-0.08` for 900 units bleeds a 317 u/s rider down
  to the 70 u/s skate speed and the bots finish (17.7 s vs 8.3 s flat out). `g-0.3` stalls them (DNF). `g0` works.
- On screen an uphill looks identical to a downhill (probe 1). Steepness only shows as speed.
- **Push:** allow `g` down to about −0.15 in the doc, paint grade into the snow (darker/denser seams on climbs,
  `58_cues.js` already paints across the fall line), teach the bots to tuck and boost into a climb.
- **Rooms here:**
  - *Compression bowl:* the run dips into a basin and climbs out. Carry speed in or crawl out; boost and hype become
    the fuel. A rail on the far wall you only reach at full speed.
  - *Cat track traverse:* a long flat ledge between two faces. Pumping rollers (`o`) and grinding keep you moving,
    so tricks earn time instead of costing it.
  - *Pump track:* short up/down waves where ollie timing on each crest is the speed.

### 2. A surface covers the whole width, and there are only three. *Cheap*

- `40_course.js`: `t:pack|pow|ice` sets `sf` per sample, edge to edge. `SURF` has pack, pow, ice (+ deep, off-piste
  only). Room `lanes` (`47_rooms.js:319`) can make one lane fast, which is the only per-lane surface.
- **Push:** a lateral surface span (`t:ice@-80,20`), plus one or two new surfaces in `SURF` (grip, drag, groove,
  sound). All of it already flows through `r.surf` into FX and audio.
- **Rooms here:**
  - *Braid:* three side-by-side lanes of ice, pack and powder. Ice is fastest but the rails on it are hard to hold a
    line for; powder is slow but has the kickers. Pick per lap of the room, the line changes every ride.
  - *Spring slush:* a sticky, slow surface with meltwater ice ribbons through it. Find the ribbons.
  - *Wind-scoured crust:* ice patches scattered in powder, so grip changes mid-carve.

### 3. Light and weather are set per room, visibility never drops. *Cheap*

- `TOD` palettes per course, room `amb`/`light` walks (`47_rooms.js`), `drawWeather(ctx, tod.snow)` with a fixed
  amount per time of day. Nothing ever hides the run ahead.
- **Push:** a room option for snowfall amount and a whiteout veil (render only, deterministic sim untouched). The
  painted cues, poles and chevron boards are already the language for "where to go".
- **Rooms here:**
  - *Whiteout:* the run fades to near white, and you ride by the poles, chevron boards and the lights of the lift line.
    Learn-it-once courses, where memory beats reflexes. The feel pass's edge tells (`drawTells`) become the lifeline.
  - *Night with only your headlamp:* a cone of light ahead of Kiko in an unlit room (the light layer exists).

### 4. Self-crossings: two levels, fixed height, straight sections only. *Cheap to use, medium to widen*

- `findCrossings` (`40_course.js:267`) turns every crossing into an overpass: the earlier stretch rises
  `BRIDGE_H` = 36, crossings must be 30°+ and 1200+ samples apart. It already handles several in one course.
- Probe 4: a 400° spiral that crosses inside a bend paints broken blue wedges and a deck that bends with the turn.
  Course DSL gotchas already say to keep crossings on straights; this is what happens if you don't.
- Under the deck is open (no shadow, no collision from below).
- **Push:** use what works now (figure-eights and knots with straight crossings). Fix deck shadows. Then let a
  crossing pick its height so one stretch can pass over two others.
- **Rooms here:**
  - *Interchange:* a knot where the run passes over and under itself three times. Each pass shows you the run you
    will ride in a few seconds, so the room previews itself (and rivals appear above and below you).
  - *Tunnel run:* the lower stretch rides under a long deck lined with lights, a covered section on purpose.

### 5. You can't leave your stretch of the run. *Medium*

- `airFence` (`50_sim.js:347`): in the air you are held `AIR_EDGE` = 14 past the piste edge.
- `locate` (`40_course.js:387`) searches ±50 samples, falls back to ±120 (480 units of `s`). Landing on a stretch
  further on is "off course". Probe 5: hairpin arms 120 units apart, and no jump crosses that gap.
- **Push:** a "gap" feature that names a landing stretch: the fence opens over the gap, `locate` is allowed to jump to
  the named `s`, the run counts the skipped `s`, rivals' route map learns it. Respawn already handles `s` jumps.
- **Rooms here:**
  - *Switchback gap:* a K3 at a hairpin sends you across the inside to the arm below. Miss and you land in the trees.
    Real risk for real time, and the rivals take it too when their skill allows.
  - *Drop-in from a deck:* from an overpass, jump down onto the stretch below (pairs with 4).

### 6. Nothing you can ride moves. *Medium*

- Movers (`W.movers`, the groomer) are solid cabs; lift lines and trams (`W.lifts`) have no collision or hit you.
  `:belt` rails are drawn as conveyors but are static rails. Rails are baked once (`bakeRail`).
- Movers already run on run time, so the sim stays deterministic. What's missing is a rail or deck whose position
  is a function of time, and the grind and bot code that reads it.
- **Rooms here:**
  - *Live mill:* the Mill Row belt actually carries you, at its own speed, toward the saw shed: jump off at the right
    log deck.
  - *Train roofs:* grind along a moving ore train's roof as it crosses the run; timing the hop on is the whole room.
  - *Ride the chairlift cable:* a cable grind that swings with the chairs passing on it.

### 7. A phone sees ~236 units of width; past the line is scenery. *Medium (mostly design)*

- Portrait view is about 236 × 509 world units. Out of bounds: deep snow past `hw+24`, OFF COURSE after
  `OOB_T` 2.5 s past `hw+60`, an instant bail past `hw+420` (`50_sim`). Painting past ~300 from the line needs
  `def.wide`.
- Very wide runs work in the sim (`w1200`, `w1400` ran fine), but on a phone they are blank (probe 7). The memory
  note "identity must live on the piste" is the same edge.
- **Push:** dense in-run landmarks every ~200 units across the width; a freeride room type where gates or flags are
  the checkpoints and the minimap/HUD strip shows the next one.
- **Rooms here:**
  - *Open bowl:* 1200 wide, no defined line, a spray of rock islands, wind lips and tors; you pick the line between
    flagged gates in a set order (gates in any order would need 13).
  - *Glacier field:* crevasse slots and snow bridges scattered across a 900-wide plain, navigation as the challenge.

### 8. Rails are an offset from the line. *Medium*

- `R` rails are `lat(s)` Catmull-Rom splines (`bakeRail`): lats clamped to `hw−10`, minimum radius 60. A rail can't go
  back up the slope, loop, cross the run steeply, or leave the piste.
- **Push:** a world-space rail (a polyline in x, y, z) for props and rooms; `stepGrind` already follows a spline, the
  bot plan (`botRailPlan`) is the work.
- **Rooms here:** a rail across the fall line from edge to edge (a traverse grind over a gully); a spiral rail down
  a tower; a rail that goes out over the void past a ledge (`E`) and back.

### 9. Walls either curve you (pipes) or push you (gorges). *Medium*

- `H`/`Q`/berms are slopes you ride; `G` gorge walls and tors shove you back or bail you (`reliefHit`). No wallride
  on a vertical face. Matt already asked for the glass wings to be wallride faces.
- **Push:** a wallride state: touch a tall face at speed with the board up the wall, hold for a beat, launch off.
- **Rooms here:** a slot canyon with `G` walls both sides where wallrides are the fast line; ice-wing faces in
  Glasswing that finally change play.

### 10. The camera looks down the line, at one pitch. *Medium*

- `updateCam` (`60_render.js:35`): heading = the line 160 ahead, fixed oblique pitch (`SQ` 0.72), look-ahead only.
  The painted terrain is lifted "back down the run" (`liftedSource`), so lifted ground only works with a camera that
  faces down the line. A hairpin spins the whole world 180°. Gorge walls show a sliver in portrait (memory note).
- **Push:** render-only pullbacks (zoom out over a big air, then back), a held heading through a short hairpin so
  it reads as a turn and not a spin.
- **Rooms here:** a cliff-huck where the camera pulls out to show the drop and the landing; a "switchback stack"
  where the camera holds and you see two arms below you.

### 11. The ground is painted once. *Expensive*

- `paintChunk` / the paint worker bake the snow per course from the def; only overlays change (grooves, FX). Holes,
  cracks and drifts can't appear or move during a run.
- **Rooms here:** a frozen lake whose cracks spread as the clock runs; an avalanche sluff that buries one lane after a
  set time; a groomer that leaves corduroy behind it.

### 12. The ground is a heightfield. *Expensive*

- One height per `(s, lat)`. Overhangs exist only as special cases: the cave roof (`63_cave.js`) and the overpass deck.
  Heights above 24 are squashed ×0.55 on screen (`zLift`), so tall terrain reads shorter than it is.
- **Rooms here:** an ice arch you ride under and then over; a cornice lip you ride along the top of, with the run
  below visible through a gap.

### 13. One start, one finish, progress is `s`. *Expensive*

- `stepRun` and `raceOrder` (`52_rivals.js:341`) rank by `rider.s`; splits are `c` gates in order. There are no laps,
  no loops back to the top, no checkpoints you can take in any order.
- **Rooms or modes here:** a short loop course for a lap race (a lift carries you back up); a score-attack park where
  gates are optional and the time limit is the clock.

## Not limits (checked, already possible)

- Indoors: the ice cave (`63_cave.js`) has a roof, skylights and arches.
- Very wide or very narrow runs: `w1400` and `w40` both run cleanly in the sim.
- Hairpins tighter than the piste: `r180:160` on a 240-wide run works (probe 5).
- Several crossings in one course: they all become overpasses, as long as each is on a straight.

## If we pick one

1, 2 and 3 are each a few days and open whole new room types (momentum rooms, surface choice, memory rooms).
5 (switchback gaps) is the best medium one: it adds real shortcuts, which SSX-style racing lives on, and the
rivals get a new decision.
