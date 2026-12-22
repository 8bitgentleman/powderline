# Terrain and surfaces

The run is a centre line with a cross-section at every sample. Shape comes from the DSL tokens
(see [course-dsl.md](course-dsl.md)); `bakeTerrain` in `src/40_course.js` turns them into per-sample
data, and `terrainAt`/`groundAt` answer "how high is the snow here and which way does it slope".
The sim uses `groundAt` for gravity, launches and landings; the renderer uses it to lift the
painted ground, shadows, ghost, particles and floodlights.

## Surfaces

`SURF` in `40_course.js`. Set with `t:pack`, `t:pow`, `t:ice` in a script.

| Surface | grip | drag | Feel and sound |
|---|---|---|---|
| `pack` (packed) | 1.0 | 0 | the default groomer |
| `pow` (powder) | 1.15 | 34 | slower, grippier, soft trough grooves, big landing puffs |
| `ice` | 0.42 | −6 | fast and slidey, scratch grooves, landing chips |
| `deep` | 1.2 | 150 | off-piste snow past hw+24; heavy drag. Not settable in a script |

Audio voices the board per surface (`AU_SURF` in `70_audio.js`). Surface changes blend on the snow
in ragged patches (`cueSurface` in `58_cues.js`).

**Braids** (`t<len>:<surf>@lat0,lat1`, v0.47.0): lanes of their own surface side by side. `surfAt(C, s, lat, i)` in
`40_course.js` is the one lookup (sim in `stepRider`, paint in `cueSurface`). Inside a braid the lanes are painted
louder than a whole-run surface (`cueLane`: ice glare and scratches, powder pillows) so they read apart on a phone.
Try it on `index.html#lab=edges`.

## Shapes

- **Grade** (`g`) is the fall line's steepness; it drives speed. Keep it ≥ 0.10 for most of a run.
- **Banks** (`bl`/`br`, `b<deg>l`): a real cross-slope with lateral gravity. Negative bank = off-camber.
- **Half-pipe `H`, quarter-pipe `Q`, V-chute `V`**: cross-section profiles over a length. Pipe lips
  launch you; carving in a pipe counts as no beat in the bot's pacing check.
- **Drops `D`**: the run falls away (cliff, or roll-over with a length). Ground before it is lifted
  gently. Overpass decks reuse drops (a held top). A partial cliff (`D40@-200,15`) drops only across its span; the rest rolls down a
  ride-around ramp baked into `C.gz`, and `dropX` (in `40_course.js`) takes the cliff span down from
  it. `terrainSL` and `groundAt` both add `dropX`, so the sim, bots and painter all see it.
- **Rollers `o`**: bumps across the piste, the filler for flats.
- **Meander `M`**: the heading sways slowly so straights wander; turning per 10 s is now
  roughly 75/125/126° on the three courses.
- **Off-piste**: `C.dk` holds the raised snow just off each edge, so off-piste snow tapers instead
  of stepping. Rock outcrops are painted off-piste, except where `C.dk` is nonzero (a lift seam at
  chunk edges would show).

## Overpasses (self-crossings)

The centre line may cross itself (a 360° spiral). `findCrossings` in `40_course.js` runs after the
walk and finds every crossing between stretches at least 1200 units apart (it throws under 30°).
For each it records `C.over` `{ sU, sL, sU0..sU1 (deck along the upper run), sL0..sL1 (lower run under it) }`
and adds a bridge to `F.drop`: the earlier (upper) stretch ramps up `BRIDGE_H` = 36 over 360 units,
holds across the deck, then rolls back down over 324 (a drop with a held top, `d.H`, and lead `d.R`).
The later (lower) stretch is untouched and passes underneath.

- **Lookups:** the rider's `locate` is windowed by sample index, so it never jumps stretch. The
  grid lookup `locateAny` (painting, scenery, `terrainAt`) prefers the deck wherever a point is within
  `hw + BRIDGE_PAD` of the upper stretch, and the lower run beside the deck over the upper stretch's
  off-piste. `deckAt(C, s)` / `underAt(C, s)` answer "on a deck" / "under one".
- **Sim:** `bridgeRail` (50_sim) holds riders on the deck inside the parapets (push back, outward
  speed gone, a knock sound past 80).
- **Render:** `drawOverpasses` (60_render) draws the concrete side walls and the tangerine/ink
  parapets after the sprites, and while the player or ghost is under a deck it redraws the deck's
  chunks clipped to the deck, so the rider below shows only through the faint see-through pass.
