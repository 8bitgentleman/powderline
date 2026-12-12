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
| **3. Finish the plaza** (built, waiting on Matt) | The rest of its models, placed and dressed | 3-4 subagents on models, one thread placing | game next to image: dense enough? |
| 4. Rest of the terrain | The other sections laid out again at the plaza's scale | one thread | rides the whole run |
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
  Not placed yet: `mt_pylon`, `mt_gondola_a/b`. The cabins hang at 39 and need a cable across the run, which is a new
  `PROPS` entry modelled on `liftcross`.
- **Check it at desktop size too.** A phone (430x860) sees about 215 units to each side, a 1440x860 window about 650.
  `plaza5` fills the rest with forest, chalets and a second step up, and `wide: true` paints the ground and the chasm that far.
- The cliffs step up once to a plateau, with a second step further out on desktop. The `CLIFF` table lists each side's walls
  (`mt_crag0..2` every 64, `mt_crag_turn` where a wall turns across the screen). The plateau itself is ground paint
  (`cliffPaint`, the room's `paint` hook), and what stands on it is lifted with `z`. It is scenery only: the ride is unchanged.
- `node test/plaza.js` rides both bridges, the middle kicker and the coaster rail in all five. Whichever versions Matt
  doesn't pick get deleted.

## The terrain as built

`src/48_mountain.js`, ridden from the dev lab or at `index.html#lab=mountain` (working name Pocket Peak). It is a
**blockout**: line, levels, holes, walls, rails and kickers are real, and stock props mark the lanes. None of the
board's own models exist yet. 21,500 long; the bots take 68 s clean and 59 s pro with no bails.

Matt answered all 14 questions and approved the rest of the guesses on 2026-12-12. His answers are in `board.json`.

| Room (from s) | Board piece | What is there |
|---|---|---|
| summit (0) | Summit plateau, start bowl | Two rock bands cut the drop-in into three chutes, a small kicker under each |
| gorge (1408) | Left shelf, start left lane | Cliff at 2208 drops you to the lower shelf and the middle route |
| | Broken trestle, Big Air ramp | Plank trestle out over the gorge, then the big kicker and a jump over the break at 2758 |
| | Right shelf, start right lane | Rolls down round everything, no jump needed |
| | Ice bowl loop | Ice wall on the right of the bend, with a rail inside it |
| merge (3884) | Bottom of the start | Squeezes into the trees; a rail and a box |
| plaza (5156) | Plaza | Boxes, footbridge overhead, second ice wall, rails on the left, big kicker in the middle |
| | Chasm, two bridges | Edge to edge at about 8070. A bridge each side of the pines |
| | Coaster rail line | One 1250-long rail, the risky third way across |
| trees (8268) | Far side of the chasm | Both bridge lanes meet below the stand of pines |
| canyon (9700) | Pit, purple trestle loop | Pit on the right at about 10060. Only the rail crosses it; the left side rides round |
| | Left gorge | Open ledge on the left at about 11700. Ride off it and you fall |
| field (13376) | Jump field | Small kicker left, the biggest one in the middle, ice walls right then left |
| gully (15436) | Join to the finish | Walls close to a slot, then open on the slalom |
| slalom (16316) | Village slope | Gates, ice berms on the bends, three kickers, log rails |
| finish (19660) | Finish arena | One last kicker between the stands, at dusk |

Noon at the top, dusk at the gate: each room's `amb` carries the light.

**Not built yet**

- The models: 12 new, 36 adapted from ours, 21 used as they are (the board's **Models** list).
- The boost collectable on the purple trestle. It needs a small new rule in the sim; the rail is there without it.
- The purple trestle as a U-turn. It is a curved crossing for now, because the run always heads downhill.
- The village, waterfall, gold trestles, riders and sponsor signs (all scenery, or waiting on the rivals work).
- Medal times and a place in the course list.

`node test/mountain.js` steers a rider down every lane above and fails if one stops working. Run it after any change
to the script; add a lane name to run just that one.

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
