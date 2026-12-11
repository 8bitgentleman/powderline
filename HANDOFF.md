# Powderline — handoff

The living status page: what's live, what's waiting, what's next, and what Matt said. How the game
works is in [CLAUDE.md](CLAUDE.md) and [docs/](docs/). Keep this page short: when a pass is done,
record the outcome here in a few lines and put the how-it-works detail in the matching doc.

## Status (2026-12-11)

- **Live artifact:** version `1797002397-fd56` (2026-12-11, playtest build from commit `f1b2c7d`, built from
  committed files only): everything before plus two-thumb touch controls, haptics, rewind, run strip
  (replaces the minimap), full-screen button, the terrain pass (crevasses, mega kicker, secret lanes,
  hairpins), meander, crevasse looks, terrain cue paint, interaction FX, working groomer, beat-analysis
  course pass A-F. Previous: `1796998217-1f27`.
- **Committed but not published:** playtest-1 fixes (rails push-away balance + presses, single-style HUD, no pink highlight, full screen help/fallback), then the design-director HUD pass (7c0094c: four clean corners, one top-centre callout, small rail meter under the rider, slim run strip, touch layer fades after first play). Ask Matt before each publish.
- **Bots** (pro): about 91 / 105 / 134 s on First Tracks / Glasswing / Couloir, 0 bails with or
  without scenery. After the beat-analysis pass (docs/beat_analysis.md): 3.2 / 3.3 / 3.7 beats per
  10 s, two or three rests of 7–12 s each, a mid-course big air, and a rewarded side line per course.
- **Not yet played by hand** since the first playtest: nearly everything after it. Matt's next
  playtest is the main open item.

## Where things are

| What | Where |
|---|---|
| Artifact (private) | https://claude.ai/artifact/HSMpUiV2h4aKV8FocjXYw7 · slug `851ca489-27b6-45cf-9262-44a6a712bf4e` · live `1797002397-fd56`. Publish steps: [docs/publishing.md](docs/publishing.md) (ask Matt) |
| Source | `vendor/` (engine from Dustline), `src/` (the game), `src/shell.html`; `./build.sh` → `index.html` |
| Contact sheets and renders | project files: `props/`, `terrain/`, `cues/` |
| Beat-strip source (pacing only) | `/Users/mtvogel/Downloads/claude_scratch/tricky_mods/authoring/tools/beat/beat_strip.md` (read its "Where to look" header; never load `beat_strip.json`/`.html` whole). Copy no layouts |
| Mobile controls research | Claude Doc https://claude.ai/artifact/8wjt5w6tzMXmBzZeNSbrDo |

## Recent passes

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
   hits keep about 50% speed; drops are always full width; no 360° spirals (the line can't cross
   itself).
7. **Ghost:** never checked by eye when it diverges from the rider; no tint or label.
8. To watch: kicker sort order against trees (−40), collision radii, chunk paint cost (3 per frame),
   whether the minimap orientation reads well.
9. Cleanup: `RAIL_H`, `vRail`, `railModel` in `30_models.js` are dead code; the course `cap` field
   is unused.
10. Phase 2 candidates (not agreed): live AI rivals, a trick-score mode, more courses or mountains,
    rider customisation.

## Feedback log

_Newest first, with what was changed._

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
