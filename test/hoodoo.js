// Headless: the Hoodoo course (48_hoodoo_*.js). Every room alone (#lab=hoodoo_<id>) and the whole course are finished by
// both bots; the glades' braid lanes give the sim their surfaces; the Turquoise Slot's corner cut is missed by plain
// riding (back before its kicker) and made with a pop or a short boost.
'use strict';
const vm = require('vm'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({}); vm.runInContext(LOAD.simCode(), sb);
vm.runInContext(`__C = buildCourse(HOODOO_COURSE); __W = buildWorld(__C); SIM_W = __W;
function trial(mode) {
  const run = makeRun(__C, __W); while (!run.live) stepRun(run, { steer: 0 });
  const r = run.rider, g = __C.F.gap[0], k = g.k, s0 = k.s - 560, P = trackPoint(__C, s0, 0);
  r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * 330; r.vy = Math.sin(P.a) * 330; r.i = Math.round(s0 / STEP); r.gi = r.i; r.hype = 1; r.z = terrainSL(__C, s0, 0); r.tzN = 0;
  let out = 'none', t = 0, after = -1;
  while (t < 14) {
    const inp = { steer: r.air || (r.s > k.s && after < 0) ? 0 : clamp(-r.lat * 0.03, -1, 1), up: !!mode.tuck && !r.air, down: false,
      jump: !!mode.pop && !r.air && r.s > k.s - 60 && r.s < k.s + 200, boost: !!mode.boost && !r.air && r.s > k.s - mode.boost && r.s < k.s + 100, grab: false };
    stepRun(run, inp); t += DT;
    for (const e of r.events) { if (e.k === 'gap') { out = 'made'; after = 0; } if (e.k === 'bail' && out === 'none') out = 'bail:' + e.why; }
    r.events.length = 0;
    if (after >= 0 && (after += DT) > 1) break;
    if (out.startsWith('bail') && r.bail <= 0) break;
  }
  return { out, back: k.s - r.i * STEP };
}`, sb);
let fail = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fail++; };
const order = vm.runInContext('HOODOO_ORDER.join(" ")', sb);
check(order === 'rim band glade creek slot fins amph', 'rooms in order: ' + order);
// glade stand A: ice left, pack middle, powder right
const surf = (lat) => vm.runInContext(`(() => { const R = roomsOf(__C).find(q => q.name === 'glade'), s = R.s0 + 1500; return SURF_ID[surfAt(__C, s, ${lat}, Math.round(s / STEP))]; })()`, sb);
check(surf(-155) === 'ice' && surf(0) === 'pack' && surf(155) === 'pow', 'glade braid ice / pack / powder: ' + [surf(-155), surf(0), surf(155)].join(' / '));
check(vm.runInContext('__C.F.gap.length', sb) === 1, 'one corner cut on the course (the slot launch)');
for (const [m, want] of [[{}, 'miss'], [{ pop: 1 }, 'made'], [{ tuck: 1, pop: 1 }, 'made'], [{ pop: 1, boost: 300 }, 'made']]) {
  const q = vm.runInContext(`trial(${JSON.stringify(m)})`, sb);
  const got = q.out === 'made' ? 'made' : q.out === 'bail:gap-short' ? 'miss' : q.out;
  check(got === want && (want !== 'miss' || q.back > 0), 'slot corner cut ' + JSON.stringify(m) + ': ' + q.out + (want === 'miss' ? ' (respawn ' + Math.round(q.back) + ' before the kicker)' : ''));
}
// every room alone and the whole course: both bots finish, with the scenery in place
const res = vm.runInContext(`(() => { const o = []; for (const d of [...HOODOO_ORDER.map(id => LAB['hoodoo_' + id]), HOODOO_COURSE]) {
  const C = d === HOODOO_COURSE ? __C : buildCourse(d), W = d === HOODOO_COURSE ? __W : buildWorld(C); SIM_W = W;
  const t = ['pro', 'clean'].map(sk => simulateBot(C, sk, 300, W).time); o.push([d.name, t]); } return o; })()`, sb);
for (const [n, t] of res) check(t.every(x => x), n + ': pro / clean ' + t.map(x => x && x.toFixed(1)).join(' / '));
process.exit(fail ? 1 : 0);
