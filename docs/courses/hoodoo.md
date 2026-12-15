# Hoodoo

**High noon in red-rock country.** Out of the pines, over a sandstone cliff band, down three braided glades, round a
frozen creek town, through a turquoise ice slot, between hoodoo fins, into a rock amphitheatre. The fifth course
(`id: 'hoodoo'`, Advanced, day). Ideas only from one reference course's beat strip and top map (room order, pacing, where it
branches, the seven shortcuts); every layout, model and name is our own. Board: project files `refcourses/board_hoodoo.jpg`;
ours beside it: `hoodoo/board_ref_vs_game.png`, `hoodoo/rider_view.png`.

Palette: red sandstone in strata (`HD.red/pale/deep`, white rim rock), turquoise ice (`HD.tq`), ponderosa green, white snow
with a little blue in the dips (no sandy warmth).

## Files

| File | What |
|---|---|
| `src/48_hoodoo_0_kit.js` | `hoodooRoom` registry, `hoodooSeq` (bends and straights inside tokens count), `hoodooLab`, `hoodooBotSolids`, ground paint (`hdRockShow`: sandstone ledges cropping out of the snow, `hdNoon`), shared models: `hd_hoodoo0..3`, `hd_fin0..2`, `hd_fintall`, `hd_bluff0..2`, `hd_boulder0..2`, `hd_ponderosa0..1` |
| `src/48_hoodoo_<n>_<id>.js` | one room each, with its own models (`hd_<id>_*`) |
| `src/48_hoodoo_9_course.js` | `HOODOO_COURSE`: every room in file order. Pushed onto `COURSES` in `49_lab.js` after Pocket Peak |
| `test/hoodoo.js` | room order, braid lanes, the slot corner cut (plain and tuck miss, tuck+pop and boost make it), both bots finish every room and the course |

Each room rides alone at `#lab=hoodoo_<id>`; `node tools/pl.js shoot lab:hoodoo_<id> --room <id>`.

## Rooms

| # | Room (`id`, len) | Rule | What changes how you ride |
|---|---|---|---|
| 0 | Ponderosa Rim (`rim`, 4200) | route | start under tall pines; a stand splits the run: fallen-log rail left, two kickers right; the rim opens with the first bluffs |
| 1 | Cliff Band (`band`, 4600) | commit | two sandstone fins split three chutes 700 before the lip: low = ride-around ramp + rails, mid = K2 off a 56 cliff, high = timber K3 long launch over three hoodoos (land long) |
| 2 | Glade Braid (`glade`, 9800) | route + surface | two pine stands, three lanes of ice (rails) / pack (kickers) / powder (lips, pillow mounds); surfaces swap at each clearing; a secret cat track out left in stand B |
| 3 | Creek Town (`creek`, 9000) | surface | glare-ice creek (fast, slides at the four bends, three frozen falls = partial drops) or the street (grip, porch rails), split by a row of red-stone cabins with four alleys |
| 4 | Turquoise Slot (`slot`, 6400) | commit | ice walls; the **Corner Cut** (`K3 A1164:220`, made with a pop) flies straight over the slot snaking round three buttresses; then g0.46 glare ice and a K3 over an ice gap, or the snow bridge on the right |
| 5 | Hoodoo Fins (`fins`, 7000) | route + jib | fin tops are rails (z 21, over `hd_fin0`); five rows of hoodoo gates in powder (takes the slot's speed off); a fin across the run: fly it off the K2 or take one of two gaps |
| 6 | Rock Amphitheatre (`amph`, 5600) | levels | nine tiers of stone seats (D9 partial drops) to pop for a chain of airs, or carve the banked wall (Q) round them; finish on the stage floor, the stage as backdrop past the corral |

The seven shortcuts (the reference's count): band high ledge, glade ice lane, glade secret cat track, creek bed, slot corner
cut, slot snow bridge (the safe way), fin-top rails.

## Bots and rivals

Solid room objs are invisible to the bots' line unless listed, so the kit fills `room.botSolids` (51_bots.js reads it) from
every obj with a collider of 5 or more. Options on an obj: `ride` (a rail runs along its top: a bot heading for a rail may
ride over it), `br` (the radius bots keep), `near` (rows of slalom pillars: only the next row counts), `nobot`.
Numbers (v0.48.0): pro 116.8 s, 0 bails; clean 141 s. Rivals 0.2 to 1.5 bails a run (the others: 0.3 to 2.2); hotspots
are the hoodoo gates and the cross fin, both meant to be hard.

## Open

- Not ridden by hand. Medal times are the bots' (`tools/pars.js`).
- The fins seen end-on read as a chain of blocks at a distance; the cross fin (seen side-on) reads best.
- Pick a run now has five cards: four across and one on its own row on a desktop.
