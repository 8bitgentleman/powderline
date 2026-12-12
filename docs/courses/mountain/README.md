# The small mountain

One small mountain, packed with things to ride, hit and look at. It starts from four images Matt brought: start
gate, plaza, canyon run, finish gate. They are a jumping-off point, not something to trace: keep the ideas and the
density, and make every model, name and sign our own.

`board.json` is the annotated map: lanes, areas with heights, objects and open questions. Every entry began as a
guess read off the images by eye. `status: "checked"` means Matt agreed or drew it himself; trust only those.

## Open the board

```sh
node tools/mountain/serve.js     # then http://localhost:8766/  (.claude/launch.json "mountain-board")
```

It needs the four reference images in `tools/mountain/ref/1.jpg` to `4.jpg`. They are git-ignored because they
carry another game's branding, so a fresh clone has the map without the pictures.

- **Questions** first: the answers change what gets built. **Check** then steps through the guesses.
- Tools: V select, L lane, A area, O object, N note. Enter finishes a shape, Esc cancels, C means "looks right".
- Double-click a line to add a point, right-click a point to remove it. Object boxes hide when zoomed right out.
- **Models** lists each distinct model once, with how often it is used and which Powderline model to start from.

## For a thread

- Read and edit `board.json` directly. An open board picks up your change when Matt returns to the tab; if he has
  unsaved edits it asks him which to keep.
- Don't run `tools/mountain/seed.js --force`: it replaces Matt's corrections with the first guesses.
- Coordinates are board pixels, y down the mountain, 864 wide and 5280 long. The two 240 px gaps are joins nobody
  has drawn yet.
- Heights are relative steps, not voxels. The images disagree on perspective, so take sizes from existing
  Powderline models rather than measuring boxes.
- Build with voxel sprite stacks like the rest of the game (`PROPS`, see [../../props.md](../../props.md)), not flat
  sprites: the camera turns, and one model then works in every panel.
