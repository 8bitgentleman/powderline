# Per-pixel depth buffer (2026-12-14)

Matt saw a sprite-stacking clip (a pixel-voxel gunship over a grass field, no 3D engine) whose renderer writes every
voxel into one shared depth buffer. This page records whether that fits Powderline, what it fixes, what it costs, and
how it was built. Matt picked option A ("build the depth buffer"), so it is **on by default**: Settings >
"Pixel-exact depth" turns it off (the old sorted draw) for a slow phone, `#nozbuf` / `#zbuf` in the URL force it.

## How the game draws today

`renderFrame` (`src/60_render.js`) collects every sprite on screen and sorts them by **one key each**: the screen row of
the object's foot, with nudges (`OB_NOCOL` rails and kickers -40, `OB_HANG` banners +40, riders +40 / +81 in the air,
lift cars +40, `OB_SKY` last). A long or tall object has one key for its whole body, so it is either wholly in front of or
wholly behind its neighbour. Rock reliefs and overpasses are canvas polygons slotted into the same order; overpasses are
drawn twice (once under the sprites, once over a rider beneath), and the rider gets a faint second pass "through trees".

## The idea

In this oblique view a voxel drawn at screen row `Y`, lifted `k` px off its foot, stands on the ground at row `Y + k`.
That foot row is a true depth (bigger = nearer the camera): the paper's `y·cosE + z·sinE`, in our projection. The bake
already paints slice `k` at `oy - k`, so baking a second atlas with each slice filled with the value `k` gives depth for
every atlas pixel. A sprite pixel is written only if it is nearer than what is already there.

## How it works (`src/66_zbuf.js`)

- `ZB.on` switches the sprite pass to a JS compositor: one RGBA buffer + one Float32 depth buffer at the game's low-res
  size (236 x 509 on a phone), put on the canvas in one blit (`zbFlush`, only the dirty rectangle).
- **At bake time** (`zbKeep`, called from `bakeModel`): each atlas cell is kept as compact palette rows (start, length,
  offset, Uint8 or Uint16 palette indices). 10 to 30 MB a course, no full CPU atlas copies.
- **Slice height per pixel** (`zbCellK`): worked out per cell the first time that angle is drawn, by mapping each pixel
  back through the slices from the top; the first voxel hit gives k. Outline pixels take the k of the voxel beside them and
  test without writing. `zbWarm` spends up to 1.5 ms a frame filling the neighbouring angles and then every model on the
  course, so a model is usually ready before it shows. First use over a whole course: 0.2 to 0.6 s of CPU at 4x throttle,
  spread over frames (it was 7 to 20 s in the first prototype).
- Depth of a pixel = its row + k + (foot - drawn row) + a per-model bias (`ZB_BIAS`, below).
- Riders, rivals and the ghost (live stacks): rasterised in JS (`zbLive`, nearest texel at each pixel centre, as
  drawImage does with smoothing off) into a tight box around the stack, with each pixel's slice k, then composited.
  (Until v0.47.1 they were drawn to scratch canvases and read back with getImageData: ~3.4 ms a frame on a Mac.) The rider's depth gets back what `zLift` squeezes off heights over 24, or a rail
  would hide the feet of whoever grinds it. Player pixels that fail the test are blended at 28%: the "see the rider
  through trees" pass, now per pixel.
- Square and puff particles test against the sprites (never write depth). Stomp shockwave blocks, wind-leaning trees and
  turning flags (`windDraw` with a `foot`) go through the buffer.
- Reliefs (canvas polygons) still sort as before; they flush the buffer only when they overlap what is waiting in it.
- `node tools/pl.js zscan <course> [--every s] [--top n] [--throttle 4] [--probe x,y] [--pairs n] [--pair-shots re]`
  rides the attract race (seeded), renders each sampled frame both ways, counts the pixels that differ and times both.
  `--pairs` lists which model now covers which (the audit for props built to overlap), `--pair-shots` crops the best
  frame of the matching pairs, `--probe` logs every write at one pixel.

## What it fixes (images: project files `depth/fixes.png`, `depth/rooftop_three_ways.png`)

Found by `zscan` on all four courses, each checked by eye:

1. **Rails on rooftops vanish under the roofs** (First Tracks village rooftop line): rails sort 40 above their foot, so every
   roof they cross paints over them, even under the rider grinding it.
2. **Mill Row's conveyor belt hides under the shed roofs** (Neon Couloir): the same, for the belt rail material.
3. **Chained pieces overlap each other**: the First Tracks creek bridge deck shows a sawtooth seam where each segment's
   front paints over the next; with depth the deck is one continuous surface.
