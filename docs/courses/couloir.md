# Neon Couloir — design doc

Plan: [couloir.plan.json](couloir.plan.json) · sketch: [couloir.svg](couloir.svg) · method:
[../course_method.md](../course_method.md). Status: **draft for Matt's sign-off**, nothing rebuilt yet.

## Identity

- **Story:** a night race down the old logging couloir above a mining town, lit room by room by whatever the
  night shift left on.
- **Motif:** a line of lights leading down, and every room has its own light: lantern amber, lift lamps,
  floodlight white, teal mine glow, the three-colour Trident, sodium mill lamps, the dark icefall, then the
  whole town's neon below the finale.
- **Palette:** indigo shadows and lilac-blue lit snow; magenta and violet neon for signs and gantries only
  (never on rideables, so cyan and lemon still mean "ride this" and red still means air); sodium amber for
  work lights.
- **Sound:** generator hum at the pipe, saw whine and conveyor clank at the mill, silence on the icefall.

## Rooms

| # | Room | s (u) | time | Ground | Edge | Width | Job | Kit |
|---|---|---|---|---|---|---|---|---|
| 1 | Lantern Switchbacks | 0–6600 | 0–18 s | pack, amber pools | lantern-lit tree wall | neck 220 | release | neon start gantry, stands, lantern strings over the berms, fork |
| 2 | Lift Line | 6600–12500 | 18–33 s | pack | open, lift towers | 240 | build | towers with amber lamps, chairs overhead, lift shack |
| 3 | Floodlit Pipe | 12500–18200 | 33–48 s | glazed pipe | pipe walls | neck 200 | payoff | floodlight masts, generator, cable runs, crowd at the lip |
| 4 | Pylon Gully | 18200–23600 | 48–62 s | ice | rock walls | neck 200 | build | pylons with beacon lamps, teal-lit mine mouth on the secret track, ore carts |
| 5 | The Trident | 23600–29100 | 62–76 s | three lit lanes | tree islands | bowl 380 | payoff | a light gantry over each lane: magenta, amber, violet |
| 6 | Mill Row | 29100–39000 | 76–101 s | pack, skid ruts, light bark speckle | mill houses, sheds | wide 340 | payoff | a log-yard trick park: several sheds and mill houses (some in the run), trunks scattered everywhere at angles as wood rails, log piles, conveyor down-rail, flume, sodium lamps |
| 7 | Icefall | 39000–47980 | 101–125 s | black ice and powder | glowing seracs | 240 | release | seracs lit from inside, crevasse beacons, rope lines |
| 8 | Couloir Mouth | 47980–52468 | 125–134 s | wide pack | open, town below | bowl 380 | payoff | town neon below, finish stands, neon arch |

## How each room plays

The look of each room explains its rule. Strip the art and the room should still ride differently.

| # | Room | Rule | What changes for the rider |
|---|---|---|---|
| 1 | Lantern Switchbacks | visibility | Dark between lanterns: the berms are lit only at their apex, so you read the line from the light pools. |
| 2 | Lift Line | overhead | The chairlift cable hangs low: pop off the kickers to catch it as a grind, or stay low and fast. |
| 3 | Floodlit Pipe | pipe | Ride the walls: the floor is slow ice, so speed and score come from pumping the walls and airing each floodlit lip. |
| 4 | Pylon Gully | commit | A 200 u ice neck with no room to correct, and a dark mine tunnel off to the side: duck in blind for the shortcut, or hold the gully floor. |
| 5 | The Trident | route | Three lanes, three disciplines: the magenta lane is all rails, the amber lane carries the K4, the violet lane is bare ice and the fastest. |
| 6 | Mill Row | jib (three routes) | Three lines that swap sides at a log bridge every ~830 u. Roof line: conveyor up onto a chain of five shed roofs, stick every gap (fastest, riskiest). Floor line: weave log decks, log ramps through the gaps, peeled log rails, stacked trunks (safest, busiest). Flume line: grind or ride the elevated flume under swinging cranes (trick line). |
| 7 | Icefall | visibility | Dark ice: glowing seracs mark the safe path between crevasses; the partial cliff, or the ride-around. |
| 8 | Couloir Mouth | bigair | The K4 over the last chasm into the town lights. |

## Signature moments

| # | Name | Time | Landmark + feature | Framing |
|---|---|---|---|---|
| 1 | Floodlit Pipe | 33 s | a half-pipe under stadium floodlights, the only white light on the mountain | the light spills up the run before the pipe; the generator hum rises |
| 2 | The Trident | 63 s | three lanes, each lit its own colour; the mega kicker is in the middle | three gantries side by side come into view as the run widens |
| 3 | Into the Lights | 126 s | the K4 over the last chasm with the town lit up below | after the dark icefall the mouth opens and the town's glow fills the bottom of the frame |

Mill Row is a strong fourth moment ("through the mill") if playtests say the back half needs one.

## What the rebuild changes

- Room 7 is dark on purpose, but 10 s of bare frames is too long: seracs with inner glow and beacon poles
  every few seconds. The partial-width D40 cliff (terrain thread) is its threshold.
- Mill Row becomes a crazy log-yard trick park (Matt, 2026-12-11): 340 u wide, buildings standing in the run to
  ride round, fallen trunks everywhere at angles as wood rails and jibs, sawdust kept subtle. The finale opens to 380.
- Releases after the pipe and the Trident.
- Night lights become per room and coloured. Today every night pool is the same white, every 260 u.
- New models: lantern post and string, light gantry, flood mast, neon sign, serac. Mock-ups in `tools/mockup/layer.js`.

## Lint now

Fails: width ratio 1.9; no release after moments 1 and 2; frame test fails in seven of eight rooms (the
Trident, the only full room, passes with 43 objects in view). Passes the rest.
- Mill Row pushed to the crazy limit (Matt, 2026-12-11): three braided lines (roof, floor, flume) that swap sides at each log bridge; new pieces needed: shed with rideable roof, conveyor, log crib, log ramp, peeled log rail, log deck mound, log bridge, loader crane, log truck, chevron board. Mock-up: identity/mill_row_crazy.png.
