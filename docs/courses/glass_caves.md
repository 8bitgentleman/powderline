# Glasswing: Glass Caves (design, waiting on Matt's sign-off)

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

## Build plan (after sign-off)
- Render: `63_cave.js` (render only): roof with cutaway, faces, doors, arches, window, glow-through, skylight shafts.
- Sim: roof height `caveRoofAt(C, s, lat)`: air above it clips (bail-lite: speed loss). Icicles: deterministic from
  run time (seeded), shards are short-lived solids; bots read the telegraph.
- Course: `Zcave` room in Glasswing with walls (G :ice), pillars (T :ice), meltwater lane (room lanes).
