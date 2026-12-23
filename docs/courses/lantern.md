# Lantern Rampart — design doc

On the course list since v0.54.0 (seventh, after Lampline). `#lab=lantern` finds it, `#lab=lr_<room>` rides one room.
Code: `src/48_lantern_*.js` (kit, wall terrain, one file per room, `48_lantern_9_course.js` for the order).
Test: `node test/lantern.js [lr_<room> ...|lantern]`. Board: project files `refcourses/lantern_ref_vs_game.jpg`.

Ideas came from one reference map (wall-top riding, ride-through halls, three-lane courtyards). The look is the Great
Wall of China and Chinese buildings (Matt, 2026-12-15), built fresh in our voxels: grey brick wall on granite footings,
outer battlements and inner parapet, brick watchtowers with a pavilion on top; glazed tile roofs with swept eaves
(`lrRoof` in the kit) on the hall gates, pailou gates, drum stage and finish gate; shore pagodas at the fair. No
layout or look is taken from the reference game. Board: project files `refcourses/lantern_chinese_before_after.jpg`.

## Identity

- **Story**: on festival night you race along the Great Wall over the peaks and down into the lantern fair on the frozen lake.
- **Motif**: red lanterns and the brick rampart. Strings of lanterns thicken down the run and peak in the fair's giant lanterns.
- **Palette**: night snow · brick and grey coping · lantern red and gold · warm lamp glow (smooth additive, `59_light`).

## Rooms

| # | Room | len (u) | pro s | Job | Changes how you play |
|---|---|---|---|---|---|
| 1 | Chasm Hops | 6400 | ~20 | build | a gorge of crevasses, pits and needles: commit to a hop or take a snow bridge |
| 2 | Rampart Ride | 10800 | ~34 | payoff | **two levels**: ride the wall top (fast, ice later, steps down) or the snow below; get up by stairs or breach kickers, ride off the top to drop |
| 3 | Gatehouse Hall | 3300 | ~11 | release | a roofed hall: three aisles of columns, no spins under the roof, drum kickers, light well, full-width drop out |
| 4 | Three Courtyards | 6900 | ~16 | build | three lanes (canal ice, paving rails, garden tors) split by low walls; lane order swaps at each gatehouse |
| 5 | Ring Terraces | 3600 | ~13 | build | curved terrace drops (`D` arc lips) step down to a drum-stage pond; aisle handrails |
| 6 | Lantern Fair | 10700 | ~35 | payoff | stall-roof rows you can ride on top of, banked turns round giant lanterns, finale run-out with K3 |

Whole course: ~43,200 u. Pro bot ~102 s, clean bot ~123 s (target 110-130 s; pro runs short).

## New engine pieces

- `W` rampart token (docs/course-dsl.md): wall-top strip in the mound system, face shove, launch off the top, wall-top surfaces, `WALL_LOOKS`. Everything is gated on `C.mbWall`, so courses without walls are unchanged.
- `D ... )r` arc lip for partial drops.
- Cave `look: false`: a sim roof with no cave drawing (the hall draws its own roof); bots don't spin under it.

## Gatehouse Hall: keep it readable (v0.66.4)

Matt could not get through it on his phone (2026-12-22). Columns and beams every 64 hid the column feet and the rider, and
the columns joined into what looked like walls. Rails had a bar 90 units in, a fraction of a second after you got on. So:
columns and beams every 128, the first past what the gate's roof hides; a hazard foot on each column, also painted on
the floor; screens stand across their aisle, as wide as what they stop; screens and bars clear of the beams; bars at 73% of a rail.

## Open

- Add to the course list? Lengthen toward 110+ s for the pro? A corner cut (PR 27) is not placed yet.
