# Soft glow and pixel dithering (exploration, 2026-12-14)

From a thread of tweets about a sprite-stacked pixel game: two tips for light on pixel art, tried on Powderline's night
light. The code is `src/59_light.js`; it only changes how the night light is drawn (render only, sim untouched).

## What was wrong with the old light

Night courses multiply the frame by a light layer: the ambient colour, plus smooth radial gradients added with
`'lighter'` for every lamp and piste pool, then a second additive gradient on each lamp (`roomBloom`).

- **Colour washes out.** An amber lamp at alpha 0.85 over Couloir's ambient is (70+216, 82+163, 132+95) = clipped
  (255, 245, 227): nearly white. Where pools overlap, every channel clips and the lamp's colour is gone. The Mill Row
  shed lamp and the rider's pool are white blobs.
- **The pools are smooth vector blobs** on a pixel-art frame, the look Matt rejected for cliffs and the shockwave.

## What `soft` does

1. **Headroom.** The same sources draw at `LGAIN = 1/4` into a CPU canvas, so a pixel holds up to 4x white before it
   clips. Every light draw (`47_rooms.js`, `60_render.js`, `63_cave.js`) multiplies its alpha by `LGAIN`.
2. **Soft cap, hue kept.** The brightest channel `m` of the total light goes through a knee at 0.7 and the tweet's
   shoulder `x / (1 + 0.68 x)`; all three channels scale by the same factor, so amber stays amber. What ends above 1
   (at most ~0.19) goes back in as a faint honey highlight. Lamp bloom uses the tweet's plain `V = m / (1 + 0.68 m)`,
   so ten overlapping lamps top out at ~1.47 instead of burning white.
3. **World-locked 4x4 Bayer bands.** Each pool's own light (not the ambient, so dark snow stays clean) is quantised
   to 4 steps per unit with a Bayer threshold squeezed to half width (`dw 0.5`): stepped rings with a dithered edge.
   The threshold is looked up by **world** position (screen pixel through the inverse camera), so the pattern sits
   on the snow and doesn't crawl as you ride or the camera turns.

`LIGHTFX` holds the knobs: `Q` (bands per unit), `dw` (dither width, 1 = full ordered-dither ramp), `knee`, `cap`
(0.68), `alb` (highlight strength), `res`.

## Before / after

`pl shoot couloir ... --glow classic|soft|full` (project files `glow/` has the full-size sheets: lantern, mill, mine,
neon, icefall).

| Mill Row: the shed lamp goes white now, stays honey-pink soft | Couloir mouth neon | Icefall serac glow |
|---|---|---|
| ![](img/glow/mill.jpg) | ![](img/glow/neon.jpg) | ![](img/glow/icefall.jpg) |

Each sheet: now · soft at full res · soft at half res.

## Cost

Measured in headless Chromium in the cloud container (software canvas, no GPU, so every number is pessimistic), phone
view 236 x 509, Couloir, 60 frames each. "Pass" is the soft-cap + dither loop with its getImageData/putImageData.

| | classic frame | soft, full res | soft, half res |
|---|---|---|---|
| Lantern Row | 4.6 ms | 7.5 ms (pass 3.1) | 4.9 ms (pass 0.75) |
| Mill Row | 4.8 ms | 9.3 ms (pass 5.3) | 5.2 ms (pass 1.6) |
| Mill Row, CPU throttled 6x | 44.7 ms | 71.3 ms | 46.9 ms |

- **Full res is too heavy for phones**: +3 to +5 ms a frame here, most of a 60 fps budget on an older Android.
- **Quarter res is the default for smooth light since v0.47.1** (`res: 4`; dithered light stays at half res; `?glow=half`
  compares). Side by side on Pocket Peak it looks the same; it cut the light's cost about 4x in the cloud.
- **Half res (`res: 2`, the dither default) costs about +0.3 to +0.4 ms a frame**, 5-8 % at 6x throttle. The dither cells are
  2 x 2 art pixels, chunkier but still pixel art.
- Day and dusk courses never run it (it needs `tod.lights`).
- Cheaper still if it ever matters: skip rows outside the lights' screen boxes, or fall back to `classic` when
  Settings > Screen FX is low.

## Video tip (README GIFs, trailers)

The tweet's third tip is about encoding: dense dithered pixels smear into blocks under H.264. `pl clip` (docs/tools.md,
[Clips](tools.md#clips-pl-clip)) encodes its stepped frames this way: nearest-neighbour upscaling to an integer size and

```sh
ffmpeg -framerate 60 -i f%04d.png -vf "scale=iw*4:ih*4:flags=neighbor" -c:v libx264 -crf 14 -tune animation -pix_fmt yuv420p clip.mp4
```

`-tune animation` and a low CRF keep flat colour and dither crisp; the world-locked dither helps too, since a pattern
that doesn't crawl between frames costs the encoder almost nothing. For GIFs, `palettegen`/`paletteuse` with
`dither=none` (the frame is already dithered; a second dither on top muddies it).

## Matt's call (2026-12-14)

Matt found the dither bands more disruptive than the smooth pools. `LIGHTFX.dither` is now off by default: `soft` is
the soft cap alone, as smooth as before (half-res light, upscaled smoothly, same small cost), and lamps keep their
colour instead of clipping white. `?glow=dither` and `pl shoot --glow dither|full` still show the banded version.
Sheets: project files `glow/smooth_*.png`.

## Open

- Matt to say whether the smooth soft cap is worth keeping over classic.
- Not tried on phones by hand; the numbers above are from a software canvas.
- `Q`, `dw` and the knee are first guesses from one sweep (Q 3/4/5/6, dw 0.35/0.5/1).
