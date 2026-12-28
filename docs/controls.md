# Controls

All input funnels through `readInput()` in `src/90_main.js`, which returns one struct per sim step:
`{ steer: -1..1, up, down, jump, grab, boost }`. Keyboard, gamepad and touch all fill the same
struct, so the sim and the bots (`botInput` returns the same shape) never know which was used.

## Keyboard

| Key | On snow | In the air | On a rail |
|---|---|---|---|
| ← / → (A / D) | steer, carve; let go to straighten | spin | balance |
| ↑ (W) | tuck | front flip | |
| ↓ (S) | carve / brake | back flip | |
| Space | jump (hold to load) | | tap: hop (stay on; hold ← / → as you tap: transfer); hold and let go: ollie off |
| J | | grab (the arrow held picks it: none Method, ↑ nose, ↓ tail, ← melon, → indy) | switch-up (the arrow picks it, none: the next one) |
| Z / X / C / V | | direct grab: nose / tail / melon / indy; the arrows stay free to spin and flip | switch-up: nosegrind / crooked / boardslide / lipslide |
| K or Shift | boost (spends HYPE) | | |
| Esc or P | pause | | |
| R | restart | | |
| M | mute | | |

Direct grabs (v0.36.0) reach the sim as `inp.gk` (1-4); bots never set it. X used to grab and C to boost.

**Letting go straightens you (`src/84_keys.js`, v0.63.0).** With no arrow held on the snow, the board eases back to point
down the run (`KEYEASE.EASE`, at most 0.18 of full steering). So a tap is a small sidestep, not a new heading: 1 s after a
0.08 s tap at 350 u/s you are 0.6° off the run and 16 u across (before: 8.6°, 37 u and still going). A held arrow is full
steering from the first step, so late dodges are unchanged. Keyboard only (`INPUT.mode === 'key'`), and off in the air, on
rails, on kicker ramps, while braking, and when turned more than about 70° away. Building the steering up over the first
0.1 to 0.16 s of a press was tried too and dropped: dodges came 25 to 40 ms later and simulated riders gained no speed from it.

## Teaching tricks (`src/82_teach.js`, v0.36.0)

Every prompt follows the input you used last (`INPUT.mode`: key, pad or touch; `body.in-key/in-pad/in-touch`).
Markup carries all three wordings (`.in-k/.in-p/.in-t`) and CSS shows one; the pad wording uses that pad's glyphs.

- **Trick card** (Controls, title and pause): "How to ride" by moment (on the snow, in the air, landing, on a
  rail), one table (`TEACH.M`) for every screen. KEYS / PAD / PHONE chips show the others.
- **First-run lessons** on kickers, in order: pop, spin, flip, grab, stomp. A banner under the place number names the
  lesson when a kicker is coming or you're in the air; in the air, loud tags next to the rider show the control;
  falling while still holding says LET GO TO LAND. Only the current lesson can be ticked off. Saved in `SAVE.learn`;
  Settings has "Trick lessons on kickers" and "Replay lessons".
- **Rail tip**: on a rail, until you have switched up and hopped once, the banner says how (ON A RAIL), in the
  current input's wording (`SAVE.learn.rsw`, `rhop`).
- **Trick book** (pause menu): 30 tricks in five columns (RAIL MOVES since 2026-12-15), landed ones saved in `SAVE.book`; locked ones say how in
  the current input's wording. Landing one for the first time pops NEW! under the callout.

## Controllers (`src/87_pad.js`)

Any controller the browser sees through the Gamepad API works: Xbox, PlayStation, Switch Pro and generic
pads, USB or Bluetooth, on desktop, tablet or phone. Most browsers only reveal a pad after a button press,
so "press any button" is the whole setup. Buttons are by position (W3C standard mapping), so the bottom face
button is ✕ on PlayStation and B on Switch.

| | On snow | In the air | On a rail |
|---|---|---|---|
| Left stick / d-pad ← → | steer, carve (analog) | spin | balance |
| Stick up | tuck (also automatic: the pad tucks on the snow unless you steer past `PADCFG.TUCK` 0.6 or brake) | front flip (diagonal: cork) | nosepress |
| Stick down, or LT | brake | back flip (diagonal: cork) | tailpress |
| Right stick | steer | trick stick: spins and flips, wins while pushed | balance |
| A / ✕ (bottom) | jump, hold to load | | tap: hop (stick to a side: transfer); hold and let go: ollie off |
| X / □ (left) or LB | | grab; the stick picks nose, tail or a side | switch-up; the stick picks it (▲ nosegrind, ▼ crooked, ◀ boardslide, ▶ lipslide), none: the next |
| RT, RB or B / ○ (right) | boost | | |
| Start / Options / + | pause | | |
| View / Create / − | back to last spot (rewind) | | |

