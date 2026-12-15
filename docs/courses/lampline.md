# Lampline (lab course, #lab=lampline)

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
room order in `src/48_town_lp_0_kit.js`, the course in `src/49_lab_lamp.js` (`LAMPLINE`, id `lab_lampline`). Each room
rides alone as `#lab=town_lp_<name>`. Test: `node test/lampline.js` (bots, every room's lab, the falls landing, the
pond corner cut). Shots: `node tools/pl.js shoot lab:lampline --room lp_<name>`.

## Rooms

| # | Room | Rule | What changes | Engine |
|---|---|---|---|---|
| 1 | The Groove | route | Ice runnel down the trench floor (fast, slides wide on the meander) or the walls (air the lips for boost); two basins with rails and kickers between three trench sections | `H` pipes on an `M` meander, braid lane `t<len>:ice`, `lp_marker` lights in the walls |
| 2 | Rock Gate | commit | Neck to 170 between rock walls; K3 on a cliff in the middle for the first big air, narrow ramps either side | `G ~amp`, `T` pillars, `K3` + partial `D` |
| 3 | Berm Valley | surface | Six big berms with deep powder on each inside: carve high on the packed bank or cut low (shorter, slow) | `b..l/r` berms + braid lanes `t<len>:pow` |
| 4 | Slot Gorge | levels | Dead straight on sheet ice; the ice ledge (long tall gold rails, rails run 1.25x) swaps walls | `G` both sides, `t:ice`, `R^t:gold` |
| 5 | Frozen Falls | commit | K3 on the lip of a frozen cascade: plain riders land on the face and in the slush pool; tuck + pop clears both | `K3` + `D80:240` roll-over, slush braid lane, painted cascade |
| 6 | Lamplight Village | levels | Grown village, curved streets, the rooftop line with its gap; warm light strings | room `village` (`villageGrow`), `strings` |
| 7 | Pond Loop | route | The finish hooks round a frozen pond; the corner cut flies straight over the ice to a deck. Straight off the kicker: short, back before the kicker; a pop at cruising speed (or tuck + pop): made | `K3@-45 A1100:220` on a 60/120/60 hook, `lp_pond` model under the flight |

## Status (2026-12-15)

- Pro bot ~100 s, clean ~124 s, 0 bails on the whole course and on every room's lab.
- Not yet on the course list (lab only), no medal times, not played by hand.
- Tuning notes: the village's pro line is fragile. With other seeds the pro bot clips houses at the street mouth on
  its way to the roof kicker (and the respawn can loop into the same house). Seed 67 with the main street starting at
  lat 30, next to the rooftop line, rides clean. The pond corner cut is tuned the Hoodoo way (Matt crashed on tuck-and-pop
  tuning): no pop flies ~530 and lands in the pond, a pop ~625 and tuck + pop ~835 both make it.
