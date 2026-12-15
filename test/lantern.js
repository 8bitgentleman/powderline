// Headless: Lantern Rampart (48_lantern_*.js). The clean and pro bots ride every room alone (#lab=lr_<id>) and the
// whole course (#lab=lantern) with the scenery in place: time, bails (why and where), rails, time up on the wall,
// beat gaps. Also checks the rampart rules: a rider below a wall can't ride up its face, and riding off the top drops
// you to the snow. Exits 1 if a bot fails to finish or a rule breaks (bails are reported, not failed: Matt's rule is
// that a line must be clearable, not crash-free).
//   node test/lantern.js [lr_rampart|lantern ...]
'use strict';
const vm = require('vm'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({}); vm.runInContext(LOAD.simCode(), sb);
vm.runInContext(`
function lrRide(key, skill) {
  const C = buildCourse(LAB[key]), W = buildWorld(C); SIM_W = W;
  const run = makeRun(C, W), r = run.rider, mem = {}; r.hype = 0;
  let bails = [], grinds = 0, wallT = 0, jumps = 0; const hit = new Set(), beats = [];
  while (!run.done && run.t < 400) {
    stepRun(run, botInput(C, r, skill, mem));
    if (!r.air && C.mbWall && wallSurf(C, r.s, r.lat) >= 0) wallT += DT;
    for (const e of r.events) {
      if (e.k === 'bail') bails.push((e.why || e.msg || '?') + '@' + Math.round(r.s) + (roomAt(C, r.s) ? ':' + roomAt(C, r.s).name : ''));
      if (e.k === 'grind' && e.on) { grinds++; hit.add(e.q); beats.push(run.t); }
      if (e.k === 'jump') { jumps++; beats.push(run.t); }
    }
    r.events.length = 0;
  }
  beats.sort((a, b) => a - b); const t = [0, ...beats, run.t], g = [];
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 0.25) g.push(t[i] - t[i - 1]);
  g.sort((a, b) => a - b);
  return { done: run.done, time: run.done ? run.time : run.t, s: r.s, fin: C.finishS, len: C.len, bails, grinds, rails: hit.size + '/' + C.F.rail.length, jumps, wallT,
    gapMed: g.length ? g[Math.floor(g.length / 2)] : 0, gapMax: g.length ? g[g.length - 1] : 0 };
}
// the rules: from the snow beside a wall, steer hard into it; and ride off the top
function lrRules() {
  // (the parapet rails taken out: steering into one mounts it, which is a test of something else)
  const C = buildCourse(Object.assign({}, LAB.lr_rampart, { script: LAB.lr_rampart.script.replace(/R\\d+@\\S+/g, '') })), W = buildWorld(C); SIM_W = W;
  const q = C.F.mound.find(m => m.wall && m.hw > 15), s0 = q.s + 600, out = {};
  const put = (run, lat, sp) => { const r = run.rider, P = trackPoint(C, s0, lat); r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * sp; r.vy = Math.sin(P.a) * sp; r.i = Math.round(s0 / STEP); r.gi = r.i; r.z = terrainSL(C, s0, lat); r.tz = r.z; return r; };
  { const run = makeRun(C, W); while (!run.live) stepRun(run, { steer: 0 }); const m = wallMid(q, s0), r = put(run, m + q.hw + 40, 300);
    let maxZ = 0; for (let t = 0; t < 2; t += DT) { stepRun(run, { steer: -1 }); r.events.length = 0; maxZ = Math.max(maxZ, wallZ(q, r.s, r.lat)); }
    out.climb = maxZ; }
  { const run = makeRun(C, W); while (!run.live) stepRun(run, { steer: 0 }); const m = wallMid(q, s0), r = put(run, m, 300);
    let air = false, endZ = 0; let off = false; for (let t = 0; t < 2.5; t += DT) { off = off || Math.abs(r.lat - wallMid(q, r.s)) > q.hw + 12; stepRun(run, { steer: off ? 0 : 0.6 }); r.events.length = 0; if (r.air) air = true; } endZ = wallZ(q, r.s, r.lat);
    out.offTop = { air, endZ: Math.round(endZ) }; }
  return out;
}`, sb);
let fail = 0;
const keys = process.argv.slice(2).length ? process.argv.slice(2) : vm.runInContext('Object.keys(LAB).filter(k => /^lr_/.test(k)).concat(["lantern"])', sb);
for (const k of keys) {
  for (const sk of ['clean', 'pro']) {
    const q = vm.runInContext(`lrRide(${JSON.stringify(k)}, '${sk}')`, sb);
    if (!q.done) fail++;
    console.log(`${(q.done ? 'ok   ' : 'FAIL ')}${k.padEnd(12)} ${sk.padEnd(5)} ${q.done ? 'time ' + q.time.toFixed(1) : 'DNF at s=' + Math.round(q.s) + '/' + q.fin} len ${q.len} bails ${q.bails.length} grinds ${q.grinds} rails ${q.rails} jumps ${q.jumps} on wall ${q.wallT.toFixed(1)}s gap med ${q.gapMed.toFixed(1)} max ${q.gapMax.toFixed(1)}${q.bails.length ? ' BAILS ' + q.bails.join(' ') : ''}`);
  }
}
if (!process.argv.slice(2).length || keys.includes('lr_rampart')) {
  const R = vm.runInContext('lrRules()', sb);
  const ok1 = R.climb < 3, ok2 = R.offTop.air && R.offTop.endZ === 0;
  console.log((ok1 ? 'ok   ' : 'FAIL ') + 'a rider below the wall cannot ride up its face (highest on it: ' + R.climb.toFixed(1) + ')');
  console.log((ok2 ? 'ok   ' : 'FAIL ') + 'riding off the top drops you to the snow (in the air: ' + R.offTop.air + ', ends on the wall at z ' + R.offTop.endZ + ')');
  if (!ok1) fail++; if (!ok2) fail++;
}
process.exit(fail ? 1 : 0);
