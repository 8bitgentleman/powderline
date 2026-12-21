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

Re-run: `LEVEL=good|average PLAY=bot|noboost|notrick|both RUNS=10 LVSET=boost=-0.35,tuck=-0.3 node test/race_human.js [course]`
(`LVSET` overrides the Pro level's fields; `PHSET=k=v` sets `PH`.)

## Built (v0.38.0, Matt approved 2026-12-13)

1. **Style is speed.** A trick's hype is scaled by the combo it lands in (x1, x1.5, x2 ...), a plain air with no
   spin, flip or grab gives half, and a stomp gives 0.15 (was 0.05). `addTrick` / `scoreTrick` in 50_sim.
   A full bar left unspent for 2 s calls FULL HYPE / BOOST <key> (at most every 10 s, 90_main).
2. **Rivals show their tricks.** `raceStep` collects their trick events into `G.rvShow`; `rivalShow` (90_main)
   pops the trick name over the rider's tag (`HUD.rvTrick`) and starts a stomp ring at 72% size, tipped in the
   rival's jacket colour, following that rival (`shockStart(G, pts, k)`, 62_fx). Only for rivals on screen.
   (v0.62.0: the names went with the tags; the ring stays.)
   Each rival has a signature grab (`grab` in `RIVALS`): Pip Nose, Bram Indy, Moz Melon, Dot Tail.
3. **Pro tuning.** Pro tucks -0.3 and boosts -0.35 off each rival's taste; per course `RIVAL_COURSE`:
   Glasswing +0.15 both, Couloir -0.2 both.

Result (10 races per course, good / average player who boosts, average place of 6 and wins):

| | First Tracks | Glasswing | Couloir |
|---|---|---|---|
| Good, before | 3.8 (1 win) | 3.7 (0) | 5.9 (0) |
| Good, after | 2.6 (1) | 2.6 (3) | 3.0 (0) |
| Average, before | 6.0 | 5.9 | 6.0 |
| Average, after | 4.6 | 5.3 | 5.0 |
| Good, never boosts, after | 6.0 | 6.0 | 6.0 |

Bram (big air) went from mid-pack to a contender (30-54k trick points, wins 2-5 of 10): the stylish rider now
races at the front. Sela still wins most Couloir races. The pro bot is 2-6 s faster with the new hype
(First Tracks 107.7 -> 105.3, Glasswing 135.0 -> 128.9, Couloir 138.1 -> 132.8), so medal pars tighten by the same
share; the player gets the same extra hype.

## Why nobody beats a rival (2026-12-13, after v0.38.0)

Matt: "I have never once beaten a com." Compared with Tricky Madness (TM), from the IL-level notes in his mods folder
(`tricky_mods/AI_BRAIN_PLAN.md`, sections 1.1 to 1.6, TM build 25638975):

| | TM's COM riders | Our rivals |
|---|---|---|
| Decisions | coin flips on one `competence` scalar | the pro bot: every kicker, rail and crevasse known in advance |
| Tuck (speed) | random each landing (100% only at top difficulty) | a slow rhythm at 45-85% of straights, never off by mistake |
| Air | no air steering, spins while time-to-ground > 0.85 s, many failed landings | spins planned to the exact air time, 1-3 bails a run |
| Jumps | never loads a pop on most maps | times every pop |
| Boost | never board-presses to build it | spends hype on every straight past 0.3 |
| Rails | no rail seeking | Pip takes nearly every rail |
| Rubber band | ONE rival paired to the human: up to 10 u/s² pull (tuck is 1.5), braked if ahead, steered to your lane, no dead zone | only pushes rivals who are behind; ahead they get "showier", which v0.38 also made faster |

So TM is beatable because its COMs are weak and one is held level with you for a duel. Ours ride like the machine
that sets the medal pars.

Rubber-band trial (`BAND=1 DZ=2`: a rival more than 2 s ahead of you stops tucking and boosting, past 2.5 s it carves
down to your speed; not in the game), place of 6 and wins in 8 races:

| Player | today FT / GW / NC / Pocket | rubber band FT / GW / NC / Pocket |
|---|---|---|
| good, boosts | 2.8 (1) / 2.6 (3) / 2.7 (0) / 3.1 (0) | 1.8 (3) / 1.6 (5) / 1.4 (4) / 2.1 (2) |
| average, boosts | 4.5 (1) / 5.1 / 5.1 / 5.0 | 3.0 (2) / 3.1 (2) / 2.8 (1) / 4.3 |
| average, never boosts | 6.0 / 6.0 / 6.0 / 6.0 | 6.0 / 6.0 / 5.5 / 6.0 |

`BAND=1 DZ=0.8` was too strong (a good player won 7-8 of 8). `BAND=2` adds a TM-style pull on the nearest rival only.
The human model still rides the bots' own planner (perfect lines), so real play sits below these rows.

## Matt's own runs (play log, 2026-12-14, v0.39.1, pad, Pro rivals)

`node tools/playlog.js` on four races (logs in project files `race/logs/`):

| Course | Time | Place | Behind the winner | Tuck on snow | Full bar unspent | Bails (s down) |
|---|---|---|---|---|---|---|
| First Tracks | 129.8 | 5th | 10.9 s | 3% | 20.6 s | 4 (5.1 s), plus 10 s stopped off the piste in the alley (s 5770) |
| Glasswing | 158.9 | 6th | 17.5 s | 2% | 2.1 s | 5 (6.4 s) |
| Couloir | 161.5 | 3rd | 4.6 s | 4% | 28.3 s | 7 (8.9 s) |
| Pocket Peak | 60.7 | 3rd | 1.6 s | 5% | 4.6 s | 2 (2.5 s) |

He boosts 31-42% of each run and lands as many tricks as the rivals (34 a run vs 33), at the same average speed.
What he does not do is tuck: on a pad tuck is stick up, and the steering thumb never goes there (touch auto-tucks
when not steering; the pad does not). The human model without tuck (`PLAY=notuck`) loses 8-22 s a run:
First Tracks 122.3 -> 135.2, Glasswing 140.2 -> 162.0, Couloir 164.1 -> 183.4, Pocket 62.2 -> 70.1.

## Matt's logs with pad auto-tuck (v0.40.0, 2026-12-14)

| Course | Before (v0.39.1) | After (v0.40.0) | Tuck |
|---|---|---|---|
| First Tracks | 129.8 s, 5th, 10.9 s behind | 122.6 s, 3rd, 1.2 s behind | 3% -> 79% |
| Glasswing | 158.9 s, 6th, 17.5 s behind | 149.4 s, 4th, 6.7 s behind | 2% -> 84% |

What still costs time: 5-6 bails a run (half are landing while still spinning or flipping), 6-9 s a run holding
boost on an empty bar, 12-15 s of full bar unspent. First Tracks lost 5 s in 80-90% (three spin bails);
Glasswing lost 6 s in 20-30% (crevasse bails).

## Real mistakes (2026-12-16)

Matt asked for rivals that make real mistakes. Tricky Madness's COMs (his notes, `AI_BRAIN_PLAN.md` and
`AI_RELATIONSHIPS_RE.md`) lose by being under-driven: every choice is a coin flip on one `competence` scalar, tuck is
random, no air steering, no brake, and one rival is rubber-banded to the human. That reads as a weak rider, not as a
mistake. The SSX notes in the same folder are path and format work, with nothing on the AI brain. So Powderline's
rivals keep their full skill and make specific, visible errors instead (docs/rivals.md, Mistakes): greedy spins, missed
rails, rail falls, wide bends and late island calls, rated per rival and per level.

