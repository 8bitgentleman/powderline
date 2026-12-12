# Setpieces

> Research and design notes. The `P` token, both prop batches and the groomer are built: the working reference is [props.md](props.md). Sections 3 ("Proposed DSL", "Designs only") describe the plan as it stood before they were built.

The playtest said the courses feel sparse and samey. This doc mines the beat digest
(`tricky_mods/authoring/tools/beat/beat_strip.md`, 32 courses: 15 On Tour, 10 Tricky, 7 Snocross)
for the *kinds* of setpiece those games build runs around, says where in a run each kind sits, and
turns the useful kinds into original Powderline props. Nothing here is a copy of a real game's
landmark, layout, name or art: the catalog is genre vocabulary (a dam, a sawmill, a power line),
and every prop below is designed fresh in Powderline's palette.

Caveats carried over from the digest: times assume 47 u/s, so long airs are overstated; only the
"(seen)" notes come from someone looking at the maps; every course has a "probably wrong" list.
Counts of "rails" are rail *pieces*, not features.

## 1. What the digest says, by family

Medians per course, rates per minute of estimated run time:

| family  | courses | run   | grade | jumps/min | berms/min | rail pcs/min | rollers/min | shortcuts/min |
|---------|---------|-------|-------|-----------|-----------|--------------|-------------|---------------|
| On Tour | 15      | 115 s | 29 deg  | 7.9       | 1.7       | 22.5         | 11.4        | 9.9           |
| Tricky  | 10      | 234 s | 19 deg  | 4.6       | 6.6       | 24.8         | 3.9         | 1.1           |
| Snocross| 7       | 207 s | 8 deg   | 3.5       | 3.0       | 0            | 5.1         | 1.1           |

