# Controls

All input funnels through `readInput()` in `src/90_main.js`, which returns one struct per sim step:
`{ steer: -1..1, up, down, jump, grab, boost }`. Keyboard, gamepad and touch all fill the same
struct, so the sim and the bots (`botInput` returns the same shape) never know which was used.

## Keyboard

| Key | On snow | In the air | On a rail |
|---|---|---|---|
| ← / → (A / D) | steer, carve | spin | balance |
| ↑ (W) | tuck | front flip | |
| ↓ (S) | carve / brake | back flip | |
| Space | jump (hold to load) | | hop off |
| J or X | | grab | |
| K, C or Shift | boost (spends HYPE) | | |
| Esc or P | pause | | |
| R | restart | | |
| M | mute | | |

## Gamepad

Left stick or d-pad steers (stick up/down = up/down), A jump, X grab, B, RB or RT boost, Start pause.

## Touch: two thumbs (`src/85_touch.js`)

Each half of the screen is one floating thumb stick, read as a drag from where the thumb landed, so
the slope in the middle stays clear. The grammar was designed for a snowboard, with ideas (not
assets) from Grand Mountain 2's touch scheme. `touchGesture(T, st)` is pure, and `node test/touch.js`
checks it headless.

| | On snow | In the air | On a rail |
|---|---|---|---|
| Hold one side | lean / carve that way (slide out = harder) | spin that way (a slide picks the direction) | balance |
| Both thumbs down | crouch (load) | grab (both up = nose, both down = tail) | |
| Lift one of two | pop the ollie (the thumb still down is "spent" until it moves half a stick, so a pop doesn't spin) | | hop off |
| Thumb up | boost | front flip | |
| Thumb down | scrub speed | back flip | |
| Diagonal | | cork | |
| Let go | ride flat | stomp the landing | |

- Tuning: `THUMB = { R: 58, DEAD: 10, LEAN, RAIL, VERT }` (px). The origin follows a thumb past the
  rim, so pulling back answers at once.
- **Look:** each half glows faintly at its edge and turns pink while held; a dashed divider marks the middle; two small pads carry a custom SVG lean icon (tilted board + carve arc). The pads are hints only: the whole half is the hit area (an `elementFromPoint` grid found ~98% of the screen live; only pause/rewind are not). Pads and divider fade to 30% after 8 s (`#tz.quiet`).
- **On-screen UI:** rings under each thumb, the gesture name shown top-centre (`TOUCHUI.tag`), a
  pause button top-right (rewind = "Back to last spot" and Full screen live in the pause menu; rewind = `bail(r, 'REWIND', true)`). Four first-time hints, remembered in `SAVE.set.hints`. The touch
  layer hides when not racing (pause menu, results).
- **Camera:** touch play sets `V.leadK = 1.15` so you see further ahead. In portrait, the countdown
  shows a "turn sideways" hint.

### Settings (`SAVE.set`)

| Setting | Key | Effect |
|---|---|---|
| Classic touch buttons | `touchButtons` | the old on-screen buttons instead of thumbs; phones auto-tuck when not steering |
| Thumb sensitivity 50–150% | `touchSens` (0.5–1.5) | scales `THUMB.R` and `THUMB.DEAD` (`touchApply`) |
| Vibration on phones | `haptics` | haptic cues |

### Haptics

`haptic(kind)` for `pop`, `land`, `hard`, `trick`, `bail`, `boost`, plus a grind pulse every frame
on a rail (`hapticTick`). Patterns in `HAPTIC_PAT`. Android uses `navigator.vibrate`. iPhone Safari
has no vibrate, so it clicks the label of a hidden switch-style checkbox, which gives the system tap
on iOS 18+ (best effort, may only fire close to a touch).

**Status:** not yet tried on a real phone. See HANDOFF.md.

## Rails (2026-12-11 playtest fixes)

- Balance needle = where your weight is. Push **away** from it (steer +1 moves it right, so steer
  against the drift). Gentler than before: noise 3.2 (was 5), drift 1.5 (was 2.2), damping 1.2 (was 0.6);
  with no input the median time to fall went from ~2.6 s to ~3.9 s. Meter has green/amber/red zones
  and an arrow showing which way to push past |bal| 0.3.
- Presses: hold up for a **Nosepress**, down for a **Tailpress** (touch: thumb up / down on a rail;
  no boost on rails). Each press held 0.3 s+ scores as its own trick when you change it or leave the
  rail, and adds 35% balance noise. Bots never press (they set the par).
- Full screen: always offered in the title and pause menus. Where it is blocked (the Claude app's
  viewer on Android, iPhone Safari), the button opens a help screen with an "Open in browser" link.
