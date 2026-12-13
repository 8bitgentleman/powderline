# Props from Matt's inspiration board (2026-12-12)

Matt shared 17 dense reference images (an inked cabin, a ski poster, pixel-art forests, a night village
with a train, film and game concept art, an isometric ice-dungeon map, a resort masterplan, two
pixel-art race screens and a frozen-waterfall photo). This page records what we mined from them for
**props**: built or natural objects, including animated ones and ones with their own particles.
Terrain (canyons, pits, drops, surfaces) belongs to the terrain pass.

**Ideas only.** Several images come from other games and films (an SSX-style course, a Disney film).
We take the idea of an object and how it changes riding. We never take its look, branding, characters
or layout. Every model here is made fresh in Powderline's palette and visual language
([props.md](props.md#visual-language)).

The rule for every pick: **it must change how you ride.** Pure dressing does not count.

## Built (src/48_props_inspo.js)

They are all placed on the real courses (`node tools/pl.js list` finds them; `node tools/pl.js sheet props` shows each one). The props lab courses were deleted in v0.39.1.

Plank bridges over a chasm (the race screens) were first built here too, but the terrain pass's canyons
(`Y`, src/61_depth.js) already bring plank bridges with rope rails at their gaps, so they live there.
Worth adding to those: a single balance log as a second, narrower crossing.

The coaster track was retired: Matt found it odd outside a mine, and the Couloir Ore Line room (course thread) already brings mine-cart track. Screens of the feedback pass: `inspo/props_feedback_pass.png`.

Screens: project files `inspo/props_inspo_vs_game.png` (each inspo crop beside the prop in game: day,
phone view, night).

| Token | Prop | Idea from | What it does to your line |
|---|---|---|---|
| `Pstairs[@lat][:w]` | stair set | the dungeon map's cut stairs, the canyon screen's stair ramp | Brings its own roll-over drop (h 22 over 72). Three lines down it: a handrail inside each banded cheek wall (ride straight on), a tall down-rail in the middle (ollie on), or air the whole set off the lip. Snow ramps run outside the cheeks |
| `Pwall[@lat][:dir]` | stone wall | the cabin's dry-stone wall and smoking chimney | A snow-capped wall slants across the whole run and on into the trees, with a cabin (chimney smoke) at its top end. Ollie it, or grind its cap on the diagonal (a cyan-edged drift ramps you on just below the gate). Or thread the one gate |
| `Pwrap[@lat][:side]` | wrap rail | the painting's gold rail swooping round a rock, and spindrift off the rock concepts | A big boulder splits the run, spindrift streaming off its top, teal ice pools at its foot. A 400-long gold rail swoops in a C right round it: from the far side of the run at snow level, out round the flank, then back across behind it over a second rock, ending 20 up, on gold stanchions (Matt: push it harder). Non-grinders pick a side of the boulder (`botAvoid` makes bots treat it as solid) |
| `Pfest[@lat][:len]` | ice festival | the resort masterplan's ice-sculpture celebration | An ice gate stands across the run. Masts of uneven height stand at jittered spots on both sides, with sagging strings run straight and on the diagonal; each carries an irregular mix of lanterns, pennants and curling streamers (Matt: more irregular flags). The strings are a ceiling that big airs clip. Four original ice sculptures stand in a slalom, each with a grindable ice ledge. Lanterns light the snow at night |
| `Pover[@lat][:side]` | overhang stand | the stadium stand that hangs over the run | A raked audience stand hangs over the run: three tiers of fans (jackets, hats, flags, lemon aisles, LED fascia) rising from 24 at the lip, so there are no airs under it. Teal cantilever truss arms lie over each bay with beaks out past the lip, and steel legs stand at the piste edge under the back, so you see what holds it up. The crowd is one violet mass with a few bright accents. A kicker sits in the open strip. Mist cannons hang off the lip, columns stand off-piste, and the crowd throws confetti as you pass (Matt: the flat roof was not a stand) |

Two engine hooks were added for these props:

- `feats(o, s, lat, F)`: a prop may push its own drop (or other run features), so it and its ground stay one
  token. It is called in `buildCourse`, and `o.hwc` is the half-width the run is easing toward.
- `PROP_FX[kind](e, dt)`: a prop's own particle kinds, called from `stepEmitters`. So far these are
  `spindrift`, `confetti` and `mist`.

Tests:
- `node test/props_inspo.js` rides a 260-wide strip with all six props, some mirrored. Both bots
  get 0 bails.
- `node test/props_bake.js` now also covers this file. Its rail-on-model check now works for
  rotated and hung pieces.

**Honest gap:** these are first passes. Next to the inspo they are calmer than the references. The
festival needs streamers and crowd, the stair set reads mostly as dark nose lines, and the stand's seats
are hidden under its roof. Push each one with Matt before placing it on a course.

## Everything mined, not built yet (ranked)

Two reads were made: mine, and a fresh-eyes pass by a subagent that was not shown my list. About 145
ideas came out in total. The ones worth building next, by novelty for a snowboard game, top-down read
and play:

Built 2026-12-12 (`48_props_inspo2.js`): items 1 to 5, 7 and 8 below, and the icicles of item 6 as their own rock overhang (`Picicle`). Sheets: `inspo/props_backlog_contact.png`, `inspo/props_backlog_vs_inspo.png`.

1. **Aerial tram / gondola cabin as a moving ceiling** (ski poster, resort map). A big cabin swings low
   over the run on a timer and its shadow sweeps ahead: time your air. It drops snow off its roof.
   Gondolas already exist, but not as a low-swinging hazard.
2. **Yukitsuri rope cone** (night village). A mast over a pine with ropes radiating to the snow: a
   starburst from above. The ropes are short down-rails that fan out, and the cone is a pivot to
   carve round.
3. **Greenhouse hoop tunnel** (night village). Rows of bare hoops make lanes you ride through, and the
   hoops cap your air. Grind the ridge spine, and torn film flaps (particles).
4. **Red arched footbridge** (resort map). Ride over the hump as a pop, or under it beside the creek.
   Its arched handrails are rainbow rails.
5. **Leaning deadfall on a rock** (pixel forest). An angled log rail that climbs from the snow up onto
   the rock, then drops off. Snow dusts off it as you grind.
6. **Stilt cabin with falling icicles** (pixel cabin). The stilt house exists. Add icicles that drop
   as you pass under it (a timing hazard, render plus sim).
7. **Utility poles and sagging wires** (night village). Low wires are a ceiling between the poles. The
   poles are a slalom down a village lane.
8. **Roof-buried houses** (night village). Snow up to the eaves, so you ride up the roof and launch off
   the ridge. This fits the First Tracks village.
9. **Snow-buried car or kei truck** (night village). The bonnet is a kicker and the hazard lights blink.
10. **Steam veil from a hot spring** (onsen painting, resort map). Steam drifts across the run and
    hides the line for a moment. Monkeys sit in the pool.
11. **Streamers and pennant ropes** (resort map). Bright drops on ropes between posts: snag one in the
    air for a bonus, and the rope itself is a wire.
12. **Rolling barrel / knock-down clutter** (cabin, dungeon map). Barrels tip and roll downhill after
    you hit them, which is a hazard for a ghost or the riders behind.
13. **Walker or worker mover** (cabin, pixel forest). A slow figure crossing the piste leaves a packed
    trail.
14. **Brazier / fire barrel** (dungeon map). Embers and a warm pool of light at night, with a ring of
    slush around it.
15. **Catch net, start gantry with banners, jumbotron, tents** (race screens). Start and finish
    dressing. The gantry is a ceiling over the start.

Also seen, and mostly existing or terrain: the train on a trestle (built, `Ptrestle`/`Pxing`), the
stilt house (`Pstilts`), the ski jump (`Pskijump`), the lift and gondola lines, the power lines, the
ice arches and luge chutes, frozen streams, sastrugi, tree wells and cornices (terrain pass), the
frozen waterfall column (terrain or a big natural prop), and graffiti wall-ride panels (Q walls).
