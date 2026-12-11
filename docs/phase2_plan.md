# Phase 2 plan: playtest feedback

> **Historical.** Written 2026-12-10 after playtest 1. Sections A, B, D and terrain priorities 1-2 are built; the file:line references are stale. Current behaviour is in [architecture.md](architecture.md), [course-dsl.md](course-dsl.md) and [terrain.md](terrain.md); open items are in HANDOFF.md.

These are condensed from four planning agents. The file:line references are as of 2026-12-10, before any phase-2 edits. Pacing targets are in `beat_findings.md`.

## A. Board feel: readable flips, scale with height, switch
- **Why flips are confusing:** the board is one voxel layer (`30_models.js:17-18`), so it has no underside colour. When inverted, `drawStackLive` (`vendor/10_stack.js:85-110`) paints the slices in the same order, so the head ends up painted over the board. The 96×96 scratch canvas also clips inverted, scaled stacks.
- **Fix:**
  - Add a z0 **base layer** to the rider model in a strongly contrasting emissive colour.
  - When `spread<0`, paint the slices in reverse order.
  - Grow the scratch canvas to 128 and scale the per-slice lift by `sc`.
- **Height scale:** `sc = 1 + 0.45*(1-exp(-h/70))`, where `h` is height above the ground, not absolute z.
  - It replaces `1+z/420` (`60_render.js:286,374`).
  - The shadow stays on the ground and shrinks by `1-min(0.3,h/500)`.
- **Switch:** `land()` (`50_sim.js:209`) snaps the heading back to forward, so a 180 can never land switch.
  - Add a stance flag `r.sw`. Measure the landing error against either end of the board.
  - The trick name gets a `Switch ` prefix and a ×1.2 bonus.
  - The other places that need it: skating sign (`:92`), grind entry and exit, mirroring the carve pose, the spray direction, and the bot steering off its effective forward.

## B. Spline rails
- **Today:**
  - Rails are straight chords between `trackPoint(s)` and `trackPoint(s+len)`, so they cut corners on curves (`40_course.js:79-84`).
  - Height is a constant `RAIL_H=9`.
  - You can only get on from the air, with a 7 u lateral window (`50_sim.js:180-190`).
  - The bot misses that window, which is why it hits only 2–3 of 10–13 rails.
- **DSL:** `R<len>[@lat,lat..][^h,h..|^b|^m|^t|^k|^d][:mat]`. Lat and height are both Catmull-Rom control lists. The default `^m` is (1,9,9), a ramp you can ride onto.
- **Bake:** sample every 4 u into typed arrays (pos, tangent, z, cumulative length, slope). Add `railAt`, plus `railProject` as a windowed brute force.
- **Render:** chains of short segment models via `railSegModel(len,h0,h1,mat)`, cached, 32 angles.
- **Mount:**
  - **Ground entry:** at the low end, heading within ~37° and more than 40 u along the rail; holding down skips it.
  - **Air entry:** anywhere along the rail, using a swept height test and a 16 u + speed lateral window.
  - Magnet assist in both cases.
- **Grind:**
  - Follows the spline. Speed comes from slope and drag, and curvature kicks the balance.
  - On exit, the rider leaves along the end tangent with any vertical speed.
  - Box rails just drop off the end.
- **Bot:** commit to a reachable rail, aim at a point behind the entry along its tangent, and time the ollie for tall rails. Target: the pro bot hits ≥80% of rails.
- Seed the balance noise. It currently comes from `Math.random`, which makes the pars non-deterministic.

## C. Terrain engine (priority = fun ÷ effort)
1. **Real cross-slope** (~120 lines).
   - `bk` becomes a bank angle in degrees, and `groundAt` returns `slopeLat`.
   - The sim gets lateral gravity in place of the outward spring.
   - This unlocks deep berms, off-camber turns, halfpipes `H`, quarterpipes `Q` and V-chutes `V`.
   - Pipe lips launch the rider.
2. **Ground falling away launches the rider**, instead of the snap at `50_sim.js:120` (~50 lines).
   - Adds drops `D<h>`, hanging obstacles that only hit you in the air (`W.oz0`), and `OB_BOUNCE` inflatables.
3. **Zone/theme layer** `z:<theme>` (~150 lines).
   - Each theme gets its own palette and props.
   - First set: forest, beech lanes and terrain park. Then setpieces one at a time: grindable power lines, dam, saw mill, town, ice cave.
4. **Width** `w<w>[:ease]` and partial-width **surface patches** `p…` (~30 lines).
5. **Hard walls and canyons** `X` (~40 lines).
6. **True branches and forks** (~250 lines; the riskiest).
   - Each branch is its own line object and rejoins via a `j<sMain>` Hermite.
   - Locate becomes line-aware; progress is mapped for splits and ghosts.
7. **Roofs, tunnels, ice cave, and spirals of 360° or more** (these need layers or bridges).
   - Turns of ≤300° already work.
   - The camera's turn-follow should speed up on tight turns.

## D. Hero rider
- **Why it reads as a thumb:**
  - At 1 voxel per pixel, model +x folds into the stacking direction, so only the y extent shows as width. The rider is 3 px wide and about 18 px tall.
  - The helmet matches the snow colour, and the pants match the outline colour.
- **Recommended:** "Kiko Lumen".
  - Signature traits:
    - an oversized tangerine beanie with a lemon pom: it's the top slice, and the pom swings and flies off on a bail;
    - a colour-block backpack sticking out along −y, which gives width and shows which way the rider is facing.
  - Model: `Vox(25,17,23)`. Violet jacket, an A-frame stance, arms reaching out in y.
  - Board: violet top sheet, lemon base.
- The full voxel blueprint, per pose, is in the agent report, summarised in the chat log of 2026-12-10. Alternatives: Rook (trapper hat and scarf) and Dot (giant mitts, X silhouette).
