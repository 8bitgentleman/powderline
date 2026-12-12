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

## What was built (see the sections below for status)

1. **Canyons, pits and ledges with real depth** (`Y`, `E` tokens, `src/61_depth.js`): the far wall is drawn
   in strata between the lip and a floor that sits lower **and** closer to the vanishing point, so it slides with
   a little parallax as you approach. Trestle legs and the shadows of bridges land on the floor. Haze and mist
   deepen it. Plank bridges where a canyon has a gap.
2. Particles: spindrift off canyon lips, mist in canyons, flakes falling past the lip.

Mock vs game pictures are in project files `inspo/`.