- **Pad mode.** The first stick push or button press on a pad switches the game to pad mode (`body.pad`):
  prompts show that pad's glyphs (Xbox ABXY in colour, PlayStation ✕○□△, Switch BAYX with A to confirm,
  generic ABXY), the HUD's boost hint shows the boost button, the touch layer hides, and the help screen
  shows the pad wording (82_teach.js). A key press, mouse click or touch switches back.
- **Hot-plug.** A toast says "PlayStation controller connected" and so on. Unplug (or let it sleep) the
  pad you are riding with and the run pauses with a note in the pause menu. Any other pad, or the keys or
  touch, carries on.
- **Menus.** D-pad or left stick moves focus to the nearest item that way (cards, button rows, sliders),
  with key repeat; A selects, B backs out (Resume on the pause menu), Start resumes or selects, ← → move a
  focused slider. A hint bar at the bottom shows the buttons. A button held through a menu (A on a course
  card, Start on Resume) does nothing in the race until you let go of it.
- **Rumble.** `haptic(kind)` rumbles the pad instead of vibrating the phone while a pad is in use
  (`RUMBLE` table: pop, land, hard landing, trick, bail, boost, grind pulse on rails). Dual-rumble works in
  Chrome and Edge (desktop and Android); Safari and Firefox have no pad rumble, so it is silent there.
  The "Vibration and controller rumble" setting turns both off.
- **Caveats.** Inside an iframe the page's permissions policy can hide pads from `getGamepads()`; the
  game then behaves as if none is connected. Pads that report a non-standard mapping use the same indices,
  best effort.
- **Testing.** `node test/pad.js` checks `padRead`, pad detection and glyphs headless. For the browser,
  override `navigator.getGamepads` in an init script with fake pads and dispatch `gamepadconnected` /
  `gamepaddisconnected` events (see docs/testing.md).

## Touch: slider and buttons (`src/86_easytouch.js`, the default since v0.62.0)

One job per control (Matt, 2026-12-21, after finding the gestures too tricky on his Android phone). `SAVE.set.touchMode`
picks the layer: `easy` (this), `gestures` (below) or `classic` (the old buttons).

| | Snow | Air | Rail |
|---|---|---|---|
| Left thumb, anywhere on the left half | slide sideways to steer; resting steers nothing | the arrow keys: sideways spins, up / down flips, a diagonal corks | nothing (balance is automatic) |
| BOOST | hold to burn hype, dead straight | nothing | hold to burn hype |
| JUMP, reads GRAB in the air | hold to load, let go to pop | hold to grab, with or without a slide | tap hops, a hold let go ollies off; with a full slide it transfers |

- **Air works like the desktop arrows, and you never let go and press again** (Matt, 2026-12-22; until v0.66.0 a trick needed a
  second press of the button with the slide). What you were already doing at take-off waits `EZ.CARRY` 0.3 s: steering off a lip, or
  JUMP let go a little late, does nothing; still held after that, the slide spins and the button grabs. A new slide or press
  counts at once. Up and down are measured from where the thumb was at take-off. BOOST never does a trick (with the
  gestures, thumb up was both boost and front flip, which crashed 87% of kickers).
- **A spin still held at touchdown** eases back into steering over `EZ.EASE` 0.4 s, so landing doesn't throw you sideways. A
  JUMP that turned into a grab is used up: letting go on the snow is not another jump.
- **Tricks let go by themselves** `EZ.LAND` 0.42 s before touchdown, and none starts with under `EZ.START` 0.55 s left. Grabs
  come in turn: indy, nose, tail, melon. No brake, presses or switch-ups here; those are in the gestures.
- The helps are inputs only (`ezRead`, pure): the sim, bots, pars and ghosts don't know about them.
- **The slide sets how fast you turn, evenly** (v0.66.2): it starts at `EZ.DEAD` 3 px and each px adds the same up to full lock
  at `EZ.R` 54 px, so the knob keeps up with your thumb. Under a third of full lock you tuck. The sim turns a tucked board at 55%
  of the steer, so `ezRead` sends a larger steer while tucked (`EZ.TUCKK`). Before, 20 px gave 14% of full turn and the turn
  jumped from 33% to 63% at 34 px, where the tuck ended (Matt: "takes more than I expect to start the turn and then it turns real fast").