- **Not done:** no shadow under the deck; nothing stops a rider jumping into the deck from below
  (don't put a kicker under one).

## Crevasses (`X`)

- `crackAt(C, s, lat)` in `40_course.js`. Landing in or riding into a crack bails "CREVASSE" and
  respawns past it. Bots jump cracks they drift toward.
- **Look per course**: `def.crack: 'rock'` gives a rock ravine (Neon Couloir); otherwise an ice
  wall. `CRACK_LOOK` in `60_render.js` overrides it for every course: 0 flat, 1 ice wall, 2 rock
  ravine, 3 ice + hazard marks, 4 glowing ice. All but 0 get the tangerine hazard line and lip poles
  at the near edge (Matt's pick).
- Two `X` with a gap between them leave a snow bridge.

## Canyons, ledges, tors and gorge walls (`Y`, `E`, `T`, `G`)

`src/61_depth.js`. Ground chunks paint holes transparent; `drawDepth` draws under them a floor that sits lower **and**
closer to the vanishing point (`DEPTH.drop`, `camH`), so it slides with parallax; walls facing the camera get strata,
snow ledges and a snow-capped lip. Bridges (`bridgeRails` in 40_course) get trestles and rope rails. Reliefs (`T`, `G`)
are footprints extruded by `zLift`, back-face culled, sorted with sprites (ids <= -20000), with cast shadows and
spindrift plumes (`reliefPlume`; white over a blue-grey veil). Collisions: `holeAt`, `ledgeAt`, `torAt`, `gorgeAt`
in 40_course; `ledgeBail` and `reliefHit` in 50_sim. Try them on `index.html#lab=terrain`; check with
`node test/lab.js`. Analysis of the inspiration images: [inspo_terrain.md](inspo_terrain.md).

## Secret lanes (`S`)

`secretAt(C, s, lat)`. A groomed side track behind a tree screen; it starts and ends overlapping
the piste edge so it peels off and merges back. Riding in it counts as on the run (no deep-snow
drag, no off-course timer). Finding one scores 2500 once (event `secret`). Left off the minimap on
purpose. The bots stay on the main line.

## Out of bounds

| Distance past the centre line | What happens |
|---|---|
| > hw+24 | deep snow (heavy drag) |
| > hw+60 for more than `OOB_T` = 2.5 s (ground or air) | bail "OFF COURSE", respawn at the last clean spot |
| > hw+420 on the ground | bail at once |

## Painted cues

`src/58_cues.js` paints readability marks into the ground chunks (`cueOverlay`, called from
`paintChunk` in `60_render.js`; kicker chevrons via `cueKicker` from `vKicker` in `30_models.js`).
`CUE.on` toggles it all.

| Cue | Colour | Where |
|---|---|---|
| Kicker chevrons | signal red (`CUE_RED`) | on the ramp, pointing off the lip; K3+ get a bold stack |
| Big-air run-in arrows | signal red | three arrows on the snow before every K3/K4 |
| Berm streaks | blue (`CUE_BLUE`) | dashed lines along the bank that follow the curve |
| Pipe marks | blue / deep blue | floor seam, rungs up the walls, up-chevrons |
| Side arrows | tangerine triangles, ink edge, pale rim, over a hazard bar | "blocked, go round": on the snow for up to 200 units in front of a solid thing standing in the run after a clear stretch, pointing at the side or sides with a clear lane (`solidGores`, worked out in `buildWorld`; painted last, over the room's floor; a soft light over each at night, `goreLights`). Matt picked them on 2026-12-22 over stripes, which read as a runway to ride down |
| Hop marks | air arrows, then hazard bands, on the rail | where a tap of jump clears the bar, gap or cart ahead at your speed, then where it is too late (`hopMarks`, `drawHopMarks`; `node test/marks.js` taps on them on every rail) |
| Lip boards | white tiles, cyan chevrons, lemon edge | painted along steep lips you can launch off (berms ≥ ~27°, Q pipes) |
| Surface blends | snow tints | ragged pack/powder/ice patches |
| Off-piste rock | grey | wind-scoured outcrops and drop faces |

Lesson learned: 3D lip-board props were tried and dropped. Objects lift screen-up but raised
ground lifts along the course, so props on high lips float off the wall in turns. Paint instead.

## Interaction FX

`src/62_fx.js`, render only (the sim reports `r.surf`, `r.slip`, `r.air`, `r.rail`, `W.knocked`).
`FXD.on` toggles it.

- Grooves cut into the painted snow by depth: ice scratches, packed twin edge lines, powder trough,
  deep trench; carving cuts harder.
- Rooster tail behind the board, scaled by speed and depth (ice throws chips).
- Rails: metal sparks, wood splinters; about a third of metal rails are snow-capped (`fxRailMat`)
  and shed snow when ground.
- Powder landings blow up a cloud, ice landings scatter chips, knocked props puff.
- White puffs vanish on white snow: pair each with a blue-grey ground puff.
