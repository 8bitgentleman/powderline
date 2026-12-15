// Headless: Rime Temple (#lab=rime, 49_lab_rime.js). The Runway's corner cut over the hangar roofs: a plain pop at
// cruising speed makes it (Matt crashed on a tuck+pop cut in Hoodoo); no pop falls short and goes back before the
// kicker. Then both bots finish the whole course.
'use strict';
const vm = require('vm'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({}); vm.runInContext(LOAD.simCode(), sb);
vm.runInContext(`__C = buildCourse(LAB.rime); __W = buildWorld(__C); SIM_W = __W;
function trial(mode, v) {
  const run = makeRun(__C, __W); while (!run.live) stepRun(run, { steer: 0 });
  const r = run.rider, g = __C.F.gap[0], k = g.k, s0 = k.s - 300, P = trackPoint(__C, s0, k.lat);
  r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * v; r.vy = Math.sin(P.a) * v; r.i = Math.round(s0 / STEP); r.gi = r.i; r.hype = 1;
  let out = 'none', t = 0, after = -1;
  while (t < 14) {
    const inp = { steer: r.air || (r.s > k.s && after < 0) ? 0 : clamp((k.lat - r.lat) * 0.03, -1, 1), up: !!mode.tuck && !r.air, down: false,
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
for (const v of (process.env.RT_V || "280,330").split(",").map(Number)) for (const [m, want] of [[{}, 'miss'], [{ pop: 1 }, 'made'], [{ tuck: 1, pop: 1 }, 'made'], [{ pop: 1, boost: 300 }, 'made']]) {
  const q = vm.runInContext(`trial(${JSON.stringify(m)}, ${v})`, sb);
  const got = q.out === 'made' ? 'made' : q.out === 'bail:gap-short' ? 'miss' : q.out;
  check(got === want, `corner cut at ${v} u/s ${JSON.stringify(m)}: ${q.out}` + (got === 'miss' ? ` (back ${Math.round(q.back)} before the kicker)` : ''));
}
if (!process.argv.includes('--cut')) {
  const b = vm.runInContext(`(() => { const o = []; for (const sk of ['pro', 'clean']) { const q = simulateBot(__C, sk, 300, __W); o.push(q.time); } return o; })()`, sb);
  check(b.every(t => t), 'bots finish Rime Temple: ' + b.map(t => t && t.toFixed(1)).join(' / '));
}
process.exit(fail ? 1 : 0);
