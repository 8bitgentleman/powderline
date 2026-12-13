# Powderline — handoff

The living status page: what's live, what's waiting, what's next, and what Matt said. How the game
works is in [CLAUDE.md](CLAUDE.md) and [docs/](docs/). Keep this page short: when a pass is done,
record the outcome here in a few lines and put the how-it-works detail in the matching doc.

## Status (2026-12-12)

- **Live artifact:** **v0.12.2**, artifact version `1797132001-583e` (2026-12-12, built from commit `25472bd`): ground painted on a second thread, on top of v0.12.1's stutter fix and v0.12.0, the small
  mountain top to bottom (dev lab only: hold the title logo for a second, then **Dev lab**), curved gold rails on the three
  courses, rails drawn over holes, exits that don't throw you off the run. Known: pro bot clips a
  Glasswing serac (s 11602), a timber stump (s 21250) and a Mill Row shed (s 35881) with the world on; kept
  (never cut content for bot crashes). Ask Matt before each publish.
- **Versions** (game version shown bottom-right on title and pause; see docs/publishing.md):
  | Game | Artifact version | Commit | What |
  |---|---|---|---|
  | v0.12.2 | `1797132001-583e` | `25472bd` | ground painted on a second thread, sharp sooner after a start |
  | v0.12.1 | `1797130602-5d17` | `b199943` | stutter fix: ground painted a few ms a frame |
  | v0.12.0 | `1797114808-1cda` | `8b040bb` | small mountain whole run (dev lab), curved gold rails at pitfalls, rails drawn over holes, safer rail and kicker exits |
  | v0.11.0 | `1797055344-f59f` | `2ea0325` | Couloir Ore Line + Mill Row, Glass Caves, inspo/backlog props + terrain placed, wind lips, chimney smoke, dev lab |
  | v0.10.0 | `1797039224-6e9a` | `3e9e813` | all courses rebuilt as play rooms: First Tracks village maze + rooftop line, Couloir play rooms, stilt house |
  | v0.9.1 | `1797027202-dc66` | `1496e43` | Couloir lights, First Tracks rooms + resort props, ride-under props, lifts, playtest-3 fixes |
  | v0.9.0 | `1797018454-4803` | `cc5e43d` | controllers, playtest-2 fixes, terrain gaps + bridge jib, Glasswing rooms |
  | v0.8.0 | `1797005071-cad2` | `a65eae5` | HUD director pass, rail fixes, versioning |
  | (unversioned) | `1797002397-fd56` | `f1b2c7d` | touch controls, haptics, rewind, run strip, terrain pass, course pass A-F |
  | (unversioned) | `1796998217-1f27` and earlier | | see notes below |
- **Bots** (pro): about 91 / 105 / 134 s on First Tracks / Glasswing / Couloir, 0 bails with or
  without scenery. After the beat-analysis pass (docs/beat_analysis.md): 3.2 / 3.3 / 3.7 beats per
  10 s, two or three rests of 7–12 s each, a mid-course big air, and a rewarded side line per course.
- **Not yet played by hand** since the first playtest: nearly everything after it. Matt's next
  playtest is the main open item.

## Finish corral and wires fix (2026-12-13, on main, unpublished)
Playtest: after the line the rider slid on into undrawn snow behind the results; riding under Neon Couloir's wires always SMACKED.
- Wires: hanging pieces sit at bare terrain height but the wires hang over roller o9, so the lowest wire was 15 above the crest (rider 20). OB_HANG checks now add C.rz at the rider (50_sim collide, 52_rivals low-ahead). Ollies under them still clip. `node test/wires.js`.
- Finish corral: courses run FINISH_OUT (700) past the script's end and flatten just past the line (40_course); finishS, times and medals unchanged. Past the line `finishInput` (50_sim) carves into a hockey stop, 90-470 past the line; finished rivals do the same. Checkered arch (no collision), net fences, fans, corduroy (45_world finishCorral, 60_render). Corral uses its own RNG; world layout before it checked identical. `node test/finish.js`.
- Gate poles stand at the wider edge where a room widens (bf07d83): a rival looped forever into the Couloir mine gate pole once the wires stopped hitting it.
- Open (rivals thread): Dot can loop REWIND into trees at Couloir s27400-27600 (1 DNF in 12 races; was a near-DNF before too).
- Images: project files finish/finish_before_after.png, finish/wires_before_after.png.

