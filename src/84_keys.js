// ==== 84_keys.js ====
// Keyboard steering. A key is all or nothing, so a held arrow is full steering from the first moment (a late dodge
// needs it). What made beginners zigzag was letting go: the board kept the angle a tap had left it at and ran for the
// edge until the other key was pressed, usually too long. So with no arrow held the board eases back to point down the
// run: a quick tap is a small sidestep, a held key is the same carve as ever.
//   keySteer(dir, r, C, down)   dir -1 / 0 / 1 from the arrows -> steer for this step. Pure: no state, no DOM.
// Keyboard only (readInput in 90_main.js): sticks and thumbs give their own small angles. Snow only: in the air a steer
// is a spin and on a rail it is balance. Off while braking, on a kicker ramp (leave the way you aimed, corner cuts too),
// nearly stopped, and when the board is turned well away (past MAX) from the run, where you mean it or have crashed.
// EASE stays under 0.2: more than that at a lip counts as a held spin (launch in 50_sim.js).
const KEYEASE = { EASE: 0.18, GAIN: 1.5, MAX: 1.2, MINSP: 60 }; // most steer it uses, steer per rad, rad, speed

function keySteer(dir, r, C, down) {
  if (dir || down || !r || !C || r.air || r.rail || r.bail > 0 || r.onKick || r.speed < KEYEASE.MINSP) return dir;
  const e = angDiff(C.a[r.i], r.sw ? r.a + Math.PI : r.a); // riding switch, the tail is the end that leads
  return Math.abs(e) > KEYEASE.MAX ? 0 : clamp(e * KEYEASE.GAIN, -KEYEASE.EASE, KEYEASE.EASE);
}
