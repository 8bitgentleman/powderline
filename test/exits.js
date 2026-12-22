// Headless: a lemon line never ends in a crash (docs/course-dsl.md "Rail exits"). Exits 1 on a failure.
//   node test/exits.js [course ...]     course ids or numbers; VERBOSE=1 lists rails that crash at one speed only
// Every rail is ridden to its end at three speeds with the rider balancing and hopping what is on the rail, then hands off
// for GRACE seconds after leaving it. A rail fails when that crashes at two speeds or more.
// Courses run in parallel, one process each.
'use strict';
const vm = require('vm'), os = require('os'), { spawn } = require('child_process'), LOAD = require('./_load.js');
if (process.env.EXITS_CHILD == null) {
  const ask = process.argv.slice(2), todo = ask.length ? ask : Array.from({ length: 10 }, (_, i) => String(i));
  let live = 0, bad = 0;
  const go = () => {
    while (live < Math.max(1, os.cpus().length - 1) && todo.length) {
      live++; const p = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { EXITS_CHILD: todo.shift() }), stdio: 'inherit' });
      p.on('close', c => { live--; if (c) bad++; if (live || todo.length) go(); else { console.log(bad ? 'FAIL on ' + bad + ' courses' : 'every rail lets you off'); process.exitCode = bad ? 1 : 0; } });
    }
  };
  go();
} else {
  const sb = LOAD.sandbox({ WHO: process.env.EXITS_CHILD, VERBOSE: !!process.env.VERBOSE });
  vm.runInContext(LOAD.simCode() + `;{
  const CI = /^\\d+$/.test(WHO) ? +WHO : COURSES.findIndex(c => c.id === WHO), C = buildCourse(COURSES[CI]), W = buildWorld(C); SIM_W = W;
  const GRACE = 1.25;
  // a gate that opens and shuts on a beat counts only when no moment gets you through
  const ride = (q, sp) => { let e = ride1(q, sp, 30); for (const t of [31.3, 32.7, 34.1]) { if (!e || !/^(portcullis|drawbridge)$/.test(e.why)) break; e = ride1(q, sp, t); } return e; };
  function ride1(q, sp, t0) {
    const run = makeRun(C, W), r = run.rider; run.live = true; run.t = t0;
    for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE;
    const R = railAt(q, 4, {}); r.x = r.px = R.x; r.y = r.py = R.y; r.z = r.pz = R.z; r.a = Math.atan2(R.ty, R.tx); r.vx = R.tx * sp; r.vy = R.ty * sp;
    const l = locateAny(C, R.x, R.y); r.i = Math.max(0, l.i); r.s = l.s; r.lat = l.lat; r.hype = 0;
    startGrind(C, r, q, 4, 0, sp, R); r.events.length = 0;
    let off = 0, left = null; const M = [];
    for (let k = 0; k < 120 * 25; k++) {
      const inp = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
      if (r.rail) {
        off = 0; inp.steer = clamp(-(r.bal * 3 + r.balV * 1.4), -1, 1);
        if (!r.hopOn) for (const m of hopMarks(r.rail, r.railTarget, run.t, M)) if (r.railU >= (m.a + m.b) / 2 && r.railU <= m.b) inp.hop = true;
      } else { if (!left) left = { s: r.s | 0, lat: r.lat | 0, v: Math.hypot(r.vx, r.vy) | 0 }; off += DT; if (off > GRACE) return null; }
      const x = r.x, y = r.y;
      stepRun(run, inp);
      const b = r.events.find(e => e.k === 'bail'); r.events.length = 0;
      if (b) {
        let hit = '', d0 = 90; for (let o = 0; o < W.ox.length; o++) if (W.ocol[o]) { const d = Math.hypot(W.ox[o] - x, W.oy[o] - y) - W.ocol[o]; if (d < d0) { d0 = d; const m = W.models[W.om[o]]; hit = (m && (m.id || m.name)) || '?'; } }
        const p = locateAny(C, x, y);
        return { why: b.why, on: !!off === false, t: off, s: p.s | 0, lat: p.lat | 0, hit, left };
      }
    }
    return null;
  }
  let n = 0; const bad = [];
  for (const q of C.F.rail) {
    if (q.run) continue; n++;
    const e = [230, 300, 380].map(sp => ride(q, sp)), c = e.filter(Boolean);
    if (c.length >= (VERBOSE ? 1 : 2)) bad.push([q, e, c.length]);
  }
  const fail = bad.filter(b => b[2] >= 2).length;
  console.log(C.def.id.padEnd(9) + ' rails ' + n + '   crash soon after the exit ' + fail + bad.map(([q, e]) => '\\n   rail ' + Math.round(q.s) + '@' + Math.round(q.lat) + ' L' + Math.round(q.L) + ': ' + e.map(x => x ? x.why + ' ' + x.hit + ' ' + x.s + '@' + x.lat + (x.on ? ' ON RAIL' : ' +' + x.t.toFixed(2) + 's') + (x.left ? ' left ' + x.left.s + '@' + x.left.lat + ' v' + x.left.v : '') : 'ok').join(' | ')).join(''));
  if (fail) process.exitCode = 1;
}`, sb);
}