Zone labels across all 32 courses (computed, some wrong per the digest's own notes): event arena 55,
conifer forest 49, open slope 29, glacier and ice 25, rock and cliff 21, city streets 16, historic
monuments 12, birch wood 9, industrial 8, waterfront 7, village 6, timber and logs 6, snow-ghost
wood 5, construction site 4, tunnel 2, sequoia grove 2, mine workings 1, burnt forest 1, bobsled
run 1. "Over a hole" gap jumps appear 138 times; 70 landmark lines.

### The On Tour material (new since beat_findings)

- **Short, steep, braided.** Runs of 100-160 s at 25-35 deg mean grade. Shortcut branches come
  every 5-10 s, not every 50-60 s, and most are short (100-400 u). Several leave from the same node
  at once: two or three at s = 0, and one course has a whole cluster of them fanning out of the
  opener. At the finish, 4-5 branches rejoin at the same point (a finish fan-in).
- **Berms are rare, rollers carry the rhythm.** 1-5 berms per course against 17-48 in Tricky, but
  15-40 rollers. The terrain rhythm comes from the fall line breaking up, not from banked turns.
- **Gap jumps over voids**: creek beds, holes, road cuts. Long airs appear mid-run too, not only at
  the opener or the last quarter.
- **Rail fields as setpieces.** Opener fields of 24-35 metal pieces at s = 0 on the park and town
  courses. Mid-run "wood fields" of 17-28 timber pieces in forest courses: log piles, fallen trunks,
  fence lines. Material follows theme: wood in forest, metal in park and town.
- **A built water feature mid-to-late**: a curved dam wall with a spillway channel, a weir, a
  reservoir, a pump house; frozen creeks crossed up to three times in one run.
- **Infrastructure as landmarks**: lift towers (most frequent), chairs with riders moving over the
  run, lattice gantries over a road crossing, snowsheds, a red lattice truss across the slope.
- **Movers**: cars and a bus on switchback road crossings, chairlifts, tubing kids.
- **Built-up stretches**: a village of terraces with houses and a collapsed cabin, a construction
  yard with scaffolds, wooden ramps and a crane, a town with half-pipes between buildings and
  rooftop pads, a walled ice rink, a fenced straight lane, a finish stadium with stands.

### Tricky and Snocross (setpiece source only)

- Tricky: halfpipe troughs and bowl fields, a kicker park, city streets with berm chicanes, a ring
  arena packed with rails, an S-bend ice gully, a frozen pool lined with big tube segments, ice
  caves reached through tubes, a plank boardwalk on a trestle in a rock-walled cut, cabin rows, a
  frozen river crossed twice (once on a deck, once on a big ramp), finish grandstands. Its flats are
  repeatedly "100% covered by rail/air", which backs rule 8.
- Snocross is a different genre (snowmobiles, 0 rails, long uncovered flats at 0-15 deg), so it is
  no pacing model. What it shows is *theme sequencing*: a new themed zone every 20-40 s, each with
  one big readable thing (refinery tanks, a harbour, a sawmill flume over a creek, an ice formation,
  an airstrip, a research base, a works yard with cranes).

## 2. Setpiece catalog

Role tags: **G** grindable, **O** obstacle, **S** shortcut gate, **A** air, **L** landmark /
readability, **V** speed. Frequency: how many of the 32 courses show the kind (approximate,
from the digest text). Position: **open** (first ~15%), **mid**, **fin** (last ~20%).

| kind | seen in | position | roles | how it plays |
|------|---------|----------|-------|--------------|
| Start or finish arena, grandstands | ~20 | open, fin | L | frames the start and finish; finish fan-in of branches |
| Lift towers, chairs overhead | ~10 | any | L | rhythm markers down a long open face; chairs are movers |
| Opener rail field (20-35 pieces) | ~4 | open | G | immediate choice of lines from s = 0 |
| Wood field: logs, fences, log piles (17-28 pieces) | ~6 | mid | G, O | braided low grinds inside a forest section |
| Long grind (30-66 pieces, 40-50 s) | ~3 | mid | G, V | one per course at most; a section of its own |
| Gap jump over creek, hole or road cut | ~20 | any | A | the main On Tour air; void reads as danger |
| Frozen creek or river crossing, bridge or deck | ~8 | mid | A, L, V | crossed 1-3 times; ice is fast, banks launch |
| Dam wall, weir, spillway channel | ~2 | mid-late | S, L | wall gates the run; the spillway is the fast line |
| Pump house, water tank | ~2 | mid | L | marks the water theme from far off |
| Sawmill, flume, log yard | ~3 | mid | G, L | flume or conveyor as a wood rail, logs as wood field |
| Construction yard: scaffolds, ramps, crane | ~4 | mid | A, G, L | park features made of site material |
| Village or cabin rows, collapsed cabin | ~6 | mid-late | O, L, S | lanes between buildings; rooftop lines are shortcuts |
| Road crossing, gantries, movers | ~3 | mid | O, L | timing hazard, lateral traffic |
| Snowshed or tunnel, ice cave | ~5 | mid | L, S | dark enclosed stretch; tube or cave as alternate line |
| Rock gates, rock fins, red-rock canyon | ~8 | any | O, S | slalom between slabs; gap is the line |
| Walled chute, bobsled run, ice gully | ~4 | mid | V | committed fast line beside the main run |
| Halfpipe, quarter-pipe wall, bowl | ~5 | mid | A | already in Powderline (H, Q tokens) |
| Helipad, radio mast, base station | ~4 | open, fin | L | start or finish dressing |
| Groomers and snowcats parked | ~2 | open, mid | O | solid obstacle near base areas |

## 3. Powderline props

Twelve props are built in `src/35_props.js` (registry `PROPS`; checked by `test/props_bake.js`).
Six more are designs only. Sizes are the main piece's voxel box, x along the run, y across, z up.
Every built prop is drawn in the existing palette: lemon, tangerine, hot pink, ice cyan and violet
accents over dark steel, plank wood, concrete grey and snow.

### Proposed DSL

One new token, `P`, which `40_course.js` does not use yet:

    P<kind>[@lat][:opt]

It pushes `{ s, kind, lat, opt }` onto a new `F.prop` list. `buildWorld` places
`PROPS[kind].pieces(o)` at `trackPoint(C, s + p.ds, lat + p.dl)`, with heading `C.a + p.rot`
and collision radius `p.col`. A `'low'` sort maps to `OB_NOCOL`, like rails and kickers. For each
spec in `PROPS[kind].rails(o)`, `buildCourse` pushes a rail `{ s: s + r.ds, len, lats: r.lats + lat,
hs, mat }` onto `F.rail` before rails are baked, so grinding, scoring and the bots work unchanged.
When `r.bar` is false, the prop draws its own bar, and the world builder should skip the
`railSegModel` pieces for that rail. That needs a flag on the rail. `o` is `PROPS[kind].opts`
merged with `{ lat, night, <opt> }`.

Each prop's rails can also be written by hand with `R` today. That string is given for each one
below, so props can be tried before `P` exists.

### Built

| # | prop | what it is | roles | size | token | beat rule |
|---|------|-----------|-------|------|-------|-----------|
| 1 | **Sparkline** (`pylonline`) | 3 lattice pylons, tangerine and white aviation bands, crossarm across the run, pink beacon; two cables strung down the run | G, L, A | 11x35x31 per pylon, line 480 long | `Ppylon[@lat][:spans]` | 3 (two braided lines), 2 (air on to the high cable), 7 (power-line section) |
| 2 | **Larchrun flume** (`flume`) | iced wooden water trough on trestle bents, rising from the snow to lip height 11 | G, L | 48x9x13 per piece | `Pflume[@lat][:pieces]` | 3, 8 (bridges a flat with a grind) |
| 3 | **Snowgun main** (`snowpipe`) | low snowmaking pipe on saddles with cyan collars and a fan gun at the end | G | 60x5x5 per piece, gun 12x9x18 | `Ppipe[@lat][:pieces]` | 3 (ride-on filler between big features), 1 (short beat) |
| 4 | **Ranch rail** (`fence`) | split-rail fence, two rails, snow-capped posts | G, L | 48x3x7 per piece | `Pfence[@lat][:pieces]` | 3 (wood field), 7 (lane edges in a village) |
| 5 | **Deadfall** (`deadfall`) | fallen trunk lying down the run, root plate standing up at the uphill end | G, O | 72x15x13 | `Plog[@lat]` | 3 (wood field), 1 |
| 6 | **Hollowmill** (`sawmill`) | plank sawmill shed with a red tin roof, a banded smokestack, windows lit at night, two log piles, and a log conveyor down-rail | L, G | shed 56x36x33, log pile 30x14x9 | `Pmill[@lat][:side]` | 7 (sawmill section), 3 |
| 7 | **Meltwater tank** (`watertank`) | water tower on braced legs, steel tank with a pink band, violet cone, lemon finial | L | 26x26x41 | `Ptank[@lat]` | 7 (water theme seen two screens early) |
| 8 | **Coldwater weir** (`weir`) | concrete dam wall in 20-wide blocks across the run, formwork bands and icicles, lemon railing posts, one 48-wide iced spillway gap | S, O, L | block 20x10x16, apron 16x48x2 | `Pweir[@gapLat][:span]` | 5 (forced gate, pairs with a D drop), 7 |
| 9 | **Chairline tower** (`lifttower`) | lift mast with lemon bands, crossarm, sheaves, cyan lights and one violet chair | L | 9x31x40 | `Plift[@lat][:count]` | 7, 1 (spacing markers on long open faces) |
| 10 | **Groomer** (`snowcat`) | parked snowcat: dark tracks, tangerine body, cab, blade down, lemon beacon | O | 32x20x15 | `Pcat[@lat][:deg]` | 1 (a steer beat in the open) |
| 11 | **Ridgefin gate** (`ridgefin`) | two thin leaning rock slabs with strata bands, a gap between | O, S, L | 30x12x30 each | `Pfin[@lat][:gap]` | 5 (split gate), 4 (slalom chicane without berms) |
| 12 | **Bleacher block** (`bleachers`) | stepped grandstand with seat rows in pink, cyan, lemon and violet, a crowd, and a banded back wall | L | 60x28x24 | `Pstand[@lat][:side]` | 7 (start and finish framing), 6 (finish dressing) |

### Designs only (not built)

| # | prop | what it is | roles | rough size | token | beat rule |
|---|------|-----------|-------|------------|-------|-----------|
| 13 | **Frostbore mouth** | ice-cave entrance: blue-white ice walls and a dark interior band; pairs with a V or H section for the cave | L, S | 60x40x26 | `Pcave[@lat]` | 5, 7 |
| 14 | **Creekdeck** | plank bridge over a frozen creek; the creek is a gap jump if you skip the deck | A, L, V | 40x90x6 | `Pdeck[@lat]` with `D` | 2 (gap over a void), 8 |
| 15 | **Boomyard crane** | tower crane with a lemon jib along the run and site scaffolds around it | L | mast 10x10x60, jib 90 long | `Pcrane[@lat]` | 7 (construction section) |
| 16 | **Chevron boards** | violet and lemon chevron signs on posts, telling which way a fork breaks | L | 6x16x14 | `Pchev[@lat][:dir]` | 5 (readable forks), 4 |
| 17 | **Pump hut** | squat concrete hut with a cyan pipe stub and a lit door | L, O | 24x20x16 | `Ppump[@lat]` | 7 (water theme) |
| 18 | **Skyhook pad** | octagonal helipad with lemon markings, a radio mast and a parked heli | L | 60x60x30 | `Ppad[@lat]` | 7 (opener or finish landmark) |

### Rail splines for the grindables

All lats are relative to the token's lat. Heights are bar tops, matching `bakeRail` and the rider z.
Rails starting at z of 5 or less can be ridden straight on.

- **Sparkline cables**: two metal rails at dl -16 and +16, 160 per span plus 160 for the anchors
  (480 for the default 2 spans). Heights are spread evenly: `[2, 20, 10, 20, 10, 20, 2]`. The cable
  starts at a ground stake (ride-on), climbs to the insulator seat on the first pylon (20), sags to
  10 mid-span and ends at a stake. Pylons stand at ds 80, 240 and 400. Hand-written:
  `R480@-16^2,20,10,20,10,20,2` plus the same `@16`. Boarding mid-span from a K1 placed 40 before
  a sag point gives the "air on to the cable" beat.
- **Larchrun flume lip**: one wood rail at dl +4, `48 x n` long. Heights `[3, 11, 11, ...]`
  (n + 1 values), ride-on at the intake. Hand-written for n = 3: `R144@4^3,11,11,11:wood`. The model
  draws the lip, so `bar: false`.
- **Snowgun main**: one metal rail at dl 0, `60 x n` long, heights `[4, 4]` (a box, like `^b`).
  `R120^4,4`. `bar: false`.
- **Ranch rail**: one wood rail at dl 0, `48 x n` long, heights `[5, 5]`. `R144^5,5:wood`.
  `bar: false`. Two fences at lats 30 apart make a braided pair.
- **Deadfall**: one wood rail from ds 6, 64 long, heights `[5, 5]` on the trunk top.
  `bar: false`.
- **Hollowmill conveyor**: one wood down-rail from ds 20, 120 long, dl 0 (the shed sits 28 off to
  the side), heights `[13, 9, 5, 2]`. Board it from a K1 or K2 about 60 before. Drawn by the rail
  renderer (`bar: true`).

`test/props_bake.js` bakes every rail on a straight test course. For `bar: false` rails it also
checks that the bar-top voxel really is on the model under at least 80% of the rail's length.

## 4. How this changes beat_findings

Places where the digest disagrees with `docs/beat_findings.md`, and what I would do about each:

1. **Rule 5 (a shortcut every 50-60 s, at 15-75% of the run)** matches Tricky (1.1 per minute) and
   is far off On Tour (about 10 per minute, starting at s = 0 and fanning back in at the finish).
   Many On Tour "shortcuts" are 100-400 u braids, closer to rule 3's braided lines than to real
   route choices. Proposal: keep rule 5 for *route* forks. Add a braid rule: in On Tour-style
   freeride sections, the run splits into 2-3 short lines every 5-10 s, often around a prop such as
   a ridgefin gate, fence lines or a log field, and a fork may leave from the start or fan into the
   finish.
2. **Rule 4 (1.0-1.5 berms per 10 s in chicanes)** matches Tricky (6.6 per minute) and not On Tour
   (1.7 per minute). On Tour gets its rhythm from rollers (11 per minute) and gap jumps. Proposal:
   make rule 4 depend on the archetype (rule 7). Groomed and park sections use berm chicanes; steep
   freeride sections use rollers and obstacle slaloms instead.
3. **Rules 2 and 6 (longest air at the opener or at 75-95%; taper density in the last third)**: On
   Tour puts long gap jumps over voids mid-run as well. Its finishes are often a choice node where
   4-5 lines meet, not a taper. The long airs are partly an artefact of the 47 u/s estimate, so this
   is the weakest contradiction. Proposal: allow one "setpiece gap", such as a creek or the weir
   spillway drop, at 40-60%, and dress the finish with a fan-in rather than an empty run-out.
4. **Rule 3 (rail clusters 8-13 s apart)** does not cover the opener rail *field*: 24-35 pieces
   available from s = 0 on the park and town courses. Proposal: allow one opener field as the
   section theme for park-type courses. The Snowgun main and Ranch rail are built for this.
5. **Rule 8 (grade of at least 10 deg for about 70% of the run)** holds for On Tour and Tricky.
   Snocross breaks it heavily (long flats with nothing on them), but it is a snowmobile game and no
   pacing model.

No contradiction with rule 1 (beat gaps) or rule 7 (one theme per 25-75 s section). Snocross's
zone every 20-40 s, each with one big landmark, supports rule 7. It is also the best argument for
setpieces: a section's theme should be readable from one prop seen early, like the Meltwater tank
before a water section or the Hollowmill smokestack before a timber section.

## 5. Second batch (built, `src/36_props_more.js`)

The six designs above (13-18) are now built, plus six new props. Tokens are registered in
`PROP_TOK`. `node test/props_ride.js` rides all of them with both bots and world collisions on.

| prop | token | roles | notes |
|------|-------|-------|-------|
| Frostbore mouth | `Pcave[@lat][:gap]` | L, S, O | solid ice buttresses, arch hung at 18, dark floor decal |
| Creekdeck | `Pdeck[@lat][:span]` | G, L | two low wood handrail grinds (z 5); pair with `D` for the skip-the-deck gap |
| Boomyard crane | `Pcrane[@lat][:side]` | L, O | solid mast; jib hung at 38 has no collision |
| Chevron boards | `Pchev[@lat][:dir]` | L | dir 1 points right, -1 left; mark the gap you are meant to take |
| Pump hut | `Ppump[@lat]` | L, O | water-section marker |
| Skyhook pad | `Ppad[@lat][:side]` | L | pad decal, solid heli and radio mast |
| Truss bridge | `Pbridge[@lat][:span]` | L | deck hung at 30 with collision: only big airs clip it |
| Bullwheel station | `Pstation[@lat]` | L, O | large solid; keep off the racing line |
| Road crossing | `Proad[@lat][:span]` | L | flat road decal and kerb banks (no collision), parked bus off-piste |
| Carpet tunnel | `Pcarpet[@lat][:pieces]` | G, L | ramp (3 to 10) onto a roof box grind; ride inside freely |
| Trail-sign tree | `Psign[@lat]` | L | small solid post |
| Snow camp | `Pcamp[@lat][:side]` | L, O | uses the formerly unplaced cottage_blue, woodpile, snowman (knockable) |

Pieces may now carry `hang: z` (drawn lifted, `OB_HANG`) and `fx: { kind, dx, dz }` (particle
emitter in `W.emit`, run by `stepEmitters`). Crowd speakers also emit music notes and hop on the
kick drum (`auBeat` in `70_audio`).

**Visual language for "you can't go through this":** built solids carry a tangerine and ink
hazard band round their base (`prHazard`, list at the end of `36_props_more.js`). Rideable
things (rails, boxes, decks, ramps, troughs) never carry it and keep lemon or cyan tops. A gap you
are meant to take is marked with chevron boards (the weir does this itself). Natural solids (rocks,
trees, ice) keep their own colours.

Still unplaced: the Dustline crash pad (`pad` in `30_models.js`).

## 6. Third batch: ride-under and resort pieces (`src/38_props_over.js`)

Matt asked for props you ride under, for depth, and for more resort pieces in the spirit of a big
mountain resort (ideas only, nothing copied). Contact sheet: project files `props/contact_sheet_v3.png`,
in-game shots `props/ingame_batch3.png`.

| Token | Prop | What it does |
|---|---|---|
| `Ptrestle[@lat][:half]` | Trestle | timber railway trestle across the run, violet truss over the piste, tunnel portals; a train crosses every 13 s (render only, high above you) |
| `Pstilts[@lat]` | Stilt house | cabin on a 60-wide platform hung at 24 on four banded stilts; ride the 48-wide lane under it (chevron board under the eave). Bots take it only when lined up, like the cave. On Couloir's mill room, in line with the log |
| `Ppower[@lat][:half]` | Power line | 4 lattice pylons, 3 sagging conductors across the run, marker balls |
| `Pliftx[@lat][:half]` | Lift crossing | chairlift crossing over the run: towers at the piste edges, stations in the trees, chairs moving |
| `Pxing[@lat][:half]` | Level crossing | track at grade, flashing signals, a solid train every 18 s. `collideTrains` bails you; bots brake (`botTrainBrake`). `node test/crossing.js` |
| `Premnant[@lat][:size]` | Old jump | a real kicker (`kicks(o)`) with faded flags, a weathered lip board, drifted fencing |
| `Pramp[@lat][:len]` | Trestle ramp | wood rail climbing 3 to 21 on timber legs, ends in the air |
| `Pskijump[@lat][:side]` | Ski jump | inrun scaffold turned across the run so its profile reads, judges' tower, two flood masts (lit at night) |
| `Plane[@lat][:len]` | Jump lane | knock-down mesh fences both sides, lamp posts (lit at night), a size-3 kicker at the end |
| `Pslalom[@lat][:n]` | Slalom gates | knock-down pole pairs zig-zagging |
| `Pdock[@lat][:side]` | Lake dock | frozen lake decal on the run, grindable plank dock, boathouse, rowboat |
| `Ptop[@lat][:side]` | Top station | cable-car terminal beside the run, ropes off to a tower in the valley |

Mechanics added with them:
- `o.hw`: buildWorld gives every prop the piste half-width at its anchor; crossing spans default to `hw + 28`.
- `clear(o)` / `line.clear`: a rectangle `[ds0, ds1, dl0, dl1]` kept free of forest.
- Crossing lines live in `W.lifts` with `carsAt(L, t, out)` returning `{ ds, dl, z, k, rot }` and a `span` for culling.
- `kicks(o)`: a prop can bring real kickers; `F.kick` is sorted after parsing.
- Cables that cross the run are 2 voxels thick (a 1-voxel line across the screen drops out of the SQ squash).
  Thin posts need even box sizes and 2-voxel sections for the same reason (half-pixel bake offsets).
- Emitter kinds `smoke` and `signal` (signal reads the linked line, `e.L`).
