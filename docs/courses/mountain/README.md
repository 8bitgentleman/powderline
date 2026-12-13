# The small mountain

One small mountain, packed with things to ride, hit and look at. It starts from four images Matt brought: start
gate, plaza, canyon run, finish gate. They are a jumping-off point, not something to trace: keep the ideas and the
density, and make every model, name and sign our own.

`board.json` is the annotated map: lanes, areas with heights, objects and open questions. Every entry began as a
guess read off the images by eye. `status: "checked"` means Matt agreed or drew it himself.

## The plan (agreed 2026-12-12)

The first blockout (below) kept the game's usual pacing, so it came out far too stretched: about one feature a screen, where
Matt's images have a dozen. It is replaced section by section. Each phase ends with Matt looking at it.

| Phase | What | Who | Matt checks |
|---|---|---|---|
| 1. Scale (done: `plaza5`) | The plaza again in plain shapes at the image's density, in four versions | one thread | rides them, picks the scale |
| 2. Style (built, not judged yet) | Two real models at that scale, one big and one small, in the plaza | one thread | do they look right? |
| 3. Finish the plaza (done) | The rest of its models, placed and dressed | 3-4 subagents on models, one thread placing | game next to image: dense enough? |
| **4. Rest of the terrain** (built, waiting on Matt) | The other sections laid out again at the plaza's scale | one thread | rides the whole run |
| 5. Rest of the mountain | Models section by section, then the trestle's boost pickup and medal times | 3-4 subagents a section, one thread placing | each section next to its image |

Subagents get a few related models each, the matching crop of the image, the two style models, and a file of their own. They
never touch the course layout or the game rules. Every model is looked at in the game before it is committed.

## The plaza, five ways (phase 1)

`src/48_mountain_plaza.js`, in the dev lab's course list or at `index.html#lab=plaza1` to `#lab=plaza5`. Plain stand-in
shapes: judge size, spacing and speed, not looks. Each has the truss bridge, boxes, ice bowl, coaster rails, the middle
kicker and the chasm with its two plank bridges, in the order approved on the board.

| Version | What differs | Size against the image | Bot time from the plaza's start to past the chasm |
|---|---|---|---|
| `plaza1` as drawn | usual speed and camera | 1:1 | 1.7 s |
| `plaza2` slow, wide view | gentle slope, camera pulled back | 1:1 | 2.7 to 4.3 s |
| `plaza3` roomier | gaps filled with more of the same, camera pulled back | 2x long, 1.35x wide, chasm 1.7x | 4.1 to 5.4 s |
| `plaza4` winding | zigzag, the bowl as a hairpin, camera pulled back | laid by hand | 11 to 12 s |
| `plaza5` stretched | features one after another, sides kept full, camera pulled back | about 3000 units long, laid by hand | about 13 s |

**Matt's verdict on 1 to 3 (4 not ridden yet): far too condensed, you miss most of it.** The image sets its features side by
side, so at riding speed you see one and miss the rest. `plaza5` is the answer: one main feature per 600 units (about three
seconds), and only the scenery keeps the image's density.

- The layout is one table in image pixels (`PLAZA_OBJS`, `PLAZA_CROWD`, `PLAZA_EXTRA`), so `plaza1` to `plaza3` share it.
  `plaza4` and `plaza5` are laid by hand in world units.
- The pulled-back camera is a course setting, `view: 0.7` (1 is normal, smaller shows more). Courses without it are unchanged.
- A rail must never end at the chasm's lip: anyone it catches is dropped in. The outer one crosses, the inner one bends
  onto the left bridge.
- `plaza5` uses real models (`mt_*`, in `48_mountain_models.js` and the four `48_mountain_models2_*.js`). The others stay grey box.
  The lifts (`mt_station`, `mt_pylon`, `mt_gondola_a/b`, `mt_chair`, `mt_cable`) are three straight lines in a chain,
  `MT_LIFTS` in 48_mountain_run.js, each laid by `mtSkyLifts` (48_mountain_models3_lift.js) through the course's `sky` hook:
  valley gondola (finish base to the village hub, up on the left canyon wall by the chalets), canyon chair (village hub to the plaza hub, out in the trees left of the
  footbridge), summit gondola (plaza hub to the summit station). Matt (2026-12-13): every line starts and ends at a real
  station and they connect; a crossing is on a slant. Pylons stand only on open ground or up on a gorge wall; wherever the
  ground, a gorge wall, a tor, a crag, a chalet, a lodge or a screen comes within a cabin of the rope another pylon goes in
  (140 apart, 90 if it must) or a tower is raised on a rock plinth (up to 120). Stalls, stairs and the like in a lift's lane
  are cleared. Ropes, cabins and wall-top towers carry `OB_SKY` so the rock walls never paint over them. The cabins hang
  still. `PL_LIFTDBG=1` prints spans that still can't clear (two small ones at stations, 11 and less). Plan and map:
  [setpieces_plan.md](setpieces_plan.md).
