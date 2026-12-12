# Glasswing Ridge — design doc

Plan: [glass.plan.json](glass.plan.json) · sketch: [glass.svg](glass.svg) · method:
[../course_method.md](../course_method.md). Status: **draft for Matt's sign-off**, nothing rebuilt yet.

## Identity

- **Story:** race the sunset down a knife-edge ridge of wind-polished ice, from the crest to the valley
  lights, while the light goes from gold to violet.
- **Motif:** the glass wings, paired fins of clear ice that catch the low sun. A small pair frames the
  opening jump, a garden of them makes the first fork, a pair flanks the spillway, and a giant pair
  stands either side of the K4 finale.
- **Palette:** the light walks down the run, but the snow always reads as snow: white with a rose cast,
  wind ripples in blue-violet shadow, never sandy yellow (Matt, 2026-12-11). Gold light at the crest, rose in the middle, lilac then violet at the
  bottom; the sun sets during the finale. Ice is glassy cyan with white glints; rock is dark plum.
  Warm amber windows in the timber room are the only warm light after the crest.
- **Sound:** wind at the top, creaking ice in the icefall, rushing water at the dam.

## Rooms

| # | Room | s (u) | time | Ground | Edge | Width | Job | Kit |
|---|---|---|---|---|---|---|---|---|
| 1 | Crest & Cornice | 0–4500 | 0–13 s | wind crust, sastrugi | rock teeth left, cornice right | 240 | payoff | first wing pair, cairn, wind flags, start hut |
| 2 | Fin Garden | 4500–7800 | 13–22 s | scoured crust | ice fins | bowl 340 | build | ridgefin slabs, small fins as islands, stripped bushes |
| 3 | Pylon Icefall | 7800–14500 | 22–38 s | blue sheet ice, cracks | serac walls | neck 200 | payoff | pylons marching down, seracs, crevasse poles, cable drum |
| 4 | Timber Shelf | 14500–22400 | 38–60 s | sheltered pack, amber pools | first trees | 260 | release | flume, fences, weather hut with lit windows, anemometer mast |
| 5 | Spillway Wall | 22400–30200 | 60–81 s | pack, then rock bands | cliff and void | neck 200 | payoff | tank, dam with one spillway gap, pump hut, pipes, wings at the gap |
| 5b | Glass Caves | 35100–38700 | ~+12 s | glass ice, glowing meltwater | glacier walls and roof | 320 | payoff | snout with three openings, ice columns, icicles, skylight, arches, window ([glass_caves.md](glass_caves.md)) |
| 6 | Glass Pipe | 30200–36500 | 81–98 s | glowing glass ice | ice walls | neck 200 | payoff | lights frozen in the walls, icicles, lip flags |
| 7 | Wingspan | 36500–40336 | 98–105 s | violet dusk snow | open sky | bowl 340 | payoff | giant wing pair, finish deck, crowd stand, valley lights |

## How each room plays

The look of each room explains its rule. Strip the art and the room should still ride differently.

| # | Room | Rule | What changes for the rider |
|---|---|---|---|
| 1 | Crest & Cornice | risk | The fastest line hugs the cornice lip over the void. The lip breaks away under a rider who lingers on it. |
| 2 | Fin Garden | architecture | The glass wings are wallride faces: lean into a fin to ride up it, carry speed and pop off its top. Fins stand in the run as islands, so you pick which ones to ride. |
| 3 | Pylon Icefall | surface | Sheet ice: low grip, so you can't carve hard and must turn early. The pylon cables give a grind line above the ice; crevasses to jump. |
| 4 | Timber Shelf | jib | A sheltered rest with the long flume grind and a fork; the mid-course K3. |
| 5 | Spillway Wall | commit | One iced spillway gap through the dam, the drop, then the spiral that passes under its own deck. |
| 5b | Glass Caves | lines + roof | Three openings, three lines (colonnade rails, fast meltwater under falling icicles, grotto kickers). The roof caps your air and hides what's ahead; the skylight is the one big air; hop between the arches and leave through the window on the K3. |
| 6 | Glass Pipe | pipe | Glass half-pipe: transfers and spins off glowing walls. |
| 7 | Wingspan | architecture | The giant wings either side of the K4 are wallride ramps: take the K4 down the middle, or ride a wing and launch off it over the crevasse's narrow end (riskier, more points). |

## Signature moments

| # | Name | Time | Landmark + feature | Framing |
|---|---|---|---|---|
| 1 | Crest Leap | 2 s | the run opens with a K3 off the crest between the first wings, sun behind you | the wings stand at the gate and glow; the lip is the horizon |
| 2 | Spillway Drop | 67 s | through the dam's one iced spillway, the 30 u drop, then the 360° spiral that passes under its own deck | the dam wall fills the frame with one lit gap; you see the spiral's deck below as you drop |
| 3 | Wingspan | 100 s | the K4 launches between two giant ice wings over the last crevasse as the sun goes down | the run widens into a bowl and the wings rise at its far side |

The spiral below the weir landed in the terrain thread (commit 4d49efd); it becomes the second half of
moment 2 and the clearest "you were there" in the game so far.

## What the rebuild changes

- Bowls at 340 u in rooms 2 and 7, necks at 200 u in rooms 3, 5, 6 (width ratio 1.6 now, target ≥ 2).
- Releases: 4 s of open crest after the Crest Leap before the first berm, and a calm run-out after the
  spiral before the pipe.
- Per-room ambient light (the gold → violet walk); today the whole course has one dusk tint.
- New models: glass wing (small and giant), serac block. Mock-up versions exist in `tools/mockup/layer.js`.

## Lint now

Fails: width ratio 1.6; one neck below 220; no release after moments 1 and 2; frame test fails in all
seven rooms (Glass Pipe 62% bare). Passes the rest.
