# Powderline — handoff

An original top-down voxel snowboard racer in the spirit of arcade snowboarding games: genre and pacing only, no names, characters, tracks or art from any real game. It's forked in spirit from the user's "Dustline Rally (Copy)" artifact (slug `7fce5714-8be6-4c2b-b8ae-ac0eeae60d18`), which must stay untouched.

**Status:** phase 1 plus the "feel pass" (after the first human playtest) is published: hero rider Kiko, spline rails, switch riding, and flip readability. It was verified headless by `test/bots.js`; **the feel pass has not been checked by eye in the browser.** Terrain engine priorities 1–2 (banks, off-camber, pipes, chutes, drops, banners, inflatables) and an SFX rewrite are also live in `1796967235-25fc`; neither has been played by hand. `1796967559-d076` adds the Fenrir announcer (Gemini TTS clips) and the off-course timer. `1796968275-3ea0` fixes the terrain loose ends: no stray hops at section blends, off-piste snow tapers via `C.dk`, ghost, particles and floodlights follow terrain height, minimap tints pipes, chutes, walls and tilts and ticks drops. Also done: 17 original prop models in `src/35_props.js` (catalog and `P` token proposal in `docs/setpieces.md`, check with `node test/props_bake.js`). `1796969015-0b6b` is the course rescript. Pro bot: First Tracks 62.4 s, Glasswing 89.6 s, Couloir 117.7 s; 0 bails for both bots, with or without the world. Every course has themed zones, each with a landmark prop. The `P<kind>[@lat][:opt]` token places a prop from `35_props.js`; its rails go into `F.rail`, and pieces are placed in `buildWorld`. `bar:false` rails skip the bar model. Beat gaps (median/p90): 1.9/3.8, 2.1/4.1, 1.9/3.6 s. The only gaps over 6 s are inside the half-pipes, where carving counts as no event. Both pipes are now carvable: the kicker in front of Couloir's is gone, and so are the rollers inside Glasswing's. The bot's lane choice in three-way splits was fixed (that was the old Couloir tree wipeout). Gotcha: `H<len>` doesn't move s forward, so the tokens after it land inside the pipe.

## Where things are

| What | Where |
|---|---|
| Published artifact (private) | https://claude.ai/artifact/HSMpUiV2h4aKV8FocjXYw7 · slug `851ca489-27b6-45cf-9262-44a6a712bf4e` · version `1796998217-1f27` · read `owner` |
| Source | `powderline/vendor/*.js` (engine carried over from Dustline), `powderline/src/*.js` (the game), `src/shell.html` (HTML/CSS + HUD markup) |
| Build | `./build.sh` concatenates `vendor/*.js` then `src/*.js` into `shell.html` at `/*@@JS@@*/`, writes `index.html` (single file, ~146 KB), and runs `node --check` on the bundle |
| Headless bot test | `node test/bots.js` runs the clean and pro bots down every course and prints time, score, bails, grinds, rails hit/total and jumps, plus a beat line (beats per 10 s, median/p90/max gap, `!REST>12` flag, split times) |
| Design docs | `docs/beat_findings.md` (pacing rules from the beat strips, setpiece catalog) · `docs/phase2_plan.md` (board feel, spline rails, terrain engine priorities, Kiko blueprint) |
| Local preview | `powderline` entry in `powderline/.claude/launch.json` (python http.server :8765). The launch.json used is the one in the session's working folder |

**Republish:** run `./build.sh`, then `publish_files` with slug `851ca489-…`, base_version set to the last version, and `files: [{as: "index.html", path: ".../powderline/index.html"}]`. Call `get_artifact` first if you're unsure of the live version.

## Module map (load order matters: one global scope)