- **Check it at desktop size too.** A phone (430x860) sees about 215 units to each side, a 1440x860 window about 650.
  `plaza5` fills the rest with forest, chalets and a second step up, and `wide: true` paints the ground and the chasm that far.
- The cliffs step up once to a plateau, with a second step further out on desktop. `cliffs()` in `48_mountain_cliffs.js` lists each side's walls
  (`mt_crag0..2` every 64, `mt_crag_turn` where a wall turns across the screen). The plateau itself is ground paint
  (its `paint`, the room's `paint` hook), and what stands on it is lifted with `z`. It is scenery only: the ride is unchanged.
- `node test/plaza.js` rides both bridges, the middle kicker and the coaster rail in all five. Whichever versions Matt
  doesn't pick get deleted.

## The terrain as built (phase 4)

`src/48_mountain_run.js`, Pocket Peak: the fourth course on the list since v0.39.0 (id `pocket`; `#dev&course=pocket`, and the old `#lab=mountain` still opens it). It replaces the
first blockout, which had the game's usual pacing. Every section now has `plaza5`'s: one main feature about every 600 units,
the same pulled-back camera, cliffs and forest out to a desktop window's width. 16,092 long; the bots take 68 s clean and
51 s pro with no bails. Scenery is the plaza's models used again: each section's own models are phase 5.

Matt answered all 14 board questions and approved the rest of the guesses on 2026-12-12. His answers are in `board.json`.

| Room (from s) | Board piece | What is there, in order |
|---|---|---|
| summit (0) | Summit plateau, ice bowl | Two rock bands cut the drop-in into three chutes, a small kicker under each. Ice wall on the right, a rail swinging across in front of it |
| gorge (1744) | Left shelf | Its cliff at about 2500 drops you to the level below |
| | Broken trestle, Big Air ramp | Planks out between two slots, then the big kicker and a jump over the break at about 2950 |
| | Right shelf | Rolls down and crosses the break on a plank bridge, no jump needed |
| plaza (3808) | Plaza, chasm, coaster rail | `plaza5` whole: boxes, footbridge, ice bowl, rails, middle kicker, chasm with two bridges |
| canyon (6664) | Pit, purple trestle | Under the lift, then a bend round a pit at about 7860. Only the rail crosses the pit; the way round is on its left |
| | Left gorge | Bank, then a bend with an open ledge on the left at about 9200. Ride off it and you fall |
| | Jump field | Two rails over rollers, small kicker beside the biggest one, ice walls left then right |
| gully (11708) | Join to the finish | Walls close to a slot with a rail in it, then open on the slalom |
| slalom (12272) | Village slope | Gates, log rail, small kicker, two ice banks, log rail |
| finish (14892) | Finish arena | One last kicker between the stands, at dusk. The line is 520 before the end |

Noon at the top, dusk at the gate: each room's `amb` carries the light.

How a section is written: `{ ev, dress }`. `ev` is the script as `[distance, tokens]` (`runSeq` counts a bend's own length);
`dress` is `mtDress`, which takes the cliff spans and a `lay(S)` that sets pieces by hand, then fills the rest with forest. It
drops anything that would hang over a hole, or land on another part of the run inside a bend.

**Not built yet**

- The models: 12 new, 36 adapted from ours, 21 used as they are (the board's **Models** list).
- The boost collectable on the purple trestle. It needs a small new rule in the sim; the rail is there without it.
- The purple trestle as a U-turn. It is a curved crossing for now, because the run always heads downhill.
- The village, waterfall, gold trestles, riders and sponsor signs (all scenery, or waiting on the rivals work).
- Medal times (the ones shown are the default guess) and a place in the course list.

`node test/mountain.js` steers a rider down every lane above and fails if one stops working. Run it after any change
to the script; add a lane name to run just that one.

## Models (phase 5, started 2026-12-13)

| File | Models | Where |
|---|---|---|
| `48_mountain_models3_gates.js` | `mt_tower(_f)`, `mt_truss`, `mt_start_sign`, `mt_fin_sign`, `mt_wand`, `mt_spot` | `mtGate` (48_mountain_run.js) lays a truss gate across the run at the start and finish lines: legs just past the edge, the beam level at 40 (riders pass under), wands across the start, light towers beside the finish. `ownGates: true` drops the stock poles and checkered banner |
| `48_mountain_models3_summit.js` | `mt_dj`, `mt_popup_c/o`, `mt_cairn`, `mt_timing` | round the start gate; the timing tower above the chutes on the left |
| `48_mountain_models3_finish.js` | `mt_flame_t/v`, `mt_arch_r/c` | flames just past the finish gate, an inflatable arch in a gap in each row of stands |
| `48_mountain_models3_lift.js` | `mt_cable`, `mt_chair` (+ `mt_pylon`, `mt_gondola_a/b`, `mt_station`) | the three lifts (`mtSkyLifts`, `MT_LIFTS`) |
| `48_mountain_models3_finish.js` (end) | `mt_packed_a/b` | packed stands, two each side just past the finish gate (`'packed'` in `mtRow`) |
| `48_mountain_models4_canyon.js` | `mt_banner_a/b/c`, `mt_chequer`, `mt_dish`, `mt_mast`, `mt_ice_a/b`, `mt_walk`, `mt_stair` | canyon: banner boards along the tops of the banks (`mtBanners`), chequered flags round the pit, the lodge with a dish and mast after the village, a walkway and stair on trestles on the left after the ledge, ice blocks and a banner stack by the last ice bank |
| `48_mountain_models4_start.js` | `mt_station`, `mt_helipad`, `mt_wirepole` | the top station of the gondola stands right of the start; the helipad is up on the plateau beside it (desktop width); a wire on two poles sags over the top of the chutes (`mtStartLines`, through `mtDress`'s `lines(hw)`) |

Gorge break (2026-12-13, [setpieces_plan.md](setpieces_plan.md)): waterfalls down the far walls of the break and of both slots beside
the trestle and beside the drop bridge (the course's `falls`, drawn by `drawFalls` in 61_depth.js); the right shelf crosses on a
200-long plank bridge that drops a level (a partial `D` on its span); heavier trestle bents.

Still to build from the board: the purple steel trestle under the pit rail (it stands in the hole, which `mtDress` keeps
clear), the snow crater, the village cottages and pole flags, the camera towers, fireworks and confetti,
the big billboard, rock stairs and the wedge with a rail (that one is a ride feature, so it needs a script change).

A thin feature one voxel deep in y can fall between the bake's squashed rows (SQ) and vanish: make braces and rails
across the camera two deep.

Room objs take `fl` (world flags, e.g. `OB_NOCOL`) and `oz0` (hung above the ground) as well as `low` and `z`. A
section's `mtDress` takes `lines(hw)` for such objs, laid as they are.
Side-by-sides (reference crop next to the game) are in the project files under `pocket/` (the second batch: `batch2_*.png`).

## Open the board

```sh
node tools/mountain/serve.js     # then http://localhost:8766/  (.claude/launch.json "mountain-board")
```

It needs the four reference images in `tools/mountain/ref/1.jpg` to `4.jpg`. They are git-ignored because they
carry another game's branding, so a fresh clone has the map without the pictures.

- **Questions** first: the answers change what gets built. **Check** then steps through the guesses.
- Tools: V select, L lane, A area, O object, N note. Enter finishes a shape, Esc cancels, C means "looks right".
- Double-click a line to add a point, right-click a point to remove it. Object boxes hide when zoomed right out.
- **Models** lists each distinct model once, with how often it is used and which Powderline model to start from.

## For a thread

- Read and edit `board.json` directly. An open board picks up your change when Matt returns to the tab; if he has
  unsaved edits it asks him which to keep.
- Don't run `tools/mountain/seed.js --force`: it replaces Matt's corrections with the first guesses.
- Coordinates are board pixels, y down the mountain, 864 wide and 5280 long. The two 240 px gaps are joins nobody
  has drawn yet.
- Heights are relative steps, not voxels. The images disagree on perspective, so take sizes from existing
  Powderline models rather than measuring boxes.
- Build with voxel sprite stacks like the rest of the game (`PROPS`, see [../../props.md](../../props.md)), not flat
  sprites: the camera turns, and one model then works in every panel.
