# Medals: why they stall at bronze (2026-12-13)

Measured with `node test/human.js` (12 runs per course and level, world on). Pars today (`GAME.par`, 90_main.js):
gold = pro bot x 1.04, silver = max(gold x 1.06, clean bot x 1.15), bronze = max(silver x 1.12, clean x 1.4).

| Human model | First Tracks | Glasswing | Couloir |
|---|---|---|---|
| good, knows the lines (pro planner) median / best | 123.9 / 120.0 | 146.2 / 141.6 | 168.6 / 163.9 |
| average, knows the lines | 135.5 / 128.0 | 163.5 / 156.3 | 179.7 / 170.8 |
| decent, knows the lines | 165.5 / 143.6 | 189.4 / 166.9 | 210.0 / 194.5 |
| average, safe line (clean planner) | 154.8 / 148.3 | 173.8 / 169.1 | 190.3 / 183.9 |
| novice, safe line | 235.6 / 204.9 | 234.6 / 212.7 | 242.1 / 232.8 |
| pars today B / S / G | 186.9 / 153.6 / 116.7 | 217.6 / 178.7 / 147.3 | 227.4 / 186.8 / 149.4 |
| pro bot | 112.2 | 141.6 | 143.7 |

Findings:
- Gold is the pro bot plus 4%. The best "good" human never reaches it on First Tracks or Couloir in 12 runs. It is
  near-impossible on two of three courses. Couloir is the worst: humans bail 5-9 times a run there, the pro bot never.
- The human model rides with the bots' planner (perfect knowledge of every line, hazard and boost), so it is kinder
  than a real person. It says silver is an average player's median; Matt, who has played a lot, rarely gets silver.
  So real play loses more than the model does. Race mode (the default) also costs pace in shoulder bumps, which
  human.js does not simulate.

Proposed (anchored on the pro bot, the one time that tracks the line itself):
- Pro line (new, fourth tier, ice ◆) = pro bot time: the old "beat the machine" target, for bragging.
- Gold = pro x 1.15: a good player's best runs; on Couloir it needs a nearly clean run.
- Silver = pro x 1.40: a decent player's best run, an average player's typical one.
- Bronze = pro x 1.75: finish with a fair few bails.
Applied 2026-12-13 (Matt: "let's make it real"). After the change, good human model: gold on most First Tracks and
Glasswing runs, a rare gold on Couloir; average model: silver, the odd gold. Recalibrate against Matt's real times.

Leaderboard and awards mocks: `tools/mockup/leaderboard_mock.js` (renders over the real game; needs the http server
on 8765). Images: project files `leaderboard/`.

## Records (built 2026-12-13)
- `SAVE.runs[id]` in 80_ui.js (`recordRun`): runs finished, five fastest runs (time, mode, place, bails, tricks, date),
  best time of each section, best trick score / biggest trick / longest grind (s) / longest air (s) / biggest combo,
  races and wins. Old saves seed the top five with the existing best run.
- Sections: split gate to split gate, named after the room they start in (`sectionNames`).
- Screens: The level select's name sign (medal badge, best time, time to the next medal) and its dots (one a course, in the
  colour of your medal); Records (`MENU.records(ci)`, tabs per
  course, four medal tiles, best race place, totals), Results (medal tiles, time to the next medal, the section
  where the run lost most against your best). No awards screen and no "#N of M runs" (Matt: players won't like it).