- `00_util_vox` holds the math, rng, noise, colour helpers, `fmtTime`/`fmtDelta`, and the `Vox` voxel builder. `10_stack` does sprite-stack baking and drawing (`drawBaked`, `drawStackLive`). `20/25` define the base and snow props.
- `30_models` holds the rider Kiko (`riderModel(look, pose)`, `Vox(25,17,25)`, 13 poses ride/tuck/carveL/carveR/crouch/air/grab0-4/grind/bail; tangerine beanie with lemon pom + orange backpack; two-tone board with a lemon base so the belly reads during flips), kickers (`KICK[1..3]`), gates, fans and lodge. `RAIL_H`, `vRail`, `railModel` are now unused (rails are segment chains from `45_world`) and can be deleted.
- `40_course` is the turtle-script DSL. `buildCourse(def)` gives a centreline as typed arrays plus features (kick/rail/roll/gate/island/crowd). It also has `locate`, `trackPoint` and `groundAt`. **`COURSES` (3 runs) is where course layout lives.** Tokens:
  - `s<len>` straight; `l/r<deg>:<len>` turn (with a `b` prefix for a banked berm); `w<hw>` width; `g<grade>` steepness; `t:pack|pow|ice` surface.
  - `K<size>[@lat]` kicker; `o<h>` roller; `R<len>[@lat[,lat..]][^h[,h..]|^b|^m|^t|^k|^d][:wood]` spline rail (Catmull-Rom through the lateral points, heights per point or a preset: `^b` box 2,3,3,2; `^m` 1,9,9 default; `^t` tall 2,14,16; `^k` kink 1,8,8,13; `^d` down 12,6,2; lat clamped to hw−10, min radius 60; `bakeRail`/`railAt`/`railProject`); `i<len>@<lat>:<hw>` tree island (splits); `c` checkpoint/split; `x` crowd.
- Terrain tokens (see `bakeTerrain`, `terrainAt`, `groundAt`): `b<deg><l|r><dir>:<len>` banked berm (negative deg = off-camber), `H<len>[:deg]` half-pipe, `Q<len><l|r>[:deg]` quarter-pipe, `V<len>[:deg]` V-chute, `D<h>[:<len>]` drop (cliff, or rounded roll-over with len), `h[<w>][@lat][^z]` hanging banner, `B[<r>][@lat]` inflatable. `WORLD=1 node test/bots.js` runs bots with props/trees; `DBG=1` prints tagged jumps and missed rails.
- `45_world` places the props (`buildWorld`) and builds rails as chains of `railSegModel` segments. Flags are `OB_KNOCK/GONE/NOCOL/FAN`; it keeps a CSR spatial grid and `forNear`.
- Out of bounds (`50_sim`): past hw+24 is deep snow (heavy drag); more than `OOB_T` = 2.5 s past hw+60 (ground or air) bails "OFF COURSE" and respawns at the last spot you were cleanly on the run (`r.gi`/`r.glat`); past hw+420 on the ground bails at once. `locate`'s global fallback only accepts matches within 120 samples of the hint, so a big air across a hairpin can't skip course.
- `50_sim` runs at a fixed 120 Hz (`DT`). Tuning lives in `PH`. Rider state comes from `makeRider`; `stepRider` covers ground, air, grind and bail. Rails mount by riding into the start or landing on them (`tryMount`: capture radius 14 ground / 16 air + 0.02×speed, magnet pull) and follow the spline (`startGrind`/`stepGrind`, switch grinds named "Switch 50-50" etc.). Either board end can lead: `r.sw` is set from travel vs facing, landings snap to the nearest end (`land`), and switch-takeoff tricks get a "Switch" prefix and ×1.2 (`r.airSw`, `scoreTrick`). Tricks are scored on landing (clean / sketchy / bail), with a combo multiplier up to x8 that banks after `COMBO_HOLD`. HYPE comes from trick points. `makeRun`/`stepRun` handle the countdown, splits, finish and ghost recording (every 4th step, 6 numbers). `botInput` and `simulateBot` drive the bots, and medal pars come from them. Bots plan rail lines (`botRailPlan`/`botRailLat`) and steer by the leading board end.
- `60_render` draws the rider scaled by height (`airScale`, up to ×1.45) and mirrors carve poses when switch; `10_stack` paints slices in reverse when inverted so the board base shows on top during flips. It also handles the camera (downhill is always up the screen, with lead), chunked ground painting into ImageData, particles, the rider and ghost, night lighting and screen FX. `FXLEVEL.v` scales shake, speed lines and the boost tint.
- `70_audio` is procedural WebAudio for all SFX and music: master → glue compressor → limiter; `auEnv` envelopes every voice, `auGate` throttles per sound type (cap 40 voices); cached white/pink/brown noise loops; board layers voiced per surface (`AU_SURF`), edge bite, metal vs wood grind loops, height-scaled wind, boost roar. `say(id)` plays an announcer clip from `72_voice_data.js` on its own bus, ducking the music, with `speechSynthesis` as a fallback. `auSet({mute, sfx, music, voice})` takes levels from 0 to 1.
- `72_voice_data` is **generated** (`VOICE_DATA` base64 MP3s, `VOICE_TEXT`); don't edit it. Pipeline: edit `tools/voice/lines.json` → `zsh -ic 'bwsrun node tools/gen-voice.mjs --lines tools/voice/lines.json --voices Fenrir'` (Gemini TTS model `gemini-3.8-flash-tts`, key `GEMINI_API_KEY` from Bitwarden; existing WAVs are reused unless `--force`) → `node tools/pack-voice.mjs Fenrir` (24 kHz mono 32 kbps) → `./build.sh`. 34 callouts, ~160 KB MP3 (~217 KB as base64). Voice chosen by the user: **Fenrir**. Help screen discloses the voice is AI-generated.
- `80_ui` handles the save (`localStorage` key `powderline.v1`; ghosts under `powderline.ghost.<courseId>`), the HUD and the menus (title, courses, help, settings, pause, results). `applySettings()` pushes the save into audio and FX.
- `90_main` covers input (keys, gamepad, touch), the `GAME` state machine (menu/race/paused/results), the attract-mode bot behind menus, interpolation, ghost playback and the rAF loop.