## Rewind when stuck (2026-12-12, on main, unpublished)

No headway for 2 s shows STUCK? and how to rewind; at 5 s it rewinds for you. Q or Backspace, View/Select on a
pad and the touch button do it on demand ([docs/controls.md](docs/controls.md)). Next: Matt tries it on a phone.

## CPU rivals and Race mode (2026-12-12, on main, unpublished)

Matt asked for excellent CPU rivals with many branching paths (design approved). Five rivals (Pip, Bram,
Sela, Moz, Dot) race you from a grid; each decides every fork (rails, kickers, rooftop line, island sides,
secret lanes, side streets, room lanes) once per race from its tastes and a seeded roll, so lines change
every race. Race is the default mode; Time trial keeps the ghost. Settings: rival level (Chill/Pro/Legend)
and light catch-up. How it works: [docs/rivals.md](docs/rivals.md). Screens: project files `rivals/`.
Next: Matt plays a race; tune per course (`node test/rivals.js`), announcer lines for passes (new clips).

## Where things are

| What | Where |
|---|---|
| Artifact (private) | https://claude.ai/artifact/HSMpUiV2h4aKV8FocjXYw7 · slug `851ca489-27b6-45cf-9262-44a6a712bf4e` · live `1797132001-583e` (v0.12.2). Publish steps: [docs/publishing.md](docs/publishing.md) (ask Matt) |
| Source | `vendor/` (engine from Dustline), `src/` (the game), `src/shell.html`; `./build.sh` → `index.html` |
| Contact sheets and renders | project files: `props/`, `terrain/`, `cues/` |
| Beat-strip source (pacing only) | `/Users/mtvogel/Downloads/claude_scratch/tricky_mods/authoring/tools/beat/beat_strip.md` (read its "Where to look" header; never load `beat_strip.json`/`.html` whole). Copy no layouts |
| Mobile controls research | Claude Doc https://claude.ai/artifact/8wjt5w6tzMXmBzZeNSbrDo |

## Small mountain: the whole run at the plaza's pace, waiting on Matt (2026-12-12)

**Stutter fixed, published in v0.12.1** (Pocket Peak and, less badly, the three main courses). v0.12.0 painted whole
ground patches inside a frame (frames of 52 to 75 ms); they are now painted ahead in 3 ms slices (`paintAhead`, 60_render).
The dev overlay canvas is only there while it shows something. Longest frame now 10 ms on Matt's Mac; no phone tried yet.

**Ground painted on a second thread, published in v0.12.2** (`src/64_paint_worker.js`). Same pixels, same
10 ms longest frame on Matt's Mac, but the ground is sharp sooner after a start (Pocket Peak 1.2 s to 0.6 s) and with painting
made 3x slower there are still no slow frames. If the worker fails, `paintAhead` takes over. No phone tried.

Built in five phases ([plan and section table](docs/courses/mountain/README.md)), lab only, published in v0.12.0. Phases 1 to 3 settled the
plaza (`index.html#lab=plaza5`). Phase 4 laid out the other six sections again at its pace and stitched them round it:
`index.html#lab=mountain`, `src/48_mountain_run.js`. Checked by bots, `node test/mountain.js` and screenshots at phone and desktop
size; nobody has ridden it by hand.

**Next: Matt rides the whole run and settles the line and length.** Then phase 5: each section's own models (the start and finish
gates first), the lift pylon and gondola (modelled, not placed), the purple trestle's boost collectable, medal times.

Two drawing fixes came with the first blockout, and both also show on Neon Couloir: a rail that crosses a hole is now drawn over the
hole (it was ridable but invisible, also at Couloir s 21532), and the ramp round a partial cliff shades softly
instead of as a flat blue slab (Couloir s 39396). Bot times on all three courses are unchanged.

## Hand-crafted courses: split into three threads (2026-12-12)

The "make courses feel hand-crafted" thread finished Matt's v0.10.0 follow-ups up to here and split the rest
three ways. All unpublished (last publish v0.10.0, `3e9e813`). Method: docs/course_method.md; tools:
docs/tools.md (`node tools/pl.js audit|shoot|shots|mockcmp`). Matt's rules apply: never cut content because
bots crash; a mocked feature is done only with mock and game side by side.

