# Lampline (the sixth course)

**Story:** blue hour down a lamp-lit groove. Carve the trench, launch the rock gate, carve the berm valley, shoot the
slot gorge, leap the frozen falls into a village lighting up for the night, and cut the pond to the finish.

**Source of ideas:** one reference map of an alpine valley (board: project files `refcourses/board_lampline.jpg`).
Ideas only: every layout, model, colour and name is ours. Big airs scaled down; the run shrunk to our steep
~100–125 s.

**Motif: the lamps.** Cold blue marker lights set into both trench walls and blue lamp posts on the lips at the top;
blue pools in the slot gorge, thinning out; seracs glowing at the falls; warm lamps at the village door, warm light
strings over its streets; lanterns ringing the frozen pond. The ambient deepens from blue hour (`LP.dusk`) to night
(`LP.night`) down the run while the lamps get warmer and closer.

**Code:** one town piece per room (`src/48_town_lp_<n>_<name>.js`, kit `src/48_town_0_kit.js`), the palette, lamps and
room order in `src/48_town_lp_0_kit.js`, the course in `src/48_town_lp_9_course.js` (`LAMPLINE`, id `lampline`, on the course list after Hoodoo;
`#lab=lampline` still finds it). Each room
rides alone as `#lab=town_lp_<name>`. Test: `node test/lampline.js` (bots, every room's lab, the falls landing, the
pond corner cut). Shots: `node tools/pl.js shoot lampline --room lp_<name>`.

## Rooms

| # | Room | Rule | What changes | Engine |
|---|---|---|---|---|
| 1 | The Groove | route | Ice runnel down the trench floor (fast, slides wide on the meander) or the walls (air the lips for boost); two basins with rails and kickers between three trench sections | `H` pipes on an `M` meander, braid lane `t<len>:ice`, `lp_marker` lights in the walls |
| 2 | Rock Gate | commit | Neck to 170 between rock walls; K3 on a cliff in the middle for the first big air, narrow ramps either side | `G ~amp`, `T` pillars, `K3` + partial `D` |
| 3 | Berm Valley | surface | Six big berms with deep powder on each inside: carve high on the packed bank or cut low (shorter, slow) | `b..l/r` berms + braid lanes `t<len>:pow` |
| 4 | Slot Gorge | levels | A narrow canyon that snakes (a meander plus three hard bends) on sheet ice; the ice ledge (long tall gold rails, rails run 1.25x) swaps walls, with tokens, a bar and a gap on each ledge | `G~22` both sides, `M14`, `t:ice`, `R^t:gold~tok,bar,gap` |
| 5 | Frozen Falls | commit | K3 on the lip of a frozen cascade: plain riders land on the face and in the slush pool; tuck + pop clears both | `K3` + `D80:240` roll-over, slush braid lane, painted cascade |
| 6 | Lamplight Village | levels | Grown village, curved streets, the rooftop line with its gap; warm light strings | room `village` (`villageGrow`), `strings` |
| 7 | Pond Loop | route | The finish hooks round a frozen pond; the corner cut flies straight over the ice to a deck. Straight off the kicker: short, back before the kicker; a pop at cruising speed (or tuck + pop): made | `K3@-45 A950:220` on a 55/110/55 hook, `lp_pond` model under the flight |

## Status (2026-12-15)

- On the course list since v0.53.0 (Matt: "merge to main and promote it to a real course"). Medal times ridden at build
  time like the others. Not yet played start to finish by Matt.
- Pro bot ~102 s (1 bail, a village spruce), clean ~124 s, 0 bails; every room's lab 0 bails. Rivals 0 to 1.3 bails a race.
- Matt's markup (2026-12-15): the Slot Gorge was "really straight for a really long time", so it now snakes.
- Tuning notes: the village is seed- and street-fragile. Seed 67 with the main street at lat 15 rides well. At lat 30
  (next to the rooftop line) slower rivals clipped a roof piece, were respawned into a back lot and looped into the same
  chalet (7 to 8 bails a race); at lat 20 to 25 the pro bot loops. The pond corner cut is tuned the Hoodoo way: no pop
  flies ~540 and lands short, a pop ~635 and tuck + pop ~875 make it. Since PR 35 an on-run landing short of the deck is
  a miss, so the deck sits at A950.
- Known gap: the clean bot has a ~16 s stretch with nothing to do between the falls and the village streets
  (`node test/bots.js` flags REST>12).
