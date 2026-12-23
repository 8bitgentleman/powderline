# Tests, bots and checking by eye

## Headless tests

All run with plain `node` from the repo root, no install. Each loads the source files into a `vm`
sandbox with a stub canvas, so they test the real code without a browser. `bots.js` and
`terrain.js` load every `vendor/` and `src/` file except 60, 70, 72, 80, 85 and 90 (renderer,
audio, voice, UI, touch, main loop); a new file in another slot is picked up automatically.
New tests and tools should use the shared loader `test/_load.js` (`LOAD.sandbox()`, `LOAD.simCode()`)
instead of copying the file list; most of the sim tests and `tools/beat-ours`, `course-frames` and `course-sketch` do.

| Command | What it checks |
|---|---|
| `node test/bots.js` | the clean and pro bots down every course: time, score, bails (with where), grinds, rails hit/total, jumps, a beat line (beats per 10 s, median/p90/max gap, `!REST>12` flag, split times) and a `shape:` line |
| `WORLD=1 node test/bots.js` | the same with scenery and props built (collisions on) |
| `DBG=1 node test/bots.js` | also lists the rails each bot missed |
| `BEATS=1 node test/bots.js` | also dumps every beat time |
| `node test/terrain.js` | each crevasse: jumped (air), snow bridge, or hit (GROUND); each secret lane: found and scored, time in deep snow |
| `node test/mountain.js [lane]` | the small mountain (lab): a steered rider takes each lane, bridge, cliff and crossing rail in turn (the drawbridge shelf at nine moments of its beat, a third must get over), and one rides off the ledge. Exits 1 on failure |
| `node test/plaza.js` | Pocket Peak's plaza on its own (`#lab=plaza5`): a steered rider takes both bridges, the middle kicker and the coaster rail. Exits 1 on failure |
| `node test/props_bake.js` | builds and bakes every prop, checks sizes, voxels and rail splines; `bar: false` rails must sit on the model. Exits 1 on failure |
| `node test/props_ride.js` | a straight strip with every second-batch prop placed, ridden by both bots with the world on: bails and which prop rails got grinded |
| `node test/human.js` | a noisy human-like rider (reaction delay, keyboard steering, wandering aim, lapses, late spin release) on every course with the world on: bails per run by cause, times and medals against `GAME.par`. `LEVEL=novice\|average\|good`, `SKILL=clean\|pro`, `CARRY=1` (a carving thumb held off the lip), `RUNS=`, `COURSE=`, `DBG=1` (every bail with where), `PHSET=landSpin=0.8,...` (try `PH` values) |
| `node test/marks.js` | the marks tell the truth: a hop tapped anywhere on the red arrows clears every rail bar, gap and cart at three speeds, and every side arrow points at a clear lane. Exits 1 on failure |
| `node test/exits.js [course ...]` | every rail ridden to its end at three speeds, hopping what is on it at the red arrows, then hands off for 1.25 s: exits 1 if two speeds crash. A beat gate counts only if it is shut at every moment tried. Rerun after moving a rail or anything near one |
| `node test/sight.js` | how many seconds of warning a player gets, per course and screen, and what a first-timer who only knows what is on screen runs into. See [Warning time](#warning-time) |
| `node test/playtest3.js [course ...]` | board down after recovery, no jump lands past the run edge (air fence), every crevasse olliable at every lane that has a straight run-up to it, a groomer on each of the three original courses. ~4 min for all: run one process per course id side by side. Exits 1 on failure |
| `node test/respawn.js [course ...]` | every reset (crash, off course, rewind) every 130 units at three lanes, and a fall into every crevasse: never put back ahead of where you went down, always in a lane that `respawnClear` passes, no crash in the run-up, and over each crevasse from its respawn. ~10 min for all: run one process per course id side by side. Exits 1 on failure |
| `node test/stuck.js [course ...]` | crash loops: three plain riders on the phone controls (keeps their lane, dodges late, taps JUMP at things) down five lanes of every course, with what they hit left standing. Then falls into every crevasse until past it. Fails if one goes down more than 4 times running at one spot, doesn't finish, or needs more than 8 falls at a crevasse |
| `node test/touch.js` | the thumb-gesture grammar (asserts) |
| `node test/easytouch.js [courses]` | the default phone controls: what each button may do, then every kicker with each control held and every rail hands off |
| `node test/keys.js` | keyboard steering: taps, holds, and where the easing is off (asserts) |
| `node test/pad.js` | the controller mapping, pad detection and glyphs (asserts) |
| `node test/rivals.js [seeds] [course]` | the five CPU rivals raced over seeded races: time, place, bails per run, grinds, tricks, distinct lines, DNFs, bail hotspots by 200 u. `LEVEL=chill\|pro\|legend`, `WORLD=0`, `HOT=n` |
| `node tools/beat-ours.js --ref <beat_strip.md>` | not a test: rides the pro bot (`--skill clean`, `--world` optional) and writes [beat_ours.md](beat_ours.md), our courses in the reference beat-strip digest format with a comparison table against On Tour and Tricky, plus `docs/maps/<id>.svg`. `--ref` points at the reference `beat_strip.md` (on Matt's Mac: `tricky_mods/authoring/tools/beat/`; `--refjson` defaults to the `.json` beside it). Regenerate after course changes; outputs are committed |

**Bail causes.** Every `bail` event carries `why`: `land-spin-held` / `-free` (still steering at
touchdown, or let go), `land-flip-*`, `rail-balance`, `crevasse`, `crevasse-landed-in`, `oob-timer`,
`oob-far`, `banner`, `groomer-blade`, `groomer-cab`, `hit:<model>`.

**Medals.** `GAME.par` rides both bots with the world in: gold is the pro × 1.04, silver the larger of
gold × 1.06 and clean × 1.15, bronze the larger of silver × 1.12 and clean × 1.4. Target (human.js,
8 runs a level): `novice` mostly no medal, `decent` bronze, `average` silver, `good` silver with the
odd gold on First Tracks. Matt (playtest after v0.9.0) never got a medal under the old ×1.22 bronze:
the human bot's `average` level knows the bots' line, so it was too kind a stand-in for a real player.

**What "passing" looks like:** 0 bails for both bots with and without `WORLD=1`; pro times near the
targets in HANDOFF.md; beat median 2–3 s, p90 5–9 s, about 3 beats per 10 s, and two or three rests of 7–12 s per course
(no `!REST>12`). For the comparison against the reference, run `tools/beat-ours.js`. Rule set: [beat_findings.md](beat_findings.md#rules-for-powderline).

## Warning time

`node test/sight.js` (about a minute; `VIEW=side|up|desk`, `COURSE=`, `LANES=`, `REACT=`, `BOOST=1`) uses the game's own camera to
time each solid thing from its first sign on screen (its foot, or the side arrows in front of it) to reaching it.
Reacting takes about 0.5 s and moving 60 units aside about 0.75 s with a thumb, at any speed, so under
~1.25 s of warning is not enough. Medians over all ten courses, `LANES=9`:

| | before (v0.61.0) | with the lower camera, gores, First Tracks' cruise speed |
|---|---|---|
| Phone sideways: all things / surprises | 1.21 s / 1.22 s | 1.49 s / 2.12 s |
| Phone sideways, boosting | 0.91 s / 0.98 s | 1.10 s / 1.64 s |
| Phone upright | 1.80 s / 1.82 s | 1.83 s / 2.43 s |
| Phone upright, boosting | 1.35 s / 1.42 s | 1.33 s / 1.89 s |
| Desktop | 1.47 s / 1.50 s | 1.82 s / 2.47 s |
| Desktop, boosting | 1.13 s / 1.19 s | 1.39 s / 1.98 s |

A "surprise" is a thing with 260 clear units before it. The rider in this test steers by sight alone: use it for what
can be seen in time, `test/human.js` for what hands can do.

## Bots

`botInput(C, r, skill, mem)` in `50_sim.js`, skill `'clean'` (no tricks, safe lines) or `'pro'`
(tricks, hype boost). They plan rail lines (`botRailPlan`, `botRailLat`), steer by the leading board
end, steer round solid props, jump cracks they drift toward, and stay out of secret lanes. The same
bot drives the attract mode behind the menus. Medal pars (`GAME.par` in `90_main.js`) are derived
from bot times, so any course or physics change moves the medals. The pro beats the clean bot by
20–27%: gold needs tricks and boost, silver is a clean run.

## Driving the game in a browser

Local preview: `python3 -m http.server 8765` in the repo (the `powderline` entry in
`.claude/launch.json`), then open `http://localhost:8765/`.

- When the window or pane isn't visible, `requestAnimationFrame` drops to about 1 fps. Drive the
  loop yourself:
  ```js
  window.readInput = () => botInput(GAME.G.C, GAME.G.run.rider, 'pro', GAME.G.mem);
  for (let i = 0; i < 600; i++) frame(GAME.last + 1000 / 60);
  ```
  **Use `GAME.last` as the base timestamp**; a separate clock gives a negative dt.
- `location.reload()` inside a JavaScript tool call cuts the script off. Reload in one call, test in
  the next.
- `localStorage.clear()` resets bests, ghosts and settings.
- Debug toggles from the console: `CUE.on`, `FXD.on`, `CRACK_LOOK = 0..4`, `FXLEVEL.v`.

## Screenshots

**Use `node tools/pl.js shoot` (and `shots`, `mockcmp`, `sheet`) instead of writing a harness:** see
[tools.md](tools.md). It handles every gotcha below. What follows is how it works underneath.

The harness used for the contact sheets in the project files (props, terrain, cues):

1. `./build.sh` on the Mac, then copy `index.html` into the cloud container.
2. Open it with Playwright and Chrome there.
3. Drive `botInput` with `frame()` as above; stub `renderFrame` while fast-forwarding to the spot.
4. Grab the canvas with `V.cv.toDataURL()` (`page.screenshot` hangs).

For single models, call the game's own `drawBaked` onto a blank canvas.

## Controllers in the browser

Fake pads with Playwright: in `addInitScript`, replace `navigator.getGamepads` with a function returning a
4-slot array of plain objects `{ id, index, connected, mapping: 'standard', axes: [0,0,0,0], buttons: [{pressed, value} x17],
vibrationActuator: { playEffect } }`, then flip `buttons[i]` / `axes` and wait ~120 ms between edges
(`padPoll` reads once a frame). `new Event('gamepadconnected')` with a `gamepad` property set stands in for
the real event. The 2026-12-11 run checked: menu navigation, A to start a race with the held A masked,
analog steer and cork, Start pause and resume, View rewind, unplug pause with the note, PS to Xbox glyph
switch, keys taking prompts back, slider adjust, rumble calls.

**Nothing replaces Matt playing it.** Many features are only verified by bots or by an agent's
screenshots; HANDOFF.md lists what nobody has checked by hand yet.

## Git in a shared tree

Several Claude threads often work in this folder at once.

- `git log --oneline -15` before starting, and again before editing a file others touch
  (`HANDOFF.md`, `40_course.js`, `50_sim.js`).
- Stage by path: `git add src/62_fx.js docs/terrain.md`. Never `git add -A`, never `git stash`.
- To commit only your hunks of a file someone else is also editing: apply your edit to
  `git show HEAD:<file>`, store it with `git hash-object -w`, stage it with
  `git update-index --cacheinfo 100644,<hash>,<file>`, then commit.
- From a cloud session working through the device folder, git can't delete its own lock files until
  Matt allows deletion in the folder. Without that, every commit leaves `.git/HEAD.lock` (and
  `objects/maintenance.lock`), which blocks every other thread's git. Ask for delete permission
  before the first commit; if a stale lock from your own command is left, remove it.
