// Headless check of keyboard steering (src/84_keys.js): a quick tap is a small sidestep that straightens out, a held
// key and a late dodge are the same as full steering, and spins, rails, kicker ramps and braking are left alone.
//   node test/keys.js
const vm = require('vm'), assert = require('assert'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({ assert });
vm.runInContext(LOAD.simCode() + `
let n = 0; const ok = (name, c) => { assert.ok(c, name); n++; };
const C = buildCourse(COURSES[0]), DEG = 180 / Math.PI;
const N = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
function put(s, lat, v) {
  const run = makeRun(C, null), r = run.rider, P = trackPoint(C, s, lat), i = Math.round(s / STEP);
  run.live = true; run.t = 1;
  r.x = r.px = P.x; r.y = r.py = P.y; r.i = i; r.a = r.pa = C.a[i]; r.speed = v;
  r.vx = Math.cos(r.a) * v; r.vy = Math.sin(r.a) * v; r.z = r.pz = r.tz = groundAt(C, P.x, P.y, i, []).z;
  return run;
}
// hold right for T s, then nothing: how far the board is turned off the run and how far across it has gone after 1 s,
// against a rider who touched nothing
function tap(s, v, T, ease) {
  const A = put(s, -40, v), B = put(s, -40, v);
  for (let k = 0; k < 120; k++) {
    const d = k * DT < T ? 1 : 0;
    stepRider(C, null, A.rider, { ...N, steer: ease ? keySteer(d, A.rider, C, false) : d }, A); A.step++;
    stepRider(C, null, B.rider, { ...N, steer: ease ? keySteer(0, B.rider, C, false) : 0 }, B); B.step++;
  }
  return { deg: Math.abs(angDiff(A.rider.a, B.rider.a)) * DEG, side: A.rider.lat - B.rider.lat };
}
const SPOTS = [7900, 9000, 11000, 13000, 15000], med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
for (const v of [230, 350, 490]) {
  const row = (T, ease) => { const q = SPOTS.map(s => tap(s, v, T, ease)); return { deg: med(q.map(x => x.deg)), side: med(q.map(x => x.side)) }; };
  const a = row(0.08, false), b = row(0.08, true), c = row(0.3, false), d = row(0.3, true);
  console.log('speed ' + v + ': 0.08 s tap, 1 s later: raw ' + a.deg.toFixed(1) + ' deg ' + a.side.toFixed(0) + ' u across, eased ' + b.deg.toFixed(1) + ' deg ' + b.side.toFixed(0) + ' u | 0.3 s press: raw ' + c.side.toFixed(0) + ' u, eased ' + d.side.toFixed(0) + ' u');
  ok('a tap straightens out within a second at ' + v, b.deg < 1.5 && b.deg < a.deg / 3);
  ok('a tap is a small sidestep at ' + v, b.side > 5 && b.side < a.side * 0.6);
  ok('a longer press still moves you across at ' + v, d.side > c.side * 0.8);
}
const r = put(9000, 0, 300).rider;
r.a += 0.3;
for (const d of [-1, 1]) ok('a held key is full steering', keySteer(d, r, C, false) === d);
ok('let go: eases back toward the run', keySteer(0, r, C, false) < 0);
ok('too gentle to count as a held spin at a lip', Math.abs(keySteer(0, r, C, false)) < 0.2);
ok('braking: off', keySteer(0, r, C, true) === 0);
const off = (name, set) => { const q = Object.assign(Object.create(r), set); ok(name + ': off', keySteer(0, q, C, false) === 0); };
off('in the air', { air: true }); off('on a rail', { rail: {} }); off('on a kicker ramp', { onKick: {} });
off('nearly stopped', { speed: 20 }); off('down', { bail: 1 }); off('turned across the run', { a: C.a[r.i] + 1.4 });
const sw = Object.assign(Object.create(r), { a: r.a + Math.PI, sw: true });
ok('riding switch eases the same way', Math.abs(keySteer(0, sw, C, false) - keySteer(0, r, C, false)) < 1e-9);
console.log(n + ' keyboard steering checks passed');
`, sb);
