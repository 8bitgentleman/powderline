# Movers survey (2026-12-16)

Matt: "the early levels have movers, objects that actually move and change how you interact with them. We don't really
do that anywhere else." This is the survey: what moves today, what the engine supports, and one pick per course.
Nothing is built into a course yet. Mocks are posed voxel models in the real rooms (`tools/mockup/movers_layer.js`,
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
