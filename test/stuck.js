// Headless: nobody gets stuck. Three plain riders on the phone controls (86_easytouch.js), none of whom knows the course,
// ride every course down five lanes; what they hit stays standing (test/sight.js clears it away, so it can't see a loop).
// Counts crashes in a row at one spot. Exits 1 if anyone goes down more than MAX times running at the same place.
//   straight  keeps to the lane they are in (after a reset, the lane they are put back in), pops over crevasses
//   dodge     steers round solid things 0.8 s ahead, pops over crevasses, taps nothing on rails
//   tap       the same, but taps JUMP just before whatever is in the way, rail bars too
//   node test/stuck.js [course id ...]      no ids = every course, one process each
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), { spawn } = require('child_process'), LOAD = require('./_load.js');
// loops already known and not fixed yet: printed, not failed. Take a line out when its room is fixed
//   coast harbour  the slips' crevasses: a rider who pops with no run-up is put back to the same jump
const KNOWN = { coast: ['harbour'] };
const MAX = 4, sim = () => LOAD.simCode() + '\n' + fs.readFileSync(path.join(LOAD.ROOT, 'src/86_easytouch.js'), 'utf8');
if (process.env.STUCK_CHILD == null) {
  const sb = LOAD.sandbox(); vm.runInContext(sim(), sb);
  const all = vm.runInContext('COURSES.map(d => d.id)', sb), want = process.argv.slice(2), ids = want.length ? want : all;
  for (const id of ids) if (!all.includes(id)) throw new Error('no course ' + id);
  let next = 0, live = 0, bad = 0;
  const go = () => {
    while (live < Math.max(1, os.cpus().length - 1) && next < ids.length) {
      live++; const p = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { STUCK_CHILD: ids[next++] }), stdio: 'inherit' });
      p.on('close', c => { live--; if (c) bad++; if (live || next < ids.length) go(); else { console.log(bad ? 'FAIL: stuck on ' + bad + ' courses' : 'nobody gets stuck'); process.exitCode = bad ? 1 : 0; } });
    }
  };
  go();
} else {
  const sb = LOAD.sandbox({ ID: process.env.STUCK_CHILD, MAX, KNOWN });
  vm.runInContext(sim() + `;{
  const C = buildCourse(COURSES.find(d => d.id === ID)), W = buildWorld(C), sol = [], bars = [], spots = {};
  for (let o = 0; o < W.ox.length; o++) {
    if (!W.ocol[o] || W.ofl[o] & (OB_NOCOL | OB_HANG | OB_BOUNCE | OB_KNOCK)) continue;
    const q = locateAny(C, W.ox[o], W.oy[o]); if (q.i >= 0 && Math.abs(q.lat) < C.hw[q.i]) sol.push({ s: q.s, lat: q.lat, r: W.ocol[o] + 4 });
  }
  for (const t of C.F.tor) sol.push({ s: t.s, lat: t.lat, r: t.r + 4 });
  sol.sort((a, b) => a.s - b.s);
  const thumb = (x) => ({ id: 1, ox: 100, oy: 100, x: 100 + x, y: 100 });
  let worst = 0, crashes = 0, dnf = 0;
  for (const who of ['straight', 'dodge', 'tap']) for (const frac of [-0.7, -0.35, 0, 0.35, 0.7]) {
    for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE;
    const run = makeRun(C, W), r = run.rider; SIM_W = W;
    let line = null, i0 = 0, tapT = 0, at = -1e9, n = 0;
    while (!run.done && run.t < 300) {
      let stick = null, jump = false;
      if (run.live && r.bail <= 0) {
        const v = Math.max(150, r.speed), hw = C.hw[r.i];
        while (i0 > 0 && sol[i0 - 1].s > r.s - 4) i0--;
        while (i0 < sol.length && sol[i0].s < r.s - 4) i0++;
        const near = []; for (let k = i0; k < sol.length && sol[k].s < r.s + v * 0.8; k++) near.push(sol[k]);
        let goal = line == null ? frac * hw : clamp(line, -hw + 16, hw - 16);
        if (who === 'dodge') {
          const clear = (l) => !near.some(q => Math.abs(q.lat - l) < q.r + 6);
          if (!clear(goal)) { let b = goal, bd = Infinity; for (let l = -hw + 16; l <= hw - 16; l += 6) if (clear(l) && Math.abs(l - r.lat) < bd) { bd = Math.abs(l - r.lat); b = l; } goal = b; }
        }
        if (r.rail) { if (Math.abs(r.bal) > 0.3) stick = thumb(-Math.sign(r.bal) * 35); }
        else if (!r.air) { const e = angDiff(C.a[Math.min(C.n - 1, r.i + 6)] + clamp((goal - r.lat) * 0.016, -0.6, 0.6), r.sw ? r.a + Math.PI : r.a); if (Math.abs(e) > 0.1) stick = thumb(Math.sign(e) * 30); }
        if (who === 'tap' && tapT <= 0 && !r.air && (r.rail ? (r.rail.items || []).some(it => it.kind !== 'tok' && it.u - r.railU < r.railSpeed * 0.28 && it.u > r.railU) : near.some(q => q.s - q.r - r.s < v * 0.28 && q.s > r.s && Math.abs(q.lat - r.lat) < q.r))) tapT = 0.08;
        if (tapT > 0) { jump = !r.air; tapT -= DT; }
        else if (!r.air && !r.rail) { const d = Math.min(1e9, ...C.F.crack.filter(c => r.lat > c.l0 - 10 && r.lat < c.l1 + 10).map(c => crackEdge(c, r.lat) - r.s).filter(d => d > 0)); jump = d < 130 && d > 26; }
      }
      stepRun(run, ezRead(r, { stick, boost: false, jump, grab: false, ground: r.air ? terrainAt(C, r.x, r.y) : 0 }));
      for (const e of r.events) if (e.k === 'bail') {
        crashes++; n = Math.abs(r.bailS - at) < 200 ? n + 1 : 1; if (n === 1) at = r.bailS; worst = Math.max(worst, n);
        if (n > MAX) { const k = Math.round(at / 100) * 100 + ' ' + (e.why || e.msg) + ' (' + (roomAt(C, at) || {}).name + ')'; (spots[k] = spots[k] || new Set()).add(who); }
      }
      if (r.events.some(e => e.k === 'recover')) line = locate(C, r.x, r.y, r.i).lat; // put back: they ride on down that lane
      r.events.length = 0;
      if (n >= 12) break;
    }
    if (!run.done) dnf++;
  }
  const old = (k) => (KNOWN[ID] || []).some(n => k.endsWith('(' + n + ')')), bad = Object.keys(spots).filter(k => !old(k)).length;
  console.log((bad ? 'FAIL ' : 'ok   ') + ID.padEnd(9) + ' crashes a ride ' + (crashes / 15).toFixed(1).padStart(5) + '  most in a row at one spot ' + worst + '  not finished ' + dnf + '/15');
  for (const k in spots) console.log((old(k) ? '       known: stuck at ' : '       stuck at ') + k + ': ' + [...spots[k]].join(', '));
  process.exitCode = bad ? 1 : 0;
}`, sb);
}
