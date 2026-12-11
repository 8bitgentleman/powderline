# Beat-strip findings (pacing reference only — no layouts copied)

Source: the user's `SSX_Course_Beat_Strips/beat_strips.json` — 10 trick-snowboard courses + 7 snowmobile courses. No On Tour / SSX3 data exists. Durations assume the file's 47 u/s.

## Snowboard courses (10)
- Race courses run 170–350 s at 18–25° mean grade; showcase courses are short/shallow (≈60 s, 13°) or steep/open freeride (30°).
- Beat gaps: median 1.2–2.7 s, p90 3–7 s. Nearly every course has one 8–12 s rest, usually right after a big air or late (71–97%) before the finale.
- Density does **not** build; it's flat or front-loaded (8/10). Escalation is via **airtime**: longest air either in the first 3% (big opener) or at 75–95% (climax).
- Big airs (≥1.5 s) every 15–25 s, in pairs/trios 3–8% of the run apart.
- Rails: 3–6 clusters/min, spacing 8–13 s. Two styles: **fields** of 6–50 parallel/braided pieces, or **pairs**. Grinds 0.5–4 s, occasional 10–16 s long grind.
- Berms 0.75–2 per 10 s, 15–30% off-camber, bank 15–40°, chained into chicanes of 3–6. Some banks 68–89° act as halfpipe/tube.
- Shortcuts: ~1 per 50–60 s, between 15–70% of the run, often 2–3 branches fanning from one node; branches 0.6–1.05× main length, saving 0–12 s; swing 60–700 u off line.
- Width ↔ archetype: narrow corridors = dense rails, few rests (trick/urban); wide open mountain = few rails, long airs, more forks, 10 s rests (freeride/alpine).
- Sections 25–75 s, each with one dominant theme (rails / air / berms).

## Snowmobile courses (7)
- 2 beats/10 s, median gap 3–5 s; a 38–50 s featureless stretch is the clear failure case.
- Berms ≈ every 20 s, 2–3.5 s long, bank 16–23°, ≤10% off-camber; flat courses use more and sharper turns.
- Rollers/whoops are the most common feature (0.6–1.5 /10 s), clustered to fill flats.
- Forks every 30–60 s, branches 10–40 s, mostly ±1.5 s; at most one real 4–5 s saver with risk.
- Variety = theme + surface + profile shape (front-loaded / stepped / finale-drop) + dominant feature + zone granularity (7–18 zones of 10–25 s).
- Don't transfer flats/climbs to a board: keep grade ≥10° for ~70% of run, fill unavoidable flats with pumpable rollers.

## Setpiece catalog (generic)
Start bowl → funnel; finish arena with final jump/rail; halfpipe/quarterpipe trench; braided tube rails in bundles; ice/tube tunnels; ring/dome corridor with overhead girders; bridges/gantries over gaps; inflatables/bumpers/ring gates; highway slabs with crossing rails; rock chutes + cliff drops; tree glades; frozen river channel; serpentine berm chicanes; off-camber traverses; roller fields; wide split forks; boost chevrons before jumps; surface zones (ice, powder).

## Rules for Powderline
1. Median beat gap 2–3 s, p90 5–9 s, about 3 beats per 10 s (expert up to ~3.7); two or three 7–12 s rests per course, after a big air or rail field. (Loosened 2026-12-11 after the full comparison in [beat_analysis.md](beat_analysis.md): the old p90 ≤ 6 s was denser than both games.)
2. Big air every 15–25 s in pairs/trios; longest air as opener or at 75–95%.
3. Rail clusters 3–6/min, 8–13 s apart, each 3–8 braided lines over 1–6 s; one long rail line (6–10 s, pieces < 2 s apart) per course, Tricky-style.
4. Berms 1.0–1.5 /10 s in chicanes of 3–6, ~20% off-camber.
5. Shortcut per 50–60 s, 15–75% of run, at least one 2–3-way fork; some save nothing.
6. Don't raise density at the end — taper ~20% in the last third, escalate airtime instead.
7. Match archetype to width; sections 25–75 s, one dominant theme each.
8. Grade ≥10° for ~70% of the run; flats get rollers.

## Course-by-course pass (2026-12-11): what the first read missed

Source now `tricky_mods/authoring/tools/beat/beat_strip.md`: 15 On Tour + 10 Tricky board courses + 7 snowmobile. Parsed per course (sections, events, rests, shortcuts). Rollers aren't listed per event, so "rests" below are stretches with no jump, rail or berm.

