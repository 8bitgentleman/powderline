# First Tracks — design doc

Plan: [first.plan.json](first.plan.json) · sketch: [first.svg](first.svg) (`node tools/course-sketch.js first`) ·
method: [../course_method.md](../course_method.md). Status: **draft for Matt's sign-off**, nothing rebuilt yet.

## Identity

- **Story:** first chair on opening morning. You ride a small family resort from the summit hut to the
  base village while the crews are still setting up.
- **Motif:** the chairlift. Its line runs beside the opening box line, its towers follow Groomer Alley, you
  pass under its cable at the creek, and you finish beside the big base station and bullwheel.
- **Palette:** clean blue-white snow, long cool blue shadows, pine green, barn red for buildings, low gold
  sun at the top turning to clear daylight at the village. No neon: this is the calm course.
- **Sound:** lift bullwheel clatter at the top and bottom; snow guns roaring in the woods.

## Rooms

| # | Room | s (u) | time | Ground | Edge | Width | Job | Kit |
|---|---|---|---|---|---|---|---|---|
| 1 | Summit Park | 0–3300 | 0–13 s | fresh corduroy | flags, snowbanks | 220 | payoff | lift top station, ticket hut, park arch banner, braided box line |
| 2 | Groomer Alley | 3300–8400 | 13–27 s | half corduroy, half rough | pushed-up banks | 250 | release | working groomer, parked snowcat, fuel drums, berm stakes, lift towers |
| 3 | Snowmaking Woods | 8400–12700 | 27–40 s | frosted pack | tree wall + snow pipe | neck 200 | payoff | tank gate, pipe run, snow guns, pump hut, fences, fork |
| 4 | Sunny Meadow | 12700–15900 | 40–50 s | untracked sparkle | open | bowl 360 | release | lone pines, picnic table, trail sign, box-rail side line |
| 5 | Logger's Cut | 15900–18270 | 50–58 s | deep powder | dense tree wall | neck 200 | build | deadfall, log stacks, cabin on the secret track, sledge |
| 6 | Race Meadow | 18270–21130 | 58–67 s | race pack, blue dye lines | race netting | 250 | payoff | slalom gates, timing hut, start clock, small crowd |
| 7 | Chairlift Creek | 21130–26300 | 67–81 s | frozen creek crossings | willow clumps | 250 | payoff | lift cable and chairs overhead, creek, plank bridge, lift hut |
| 8 | Base Village | 26300–30808 | 81–92 s | paved lanes and plaza | chalets | village 560, then chute 220 | payoff | a village maze: terraces of chalets as islands, braided lanes that loop and rejoin, a footbridge, a road crossing, a rooftop box; then the chute to the bullwheel and finish |

**Thresholds:** the park arch banner (1→2), the water tank and narrowing tree wall (2→3), the woods
opening into the meadow (3→4), the trees closing in (4→5), the first slalom gate (5→6), the lift cable
overhead (6→7), the first chalet roofs (7→8).

## How each room plays

The look of each room explains its rule. Strip the art and the room should still ride differently.

| # | Room | Rule | What changes for the rider |
|---|---|---|---|
| 1 | Summit Park | route | Pick a line: the box line (three rails) on one side, a jump line (two K1s) on the other. You learn which one you like. |
| 2 | Groomer Alley | mover | The groomed half is fast corduroy, the rough half is slow. The working groomer runs up the fast half: time it, or use its blade as a kicker. |
| 3 | Snowmaking Woods | visibility | Snow-gun plumes blow across the neck. In the mist you see less and land in fresh, slower snow. Commit to the K3 through it, or grind the snowmaking pipe along the edge. |
| 4 | Sunny Meadow | freeride | No set line: natural hits anywhere (pillows, stumps, rollers) and the box side line. A breather where you choose. |
| 5 | Logger's Cut | surface | Deep powder drags you unless you stay in the old logging ruts. Following the ruts keeps speed; the secret logging road is faster still. |
| 6 | Race Meadow | gates | Slalom gates through the berm chicane. Pass through a gate for hype; miss one and you lose it. A rhythm test. |
| 7 | Chairlift Creek | commit | The creek crosses the line three times. Jump it off the bank, or take a narrow plank bridge (a wood grind). |
| 8 | Base Village | levels | A village of curved streets on stepped terraces. Upper line: roof boxes and roof-to-roof gaps. Lower line: faster streets. They rejoin at the chute. |

## Signature moments

| # | Name | Time | Landmark + feature | Framing |
|---|---|---|---|---|
| 1 | First Chair Box Line | 3 s | 7 s box line along the left edge, under the lift cable, chairs passing above | park arch banner and the first tower frame the gate |
| 2 | The Cannon Line | 38 s | K3 launched through the mist of two snow guns blowing across the run | the plume drifts across the neck ahead; the guns roar before the lip |
| 3 | Rooftop Gap | 89 s | out of the chute between chalets, the K3 sails level with the roofs into the plaza | chalet walls make the chute; the bullwheel shows past the lip |

## The opener (v0.62.0)

The first 30 seconds are a beginner's whole impression of the game, so each skill gets its own moment. The old opener
put three rails down the middle from 2.5 s, then a kicker, the stairs and the working groomer by 10.6 s.

| Time (beginner) | s | What is there | What it teaches |
|---|---|---|---|
| 0 to 6 s | 120 to 1700 | open snow, gentle bends, nothing on the line | steering |
| 7 s | 1856 | K1 with a clear run-up and landing | jumping |
| 8 to 13 s | 1900 to 3300 | clear snow | boosting |
| 13 s | 3356 | second K1 | a trick in the air |
| 18 s | 4900 | third K1, then the berms | putting it together |
| 21 s | 5900 | the groomer, on the left half | first thing to steer round |

The First Chair box line is still there under the lift, at lat -96 to -104, for anyone who steers to it; so are the
stairs at its end. Checked with 24 simulated beginners on the phone controls: 4.3 things happen to them in the first
10 s (was 10), and 8 crashes in 30 s between them (was 15). Moving the rails to lat -70 to -90 was worse than the old
opener, because the rail magnet caught beginners and dropped them near the edge: keep them past -95.

## The village (Matt, 2026-12-11)

Base Village is ridden *through*, not past, as in the town stretches of the reference courses, where the
line braids between building blocks with a branch every ~200 u. The run opens to ~560 u. Terraces of 3–5
chalets stand in it as islands in rows about 170 u apart. The gaps shift from row to row so lanes loop round
blocks and rejoin. Extras: a footbridge over the main lane (`Pbridge`), a road crossing (`Proad`), and a
rooftop box (`Pcarpet`). Everything funnels into the 220 u chute for Rooftop Gap. Engine need: islands made
of buildings (solid footprints the bots plan round), not only tree islands.

## What the rebuild changes

- Necks at 200 u in rooms 3 and 5, the village at 560 u then a 220 u chute, a 360 u bowl in room 4 (width ratio 1.33 now, target ≥ 2).
- A 4 s release after the opening box line (lint: the berms crowd it).
- Logger's Cut is 7 s; stretch it to 9–10 s with powder and no new beats.
- The creek: the current snow-bridge crevasse becomes a frozen creek crossing with a plank bridge
  (`Pdeck`), which suits a beginner run better than a slot.
- Fill the bare rooms (Groomer Alley 44%, Base Village 52% bare frames in portrait) with the room kits.

## Lint now

Fails: Logger's Cut 7 s; width ratio 1.33; no necks below 220 yet; no release after the box line; frame
test fails in six rooms. Everything else passes. Rerun `node tools/course-sketch.js first` after the rebuild.
