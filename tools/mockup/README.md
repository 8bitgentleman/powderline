# Course identity mock-ups (throwaway harness)

In-engine before/after frames for docs/courses/*.md. Not game code: `layer.js` monkey-patches a built
`index.html` in the browser to prototype the room layer (ground tint and pattern per room, edge walls,
vignettes, coloured night light, per-room ambient, a few new voxel models).

1. Build from committed files: `git archive HEAD | tar -x -C build/mock && (cd build/mock && ./build.sh)`.
2. Copy `build/mock/index.html` next to these files as `game.html` (cloud container with Playwright + Chrome).
3. `python3 gen.py && node shoot.js shots.json out && python3 sheet.py`.

`shoot.js` loads Playwright from `/opt/node-tools/node_modules/playwright` and Chrome from `/usr/bin/google-chrome`;
change those paths elsewhere. Each shot fast-forwards the pro bot to `s`, puts the rider on the centre line and
renders 40 frames at a 390 x 844 @3x portrait viewport.
