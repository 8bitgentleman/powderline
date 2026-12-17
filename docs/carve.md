# Four-view carving (trial, 2026-12-17)

Draw a prop as four flat pixel pictures (top, side, front, back) and let the game carve the voxel model from them,
instead of writing `v.box` / `v.ell` code. Ported from the visual-hull step of
[danielwh2/sprite-stacking](https://github.com/danielwh2/sprite-stacking) (MIT). That repo's renderer is the same
sprite stacking the game already does (squash, 1 px per layer), so only the authoring step was worth taking.

- `src/31_carve.js` `carveVox(V, o)`: views as character grids + palette -> a `Vox`. Contract at the top of the file.
- `src/34_views.js`: the trial props, `prop_snowcat_carved` (beside `prop_snowcat`) and `prop_sculpt0_carved`
  (beside the ellipsoid ice bear `prop_sculpt0`). Nothing places them on a course.
- `node tools/views.js sheet.png NAME`: a 1:1 PNG from any pixel editor (four views in a row on transparent, empty
  columns between) -> the grids to paste into `34_views.js`.
- `node tools/pl.js turn prop_a,prop_b --views NAME`: the drawn views, then each model at 8 angles in the game's
  renderer. Use it to A/B a carved prop against the coded one.

## Drawing a prop (the loop)

1. In Aseprite (or anything), draw TOP, SIDE, FRONT, BACK in one row at one pixel per voxel, on transparent, with an
   empty column between views and their bottoms level. TOP is length x width with the front at the left (x = 0);
   SIDE is length x height seen from -y; FRONT and BACK are width x height, columns in the same y order (not
   mirrored). Flat material colours: the game shades the faces. Example: project files `carve/snowcat_views_1x.png`.
2. `node tools/views.js mything.png MYTHING_VIEWS --write --model prop_mything [--glow ab] [--round 4]`
   writes the views and a `def()` into `src/34_views.js` (rerun to replace them; `--glow` names the palette
   characters that glow, read them off the printed palette).
3. `node tools/pl.js turn prop_mything --views MYTHING_VIEWS` (and `--tod night`), then place it like any model.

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
