# Powderline — handoff

The living status page: what's live, what's waiting, what's next, and what Matt said. How the game
works is in [CLAUDE.md](CLAUDE.md) and [docs/](docs/). Keep this page short: when a pass is done,
record the outcome here in a few lines and put the how-it-works detail in the matching doc.

## Status (2026-12-13)

- **Live artifact:** **v0.39.0**, artifact version `1797202032-6820` (2026-12-13, built from commit `3c0445f`, the merge of PR 11).
  GitHub Pages (https://8bitgentleman.github.io/powderline/, live since v0.35.1, repo public) deployed from the same
  commit (workflow run on main; the cloud can't push the `v0.39.0` tag).
  Everything on main up to that commit is published. Ask Matt before each artifact publish.
- **Pages publishes itself** (Matt, 2026-12-22): any push to main that changes `VERSION` goes live. See docs/publishing.md.
- **GitHub Pages:** **v0.65.0** (2026-12-22, merge of PR 48). Before it, **v0.64.0** (2026-12-22, Matt: "yes let's publish when it's merged and pushed"): PRs 44, 45 and 46 merged
  together: phone slider and buttons, quiet screen, First Tracks opener, keyboard straightening, more time to react. Tag not on
  GitHub (cloud sessions can't push tags). Before it, **v0.61.0** (2026-12-21, Matt: "merge into main please so github builds the new version"): the merge of
  PR 43 (race + style points), by a workflow run on main. Before it, **v0.60.0** (2026-12-16): the merge of PR 41 (movers), built
  from `04826df` by a workflow run on main. Carries everything on main since v0.47.1: Hoodoo, Lampline, Lantern Rampart,
  Ice Coast, Winter Capital and Rime Temple as courses, rail moves, rival mistakes, course-select scenes, the hull
  graveyard and the movers. The artifact stays at v0.39.0 (not asked). Tags v0.45.1, v0.45.2, v0.46.0, v0.46.2,
  v0.47.1 and v0.60.0 are not on GitHub: cloud sessions can't create tags; Matt pushes them from his Mac.
- **Versions** (game version shown bottom-right on title and pause; see docs/publishing.md):
  | Game | Artifact version | Commit | What |
  |---|---|---|---|
  | v0.68.3 | (Pages, on merge) | PR from `claude/project-thread-8p4m8a` | Records opened from the mountain is readable (no fade, nearly solid backing); no more slits through the mountain's landmarks and signs; the results button Runs is now Mountain |
  | v0.68.2 | (Pages, on merge) | PR from `claude/project-thread-wkyw7k` | Next run on the results screen rides in over the mountain instead of "Waxing boards", and follows the easy-to-hard order |
  | v0.68.1 | (Pages, on merge) | PR 56 | the announcer's default volume halves, 65% to 30%; a save still on the old 65% moves down once |
  | v0.68.0 | (Pages, on merge) | PR from `claude/project-thread-wkyw7k` | the runs are rearranged round the mountain: right from First Tracks goes from easy to hard, as measured; Ice Coast's label is now Expert |
  | v0.67.0 | (Pages, on merge) | PR from `claude/project-thread-wkyw7k` | new start screen (Kiko on the edge above the clouds, Play drops into the mountain); the level select is one voxel mountain instead of cards; pressing Ride rides down it while the course builds, and the picture keeps moving; the title no longer waits for a course to be built |
  | v0.66.4 | (Pages, on merge) | PR from `claude/project-thread-hc4o1e` | nobody gets stuck: crash twice at one spot and you are put back in a lane that runs clear past it, four times and you are put just past it (every course); a crevasse fall puts you back in line with its kicker; Lantern Rampart's Gatehouse Hall can be read and ridden: half the columns and beams, hazard feet, screens turned across the aisle, rail bars later on their rails; `test/stuck.js` |
  | v0.66.3 | (Pages, on merge) | PR from `claude/project-thread-5wbvnn` | results on phones: the standings are a dark card with even columns that fits the screen, points earned under each time and score, no sideways scroll; sections read by their real names (Pond Loop, not Lp_pond) |
  | v0.66.2 | (Pages, on merge) | PR from `claude/project-thread-8niivq` | phone slider: a turn starts sooner and builds evenly, no sudden doubling at 34 px |
  | v0.66.1 | (Pages, on merge) | PR from `claude/project-thread-iqh9ua` | every rail lets you off cleanly: 73 exits cleared; no grey patches round the side arrows on bright snow |
  | v0.66.0 | (Pages only) | PR for `claude/project-thread-8niivq` | phone: in the air the left thumb alone spins, flips and corks like the desktop arrows, JUMP becomes GRAB, nothing needs letting go and pressing again |
  | v0.65.0 | (Pages only) | merge of PR 48 (37936bf) | side arrows replace the orange stripes; hop arrows on rails |
  | v0.64.1 | (released in v0.65.0) | PR 47 | crashes put you back with a clear run: never just before a shut gate, a level crossing or a rail's bar, and on your own side of a long drop (Rime Temple); the six failing test scripts pass; CPU rivals no longer pile up on Glasswing's wrap-rail boulder |
  | v0.64.0 | (Pages only) | merge of PR 44, with 45 and 46 in it | more time to react: rider lower on screen at speed, sprayed stripes before solid things, First Tracks cruises gentler |
  | v0.63.0 | (released in v0.64.0) | PR 45 | keyboard: the board straightens when you let go of the arrow |
  | v0.62.0 | (released in v0.64.0) | PR 44 | phone slider and BOOST / JUMP / TRICK buttons (gestures and classic in Settings), quiet screen on every device, rival name labels removed, First Tracks opener spread out so each skill gets a moment |
  | v0.61.0 | (Pages only) | merge of PR 43 | race place by race + style points (finish place and trick-score place each score 10/8/6/4/2/1), HUD RACE n · STYLE n, results table, Bram retuned |
  | v0.60.0 | (Pages only) | `04826df`, merge of PR 41 | movers (beat gates, rail riders) on seven courses; everything on main since v0.47.1 |
  | v0.47.1 | (Pages only) | `c65b6fe`, merge of PR 30 | depth pass ~2x faster (no GPU readbacks mid-frame), adaptive 60/120 fps cap |
  | v0.46.2 | (Pages only) | merge of PR 28 | 60 fps cap on 120 Hz displays (the chop on Matt's Mac); v0.46.1 quieter default audio |
  | v0.46.0 | (Pages only) | merge of PR 24 | feel pass: look further ahead (rider lower, edge tells), rails 1.25x entry speed with side sparks, speed marks across the snow, landing punch/squash/shake |
  | v0.45.2 | (Pages only) | merge of PR 23 | choppy runs fixed: models baked at course load again; medal times stay built in |
  | v0.45.1 | (Pages only) | merge of PR 22 | load time: lazy model baking, medal times built in at build time (picker 19 s -> 0.07 s) |
  | v0.45.0 | (Pages only) | merge of PR 21 | Pocket Peak lengthened to the longest course (Cornice Ridge, Mid Station, Larch Glades), dead patches filled; everything on main since v0.39.0 (wind, depth buffer, live clocks, normal zoom) |
  | v0.39.0 | `1797202032-6820` | `3c0445f` | Pocket Peak the fourth course, Pick a run fixed for four cards, respawn beside holes |
  | v0.38.0 | `1797192399-daad` | `4b295bc` | tricks fuel the race, trick teaching, stomp + HUD v2, Pocket Peak set pieces and voxel terrain |
  | v0.34.0 | `1797182137-abea` | `ec12a2d` | medal retune and records, Mill Row log jams and mock passes, sim split, per-slot scatter seeds, rival fixes, Pocket Peak lab work so far (lifts/gorge branch not included) |
  | (v0.14 to v0.33) | | | other publishes in that range not listed here |
  | v0.13.0 | `1797137880-4153` | `b34ccd2` | Race mode with five CPU rivals (the default), rewind when stuck, finish corral, wires fix |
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
- **Bots** (pro): 112 / 138 / 139 s on First Tracks / Glasswing / Couloir with scenery (v0.13.0), 1 / 1 / 0 bails. After the beat-analysis pass (docs/beat_analysis.md): 3.2 / 3.3 / 3.7 beats per
  10 s, two or three rests of 7–12 s each, a mid-course big air, and a rewarded side line per course.
- **Not yet played by hand** since playtest 3: nearly everything after it. See Open work.

## Open work (the one list; everything not done lives here)

_Checked against the code for v0.13.0 (2026-12-13). Sections below are history and how-it-got-here._

**Only Matt can do these (by hand):**
- [ ] Mountain and loading (v0.67.0): on the Android phone and on Safari, does the mountain turn smoothly, and does Kiko keep riding while a course loads? Only headless Chromium has been checked.
- [ ] Slider and buttons + quiet screen (v0.62.0): play it on the Android phone. Is the slider too twitchy or too slow, are the buttons where your thumb lands, does BOOST feel fast enough without the shake?
- [ ] Keyboard steering (v0.63.0): the board straightens when you let go of the arrow. Does it feel like help or like it fights you, above all on long diagonals, forks and lining up rails? Strength is `KEYEASE.EASE` in `src/84_keys.js`.
- [ ] Marks (v0.65.0): do the side arrows say "go round" at speed, and does tapping jump on the red arrows feel right on rails? Too many arrows anywhere?
- [ ] More warning (v0.64.0): is the rider comfortable that low on screen, and is First Tracks still exciting at its gentler cruise?
- [ ] A race: are the rivals fun, is Pro the right default level, is catch-up fair?
- [ ] Race + style points (v0.61.0): does placing by points feel right? A big time win can still lose to a trick-heavy rider; the results table readable on a phone?
- [ ] Movers (v0.60.0): ride the Glasswing sluice, Pocket drawbridge, Hoodoo geysers, Lantern portcullises, Couloir ore carts, Ice Coast flatcars / slipway bascule / refinery vents, Capital flatcars / fort portcullis / mall shutters; are the cycles readable and fair?
- [ ] Rime Temple (tenth course, v0.56.0): ride it; the colossi and cave-in floors, the causeway rail items, the hangar corner cut (deck at A840); medal times
- [ ] Ice Coast's new Hull Graveyard (v0.59.0): hull chain, hold drop, cut-open hull pipe, capsized quarter, icebreaker lead, wreck derrick. Fair? Readable? Board: project files city/hulls/hulls_before_after.png
- [ ] Ice Coast and Winter Capital (eighth and ninth courses, v0.55.0): ride both; the crane loads' timing, the mall K3 behind the gate; medal times
- [ ] Lantern Rampart (seventh course, v0.54.0): ride it; medal times; the hall weave and the plaza garden fair? Corner cut not placed yet
- [ ] Lampline (sixth course, v0.53.0): ride it; does the snaking slot gorge, the falls leap and the pond corner cut feel fair? Medal times
- [ ] Hoodoo (fifth course, v0.51.0): ride it; do the slot's corner cut, the fin-top rails and the hoodoo gates feel fair? Medal times
- [ ] Pocket Peak (now the fourth course): ride the whole run, settle its line, length and medal times
- [ ] Steering feel, trick input timing, landing tolerance (`land` in `50_sim`)
- [ ] Medal spread after the 2026-12-13 retune (gold pro x1.15, silver x1.4, bronze x1.75, new Pro tier): fair now? Records screen and new results/course cards: by eye on a phone ([docs/medals.md](docs/medals.md))
- [ ] Solid props on the piste (snowguns, pylon towers, sawmill sheds, groomer cab): fair or cheap?
- [ ] Voice, SFX and music mix: do the announcer lines match what's on screen?
- [ ] A real phone: touch, haptics (Android; none in iOS Safari), stuck rewind button, smoothness
- [ ] Pixel-exact depth (v0.44.0): rails over roofs, the creek bridge deck in one piece, Couloir lantern booths still right? Smooth on your phone, or does it need Settings > Pixel-exact depth off? (`#nozbuf` to compare)
- [ ] The shared wind (v0.43.0): snow snakes, tree lean, flags, smoke. Subtle enough, or too busy? Smooth on a phone? (`#nowind` to compare, dev-lab slider)
- [ ] Pocket Peak's finish-gate clock and timing tower now run with the HUD timer (v0.44.1): readable on a phone?
- [ ] A real controller (only faked so far): dead zone, rumble, menus, Bluetooth on a phone
- [ ] The First Tracks groomer (~13 s in): readable blade, fair launches?
- [ ] Couloir's partial icefall cliff and Glasswing's spiral overpass: do they read?
- [ ] The ghost: never checked by eye when it diverges from the rider; no tint or label
- [ ] Mill Row fallen logs (unpublished, 53cb38c, `src/47_logyard.js`): ~55 logs, across the run solid (ollie them; head-on
  at speed wipes out, slower trips you over), down the run a low wood grind; none on the banked corner. Pro bot CLEAR;
  rivals bail ~0.5/run more, hotspot s 36800. Image: project files couloir/mill_logs_before_after.png

**Pocket Peak phase 5:** done so far (unpublished, 2026-12-13): start and finish gates (Matt: "bang on"), summit DJ booth,
tents, cairn, timing tower, top station, helipad; canyon banners, flags, dish and mast, ice blocks, walkway; finish
flames, inflatable arches, packed stands; one gondola snaking diagonally down the whole run (`mtSkyLifts`, the course
`sky` hook). Sheets: project files `pocket/`. Still to do: the purple trestle under the pit rail, waterfalls, village
cottages, camera towers, fireworks and confetti, moving cabins; the boost collectable; medal times. (plaza1-4 deleted in v0.39.1.)
Models table: [docs/courses/mountain/README.md](docs/courses/mountain/README.md).

**One visual language, first step (v0.65.0, 2026-12-22, live on Pages, PR 48):** Matt read the
orange stripes as "go here" and found nothing warned him on rails. He picked side arrows for "blocked, go round". Side arrows
replace the stripes on all ten courses; rails show red arrows where a tap of jump clears a bar, gap or cart, then hazard
bands. Rail exits are done too (v0.66.1): 73 rails crashed a hands-off rider within
1.25 s of the end, now none (`test/exits.js`). Plan for the rest (course order and labels by measured difficulty, one new idea per course, materials per course):
the proposal doc and images, project files `language/`.

**More time to react (v0.64.0, 2026-12-21, PR from `claude/project-thread-a7ulwu`):** Matt finds things arrive too fast on a phone and
doesn't want a zoom-out. The rider sits lower at speed and the camera no longer trails (`src/56_cam.js`); solid things standing in
the run after a clear stretch get a wedge of sprayed stripes (`solidGores`, 58_cues.js); First Tracks has `cruise: 270` (coasting
settles sooner, boost as fast as before: medal times move by about a second). `node test/sight.js` measures it, numbers in
[docs/testing.md](docs/testing.md#warning-time). Images: project files `reaction/`. Old best times and ghosts on First Tracks
come from the slightly faster course.

**Movers: beat gates and rail riders (v0.60.0, 2026-12-16, unpublished, PR from `claude/project-thread-dkhcg5`):**
Matt picked families A and B from the movers survey ([docs/movers_survey.md](docs/movers_survey.md)). `src/48_movers.js`:
sluice (Glasswing), drawbridge (Pocket gorge), geysers (Hoodoo creek), portcullises (Lantern yards), carts on rails
(`~run`, Couloir mine, Capital viaduct, Ice Coast rail yard); Ice Coast dock bascule and refinery vents; Capital fort portcullis and mall shutters. `node test/movers.js`. Clips: project files `movers/clips/`.

**Course select scenes (v0.58.0, 2026-12-16, unpublished):** Matt asked for little pictures on the Pick a run cards. Each
card now shows a small invented side-on voxel scene of its course, built from the course's own models, with Kiko doing
the course's move (`tools/thumbs.js`, scenes in `tools/thumbs/scenes/`, data in `src/73_thumbs_data.js`; see
docs/tools.md). Matt saw all ten mocked ("these are funny, let's merge"); after his first look the rider got a white
halo, tilted airs, air trails and sparks, because in Neon Couloir she didn't stand out and her move wasn't always clear.
Not checked on a phone by hand yet.

**Rime Temple, the tenth course (v0.56.0, 2026-12-16, unpublished, PR from `claude/project-thread-gd9u1h`):** Matt
promoted it from the lab (id `rime`, `#lab=rime` still finds it). Medal times from build/pars.json (pro 110.5 s, clean
140.5 s). For the CPU rivals the steps and the lab's greenhouse beds now list their solids (`rtBotSolids` in
48_town_rt_0.js -> room.botSolids), which cut their falls from ~11 to ~2.5 a run, and the pro lines up on the
causeway's inner side (cave botPath, pro only). [docs/courses/rime.md](docs/courses/rime.md).

**Ice Coast and Winter Capital, the eighth and ninth courses (v0.55.0, 2026-12-15, unpublished, PR from
`claude/project-thread-8a0y3g`):** both are built by the town kit (`townCourse`, 48_town_0_kit.js) from set pieces
(`48_town_<id>.js`), ideas from the Snocross maps and beat strips, never their layouts. **Ice Coast** (dusk,
48_town_z1_coast.js, id `coast`): fence, arena, hot springs, railway river, dock drop, harbour (black-ice braid), quay
town, hull graveyard, refinery; rail items on every long rail; pro 111 s / clean 140 s. **Winter Capital** (night,
48_town_z2_capital.js, id `capital`): star fort, airport apron, tower gorge (fire-escape rails, ledge shortcut), star
roundabout, floe river and bridge (commit drop, parapet rails), crane works (swinging loads, `Ptncranehook`), frozen
mall (ice pool braid, K3 off the steps), elevated line, glass dome garden; pro 115 s / clean 140 s, 0 bails, rivals
0.5-1.5 bails/run. Both wind (26-27 deg/km, berm in every link). No corner cut on either (no natural hook). `#lab=coast`,
`#lab=capital`, `#lab=town_<id>`. Rivals: a far respawn trips the 3 s no-progress REWIND (52_rivals, every course), not fixed.

**Lantern Rampart, the seventh course (v0.54.0, 2026-12-15, unpublished, PR 31):** festival night on a Great Wall-style
rampart over the peaks: Chasm Hops, Rampart Ride (two wall levels, `W` token, rails broken into transfer and hop chains
with lantern bars and tokens), Gatehouse Hall (column lines, altars and screens to weave), Three Courtyards, Ring
Terraces (lotus pond, zigzag bridge), Lantern Fair (stall-roof rows, ice-lantern garden, dragon rail, temples on the
shore). Pro bot ~100 s, clean ~120 s. `#lab=lantern` finds it, `#lab=lr_<room>` one room; `node test/lantern.js`.
Rivals no longer wobble or dodge across a hall's column lines (52_rivals). Doc: [docs/courses/lantern.md](docs/courses/lantern.md).

**Lampline, the sixth course (v0.53.0, 2026-12-15, unpublished):** blue hour to night down a lamp-lit valley (ideas from
one alpine reference map). The Groove (half-pipe trench on a meander, ice runnel lane), Rock Gate (K3 off a cliff in a
neck), Berm Valley (powder lane inside every berm), Slot Gorge (a snaking ice canyon, ledge rails with tokens, a bar and a
gap), Frozen Falls (K3 over a frozen cascade into a slush pool), Lamplight Village (grown village, light strings, roof
line), Pond Loop (a corner cut over a frozen pond, made by a plain pop). Town-kit pieces `src/48_town_lp_*.js`, each
alone at `#lab=town_lp_<name>`; doc [docs/courses/lampline.md](docs/courses/lampline.md); `node test/lampline.js`. Pro bot
102 s / 1 bail, clean 124 s / 0; rivals 0 to 1.3 bails a race. Boards: project files `lampline/`.

**Hoodoo, the fifth course (v0.51.0, 2026-12-15, unpublished):** Matt picked the red-rock reference first of three new
courses. High noon: Ponderosa Rim, Cliff Band (three ledges), Glade Braid (ice / pack / powder lanes that swap), Creek Town
(ice creek vs street), Turquoise Slot (a Corner Cut over the snaking slot), Hoodoo Fins (fin-top rails, slalom gates, a fin
across the run), Rock Amphitheatre (tiers of seats as drops, finish on the stage floor). One file a room
(`src/48_hoodoo_*.js`), each alone at `#lab=hoodoo_<id>`; doc [docs/courses/hoodoo.md](docs/courses/hoodoo.md). Pro bot
117 s, 0 bails; rivals 0.2 to 1.5 bails a run. Bots now read `room.botSolids` (51_bots.js), and the clean bot no longer
aims across one island of a three-way split at the far lane (Pocket Peak's clean time moved 0.7 s, so its medal times shift a little). Boards: project files `hoodoo/`.

**Feel pass (v0.46.0, 2026-12-15, on Pages):** Matt felt something was off and couldn't name it. Five critic agents
(game feel, level design, art, first-time player, reference games) reviewed 60 s of footage per course; report and
images in project files `feel/` (README.md ranks the causes). Matt agreed and picked four fixes, each filmed A/B first
(`feel/ab/`): (1) see further without zoom (he finds zoom-out makes everything tiny): rider lower on a phone, more
camera lead, red/lemon chevrons on the top edge for the next kicker/rail; (2) rails faster than snow as an explicit rule,
`PH.railK` = 1.25 x entry speed, sparks out the sides, speed lines on rails (bridge guard rails stay slow so the gorge
BIG AIR still lands); (3) faint seams/specks across the fall line so speed reads; (4) landing camera punch + squash,
short shake on stomps (he rejected a freeze-frame). Pro bot 87/122/119/125 s (was 105/129/133/139), medal times
re-ridden by the build. Known: the props lab's pro bot now meets the moving groomer at 3792 (test/props_ride.js
fails on that timing; lab only). Still open from the report: rivals rarely on screen, the First Tracks opener (rail
magnet + balance bail at 5 s, touch steering slows you), the "BOOST ▶ BUTTON" hint with no touch boost button.

**Faster depth pass, adaptive frame cap (v0.47.1, 2026-12-15, PR open, not published):** the second half of Matt's
"cap at 60 fps, then speed up depth". Profiled on Matt's M1 Max: the depth pass's time was GPU stalls from reading
canvases back mid-frame, not JS. Riders now rasterise in JS, model slice occupancy comes from the voxels, glow sprites
are CPU canvases, smooth night light runs at quarter res. Pocket Peak `renderFrame` 10.5 -> 5.4 ms (every spot under
8.3 ms); uncapped at 120 Hz the pro bot ride had p95 9.5 ms and 3 frames over 17 ms in 20 s. The 60 fps cap is now
adaptive (`frameWork` in 90_main): every refresh while a frame's work averages under 7 ms, capped above it, uncapped
again under 5; `#fps=max` / `#fps=60` force it. Load time unchanged (~2 s to title, ~3 s into a Pocket race on the Mac).
Details in docs/depth_buffer.md "Cost". Unchecked: a 120 Hz phone or iPad.

**120 Hz chop (v0.46.2, 2026-12-15, on Pages):** the v0.45.2 fix didn't help. Measured on Matt's M1 Max (Brave,
real GPU): his display runs at 120 Hz, so a frame has 8.3 ms; Pocket Peak's renderFrame takes ~11 ms (depth buffer ~half,
soft glow ~3 ms, wind ~0), so frames swung 8-17 ms. First Tracks (3.9 ms) was fine. The cloud's headless browser runs at
60 Hz and never showed it. Fix: `frame` (90_main) draws at most ~60 times a second (skips a refresh closer than 11 ms
to the last drawn one); `#fps=max` lifts the cap. Matt picked "cap at 60 fps, then speed up depth": a cheaper depth pass
is next, to get 120 fps back. The lazy bakes reverted in v0.45.2 were not the cause.

**Choppy runs fix (v0.45.2, 2026-12-14, on Pages):** Matt played v0.45.1 on desktop: "weirdly slow and choppy" from
the start of the run. The lazy bakes (models baked as they came on screen, plus a background pump) were the change
under the run, so they are reverted: a course's models are baked when its world is built, as in v0.45.0, behind
"Waxing boards". Medal times stay built in (picker 0.07 s). Headless cloud, fresh profile: title 4 s, picker 0.07 s,
pick Pocket Peak -> on the slope ~9 s (one course baked, not four); 13 s in all against 23.7 s in v0.45.0. The cloud
browser rasterises in software and never showed the chop, so it is not confirmed which part of the lazy bake hurt
on a GPU. Lesson: check frame times on real hardware before moving work into the run.

**Load time (v0.45.1, 2026-12-14, on Pages):** Matt: "Waxing boards" for ~30 s before the course picker. The picker
built all four worlds (baking every model) and rode two bot laps per course for the medal times, all on the main thread.
Now: worlds bake lazily (`bakeLazy`: on first draw, or a few ms a frame ahead of the rider in course order, `bakeOrder` /
`bakePump`), a bake runs cell by cell into a CPU work atlas (same pixels as before, checked on 373 models), the medal
times are ridden on one worker per course at boot and kept in localStorage keyed by a hash of the script (`53_pars.js`),
and Pocket Peak's lift planner remembers its ground probes (world 6.7 -> 2.7 s headless, same world). Matt then asked
why bots run in the browser at all: the medal times are now ridden at build time (`tools/pars.js`, cached in
`build/pars.json`, ~5 s only when sim code changes, `PL_PARS=0` skips) and built into the game (`PARS_BUILT`); the
worker stays as a fallback. Pre-baked model pixels were measured and dropped: ~50 MB of PNG for the 1251 models, and
decoding them takes ~4.4 s, about what baking them costs. Headless Chrome in the cloud, fresh profile:
open -> title 4.0 -> 1.0 s, Play -> picker 19.3 -> 0.07 s, pick Pocket Peak -> on the slope 0.4 -> 3.3 s (the world
is built there now, behind "Waxing boards"); 23.7 -> 4.4 s in all.
Bots, rivals, terrain, mountain and plaza tests print the same as before. Not checked on Matt's Mac or a phone.

**Pocket Peak lengthened to the longest course (v0.45.0, 2026-12-14, on Pages):** Matt: as long as or longer than the
others; he picked "stretch + 3 new rooms". Sections are stretched by `mtSection` (48_mountain_run.js: `k` = new/old length,
`fix` ranges keep their spacing; G/E/Q lengths and bend radii scale with the local stretch) and three rooms were added:
Cornice Ridge (summit -> gorge: ledges, lips, cornice drop, a slow packed run-in so the BIG AIR still lands clear),
Mid Station (canyon -> gully: a grown village, villageGrow seed 7, between two roll-downs) and Larch Glades (slalom ->
finish: larch clumps in the run, deadfall to ollie or grind, two creek crossings, wind lips). Lifts, falls and the snapped
trestle are now placed by room (`roomAt`). 54k units, pro bot ~142 s, clean ~169 s (others 37-52k, 105-133 s). After Matt's
play log ("several second patches of nothing") the gaps were filled: longest pro stretch with nothing to do 3.7 -> 2.6 s
(others 3.7-4 s). Rivals 6/6 distinct lines, 0-1.2 bails a run. Plan: docs/courses/mountain/lengthen_plan.md. Images:
project files `pocket/zoom/` (long_map_v1, new_rooms_v1, glades_before_after, dead_patches_before_after).

**Pocket Peak at the normal zoom and speed (v0.44.2, 2026-12-14, unpublished):** Matt: zoomed out and slower than the rest.
It was: camera `view: 0.7` (the others 1.0) and slope 0.17 (First Tracks 0.26, Glasswing 0.32, Couloir 0.34), so the pro bot
averaged 311 u/s against 352-403. Now no `view` (1.0) and slope 0.32, a touch gentler (0.28) through the gorge so the BIG AIR
still lands before the grandstand spine; the big kicker sits 20 later so the trestle's rope rail (forced at speed by the rail
magnet) still clears the break (new lane in test/mountain.js). Pro bot 54.3 -> 42.9 s (376 u/s), clean 70.2 -> 51.6 s; pars
follow (gold 62.4 -> 49.3). Rivals 46-57 s, 6/6 distinct lines, fewer bails. test/human.js's average rider now gets bronze
there (crevasse falls from the left shelf into the slot beside the trestle at gorge ~650): check the medal times by hand.
The gorge chevron boards moved onto the slot tips: Matt hit one at speed in his first play log (49.2 s, 2nd, tuck 83%). Images: project files `pocket/zoom/` (zoom_before_after, chevrons_before_after).

**Soft night light (v0.41.0, 2026-12-14, unpublished):** night lamps no longer clip to white: `src/59_light.js` draws the
light in headroom and soft-caps it with the hue kept (amber stays amber). Matt rejected the world-locked Bayer dither bands
("more disruptive than smooth additive"), so they are off (`?glow=dither` still shows them); `?glow=classic` is the old
light. Half-res light, about +0.3 ms a frame in a software canvas; not tried on a real phone. [docs/glow.md](docs/glow.md).

**Pad auto-tuck, tuck taught, play log, finish arch (v0.40.0-v0.40.1, 2026-12-14, unpublished):** Matt's play logs
(`#log`, src/88_playlog.js, `node tools/playlog.js logs/*.json`) showed he tucked 2-5% on a pad. The pad now tucks by itself
unless you steer past PADCFG.TUCK or brake; tuck is the first lesson, a How to ride row and a TUCK pill. His next runs tucked
~80% and placed 3rd/4th instead of 5th/6th (docs/race_balance.md). The finish arch, string lights, gantries and Pocket gate
beams carry OB_OVER (render only) so riders pass under them instead of drawing on top.

**Lab courses trimmed (v0.39.1, 2026-12-13, unpublished):** Matt picked from the lab audit: plaza1-4 (the unpicked plaza
scales, their `pl_*` grey-box models, `plazaCourse`, `plazaWinding`) and the two props showrooms (`#lab=props`, `#lab=props2`;
every one of those props is on a real course) are gone. Left in `LAB`: terrain (test/lab.js ledge check), ice (test/cave.js,
the cave mock shot) and plaza5 (test/plaza.js). The build is 16 KB smaller; Pocket Peak and rivals ride identically.

**Pocket Peak is the fourth course, Pick a run fixed (v0.39.0, 2026-12-13, published in v0.39.0):** Pocket Peak left the lab
(id `pocket`, Advanced): on the course list with medal times, Race mode with rivals and the grid, records and its own map.
Pro bot 54.7 s; rivals 56-76 s, 4/4 distinct lines; rivals hit a spruce at s 6800 now and then. A crash beside the gorge
slots now puts you back on the middle lane instead of a narrow shelf beside a hole (`respawnSpot`). Pick a run reworked for
four cards (4 / 2 / 1 across), logo no longer clipped when the panel scrolls, totals on glass so silver reads, medal tiles
two by two when narrow. Sheet: project files `ui/pick_a_run_before_after.png`. By hand: the screen on a phone; a race on
Pocket Peak; its medal times (no groomer there, so test/playtest3.js skips that check).

**Race balance: style is speed (v0.38.0, 2026-12-13, published in v0.38.0):** combos fill hype by their multiplier, plain airs
half, stomps 0.15; FULL HYPE boost nudge; rivals' tricks shown (names over tags, stomp rings in their colour), signature
grabs; Pro rivals tuck and boost less, per-course pace. Numbers: [docs/race_balance.md](docs/race_balance.md), shots
project files `race/`. Not checked by eye in a real playthrough yet.

**Pocket Peak set pieces and voxel terrain (v0.37.0, 2026-12-13, published in v0.38.0):** three-lift chain (MT_LIFTS: valley gondola,
canyon chair, summit gondola, stations on real ground), the gorge break with waterfalls and a 200-long drop bridge, the
snapped trestle, set-piece models (big screens, stilt lodge, spine stand, graffiti, timber kickers, grandstand), cliffs 72
high stacked from the ground under them, and canyon walls (G) and tors (T) built from voxel rock on every course
(61_depth voxReliefObjs). Plan and sheets: docs/courses/mountain/setpieces_plan.md, project files pocket/setpieces/.
Still open: the side loop; small dark slivers at sharp cliff bends.

**Trick teaching (v0.36.0, 2026-12-13, published in v0.38.0):** Matt asked how to teach tricks per platform. Built the three
mocked pieces: the How to ride card by moment, first-run lessons on kickers (pop, spin, flip, grab, stomp) and the
trick book in the pause menu, all in the wording of the input you're using (keys, pad glyphs or thumb gestures), plus
Z X C V direct grabs (X no longer grabs, C no longer boosts). Sheets: project files `tricks/teach/`. By hand: are
the lessons clear on a phone, are they too chatty, should the book live on the title screen too?

**Tricks: stomp + HUD v2 (v0.35.0, published in v0.38.0, 2026-12-13):** clean, square, long-air landings are *stomped*
(4% speed, a bit of hype) and send a voxel shockwave over the snow, always under props (`62_fx.js`); HUD v2 per
Matt's picks from the arcade mock: STOMPED under the combo callout, AIR! pops, SEND IT, BOOST stack, segmented hype,
bent progress line with rival dots, edge tag for the nearest off-screen rival, place pills dropped. Pro bot stomps
about a third of its tricks. By hand: does the stomp feel earned, is the ring subtle enough, is the HUD too loud on a
phone? The edge tag was not seen in a screenshot yet. Mocks: project files `tricks/`. Next trick ideas there too.

**Rivals:** tune per course (`node test/rivals.js`); announcer lines for passes (new clips). Fixed 2026-12-13: the
Couloir Trident crashes (45 to 0 in 12 races, they rode off the K4 crooked) and rewind loops (no DNF).

**Courses:**
- Couloir Mill Row against its mock (2026-12-13, f2d1849, unpublished): crib log decks (`U..:log`), log stacks, big dark-red
  barns, crimson sheds and peach lamps are in; the edges match. The floor line's middle is still emptier than the mock
  (Matt 2026-12-13: keep the fallen-log density as it is). Sheets: couloir/mill_mock_vs_game_*_v2.png.
  Chaos pass (v0.34.0, Matt asked for the mock's chaos kept playable): `logs.jams` piles three long trunks
  (`prop_longlog`) crossed at shallow angles between the riding lanes (lats ±62, keep lanes 0/±114 stay clear),
  `logs.long` adds long grind trunks, and the `yard` ground pattern paints skid ruts, drag scars, sawdust and bark
  chips. Short logs per 90 so ~50 still lie in the run. Pro bot same as before (woodpile at ~36.5k, kept), rivals
  no DNF, human bot 6.5 bails a run (was 6.2, log hits 19 -> 10). Sheets: couloir/mill_mock_vs_game_*_v3.png.
- Bots clip, kept on purpose (never cut content for bot crashes): First Tracks wallrun (s 15308), Glasswing
  stump (s 21254), the clean bot on Couloir's cart-bridge pier.
- Optional terrain ideas: [docs/inspo_terrain.md](docs/inspo_terrain.md).

**Smaller:**
- Minimap tints too small to read at ~68x96 px: bigger map or thicker strokes.
- Faint diagonal seams on the Glasswing quarter-pipe wall; no shadow under an overpass deck.
- Head-on inflatable hits keep about 50% speed.
- Six proposed announcer lines not generated ([docs/voice.md](docs/voice.md)).
- Dead code: `RAIL_H`, `vRail`, `railModel` in `30_models.js`; the course `cap` field is unused.

**Not agreed:** a trick-score mode, more courses, rider customisation.

## Finish corral and wires fix (2026-12-13, v0.13.0)
Playtest: after the line the rider slid on into undrawn snow behind the results; riding under Neon Couloir's wires always SMACKED.
- Wires: hanging pieces sit at bare terrain height but the wires hang over roller o9, so the lowest wire was 15 above the crest (rider 20). OB_HANG checks now add C.rz at the rider (50_sim collide, 52_rivals low-ahead). Ollies under them still clip. `node test/wires.js`.
- Finish corral: courses run FINISH_OUT (700) past the script's end and flatten just past the line (40_course); finishS, times and medals unchanged. Past the line `finishInput` (50_sim) carves into a hockey stop, 90-470 past the line; finished rivals do the same. Checkered arch (no collision), net fences, fans, corduroy (45_world finishCorral, 60_render). Corral uses its own RNG; world layout before it checked identical. `node test/finish.js`.
- Gate poles stand at the wider edge where a room widens (bf07d83): a rival looped forever into the Couloir mine gate pole once the wires stopped hitting it.
- Open (rivals thread): Dot can loop REWIND into trees at Couloir s27400-27600 (1 DNF in 12 races; was a near-DNF before too).
- Images: project files finish/finish_before_after.png, finish/wires_before_after.png.

## Rewind when stuck (2026-12-12, v0.13.0)

No headway for 2 s shows STUCK? and how to rewind; at 5 s it rewinds for you. Q or Backspace, View/Select on a
pad and the touch button do it on demand ([docs/controls.md](docs/controls.md)). Next: Matt tries it on a phone.

## CPU rivals and Race mode (2026-12-12, v0.13.0)

Matt asked for excellent CPU rivals with many branching paths (design approved). Five rivals (Pip, Bram,
Sela, Moz, Dot) race you from a grid; each decides every fork (rails, kickers, rooftop line, island sides,
secret lanes, side streets, room lanes) once per race from its tastes and a seeded roll, so lines change
every race. Race is the default mode; Time trial keeps the ghost. Settings: rival level (Chill/Pro/Legend)
and light catch-up. How it works: [docs/rivals.md](docs/rivals.md). Screens: project files `rivals/`.
Next: Matt plays a race; tune per course (`node test/rivals.js`), announcer lines for passes (new clips).

## Where things are

| What | Where |
|---|---|
| Artifact (private) | https://claude.ai/artifact/HSMpUiV2h4aKV8FocjXYw7 · slug `851ca489-27b6-45cf-9262-44a6a712bf4e` · live `1797202032-6820` (v0.39.0). Publish steps: [docs/publishing.md](docs/publishing.md) (ask Matt) |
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
three ways. All published since. Method: docs/course_method.md; tools:
docs/tools.md (`node tools/pl.js audit|shoot|shots|mockcmp`). Matt's rules apply: never cut content because
bots crash; a mocked feature is done only with mock and game side by side.

**Done:** village grown to `identity/village_readable.png` (936b7c1); Glasswing wing slalom +
final wing launch (fab591f); Couloir lantern tree walls + string lights, Trident gantries, per-room scatter
RNG seeded by room name, mill `botLanes` (eec6c20); road and creek run 400/250 into the trees with clearings
(9aec908); Couloir **Ore Line** mine room `Zmine` (f17d702, screens `identity/ore_line.png`); trestle, lift
crossing, power line and truss bridge run off into the trees with clearings (063a0d3, `identity/crossings_all.png`);
First Tracks creek chevrons moved off the pro line (±95). Bots 0 bails on all three courses, respawn 0 failures.

**1. Couloir finish (mine + Mill Row): done 2026-12-12.**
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

## Inspo terrain and props placed on the courses (2026-12-12)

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

- **Rime Temple course** (2026-12-15, v0.52.0, lab only `#lab=rime`, not on the course list; PR 33 from
  `claude/project-thread-gd9u1h`): the Antarctica-inspired course, eight rooms (temple steps, pillar hall, temple drop,
  cavern causeway, sump braid, dead lab, runway with one corner cut). Sunlit Lapis palette (Matt's pick; `#rtpal=` to
  compare). Set pieces: fallen colossi to ride up and launch off (`U:giant`), ziggurat shrines (`U:zig`), cave-in floors
  that give way (room obj `fall`). Every long rail carries rail items (room `bridgeItems` for bridge balustrades). Pro
  110.4 s / 0 bails, clean 143 s / 2. Room `botPath(ds,look,r,skill)` hook, stone bridge decks. `node test/rime.js`.
  [docs/courses/rime.md](docs/courses/rime.md).

- **Ice Coast and the town set pieces** (2026-12-15, v0.50.0, unpublished, PR from `claude/project-thread-8a0y3g`): Matt picked
  set-piece ideas from top-down maps and beat strips of three snow-racing levels (ideas only, our own versions; boards in
  project files `city/`). 13 set-piece rooms, one file each (`src/48_town_<id>.js`, kit `48_town_0_kit.js`): hot springs,
  frozen harbour, dock drop, star fort, airport apron, star roundabout, hull graveyard, elevated line, fence switchbacks,
  event arena, railway river, quay town, refinery finish; each rides alone at `#lab=town_<id>`. **Ice Coast** (`#lab=coast`,
  lab only, not on the course list): nine of them in the reference's order, day into dusk, 51k units, winding 27 deg/km
  like the other courses (berms between rooms, room sway); pro 113.5 s / 0 bails, clean 140 s / 1. Engine: holes can be
  open water (`:w` on X/Y or room `water`, render only, splash FX). Tools: `tools/course-markup.py` (gridded markup map
  over the course-map poster). Matt: "love it". Open: add to the course list (medal times)? hulls as more than obstacles
  (half-pipe hull, capsized wall, bow transfers: offered); rail moves not placed on it yet; four rooms still straight inside.

- **Rail moves** (2026-12-15, v0.49.0, unpublished, PR from `claude/project-thread-f9bhgy`): Matt found long rails (Lantern
  Rampart) passive and picked four ideas ([rails_ideas.md](docs/rails_ideas.md)). On every rail: switch-ups (Z X C V / pad
  grab + stick / touch flick), tap-jump hops that stay on the rail (spin them; hold still ollies off), transfers to a rail
  beside you, and rail items via `R...~bar300,tok560,gap820:90` (bar: hop or knocked off; token: hype + rail speed; gap).
  Trick card, rail tip banner, RAIL MOVES column in the book. `#lab=rails`, `node test/rails.js`. Bots never switch up or
  transfer and only hop items, so pars on the four courses are unchanged (bots, rivals, terrain identical). **Not placed
  on any course yet**: Lantern's placement and `railItems` look (lantern bars, gold lanterns) handed to its thread.

- **Braids and a corner cut on the courses** (2026-12-15, v0.48.0, unpublished, PR from `claude/project-thread-v1mzsw`):
  from [edges_placements.md](docs/edges_placements.md). First Tracks Logger's Cut has two pack ruts through the powder
  (riding a rut is ~0.7 s faster over the room). The Couloir Trident's violet lane is real ice and its magenta rail lane powder,
  so the ice lane is now the fastest line and the rails are how you keep speed in powder. Glasswing timber gets the one corner cut: after the mid K3 the
  run snakes (`br85:110 s90 bl170:110 s90 br85:110`, w180) and `A970` lands on a deck past it. A plain pop at cruising
  speed (~260-290 at the lip) makes it, no pop falls short. Sim: landing on the run in the bends short of the deck now counts as a miss
  (`GAP_HOP`, `GAP_SHORT`). Room scatter keeps out of braid lanes. Pars: Glasswing +2.8 s pro, +3.7 s clean (the snake);
  the others move by about 0.1 s. Images: docs/img/limits/built_*.jpg.
- **Braid and Corner Cut** (2026-12-15, v0.47.0, unpublished, PR from `claude/project-thread-v1mzsw`): two rooms from
  the engine-limits study Matt liked ([engine_ideas.md](docs/engine_ideas.md)). Braid = `t<len>:<surf>@lat0,lat1` lanes
  (ice/pack/powder side by side). Corner Cut = `A<ds>` after a kicker: fly a bend's inside to a painted landing deck;
  plain riding falls short (back before the kicker), tuck+pop or a short boost makes it. Only on `#lab=edges` so far:
  **not placed on a course yet** (Matt: corner cuts sparingly). Bots and rivals ride a corner-cut kicker as a plain
  kicker and never take the gap. Pars on the four courses unchanged (bots identical). Test: `node test/edges.js`.
- **Live course clocks** (2026-12-14, v0.44.1, unpublished): the Pocket Peak finish gate's clock had `0:52.61` painted into
  its voxels, and the summit timing tower `0:00`. Both now show the player's run time, the same number as the HUD (counting
  from the go, frozen on the finish time): `src/65_clock.js` draws each digit as a tiny baked model at its spot on the
  clock face, so it turns and depth-sorts with the prop. A model opts in with a `clock` spec on its `def`. `pl live
  --moment gate|finish` shoots it. Images project files clock/.
- **Per-pixel depth buffer** (2026-12-14, v0.44.0, unpublished): sprites are composited with a depth test instead of one
  sort key each (`src/66_zbuf.js`), on by default, Settings "Pixel-exact depth" off for a slow phone. Fixes rails hidden
  under rooftops (First Tracks village, Mill Row belt), sawtooth seams on bridge decks and chained pieces, rails cut by
  bushes. Props built to overlap get a bias (`ZB_BIAS`). Costs +2 to +3.5 ms a frame on a 4x-throttled phone. Audit tool
  `pl zscan`. Write-up docs/depth_buffer.md, images project files depth/.
- **Shared wind field** (2026-12-14, v0.43.0, unpublished): one wind for the whole mountain, render only, in
  `src/57_wind.js`. It replaces five winds that disagreed. Gust fronts sweep the run, the rider's wake and the stomp ring
  push it. Spray, falling snow, spindrift and smoke follow it, pole flags turn downwind, tree tops lean 1-2 px, and snow
  snakes skate over the snow under every sprite. Rooms can set `wind` / `windK`. `#nowind`, dev-lab slider. Write-up
  docs/wind.md, clips project files wind/ (`pl film ... --wind both`).

- **Glass Caves** (2026-12-12, published in v0.11.0): Matt's ice room for Glasswing, after the Spillway. Ride
  into the glacier through one of three torn openings; roof caps air, icicles drop on the fast meltwater lane, skylight
  big air, arch run, out through the window. `src/63_cave.js`, `node test/cave.js`, lab `#lab=ice`, design
  docs/courses/glass_caves.md, screens identity/glass_caves_mock_vs_game.png. Glasswing pro ~128-135 s now.

- **Terrain from Matt's inspo images** (2026-12-12, 5f3c21a + f61536c): canyons and pits with real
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

- **Terrain gaps** (2026-12-11): partial-width cliffs `D<h>[:len]@lat0,lat1` (Couloir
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
- **Props** (batch 2 published in `1f27`): 24 props, the `P` token,
  hazard bands on solids, chevron boards on gaps, hanging pieces, emitters, the working groomer
  (first mover). See [docs/props.md](docs/props.md).
- **Touch controls**: two-thumb gesture grammar, rewind, haptics, sensitivity,
  classic-buttons fallback. See [docs/controls.md](docs/controls.md).
- **Terrain pass**: `X` crevasses, `K4` mega kicker, `S` secret lanes, hairpin
  switchbacks on Glasswing and Couloir, `M` meander (turning per 10 s now 75/125/126°, was 34/72/67;
  Couloir's longest straight, 33 s, is its half-pipe). Crevasse look per course with an orange
  hazard line and lip poles (Matt's pick). See [docs/terrain.md](docs/terrain.md).
- **Cues and FX**: red air chevrons and run-in arrows, blue berm and pipe paint, lip
  boards, surface blends, off-piste rock; grooves, rooster tail, sparks, snow-capped rails, landing
  bursts.
- **Docs**: CLAUDE.md and docs/ pages.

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
- `node test/playtest3.js`. Published in v0.9.1.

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
poles for crevasse lips. Asked for touch controls built snowboard-first (done) and for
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
