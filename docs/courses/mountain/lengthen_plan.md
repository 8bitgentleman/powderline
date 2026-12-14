# Pocket Peak: lengthen the run (plan, 2026-12-14)

Matt (2026-12-14): "extend the course so it's as long or longer than the others". Today Pocket Peak is 16,144 units
to the line and 43 s for the pro bot; the others are 37,032 / 51,896 / 52,340 units and 105 / 129 / 133 s.
It also runs hot: a beat every 1.3 s against 2.5-3 s on the others (docs/beat_findings.md wants a median gap of 2-3 s).

Target: about 50,000 units, about 120 s for the pro bot, as long as Glasswing and Couloir.

## Two parts

**1. Stretch the seven rooms about 1.5x** (16.6k to about 25k units, about 62 s). Each room gets its features
spaced out to the pacing rule, by hand, not by multiplying every ds: lengths inside tokens (slots `Y600`, gorge walls
`G660`, bends `b22l45:520`) don't scale with the spacing, so each room is re-laid so walls still run the length of a
room and bends still turn the run. The plaza is `plazaBeats` (PLAZA_LEN 2840) and stretches on its own.
Kept as they are: the summit chutes, the trestle and BIG AIR over the break (the faster speed just got that tuned),
the canyon pit rail, the slalom gates, the finish corral.

**2. Three new rooms** (about 8,000 units each, about 20 s each). Each one differs from its neighbours in ground,
edge, width and kit (docs/course_method.md), and keeps the story: noon at the summit, dusk at the gate.

| # | Room | Goes | Ground / edge / width | Job | Moment |
|---|---|---|---|---|---|
| A | **Cornice Ridge** | after the summit, before the gorge | wind-packed sastrugi, cornice ledge falling away on the left (`E`), wind lips; a neck (~180) that opens to a shelf | build | **The cornice drop**: the ridge ends in a drop into the gorge |
| B | **Mid Station** | after the canyon, before the gully | road and corduroy; a curved, two-level village round the valley gondola's hub station; rooftop line; ride under the cabins | payoff | **Under the gondola**: the run passes beneath the hub as cabins swing round |
| C | **Larch Glades** | after the slalom, before the finish | soft powder, tree islands that split the run into lanes, a frozen creek crossed on log bridges; low gold dusk light | release, then build | **Creek crossing**: three log bridges, pick one |

Run order after: summit, **Cornice Ridge**, gorge, plaza, canyon, **Mid Station**, gully, slalom, **Larch Glades**, finish.

## Checks after building

Every lane in `test/mountain.js` (and new lanes per new room), bots on every course, rivals (distinct lines, bails),
respawn, test/human.js medals, `pl line`, beat strip (`tools/beat-ours.js`), course map. Images for Matt: the new
map, each new room as a mock and then mock vs game side by side at the same intensity.
