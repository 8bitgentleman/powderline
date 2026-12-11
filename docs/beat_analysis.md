# Beat analysis: our courses vs On Tour and Tricky (2026-12-11)

Numbers come from `node tools/beat-ours.js` (pro bot, table in [beat_ours.md](beat_ours.md)) against the
reference digest (15 On Tour and 10 Tricky board courses). Reference cells are median [p10-p90].
This page is the write-up; `beat_ours.md` is regenerated and will drift from it after course edits.

**How to read it.** A beat is the start of a jump feature (kicker, drop, crevasse), a rail run
(pieces < 2 s apart merged) or a berm. The bot's ollies off rail ends and roller pops are not counted,
because the reference survey lists neither. Reference times are estimates at 47 u/s; ours are measured.
A human is slower than the pro bot, but the clean bot (15–20% slower) gives nearly the same density
(3.6–3.9 beats per 10 s), so the gap below is real and not a speed artefact.

| | First Tracks | Glasswing | Couloir | On Tour | Tricky |
|---|---:|---:|---:|---:|---:|
| Beats per 10 s | 4.3 | 3.5 | 3.9 | 2.4 [1.5-3.3] | 2.7 [1.8-3.3] |
| Beat gap p90 (s) | 4.2 | 4.6 | 3.8 | 9.7 [5.7-18.9] | 7.9 [6.4-13.1] |
| Longest quiet (s) | 8.8 | 11.4 | 10.9 | 22.7 [12.7-30.2] | 13.4 [10.9-25.4] |
| Rests ≥ 7 s | 1 | 2 | 2 | 4 [2-6] | 9 [3-19] |
| Rail runs per minute | 9.1 | 5.5 | 6.9 | 5.1 [3.3-6.6] | 3.7 [3-5.9] |
| Rail runs over 6 s | 0 | 1 | 0 | 1 [0-3] | 8 [1-11] |
| Berms per 10 s | 0.8 | 1.0 | 1.4 | 0.3 [0.1-0.4] | 1.3 [0.7-2] |
| Shortcuts per minute | 1.7 | 1.8 | 1.8 | 7.9 [4.1-11.4] | 1.2 [0.2-1.6] |
| Turning (deg per 10 s) | 79 | 140 | 141 | 108 [78-127] | 214 [186-352] |
| Biggest air (% of run) | 96 | 95 | 93 | 48 [2-86] | 50 [3-96] |

## What matches

- **Median gap** (1.9–2.3 s) sits inside On Tour's range: moment-to-moment rhythm is right.
- **Berms** are Tricky-like (0.8–1.4 per 10 s, chains of 3–5). Good for the carving identity.
- **Last quarter** carries 15–33% of the beats, the same spread as both games.
- **Turning** on Glasswing and Couloir (140) sits between On Tour and Tricky.

## What doesn't

1. **Too dense overall.** 3.5–4.3 beats per 10 s is above the p90 of *both* games (3.3). The median
   gap is fine; the problem is the tail: our p90 gap is ~4 s against 8–10 s. We never let the
   rider breathe.
2. **Too few rests.** One or two 7 s+ rests per course against On Tour's 4 (in ~115 s) and Tricky's 9.
   Our longest quiet is 9–11 s; theirs is 13–23 s.
3. **Our own pacing rule is too tight.** beat_findings rule 1 says p90 ≤ 6 s. The full digest says
   p90 is 8–10 s. The tests enforce the tighter rule, which is pushing the courses toward density.
4. **Rails are short and many.** First Tracks has 9 rail runs per minute (above both games' p90) and
   none longer than 6 s. Tricky's signature is long lines: a median of 8 rail runs over 6 s per course.
5. **The biggest air is always the finale** (93–96% of the run). Both games put it anywhere,
   median halfway down, often right before a rest.
6. **Shortcuts** (1.7–1.8 per minute) are Tricky-level. On Tour's 7.9 counts many short parallel
   branches; we have none of those.
7. **First Tracks turns least** (79, On Tour's p10). Fine for a beginner run, but it's the one course
   that still reads straight.

## Recommendations (pick which to act on; nothing changed yet)

- **A. Thin and rest.** Cut ~20% of beats and add two or three 8–12 s rests per course: open, meandering
  snow with scenery, right after a big air or rail field (the On Tour pattern). Target ~3 beats per 10 s,
  p90 gap 6–9 s. Biggest lever; changes feel the most.
- **B. Retune the rule and tests.** Change beat_findings rule 1 to "median 1.5–2.5 s, p90 6–9 s, a 7 s+
  rest every ~30–40 s" and update the `test/bots.js` pass criteria to match. Needed if we do A.
- **C. Fewer, longer rails.** Merge each course's short rail clusters into one 6–10 s line (a Tricky-style
  rail run), mostly on First Tracks. Lowers density too.
- **D. Mid-course showpiece.** Move one K3/K4 big air into the middle third of each course, followed by a
  rest, and keep the finale.
- **E. Side lines.** Add one or two short (2–4 s) parallel branches per course, cheap tree-island forks,
  to lean toward On Tour's shortcut density.
- **F. More turning on First Tracks.** Raise its meander toward ~100 deg per 10 s.

My pick: **A + B + D**, then C on First Tracks. E and F are optional polish.

## Applied (Matt chose all of A–F, 2026-12-11)

| | First Tracks | Glasswing | Couloir |
|---|---:|---:|---:|
| Beats per 10 s | 4.3 → 3.2 | 3.5 → 3.3 | 3.9 → 3.7 |
| Beat gap p90 (s) | 4.2 → 6.9 | 4.6 → 4.8 | 3.8 → 5.6 |
| Rests ≥ 7 s | 1 → 2 | 2 → 3 | 2 → 2 |
| Rail runs per minute | 9.1 → 6.6 | 5.5 → 5.7 | 6.9 → 5.8 |
| Rail runs over 6 s | 0 → 1 | 1 → 0 | 0 → 0 |
| Shortcuts per minute | 1.7 → 2.0 | 1.8 → 2.3 | 1.8 → 2.2 |
| Turning (deg per 10 s) | 79 → 113 | 140 → 123 | 141 → 147 |
| Big airs (% of run) | 96/86/78 → 97/41/94 | 95/91/2 → 95/91/50 | 93/96/20 → 94/39/29 |

Pro times are now 91 / 105 / 134 s, because the rests add length.

- **A, thin and rest:** cut about 25 features: pipes, logs, inflatables, and duplicate kickers and rails in forks and arenas. Open snow went in their place.
- **B:** beat_findings rule 1 and rule 3, testing.md and the bots.js comment were updated.
- **C, long rail:** First Tracks opens with one braided box line of three 700 u rails, about 7 s. It replaces three snowpipes and a box.
- **D, mid-course air:**
  - First Tracks: K2 → K3 at the end of the fork, followed by a rest.
  - Glasswing: K1 → K3 after the fence/flume fork.
  - Couloir: K3 → K4 in the three-way split.
  - The finale is still the single biggest air, so "biggest air" stays at 93–97%. The second or third air now lands at 39–50%.
- **E, side lines:** each course has a short island split (`i1100@±40:28`) inside a rest. The narrow lane carries a low box rail (`R650@±112^b`) as its reward. The pro bot takes it on all three courses.
- **F:** First Tracks meander raised from `M8:1600` to `M12:1300`, plus two turns in the late rest.
- **Bot fixes this needed (50_sim.js):**
  - Island side choice counts a rail placed exactly at the island's start.
  - While the bot is still beside an island, it won't plan a rail on the far side past the island's end.
  - Prop gates (ridgefin, weir) are lined up from further out.
