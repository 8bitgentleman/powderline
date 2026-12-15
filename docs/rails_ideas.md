# Making long rails active (2026-12-15)

**Matt picked A, B, C and D; built in v0.48.0** (50_sim stepGrind, how it plays: docs/controls.md "Rail moves";
`#lab=rails`, `node test/rails.js`). E (layout rule) went to the course threads; F not picked. In-game clips: project
files `rails/ingame/`. The prototype layer below was replaced by the real code and deleted.

Matt: on Lantern Rampart you sit on the rails doing nothing. Wanted: tactics for every course with long rails.
Clips and a frame sheet: project files `rails/` (`rail_options_4up.mp4` is the overview). They were filmed with a
throwaway prototype layer (`tools/mockup/rails_layer.js`, deleted after the build) on the Lantern branch (it uses the lantern palette `LRP`):
nothing here is in `src/` yet.

## What a rail asks of you today

`stepGrind` (50_sim.js): you ride at 1.25x entry speed, steer to keep the balance needle centred, hold up/down for a
nose/tailpress, release jump to ollie off. Points grow with time on the rail. That is the whole verb set, so a 3 s rail
is 3 s of small corrections.

Measured with the pro bot: Lantern 22.4 s of 102 s on rails (22%), First Tracks 18 s (20%), Couloir 18.5 s (15%),
Pocket 12.6 s, Glasswing 8.9 s. Longest single grinds: First 4.3 s, Lantern 3.0 s. Lantern's Rampart room has about
9,000 u of rail in 10,800 u of room, so a player who chains them is on a rail for ~20 s with nothing to decide.

## Ranked options

| # | Option | What you do | Cost |
|---|---|---|---|
| A | **Switch-ups** | On a rail, a grab key (Z X C V, pad grab + direction, touch grab gesture) changes stance: Nosegrind, Crooked, Boardslide, Lipslide. Each one is a trick in the combo (x2, x3 ...), costs a little balance | S: ~60 lines in stepGrind, names, trick book + teach card line |
| B | **Hops on the rail** | Tap jump = a short hop that stays on the rail (0.5 s, knee high); hold and release still ollies off. Steer during a hop spins it (180, 360 to switch). A hop settles the balance needle, so it is also a save | S-M: stepGrind state, rider z offset; bots keep the held ollie |
| C | **Rail furniture** | Things on the rail that need B: a lantern bar across it (hop or get knocked off the wall), gold lanterns at hop height (hype + a little rail speed, set in rhythm), gaps (hop across or drop off the end). Each course gets its own: lantern bars here, log jams on First Tracks, valves and belt guards in Couloir's mills, ice teeth on Glasswing | M: a DSL suffix on `R` for items, 2-3 models per course, bots hop them (rivals too), pars redone |
| D | **Transfers** | Hop + steer jumps to the rail beside you (within ~120 u). Paired rails become a choice: one with lanterns, one with a bar; switch mid-run | M: on top of B, plus layout: rail pairs placed close enough |
| E | **Layout rules for every course** | No rail longer than ~2 s without an event (switch-up cue, item, kink, down-step, curve); break long runs into chains with gaps; curved rails (Matt's preference); exits into a kicker or a lower rail, still kept on course by throwAssist | S per room, content only |
| F | **Active is faster** | Plain grind points go stale after ~1.2 s; each switch-up, hop trick or lantern adds a little rail speed, so the style line on a rail is also the fast line | S, but pars and rival tuning move |

Recommended: **A + B first** (one small PR, fixes the "nothing to do" on every rail at once, all courses), then
**C on Lantern Rampart** (Rampart and Ring Terraces first) and the **E** pass, then **D** where rails come in pairs.
F rides with A/B if Matt wants rails to stay the fast line.

## Prototype notes (for whoever builds it)

- Layer hooks: `stepGrind` replaced, `botInput` wrapped (scripted `acts` per rail, `autoHop` for items),
  `finishCorral` wrapped to add items before the world grid, `buildWorld` wrapped to hide rail pieces in a gap.
- Hop: vz 120, gravity 480 on the rail (quick, ~15 high). With the air gravity it lasted ~0.9 s, longer than most rails.
- Tap vs hold: tap < 0.22 s = hop. Bots hold their rail-end jumps longer, so their lines are unchanged.
- Gaps on the Rampart's parapet rails don't show: the parapet model draws that rail, so a gap there needs a parapet break.
- Transfer: on the hop, switch `r.rail` to the neighbour and slide `railOff` to 0 across the hop time.
- Filming scripted rail moves in the real game: `tools/mockup/rail_acts.js` (see its header).
