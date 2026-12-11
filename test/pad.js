// Headless check of the controller mapping in src/87_pad.js: padRead (race input), padKind and padGlyph.
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const sb = { Math, console, String, Array, Object }; vm.createContext(sb);
vm.runInContext(fs.readFileSync('vendor/00_util_vox.js', 'utf8') + '\n' + fs.readFileSync('src/87_pad.js', 'utf8') +
  '\nthis.padRead = padRead; this.padKind = padKind; this.padGlyph = padGlyph; this.PAD = PAD;', sb);
const { padRead: rd, padKind: kind, padGlyph: gl } = sb;
let n = 0; const ok = (name, c) => { assert.ok(c, name); n++; };
// a standard-mapping pad: lx, ly, rx, ry and the pressed button indices (index 6/7 can be analog)
const pad = (lx = 0, ly = 0, rx = 0, ry = 0, btns = [], an = {}) => ({
  axes: [lx, ly, rx, ry],
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: btns.includes(i), value: an[i] != null ? an[i] : btns.includes(i) ? 1 : 0 })),
});
let o = rd(pad()); ok('idle', !o.any && o.steer === 0 && !o.up && !o.down && !o.jump);
o = rd(pad(0.1, -0.1)); ok('stick drift inside the dead zone', !o.any && o.steer === 0);
o = rd(pad(-1, 0)); ok('full left steers -1', o.steer === -1 && !o.up && !o.down);
o = rd(pad(0.5, 0)); ok('half right is an analog carve', o.steer > 0.3 && o.steer < 0.6);
o = rd(pad(0, 0, 0, 0, [14])); ok('d-pad left steers', o.steer === -1);
o = rd(pad(0, -1)); ok('stick up = up (tuck, front flip, nosepress)', o.up && !o.down && o.steer === 0);
o = rd(pad(0, 1)); ok('stick down = down (brake, back flip, tailpress)', o.down && !o.up);
o = rd(pad(0, 0, 0, 0, [12])); ok('d-pad up', o.up);
o = rd(pad(0.72, -0.72)); ok('diagonal = cork (steer + flip)', o.up && o.steer > 0.6);
o = rd(pad(0.9, -0.3)); ok('a hard carve a bit off level does not tuck', !o.up && o.steer > 0.8);
o = rd(pad(0, 0, 1, 0)); ok('right stick spins', o.steer === 1);
o = rd(pad(-0.4, 0, 1, 0)); ok('right stick wins while pushed', o.steer === 1);
o = rd(pad(0, 0, 0, 1)); ok('right stick down back flips', o.down);
o = rd(pad(0, 0, 0, 0, [0])); ok('bottom face jumps', o.jump && o.any && !o.grab);
o = rd(pad(0, 0, 0, 0, [2])); ok('left face grabs', o.grab);
o = rd(pad(0, 0, 0, 0, [4])); ok('LB grabs', o.grab);
o = rd(pad(0, -1, 0, 0, [2])); ok('grab + up = nose grab input', o.grab && o.up);
o = rd(pad(0, 0, 0, 0, [7], { 7: 0.8 })); ok('RT boosts', o.boost);
o = rd(pad(0, 0, 0, 0, [], { 7: 0.1 })); ok('a resting trigger does nothing', !o.boost && !o.any);
o = rd(pad(0, 0, 0, 0, [5])); ok('RB boosts', o.boost);
o = rd(pad(0, 0, 0, 0, [1])); ok('right face boosts', o.boost);
o = rd(pad(0, 0, 0, 0, [6], { 6: 0.7 })); ok('LT brakes', o.down);
o = rd({ axes: [0, 0], buttons: [0, 1] }); ok('number buttons (old browsers)', o.boost);
o = rd({ axes: [], buttons: [] }); ok('empty pad', !o.any);
ok('xbox id', kind('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)') === 'xbox');
ok('dualsense id', kind('DualSense Wireless Controller') === 'ps');
ok('ps on chrome mac', kind('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)') === 'ps');
ok('switch pro', kind('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)') === 'nin');
ok('generic', kind('USB gamepad (Vendor: 0079 Product: 0006)') === 'gen');
ok('xbox jump glyph A', />A</.test(gl('jump', 'xbox')));
ok('ps jump glyph cross', /✕/.test(gl('jump', 'ps')));
ok('ps boost R2', /R2/.test(gl('boost', 'ps')));
ok('switch confirms with A (right)', />A</.test(gl('ok', 'nin')) && />B</.test(gl('back', 'nin')));
ok('xbox confirms with A', />A</.test(gl('ok', 'xbox')) && />B</.test(gl('back', 'xbox')));
ok('stick glyph', /st">L</.test(gl('steer', 'gen')));
console.log('pad mapping: ' + n + ' checks passed');
