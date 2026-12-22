// Headless check of the thumb-gesture grammar in src/85_touch.js (the slider and buttons: test/easytouch.js).
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const sb = { Math, console }; vm.createContext(sb);
vm.runInContext(fs.readFileSync('vendor/00_util_vox.js', 'utf8') + '\n' + fs.readFileSync('src/85_touch.js', 'utf8') + '\nthis.touchGesture = touchGesture; this.THUMB = THUMB;', sb);
const { touchGesture: g } = sb;
const th = (dx, dy, air) => ({ ox: 100, oy: 100, x: 100 + dx, y: 100 + dy, air: !!air });
const GND = { air: false, rail: false }, AIR = { air: true, rail: false }, RAIL = { air: false, rail: true };
let n = 0; const ok = (name, c) => { assert.ok(c, name); n++; };
let o = g({ L: null, R: null }, GND); ok('idle', !o.any && o.steer === 0);
o = g({ L: th(0, 0), R: null }, GND); ok('hold left carves left', o.steer < -0.4 && o.tag === 'CARVE');
o = g({ L: null, R: th(0, 0) }, GND); ok('hold right carves right', o.steer > 0.4);
o = g({ L: null, R: th(60, 0) }, GND); ok('slide right carves harder', o.steer === 1);
o = g({ L: null, R: th(-40, 0) }, GND); ok('slide back eases the carve', o.steer < 0.4);
o = g({ L: th(0, 5), R: th(0, 0) }, GND); ok('both crouch', o.jump && Math.abs(o.steer) < 0.1);
o = g({ L: th(40, 0), R: th(40, 0) }, GND); ok('both slide right: crouch and carve', o.jump && o.steer > 0.5);
o = g({ L: th(0, 0, true), R: th(0, 0) }, GND); ok('thumb from the air does not crouch', !o.jump);
o = g({ L: null, R: th(0, -60) }, GND); ok('push up boosts', o.boost && !o.up);
o = g({ L: th(0, 60), R: null }, GND); ok('pull down scrubs', o.down && !o.boost);
o = g({ L: th(0, 0), R: null }, AIR); ok('air hold left spins left', o.steer === -1 && !o.up && !o.down);
o = g({ L: null, R: th(0, -60) }, AIR); ok('air push up front flips', o.up && o.steer === 0);
o = g({ L: null, R: th(0, 60) }, AIR); ok('air pull down back flips', o.down);
o = g({ L: null, R: th(40, -60) }, AIR); ok('air diagonal corks', o.up && o.steer > 0.5);
o = g({ L: th(0, 0), R: th(0, 0) }, AIR); ok('air both grab', o.grab && !o.up && !o.jump);
o = g({ L: th(0, -60), R: th(0, -60) }, AIR); ok('air both up nose grab', o.grab && o.up);
o = g({ L: th(0, 0), R: null }, RAIL); ok('rail hold is a light lean', o.steer < 0 && o.steer > -0.4);
o = g({ L: th(0, 0), R: th(0, 0) }, RAIL); ok('rail both crouch to hop', o.jump);
o = g({ L: th(0, 60), R: null }, RAIL); ok('rail pull down tailpresses', o.down && o.tag === 'TAILPRESS');
o = g({ L: th(0, -60), R: null }, RAIL); ok('rail push up nosepresses, no boost', o.up && !o.boost);
const t = th(200, 0); g({ L: t, R: null }, GND); ok('origin follows the thumb past the rim', t.ox > 100);
o = g({ L: th(6, 6), R: null }, GND); ok('dead zone', Math.abs(o.steer + sb.THUMB.LEAN) < 1e-9);
{ // pop: lifting one thumb of a crouch must not spin with the other
  const T = { L: th(0, 0), R: th(0, 0) }; o = g(T, GND); ok('crouch', o.jump);
  T.R = null; o = g(T, AIR); ok('after the pop the held thumb is spent', o.steer === 0 && o.any);
  T.L.x += 40; o = g(T, AIR); ok('sliding it right wakes it: spin right', o.steer === 1);
  T.L = null; o = g(T, AIR); ok('all up clears', !o.any && !T.both);
}
o = g({ L: th(0, 0), R: null }, AIR); ok('still hold spins to its side', o.steer === -1);
console.log('touch gestures: ' + n + ' checks passed');
