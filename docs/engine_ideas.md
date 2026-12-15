# Rooms at the engine's edges: four ideas with mocks

**Status (2026-12-15):** Matt picked the **Braid** and the **Corner Cut** (sparingly: hard, and costly to miss).
Both are built (v0.47.0, `#lab=edges`, tokens in [course-dsl.md](course-dsl.md)). The Bowl is dropped (not fun
enough without a reason to jump sideways). Whiteout is parked: it needs great care over how much it hides and
what stands in the way.

![Built: braid and corner cut in game](img/limits/built_edges.jpg)

Follows [engine_limits.md](engine_limits.md). Each idea takes one engine edge and turns it into a room that looks
unlike anything on the four courses and makes you ride differently. Each was mocked **in the engine**: the stock
course painter and models, with a throwaway layer (`tools/mockup/edges_layer.js`) that changes the ground paint
or draws over the frame. `src/` is untouched, so the physics in these shots are still the stock ones. These are
pictures of the idea, not the idea working.

Reproduce any shot:

```sh
node tools/pl.js shoot first --script '<script below>' --mock tools/mockup/edges_layer.js --mockdata <json> --s <s>
```

Every idea uses the visual language we already have: blue = banks and pipes, signal red = air, lemon/cyan =
rideable, tangerine = solid. No new colour has to be learned.

---

## 1. The Bowl: momentum as a resource (edge: uphill works, but is invisible)

![Bowl](img/limits/idea_1_bowl.jpg)

**Play.** The run drops into a basin and climbs out the far side. Gravity now works against you, so speed
becomes something you carry in and spend. Tuck down the drop-in, don't scrub on the floor, boost up the climb.
Arrive at the lemon rim fast and you launch off the lip into the rail and kicker on top. Arrive slow and you
crawl over at skating speed. Tricks on the floor fill hype, which is fuel for the climb, so trick boost finally
pays off in a place you can see.

**Visual.** The bowl is a pipe-shaped basin. Its contour rungs are blue (pipe language), and they curve because
the walls rise. They bunch on the steep drop-in and spread across the floor. The climb carries blue up-chevrons
toward a **lemon rim line** that marks where you leave the bowl. The floor sits in its own blue shade, and the
rims catch the light.

**Build.** Cheap. Let `g` go below 0 (the sim already handles it: the bots crawl out at `g-0.16`). Paint the
base slope as contours in `58_cues.js`. The rim is a lip, like the pipe lips we already paint. The bots need a
"tuck and boost before a climb" rule. One open question: actually lowering the floor (the mock digs it into
`C.gz`) only shows as parallax, so the paint does most of the work.

`w280 g0.3 s1400 g0.55 s200 H1100:32 s150 g0 s250 g-0.16 s500 R140@-70^b K2@50 g0.3 s1600` · `{"idea":"bowl","bowl":{"s0":1350,"s1":2750}}`

---

## 2. The Braid: pick your surface (edge: a surface always covers the whole width)

![Braid](img/limits/idea_2_braid.jpg)

**Play.** Three lanes side by side for ~2000 units, split by low snow ridges.
- **Ice (left):** fastest, glassy, hard to turn on. Its features are rails, so you get grind speed (×1.25 entry
  speed) on top of ice speed.
- **Pack (middle):** the groomer, with spoil mounds to pop off.
- **Powder (right):** slow, but wind lips you can air and land soft.