`test/rivals.js` (6 races per course, Pro) counts them: 2-6 mistakes per rival per run, most rival bail counts up by
0.5-2 a run. Rivals lose 1-5 s a run to them.

Human model racing the field (`test/race_human.js`, 8 races per course, average place of 6 and wins):

| Course | Good, before | Good, after | Average, before | Average, after |
|---|---|---|---|---|
| First Tracks | 1.4 (5) | 1.3 (6) | 5.4 | 5.1 |
| Glasswing | 2.6 (2) | 1.9 (4) | 5.5 | 5.5 |
| Couloir | 3.0 (1) | 2.9 (0) | 5.0 | 4.8 |
| Pocket Peak | 3.6 (1) | 4.0 (0) | 5.5 | 5.1 |
| Hoodoo | 2.8 (1) | 2.9 (2) | 5.5 | 5.4 |
| Lampline | 2.9 (3) | 3.3 (2) | 5.5 | 5.6 |
| Lantern Rampart | 5.4 (0) | 6.0 (0) | 6.0 | 5.8 |
| Ice Coast | 4.8 (0) | 4.4 (0) | 5.9 | 6.0 |
| Winter Capital | 5.5 (0) | 5.5 (0) | 6.0 | 6.0 |
| Rime Temple | 3.4 (1) | 3.3 (2) | 6.0 | 6.0 |
| All ten | 3.54 (14 of 80) | 3.55 (16 of 80) | 5.63 | 5.53 |

Mistakes barely move places: they cost the field a few seconds, while the gap to an average player is 20-60 s, and
the human model's own times swing more than that from run to run. A "mistake rubber band" (every mistake rate
times 1 + 2 or 4 x the lead mood) changed nothing either: the rivals that beat a good player are within 3 s of
them, where the mood is still 0. Lantern Rampart, Ice Coast and Winter Capital (and Pocket Peak) are where the field is far ahead of a good player;
the three newer ones have no `RIVAL_COURSE` tuning yet.
