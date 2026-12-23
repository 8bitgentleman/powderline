# CPU rivals (`src/52_rivals.js`)

Race mode puts five CPU rivals on the start line with you, all six in one row (`RACE_GRID`, `RACE_GAP` 34
apart, one per gap between a start gate's wands). Each one is a full rider stepped by the same sim as the player: same physics, tricks, bails and respawns. Nothing about them cheats: no extra speed,
grip or teleports. Design doc (Claude Doc): https://claude.ai/artifact/G3J1hi8GsvttrV1U2CJzjr.

| Rival | Style | Tastes |
|---|---|---|
| Pip (lemon/teal) | rail rat | nearly every rail, the rooftop line; passes most kickers |
| Bram (red/black) | big air | every kicker, big spins, flips; few rails; crashes more |
| Sela (black/cyan) | racer | short lines, tucks and boosts the most, few tricks |
| Moz (green/tan) | explorer | secret lanes, side streets, the far side of islands |
| Dot (pink/lilac) | rookie | late on the steering, wobbles, a nervous chooser |

## How it works

- **HOW vs WHERE.** A rival drives with `botInput(C, r, 'pro', mem)`, which already knows every feature
  (kickers, rails, rail hops, crevasses, icicles, groomers, trains). `mem.R` (the brain) answers the bot's
  choice points through hooks: `home` (its lane on open snow), `skipKick`, `skipRail`, `side` (tree island),
  `secret` (secret lanes, village side streets, a room's `botLanes`), `air` (flips) and `aim` (the last word
  on the line). Without `mem.R` the bots ride exactly as before, so pars and tests don't move.
- **Route map** `rivalForks(C)` (cached on `C.F.forks`): every kicker and rail (take or pass), the rooftop
  line (one choice for the chain), each tree island (left or right; forced to the gate's side when a wall or
  weir sits at its end), secret lanes, village side streets, room lanes. Ratings: style, speed, risk.
- **Decide once.** A fork is decided when it first comes within about two seconds, from the rival's tastes,
  its nerve against the risk, the catch-up mood and a seeded roll, and never changed inside it. A rail beside
  an island on the side it didn't pick is passed up. A secret lane it missed the way into is dropped.
- **Eyes.** `clear` checks the straight line to the aim point for solids (posts, woodpiles, house corners,
  trees) and shifts sideways to the nearest clear line. `rivalLowAhead` keeps it tucked under low hangers.
  Beside a tree island it never aims through the trees: a line pulled across (by a gate past the end) is
  aimed at the island's end corner instead.
- **After a crash** it rides the plain pro line, with the bot's own hands, for 700 units: out of the trap it
  chose. No progress for 3 s: it rewinds itself (`bail(r, 'REWIND', true)`); a second rewind within 300 of the last
  goes 300 further back (600 on the third...) and to the middle, so a trap the reset can't see (a cave wall) never loops
  into a DNF. The last 160 before a big kicker (K3, K4) it rides straight down the run at the lip: a long air keeps its
  takeoff heading, and lag or wobble there sent riders into the Trident's tree islands (Couloir s 27400).
- **Skill** `K`: lag (steering delay), wob (line wobble), tuck share, boost use, nerve; `RIVAL_LEVELS`
  scales them. Chill also holds a cruising speed (`cap`, carving off the rest).
- **Mistakes** (`P.oops`, 2026-12-16): real, visible errors, made through the rival's inputs only (no forced bails). Each
  is rolled once per chance on a seeded stream of its own (`R.slip(kind, key)`, kept in `R.oops`, counted in `R.oopsN`),
  so a seed's lines don't move when the rates do. Never during the 700 units after a crash.
  - `greed`: on an air of 0.8 s or more, goes for as many half turns as the air could hold at full spin and holds the
    spin to the end. Sometimes it comes round (a bigger trick), often it lands still turning: `land-spin-held` bail.
  - `miss`: lined up for a rail it chose, it drifts 56 units off the line in the last 260 and rides past it.
  - `fall`: 0.2 s into a grind it leans into the wobble instead of against it: `rail-balance` bail (a short rail can run
    out first).
  - `wide`: too fast into a bend (the bend the pro bot brakes for), it keeps the tuck and turns in late for 0.7 s.
  - `late`: rides at a tree island's nose until 170 before it, then swerves to the side it had already picked
    (the side is still decided once: only the execution is late).
  Rates per chance (Pro): Pip 0.02-0.05 (misses the odd rail), Bram greed 0.16, Sela wide 0.14, Moz late 0.16,
  Dot 0.10-0.20 everywhere. `RIVAL_LEVELS.*.oops` scales them: Chill 1.7, Pro 1, Legend 0.35. Ahead of the player
  (catch-up mood) a rival gets greedier, behind it overcooks more bends. On Pro that is 2-6 mistakes per rival per run.
  Their bails and MISSED THE RAIL go into `G.rvShow` for the play log; nothing shows on screen since v0.62.0 (no name tags).
- **Catch-up** (`RIVAL.catchup`, Settings "Rivals keep the race close"): `rivalMood` from the gap to the player
  in seconds, only past 3 s. Behind: faster choices, tuck and boost more, a higher Chill cap. Ahead: showier.

- **Style.** Each has a signature grab (`grab`: Pip Nose Grab, Bram Indy, Moz Melon, Dot Tail Grab). Their stomps
  show on screen: `raceStep` collects trick events into `G.rvShow`, `rivalShow` (90_main) starts a smaller stomp ring in the rival's colour (62_fx). Display only.
- **Pace** (v0.38.0): Pro tucks and boosts less (`RIVAL_LEVELS.pro`), tuned per course (`RIVAL_COURSE`) with
  `test/race_human.js`. Extra lag was tried and rejected (more crashes, no stomps). See docs/race_balance.md.

## The race (`90_main.js`, `60_render.js`, `80_ui.js`)

- `SAVE.set.mode` `'race'` (default) or `'trial'` (the ghost, no rivals): the toggle is on the run picker.
  `SAVE.set.rivals` (`chill`/`pro`/`legend`) and `SAVE.set.catchup` are in Settings. The attract demo races too.
- `GAME.start` calls `raceStart(G, seed)` (a fresh random seed per race) and puts the player on `RACE_GRID[0]`
  (`makeRun(C, W, { grid })`, `gridPoint` in 50_sim). `raceStep(G)` after each player step: moods twice a
  second, the rivals' steps, `raceBump` (riders closer than 11 on the snow are pushed apart, trade a little
  speed, nobody bails; rails and crashes pass through; the player gets a `bump` event).