You can cross the ridges (they're low), so the room is a string of choices: ride ice for speed, swap to powder
for the airs, swap back. Rivals spread across the lanes, so the race reads at a glance.

**Visual.** Each surface has its own look, strong enough to read at phone zoom. Ice: pale blue with glare streaks
and scratches. Pack: corduroy. Powder: bright white pillows with blue-grey undersides. The ridges have a lit edge,
a shadow edge and a dashed cyan seam.

**Build.** Cheap. Add a lateral span to `t:` (`t:ice@-160,-50`): `sf` per sample becomes a lookup by lat, and
`r.surf`, grooves and audio follow on their own. The ridges are a tiny `U`-style lateral bump.

`w320 g0.3 s1500 R420@-105,-100,-108^b J1@105 s300 U40@0^8 s250 J2@110 s250 R300@-100,-110^m U44@0^9 s300 J1@100 s1400` · `{"idea":"braid","braid":{"s0":1400,"s1":3600,"cuts":[-50,50]}}`

---

## 3. Whiteout: ride by the lights (edge: you can always see the run ahead)

![Whiteout](img/limits/idea_3_whiteout.jpg)

**Play.** A storm room: you see about 150 units clearly, and past that the run fades to white. What punches
through is a line of lamp-topped poles along the edges. They turn **red** where the run is dangerous: the poles on
the crevasse side turn red, and the clear gap is on the other side. Rivals' pink tail lights are something to
follow (or a trap, if they're about to fall in). On a first run you ride the lights carefully. Later you ride from
memory and go fast. It's the only room where knowing the course beats reflexes, and it makes ghosts and rivals
matter as guides.

**Visual.** In the left frame, the clear day shows the crevasse and its red run-in arrows from far off. In the
whiteout, they're just ghosts behind the veil, and the red poles carry the warning instead. The veil is smooth,
not dithered (Matt turned down dithered light). Blowing snow is whole-pixel streaks.

**Build.** Cheap, and render only, so the sim and pars stay the same. Add a room option
`whiteout: { clear, poles: step }` and draw the veil after the light pass. The lamp poles reuse the night-light
pools.

`w240 g0.3 s1500 r30:600 s300 l45:500 s300 X60@-200,10 s700 l30:600 s1500` · `{"idea":"whiteout","whiteout":{"clear":150,"step":70,"far":520,"danger":[2580,2720],"rivals":[[230,30],[380,-40]]}}`

---

## 4. The Corner Cut: a real shortcut (edge: you can't leave your stretch of the run)

![Corner cut](img/limits/idea_4_gap.jpg)

**Play.** The run takes a long hook to the right and back. A mega kicker on the outside points straight across
the inside of the hook, over the trees, at a **landing deck** painted on the run ~520 units ahead. That skips
~1100 units of run. Clear it and you gain seconds. Come up short and you're in the trees, out of bounds and back
at the last clean spot. This is the shortcut SSX-style racing lives on, and it gives rivals a real decision:
skilled ones take it, cautious ones ride round.

**Visual.** It uses the language we already have. The kicker is signal red, with red run-in arrows. A dotted
red flight line in the air hangs over a shadow line on the snow (in game this would be a row of tall flag poles or
hanging banners under the arc). On the far arm, a lemon/ink hazard-taped deck with red chevrons points the way the
run goes after you land. In the player's view the deck is just on screen from the run-in, so you see the target
before you commit.

**Build.** Medium. A `Gap` feature that names its landing `s`. Over the gap the air fence opens, `locate` may
jump to the landing stretch, and the run counts the skipped `s`. The rivals' route map gets the shortcut as a
branch, and the bots get an approach-speed check. Respawn already works when `s` jumps.

`w200 g0.3 s1500 K4 s80 r100:160 l200:160 s1500` · `{"idea":"gap","gap":{"kickS":1500,"landS":2575,"landLen":110,"halfW":70,"peak":110}}`

---

## What these mocks don't show

- None of it moves yet: rails on ice, climbing, the fog changing and the jump are all stills.
- The bowl's blue is heavy in the player view. A real version would thin the rungs on the floor.
- The braid's ridges are paint only. A rider crossing them should feel a bump.
- The gap kicker is a stock K4. Whether it reaches 520 units needs a real jump test, or a timber `K4w`.

Recommended order: **Braid** and **Whiteout** first (render and paint only, a few days each). Then the **Bowl**
(needs the bots to learn climbs). Then the **Corner Cut** (the most new play, the most new code).
