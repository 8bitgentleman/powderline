// Headless: rail moves (50_sim stepGrind, docs/controls.md "Rail moves") on the Rails Lab (#lab=rails).
// Both bots finish it hopping its bars and gaps (the pro also takes tokens); a rider who doesn't hop a bar is knocked
// off; a switch-up, a hop spin and a transfer each score; a gap can't be landed in. Exits 1 on a failure.
'use strict';
const vm = require('vm'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({}); vm.runInContext(LOAD.simCode(), sb);
const R = vm.runInContext(`(function () {
  const out = {};
  // ride the lab; acts: [{ rail, u, gk | hop | xfer | spin }] added to the bot's input; noHop: the bot never hops
  function ride(skill, acts, noHop) {
    const C = buildCourse(LAB.rails), W = buildWorld(C); SIM_W = W;
    const run = makeRun(C, W), r = run.rider, mem = {}, done = new Set(), names = [], bails = [];
    let spin = 0;
    while (!run.done && run.t < 120) {
      const inp = botInput(C, r, skill, mem);
      if (noHop) inp.hop = false;
      if (r.rail) for (const A of acts || []) {
        if (A.rail !== r.rail.idx || done.has(A) || r.railU < A.u) continue;
        done.add(A);
        if (A.gk) inp.gk = A.gk;
        if (A.xfer != null) { inp.hop = true; inp.xfer = A.xfer; }
        if (A.spin) { inp.hop = true; inp.xfer = 0; spin = A.spin; }
      }
      if (r.rail && r.hopOn && spin) inp.steer = Math.abs(r.hopSpin) > Math.PI * 0.85 ? 0 : spin;
      if (!r.hopOn && !inp.hop) spin = 0;
      stepRun(run, inp);
      for (const e of r.events) { if (e.k === 'trick') names.push(e.name); if (e.k === 'bail') bails.push(e.why || e.msg); }
      r.events.length = 0;
    }
    return { done: run.done, time: run.time, names, bails };
  }
  out.pro = ride('pro'); out.clean = ride('clean');
  out.nohop = ride('clean', null, true);
  out.moves = ride('pro', [{ rail: 0, u: 160, gk: 3 }, { rail: 0, u: 560, spin: 1 }, { rail: 0, u: 870, gk: 2 }, { rail: 1, u: 250, xfer: 1 }]);
  // a gap can't be mounted: a rider dropped onto the middle of one stays in the air
  { const C = buildCourse(LAB.rails), q = C.F.rail.find(q => q.items && q.items.some(it => it.kind === 'gap')), g = q.items.find(it => it.kind === 'gap');
    const W = buildWorld(C); SIM_W = W; const run = makeRun(C, W), r = run.rider; while (!run.live) stepRun(run, { steer: 0 });
    refreshNear(C, r); r.rails = [q];
    const P = railAt(q, g.u + g.len / 2, {}); r.x = P.x; r.y = P.y; r.z = P.z + 2; r.pz = P.z + 4; r.vz = -20; r.air = true; r.vx = P.tx * 400; r.vy = P.ty * 400; r.a = Math.atan2(P.ty, P.tx);
    out.gapMount = tryMount(C, r, { steer: 0 }, true); }
  return out;
})()`, sb);
let fail = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fail++; };
const has = (q, re) => q.names.some(n => re.test(n));
for (const k of ['pro', 'clean']) ok(R[k].done && !R[k].bails.length && has(R[k], /^Bar Hop$/), `${k} bot finishes the Rails Lab hopping its bars (${R[k].done ? R[k].time.toFixed(1) + ' s' : 'DNF'}, bails ${R[k].bails.join(',') || 0}, ${R[k].names.filter(n => /Bar Hop|Token|Rail Gap/.test(n)).length} items)`);
ok(has(R.pro, /^Token$/) && !has(R.clean, /^Token$/), 'the pro hops for tokens, the clean bot leaves them');
ok(has(R.pro, /^Rail Gap$/), 'a gap hopped across scores');
ok(R.nohop.bails.includes('rail-bar'), 'no hop at a bar: knocked off (' + R.nohop.bails.join(',') + ')');
ok(has(R.moves, /^Boardslide$|^to /) && has(R.moves, /^to (Switch )?Crooked$/), 'switch-ups score: ' + R.moves.names.filter(n => /slide|Crooked|grind/.test(n)).join(', '));
ok(has(R.moves, /^180 Hop$/), 'a hop spun 180 scores');
ok(has(R.moves, /Transfer$/), 'a transfer to the rail beside scores');
ok(!R.gapMount, 'nobody lands on a rail inside a gap');
process.exit(fail ? 1 : 0);
