# Terrain and FX from Matt's inspiration images

Matt sent 17 images (2026-12-12): 15 in the first batch, then 2 dense top-down screenshots from a pixel-art
snowboard game, with the note "I like how they do mountains and pits/canyons. You can really see the depth".
This page mines them for **terrain** and **particles/FX** (props are mined by the props thread, docs/setpieces.md).
Ideas only: several images are from other games or films (a Snowline-style editor, an SSX-styled pixel game,
a Disney layout painting). Nothing here copies a layout, a character, a logo or a look.

Every idea is judged by Matt's rule: **does it change how you ride?** A pretty edge is not enough.

## What the images teach

### A. Depth (the top priority, Matt's note on the last two images)

| Seen in | What it is | What it teaches |
|---|---|---|
| Pixel game 1 (chasm with two plank bridges) | A canyon right across the run, its far wall a tall band of layered rock, snow caps on both lips, two narrow plank bridges | Depth reads from **the wall that faces the camera**, banded into strata, plus **a lip that overhangs it**. The canyon is a decision: thread a bridge or jump it |
| Pixel game 2 (S-run on a bench) | The piste carved along a shelf; dark canyon floors below it on both sides; trestles standing on the canyon floor; a road on stilts | **Things standing on the floor** (trestle legs, stilts, trees) are the strongest depth ruler: their length is the depth. Floors are darker and hazier than the shelf |
| Both pixel games | Rock faces are warm grey-brown, cracked into blocks, with snow caught on every ledge | Faces are **in shade** (the sun is behind them), lit only on ledge tops; snow on ledges breaks the wall into readable layers |
| Ink dungeon map (isometric) | Plateaus joined by stairs; switchback ledges carved into walls; arches | Multi-level ground reads by **thick dark walls under bright floors**; every level change is a heavy black band |
| Disney layout (sledding slope) | Rock bands across a slope with snow chutes between them | A band of rock across the run with gaps is a **choose-your-gap** moment |
| Frozen waterfall photo | An ice pillar on a banded sandstone cliff | Horizontal strata + one vertical ice column = scale |
| Night train painting | A dark creek winding through deep snow, a trestle on piers over it | A thin dark line in snow reads as a **channel** with depth; piers below a deck sell height |

How our camera sees depth (`60_render.js`): downhill is up the screen and height lifts things up the screen
(`zLift`, squash `SQ` 0.72). So a face that looks **uphill** (toward the camera) is visible, a face that looks
downhill is hidden behind its lip. That is why our drops (`D`) read flat: their face looks away. A **canyon's
far wall** looks straight at the camera, so canyons are where depth can live. Side walls are edge-on in a pure
oblique view, so they need a touch of **perspective** (deeper = closer to the vanishing point) to show.

### B. Shapes that change the line

| Seen in | Idea | How it changes riding |
|---|---|---|
| Pixel game 1 | **Canyon with plank bridges** | Jump it from a kicker, or thread a narrow bridge at speed. Miss = fall |
| Pixel game 2, editor shot | **Pit** in the middle of the run (a sinkhole) | A hole to go round, left or right; its rim is a line |
| Pixel game 2, Disney layout | **Ledge**: a run along a shelf with a sheer drop on one side | The edge is lethal: no drifting wide on a carve, necks get scary |
| Pixel forest (wind-scoured clearing) | **Wind lips**: crescent drifts in the lee of rocks and trees | Natural side hits off the main line |
| Poster, pixel cabin run | **Pillows**: rounded powder mounds stacked down a slope | A rhythm line of small drops |
| Pixel cabin run, SSX-style screenshot | **Groomed ribbon through powder**: one smooth corduroy track snaking through soft snow | Stay on the ribbon to keep speed, or cut straight through powder |
| Night train, resort concept, editor shot | **Frozen creek / ice channel** winding through the run | A fast sunken lane, slidey, with walls |
| Painted hot springs | **Steaming pools** in the snow | Skim at speed or sink; spray and steam |
| Course sketch (forest room) | **Logs across the run** | Ollie timing (props thread: `Plog` exists) |
| Resort concept, editor shot | **Ice spikes / rime ghosts** standing in the run | A natural slalom (props thread) |
| Editor shot | **Ice arches** you ride under | Ride-under depth (props thread; overpasses exist) |

### C. Particles and FX

