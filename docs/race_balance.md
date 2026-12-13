# Race balance: tricks vs speed (2026-12-13)

Matt: "when I race the CPU I always get last and they never seem to focus on doing cool tricks. Which is it, get down
first or do tricks to get points?"

## How it works today

- **Place is only finish order.** First across the line wins. Trick score is shown on the results but never counts
  toward place.
- **Tricks are the fuel.** Every trick adds `pts / 2600` hype (a 1000-pt trick = 0.38 of the bar), a stomp +0.05,
  grinding +0.1/s, a secret lane +0.35. The combo multiplier does not add hype (it only multiplies score).
- **Boost spends it:** +300 u/s² while held, draining 0.3 bars/s. Hype caps at one bar.
- **Rivals' tricks are invisible.** `raceStep` clears every rival's events right after its step, so their trick
  names, stomps (shockwave), landings and boosts never reach the HUD, FX or audio. They land 28-47 tricks a run.

## Measured (`test/race_human.js`, the human model from `test/human.js` racing the five rivals, catch-up and bumps on)

Good player (0.14 s reaction), 10 races per course, average place out of 6:

| Player | First Tracks | Glasswing | Couloir |
|---|---|---|---|
| Tricks + boosts like the pro bot | 122.4 s, 3.8 | 144.0 s, 3.7 | 167.3 s, 5.9 |
| Tricks, never boosts | 151.4 s, 6.0 | 173.6 s, 6.0 | 189.1 s, 6.0 |
| Boosts, no tricks | 131.1 s, 5.7 | 159.3 s, 5.9 | 172.8 s, 6.0 |
| Neither | 152.7 s, 6.0 | 173.7 s, 6.0 | 187.7 s, 6.0 |

- Boost is worth about 30 s a run. Never pressing boost is last place every race.
- Tricks are worth 9-15 s, but only through boost.
- An average player (0.2 s) who boosts well still places 5.9-6.0.
- Rivals boost 20-45 s a run. Sela (racer) wins about half the races.
- Couloir: the player model bails 4.6 times a run (rivals 1-4), which is most of the gap there.

## Rival speed knobs tried (Pro level, `LVSET=...`)

| Setting | Good player place FT / GW / NC | Average player | Side effects |
|---|---|---|---|
| today | 3.8 / 3.7 / 5.9 | 6.0 / 5.9 / 6.0 | |
| lag +0.08 s, boost -0.15, tuck -0.1 | 3.3 / 2.0 / 5.3 | 5.9 / 5.5 / 5.9 | Bram stops stomping (1.4/run), Couloir bails up to 16/run |
| lag +0.12 s, boost -0.3, tuck -0.2 | 2.5 / 1.8 / 4.3 | 4.5 / 4.1 / 5.6 | more crashes, fewer stomps |
| **boost -0.35, tuck -0.3 (no lag)** | 3.6 / 1.0 / 5.1 | 5.8 / 4.8 / 6.0 | clean: stomps and bails unchanged |
| cruise cap 400 | 4.4 / 1.6 / 5.9 | 6.0 / 5.8 / 6.0 | Bram scores more (slower, longer airs) |

Lag is the wrong knob: it makes rivals crash and stop stomping (less stylish). Tuck and boost discipline are clean.

Re-run: `LEVEL=good|average PLAY=bot|noboost|notrick|both RUNS=10 LVSET=boost=-0.35,tuck=-0.3 HYPE=combo node test/race_human.js [course]`