4. **Rails cut by low scenery beside them** (the creek log rail through the ice bushes).
5. Riders in the air no longer need the +40/+81 nudges; particles and spray stop painting over trees in front of them; the
   stomp ring's near half can pass in front of the rider's board. (Small on screen today.)

A sort tweak (rails keyed by their height) does show the rooftop rail, but then paints it over the houses where it drops
back to the snow: `depth/rooftop_three_ways.png`. Sort nudges move the bug; they don't remove it.

## Props built to overlap (image: `depth/breaks.png`)

Some props were built against the sort order and overlap in 3D. True depth then shows the inside. Each is fixed by a
bias in `ZB_BIAS` (px added to the model's depth; + comes forward), found with `zscan --pairs` and checked with
`--probe` and crops:

| Model | Bias | Why |
|---|---|---|
| `prop_buriedfront*` | +8 | Couloir lantern kicker booth stands 2 px inside the ramp |
| `prop_buriedgable*` | +4 | its gable end, same booth |
| `prop_buriedroof*` | -3 | the roof skin's red eaves sit 1 px proud of the kicker (red specks) |
| `gantrypost` | +16 | Neon gantry legs stand inside the kickers |
| `prop_landing*` | +3 | stair landing's lemon lip was thinned by the step below |

Pairs checked and left alone (they look right with depth): spruce/crag interleaving, gantry beam over load, cable over
beam, boulder over serac, cave wall over arch, crag over rail ends, Pocket boards and flags.

## Cost

Desktop, 1x, Glasswing, 3300 frames, ms per frame (timers around each part of `renderFrame`):

| | frame | riders (`zbLive`) | blit (`zbFlush`) | baked sprites | warming |
|---|---|---|---|---|---|
| first build | 6.98 | 1.39 | 0.86 | 0.11 | 0.17 |
| tight rider box | 6.36 | 0.88 | 0.78 | 0.11 | 0.16 |

4x CPU throttle (a slow phone), `renderFrame` median / p90, phone view, headless Chrome (software canvas, so the
baseline is slower than a real phone's GPU; the added JS time is what matters):

| Course | sorted | depth |
|---|---|---|
| First Tracks | 8.9 / 16.2 | 12.5 / 19.9 |
| Glasswing | 9.3 / 17.7 | 12.6 / 25.3 |
| Neon Couloir | 11.1 / 17.2 | 13.7 / 26.3 |
| Pocket Peak | 19.9 / 28.8 | 22.3 / 32.5 |

(Before the tight rider box; it takes about 2 ms more off at 4x.) So +2 to +3.5 ms median on a slow phone. Load:
`zbKeep` adds 5 to 15% to the bake. That is why Settings keeps the sorted draw as a fallback.

**Real GPU (Matt's M1 Max, Brave, 1440x900, Pocket Peak, 8 spots, `renderFrame` median), v0.47.1:** main 10.5 ms ->
5.4 ms (2.0 ms with the depth pass off). What it took, all found by CPU profiles on the Mac (the cloud's software
canvas hides GPU stalls):
- never read a GPU canvas back mid-frame: riders are rasterised in JS (above); slice occupancy (`zbOcc`) comes from the
  voxels at `toModel` (`m.zocc`), not from the strip canvas; the night light's glow sprites are CPU canvases
  (`willReadFrequently`), so drawing them into the CPU light layer doesn't stall (59_light: 3.0 -> 0.2 ms);
- smooth night light at quarter resolution (`LIGHTFX.res` 4);
- left as is: `ZB.cv` must stay GPU-backed (a CPU one cost +2.6 ms); flushing only dirty tiles saved nothing measurable.
  The one big cost left is `zbPut`'s putImageData upload (~2.5 ms on Pocket, 11-19 flushes a frame).

## Options (Matt picked A, 2026-12-14)

- **A. Productionise the canvas depth buffer** (2 to 4 days): k bake inside `bakeModel` / at load, drop the sort nudges and
  overpass second pass, fix the props `zscan` flags, a Settings fallback to the sorted draw for weak phones, check on a real phone.
- **B. Sort tweaks only** (hours): per-case nudges for rails on roofs. Fixes 1-2 partly, causes new overlaps (see the three-way image).
- **C. WebGL sprite pass** (1 to 2 weeks): each atlas a texture with its k atlas, GPU depth test, nearest sampling so it stays
  pixel art. Fastest at runtime and frees CPU, but lighting, reliefs and overpasses move too. A big change.
- **D. Park it**: keep the prototype and `zscan` as an audit tool.
