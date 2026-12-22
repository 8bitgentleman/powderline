# Props

Setpiece props are big built scenery that give a stretch of run a theme and something to read from
above: a power line you can grind, a dam with a spillway gap, a sawmill, a working groomer. They
live in `PROPS`, defined in `src/35_props.js` (first batch) and extended in `src/36_props_more.js`
(second batch, hanging pieces, hazard bands, movers). A course places one with the `P` token.

The design research behind them (which setpieces arcade snowboard runs are built around, and where
in a run they sit) is in [setpieces.md](setpieces.md). This page is the working reference.

## The contract

The comment at the top of `35_props.js` is canonical. In short:

```js
PROPS[key] = {
  name, what, role: [...tags], size: [x, y, z], token,
  pieces(o) -> [{ m, ds, dl, rot, col, sort, hang?, fx? }],
  rails(o)  -> [{ ds, len, lats, hs, mat, bar }],
  opts,     // default options; o = opts + { lat, night, <the token's :opt> }
  mover?,   // movers only (the groomer)
}
```

- **pieces**: models placed relative to the anchor. `ds` along the run, `dl` sideways (+ right),
  `rot` added to the run heading. `col` is a collision radius (0 = none). `sort: 'low'` (rider draws
  over it, no collision, like kickers) or `'up'` (upright scenery). `hang: z` draws the piece lifted
  and only catches a rider whose head reaches it (`OB_HANG`). `fx: { kind, dx, dz }` adds a particle
  emitter (`W.emit`, run by `stepEmitters` in `60_render.js`).
- **rails**: spline rails pushed into `C.F.rail` before baking, so grinding, scoring and the bots
  need nothing else. `bar: false` when the prop's own model draws the bar (the world builder then
  skips the `railSegModel` chain).
- Models: x runs along the run when `rot = 0`, y across, z up. Build them with `Vox` inside `def()`
  so `getModel` caches them. Nothing in the props files places anything on a course.
- **roles** tags: `grindable`, `landmark`, `obstacle`, `air`, `shortcut-gate`, `mover`. The bots
  treat `obstacle` without `grindable` (plus `sawmill`) as solid and steer round it (`solidProp`).
  Solid and gate props also mute the meander nearby.

## Adding a prop

1. Build the model(s) with `def('prop_<name>', {...}, () => ...)`; put a `prHazard` band at the base
   if it's a built solid.
2. Add `PROPS.<key>` with pieces, rails, roles, size, token and opts.
3. Register a short token name in `PROP_TOK` in `40_course.js`: `name: [PROPS key, option name]`.
4. Run `node test/props_bake.js` (bakes every prop, checks sizes, voxels, and that `bar: false`
   rails sit on the model) and add it to the strip in `test/props_ride.js`.
