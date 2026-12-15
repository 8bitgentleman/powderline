// Headless: the Edges Lab (#lab=edges, 49_lab.js). Braid lanes give the sim their surface; a corner cut (A) is missed
// by plain riding (back to before its kicker), made with a tucked, popped run-in or a short boost; bots never take it.
'use strict';
const vm = require('vm'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({}); vm.runInContext(LOAD.simCode(), sb);
vm.runInContext(`__C = buildCourse(LAB.edges); __W = buildWorld(__C); SIM_W = __W;
__GL = buildCourse(COURSES.find(c => c.id === 'glass')); __GW = buildWorld(__GL);
function trial(mode, C = __C, W = __W, runIn = 940, v0 = 330) {
  SIM_W = W; const __C = C;
  const run = makeRun(__C, W); while (!run.live) stepRun(run, { steer: 0 });
  const r = run.rider, g = __C.F.gap[0], k = g.k, s0 = k.s - runIn, P = trackPoint(__C, s0, 0);
  r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * v0; r.vy = Math.sin(P.a) * v0; r.i = Math.round(s0 / STEP); r.gi = r.i; r.hype = 1;
  let out = 'none', t = 0, after = -1;
  let pl = r.lat;
  while (t < 14) {
    const inp = { steer: r.air || (r.s > k.s && after < 0) ? 0 : clamp(-r.lat * 0.01 - (r.lat - pl) / DT * 0.015, -1, 1), up: !!mode.tuck && !r.air, down: false,
      jump: !!mode.pop && !r.air && r.s > k.s - 60 && r.s < k.s + 200, boost: !!mode.boost && !r.air && r.s > k.s - mode.boost && r.s < k.s + 100, grab: false };
    pl = r.lat;
    stepRun(run, inp); t += DT;
    for (const e of r.events) { if (e.k === 'gap') { out = 'made'; after = 0; } if (e.k === 'bail' && out === 'none') out = 'bail:' + e.why; }
    r.events.length = 0;
    if (after >= 0 && (after += DT) > 1) break;
    if (out.startsWith('bail') && r.bail <= 0) break;
  }
  return { out, s: r.i * STEP, back: k.s - r.i * STEP };
}`, sb);
let fail = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fail++; };
// braid: the surface at the three lanes' middles
const surf = (lat) => vm.runInContext(`SURF_ID[surfAt(__C, 3000, ${lat}, 750)]`, sb);
check(surf(-120) === 'ice' && surf(0) === 'pack' && surf(120) === 'pow', 'braid lanes ice / pack / powder: ' + [surf(-120), surf(0), surf(120)].join(' / '));
for (const [m, want] of [[{}, 'miss'], [{ pop: 1 }, 'miss'], [{ tuck: 1 }, 'miss'], [{ tuck: 1, pop: 1 }, 'made'], [{ pop: 1, boost: 300 }, 'made']]) {
  const q = vm.runInContext(`trial(${JSON.stringify(m)})`, sb);
  const got = q.out === 'made' ? 'made' : q.out === 'bail:gap-short' ? 'miss' : q.out;
  check(got === want && (want !== 'miss' || q.back > 0), 'corner cut ' + JSON.stringify(m) + ': ' + q.out + (want === 'miss' ? ' (respawn ' + Math.round(q.back) + ' before the kicker)' : ''));
}
// Glasswing timber (the one corner cut on a course): a plain pop at cruising speed makes it, no pop falls short
for (const [m, runIn, v0, want] of [[{}, 900, 290, 'miss'], [{ pop: 1 }, 900, 290, 'made'], [{ pop: 1 }, 150, 255, 'made'], [{ tuck: 1, pop: 1 }, 900, 290, 'made']]) {
  const q = vm.runInContext(`trial(${JSON.stringify(m)}, __GL, __GW, ${runIn}, ${v0})`, sb);
  const got = q.out === 'made' ? 'made' : q.out === 'bail:gap-short' ? 'miss' : q.out;
  check(got === want, 'glasswing corner cut ' + JSON.stringify(m) + ' run-in ' + runIn + ' at ' + v0 + ': ' + q.out);
}
const b = vm.runInContext(`(() => { SIM_W = __W; const o = []; for (const sk of ['pro', 'clean']) { const q = simulateBot(__C, sk, 200, __W); o.push(q.time); } return o; })()`, sb);
check(b.every(t => t), 'bots finish the Edges Lab: ' + b.map(t => t && t.toFixed(1)).join(' / '));
process.exit(fail ? 1 : 0);