**Done (unpublished):** village grown to `identity/village_readable.png` (936b7c1); Glasswing wing slalom +
final wing launch (fab591f); Couloir lantern tree walls + string lights, Trident gantries, per-room scatter
RNG seeded by room name, mill `botLanes` (eec6c20); road and creek run 400/250 into the trees with clearings
(9aec908); Couloir **Ore Line** mine room `Zmine` (f17d702, screens `identity/ore_line.png`); trestle, lift
crossing, power line and truss bridge run off into the trees with clearings (063a0d3, `identity/crossings_all.png`);
First Tracks creek chevrons moved off the pro line (±95). Bots 0 bails on all three courses, respawn 0 failures.

**1. Couloir finish (mine + Mill Row): done 2026-12-12 (unpublished), branch couloir-finish fast-forwarded.**
- Ore Line now has identity on the piste: `Phead` shaft headgear straddling the run at the room's start (legs, crown,
  sheaves overhead, shaft collar in the middle), a field of `U` spoil mounds between the tracks (new terrain token,
  rideable, throws you off fast crests), `Pcarts` ore-cart bridge with a pier mid-run and carts shuttling across.
  Screens: project files `couloir/ore_line_before_after.png`.
- Mill Row: roof line rails are `:belt` conveyors, a `Pgantry` over each flume (one leg in the run, trolley swinging
  logs), `Pshed` red sheds in the run (±55) and beside each flume (±156), denser deadfall. Mock vs game:
  `couloir/mill_mock_vs_game_entry.png`, `couloir/mill_mock_vs_game_lines.png`. Still thinner than the mock: no crib
  log decks or three-high stacks yet, edge sheds read orange rather than dark red, lights warmer than the mock.
