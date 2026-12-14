# Shared wind field (prototype, src/57_wind.js)

Status (2026-12-14): Matt said ship it ("let's do it"); PR from branch `claude/project-thread-lki8a2`, v0.40.0. On by
default. `#nowind` in the link turns it off; the dev lab's World section has a wind slider (off, 0.1x to 2x). Render only: the sim never reads it, so bots, pars, ghosts and rivals are unchanged.

## Why
Before it there were five separate winds that disagreed: ridge spindrift blew across the local fall line (61_depth
depthFx), plumes and chimney smoke used another rule (windScreen), prop spindrift turned with its prop
(PROP_FX.spindrift), emitter smoke blew along world +x, and falling snow wobbled on a screen-space sine.

## The field
`windAt(x, y)` writes the wind at a world point into `WIND.u / WIND.v` (units/s) and its gust 0..1 into `WIND.g`.
- **Prevailing:** one world direction per course: `def.wind` (radians) or across the mean fall line, 18 deg downhill;
  `def.windSpeed` (default 24).
- **Rooms:** `rooms[name].wind` (radians, world) turns it, `windK` scales it (0 still air, 1.6 a scoured ridge). The
  wind eases to the room's over about two seconds. The Glasswing ice cave is still air (`windK: 0.08`).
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

Snow snakes are drawn right after the shadows, under every sprite, so they never cover a prop or a kicker, and a snake
whose head runs into a kicker or a solid ends there. Screen FX off (Settings) means no snakes.

## Cost
Measured with `pl film` (it now prints `renderMs`), desktop Chromium, software canvas, phone view: wind on vs off is
within the run-to-run noise (about +/-1 ms) at 1.5-7.5 ms a frame; at worst it looks like +0.5 ms on the busy Couloir
night. Snakes draw as 8 batched paths, not a fillRect per pixel. Not yet measured on a real phone.

## Later, if wanted
Banners and lantern strings swinging; a wind sound bed that swells with the gusts; per-room winds on the other courses
(only the ice cave has one now).

Clips: project files `wind/` (made with `pl film ... --wind both`).
