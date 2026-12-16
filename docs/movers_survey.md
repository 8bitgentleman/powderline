# Movers survey (2026-12-16)

Matt: "the early levels have movers, objects that actually move and change how you interact with them. We don't really
do that anywhere else." This is the survey: what moves today, what the engine supports, and one pick per course.
Matt picked families A and B (2026-12-16); they are built, see **What was built** at the end. Mocks are posed voxel models in the real rooms (`tools/mockup/movers_layer.js`,
used with `pl shoot ... --mock tools/mockup/movers_layer.js --mockdata '{"objs":[{s, lat, m, rot, zl}]}'`).

![today](img/movers/movers_today.jpg)

## What moves today

| Mover | Where | Plays? | Engine |
|---|---|---|---|
| Groomer (`Pgroomer`) | First x2, Glasswing x2, Couloir x1 | yes: blade up = kicker lip, down = small pop, cab solid | `W.movers`, `moverAt`, `collideMovers` (50_sim) |
| Level crossing (`Pxing`) | Couloir lift, Ice Coast railway | yes: solid train, wait or jump it | `W.lifts` with `grade`, `collideTrains`, `botTrainBrake` |
| Tram cabin (`Ptram`) | Glasswing spillway | yes: smacks you as it swings low | `W.lifts` + `collide` / `botBrake` hooks |
| Icicles (`Picicle`) | Couloir icefall | yes: drop on a rhythm | same hooks |
| Crane loads (`Ptncranehook`) | Winter Capital crane works | yes: pendulum, wall low / duck high | same hooks |
| Crumbling cornice | Glasswing crest | yes, but per rider (hold it too long) | room `cornice`, 47_rooms |
| Ore-cart bridge, log gantry | Couloir mine, mill | no: overhead, look only | `carsAt` only |
| Rime cave-ins (`rtCaveIn`) | Rime Temple (lab) | no: the drop is fixed, slabs fall for show | `PROP_FX.fall` |

Pocket Peak, Hoodoo, Lampline and Lantern Rampart have no mover that plays. Every mover is a pure function of sim time,
so ghosts, pars and bots stay deterministic. The general hook is a `W.lifts` line with `carsAt(L, t, out)`,
`collide(L, W, r, sp, air)` and `botBrake(L, r, sp)`: any new mover below fits it.

## One pick per course

![picks](img/movers/movers_picks.jpg)

Three families:

- **A. Beat gates**: one spot cycles open / launch / wall. The groomer blade's cycle (`bladeAt`) generalised.
  Glasswing sluice gate, Pocket Peak drawbridge, Hoodoo creek geysers, Lantern Rampart portcullises.
- **B. Rail riders**: solids rolling along a rail you grind. Hop them, switch track, or ride their roofs.
  Couloir runaway ore carts, Winter Capital viaduct goods train. New: a rail item that moves (rail items exist, static).
- **C. Sweepers**: a moving solid that changes the ground it leaves. First Tracks roof dumps, Lampline pond resurfacer
  (glare-ice wake), Ice Coast icebreaker (open lead that refreezes). New: a time-varying surface or hole.

| Course | Pick | Family | How it plays |
|---|---|---|---|
| First Tracks | Roof dumps (village) | C | slabs slide off roofs on a beat; fresh pile = soft kicker, slab on you = knocked down |
| Glasswing | Sluice gate (spillway weir) | A | the weir stays forced; its leaf is flat, a rising ramp (big air) or a wall |
| Neon Couloir | Runaway ore carts (Ore Line) | B | carts roll down the tracks you grind; hop them or switch track |
| Pocket Peak | Drawbridge (gorge, right shelf) | A | the safe plank bridge lifts on a beat; up = take the big air or the left shelf |
| Hoodoo | Creek geysers (Creek Town street) | A | erupting vent = free launch, dormant = ice bump |
| Lampline | Pond resurfacer (Pond Loop) | C | solid machine, fast glare-ice wake; time the corner cut round it |
| Lantern Rampart | Portcullises (gatehouses) | A | each lane's gate open / half (tuck) / shut; needs a green/red ground light, height doesn't read top-down |
| Ice Coast | Icebreaker (Frozen Harbour) | C | open lead behind the ship skins over in seconds; cross ahead, wait, or jump |
| Winter Capital | Viaduct goods train (Elevated Line) | B | wagons on one track; hop across or ride their roofs |

