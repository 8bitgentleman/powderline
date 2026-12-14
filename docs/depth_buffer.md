# Per-pixel depth buffer: research (2026-12-14)

Matt saw a sprite-stacking clip (a pixel-voxel gunship over a grass field, no 3D engine) whose renderer writes every
voxel into one shared depth buffer. This page records whether that fits Powderline, what it fixes, what it costs, and
the prototype that answers it. **Research only: nothing here is on by default.**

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

## Prototype (`src/66_zbuf.js`, branch `claude/project-thread-lczcy2`)

- `ZB.on` switches the sprite pass to a JS compositor: one RGBA buffer + one Float32 depth buffer at the game's low-res
  size (236 x 509 on a phone), put on the canvas in one blit. Off by default; `#zbuf` in the URL turns it on.
- Baked sprites: `zbPrep` reads each atlas back once and bakes the k atlas (outline pixels take the height of the voxel
  beside them and test without writing). Per-row spans skip empty atlas pixels.
- Riders, rivals and the ghost (live stacks): drawn into scratch canvases with a k pass, composited with depth. The rider's
  depth gets back what `zLift` squeezes off heights over 24, or a rail would hide the feet of whoever grinds it. Pixels of
  the player that fail the test are blended at 28%: the "see the rider through trees" pass, now per pixel.
- Square and puff particles test against the sprites (no bias, never write depth). Stomp shockwave blocks are depth-tested.
- Reliefs (canvas polygons) still sort as before; they flush the buffer only when they overlap what is waiting in it.
- `node tools/pl.js zscan <course> [--every s] [--top n] [--throttle 4] [--probe x,y]` rides the attract race (seeded),
  renders each sampled frame both ways, counts the pixels that differ and times both. `--probe` logs every write at one pixel.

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

## What it would break (image: `depth/breaks.png`)

Some props were built against the sort order and overlap in 3D. Example: on Couloir's lantern kickers the lit booth
(`prop_buriedfront2`) stands 2 px inside the ramp, so true depth hides it and shows the ramp's inner voxels. Each such case
needs a nudge of a few px in the prop; `zscan` + `--probe` finds them.

## Cost

`renderFrame` ms, median / p90, phone view, headless Chrome (software canvas, so the baseline is slower than a real
phone's GPU; the added JS time is the meaningful part):

| Course | 1x sorted | 1x depth | 4x CPU throttle sorted | 4x depth |
|---|---|---|---|---|
| First Tracks | 1.6 / 2.8 | 2.1 / 3.6 | 7.7 / 15.3 | 10.9 / 17.6 |
| Glasswing | 2.0 / 3.6 | 2.7 / 5.3 | 7.1 / 13.4 | 8.4 / 17.3 |
| Neon Couloir | 2.1 / 3.5 | 2.6 / 4.5 | 11.1 / 18.6 | 14.0 / 26.2 |
| Pocket Peak | 2.5 / 4.8 | 3.7 / 6.1 | 15.3 / 20.0 | 21.4 / 28.5 |

So roughly +1 ms on a desktop and +1.5 to +6 ms on a slow phone (4x throttle), worst on Pocket Peak's big voxel cliffs.
**First use of each model** costs a readback and a second bake: 7 to 20 s of CPU over a whole course at 4x, which would
stutter as models first appear. In a real version it moves into `bakeModel` (and the paint worker). Memory: a CPU copy of
each atlas used (4 bytes + 2 bytes depth per pixel).

## Options

- **A. Productionise the canvas depth buffer** (2 to 4 days): k bake inside `bakeModel` / at load, drop the sort nudges and
  overpass second pass, fix the props `zscan` flags, a Settings fallback to the sorted draw for weak phones, check on a real phone.
- **B. Sort tweaks only** (hours): per-case nudges for rails on roofs. Fixes 1-2 partly, causes new overlaps (see the three-way image).
- **C. WebGL sprite pass** (1 to 2 weeks): each atlas a texture with its k atlas, GPU depth test, nearest sampling so it stays
  pixel art. Fastest at runtime and frees CPU, but lighting, reliefs and overpasses move too. A big change.
- **D. Park it**: keep the prototype and `zscan` as an audit tool.