- Drawn like the player (`renderFrame` items `-4000 - k`, shadows, in-between interpolation `G.af`).
- HUD (`HUD.race`): place chip and ladder under the clock (gap in seconds by distance / your speed), rival
  dots on the run strip (full screen only); no names follow the rivals since v0.62.0. Results: standings, `~` for riders still out
  (`raceEta`, from their pace so far). Best place is saved as `SAVE.best[id].place`.

## Place: race + style points (2026-12-21)

The place is not finish order alone (Matt: tricks are half the game, so they should help decide the winner). Each rider
gets points for its race place and the same points for its style place (run score: tricks, gaps, secret lanes):
`RACE_PTS` 10 / 8 / 6 / 4 / 2 / 1. Most points wins; a tie goes to the better race place (`raceStandings` in 52_rivals).
- HUD: the place chip is the points place, with `RACE n · STYLE n` under it (live: race place by distance, style by score so far).
- Results: the standings card (`.stand.pts`): time and run score with the points each earned under it (the best of each in yellow), and the total. A rider still out shows `~` for both: its time from
  its pace (`raceEta`) and its score from its scoring so far over the share of the course ridden (`raceScoreEta`).
- `test/race_human.js` and `test/rivals.js` rank the same way (race_human shows the finish-order place in brackets).
- Why C: of four rules simulated (time only, style seconds, race + style points, a separate style crown) it widened the
  gap between a good player who tricks and one who doesn't the most, and the fastest rider can still win. Write-up and
  mocks in project files `scoring/`.
- Tuning: style points made Bram (biggest scorer, ~115k a run against 60-90k) win 28 of 80 simulated races. He now tucks
  0.6 and boosts 0.7 (was 0.8 / 0.9): wins on style, loses on the straights. 80 races, good player who tricks: place 3.4
  (finish order alone 3.3), 20 wins; Pip 25, Sela 24, Moz 7, Bram 4. Good player who never tricks: 4.8. Average: 5.3.

## Checking it

```sh
node test/rivals.js 12            # 12 seeded races per course: times, places, bails/run, distinct lines, bail hotspots
LEVEL=chill node test/rivals.js 6 first
node tools/pl.js shoot first --room village --zoom 0.42 --bot none --mock tools/mockup/rivals_layer.js --mockdata f.json
#   f.json: { "seed": 3, "trails": true, "legend": "race 3" }  (riders/tags/hud/ahead for a race moment)
```

As built (2026-12-12, Pro, 6 races): First Tracks 118-133 s (pro bot 113), Glasswing 144-159 (140),
Couloir 145-160 (141); 1-4 bails a run, a different line set every race. Chill on First Tracks: 140-149 s.
Known: the odd lamppost at the ski-jump lane, the stone-wall right side, a Couloir cable when standing tall.