5. Render a contact sheet and look at it (see [testing.md](testing.md#screenshots)).

## Catalog

Token = `P<name>[@lat][:opt]`. Roles: G grindable, L landmark, O obstacle, A air, S shortcut gate, M mover.

| Token | PROPS key | What | Roles | `:opt` |
|---|---|---|---|---|
| `Ppylon` | `pylonline` | lattice power line, two grindable cables sagging between pylons | G L A | spans |
| `Pflume` | `flume` | iced wooden water trough on trestles, lip grind | G L | pieces |
| `Ppipe` | `snowpipe` | low snowmaking pipe with a fan gun, box-height grind | G | pieces |
| `Pfence` | `fence` | split-rail fence, wood grind | G L | pieces |
| `Plog` | `deadfall` | fallen trunk with a root plate, wood grind | G O | |
| `Pmill` | `sawmill` | sawmill shed, smokestack, log piles, conveyor down-rail | L G | side |
| `Ptank` | `watertank` | water tower, the water-section landmark | L | |
| `Pweir` | `weir` | concrete dam wall with one iced spillway gap (a forced gate; pair with `D`) | S O L | span |
| `Plift` | `lifttower` | chairlift masts | L | count |
| `Pcat` | `snowcat` | parked snowcat | O | deg |
| `Pfin` | `ridgefin` | two leaning rock slabs with a gap | O L S | gap |
| `Pstand` | `bleachers` | grandstand with crowd, start and finish framing | L | side |
| `Pcave` | `cave` | ice-cave mouth: buttresses, arch hung at 18 | L S O | gap |
| `Pdeck` | `creekdeck` | plank bridge with two low handrail grinds; pair with `D` | G L A | span |
| `Pcrane` | `crane` | tower crane, jib hung at 38 (no collision) | L O | side |
| `Pchev` | `chevron` | chevron boards marking which way a fork breaks (no collision) | L | dir (1 right, −1 left) |
| `Ppump` | `pumphut` | concrete pump hut, water-section marker | L O | |
| `Ppad` | `helipad` | helipad decal, solid heli and radio mast | L | side |
| `Pbridge` | `trussbridge` | truss bridge, deck hung at 30 (only big airs clip it) | L | span |
| `Pstation` | `liftstation` | bullwheel lift station; large solid, keep off the line | L O | |
| `Proad` | `road` | road crossing decal with kerb banks, parked bus off-piste | L O | span |
| `Pcarpet` | `carpet` | magic-carpet tunnel: ramp onto a roof-box grind, ride inside | G L | pieces |
| `Psign` | `trailsign` | trail-sign tree, small solid post | L | |
| `Pcamp` | `snowcamp` | cottage, woodpile, fire ring, knockable snowmen | L O | side |
| `Pgroomer` | `groomer` | **working groomer**, the first mover (below) | A O M | len |

Fourth batch, from Matt's inspiration board (`48_props_inspo.js`; analysis, picks and screens in
[props_inspo.md](props_inspo.md)):

| Token | PROPS key | What | Roles | `:opt` |
|---|---|---|---|---|
| `Pstairs` | `stairset` | stair set down its own roll-over drop: handrails in the cheeks, a down-rail in the middle | G A L | w |
| `Pwall` | `stonewall` | snow-capped stone wall slanting across the run, one gate, cabin with chimney smoke | G O S L | dir |
| `Pwrap` | `wraprail` | big boulder splitting the run (spindrift), teal ice pools, a 400-long gold rail swooping in a C right round it and over a second rock to 20 up | G O L | side |
| `Pfest` | `festival` | ice gate, irregular masts with sagging criss-cross strings of lanterns, pennants and streamers (a ceiling big airs clip), ice sculptures with grind ledges | G L | len |
| `Pover` | `overstand` | raked audience stand cantilevered over the run on teal truss arms and edge legs: three tiers of fans rising from 24, kicker in the open strip, mist cannons, cheering confetti | A L | side |

Fifth batch, the inspiration board's backlog (`48_props_inspo2.js`):

| Token | PROPS key | What | Roles | `:opt` |
|---|---|---|---|---|
| `Ptram` | `tram` | aerial tram over the run: towers just off-piste, stations in the trees, one big red cabin shuttling across with its floor 16 up mid-run (tuck under it or time it), kicker in front | L A T | half |
| `Pyuki` | `yukitsuri` | pine in a rope cone on a mound (stake ring solid, bots go round), two guy ropes up from the snow to its crown: grind up to 24 and fly off; stone lanterns | G O L | |
| `Phoops` | `hooptunnel` | winding tunnel of greenhouse hoops: solid feet, tops catch airs, torn film sifting snow, lemon box rail through it | G L | n |
| `Pfoot` | `footbridge` | humped timber footbridge slanting across, path and lamps on into the trees: ride under the middle, or ollie onto a handrail at its foot and grind over the hump | G L | dir |
| `Plean` | `leandeadfall` | snapped trunk leaning up onto a snag (log up-rail to 21), a trunk across one lane at 15 (tuck under), a log on the snow | G O L | side |
| `Picicle` | `icicles` | rock overhang over one side at 30, ice ledge beside it; icicles shake, drip, drop and shatter on a rhythm | G L T | side |
| `Pwires` | `wires` | crooked village poles off-piste, wires criss-crossing at 24 to 40 (a ceiling: put it over a roller or drop), birds lifting off | L | side |
| `Pburied` | `buriedhouses` | houses snowed in to the eaves: each roof is a kicker with its eaves and lit downhill wall showing, a smoking chimney on one edge (solid) | A O L | side |

Works props for Couloir's Ore Line and Mill Row (`39_props_works.js`): they stand in the run or span over it, so the
room reads at phone zoom.

| Token | Key | What | Roles | Option |
|---|---|---|---|---|
| `Phead` | `headgear` | the shaft headgear straddling the run: four legs in the snow at ±80, crown and sheave wheels overhead at 40, the shaft collar a low solid in the middle (ride either side or ollie it), back-stays and hoist ropes to a winding house | L V O | side (of the winding house, default -1) |
| `Pcarts` | `cartbridge` | ore-cart trestle across the run at 22: a pier in the middle of the run, bents at the edges, three carts shuttling from a portal to the ore bin | L V O | half |
| `Pshed` | `millshed` | red mill shed standing in the run (lit windows, low tin roof, lemon eave trim), long side across the line; barrels carry its collision to its ends | L O | deg (90) |
| `Pgantry` | `gantry` | lemon log gantry: one A-frame leg in the run at the anchor -/+ half, the other past the piste edge, a striped girder at 30 and a trolley swinging a log bundle along it | L V O | half (50) |

Rail material `:belt` (`R...:belt`, `vBeltSeg` in 45_world.js) draws a rail as a conveyor belt: dark belt with lemon
cleats between steel frames, legs under raised stretches. Mill Row's roof line uses it.

Moving crossing lines (the tram, the icicles) live in `W.lifts` with `carsAt` as a pure function of sim
time, plus `L.collide(L, W, r, sp, air)` and `L.botBrake(L, r, sp)` hooks that `50_sim.js` calls. A
PROPS entry with `botAvoid: true` is treated as solid by the bots even though it is grindable.

Props may also define `feats(o, s, lat, F)` (push their own drop) and particle kinds in `PROP_FX`.

Built but unplaced: the Dustline crash pad (`pad` in `30_models.js`).

## Movers

Beat gates and rail riders (`src/48_movers.js`, survey and table in [movers_survey.md](movers_survey.md)):
`Psluice`, `Pdraw`, `Pgeyser`, `Pportc` and the rail item `~run<speed>[:<n>]` (carts on a rail). Each is a `W.lifts`
line whose `carsAt`, `collide` and `botBrake` read sim time only. Leaf gates and portcullises show their state with a
signal strip on the snow, since height doesn't read from above.

The groomer was the first mover. Movers live in `W.movers`; their state is a pure function of
sim time (`moverAt(C, mv, t)`), so they stay deterministic. It shuttles uphill and back down a
stretch `len` long, blade toward the riders coming down, the blade cycling up and down. Hitting the
blade throws you (`collideMovers` in `50_sim.js`): a big launch when it's raised like a kicker lip,
a small pop when it's lowered; the cab behind is solid. The blade is oversized on purpose with a
striped rim and, when lowered, a big lemon arrow pointing downhill.

## Visual language

These colour rules are shared by props, cue paint and terrain. Keep every new thing inside them.

| Colour | Means |
|---|---|
| **Tangerine + ink** hazard band | Solid. You can't ride through it. Every man-made solid prop carries the band round its base (`prHazard`, list at the end of `36_props_more.js`); crevasse lips get a tangerine line and poles |
| **Lemon or cyan** tops | Rideable: rails, boxes, decks, ramps, troughs. These never carry the hazard band |
| **Tangerine side arrows** on the snow | Blocked, go round on the side they point to (`solidGores`, `58_cues.js`). Never point one down the run |
| **Signal red** chevrons and arrows | Air: kicker ramps, big-air run-in arrows, and on a rail the stretch where a tap of jump clears what is ahead (`58_cues.js`) |
| **Blue** streaks, seams, rungs | Banks and pipes: berms, half- and quarter-pipes (`58_cues.js`) |
| **Chevron boards** (violet and lemon) | The gap you're meant to take. The weir has its own |

Natural solids (rocks, trees, ice) keep their natural colours. The wider palette is lemon,
tangerine, hot pink, ice cyan and violet accents over dark steel, plank wood, concrete grey and
snow (`PR_*` constants). Tall props carry a colour band every few slices so they read from straight
overhead, since a sprite stack only shows the footprint and the z slices.

Other rules from Matt: the weir stays a forced gate.