**Controls:**
- **Keyboard:** ←/→ steer or spin; ↑ tuck or front flip; ↓ carve/brake or back flip; Space jump (hold to load); J or X grab; K, C or Shift boost; Esc or P pause; R restart; M mute.
- **Gamepad:** A jump, X grab, B or RT boost, Start pause.
- **Touch (two thumbs, `src/85_touch.js`):** each screen half is one floating thumb stick. Hold a side = lean/carve (slide out = harder); both = crouch, lift one = pop (the other thumb is "spent" until it moves, so a pop doesn't spin); thumb up = boost, down = scrub. Air: hold a side = spin (a slide picks direction), up/down = front/back flip, diagonal = cork, both = grab (both up nose, both down tail), let go = stomp. Rails: slide a thumb to balance, both then lift = hop. Pause button under the timer, gesture name shown top-centre, four one-time hints (`SAVE.set.hints`). Settings has "Classic touch buttons" (`SAVE.set.touchButtons`), "Thumb sensitivity" (`touchSens` 0.5–1.5 scales `THUMB.R`/`DEAD`) and "Vibration on phones" (`haptics`). Haptics: `haptic(kind)` on pop/land/trick/bail/boost plus a grind pulse; Android uses `navigator.vibrate`, iPhone falls back to clicking a hidden `<input switch>` label (iOS 18+, best effort, untested on a device). Rewind button (↺, next to pause) = `bail(r,"REWIND",true)` back to the last clean spot. Touch play sets `V.leadK = 1.15` (camera lead), shows a turn-sideways hint in portrait during the countdown, and hides the touch layer when not racing. `node test/touch.js` checks the grammar headless. Not yet tried on a real phone; **not published** (Matt asked to hold).

## Decisions already made (don't relitigate)

- Keep the top-down voxel Canvas 2D look. Race mode with trick boost. Ghosts and medal times instead of live AI (for now). Mid-depth trick input.
- Cut from Dustline: cars, garage, embedded media, co-driver pace notes.
- The world unit is 1 voxel. Cruise is about 300 u/s; km/h shown is speed × 0.22.
- Pacing follows the beat-strip analysis: something every 2–3 s, rails in clusters, big airs saved for the finale. Targets were roughly 60 s, 90 s and 120 s for the three runs.

## Beat strips: course-by-course pass (done 2026-12-11)

Source: `/Users/mtvogel/Downloads/claude_scratch/tricky_mods/authoring/tools/beat/beat_strip.md` (read its "Where to look" header; never load `beat_strip.json`/`.html` whole). Pacing reference only; copy no layouts. All 25 board courses were parsed course by course; findings and the changes made are in `docs/beat_findings.md` under "Course-by-course pass". In short: forks are the norm (On Tour forks from the start with longer trick lines, Tricky has fewer, shorter savers), long rail runs are common, arena zones recur every 40-60 s, berm chains grow and off-camber share rises with difficulty, rests shrink with difficulty.

Applied: every course now has an early or mid fork marked with `Pchev` boards, First Tracks has an opener rail garden, a breather and a mid-run arena, Glasswing has a second fork, a 4-berm serpentine and an arena, Couloir has an early fork, a 5-berm serpentine with two off-camber turns and a thinner last third. Pro bot: First Tracks 70.7 s, Glasswing 90.3 s, Couloir 117.9 s, 0 bails, with or without the world. Bot test now counts berms as beats and prints a `shape:` line; `BEATS=1` dumps beat times. Pro scores dropped (First Tracks 89k to 70k, Couloir 204k to 126k) because forks split the rails between lanes. Published as `1796998217-1f27` together with the props thread's 12 new props. Not yet played by hand.

## Terrain pass (2026-12-11, not published: Matt said hold publishes)

New tokens `X` crevasse, `K4` mega kicker, `S` secret lane (see the token comment at the top of `40_course.js`, and `docs/beat_findings.md` "Terrain pass"). `crackAt`/`secretAt` live in `40_course.js`; the sim bails "CREVASSE" on landing or riding into a crack and respawns past it; secret lanes count as on the run. Pro bot: about 72/95/124 s, 0 bails with or without scenery. Contact sheet: `/mnt/project-files/terrain/terrain_contact_sheet.png`. Not done: partial-width cliffs (drops are still full width), a full 360° spiral (the line can't cross itself), secret lanes on the minimap (left off on purpose).

## Known issues / next up

1. ~~Runs are too short and too sparse~~ fixed by the rescript (`1796969015-0b6b`): pro 62/90/118 s, beat median about 2 s.
2. **Rails:** after the rescript the pro bot hits 17/18, 20/23, 28/31; the clean bot hits 15/18, 12/23, 22/31.
3. ~~First split at ~2 s~~ fixed: leading `c` tokens removed from all scripts; first split is now 13.6–20.2 s.
4. **Terrain leftovers** (after the loose-end pass): HUD minimap tints are too small to read at ~68×96 px (needs a bigger map or thicker strokes); faint diagonal seams on the Glasswing quarter-pipe wall; head-on inflatable hits keep about 50% speed (tuning); half-pipe, V-chute and night now checked by eye by an agent, not by a human.
5. **Not seen by eye yet:** Kiko at all scales, the flip belly, spline rail art, switch carve mirroring, and the shadow on rails (`G.rgz` now uses `groundAt` in air and on rails).
6. **Ghost vs. rider overlap**: no visual check of a ghost that diverges from the rider yet. There's also no tint or label on the ghost.
7. **Untested by hand:** steering feel, trick input timing, landing tolerance (`land` in `50_sim`), and the touch controls on a phone.
8. To watch for: kicker sort order against trees (sort key −40), collision radii, chunk paint cost (budget of 3 per frame), and whether the minimap's orientation reads well.
9. Phase 2 candidates (not agreed): live AI rivals, a trick-score mode, more courses or mountains, rider customisation.
10. **Medal spread is wider after the rescript**. Pars are computed from bot times. The pro, which uses hype boost, now beats the clean bot by 20–27% (it was 8–15%). Gold now needs trick-and-boost play, and silver is a clean run. To tighten it, change `GAME.par` in `90_main.js`; it hasn't been playtested.
11. **Solid props on the piste** (snowgun beside each pipe, pylon towers, sawmill sheds) are deliberate obstacles. The bots avoid them, but nobody has checked by hand whether they're fair.

## Testing gotchas

- When the Claude window or the browser pane isn't visible, rAF drops to about 1 fps. Drive the loop yourself instead: `window.readInput = () => botInput(GAME.G.C, GAME.G.run.rider, 'pro', GAME.G.mem)`, then call `frame(GAME.last + 1000/60)` in a loop. **Use `GAME.last` as the base timestamp**: a separate clock makes dt negative. It's clamped now, but it used to throw the camera off.
- `location.reload()` inside `javascript_tool` cuts the script off. Reload in one call and test in the next.
- `localStorage.clear()` resets bests, ghosts and settings.

## Feedback log

_Newest first, with what was changed._

**2026-12-11, playtest 1.** Rails are straight, hard to get on and always the same height; courses all the same width and sparse (no banks, chutes, spirals, tunnels, secrets, setpieces); rider looks like a thumb; can't tell board-down when flipping; either end of the board should be able to go downhill. Then: SFX are weird and glitchy and the voice could be much better.
- Done (published `1796966113-7017`): Kiko hero rider (beanie + backpack), two-tone board with reverse slice order when inverted, height scaling, spline rails with presets and ride-on/jump-on mounting, bot rail lines, switch riding and switch scoring, help copy.
- Beat strips mined for setpieces and pacing → `docs/beat_findings.md`; plan → `docs/phase2_plan.md`.
- Then: "how do we deal with massively OOB players?" → off-course timer, last-good respawn and bounded `locate` (published `1796967559-d076`). Voice: user picked Fenrir from a 3-voice Gemini sampler (`tools/voice/out/sampler.html`); full 34-line set embedded.
- Overnight (published): Fenrir announcer `1796967559-d076`; terrain loose ends `1796968275-3ea0`; 17 original setpiece props + `P` token + course rescript to ~60/90/120 s `1796969015-0b6b`. Needs a human playtest: listen to the voice and SFX, ride the pipes, feel the medal spread.
