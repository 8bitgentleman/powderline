# Glasswing: Glass Caves (built, approved by Matt 2026-12-12)

Mock: project files `identity/glass_caves_mock.png`. Lab course `index.html#lab=ice` (`LAB.ice`, 49_lab.js);
mock layer `tools/mockup/ice_cave.js` (`node tools/pl.js shoot lab:ice --s 1900 --mock tools/mockup/ice_cave.js`).

## Where
A new room between Spillway Wall (after the spiral's run-out) and Glass Pipe, about 3500 u (~12 s). Glasswing goes
from ~105 s to ~117 s (Couloir is 134 s). Light: you leave the rose dusk, go dark blue and teal inside, catch
the sunset through the skylight, and come out into violet at the pipe. It also gives ice arches the home Matt wanted.

## How it plays (every part changes the ride)
| Part | ds | What you see | Rule |
|---|---|---|---|
| Mouth | 0 | glacier face with three doors, teal glow inside | **pick a door, pick a line** |
| Blue Hall, left | 0-1500 | colonnade of ice columns, fallen-icicle rails | trick line: rails between pillars |
| Blue Hall, middle | 0-1500 | frozen meltwater, glowing | fastest (lane boost, low grip); **icicles drop on it**: glint + ring telegraph ~1.3 s, then it falls and leaves shards for ~1 s (solid) |
| Blue Hall, right | 0-1500 | grotto with small kickers | **roof caps air**: go higher than the ceiling (80) and you clip it: lose speed, drop |
| Everywhere inside | | the roof hides the cave except a hole round you | **limited sight**: read ahead by what glows through the ice |
| Skylight | 1520-2060 | roof fallen in, sunset shafts | the one big air (K2) |
| Arch Run | 2200-3300 | the roof breaks into arches | hop between arches, not under them |
| Window | 3500 | a gold-rimmed ice ring | K3 launches you out through it into the pipe |

## As built
- Matt asked for a rougher snout ("less like a subway entrance of stone"): a ragged glacier front with serac teeth,
  banded ice, cracks, torn openings and fallen blocks. Then "looks great, let's do it" (+12 s course length OK).
- Code: `src/63_cave.js` (room option `cave`, documented in its header). Shared room + script: `GLASS_CAVE_ROOM`,
  `GLASS_CAVE_SCRIPT` in 40_course.js (Glasswing after the Spillway at s 35100, and the lab course `#lab=ice`).
- Heights: roof 64 over the hall (clip above 52), arches 52 (clip above 40), window 120. Icicles: period 2.6 s,
  1.3 s warning, 0.35 s fall; under it at impact = ICICLE bail, shards = knock (speed x0.7).
- Bots: line up with the opening nearest them before the snout, keep their line through the colonnade, keep off
  drips about to fall. Pro 0 bails; clean bot sometimes clips a column (fine: Matt's rule).
- Check: `node test/cave.js`. Mock vs game: project files `identity/glass_caves_mock_vs_game.png`.
