# Powderline

**A top-down voxel snowboard racer that runs in your browser.** Carve down three hand-built mountains, hit
kickers and spline rails, chain tricks into a combo multiplier, and race five CPU rivals to the bottom.

### [▶ Play Powderline](https://8bitgentleman.github.io/powderline/)

Works on desktop (keyboard or controller) and on phones (a steering slider and buttons). No install, no account.

![Big air over the neon crevasse, a stomped Backflip Tail Grab 900, a backflip under the lift line](docs/img/hero.jpg)

| | | | |
|:-:|:-:|:-:|:-:|
| ![Frontflip off the wing kicker on Glasswing Ridge](docs/img/glasswing_frontflip.jpg) | ![Stomped landing past the big crevasse on Glasswing Ridge](docs/img/glasswing_stomp.jpg) | ![Rooftop rail through the First Tracks village](docs/img/first_tracks_rooftop_rail.jpg) | ![Grinding the mine rails on Neon Couloir](docs/img/couloir_mine_rail.jpg) |
| ![Stomped landing on First Tracks](docs/img/first_tracks_stomp.jpg) | ![Backflip in the Neon Couloir pipe](docs/img/couloir_pipe_backflip.jpg) | ![Stomped landing in the Glasswing ice cave](docs/img/glasswing_cave_stomp.jpg) | ![Stomped landing under the Neon Couloir lift](docs/img/couloir_lift_stomp.jpg) |

## What's in it

- **Four courses**, each a run of rooms that play differently: *First Tracks* (day, ending in a hillside village
  maze), *Glasswing Ridge* (dusk, ice fins, an icefall and a cave), *Neon Couloir* (night, lantern-lit, a mine, a
  pipe and a sawmill), *Pocket Peak* (a whole mountain in one short run: chutes, a gorge with waterfalls, a plaza,
  a graffiti canyon, three lifts).
- **Race mode** against five CPU rivals who pick their own lines, and **Time trial** with ghosts and
  bronze, silver, gold and Pro medal times, with local records.
- **Tricks:** spins to 1440, flips to triples, grabs, switch, curved spline rails and boxes, all chained into a combo
  multiplier. Let go early and land square to **stomp** it: a voxel shockwave, extra speed and more hype. Hype buys
  boost.
- **Controls for everything:** keyboard, any Gamepad API controller (Xbox, PlayStation, Switch Pro) with rumble,
  or a steering slider and buttons with haptics on phones.
- A procedural soundtrack and an announcer who calls your tricks.

## Controls

| Key | On snow | In the air | On a rail |
|---|---|---|---|
| ← / → (A / D) | steer, carve | spin | balance |
| ↑ (W) | tuck | front flip | |
| ↓ (S) | carve / brake | back flip | |
| Space | jump (hold to load) | | hop off |
| J or X | | grab | |
| K, C or Shift | boost (spends hype) | | |
| Esc or P / R / M | pause / restart / mute | | |

Controller and touch layouts are in [docs/controls.md](docs/controls.md) and on the in-game help screen.

## Build and run locally

Powderline is one HTML file: plain JavaScript and Canvas 2D, no framework and no runtime dependencies. You need
`node` (for the syntax check) and `python3`.

```sh
./build.sh                    # vendor/*.js + src/*.js -> index.html (the whole game)
python3 -m http.server 8765   # then open http://localhost:8765/
```

Edit `src/`, never `index.html` (it is generated and git-ignored). The tests are plain node scripts:

```sh
node test/bots.js             # bots ride every course: times, bails, rails
node test/rivals.js 6         # CPU rival races
```

More in [CLAUDE.md](CLAUDE.md) (project map) and [docs/](docs/) (architecture, course script, props, controls,
testing).

## Deploying

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) builds `index.html` and deploys it to GitHub Pages.
It runs when the version number in `VERSION` changes on main, or by hand from the Actions tab. Merges that leave
the version alone don't change the public page.

## Credits

Made by Matt ([@8bitgentleman](https://github.com/8bitgentleman)). Every model, course and sound is original to
Powderline.
