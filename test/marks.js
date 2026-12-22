// Headless: the marks tell the truth (src/58_cues.js, docs/terrain.md "Marks"). Exits 1 on a failure.
//   node test/marks.js
//   hop marks    a tap of jump at the start, middle and end of the red arrows clears every bar, gap and cart, at three speeds
//   side arrows  every one points at a side with a clear lane, and there are some on every course
// Courses run in parallel, one process each.
'use strict';
const vm = require('vm'), os = require('os'), { spawn } = require('child_process'), LOAD = require('./_load.js');
if (process.env.MARKS_CHILD == null) {
  const N = 10; let next = 0, live = 0, bad = 0;
  const go = () => {
    while (live < Math.max(1, os.cpus().length - 1) && next < N) {
      live++; const p = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { MARKS_CHILD: String(next++) }), stdio: 'inherit' });
      p.on('close', c => { live--; if (c) bad++; if (live || next < N) go(); else { console.log(bad ? 'FAIL on ' + bad + ' courses' : 'all marks true'); process.exitCode = bad ? 1 : 0; } });
    }
  };
  go();
} else {
  const sb = LOAD.sandbox({ CI: +process.env.MARKS_CHILD });
  vm.runInContext(LOAD.simCode() + `;{
  const C = buildCourse(COURSES[CI]), W = buildWorld(C); SIM_W = W;
  // on rail q at u0 doing sp from run time t0; one tap once railU passes the point f of the way along the arrows for obstacle at.
  // Returns what knocked the rider off before they were past it, or ''
  function tap(q, u0, sp, t0, pick, f) {
    const run = makeRun(C, W), r = run.rider; run.live = true; run.t = t0;
    const R = railAt(q, u0, {}); r.x = r.px = R.x; r.y = r.py = R.y; r.z = r.pz = R.z; r.a = Math.atan2(R.ty, R.tx);
    const l = locateAny(C, R.x, R.y); r.i = Math.max(0, l.i); r.s = l.s; r.lat = l.lat; r.hype = 0;
    startGrind(C, r, q, u0, 0, sp, R); r.railSpeed = r.railTarget = sp; r.events.length = 0;
    let hopped = false; const M = [];
    for (let k = 0; k < 480; k++) {
      const m = pick(hopMarks(q, r.railTarget, run.t, M));
      const inp = { steer: clamp(-(r.bal * 3 + r.balV * 1.4), -1, 1), up: false, down: false, jump: false, grab: false, boost: false };
      if (!hopped && m && r.railU >= m.a + (m.b - m.a) * f) { inp.hop = true; hopped = true; }
      stepRun(run, inp);
      const b = r.events.find(e => e.k === 'bail'); r.events.length = 0;
      if (b) return b.why;
      if (r.rail !== q) return hopped && r.hopZ === 0 && r.railU < q.L - 20 ? 'fell off' : '';
      if (hopped && !r.hopOn) return '';
    }
    return hopped ? '' : 'never';
  }
  let n = 0, shown = 0, all = 0; const bad = [];
  for (const q of C.F.rail) {
    const things = (q.items || []).filter(it => it.kind !== 'tok');
    for (const sp of [240, 320, 420]) {
      for (const it of things) {
        all++;
        const mine = L => L.find(m => it.kind === 'bar' ? m.to === it.u - 3 : m.to === 0 && m.b === it.u - 6), m0 = mine(hopMarks(q, sp, 30, []));
        if (!m0) continue;
        shown++;
        // the ride starts just before the arrows (or at the rail's start), with anything between them and it taken out
        const u0 = Math.max(2, m0.a - 12), keep = q.items; q.items = [it];
        for (const f of [0.02, 0.5, 0.98]) { if (m0.a + (m0.b - m0.a) * f < u0) continue; n++; const w = tap(q, u0, sp, 30, mine, f); if (w) bad.push(it.kind + ' rail ' + Math.round(q.s) + '@' + Math.round(q.lat) + ' u' + Math.round(it.u) + ' sp ' + sp + ' at ' + f + ': ' + w); }
        q.items = keep;
      }
      if (q.run) for (let t0 = 30; t0 < 34; t0 += 0.5) {
        const M = hopMarks(q, sp, t0, []).filter(m => m.to > q.L * 0.2 && m.a > 40 && m.to + (m.b - m.a) + sp * 0.8 < q.L).sort((a, b) => a.a - b.a);
        if (!M.length) continue;
        all++; shown++;
        const near = L => L.filter(m => m.to > M[0].to - 5).sort((a, b) => a.a - b.a)[0];
        for (const f of [0.05, 0.5, 0.95]) { n++; const w = tap(q, Math.max(4, M[0].a - 15), sp, t0, near, f); if (w) bad.push('cart rail ' + Math.round(q.s) + ' sp ' + sp + ' t ' + t0 + ' at ' + f + ': ' + w); }
      }
    }
  }
  // side arrows: walk out from the thing on the side it points to; a lane 20 wide must turn up inside the run
  const sol = [];
  for (let o = 0; o < W.ox.length; o++) if (W.ocol[o] && !(W.ofl[o] & (OB_NOCOL | OB_HANG | OB_BOUNCE | OB_KNOCK))) { const q = locateAny(C, W.ox[o], W.oy[o]); if (q.i >= 0) sol.push({ s: q.s, lat: q.lat, r: W.ocol[o] }); }
  let shut = 0;
  for (const g of C.gores) for (const sd of g.side ? [g.side] : [-1, 1]) {
    let ok = false; const hw = C.hw[Math.round(g.s1 / STEP)];
    for (let l = g.lat + sd * (g.hw + 8); Math.abs(l) < hw - 8 && !ok; l += sd * 4) ok = !sol.some(q => q.s + q.r > g.s1 - 10 && q.s - q.r < g.s1 + 60 && Math.abs(q.lat - l) < q.r + 10);
    if (!ok) { if (g.side) bad.push('arrow ' + Math.round(g.s1) + '@' + Math.round(g.lat) + ' points at a closed side'); else shut++; }
  }
  if (!C.gores.length) bad.push('no side arrows');
  console.log(C.def.id.padEnd(9) + ' hop taps ' + (n - bad.filter(b => !/^arrow/.test(b)).length) + '/' + n + ' clear (marks on ' + shown + ' of ' + all + ' rail things x speeds)   side arrows ' + C.gores.length + (shut ? ', closed both sides ' + shut : ''));
  for (const b of bad.slice(0, 12)) console.log('   ' + b);
  if (bad.length) process.exitCode = 1;
}`, sb);
}
