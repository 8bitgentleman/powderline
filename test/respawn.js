// Headless: every kind of reset (crash, off course, crevasse, rewind) puts the rider back no further
// along the run than where they went down, in a lane with a clear run-up, and the clean bot can ride
// on from there without crashing again straight away. Exits 1 on failure.
//   node test/respawn.js [course id ...]      no ids = every course; one process per id runs them side by side
const fs = require('fs'), vm = require('vm');
const LOAD = require('./_load.js');
const sandbox = LOAD.sandbox({ ONLY: process.argv.slice(2) });
let code = LOAD.simCode();
code += `
let fails = 0, checks = 0;
for (const id of ONLY) if (!COURSES.some(d => d.id === id)) throw new Error('no course ' + id);
const fail = (m) => { fails++; if (fails <= 25 || ONLY.length) console.log('  FAIL ' + m); };
// put a live rider at (s, lat), riding down the run at speed
function placed(C, W, s, lat, sp) {
  const run = makeRun(C, W); run.t = 0.01; run.live = true;
  const r = run.rider, P = trackPoint(C, s, lat);
  r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * sp; r.vy = Math.sin(P.a) * sp;
  const q = locate(C, r.x, r.y, clamp(Math.round(s / STEP), 0, C.n - 1)); r.i = q.i; r.s = q.s; r.lat = q.lat; r.gi = q.i; r.glat = q.lat;
  refreshNear(C, r); return run;
}
// a clear lane, or (where none is near) one just wide enough: respawnSpot
const clear = (C, W, a) => respawnClear(C, W, a.s, a.lat) || respawnClear(C, W, a.s, a.lat, 0, 0, true);
// step until the reset is over; then ride the clean bot for a while and count crashes
// retry: a gate on a beat met well past the run-up is a matter of timing: get up and ride on, up to retry times
function after(run, C, ride, retry) {
  const r = run.rider, mem = {}, inp0 = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
  while (r.bail > 0) stepRun(run, inp0);
  const q = locate(C, r.x, r.y, r.i), out = { s: q.s, lat: q.lat, bails: [] };
  r.events.length = 0;
  const t0 = run.t;
  while (run.t - t0 < ride && !run.done) {
    stepRun(run, botInput(C, r, 'clean', mem));
    for (const e of r.events) if (e.k === 'bail') { out.bails.push(e.why + '@' + r.s.toFixed(0)); out.bailS = r.s; }
    r.events.length = 0;
    if (retry && out.bails.length && /^(drawbridge|portcullis|sluice)@/.test(out.bails[0]) && out.bailS - out.s > RESPAWN_RUN) { retry--; out.bails.length = 0; }
    if (out.bails.length) break;
  }
  out.passed = r.s;
  return out;
}
for (const def of COURSES) {
  if (ONLY.length && !ONLY.includes(def.id)) continue;
  const C = buildCourse(def), W = buildWorld(C);
  let n = 0, back = 0, moved = 0;
  for (let s = C.startS + 150; s < C.finishS - 300; s += 130) {
    const i = clamp(Math.round(s / STEP), 0, C.n - 1), hw = C.hw[i];
    for (const lat of [-hw * 0.7, 0, hw * 0.7]) {
      for (const kind of ['WIPEOUT', 'OFF COURSE', 'REWIND']) {
        for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE;
        const run = placed(C, W, s, lat, 380), r = run.rider;
        if (kind === 'OFF COURSE') { r.gi = Math.min(C.n - 1, i + 3); } // the last clean spot can be a step ahead of where you went off
        bail(r, kind, kind !== 'WIPEOUT', 'test');
        const crashS = r.bailS, a = after(run, C, 2);
        checks++; n++;
        if (a.s > crashS + 2) fail(def.id + ' ' + kind + ' at ' + s.toFixed(0) + '/' + lat.toFixed(0) + ': back on at ' + a.s.toFixed(0) + ', ahead of the crash');
        // back at the start line is a fresh start: Pocket Peak's three chutes are narrower than the widening run-up check
        if (a.s > C.startS + 100 && !clear(C, W, a)) fail(def.id + ' ' + kind + ' at ' + s.toFixed(0) + '/' + lat.toFixed(0) + ': back on at ' + a.s.toFixed(0) + '/' + a.lat.toFixed(0) + ' in front of something');
        // the promise is a clear run-up: a crash further on is the bot's own steering
        if (a.bails.length && a.bailS - a.s < RESPAWN_RUN) fail(def.id + ' ' + kind + ' at ' + s.toFixed(0) + '/' + lat.toFixed(0) + ': back on at ' + a.s.toFixed(0) + '/' + a.lat.toFixed(0) + ', crashed again ' + a.bails[0]);
        back = Math.max(back, crashS - a.s); if (Math.abs(a.s - crashS) > 2 || Math.abs(a.lat - lat) > 2) moved++;
      }
    }
  }
  // crevasses: fall in across each one; from the respawn the clean bot must get over it
  let cr = 0;
  for (const ck of C.F.crack) {
    for (const lat of [-80, -20, 0, 20, 80]) {
      if (lat < ck.l0 || lat > ck.l1) continue;
      const e = crackEdge(ck, lat), run = placed(C, W, e + ck.w / 2, lat, 300), r = run.rider;
      const q = locate(C, r.x, r.y, r.i); if (!crackAt(C, q.s, q.lat)) continue;
      crackBail(C, r, ck);
      const crashS = r.bailS, a = after(run, C, 24, 3);
      checks++; cr++;
      if (a.s > crashS + 2) fail(def.id + ' crevasse at ' + e.toFixed(0) + '/' + lat + ': back on at ' + a.s.toFixed(0) + ', ahead of the lip');
      if (!clear(C, W, a)) fail(def.id + ' crevasse at ' + e.toFixed(0) + '/' + lat + ': back on in front of something');
      // (a hole that long runs beside the lane, there is no getting over it: a clear run-up is the promise, as above)
      if (a.bails.length && (ck.w >= LONG_HOLE ? a.bailS - a.s < RESPAWN_RUN : a.bailS < e + ck.w + 200)) fail(def.id + ' crevasse at ' + e.toFixed(0) + '/' + lat + ': back on at ' + a.s.toFixed(0) + '/' + a.lat.toFixed(0) + ', then ' + a.bails[0]);
      else if (!a.bails.length && ck.w < LONG_HOLE && a.passed < e + ck.w) fail(def.id + ' crevasse at ' + e.toFixed(0) + '/' + lat + ': never got past it');
    }
  }
  console.log(def.name.padEnd(16) + ' resets ' + n + ' (moved ' + moved + ', furthest back ' + back.toFixed(0) + ') crevasse falls ' + cr);
}
console.log(checks + ' checks, ' + fails + ' failures');
process.exitCode = fails ? 1 : 0;
`;
vm.runInContext(code, sandbox);