1. **Forks are the norm, and they differ by game.** On Tour has 9–32 branches per course, most starting at 0% (the start gate already forks), and most branches are *longer* than the main line (1.1–1.5×): trick lines, not savers. Tricky has 1–8, between 5% and 70% of the run, *shorter* (0.6–0.95×): real savers. The beginner course (Garibaldi) has the most and widest forks; hard ones fewer but bigger savers.
2. **Long grind runs are common.** Tricky courses have 3–11 rail runs over 6 s (pieces less than 2 s apart), often one in the start arena (2–12% in: Snowdream 27 s, Elysium 33 s, Garibaldi 39 s). The old "≤1 long grind" rule was too tight. On Tour has 0–4.
3. **Arena zones recur.** Tricky alternates event-arena zones (stands, crowd, kickers + rails, 6–28 s) with natural zones (30–57 s), so a crowd beat comes every 40–60 s, not just at start and finish.
4. **Berm chains grow with difficulty and come late.** Chains of 3–8 (Alaska 8, Elysium's 7-berm corkscrew at 90%, Aloha 6; Snowdream's S-bend gully at 68%). Off-camber share is 0–17% on easy courses and 30–45% on hard ones. Steep On Tour courses (30°+) hardly use berms; flatter Tricky ones use 0.8–2 per 10 s.
5. **Rests shrink with difficulty.** Garibaldi has five 7–17 s rests; Aloha has none. On Tour rests fall right after the biggest air (25%→30%, 48%→59%, 10%→16%); Tricky's fall late (67–97%).
6. **Opener:** first event within about 1 s in nearly every course. Biggest air is either an opener (1–16%) or the finale (84–96%), never the middle.
7. **Flats are bridged:** 50–100% of a Tricky flat is covered by rail or air, often a kicker on a short rise.
8. **Density** is flat or front-loaded on long courses; only freeride (Untracked) builds.

### What changed in Powderline
- First Tracks: a ~4 s opener rail garden (three snowpipes + a box); a wide two-lane fork at ~40% (fences left, kickers and inflatables right) marked with chevrons; a short rolling breather after it (beginner gets the rest); a mid-run arena (stands, crowd, box rail, kicker).
- Glasswing: an early rails-vs-kickers fork at ~20% with chevrons (now two forks); a 4-berm serpentine with one off-camber turn; a mid-run arena at the rail-field checkpoint.
- Couloir: an early fork at ~12%; a 5-berm serpentine with two off-camber turns before the finale; the last third thinned (two rails, a fin, a kicker and an inflatable out).
- `test/bots.js`: berm and off-camber entries now count as beats (the strips count them); a `shape:` line prints rests ≥ 6 s and longest airs as % of the run plus beats per quarter; `BEATS=1` prints every beat time.

## Terrain pass (2026-12-11): what the renders and strips show

- **Gaps over holes are On Tour's signature.** 50–70% of its jumps cross a hole (crevasse, gap in the ground); gaps run 13–400 u, with 0–3 big ones (100 u and up) per course, at the opener (2–25%) or late (64–90%). On The Rocks' render shows a jagged crack across an open bowl, slots beside the line and ladders bridging crevasses. Tricky lists none.
- **Braided channels and side runs:** On The Rocks forks into 2–3 snow ribbons between rock spines from the start gate; Alaska's gorge zig-zags with a side channel running off the line.
- **Tight switchbacks:** Elysium's cliffside S-bends, Alaska's zig-zag gorge, Snowdream's S-bend gully.
- **Secret lines:** 1–5 branches per course run 40–420 u off the line (often lower), mostly 1.2–3× longer: scenic or trick routes hidden from the main line.

Built: `X` crevasses (jump or bail, snow bridges by splitting one into two), `K4` mega kicker, `S` secret lanes behind a tree screen (+2,500 and hype the first time; bots ignore them), hairpin switchbacks made from tight banked turns. Placed: First Tracks a bridged crevasse and a left secret lane; Glasswing two cracks on the ice (one a kicker gap), a left secret lane, four hairpins, a K4 over a crevasse in the finale; Couloir a right secret lane with two rails, three hairpins, a skewed crack with a narrow bridge, a K4 over a crevasse and an 80-high cliff in the finale. `node test/terrain.js` checks bots clear every crack and a rider can ride each lane.
