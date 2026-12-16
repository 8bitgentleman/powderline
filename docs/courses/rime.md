# Rime Temple (lab: `#lab=rime`)

Antarctica-inspired course, built 2026-12-15 from Matt's pick ("Build it as shown", board: project files
`refcourses/board_rime_temple.jpg`; reference vs game: `refcourses/rime_ref_vs_game.jpg`). Matt's note on the
reference: its non-obvious parts are the **snow-covered temple runs** and the **run through an abandoned lab**.
Ideas only: every layout, model and colour is ours.

**Story:** midnight sun over a temple buried in the ice. A polar station dug down into it and was left. You leave
the station, ride the temple, jump into the dig, cross the cavern on the old causeway, cross the flooded sump, get
out through the dead lab and finish down the station's runway. **Motif:** the bronze octagon. **Palette:** Sunlit Lapis (Matt's pick, 2026-12-15, after Lapis read too blue): deep blue stone under warm gold light, peach snow, gold carving, terracotta accents in the temple rooms (`RT_THEMES` in `48_town_rt_0.js`, `#rtpal=<id>` to compare). **Light:** `tod 'day'`,
each room has its own amb (peach midnight sun outside; dark blue cavern with warm work lamps; cold lab).

| # | Room (file) | Rule | What changes how you ride |
|---|---|---|---|
| 1 | Shelf Start (`48_town_rt_shelf.js`) | route | pressure ridge: narrow fast bare-ice crest between solid ice blocks, rollers, a mid bail-out gap; or the flat through station clutter and a fuel-line rail |
| 2 | Temple Steps (`48_town_rt_steps.js`) | levels | four snowed-in terraces (D roll-overs): huck the steps or carve the side ramps; gold handrails curl inward |
| 3 | Pillar Hall (`48_town_rt_hall.js`) | jib | rows of columns, toppled columns as chained rails down the nave, kickers in the aisles |
| 4 | Temple Drop (`48_town_rt_drop.js`) | commit | the altar platform ends at a 60 cliff with a K3 on the lip, or the slow stairways behind cheek walls |
| 5 | Hollow Causeway (`48_town_rt_cave.js`) | levels + route | stone causeway over the void (fast, falls off) vs the column floor (slow, safe), switching sides halfway |
| 6 | Sump Pool (`48_town_rt_sump.js`) | surface | braid: holed sheet ice / pump-pipe rails / powder lanes; hole rows leave a swinging path |
| 7 | Dead Lab (`48_town_rt_lab.js`) | architecture | split dome gap, tile hall partition walls with doorways and bench rails, greenhouse bed rails (three lanes), walled corridor with a pipe rail |
| 8 | Runway (`48_town_rt_run.js`) | finish | container chicanes and a roof rail; the hangar hook with the course's one **Corner Cut** (`K3 A840` straight over the hangar roof: a plain pop at 250-360 u/s makes it, no pop falls short up to ~330; the deck sits where a plain pop lands, since a landing on the run short of the deck is a miss (PR 35)); runway, cargo plane, octagon finish arch |

Shared models and helpers: `48_town_rt_0.js`. Course glue: `49_lab_rime.js` (rooms in a row, a checkpoint at each
door, no links).

**Engine hooks added for it** (shared files):
- `47_rooms.js` room `botPath(ds, look, rider)`: a room can steer bots through solids they can't see (room objs);
  it overrides the pro rail plan (`51_bots.js`). Used by Dead Lab (doorways) and Runway (container yard).
- `61_depth.js` / `40_course.js`: room `deck: 'stone'` draws Y-bridges as stone decks on piers with gold rails;
  `holeTrees: false` keeps trees out of canyon floors.

**Checks (2026-12-15):** `node test/rime.js` (corner cut made with a plain pop at 280 and 330 u/s, missed without;
bots finish). `pl line --course rime`: pro 109.5 s, 0 bails, every room CLEAR; clean bot 147.5 s, 2 bails (a hall pillar, a greenhouse bed). Each room alone: `#lab=town_rt_<room>`.

**Gotchas:** inside a town piece's ev, `scriptSeq` doesn't count an arc's length, and an arc's number is its
**radius** (`r70:220` is 269 long). Use `M` meander inside pieces; Runway's hook is one ev string (s40 r50:180 s160 l100:180 s160 r50:180) and everything
after it is written at `ds - RTR_HOOK`.

**Set pieces added 2026-12-15 (Matt: more inventive temple):** fallen colossi in the hall aisles (`U…:giant`, ride up and off the head), floor that gives way as you arrive (`rtCaveIn`: D drop + slabs with `fall`, 62_fx), altar ziggurat at the Temple Drop cliff and a shrine in the colonnade (`U…:zig`).

**Open:** Matt to ride it; not on the course list (ask first); no medal times or rivals routes checked yet.

## Long rails (Matt's rail rule, after PR 34)

No rail over ~2 s without something happening. Causeway balustrades (1228 long) carry `bridgeItems` (a room key read by
`bridgeRails` in 40_course.js): tokens, bars and a gap every ~250, staggered between the two edges so a transfer pays.
Sump pipes R900/R1000, the greenhouse bed rails (bars and tokens alternate within each pair of rails, 16 apart) and the
corridor pipe carry `~` items. Pro 110.4 s, 0 bails. Sheet: project files rime/rail_items.jpg.

## On the course list (v0.56.0, 2026-12-16)

Matt promoted it: id `rime`, pushed to COURSES in 49_lab_rime.js (`#lab=rime` still works). Bots and rivals: the steps
and the greenhouse beds give room.botSolids (`rtBotSolids`), so rivals steer round lanterns, cheeks, pillars and beds
(falls ~11 -> ~2.5 a run in `node test/rivals.js 6`); the lab hall's posts are left out (they broke the pro's doorway
line). Cave botPath (pro only) lines the pro up on the causeway's inner side before each half: at ~500 u/s it otherwise
ollied for the outer rail into the void. Pro 110.5 s / 0 bails, clean 140.5 s / 1.
