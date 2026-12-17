# Four-view carving (trial, 2026-12-17)

Draw a prop as four flat pixel pictures (top, side, front, back) and let the game carve the voxel model from them,
instead of writing `v.box` / `v.ell` code. Ported from the visual-hull step of
[danielwh2/sprite-stacking](https://github.com/danielwh2/sprite-stacking) (MIT). That repo's renderer is the same
sprite stacking the game already does (squash, 1 px per layer), so only the authoring step was worth taking.

- `src/31_carve.js` `carveVox(V, o)`: views as character grids + palette -> a `Vox`. Contract at the top of the file.
- `src/34_views.js`: the trial props, `prop_snowcat_carved` (beside `prop_snowcat`) and `prop_sculpt0_carved`
  (beside the ellipsoid ice bear `prop_sculpt0`). Nothing places them on a course.
- `node tools/views.js sheet.png NAME`: only for when the views already exist as a 1:1 PNG (four views in a row on
  transparent, empty columns between), say from a reference image: turns it into the grids. Not the normal path.
- `node tools/pl.js turn prop_a,prop_b --views NAME`: the drawn views, then each model at 8 angles in the game's
  renderer. Use it to A/B a carved prop against the coded one.

## Making a carved prop (the loop)

Everything is code: the views are character grids in `src/34_views.js`, no image editor anywhere.

1. Write the four grids in a `const NAME_VIEWS = { pal, glow, top, side, front, back }` block in `src/34_views.js`,
   with a `def()` that calls `carveVox(NAME_VIEWS)`. TOP is sx wide and sy tall (the front of the model at the left,
   x = 0); SIDE sx wide and sz tall, seen from -y, row 0 the top layer; FRONT and BACK sy wide and sz tall, columns
   in the same y order (not mirrored). Flat material colours: the game shades the faces. Keep the four the same
   size where they meet (TOP width = SIDE width, TOP height = FRONT width, SIDE height = FRONT height).
2. For anything bigger than a few dozen rows, write the grids with a short throwaway node script (fill rectangles,
   circles and rows into 2D arrays, print them as the block) and paste its output; keep the script's intent in a
   comment. That is how `SNOWCAT_VIEWS` and `BEAR_VIEWS` were made.
3. `node tools/pl.js turn prop_mything --views MYTHING_VIEWS` (and `--tod night`): the views, then the carved model at
   8 angles in the game's renderer. Fix the grids, rerun, then place it like any model.

Carve vehicles, machines, buildings and signs: hard silhouettes from a few sides. Keep coding round or branching
things (trees, blobs, ropes) and anything with a hollow.

## What it can't do

A voxel survives only where all four views cover it, so:

- Hollows nobody sees in silhouette fill in (the gap under a snowcat between its tracks, a truck bed).
- Two small things at the same height cross over into ghost blocks. The snowcat has no exhaust stack because a
  stack beside the cab would have carved a wall across the hood.
- Round bodies need `{ round: z }` (each layer clipped to an ellipse), and then come out close to what `v.ell` gives.
- Each surface voxel takes its colour from the view its face looks at, so colour bleeds by a voxel where views meet
  (orange specks on the snowcat's blade front-on). Draw views in flat material colours: `toModel()` shades faces.

Pictures: project files `carve/` (`carve_trial_sheet.png`).
