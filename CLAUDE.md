# Powderline

Matt's original top-down voxel snowboard racer. One HTML file, Canvas 2D sprite stacks, no
framework, no dependencies at runtime. Three courses (First Tracks, Glasswing Ridge, Neon
Couloir), a hero rider (Kiko), spline rails, tricks with a combo multiplier, ghosts and medal
times, a procedural soundtrack and an AI-voiced announcer.

**Read [HANDOFF.md](HANDOFF.md) next.** It is the living status page: what is published, what is
committed but unpublished, what nobody has checked by eye, and what is next.

## Matt's rules

- **Commit as you go**, in small commits with plain messages ("Props: ...", "Touch: ...",
  "Docs: ..."). Don't save up a big change.
- **Never publish the artifact without asking Matt first.** Publishing is on hold until he says so.
  See [docs/publishing.md](docs/publishing.md).
- **Ideas only, never assets.** Grand Mountain 2 and SSX (On Tour, Tricky, 3) are references for
  genre, pacing and control ideas. Never copy their names, characters, tracks, layouts, art, music,
  logos or look. Every model, course and sound here is made fresh in Powderline's own palette.
- **Several Claude threads often share this working tree at once.** Commit only your own files by
  path (`git add <paths>`), never `git add -A`, and never `git stash` (it takes other threads'
  uncommitted edits). Read `git log --oneline -15` before you start and before you edit a shared
  file. To commit only your hunks of a shared file, see [docs/testing.md](docs/testing.md#git-in-a-shared-tree).
- **Decisions already made, don't relitigate:** top-down voxel Canvas 2D look; race mode with
  trick boost; ghosts and medal times instead of live AI rivals; no cars, garage or co-driver from
  the Dustline engine this came from. Pacing follows [docs/beat_findings.md](docs/beat_findings.md).
- No git remote. Don't push or add one unless Matt asks.

## Quick start

```sh
./build.sh                 # vendor/*.js + src/*.js -> index.html (the whole game), node --check
node test/bots.js          # bots ride every course: times, bails, rails, beat gaps
node test/terrain.js       # crevasses jumped, secret lanes found
node test/props_bake.js    # every prop builds and bakes (exits 1 on failure)
node test/props_ride.js    # every second-batch prop ridden by both bots
node test/touch.js         # touch gesture grammar
python3 -m http.server 8765   # then open http://localhost:8765/  (.claude/launch.json "powderline")
```

`index.html` and `build/` are generated and git-ignored. Edit `src/`, never `index.html`.

## Where to look

| Topic | Doc |
|---|---|
| Build, file order, module map, globals, the sim loop | [docs/architecture.md](docs/architecture.md) |
| Course script DSL: every token, the three courses, gotchas | [docs/course-dsl.md](docs/course-dsl.md) |
| Terrain shapes, surfaces, crevasses, out of bounds, painted cues, FX | [docs/terrain.md](docs/terrain.md) |
| Props: the `PROPS` contract, catalog, movers, **visual language** | [docs/props.md](docs/props.md) |
| Controls: keyboard, gamepad, two-thumb touch, haptics | [docs/controls.md](docs/controls.md) |
| Announcer voice pipeline (Gemini TTS, Fenrir) | [docs/voice.md](docs/voice.md) |
| Tests, bots, screenshots, browser-driving gotchas, git in a shared tree | [docs/testing.md](docs/testing.md) |
| Publishing the artifact (ask Matt first) | [docs/publishing.md](docs/publishing.md) |
| Design research: pacing rules and setpiece catalog | [docs/beat_findings.md](docs/beat_findings.md), [docs/setpieces.md](docs/setpieces.md) |
| Phase 2 plan (historical, mostly done) | [docs/phase2_plan.md](docs/phase2_plan.md) |

## The visual language (keep it consistent)

| Colour | Means | Where |
|---|---|---|
| Tangerine + ink hazard band | Solid, you can't ride through it | base of every built solid prop (`prHazard`), crevasse lip line and poles |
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