- `#ez` claims `touchstart`: Chrome on Android otherwise holds back the first few px of a slide. Headless Chrome doesn't show this.
- The ring round BOOST is the hype; the ring round JUMP fills as it loads. A touch on the right half goes to the nearer
  button within 70 px, and rolling the thumb from one to the other presses it.
- **Tips** (`EZ_TIPS`): steer, boost, jump, air (slide), grab, one at a time beside the control, gone once you have done it. They replace
  the lesson banner on phones; Settings > Replay lessons brings them back.
- `node test/easytouch.js` rides every kicker and rail of every course with each control held.

## Quiet screen (`hudQuiet()`, `SAVE.set.hud`)

`quiet` (default on every device): the place (the clock in a time trial), one message at a time, the hype bar (or the BOOST
ring). A trick shows from 700 points and a banked combo from 2,500, at least 2.5 s apart (`QUIET`); bails, STUCK? and the finish
always show. Boost has no shake or pink wash and plain white speed lines. `full` is the v0.61.0 screen (stamps, run strip,
speed, score, edge tags). Neither has names following the rivals: Matt, "Don't really add".

## Touch: thumb gestures (`src/85_touch.js`, Settings > Phone controls)

Each half of the screen is one floating thumb stick, read as a drag from where the thumb landed, so
the slope in the middle stays clear. The grammar was designed for a snowboard, with ideas (not
assets) from Grand Mountain 2's touch scheme. `touchGesture(T, st)` is pure, and `node test/touch.js`
checks it headless.

