# Pocket Peak: the missing set pieces (plan, 2026-12-13)

From Matt's comments on the compare sheets (project files `pocket/compare/08`, `09`). Images: project files
`pocket/setpieces/` (`A_lifts_plan.png`, `B_routes_plan.png`, `C_setpieces_looks.png`). Waiting on Matt's OK before the big builds.

## What exists today

| Matt asked | Today |
|---|---|
| Where does the gondola go? | One rope zigzags the whole run over 12 angle towers (`mtSkyLifts`), stations only at the summit and by a slalom house. The rope lerps between tower heights, so it passes through plateau steps and seems to come out of a cliff |
| A bridge that drops a level? | No: the right shelf crosses the break on a flat plank bridge (two `Y` slots with a gap) |
| Multiple paths from the start? | Three chutes for about 300 units, then one run. Not a choice: the engine has one centre line |
| Jumbotrons? | `mt_screen` in five places, small, no truss or lights |
| A side loop? | No. The pit rail is lat-of-s, clamped inside the piste edge, so it cannot leave the run or turn back |
| Concrete graffiti berm? | No: berms are snow paint with blue streaks |
| Wood ramps? | A timber ramp prop exists (`trestleramp`, `Pramp`) on other courses; Pocket Peak's kickers are all snow |
| Lodge deck, waterfall, trestle bents | One `mt_lodge` in the canyon; no waterfall; the gorge trestle is bare planks |

## Lifts (A_lifts_plan.png)

Three straight lifts in a chain, every rope end a station, about 80 units past the piste edge so it shows at the default zoom:

| Lift | Base | Top | Crosses the run |
|---|---|---|---|
| Summit gondola | plaza hub: left lodge by the truss footbridge (s 4400, lat -185) | summit station by the start gate (s 60, lat 215) | once, 32 deg, below the chutes (s ~690) |
| Canyon chair (open chairs) | village hub: a new cluster on the left past the ledge (s 10400, lat -210), where the walkway climbs | plaza hub, beside the gondola (s 4440, lat -185) | never: it climbs along the left |
| Valley gondola | finish base past the gate (s 16300, lat 220) | village hub (s 10360, lat -210) | once, 49 deg, over the slalom (s ~14460) |

Rules: towers on open ground only; one on top of each plateau step and gorge wall the rope passes; the rope never dips below
the ground or a wall between towers. Straight lifts on a run that heads one way cross it only once or twice; more crossings
mean more, shorter lifts. Geometry checked with a throwaway script (crossing angle, length over the piste).

## Routes (B_routes_plan.png)

1. **Split start.** Two rock spines (trees, a stand on them) split the summit into three lanes from the gate to the gorge
   break, about 2,800 units: left the crowd line (stands, DJ, curved rail, then the shelf cliff down a level), middle the
   big-air line (chute kicker, trestle, BIG AIR over the waterfall), right the ice line (ice wall and rail, then the drop
   bridge). They rejoin below the break. Engine: a spine token (a long rock ridge drawn like the tors) and rivals choosing a
   lane at the gate.
2. **Gorge break.** Matt: the waterfall must be big and the player must see it. With our camera the slot's downhill wall
   faces the screen, so the waterfall falls down that face, right under the BIG AIR jump, in view for the whole run-in
   and under you in the air. River along the slot floor, mist over the lip. The right lane starts a level up (+50) and a
   timber bridge ramps down diagonally across a widened, skewed slot; its handrails are down-rails that end on the lower
   level. Timber bents stand in the trestle's two slots, a snapped end at the break.
3. **Side loop.** A purple steel trestle rail leaves the run at the canyon pit, swings out over it, turns and lands back on
   the run about 600 units on, boost pickup at the turn. Engine: a rail laid as a path (it may run sideways and past the
   edge) held level over the hole; the sim already rides rails as world points.

## Models

Big lit jumbotron on a truss (summit ice wall, plaza bowl, finish), lodge on stilts with a balcony crowd (summit, right of
the gate), concrete berm with our own graffiti before the canyon village (paint plus a coping wall: raised walls are a
separate, unapproved engine change), timber kickers on the slalom, a grandstand on a spine. Each gets a mock-vs-game sheet.

**Built (2026-12-13, branch claude/project-thread-mq6wjn, waiting on Matt's look).** Sheet: project files
`pocket/setpieces/I_models_ref_vs_game.png` (reference idea next to the game at the default camera).

| Piece | What | Where (s, side) | Play |
|---|---|---|---|
| Jumbotron `mt_bigscreen` | Screen twice `mt_screen`'s size in two box-truss towers, a row of lit floods on the top truss, ballast feet in the hazard band. Our own picture: a rider over a striped sun, a scoreboard strip | summit ice wall (1200 R), plaza (ds 1288 R), canyon over the graffiti bank (ds 2230 R). The finish keeps `mt_screen`: the valley gondola's base is right there | scenery |
| Lodge on stilts `mt_stiltlodge` | Two storeys of logs up on braced stilts, a deck with three rows of fans at the rail, a stair down its left end, a pop-up canopy | right of the start gate (165 R), canyon village (ds 3170 R, in place of `mt_lodge`) | scenery |
| Grandstand on a spine `mt_spinestand` | A rock spine with craggy ends, two stands back to back on it, a commentary booth and flood masts | gorge, below the break: `i156+356@0:34:s` (abs ~3504..3660) | splits the run in two; the left line rides the gold rail past it. Bots and rivals round it (C.F.botSolid) |
| Graffiti | Room `wallPats: [[ds0, ds1, 'graffiti', pieces]]`: concrete panels with pieces from `MT_GRAFF` painted on the wall face, lip boards and blue lip kept. Words (Matt 2026-12-13): PWDR LN, FRSH, KIKO, STOMP, and the rivals' tags in their colours (SELA, DOT, MOZ#1, BRAM, PIP crossed out in Bram's red). Letters' tops point over the lip, so they are turned, never mirrored | canyon bank before the village (ds 1860..2460); both walls of the S before the gully (ds 4240..4920, the rivals) | the walls ride as before |
| Timber kickers `K<n>w` | Planks on an open braced frame, full red chevrons; pop + `KICK_WOOD_POP` (0.1) | slalom: `K1w@40` (ds 940), `K2w@-45` (ds 1120) | more air than snow kickers |
| Trestle bents | `drawTrestle` (61_depth): in a deep canyon each bent is a braced frame (a plumb post beside the splayed leg, X braces, girts) | the slots under the gorge trestle; also the drop bridge | render only |

Not done: the trestle's snapped end at the break. A standing graffiti wall model was tried and dropped: from our camera
(downhill up the screen) its painted face is edge on and only its top shows.

## Order

1. Lifts. 2. Gorge break (waterfall, bents, drop bridge). 3. Side loop. 4. Split start. 5. The models.
