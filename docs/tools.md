# Dev tools: `pl`, look at the game and check a change

**Use this first.** `node tools/pl.js` is the one command for seeing Powderline the way a player does and for
checking a change before you report it. It replaces the hand-rolled Playwright scripts earlier threads wrote
each time (and their gotchas: load hangs, blank chunks, `window.GAME`, `page.screenshot` hanging, the attract
loop moving the rider). Everything here only reads the game; nothing changes how it plays.

```sh
node tools/pl.js help
```

| Command | Needs | What it answers |
|---|---|---|
| `pl list <course> [--type room,prop,...]` | node | What is where: rooms, props (`tok#n`), kickers, rails, crevasses, drops, islands, secret lanes, with `s` and `lat`. Start here to pick a target |
| `pl shoot <course> <target> [opts]` | Chrome | One frame as the player sees it, or centred on a target, zoomed, any time of day, with overlays, with a temporary script edit |
| `pl shots <file.json> [--grid f.png]` | Chrome | Many shots in one browser, plus an optional labelled grid |
| `pl mockcmp <course> <target> --mock <mock.png\|layer.js>` | Chrome | Mock and game side by side at the same frame (Matt's rule for calling a mocked feature done) |
| `pl compare a.png b.png [...] --labels a,b` | Chrome | Any images side by side, same height, labelled |
| `pl live <course> --s N [--moment flip\|grab\|air\|stomp\|rail\|gate\|finish] [--flip back\|front] [--view 390x844]` | Chrome | The real game loop with the HUD (trick names, STOMPED!, hype), the pro bot riding the player and, with `--flip`, flipping on every air. Pauses at the moment and screenshots the page at 2x. For README and hero shots (shoot draws the world only). `--skip n` skips the first n matches |
| `pl clip <course> <target> [--secs 4] [--moment stomp\|flip\|rail\|...] [--hud] [--vs '<opts>'\|--vs-ref <ref>]` | Chrome, ffmpeg | A video clip, MP4 + GIF, of the bot riding: clock stepped, so the same options film the same ride in any build. Around a moment, with the HUD, or as an A/B side by side (two settings, two commits, wind off/on). See [Clips](#clips-pl-clip). `pl film` is the same command |
| `pl sheet props [--only a,b] [--tod night]` | Chrome | Contact sheet: every prop alone on a flat strip, in the real renderer |
| `pl zscan <course> [--every s] [--top n] [--throttle 4] [--pairs [n]] [--pair-shots re] [--probe x,y]` | Chrome | Per-pixel depth vs the old sorted draw (docs/depth_buffer.md): renders sampled race frames both ways, saves the frames that differ most, times both. `--pairs` lists every model pair whose order depth swaps ("A > B": depth keeps A in front of B); `--pair-shots` saves a close crop for pairs matching the regex. Run it after adding a prop: a pair that looks wrong gets a `ZB_BIAS` line in `src/66_zbuf.js` |
| `pl audit [--course c]` | node | Unplaced props and prop models, solid prop pieces on the natural line, crossings whose ends stop at the piste edge, what the bots hit |
| `pl line [--course c] [--no-world]` | node | Clearable-line report: per room, does the pro bot ride it with 0 bails? |
| `pl pack` | node, on the Mac | Builds, then tars the working tree + `index.html` into `build/sync.tgz` for a cloud thread |

`list`, `audit` and `line` load `vendor/` and `src/` straight into a node `vm` (like `test/bots.js`), so they run
anywhere with node, including through the device folder. The render commands load the built `index.html`
into Chrome with Playwright. Matt's Mac VM has no Chrome and no network for npm, so **render in the cloud
container**, which has both (`/usr/bin/google-chrome`, Playwright under `/opt/node-tools`).

## Workflow from a cloud thread

```sh
# 1. on the device (device_bash, in the powderline folder)
node tools/pl.js pack                 # ./build.sh + build/sync.tgz (working tree, so uncommitted edits too)
# 2. stage build/sync.tgz into the container (device_stage_files), then in the container:
mkdir -p ~/pl && tar -xzf /mnt/user-data/uploads/powderline/build/sync.tgz -C ~/pl
cd ~/pl && node tools/pl.js shoot first --room village --overlay line,props
```

Shots default to `/mnt/project-files/shots/` in the cloud (so you can attach them) and `build/shots/` locally;
`--out` sets the file. Each shot also prints a JSON line: the target's `s` and `lat`, its room, the rider's
`s`, the view size, and **what is in frame** (`inView`: model name counts; `props`: prop, kicker and rail ids).
Read that JSON before you look at the picture, and look at the picture before you say anything about it.

After you edit `src/` on the device, run `pl pack` again and re-extract. `pl` rebuilds `index.html` itself when
`src/` is newer and `build.sh` works where it runs.

## Targets

Pick one. `pl list <course>` shows the ids.

| Flag | Means | Camera default |
|---|---|---|
| `--s 12000` | distance along the course | rider: the player's camera with the rider at that `s` |
| `--pct 40` | percent of the way down | rider |
| `--room village [--at 0..1]` | the middle of a room (or a fraction through it) | target |
| `--prop mill#1` | a placed prop by short token and number (`--prop sawmill` takes the PROPS key too) | target, aimed at the middle of its pieces (`--anchor` for the anchor point) |
| `--feat kick#3` | any `list` id: `kick#n`, `rail#n`, `crack#n`, `drop#n`, `gate#n`, `island#n`, `secret#n` | target |
| `--model lamppost#2` | the n-th placed object whose model name starts with that | target |

Courses: id (`first`, `glass`, `couloir`), name prefix, index, or `strip:<script>` for a throwaway course,
for example `strip:w240 g0.25 s500 Pstilts s700`.

## Shot options

| Option | Effect |
|---|---|
| `--cam rider\|target` | `rider`: where the game's camera would be with the rider at the spot (lead and all). `target`: the camera centred on the target, the rider riding in `--ahead` units (default 110) before it |
| `--zoom Z` | 2 = twice as close, 0.5 = twice as much ground. 1 is exactly the phone's view |
| `--frame phone\|landscape\|square` / `--view WxH` | phone is the real portrait world view (236 × 509 units), landscape 635 × 295. `--view` in world units |
| `--bezel` | draw a phone outline round the frame (for showing Matt) |
| `--tod day\|dusk\|night` | time of day for this shot only. Rooms keep their own ambient and light pools whatever the time of day (Couloir stays violet); `--no-room-light` drops them too |
| `--glow classic\|soft\|full` | night light path for this shot only ([59_light.js](../src/59_light.js), [glow.md](glow.md)): `classic` the smooth additive pools, `soft` soft-capped + Bayer at half res (the default), `full` the same at full res |
| `--lat L`, `--rider-lat L`, `--ang rad` | move the target or the rider across the run; turn the camera |
| `--bot pro\|clean\|none` | who rides the rider there (default pro, so it arrives with real speed, lean and spray) |
| `--overlay ...` | `line` (where the pro bot (green) and the clean bot (blue) ride, bails marked ✗), `edge` (piste edges), `props` (ids and `s`), `solids` (red collision rings, on and beside the piste), `s` (ticks every 100), `rooms` (room starts), `inview` (legend of models in frame), or `all` |
| `--replace 'old=>new;;a=>b'` / `--script '...'` | try a course-script edit for this shot only; nothing is saved. Errors if `old` isn't in the script |
| `--mock layer.js [--mockdata f.json]` | evaluate a throwaway mock layer (like `tools/mockup/layer.js`) before the shot (`clip` takes it too); the JSON is merged into `window.SHOT` |
| `--until air\|spin\|grab\|flip\|rail\|jump\|land\|stomp\|trick\|bail` | keep riding the bot past the spot (up to 6 s) until that moment: well off the snow, mid-spin, grabbing, mid-flip or grinding. `--until-delay 0.3` rides that many seconds more, `--until-skip 1` skips the first match. For hero shots: `pl shoot couloir --s 48590 --cam target --ahead 170 --until grab --frame landscape` |
| `--px N` | output long side (default 1400; scaled up nearest-neighbour, so pixels stay crisp) |
| `--html f`, `--out f`, `--no-caption`, `--title t` | |

Examples:

```sh
pl shoot couloir --prop mill#1 --zoom 1.5 --tod night --bezel              # what the mill looks like on a phone
pl shoot first --pct 62 --overlay line,solids,edge                          # is anything sitting on the line here?
pl shoot glass --room wing --zoom 0.5 --overlay rooms,props                 # overview of a whole room
pl shoot first --s 9000 --replace 'Plog@-100=>Plog@-60'                     # try moving a prop before editing src
pl shoot strip:w240\ g0.25\ s500\ Ptrestle\ s700 --prop trestle --zoom 0.7  # a prop on its own
```

A shots file (`pl shots shots.json --grid sheet.png`):

```json
{ "title": "Couloir rooms at night", "cols": 4,
  "defaults": { "course": "couloir", "zoom": 0.8, "bezel": true },
  "shots": [ { "name": "lantern", "room": "lantern" }, { "name": "mill", "room": "mill", "at": 0.3 },
             { "name": "mill-day", "room": "mill", "at": 0.3, "tod": "day" } ] }
```

## Markup maps (`tools/course-markup.py`)

A whole course on one sheet for Matt to mark up after playing it: the course-map poster with a lettered grid (one letter
per column, rows every 600 units, cells named like B7), room names at each door, and tags for kickers (K), rail starts
(R), holes and water (W), drops (D) and checkpoints (CP). He draws on it or sends a list ("C4: ...") in one go.

```sh
node tools/course-map.js --lab coast --out build/maps        # poster + lab_coast.layout.json
node tools/pl.js list lab:coast --json > build/maps/lab_coast.list.json
python3 tools/course-markup.py build/maps/lab_coast --out /mnt/project-files/<dir>/coast_markup.png
```

## Clips (`pl clip`)

Video of the game for the README, a trailer, or a before/after in a PR. The bot rides, the clock is stepped (120 Hz
sim, exactly `120/fps` steps a frame, `Math.random` seeded), so a clip is the same every time and two builds or two
settings film the same ride frame for frame.

```sh
node tools/pl.js clip first --s 12000 --moment stomp                     # 4 s around the first stomp past s 12000
node tools/pl.js clip first --s 12000 --moment stomp --hud --dpr 2       # the real game with its HUD (STOMPED!, trick names)
node tools/pl.js clip couloir --prop mill#1 --frame landscape --secs 6   # fixed camera on a prop, rider riding through
node tools/pl.js clip first --s 36750 --secs 3 --vs-ref a9ae034^ --labels before,after   # before/after a commit
node tools/pl.js clip couloir --room mill --tod night --vs '--glow classic' --labels soft,classic   # one option changed
node tools/pl.js clip first --s 5000 --wind both                         # wind off / on (needs 57_wind.js in the build)
```

| Option | Meaning |
|---|---|
| target | any shoot target: `--s`, `--pct`, `--room`, `--prop`, `--feat`, `--model`. `--s`/`--pct` follow the rider (the player's camera); the others hold the camera on the target with the rider coming from `--ahead` units before it, like `shoot` |
| `--secs 4`, `--fps 30` | length and frame rate (fps must divide 120: 15, 20, 24, 30, 40, 60) |
| `--moment m` | `air`, `spin`, `grab`, `flip`, `rail` (states) or `jump`, `land`, `stomp`, `trick`, `bail` (events): the clip is built round the first one after the target. `--pre 1.5` seconds before it (default 1.5 with a moment, 0 without), `--skip n` skips the first n, `--within 10` seconds to look |
| `--flip back\|front` | the bot holds a flip on every air (as `pl live`); flips often don't come round in time on small kickers, so expect bails |
| `--rivals` | the five CPU rivals race too (seeded grid); they bump the bot, so the ride differs from a solo clip |
| `--bot pro\|clean`, `--seed n` | which bot rides; the random seed (rival grid, particles, shake) |
| `--hud` | the real game loop (`frame()`) in a page `--view 390x844` CSS px at `--dpr 1` (2 for README), screenshotted each frame, HUD and its CSS animations stepped on the same clock. Without it, the shoot renderer: the world only, the low-res canvas (one pixel a world unit), and all shoot view options (`--zoom`, `--frame`, `--view`, `--tod`, `--glow`, `--replace` ...) |
| `--vs '<opts>'` | a second panel on the right: the same clip with these options changed (`--vs '--tod night'`, `--vs "--replace 'a=>b'"`, `--vs '--bot clean'`) |
| `--vs-ref <ref>` | a second panel on the left: the same clip in that commit's build. Built once into `build/ref/<sha>` (a detached `git worktree`; `git worktree prune` after deleting the folder) |
| `--wind both` | wind off / wind on, on a build that has the shared wind field (`--wind on\|off` for one panel) |
| `--labels a,b` | panel labels (defaults: the ref and `now`, `A` and the `--vs` text, `wind off`/`wind on`); `--title t` labels a single clip |
| `--scale 2` | nearest-neighbour upscale for the MP4 (default 2 for world clips, 1 for `--hud`) |
| `--gif-fps 15`, `--gif-scale s`, `--colors 256` | the GIF: 15 fps, native pixels for world clips (half size for `--hud --dpr 2`), one palette for the whole clip |
| `--format mp4,gif`, `--crf 14`, `--out f`, `--keep` | which files; MP4 quality; output path without extension (default `/mnt/project-files/clips/` in the cloud, `build/clips/` locally); keep the PNG frames |

It prints the files and a JSON line per panel: where the anchor was (`anchorS`, `anchorT` in run seconds), the room,
and the clip's events with their times (tricks, stomps, landings, bails, grinds), so you can pick `--pre`/`--secs`.
When A/B panels ride differently (the change moved the bot), it says so.

Encoding follows the notes in docs/glow.md: integer nearest-neighbour upscale, H.264 at CRF 14 with `-tune animation`
(flat colour and dither stay crisp), and for GIFs `palettegen` + `paletteuse=dither=none` (the frame is already pixel
art; a second dither muddies it). Sizes seen: a 5 s fixed-camera world clip at 2x, 1 MB of MP4; a 3 s A/B over First Tracks' corduroy, 5 MB MP4
and 4 MB GIF; a 4 s `--hud --dpr 2` clip, 5.5 MB MP4 and 6 MB GIF. Corduroy, snowfall and speed lines cost the most. For a README, prefer the MP4 (GitHub plays it) or a short GIF.

How it works: `PLX.clipStart` rides the sim alone to find the anchor tick, restarts with the same seed,
fast-forwards to the first warm-up frame (half a second, so particles and the camera settle) and returns.
`PLX.clipFrames(n)` then steps and renders: world clips hand back the canvas as PNG data URLs in batches of 30,
`--hud` clips call the game's own `frame(now)` with a stepped `now`, pause every `document.getAnimations()` entry
and advance its `currentTime` by the frame time, and pl screenshots the page. ffmpeg (on the cloud container) does
the rest; labels are drawn in the page, so no ffmpeg font support is needed.

## Mock vs game

Matt's rule (2026-12-12): a mocked feature counts as done only with the mock and an in-game screenshot side by
side, at the same intensity. So:

```sh
pl mockcmp first --room village --at 0.3 --zoom 0.6 --mock /mnt/project-files/identity/village_readable.png --mock-crop x,y,w,h
pl mockcmp couloir --room mill --mock tools/mockup/layer.js --mockdata shots/mill_layer.json   # an in-engine mock layer
```

`--mock-crop` picks one panel out of a mock sheet, in the source image's pixels (not the size it is shown at;
`mockcmp` prints the mock's size). Frame the game shot like the mock before judging: same room and `--at`,
`--frame landscape` for a landscape mock panel, a `--zoom` that shows the same amount of ground, same `--tod`.
A portrait phone frame next to a wide mock panel makes the game look emptier than it is. Post the composite and say
plainly what the game still lacks against the mock; don't call it done if it is watered down.

## Audit

`pl audit` is the check for three mistakes earlier passes made:

- **Built but never placed.** Every `PROPS` entry no course places, and every `prop_` model no world uses
  (some models are parts built per use: check before calling them unused).
- **Placed on the racing line by accident.** The natural line is where the bots ride with no scenery in (they
  don't steer round props then). Each solid piece of a placed prop within 10 u of it is listed, split into: not
  an obstacle by role (likely a mistake), the solid part of a grindable prop (check the way on and off), and
  obstacles and gates (meant to be there). Solid room scenery on the piste and on the line is listed too
  (villages and tree islands are skipped: they are streets by design). `--near N` changes the 10 u.
- **Crossings that stop dead at the edge.** For props that span the run (sized from the half-width, a `span`
  option, or pieces on both sides), how far each end reaches past its piste edge. Under `--margin` (24 u) is
  flagged `FIX` with the shoot command to look at it.

Each line ends with a `pl shoot` command that frames the problem. Look before you change anything.

## Clearable line

`pl line` rides the pro and clean bots with the scenery in and reports per room (or per checkpoint section on a
course without rooms): the pro's time in the room, kickers and rails, pro bails (`CLEAR` when none), clean-bot
bails, and how much of the room the pro spends in the air and on rails.

**Read it the way Matt asked (2026-12-12):** bots prove a clean line exists, nothing more. A room is fine when the
pro clears it. Clean-bot or test-rider crashes are never a reason to cut or soften content: hard is fine,
near-impossible is bad, boring is worse than hard. If the pro bails, first check the bot (it may just not know a
new line yet: see `roomBotLat` in `47_rooms.js`), then the placement.

## In-game dev lab (src/89_dev.js)

For Matt (and anyone driving the game by hand): a hidden dev mode inside the game itself.

- **Turn it on:** `?dev` or `#dev` in the URL, any `#lab=...` link, or a 1 s long press on the title logo (it
  sticks, in localStorage `powderline.dev`; the panel's "dev mode off" clears it). Players never see it.
- **Title:** a **Dev lab** button opens the lab menu: the hidden `LAB` courses from `49_lab.js` (pushed onto
  `COURSES` only when picked) and every real course.
- **In a run:** the **DEV** chip on the left (or the `` ` `` key) opens the panel:
  course picker and restart; jump to any room, prop, kicker, rail, crevasse, drop or gate, or a typed `s`/`lat`, ±500;
  time 1× / 0.5× / 0.25× / 0.1×, pause (`\`) and frame step (`.`); free camera (`F`, drag to pan, wheel or `-`/`=`
  to zoom 0.25–4×); overlays matching `pl shoot --overlay` (solids, bot lines with bails, labels, room starts, s
  ticks, edges); a time-of-day slider blending day, dusk and night; no-bail (landing, rail and hit bails are skipped,
  crevasses and off-course still reset); the pro bot as a ghost; a readout (fps, frame ms, chunks, objects,
  particles, view size, s, lat, speed, room); **copy spot**, which gives the matching `pl shoot` command and a deep link.
- **Deep links:** `#dev&course=<id>&s=<n>[&lat=<n>][&zoom=<z>]`, plus `&lab=terrain` for a lab course. Add `&mute` to silence
  that page only (your saved sound setting is left alone). **Claude threads: always use it when testing in the browser.**
- **Tweak mode** (light, not an editor): pauses and frees the camera, then shows handles. Yellow squares are
  point features (props, kickers, rails, inflatables, banners, crevasses, islands, terrain tokens): drag along to
  move them in `s` (the script's `s` or arc token is split around the new spot) and across to change `@lat`. Cyan
  dots are turns: drag sideways to bend more or less (degrees). White bars are `w` widths: drag out or in. Each
  release rebuilds the course live (bot lines, solids, medal times) and keeps the camera where it was. **Export**
  copies the change list, the full new script and a `pl shoot --script` command; it is also kept in localStorage
  `powderline.tweak.<course id>`. **Revert** restores the original. Nothing is written into source: a thread applies
  the exported script to `40_course.js` or `49_lab.js` and commits it.
- **How it hooks in:** it wraps globals instead of editing other files: `frame` (a virtual clock for slow-mo and
  pause), `updateCam` (free camera), `bail` (no-bail), `MENU.title` (button, long press) and, after boot,
  `GAME.start` (ghost, time of day, zoom). `GAME` is declared after this file, so only code that runs later may
  touch it. Headless tests skip the file's body (`typeof window`).

## How it works (for changing the tool)

- `tools/pl.js` is the CLI: argument parsing, the node `vm` loader, Playwright, file output, image composition
  (done in the page's canvas, so no Python or image library is needed).
- `tools/pl/plx.js` defines `PLX`, loaded after the game files in both places: `courseIndex`, `patch` (temporary
  script/tod edits), `targets`, `resolve`, `ride` (bot path sampled by `s`), `solidPieces`, `crossings`, and in
  the browser `setView`, `shoot`, `overlay`, `caption`, `bezel`.
- In the browser it stubs `requestAnimationFrame` before the page loads (the attract loop never runs), waits for
  `GAME.G` after `domcontentloaded`, sets `G.chunkBudget` high so every chunk paints in the first frame, drives
  the bot with `stepRun`/`botInput` with `renderFrame` stubbed, sets the canvas size directly (`setView`, one
  canvas pixel per world unit), then renders 12 frames and reads `V.cv.toDataURL()`. After a `--mock` shot it
  reloads the page, since mock layers monkey-patch the game. Speed lines are left out of a shot (frozen, they read as
  pink scratches); pass `speedLines: true` in a shots file to keep them.
- Course edits (`--replace`, `--tod`) are undone after each shot and the cached course is dropped.
- New course tokens, props and rooms need no change here: targets come from `C.F` and `roomsOf`, props from
  `PROPS` and `PROP_TOK`.

## Start screen art (`tools/title.js`)

`node tools/title.js` renders the start screen's sprites from the game's own models (with `tools/thumbs/render.js`) into
`src/74_title_art.js`. Rerun it after changing Kiko, the pagoda, the lighthouse, the glass wing or the hoodoo tower.
Names starting `w` / `p` are the landscape / portrait sizes. The letter shapes are in `tools/title/glyphs.json` (the logo
font sampled 30 cells tall). This renderer mirrors lettering painted on a model, so flip a model that carries words.

## The mountain's data (`tools/mountain.js`)

`node tools/mountain.js` writes `src/76_mtn_data.js` for the level select: each course's centre line (61 points), the
landmarks (the game's models, shrunk and turned; the list is in the tool) and Kiko's frames. About 4 s, pure node. Rerun it
after adding or reshaping a course or changing a listed model. A new course needs a side of the mountain first (`MTN_SPOT`
in `src/77_mtn.js`), then a giant landmark (`G(...)` in its landmark section). `node test/mtn.js` says what is missing.

## Course thumbnails (`tools/thumbs.js`)

The course cards had one small invented scene each until v0.67.0, when the mountain replaced them; the scenes and the
renderer stay for docs and as the source of sprites (`tools/title.js` and `tools/mountain.js` use it). Each is a side-on (horizontal camera) voxel diorama built from
that course's own models, with Kiko doing the course's move. `node tools/thumbs.js [id ...]` renders them (~1 s each,
pure node, no browser) into
`build/thumbs/<id>.png` and `<id>@4x.png` (to look at). The build does not run it: rerun it after you
change a scene or a model a scene uses, and commit the data file. A course with no scene file gets no picture.

- `tools/thumbs/load.js` runs the game's `src/` up to `6x_` in a node vm (as `course-map.js` does) for `MODEL_DEFS`,
  `vRider`, `vRail`, `COURSES`.
- `tools/thumbs/render.js`: one voxel `World` grid; `put(model or Vox, x, y, z, { rot, flipX, roll, night, halo })`
  places a model (`roll` tilts it about the depth axis, for airs). `render()` is an orthographic camera (yaw, pitch,
  scale, look) that fills every exposed voxel face with a depth buffer, marches sun shadows, inks an outline round
  props, rings the rider in a white halo, then adds stepped night glow. Skies are hard colour bands; far mountains are
  jagged `ridge()` silhouettes. Effects drawn after: `fxArc` (dashed air trail from the lip), `fxDots` (rail sparks,
  carve spray), `fxShadow`.
- `tools/thumbs/lib.js`: the scaffold most scenes use. `scene({ H, col })` builds the ground from a height function
  (y < ~50 is the run in front, falling left to right; behind it the course's mid and back bands), `hero()` places
  Kiko with an act (`air` with a kicker and trail, `grind` with sparks, `carve` with spray), `rail()`, `lights()` for
  night ambient plus stepped light pools, `shoot()` renders at 256x144.
- `tools/thumbs/scenes/<course id>.js`: one per course. Copy one with the same time of day to start a new course's.

Readability rules (Matt, 2026-12-16): the rider must read at card size, so keep Kiko against sky or lit snow, keep the
halo, tilt airs and show the action (trail, sparks, spray). Stay voxel and pixel art: hard bands, no smooth gradients.
Gotchas: the mountain (`mt_*`) and Lantern (`lr_*`) models are much bigger than the rest, so zoom out to ~1.2-1.4 for
them. Text on a sign reads mirrored side-on, so put it with `flipX`. Emissive voxels bloom under `glow`, so light big
surfaces with `lights()` pools instead.

## Course maps (`tools/course-map.js`, `PL_MAPS=1 ./build.sh`)

`PL_MAPS=1 ./build.sh` (or `node tools/course-map.js` alone) writes a full map of each course to `build/maps/<id>.png`: a poster with the course's true shape on the
left (orange ticks mark column breaks) and the whole run unrolled into columns, each downhill top to bottom, at 2
world units a pixel. It runs in plain node on the Mac (no Chrome, no npm): the ground comes from the game's own
painter (`chunkJob(...).pixels(q)`, the paint worker's path) in 4-unit blocks, and the scenery, rails and kickers are
the game's voxel models stacked in software from above, with outline and shadow. Daylit always; riders, lift cars,
movers and relief side walls are left out.

Only courses whose look changed are redrawn (keys in `build/maps/.keys.json` hash each course's data, its objects and
their model pixels, and the painting code; physics, rivals and `40_course.js` code are left out of the code key since
their effect shows in the data). An unchanged build spends ~2 s here; one changed course ~25 s and all three ~55 s
on Matt's 4-core VM (about half that in the cloud), its columns spread over every core.
`node tools/course-map.js [id ...] [--force] [--units 1] [--ground 1]` draws by hand (`--units 1 --ground 1` is the
game's full detail, ~10x slower). A plain `./build.sh` skips the maps (a redraw costs ~45 s); a map failure never fails the build.
Each map also writes `build/maps/<id>.layout.json` (column origin, widths, `colS`, `LW`, `K`): any (s, lat) lands at
`x = x0 + c*(colW+gap) + (LW-lat)/K`, `y = top + (s - c*colS)/K`, `c = floor(s/colS)`, so a markup overlay (grid, labels) can
be drawn on top. Lab courses are not in the build's maps: `node tools/course-map.js --lab plaza5` draws one (any `LAB` key from
`49_lab.js`). Pocket Peak is a real course since v0.39.0 (`build/maps/pocket.png`).
Each poster also gets `<id>.json` beside it: the column layout (X0, TOP, GAP, colW, colH, colS, K, LW) and rooms, kickers,
corner cuts, rails and splits by s and lat, for markup sheets with a grid (a helper: project files `maps/markup_map.py`).

The older pieces still work and are still the right tool for their job: `tools/course-sketch.js` (lint a plan),
`tools/course-frames.js` (how bare portrait frames are), `tools/beat-ours.js` (pacing), `tools/mockup/` (the
throwaway mock layer), and the tests in [testing.md](testing.md).

## Play log (`#log`, src/88_playlog.js, tools/playlog.js)

Open the game with `#log` in the link (`index.html#log&mute`, or `?log`): a pink `● LOG` chip sits at the top centre and
stays on in that browser until `#nolog`. Every real run is recorded (10 samples a second: position, speed, tuck,
brake, boost, hype, air, rail, bail, inputs, each rival's position, speed and boost; events: tricks, lands, bails,
grinds, rival tricks) and downloaded at the finish, or when you quit, as `powderline-log-<course>-<time>.json`; the
chip saves the last 20 kept runs in one file. `node tools/playlog.js <files>` reports boost use (and a full bar left
unspent), tuck share, bails, tricks, speed against each rival, and where the time went, section by section.
