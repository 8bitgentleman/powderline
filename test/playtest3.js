// Headless checks for the v0.9.0 playtest fixes (Matt, 2026-12-11). Exits 1 on failure.
//  1. recovering from a crash puts the board back down: no flip or spin left over
//  2. no jump lands you beyond the run's edge (tree walls, barriers): launches thrown hard outward
//     from every edge, on every course, with the world built
//  3. every crevasse can be ollied from a loaded pop on its lip, at every lane it spans. Lanes with no straight
//     run-up to it are counted, not judged: another hole just before it (stepping floors, twin cracks) or a wall that
//     takes the speed. Holes that run along the lane (LONG_HOLE) are for riding round. A fall into the next hole along is that hole's business, not this one's
//  4. the three original courses each have a working groomer (the later ones have movers of their own, test/movers.js)
//   node test/playtest3.js [course id ...]      no ids = every course; one process per id runs them side by side
const fs = require('fs'), vm = require('vm');
const LOAD = require('./_load.js');
const sandbox = LOAD.sandbox({ ONLY: process.argv.slice(2) });
let code = LOAD.simCode();
code += `
let fails = 0;
const fail = (m) => { fails++; if (fails <= 30) console.log('  FAIL ' + m); };
const IN0 = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
function placed(C, W, s, lat, sp) {
  const run = makeRun(C, W); run.t = 0.01; run.live = true;
  const r = run.rider, P = trackPoint(C, s, lat);
  r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * sp; r.vy = Math.sin(P.a) * sp;
  const q = locate(C, r.x, r.y, clamp(Math.round(s / STEP), 0, C.n - 1)); r.i = q.i; r.s = q.s; r.lat = q.lat; r.gi = q.i; r.glat = q.lat;
  refreshNear(C, r); return run;
}
for (const id of ONLY) if (!COURSES.some(d => d.id === id)) throw new Error('no course ' + id);
for (const def of COURSES) {
  if (ONLY.length && !ONLY.includes(def.id)) continue;
  const C = buildCourse(def), W = buildWorld(C);
  // 1. crash mid-flip and mid-spin, recover: board down
  let rec = 0;
  for (let s = C.startS + 300; s < C.finishS - 300; s += 1500) {
    const run = placed(C, W, s, 0, 350), r = run.rider;
    r.flip = 2.4; r.flipRate = 5; r.spin = 1.9; r.spinRate = 4;
    bail(r, 'BAIL', false, 'test');
    let n = 0; while (r.bail > 0 && n++ < 1000) stepRun(run, IN0);
    stepRun(run, IN0);
    rec++;
    if (r.flip !== 0 || r.spin !== 0 || r.flipRate !== 0 || r.spinRate !== 0) fail(def.id + ' recover at ' + s + ': flip ' + r.flip.toFixed(2) + ' spin ' + r.spin.toFixed(2));
  }
  // 2. thrown hard outward off each edge: land on the run (or in a secret lane's stretch)
  let throws = 0, worst = 0;
  for (let s = C.startS + 200; s < C.finishS - 400; s += 90) {
    const i = clamp(Math.round(s / STEP), 0, C.n - 1), hw = C.hw[i];
    for (const side of [-1, 1]) for (const out of [250, 600]) {
      for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE;
      const run = placed(C, W, s, side * (hw - 8), 380), r = run.rider, a = C.a[i];
      r.vx += -Math.sin(a) * side * out; r.vy += Math.cos(a) * side * out;
      launch(r, 220, 'test'); r.z = groundAt(C, r.x, r.y, r.i, r.kicks).z + 2;
      let n = 0; while ((r.air || r.rail) && n++ < 2400 && !run.done) stepRun(run, IN0);
      if (r.bail > 0 || run.done || r.rail) continue;
      const q = locate(C, r.x, r.y, r.i), over = Math.abs(q.lat) - C.hw[q.i];
      throws++;
      if (C.F.secret.some(L => q.s > L.s0 - 30 && q.s < L.s1 + 30)) continue;
      worst = Math.max(worst, over);
      if (over > AIR_EDGE + 2) fail(def.id + ' thrown ' + (side < 0 ? 'left' : 'right') + ' ' + out + ' at ' + s + ': landed ' + over.toFixed(0) + ' past the edge');
    }
  }
  // 3. each crevasse: a loaded ollie popped just before the lip clears it, across its span
  let ollies = 0, blocked = 0;
  for (const ck of C.F.crack) {
    if (ck.w >= LONG_HOLE) continue; // it runs beside the lane, not across it
    for (let lat = Math.max(ck.l0 + 14, -C.hw[Math.round(ck.s / STEP)] + 30); lat < Math.min(ck.l1 - 14, C.hw[Math.round(ck.s / STEP)] - 30); lat += 30) {
      const e = crackEdge(ck, lat), run = placed(C, W, e - 200, lat, 280), r = run.rider;
      W.movers.length; let n = 0, bailed = null, scraped = false, past = false;
      while (n++ < 1200 && !run.done) {
        const q = locate(C, r.x, r.y, r.i), jump = q.s < e - 25;
        // hold the line: steer back to the lane
        stepRun(run, Object.assign({}, IN0, { jump, steer: clamp((lat - q.lat) * 0.05, -1, 1) }));
        for (const ev of r.events) {
          if (ev.k === 'bail' && !bailed) { bailed = ev.why; past = r.bailCrack !== ck; }
          if ((ev.k === 'knock' || ev.k === 'scrape') && !r.air) scraped = true;
        }
        r.events.length = 0;
        if (bailed) break;
        if (q.s > e + ck.w + 120 && !r.air) break;
      }
      if (bailed && (scraped || (past && r.s < e))) { blocked++; continue; }
      ollies++;
      if (bailed && !past) fail(def.id + ' crevasse at ' + ck.s + ' lat ' + lat + ': ollie fell in (' + bailed + ')');
    }
  }
  // 4. groomers
  const gr = C.F.prop.filter(p => p.kind === 'groomer').length;
  if (!gr && ['first', 'glass', 'couloir'].includes(def.id)) fail(def.id + ': no groomer');
  console.log(def.id.padEnd(8) + ' recoveries ' + rec + '  throws ' + throws + ' (worst ' + worst.toFixed(0) + ' past edge)  crevasse ollies ' + ollies + ' (no run-up ' + blocked + ')' + '  groomers ' + gr);
}
if (fails) { console.log(fails + ' FAILED'); process.exit(1); } else console.log('all OK');
`;
vm.runInContext(code, sandbox);