- Bots: pro clears every room; the clean bot hits the cart-bridge pier (by design, Matt's rule). Mill scatter keeps
  off lanes ±118 and ±60, and `roomBusy*` now keeps scenery off a crossing rail's middle (`railLatAt`).
- Old notes:
- Ore Line: grindable `oreTrack` rails (room flag sets `q.ore`, dressing in `roomDress`: track pieces every 12,
  trestle bents where >7 high, portals at rail ends), headframe/orebin/carts/spoil via room `objs`. Weak spot:
  at phone zoom the middle reads as rails on plain snow and the headframe only shows wide. Push identity onto
  the piste (cart bridge to ride under, spoil mounds in the run, carts that move?). Matt retired the coaster
  prop in favour of this; the props thread knows.
- Mill Row extras still to do: conveyor belt, gantry crane, more buildings standing in the run (Matt: "crazy limit",
  mock `identity/mill_row_crazy.png`). A woodpile sits on the natural line at mill s33728 (audit "room scenery").
- Gotchas: inserting the mine (+2704) shifted the M9 meander phase and the forest RNG downstream. The gully jump
  now sits under `M0 ... M9:1300` and `Pfin@-15` so it isn't on a bend. Any length change upstream moves
  bends under later jumps: rerun `WORLD=1 node test/bots.js` and `node test/respawn.js`. respawnSpot now uses the
  narrowest hw over the run-up (50_sim.js).

**2. Crossings + audit fixes.**
- Every crossing prop now reaches 300+ past the piste (`pl audit` "Crossing props"); weir stays a forced gate.
  Check the night look of the footbridge path (`prop_footpath`, 36_props_more.js), which is faint.
- Still unplaced (audit): `Premnant`, `Pramp`, `Pskijump`, `Plane`, `Pxing`. Ideas not yet built: Pskijump +
  Plane as First Tracks' finale event (opening-day jump show); `Pramp` in Couloir's mill (timber); `Pxing`
  snow train at grade in the mine room (mining-town railway); `Premnant` on Glasswing. The radio mast is no longer
  flagged on the Couloir line.

**3. New terrain + inspo props.**
- Props thread proposals `Pstairs`, `Pwall`, `Pwrap`, `Pfest`, `Pover`: place once Matt signs off on looks
  (wrap OK; festival flags more irregular, overhang stand must read as a stadium stand: props thread fixing).
- Terrain thread proposals (optional): Couloir Y canyon pair instead of the X60 pair in the icefall, T tors in the
  gully; Glasswing E ledge and :ice tors as a slalom; First Tracks Y pit and T mesas; G gorge walls for corridors.
  Check with `node test/lab.js`; screens `inspo/terrain_in_game.png`; docs/terrain.md.
- Shared-tree rules: commit only your own files/hunks, never stash; 40_course.js and 50_sim.js are edited by
  several threads.

## Inspo terrain and props placed on the courses (2026-12-12, unpublished)

All 18 inspo/backlog props and the Y/E/T/G/J terrain are now on the three courses (`pl audit`: 0 unplaced).
First Tracks: stairs (summit), stone wall + pit + mesas + hoop tunnel + farm (meadow), rope-cone tree (woods),
overhang stand at the race edge (lip on the blue dash, Matt), wrap rail (logger), footbridge (creek), ski jump +
jump lane finale. Glasswing: crest ledge swapping sides with rock+ice outcrops, ice-tor slalom (icefall), remnant,
leaning deadfall, trestle ramp (timber), tram (spill), wrap rail (pipe). Couloir: festival (moved past the tree
island) + buried hamlet (lantern), wires over the roller + level crossing (lift), gorge wall + tors + wrap (gully),
canyon pair with plank bridge + icicle overhang (icefall). Wind lips behind tors and by trees. Sheets in project
files `place/`. Sim: respawn backs up before tors/movers/the stone wall and low hanging edges; `PROPS.botSolids`
lets bots steer round a prop's solid pieces (festival sculptures).
Known: `test/cave.js` pro bot clips a cave ice column (timing shift from upstream placements; clean bot fine);
`test/props_bake.js` misses 63_cave.js (`caveInit`), already so on main. Couloir clean bot clips the mine headframe
collar after a groomer launch (mine thread's room).

## Recent passes

- **Glass Caves** (2026-12-12, branch glass-ice, unpublished): Matt's ice room for Glasswing, after the Spillway. Ride
  into the glacier through one of three torn openings; roof caps air, icicles drop on the fast meltwater lane, skylight
  big air, arch run, out through the window. `src/63_cave.js`, `node test/cave.js`, lab `#lab=ice`, design
  docs/courses/glass_caves.md, screens identity/glass_caves_mock_vs_game.png. Glasswing pro ~128-135 s now.

- **Terrain from Matt's inspo images** (2026-12-12, 5f3c21a + f61536c, unpublished): canyons and pits with real
  depth and plank bridges (`Y`), ledges (`E`), rock and ice tors (`T`), gorge walls (`G`), spindrift plumes. Only on
  the hidden lab course `#lab=terrain` (`src/49_lab.js`, `node test/lab.js`); placements proposed to the course
  thread. See [docs/inspo_terrain.md](docs/inspo_terrain.md), screens in project files inspo/terrain_in_game.png.

- **Controllers** (2026-12-11, published in v0.9.0): any Gamepad API pad just works (Xbox,
  PlayStation, Switch, generic; USB or Bluetooth; desktop, tablet, phone). Full move parity, right stick
  as a trick stick, menus on the d-pad, Start pause, View rewind, pause on unplug, rumble, per-pad
  glyphs, touch layer hidden in pad mode. `src/87_pad.js`, `node test/pad.js`, faked pads in Playwright.
  See [docs/controls.md](docs/controls.md#controllers-src87_padjs).

- **Course identity pass** (design only, waiting on Matt's sign-off): composition study of the reference courses,
  method and checklist in docs/course_method.md, a design doc per course in docs/courses/ (rooms, three named
  moments, motif, palette), sketch maps and lint (`tools/course-sketch.js`), frame test (`tools/course-frames.js`:
  27-43% of portrait frames show no scenery today), in-engine mock-ups in project files `identity/`. No course rebuilt yet.

- **Terrain gaps** (2026-12-11, unpublished): partial-width cliffs `D<h>[:len]@lat0,lat1` (Couloir
  icefall cliffs the left two-thirds, ride-around ramp on the right); self-crossing lines become
  overpasses, so true 360° spirals work (Glasswing's serpentine below the weir is now a spiral that
  passes under its own entry); the working groomer is placed on First Tracks beside the parked
  snowcat (it was built but never placed). Bots 0 bails. Screens: project files `terrain/overpass_*.png`.
  See [docs/terrain.md](docs/terrain.md#overpasses-self-crossings).

- **Beat strips, course by course** (published in `1f27`): every course has an early or mid fork
  marked with `Pchev` boards; First Tracks got an opener rail garden, a breather and a mid-run
  arena; Glasswing a second fork, a 4-berm serpentine and an arena; Couloir an early fork, a 5-berm
  serpentine with two off-camber turns and a thinner last third. Findings: `docs/beat_findings.md`.
  Pro scores dropped (First Tracks 89k → 70k, Couloir 204k → 126k) because forks split the rails.
- **Props** (batch 2 published in `1f27`; groomer and tweaks unpublished): 24 props, the `P` token,
  hazard bands on solids, chevron boards on gaps, hanging pieces, emitters, the working groomer
  (first mover). See [docs/props.md](docs/props.md).
- **Touch controls** (unpublished): two-thumb gesture grammar, rewind, haptics, sensitivity,
  classic-buttons fallback. See [docs/controls.md](docs/controls.md).
- **Terrain pass** (unpublished): `X` crevasses, `K4` mega kicker, `S` secret lanes, hairpin
  switchbacks on Glasswing and Couloir, `M` meander (turning per 10 s now 75/125/126°, was 34/72/67;
  Couloir's longest straight, 33 s, is its half-pipe). Crevasse look per course with an orange
  hazard line and lip poles (Matt's pick). See [docs/terrain.md](docs/terrain.md).
- **Cues and FX** (unpublished): red air chevrons and run-in arrows, blue berm and pipe paint, lip
  boards, surface blends, off-piste rock; grooves, rooster tail, sparks, snow-capped rails, landing
  bursts.
- **Docs** (unpublished): CLAUDE.md and docs/ pages.

## Known issues / next up

**Only Matt can check these (play by hand), tracked here until he has:**
- [ ] Medal spread: are bronze/silver/gold fair for a person? (`GAME.par` in `90_main.js`, retuned 2026-12-11 against test/human.js)
- [ ] Solid props on the piste (snowguns, pylon towers, sawmill sheds, the groomer cab): fair or cheap?
- [ ] Voice and SFX in real play: do the announcer lines match what's on screen, is the mix right?
- [ ] Haptics on a real phone (Android; iOS has none in Safari)
- [ ] A real controller (only faked so far): stick feel and dead zone, rumble strength, menu navigation, Bluetooth on a phone
- [ ] The working groomer on First Tracks (~13 s in): readable blade, fair launches?
- [ ] Couloir's partial icefall cliff and Glasswing's 360° spiral overpass: do they read, and is going under the deck OK?

1. **Playtest by hand**: steering feel, trick input timing, landing tolerance (`land` in `50_sim`),
   Kiko at all scales, the flip belly, spline rail art, switch carve mirroring, shadows on rails,
   the voice and SFX, the pipes, the medal spread, touch on a real phone (iOS haptics untested).
2. **Rails:** the pro bot hits 17/18, 20/23, 28/31 rails; the clean bot 15/18, 12/23, 22/31
   (numbers from the rescript; rerun `node test/bots.js`).
3. **Minimap** tints are too small to read at ~68×96 px; needs a bigger map or thicker strokes.
   Secret lanes are left off it on purpose.
4. **Medal spread**: pros beat the clean bot by 20–27%, so gold needs tricks and boost. Tune
   `GAME.par` in `90_main.js` after a playtest.
5. **Solid props on the piste** (snowgun by each pipe, pylon towers, sawmill sheds) are deliberate
   obstacles; bots avoid them, nobody has judged fairness by hand.
6. **Terrain leftovers:** faint diagonal seams on the Glasswing quarter-pipe wall; head-on inflatable
   hits keep about 50% speed. Partial cliffs and self-crossing spirals with overpasses are built
   (see Recent passes); no shadow under an overpass deck yet.
7. **Ghost:** never checked by eye when it diverges from the rider; no tint or label.
8. To watch: kicker sort order against trees (−40), collision radii, chunk paint cost (3 per frame),
   whether the minimap orientation reads well.
9. Cleanup: `RAIL_H`, `vRail`, `railModel` in `30_models.js` are dead code; the course `cap` field
   is unused.
10. Phase 2 candidates (not agreed): live AI rivals, a trick-score mode, more courses or mountains,
    rider customisation.

## Feedback log

_Newest first, with what was changed._

**2026-12-11, playtest 3 (Matt, all three courses, v0.9.0).** Features he never found; saw the groomer
once; the rider sat on top of crevasses instead of falling in; the middle crevasse was hard to get through;
edge and lip jumps threw him over tree walls (OFF COURSE); after some crashes the sprite stayed upside down.
- Air fence (`airFence`, 50_sim): in the air you can't go more than `AIR_EDGE` (14) past the run's edge,
  widened over a secret lane's stretch; the outward speed goes. Recovery clears flip, spin and grab.
- Crevasse fall: you stop in the slot, drop, shrink and fade while the camera settles on it, dips dark and
  snow pours in. Red run-in arrows before every crevasse (58_cues). Snow bridges on First Tracks and
  Couloir widened to 60 and marked with `Pchev` boards. Every crevasse stays olliable (test/playtest3.js).
- Groomer on every course: 2 on First Tracks, 2 on Glasswing (crest, spillway), 1 on Couloir (after the pipe-room kicker).
- Audit: 11 of the 13 second-batch props were built but placed on no course. Matt: "place them where they
  add play" and spruce up sparse stretches. Done (c8a91f4): each placed where it changes the line (carpet
  grind, creekdeck over D20, snow camp snowmen, lift station split, pump hut split, road + K1, crane over the
  left lane, truss bridge, optional ice-cave line, helipad finish), trail signs at all three secret lanes,
  extra grinds in Couloir's top half and after its serpentine. Couloir groomer moved to the middle (74da836).
  Screens: project files `playtest3/new_props_in_place.png`.
- `node test/playtest3.js`. Unpublished (would be v0.9.1).

**2026-12-11, playtest 2 (Matt).** Never placed, wiped out about 12 times a run, voice lines didn't
match the screen, never saw the groomer (it was placed after v0.8.0, in b9f3d84).
- Wipeouts (146cb1e): `test/human.js` (noisy human-like bot) reproduced 9–13 bails a run; ~90% were
  landings still mid-spin. Now: let go and only a near-sideways landing bails, late settle before
  touchdown, a carve held off the lip doesn't spin for 0.25 s, 0.1 s crevasse grace, glancing prop
  hits scrape instead of wiping out. Average human bot: about 1.5–3 bails a run. Rules in docs/controls.md.
- Medals (b3e9ea1): pars came from bots with no scenery and gold was the pro bot × 1.02. Now from
  world runs; gold pro × 1.05, silver clean × 1.06, bronze clean × 1.22. Average human: bronze clean,
  silver with tricks. Formula in docs/testing.md.
- Respawns (Matt: a crash could skip a hard bit): crevasses used to put you past the crack, and a
  crash tumbled on with collisions off. Now no reset puts you further along than where you went down, and
  `respawnSpot` picks the nearest lane at or behind it with a clear 260-unit run-up (before a crevasse's
  kicker if it has one). `node test/respawn.js`.
- Voice (98b8b19): cue map in docs/voice.md. Six new lines proposed there, not generated (Gemini).

**2026-12-11, Matt.** Commit as you go in small commits; hold publishing until he says so. Ideas
from Grand Mountain 2 and SSX only, never their assets. Weir stays a forced gate; built solids get
a tangerine/ink band; gaps you should take get chevron boards. Picked the orange hazard line and
poles for crevasse lips. Asked for touch controls built snowboard-first (done, unpublished) and for
real docs so new chats can jump in (CLAUDE.md, docs/).

**2026-12-11, playtest 1.** Rails are straight, hard to get on and always the same height; courses
all the same width and sparse (no banks, chutes, spirals, tunnels, secrets, setpieces); rider looks
like a thumb; can't tell board-down when flipping; either end of the board should be able to go
downhill. Then: SFX are weird and glitchy and the voice could be much better.
- Done (published `1796966113-7017`): Kiko hero rider (beanie + backpack), two-tone board with
  reverse slice order when inverted, height scaling, spline rails with presets and ride-on/jump-on
  mounting, bot rail lines, switch riding and switch scoring, help copy.
- Beat strips mined for setpieces and pacing → `docs/beat_findings.md`; plan → `docs/phase2_plan.md`.
- "How do we deal with massively OOB players?" → off-course timer, last-good respawn and bounded
  `locate` (published `1796967559-d076`). Voice: Matt picked Fenrir from a 3-voice Gemini sampler;
  full 34-line set embedded.
- Overnight (published): Fenrir announcer `1796967559-d076`; terrain loose ends `1796968275-3ea0`;
  17 original setpiece props + `P` token + course rescript to ~60/90/120 s `1796969015-0b6b`.