Cheap extra: give the Couloir gantry bundle and cart-bridge carts a real hit (reuse the crane's `collide`), so the
look-only movers play.

## Recommendation

Build family A first: one "beat gate" mover kind (states and a cycle, collide and botBrake from the groomer and crane
code), then place it in Hoodoo, Glasswing, Pocket Peak and Lantern Rampart. It is the cheapest, covers the four
courses that have no playing mover (plus Glasswing), and every one gives a timing choice with a reward, not just a
hazard. Family B (carts, viaduct train) second; family C last, since it needs ground that changes over time.

Open questions for Matt: which family (or which single course) first; whether rider-triggered movers (a cornice-style
"it goes when you arrive") are wanted, which are deterministic but act differently for rivals behind you.

## What was built (2026-12-16, v0.60.0)

Matt: "beat gates and rail riders sound like the best. sweepers are cool but complex and maybe not worth it yet."
All of it lives in `src/48_movers.js`; each mover is a `W.lifts` line (`carsAt`, `collide`, `botBrake`), a pure
function of sim time, so ghosts, pars and rival seeds stay deterministic. Test: `node test/movers.js`.

| Mover | Token | Where | What it does |
|---|---|---|---|
| Sluice gate | `Psluice[@lat][:phase]` | Glasswing, below the weir | a hinged leaf that cycles flat / rising / up every 4.4 s: flat rides over, rising launches you (a ramp), up is a wall |
| Drawbridge | `Pdraw[@lat][:phase]` | Pocket Peak, the gorge drop bridge | the same leaf, 54 long, 5.4 s cycle |
| Geyser | `Pgeyser[@lat][:phase]` | Hoodoo creek, seven vents in three clusters | hisses, then blows a steam column for ~0.8 s: on it you get a big launch (`geyser` pop) |
| Portcullis | `Pportc[@lat][:phase]` | Lantern Rampart yards, every gate lane | a grid that drops: up passes, half passes only a tucked rider, shut is a wall |
| Ore carts | rail item `~run<speed>[:<n>]` | Couloir mine rails (`run120:2`, `run105:3`) | carts roll down the rail; hop one (Cart Hop, +bonus) or get knocked off; on the snow they are solid |
| Flatcars | same, model from `def.railItems.run` | Winter Capital viaduct, right track of span A (`run115:3`) | goods flatcars (`mv_flatcar`) on the elevated line |
| Flatcars | `run110:2` on both rails of a track | Ice Coast rail yard, the main line past the halt | one wagon drawn across a twin-rail track (`railRunLines` pairs the two rails) |
| Bascule span | `Pdraw@64` | Ice Coast dock, the slipway (the safe line) | the drawbridge leaf on the ride-around |
| Steam vents | `Pgeyser` | Ice Coast refinery, five in the open lanes | geysers in pipework |
| Portcullis (48 wide) | `Pportcs` (also `Pportcm`, 80) | Winter Capital fort, the gate tunnel's mouth | the safe line is timed too |
| Roll-down shutters | `Pshutm` (80; `Pshut` is 116) | Winter Capital mall, the Lantern Gate's two side arches, uphill face | the portcullis rule drawn as steel shutters. Not the middle arch: the pool line is ice, nobody can brake there to wait |

Readability: height doesn't read from straight above, so each leaf gate has a signal strip on the snow just uphill
(green arrows = flat, lemon with red chevrons = ramp, red with crosses = wall) and each portcullis a light strip
(green = ride, amber = tuck, red = shut). Bots brake for a gate that would be up when they reach it, hop carts on a
rail, and wait for a cart crossing on the snow. Rivals see the same.

Not built: family C (sweepers). A known skilled bypass: Lantern's coping rails at lat +-64 run past the gatehouses,
so a grinder can skip the portcullises.