| Seen in | FX | Use |
|---|---|---|
| Rock concepts, Disney insets | **Spindrift**: snow streaming off ridges and lips in the wind | Shows wind; marks a lip you can launch off |
| Night train, both pixel games | **Falling snow** in depth (near flakes big and fast, far flakes small) | Atmosphere; flakes that fall past a lip into a canyon sell its depth |
| Pixel game 2, resort concept | **Mist in canyons** | Depth haze: the floor fades the deeper it is |
| Cabin ink drawing | **Chimney smoke** bent by the wind | Village life, wind direction |
| Painted hot springs | **Steam** off water, **falling leaves** | Room identity |
| Night train | **Headlight cone** on snow, **lit windows** | A train's light sweeping the run before it arrives (telegraph) |
| Cabin ink drawing, Disney layout | **Tracks** of someone who came before | Hints at a hidden line |
| Stadium shot | **Paint-spray cannons** over the run | Spectacle near the finish |

### D. Rock, ice and mountains (Matt: "what about rock outcroppings and mountains?")

| Seen in | What it is | What it teaches |
|---|---|---|
| Rock concept sheet | Mesas, round domes, needle spires, each with a flat snow top and wind plumes | Three silhouettes from one recipe: **footprint + height + snow cap**. Width/height ratio is the whole character |
| Disney layout | Rock bands across the slope with snow chutes between | A row of masses with gaps is a **pick-your-gap** gate |
| Pixel forest | Half-buried boulders with drift tails downwind | Small tors in the run are obstacles; a drift tail shows wind |
| Ink cabin drawing | A rock fin beside the cabin | A tall narrow mass reads from one dark side face plus one bright top |
| Frozen waterfall photo | An ice column on a banded cliff | **Ice is the same mass in another palette**: pale cyan faces, vertical streaks instead of strata |
| Editor shot | Overhanging ice cliffs, ice arches, rime-ghost spires | Ice spires in the run make a natural slalom |
| Resort concept | Ice-spike clusters, scree under cliffs | Clusters (one big, two small) read better than lone spikes |
| Both pixel games | Canyon walls and rock benches framing the piste | **Mountains are walls that frame the run**: a cliff along the piste edge with its shadow lying across the snow |

How it reads in our camera: a mass is a footprint extruded up by `zLift(h)`. Only faces that look uphill or sideways
toward the camera are drawn (back-face culling), each banded with strata (rock) or streaks (ice), snow on ledges, a
dark ink foot line and a snow top. The cast shadow is what makes the height read on white snow.

## What was built

All of it is on the hidden terrain lab course, `index.html#lab=terrain`, and checked by `node test/lab.js`
(clean bot 0 bails; the pro bot clips the ice needle cluster once, which is fine: a clean line exists).

| Token | Feature | How it changes riding | Commit |
|---|---|---|---|
| `Y<w>:<depth>[@l0,l1][/skew]` | **Canyon or pit** with real depth: strata far wall, snow-capped lip, floor lower and pulled to the vanishing point (parallax), creek, trees and mist on the floor. Gaps between Y spans at the same s become **plank bridges with rope rails** | Jump it, thread a bridge, or go round a pit. Fall in = bail | 5f3c21a |
| `E<len><l\|r>[:depth][:width]` | **Ledge**: the piste runs along a shelf with a sheer drop on one side | Drift wide and you go OVER THE EDGE | 5f3c21a |
| `T<r>[@lat][^h][:ice]` | **Tor**: a rock (or ice) mass r across, h tall. Wide+low = mesa, narrow+tall = needle, rows with gaps = rock band | Solid: hit it and you go down unless you are in the air above it | f61536c |
| `G<len><l\|r>[^h][:ice]` | **Gorge wall**: a cliff rising from the piste edge, shadow across the run, trees on top | Walls shove you back in: the run becomes a corridor | f61536c |

Particles: spindrift plumes stream downwind off tor tops and canyon lips (a white plume over a blue-grey veil,
since white alone vanishes on snow), plus sparse streaks; mist hangs in canyon floors.

Screens: project files `inspo/terrain_in_game.png` (day lab course plus a canyon at night on Couloir).
None of these are placed on real courses yet: placements were proposed to the course thread.

### Next ideas (not built)
Wind lips behind tors, pillows, groomed ribbon through powder, frozen creek lane, steaming pools, overhanging ice
arches, falling snow in depth.
