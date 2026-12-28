# Architecture

## Build

`./build.sh` is the whole toolchain:

1. `cat vendor/*.js src/*.js > build/bundle.js`: every file, **in filename order**, into one script.
2. `node --check build/bundle.js`: a syntax check (it does not run anything).
3. `node tools/check-globals.js`: fails when two files define the same global `function`/`var`/`class` or the same
   `def('model')`. One global scope means the later one would silently win (this once turned the course gates into
   slalom poles).
4. Splices the bundle into `src/shell.html` at the `/*@@JS@@*/` marker and writes `index.html`.

`index.html` is the entire game (about 500 KB, most of it the base64 announcer clips). It and
`build/` are git-ignored. Node and python3 are the only tools needed.

Because the files share **one global scope** and run top to bottom, the number prefix is the load
order. A file may call anything at runtime, but at load time (top-level `const`, `def(...)` model
registrations, tables) it can only use what an earlier file defined. Leave gaps in the numbering
for new files; pick the slot by what the file needs at load time.

| # | File | What it holds |
|---|---|---|
| 00 | `vendor/00_util_vox.js` | math (`clamp`, `lerp`), seeded rng, noise and `hashf`, colour helpers, `fmtTime`/`fmtDelta`, the `Vox` voxel builder (`set`, `box`, `snow`) |
| 10 | `vendor/10_stack.js` | sprite-stack baking and drawing: `bakeModel`, `drawBaked`, `drawStackLive` (paints slices in reverse when inverted, so the board base shows in flips), shadows |
| 20 | `vendor/20_models_base.js` | `def(name, opts, build)` model registry with `getModel` caching; base scenery (trees, rocks, cottages) |
| 25 | `vendor/25_snow_models.js` | snow props: snowman, woodpile, blue cottage |
| 30 | `src/30_models.js` | rider Kiko (`riderModel(look, pose)`, 13 poses), kickers (`KICK[1..4]`, `vKicker`), gates, fans, lodge. `vRail`/`railModel`/`RAIL_H` are dead code (rails are segment chains now) |
| 35 | `src/35_props.js` | `PROPS` registry and the first 12 setpiece props; the contract comment at the top. See [props.md](props.md) |
| 36 | `src/36_props_more.js` | second batch of 12 props, hanging pieces, `prHazard` bands, the groomer mover |
| 40 | `src/40_course.js` | the course DSL: `buildCourse(def)`, `COURSES`, `PROP_TOK`, `SURF`, rail splines (`bakeRail`, `railAt`, `railProject`), terrain (`bakeTerrain`, `terrainAt`, `groundAt`), `locate`, `trackPoint`, `crackAt`, `secretAt`. See [course-dsl.md](course-dsl.md) |
| 45 | `src/45_world.js` | `buildWorld(C)`: places trees, props, kickers, banners and rail segment chains; object flags `OB_*`; a CSR spatial grid with `forNear`; `W.movers`. Scatter draws from `rndKey(seed, kind, slot...)`, one random stream per slot (forest step and side, room scatter candidate, edge row), so adding or rejecting a piece never moves the others. |
| 48 | `src/48_mountain_cliffs.js` | `cliffs`, `cliffTiers`, `mtSet`, `mtStand`: the small mountain's cliffs and the helpers that set its scenery |
| 48 | `src/48_mountain_run.js` | `MOUNTAIN`: the small mountain's course def, top to bottom round the plaza, the fourth course (`49_lab.js` pushes it onto `COURSES`). `runSeq`, `mtDress`: how its sections are written |
| 48 | `src/48_mountain_plaza.js` | `plazaBeats`, `plazaLong`: its plaza at the picked scale, for Pocket Peak and on its own (`LAB.plaza5`) |
| 48 | `src/48_mountain_models.js`, `src/48_mountain_models2_*.js` | the small mountain's real `mt_*` models: lodge, tents, cliffs, stands, chalets, signs, lift and coaster frames |
| 50 | `src/50_sim.js` | the simulation: rider physics, tricks, grinds, bails, collisions, movers |
| 51 | `src/51_bots.js` | the bot driver: `botInput`, `botRailPlan`/`botRailLat`, `solidProp`, `simulateBot`, `SIM_W`/`SIM_T` |
| 51 | `src/51_run.js` | a run: `makeRun`, `gridPoint`, `stepRun` (countdown, gates, splits, finish), `corralFence`, `finishInput` |
| 52 | `src/52_rivals.js` | CPU rivals: route map, brain hooks into `botInput`, skill, catch-up, the race (`raceStart`/`raceStep`/`raceBump`/`raceOrder`). See [rivals.md](rivals.md) |
| 53 | `src/53_pars.js` | medal-time bot runs: `PARS_BUILT`, ridden at build time by `tools/pars.js` (build.sh); else one worker per course at boot, kept in localStorage by script hash (`parsStart`, `parTimes`, `parsWhen`); `GAME.par` turns them into medal times |
| 56 | `src/56_cam.js` | the camera: units on screen (`viewSize`), where the rider sits (`updateCam`, `CAM_LOW`), world to screen (`camMatrix`, `scrX`/`scrY`). No DOM, so `test/sight.js` can use it |
| 58 | `src/58_cues.js` | readability paint on the snow (see [terrain.md](terrain.md#painted-cues)) |
| 59 | `src/59_light.js` | soft night light: light drawn in headroom, hue-kept soft cap, world-locked 4×4 Bayer bands (`LIGHTFX`, `LGAIN`; [glow.md](glow.md)) |
| 60 | `src/60_render.js` | chunked ground painting (a course def with `wide: true` paints past 300 from the line, for desktop windows), crevasse looks, particles, rider and ghost drawing, night lighting, weather (`makeMinimap` is unused; the HUD run strip `#h-strip` is in `80_ui`) |
| 62 | `src/62_fx.js` | interaction details: grooves, rooster tail, sparks, landing bursts (render only) |
| 65 | `src/65_clock.js` | live clocks on props: a model def with a `clock` spec (mt_fin_sign, mt_timing) shows the run time, the HUD's number, as per-digit baked models drawn after the host (render only) |
| 66 | `src/66_zbuf.js` | per-pixel depth buffer for the sprite pass (on by default, Settings > Pixel-exact depth): compact atlas copies from `bakeModel` (`zbKeep`), slice heights per cell (`zbCellK`), the compositor, depth bias for props built to overlap (`ZB_BIAS`). See [depth_buffer.md](depth_buffer.md) |
| 64 | `src/64_paint_worker.js` | paints the ground on a second thread (`paintAway`); falls back to `paintAhead` in 60 |
| 70 | `src/70_audio.js` | procedural WebAudio SFX and music; `say(id)` plays announcer clips |
| 72 | `src/72_voice_data.js` | **generated** base64 MP3 clips (`VOICE_DATA`, `VOICE_TEXT`). See [voice.md](voice.md) |
| 74 | `src/74_title_art.js` | **generated** by `tools/title.js`: `TITLE_ART`, the start screen's sprites (logo letters, Kiko from behind, the ledge, clouds, landmarks). See [tools.md](tools.md#start-screen-art-toolstitlejs) |
| 75 | `src/75_title.js` | the start screen: `TITLE.show / drop / back / hide / tick`, on its own canvas (`#title`). Play makes Kiko jump and the clouds hide the change of screen. Drawn by `menuFrame()` in `90_main.js`; its buttons are `MENU.title` |
| 76 | `src/76_mtn_data.js` | **generated** by `tools/mountain.js`: course centre lines, landmark voxels and Kiko's frames for the mountain |
| 77 | `src/77_mtn.js` | the mountain: `mtnEngine(canvas, post)` draws the level select and the ride in. No page and no game state in it, so it runs on a worker (this file and 76 as text). `MTN_SPOT` says which side each course is on. Its messages are listed at the top |
| 78 | `src/78_mtn_host.js` | the page's half: `MTN.open / ride / key / sync / warm`, the name sign, buttons, dragging. See [the loading screen](#menus-and-the-loading-screen) |
| 80 | `src/80_ui.js` | save (`SAVE`, `localStorage`), HUD, menus (title, courses, help, settings, pause, results), medals. HUD v2 (v0.35.0): run strip `#h-strip` is a mostly vertical line with a few bends (`stripShape`) carrying rival dots, segmented hype bar, loud stamps (`#h-stomp` STOMPED under the callout, `#h-airL/R` AIR! pops, `#h-send` SEND IT, `#h-boost` BOOST stack), `#h-edge` tag for the nearest off-screen rival, place number only |
| 82 | `src/82_teach.js` | trick teaching: input mode (key/pad/touch), the How to ride card, first-run kicker lessons, the trick book. See [controls.md](controls.md#teaching-tricks-src82_teachjs-v0360) |
| 85 | `src/85_touch.js` | touch mode switch, haptics and the two-thumb gestures; `touchGesture()` is pure. See [controls.md](controls.md) |
| 86 | `src/86_easytouch.js` | the default phone controls: steering slider, BOOST, JUMP / TRICK; `ezRead()` is pure |
| 84 | `src/84_keys.js` | keyboard steering: `keySteer()` eases the board straight when no arrow is held; pure. See [controls.md](controls.md#keyboard) |
| 87 | `src/87_pad.js` | game controllers: `padPoll()` once a frame, `padRead()` is pure, glyphs, rumble, menu focus. See [controls.md](controls.md#controllers-src87_padjs) |
| 90 | `src/90_main.js` | input (`readInput`), the `GAME` state machine, building a course a slice at a time (`GAME.load`), interpolation, ghost playback, the rAF `frame` loop, `boot` |
| | `src/shell.html` | HTML, CSS and HUD/menu markup |

## Data flow

```
COURSES[i] (script string)
   └─ buildCourse(def) ──> C: centre line as typed arrays (x, y, a, hw, gr, sf, bank...) + C.F features
        └─ buildWorld(C) ──> W: placed objects, spatial grid, movers, emitters
             └─ makeRun(C, W) ──> run: rider, countdown, splits, ghost recorder
                  └─ stepRun(run, readInput())  at 120 Hz
                       └─ renderFrame(G, dt)    at display rate, interpolated
```

- **Course space.** Everything on a course is addressed as `(s, lat)`: `s` is distance down the
  centre line (sampled every `STEP` = 4 units), `lat` is the sideways offset, positive to the
  right. `trackPoint(C, s, lat)` turns that into world x, y; `locate` goes the other way (with a
  hint, and a global fallback bounded to 120 samples so a big air across a hairpin can't skip
  course). `groundAt` gives height and slope at any point, terrain shapes included.
- **Units.** 1 world unit = 1 voxel. Cruising speed is about 300 u/s; km/h on the HUD is speed × 0.22.
- **Camera.** Downhill is always up the screen, with look-ahead (`V.leadK`, 1.15 on touch).

## The sim (`50_sim.js`, `51_run.js`, `51_bots.js`)

- Fixed step `DT = 1/120`. Tuning constants live in `PH`. Keep it deterministic: the bot pars and
  ghosts depend on it.
- `makeRider` → `stepRider` dispatches ground, `stepAir`, `stepGrind` and `stepBail`.
- **Switch.** Either board end can lead. `r.sw` comes from travel vs facing; `land` snaps to the
  nearer end; switch take-offs score "Switch ..." at ×1.2.
- **Rails.** `tryMount` catches a rider riding into a rail's low end or landing on it (capture
  radius 14 on the ground, 16 in the air + 0.02 × speed, magnet pull); `startGrind`/`stepGrind`
  follow the spline; `endGrind` leaves along the end tangent. **Rail speed rule** (Matt, 2026-12-14): on a rail you
  ride `PH.railK` (1.25) × your entry speed, reached in ~0.3 s and held (slope nudges it, boost raises it), so the
  grind line is the fast line. A bridge's guard rails (`guard: true`, `bridgeRails` in 40_course) keep the old slow
  rail physics, because the BIG AIRs after them were built for that run-in speed.
- **Tricks.** Scored on landing (`scoreTrick`: clean, sketchy or bail). Combo multiplier up to ×8,
  banked after `COMBO_HOLD` = 2.6 s on the ground. Trick points fill HYPE, which feeds boost.
- **Bails and respawn.** `bail(r, msg, respawn)`. Out of bounds: past hw+24 is deep snow (heavy
  drag); more than `OOB_T` = 2.5 s past hw+60 bails "OFF COURSE"; past hw+420 on the ground bails
  at once. Respawn is at the last spot you were cleanly on the run (`r.gi`, `r.glat`). Crevasses
  bail "CREVASSE" and respawn past the crack. The touch rewind button calls `bail(r, 'REWIND', true)`.
  A fall into a crevasse with a kicker puts you back in line with that kicker. Down twice without getting 160 units past one
  spot (`TRAP_N`, `TRAP_R`), the reset looks for a lane that runs clear past it instead (`respawnRound`), off rails with bars;
  down four times (`TRAP_OVER`), it puts you just past the spot (`respawnPast`), the only reset that moves you forward.
- **Collisions.** `collide` checks `W` objects near the rider (`forNear`); knockable props fly off
  (`W.knocked`); `OB_HANG` only hits a rider whose head reaches it; `OB_BOUNCE` launches;
  `collideMovers` handles the groomer.
- **Runs.** `makeRun`/`stepRun`: countdown, splits at `c` gates, finish, ghost recording (every 4th
  step, 6 numbers).
- **Bots.** `botInput(C, r, skill, mem)` with skill `'clean'` or `'pro'`; `botRailPlan`/`botRailLat`
  pick rail lines; bots steer round solid props and jump cracks; `simulateBot` runs one headless.
  Medal pars (`GAME.par` in `90_main.js`) come from bot times.

## Rendering (`60_render.js`)

- The ground is painted into 128 px chunks (`chunkJob`) before they come into view, with cue paint and
  crevasses mixed in. A worker does it (`paintAway`, `64_paint_worker.js`): it runs this same script up to the
  `70_audio.js` banner and builds the course again from its def id and script. So a file the painter or
  `buildCourse` needs must sort before 70, must not touch the page as it loads, and its result must depend only on
  the course and the position. Without a worker (starting, broken, not allowed) the page paints a few rows at a time
  inside a time limit (`paintAhead`, `CHUNK_MS`). Anything the painter calls runs for every pixel of ground, so keep
  it cheap. `trimChunks` evicts old ones.
- Objects are sprite stacks: baked at 32 angles (`drawBaked`), or drawn live (`drawStackLive`) for
  the rider. With `ZB.on` (the default) the sprite pass goes through `66_zbuf.js` instead: every sprite pixel
  carries its own depth, so long and tall things (rails over roofs, bridge decks, banners) order per pixel. The
  sort below still runs and decides ties and where canvas-drawn reliefs slot in. The rider scales with height above the ground (up to ×1.45); the shadow stays on the
  ground.
- `TOD` holds day, dusk and night palettes; night adds floodlights.
- **Feel pass (v0.46.0, project files `feel/`).** Portrait camera: rider at `V.ay` 0.74 H plus a lead of 0.28 × speed
  (cap 150), so the rider sits ~85% down at speed and you see further without zooming out. `drawTells` puts a pixel
  chevron on the top edge for kickers (red) and rails (lemon) up to ~2.4 s ahead. `cueSurface` paints faint seams and
  specks *across* the fall line so speed reads as texture streaming past. Landings punch the camera down (`cam.punch`,
  bigger with air time) and squash the rider (`cam.squash`); stomps add a short shake (Matt: no freeze-frame). Grinds
  throw sparks out the sides and always show speed lines. Speed lines move per second, not per frame.
- `FXLEVEL.v` (settings) scales shake, speed lines and boost tint. `CUE.on` and `FXD.on` toggle the
  cue paint and interaction FX.

## Save data

`localStorage` key `powderline.v1` (bests, settings `SAVE.set`), ghosts under
`powderline.ghost.<courseId>`. `applySettings()` pushes settings into audio, FX and touch.
`localStorage.clear()` resets everything.

## Menus and the loading screen

No course is built until one is ridden: `frame()` hands every frame to `menuFrame()` while a menu is up, and `GAME.G` is
null until the first run. The start screen (`TITLE`) and the level select (`MTN`) each have a canvas under `#menu`.

Pressing Ride calls `MTN.ride(i)`: the camera pushes into the run and Kiko's place on the line is how much of the course is
built. Three things keep that moving:

- **The mountain is drawn by a worker** that owns the canvas (`transferControlToOffscreen`). Without worker canvases, or if
  the worker breaks, `mtnEngine` runs on the page instead. `#mtn=here` in the address forces that, to test it.
- **`GAME.load` builds in turns** of 30 ms (20 without the worker). `buildWorld` runs with `BAKE_LATER` set, so `bakeModel`
  only notes what to bake; the bakes are then worked off through `bakeSteps`, which can stop inside a model. Same pixels.
- What is left in one piece is `buildCourse` + `buildWorld` without the bakes (0.3 to 1.2 s in the cloud, a fraction of that
  on a real computer) and the first `renderFrame`. The worker draws through both.

Nothing is built ahead while you browse: a built course holds 120 to 330 MB (Winter Capital about 890) and none is let go.
**Next run** on the results screen follows the mountain's easy-to-hard order (`MTN.next`) and rides in the same way: the mountain
fades in at the course just ridden and Kiko travels to the next gate. Any mountain course that still has to be built gets it too,
wherever it's started from. Retry and Restart start at once. Lab courses are not on the mountain, so they get a plain
`Waxing boards n%`.
