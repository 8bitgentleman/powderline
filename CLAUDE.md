# Powderline

Matt's original top-down voxel snowboard racer. One HTML file, Canvas 2D sprite stacks, no
framework, no dependencies at runtime. Ten courses (First Tracks, Glasswing Ridge, Neon
Couloir, Pocket Peak, Hoodoo, Lampline, Lantern Rampart, Ice Coast, Winter Capital, Rime Temple), a hero rider (Kiko), spline rails, tricks with a combo multiplier, ghosts and medal
times, a procedural soundtrack and an AI-voiced announcer.

**Read [HANDOFF.md](HANDOFF.md) next.** It is the living status page: what is published, what is
committed but unpublished, what nobody has checked by eye, and what is next.

## Matt's rules

- **Commit as you go**, in small commits with plain messages ("Props: ...", "Touch: ...",
  "Docs: ..."). Don't save up a big change.
- **Versioning (Matt, 2026-12-13):** every feature merged to main bumps the minor version (`VERSION`, own commit),
  every fix bumps the patch. Publishing tags the published commit. Details in [docs/publishing.md](docs/publishing.md#versions).
- **A version bump merged to main goes live on GitHub Pages by itself** (Matt, 2026-12-22), so run the tests before you merge one.
- **Never publish the artifact without asking Matt first.** Publishing it is on hold until he says so.
  See [docs/publishing.md](docs/publishing.md). Every publish gets an annotated `vX.Y.Z` tag on the published
  commit, and the tag is pushed (`git tag -a`, `git push origin vX.Y.Z`). Tags don't deploy anything.
  The HANDOFF version-table record of a publish rides on the release PR (or the next PR to main), never a PR of its own.
- **Ideas only, never assets.** Grand Mountain 2 and SSX (On Tour, Tricky, 3) are references for
  genre, pacing and control ideas. Never copy their names, characters, tracks, layouts, art, music,
  logos or look. Every model, course and sound here is made fresh in Powderline's own palette.
- **One clone per thread.** A code thread works in its own clone of the GitHub repo (cloud) or its own
  `git worktree` (`git worktree add .worktrees/<name> -b <branch>`), commits there, merges `origin/main` and
  pushes. Don't edit the shared Mac folder from several threads at once.
- **If you do share a working tree** (the Mac folder), commit only your own files by
  path (`git add <paths>`), never `git add -A`, and never `git stash` (it takes other threads'
  uncommitted edits). Read `git log --oneline -15` before you start and before you edit a shared
  file. To commit only your hunks of a shared file, see [docs/testing.md](docs/testing.md#git-in-a-shared-tree).
- **Decisions already made, don't relitigate:** top-down voxel Canvas 2D look; race mode with
  trick boost; CPU rivals in Race mode (Matt, 2026-12-12) with ghosts and medal times kept for Time trial; no cars, garage or co-driver from
  the Dustline engine this came from. Pacing follows [docs/beat_findings.md](docs/beat_findings.md).
- **Push your commits** to `origin` (private GitHub repo `8bitgentleman/powderline`) without asking (Matt, 2026-12-13).
  `git fetch` first; if `origin/main` has moved, merge it, rerun the tests, then push. Never force-push. Pushing is not
  publishing the artifact, which still needs Matt's yes, but a push to main that changes `VERSION` updates the public page.

## Quick start

```sh
./build.sh                 # vendor/*.js + src/*.js -> index.html (the whole game), node --check, medal times (tools/pars.js)
node test/bots.js          # bots ride every course: times, bails, rails, beat gaps
node test/terrain.js       # crevasses jumped, secret lanes found
node test/props_bake.js    # every prop builds and bakes (exits 1 on failure)
node test/props_ride.js    # every second-batch prop ridden by both bots
node test/mountain.js      # small mountain (lab): every lane still works
node test/plaza.js         # its plaza, five scale versions (lab): every lane still works
node test/touch.js         # thumb-gesture grammar (Settings > Phone controls)
node test/easytouch.js     # default phone controls: every kicker and rail with each button held
                           # (course numbers as arguments ride only those: 0 1 2)
node test/keys.js          # keyboard steering: taps, holds, where the easing is off
node test/pad.js           # controller mapping and glyphs
node test/rivals.js 6      # CPU rivals: seeded races per course, bails, places, distinct lines
node test/edges.js         # Edges Lab: braid lane surfaces, corner cut missed/made by run-in, bots finish
node test/lantern.js       # Lantern Rampart: both bots ride every room and the course, wall-top rules
node test/rime.js          # Rime Temple: hangar corner cut made with a plain pop, missed without; bots finish
node test/hoodoo.js        # Hoodoo: braid lanes, the slot's corner cut, bots finish every room and the course
node test/lampline.js      # Lampline: the falls landing, the pond corner cut, bots finish every room and the course
node test/rails.js         # Rails Lab: switch-ups, hops, transfers, bars / tokens / gaps on rails, bots hop them
node test/sight.js        # seconds of warning before solid things, per screen; what a first-timer riding by sight hits
node test/marks.js         # the marks are true: a tap on the red clears every rail bar, gap and cart; side arrows point at open sides
node test/exits.js         # every rail lets you off: ridden to its end, hands off for 1.25 s, no crash (course ids as arguments)
node test/stuck.js         # nobody gets stuck: plain riders on phone controls, never more than 4 crashes running at one spot (course ids as arguments)
node test/mtn.js           # level select mountain: arrows right round, drags, quick presses, the ride in waits for the build
node test/movers.js        # movers: sluice, drawbridge, geyser, portcullis act as their state says; carts on rails; bots finish
node tools/mountain.js     # level select mountain: course lines, landmarks, Kiko -> src/76_mtn_data.js (rerun after adding or reshaping a course)
node tools/title.js        # start screen sprites -> src/74_title_art.js (rerun after changing Kiko or its landmarks)
python3 -m http.server 8765   # then open http://localhost:8765/  (.claude/launch.json "powderline")
```

**Looking at the game or checking a change? Use `node tools/pl.js` first** ([docs/tools.md](docs/tools.md)):

```sh
node tools/pl.js list first                       # what is where: rooms, props (tok#n), kickers, rails, with s and lat
node tools/pl.js shoot couloir --prop mill#1 --zoom 1.5 --overlay line,solids   # a frame as the player sees it
node tools/pl.js mockcmp first --room village --mock <mock.png>                 # mock and game side by side
node tools/pl.js audit                            # unplaced props, props on the line, crossings that stop at the edge
node tools/pl.js line                             # per room: does the pro bot find a clean line?
node tools/pl.js clip first --s 12000 --moment stomp --hud    # MP4 + GIF; --vs-ref <commit> for a before/after
```

`list`, `audit` and `line` run anywhere with node. `shoot`, `shots`, `clip`, `mockcmp`, `compare` and `sheet` need Chrome
and Playwright: from a cloud thread run `node tools/pl.js pack` on the device, stage `build/sync.tgz`, untar it in
the container and run them there. Don't write a new screenshot harness; extend `pl` if it lacks something.
In the game itself, `index.html?dev` (or a long press on the title logo) opens the **dev lab**: lab courses, jump,
slow-mo, free camera, overlays, no-bail and a tweak mode whose export a thread can commit ([docs/tools.md](docs/tools.md#in-game-dev-lab-src89_devjs)).

**Testing in a browser? Put `mute` in the link** (`#dev&mute&lab=plaza5`): Matt hears the app's browser pane and doesn't want to.

`index.html` and `build/` are generated and git-ignored. Edit `src/`, never `index.html`.

## Where to look

| Topic | Doc |
|---|---|
| Build, file order, module map, globals, the sim loop | [docs/architecture.md](docs/architecture.md) |
| Course script DSL: every token, the four courses, gotchas | [docs/course-dsl.md](docs/course-dsl.md) |
| Terrain shapes, surfaces, crevasses, out of bounds, painted cues, FX | [docs/terrain.md](docs/terrain.md) |
| Props: the `PROPS` contract, catalog, movers, **visual language** | [docs/props.md](docs/props.md) |
| Controls: keyboard, controllers (Gamepad API), phone slider and buttons, thumb gestures, quiet screen, haptics and rumble | [docs/controls.md](docs/controls.md) |
| CPU rivals and Race mode: route map, brain, skill, catch-up, HUD | [docs/rivals.md](docs/rivals.md) |
| Night light: soft cap + world-locked Bayer bands (`59_light.js`), cost, video-encoding tip | [docs/glow.md](docs/glow.md) |
| Announcer voice pipeline (Gemini TTS, Fenrir) | [docs/voice.md](docs/voice.md) |
| **Dev tools: `pl` shoot / mock-vs-game / audit / clean-line report / contact sheets** | [docs/tools.md](docs/tools.md) |
| Tests, bots, screenshots, browser-driving gotchas, git in a shared tree | [docs/testing.md](docs/testing.md) |
| Publishing the artifact (ask Matt first) | [docs/publishing.md](docs/publishing.md) |
| Design research: pacing rules and setpiece catalog | [docs/beat_findings.md](docs/beat_findings.md), [docs/setpieces.md](docs/setpieces.md) |
| Our courses as beat strips vs the reference (generated by `tools/beat-ours.js`), course maps | [docs/beat_analysis.md](docs/beat_analysis.md) (write-up), [docs/beat_ours.md](docs/beat_ours.md), `docs/maps/*.svg` |
| Course identity: how to compose a course (rooms, moments, motif, palette), checklist, per-course design docs, `tools/course-sketch.js`, `tools/course-frames.js` | [docs/course_method.md](docs/course_method.md), [docs/courses/](docs/courses/) |
| Hoodoo (fifth course, red rock at noon): rooms, files, bot hints, open items | [docs/courses/hoodoo.md](docs/courses/hoodoo.md) |
| Lampline (sixth course, blue hour to night): rooms, files, tuning notes | [docs/courses/lampline.md](docs/courses/lampline.md) |
| Small mountain (terrain blockout, lab only): what is built, the annotated map and its board | [docs/courses/mountain/README.md](docs/courses/mountain/README.md) |
| Engine limits: what the one-centre-line engine assumes, cost to push each, room ideas at each edge; four mocked rooms at those edges | [docs/engine_limits.md](docs/engine_limits.md), [docs/engine_ideas.md](docs/engine_ideas.md) |
| Phase 2 plan (historical, mostly done) | [docs/phase2_plan.md](docs/phase2_plan.md) |

## The visual language (keep it consistent)

| Colour | Means | Where |
|---|---|---|
| Tangerine + ink hazard band | Solid, you can't ride through it | base of every built solid prop (`prHazard`), crevasse lip line and poles |
| Tangerine side arrows on the snow | Blocked: go round, on the side they point to | in front of lone trees, rocks, houses (`solidGores`, `58_cues.js`) |
| Red chevrons then hazard bands on a rail | Tap jump on the red to hop what's ahead | before rail bars, gaps and carts (`drawHopMarks`, `58_cues.js`) |
| Lemon or cyan tops | Rideable: rails, boxes, decks, ramps, troughs | props, lip boards |
| Signal red chevrons and arrows | Air: a kicker or a big-air run-in | `58_cues.js` paint, kicker ramps |
| Blue streaks, seams, rungs | Banks and pipes: berms, half- and quarter-pipes | `58_cues.js` paint |
| Chevron boards | The gap you're meant to take | `Pchev`, the weir |

Natural solids (rocks, trees, ice) keep their own colours. Details in [docs/props.md](docs/props.md#visual-language).

## House style for code

- One global scope: every file is concatenated in filename order, so a file can only use at load
  time what an earlier file defined. Pick the number prefix accordingly.
- Each file opens with a `// ==== NN_name.js ====` banner and a comment block that explains its
  contract. Keep those comments current: the token list at the top of `src/40_course.js` and the
  `PROPS` contract at the top of `src/35_props.js` are the canonical references.
- Sim code must stay deterministic (seeded rng, fixed 120 Hz step) so bot pars and ghosts repeat.
  Render-only effects go in `58_cues`, `60_render` or `62_fx`, never in `50_sim`.
- `src/72_voice_data.js` is generated. Don't edit it by hand.
