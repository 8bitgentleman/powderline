# Shared wind field (prototype, src/57_wind.js)

Status (2026-12-14): prototype on branch `claude/project-thread-lki8a2`, not merged. On by default on the branch;
`#nowind` in the link turns it off. Render only: the sim never reads it, so bots, pars, ghosts and rivals are unchanged.

## Why
Before it there were five separate winds that disagreed: ridge spindrift blew across the local fall line (61_depth
depthFx), plumes and chimney smoke used another rule (windScreen), prop spindrift turned with its prop
(PROP_FX.spindrift), emitter smoke blew along world +x, and falling snow wobbled on a screen-space sine.

## The field
`windAt(x, y)` writes the wind at a world point into `WIND.u / WIND.v` (units/s) and its gust 0..1 into `WIND.g`.
- **Prevailing:** one world direction per course: `def.wind` (radians) or across the mean fall line, 18 deg downhill;
  `def.windSpeed` (default 24).
- **Gusts:** fronts ~520 u apart travelling downwind at ~90 u/s, broken into patches across the wind. Analytic
  (two sines), no grid, no state.
- **Sources,** rebuilt each frame: the rider's and rivals' wakes (dragged along, shoved out to the sides), and the
  stomp ring (an outward blast on the ring's front, same radius curve as 62_fx drawShocks).

## What reacts
| Reader | How | Where |
|---|---|---|
| Puffs and streaks | ease toward the wind | 60_render stepParticles |
| Falling snow | each flake samples the field where it is | 60_render drawWeather |
| Spindrift, plumes, chimney and emitter smoke | one direction; tops smoke harder under a gust | 61_depth, 48_props_inspo, 60_render |
| Pole flags (parkflag, prop_oldflag, mt_flag_*) | turn downwind on their pole, flutter faster in a gust | windDraw |
| Trees | top of the stack leans 0-2 whole pixels on a spring, as gust fronts pass | windDraw, drawBakedLean |
| Snow snakes | thin sinuous ribbons skating over the snow, more in gusts; a stomp lifts a ring of them | drawSnakes |

Snow snakes are drawn right after the shadows, under every sprite, so they never cover a prop or a kicker.

## Cost
~1,000 `windAt` calls a frame on a phone (each ~40 flops plus a few per source): well under 0.2 ms. A leaning tree costs
two extra `drawImage` calls; calm trees cost nothing extra.

## Not done (if Matt wants it shipped)
Per-room wind (`roomDef.wind`), a dev-lab toggle and strength slider, snakes skipping kicker decks, banners and
lantern strings swinging, the FX-level setting scaling snakes, a phone frame-time check on a real device.

Clips: project files `wind/` (made with `pl film ... --wind both`).