| | On snow | In the air | On a rail |
|---|---|---|---|
| Hold one side | lean / carve that way (slide out = harder) | spin that way (a slide picks the direction) | balance |
| Both thumbs down | crouch (load) | grab (both up = nose, both down = tail) | |
| Lift one of two | pop the ollie (the thumb still down is "spent" until it moves half a stick, so a pop doesn't spin) | | quickly: hop (both slid to a side first: transfer); after a hold: ollie off |
| Quick flick of one thumb | | | switch-up (up nosegrind, down crooked, left boardslide, right lipslide) |
| Thumb up | boost | front flip | |
| Thumb down | scrub speed | back flip | |
| Diagonal | | cork | |
| Let go | ride flat | stomp the landing | |

**Landing rules** (`PH` in `50_sim.js`). Let go before touchdown and the spin or flip eases to the
nearest half turn, harder in the last 0.3 s (`settleLate`); only a near-sideways landing (`freeSpin`
1.35 rad) or a flip well off (`freeFlip`) bails, anything less is sketchy. Still steering at
touchdown, the old rule holds: off by more than `landSpin` 0.8 / `landFlip` 0.8 bails. A steer
already held when you leave the snow (a carve off the lip) waits `spinCarry` 0.25 s before it spins
you. Over a crevasse you get `crackGrace` 0.1 s to pop. A solid prop or tree only wipes you out
head-on (`headOn`: more than 55% of your speed into it); a glancing hit shoulders you off with a scrape.

**Stomped landings** (v0.35.0). A clean landing is *stomped* when you were airborne at least
`stompAir` 0.55 s, let go of spin and flip at least `stompFree` 0.1 s before touchdown, and land
within `stompSpin` 0.25 / `stompFlip` 0.3 rad of square. A stomp adds `stompKick` 4% speed and
`stompHype` 0.05 hype, shows STOMPED under the trick callout, and sends the voxel shockwave across
the snow (`62_fx.js`, three tiers by points: under 1,000, 1,000+, 2,500+).

- Tuning: `THUMB = { R: 58, DEAD: 10, LEAN, RAIL, VERT }` (px). The origin follows a thumb past the
  rim, so pulling back answers at once.
- **Look:** each half glows faintly at its edge and turns pink while held; a dashed divider marks the middle; two small pads carry a custom SVG lean icon (tilted board + carve arc). The pads are hints only: the whole half is the hit area (an `elementFromPoint` grid found ~98% of the screen live; only pause/rewind are not). Pads and divider fade to 30% after 8 s (`#tz.quiet`).
- **On-screen UI:** rings under each thumb, the gesture name shown top-centre (`TOUCHUI.tag`), a
  pause button top-right (rewind = "Back to last spot" and Full screen live in the pause menu; rewind = `bail(r, 'REWIND', true)`). Four first-time hints, remembered in `SAVE.set.hints`. The touch
  layer hides when not racing (pause menu, results).
- **Camera:** touch play sets `V.leadK = 1.15` so you see further ahead. Either way of holding the phone is fine: upright
  shows about a quarter more hill ahead than sideways ([testing.md](testing.md#warning-time)).

### Settings (`SAVE.set`)

| Setting | Key | Effect |
|---|---|---|
| Phone controls | `touchMode` | `easy` slider and buttons (default), `gestures`, `classic` (a save with the old `touchButtons` on starts here) |
| Screen | `hud` | `quiet` (default) or `full`, see above |
| Thumb sensitivity 50–150% | `touchSens` (0.5–1.5) | scales `THUMB` (`touchApply`) and the slider's `EZ.R` / `EZ.DEAD` (`ezApply`) |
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
## Rail moves (2026-12-15, Matt: long rails must ask something of you)

`stepGrind` (50_sim.js), ideas and clips in docs/rails_ideas.md, try them in `#lab=rails`.
- **Switch-ups**: a grab on a rail changes stance (Nosegrind, Crooked, Boardslide, Lipslide), each a trick in the
  combo (150 + 50 per link), a little balance kick, at most one per 0.25 s. A grab still held from the air must be
  let go first.
- **Hops**: jump let go within `RAIL_TAP` 0.22 s hops along the rail and you stay on it (`HOP_V` 120, `HOP_G` 480:
  ~0.5 s, ~15 high). The balance needle rests during a hop. Steer during it to spin: 180s land switch. Hold longer
  and let go to ollie off as before. Bots ask for a hop with `inp.hop` (their held ollies stay ollies, so pars hold).
- **Transfers**: steer held at the hop (or while jump was held), with a rail on that side within `XFER_REACH` 140
  and 30 of height: you land on it (`Transfer`, 300). The steer that asked for it doesn't spin until let go.
- **Rail items** (R token `~` suffix or `items` on a rail made in code): `bar` (hop it or KNOCKED OFF), `tok`
  (take it in a hop: hype + 25 rail speed), `gap<u>:<len>` (hop across or drop off; no mounting in it). Models
  `rail_bar`, `rail_tok`; a course swaps in its own with `def.railItems { bar, tok, tokName }`. Bots hop bars and
  gaps; the pro also hops for tokens.

- Full screen: always offered in the title and pause menus. Where it is blocked (the Claude app's
  viewer on Android, iPhone Safari), the button opens a help screen with an "Open in browser" link.

## Stuck and rewind

`GAME.rewind()` (90_main.js) is the one way back to the last clean spot (`bail(r, 'REWIND', true)`, which respawns
at `r.gi`/`r.glat`): pause menu "Back to last spot", **Q / Backspace** on keys, View/Select on a pad, and the touch **↺**.
`stuckStep` runs after each player sim step: headway is the furthest `r.s` reached; under `STUCK_GAIN` (50) of new
headway for `STUCK_HINT` (2 s) shows a "STUCK?" callout with the right key/glyph for the input in use, and on touch
the pink ↺ button (`#t-rew.on`, left of pause; hidden otherwise). At `STUCK_AUTO` (5 s) it rewinds for you. Air time
and grinds don't count; attract-mode demos and bots are untouched. Tested with a frozen rider (test harness wedge);
holding a steer into the slope at the start no longer trips it.


## Tuck is taught (2026-12-14)

Matt didn't know tuck existed (his play logs: 2-5% of the snow tucked, on a pad). Now: the pad auto-tucks like
touch; the How to ride card has a Tuck row for every input; the first lesson (before POP) is TUCK, taught on the snow
and done after 3 s tucked; a cyan TUCK pill by the speed shows while you are tucked.

## The level select

| | Keyboard | Controller | Touch or mouse |
|---|---|---|---|
| Next run round the mountain | Left / Right | d-pad or stick left / right | the arrows, tap the slope beside, or drag the mountain |
| Ride | Enter | A | RIDE |
| Bottom row (Back, Race / Time trial, Records) | Tab | down, then left / right | tap |
| Back to the title | Esc | B | Back |
