// Headless: how much warning does a player get, and is it enough to get out of the way?
//   node test/sight.js                 (all courses, phone sideways + phone upright + desktop)
//   VIEW=side|up|desk COURSE=0 LANES=5 REACT=0.5 BOOST=1 JSON=out.json node test/sight.js
// Two measures per course and screen, using the game's own camera (56_cam.js):
//   warning  for each solid thing within 45 units of the rider's line: seconds from its first sign on screen (its
//            foot, or the paint on the snow in front of it, 58_cues.js) to reaching it. Median, the worst tenth, and the
//            median for surprises: things with a clear stretch before them, the ones nothing else prepares you for
//   crashes  a "first-timer": rides one lane, knows ONLY what has been on screen for REACT seconds (default 0.5), then
//            steers for the nearest clear lane with a held thumb (0.55 lean). Things it runs into, per minute of riding
// BOOST=1 holds boost whenever the first-timer isn't steering (the fast case). It doesn't know the course, plan a line or use rails, so this is about sight, not skill (test/human.js is about hands).
// Courses run in parallel, one process each.
'use strict';
const { spawn } = require('child_process'), os = require('os'), fs = require('fs');
const LOAD = require('./_load.js');
const VIEWS = { side: ['phone sideways', 915, 412, 2.625, 1.15], up: ['phone upright', 412, 915, 2.625, 1.15], desk: ['desktop', 1440, 900, 2, 1] };
const N_COURSES = 10;
if (process.env.SIGHT_CHILD == null) {
  const list = process.env.COURSE ? process.env.COURSE.split(',').map(Number) : [...Array(N_COURSES).keys()], out = {};
  let next = 0, live = 0;
  const go = () => {
    while (live < Math.max(1, os.cpus().length - 1) && next < list.length) {
      const c = list[next++]; let buf = ''; live++;
      const p = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { SIGHT_CHILD: String(c) }), stdio: ['ignore', 'pipe', 'inherit'] });
      p.stdout.on('data', d => { buf += d; });
      p.on('close', (code) => { live--; if (code) process.exitCode = 1; else out[c] = JSON.parse(buf); if (live || next < list.length) go(); else report(out); });
    }
  };
  const report = (o) => {
    const q = (a, p) => a.length ? a[Math.floor((a.length - 1) * p)] : 0;
    const sum = {};
    for (const c of list) for (const row of o[c] || []) {
      row.warn.sort((a, b) => a - b); row.speed.sort((a, b) => a - b);
      const S = sum[row.view] || (sum[row.view] = { warn: [], sur: [], hits: 0, min: 0 });
      S.warn.push(...row.warn); S.sur.push(...row.sur); S.hits += row.hits; S.min += row.min;
      console.log(`${row.id.padEnd(9)} ${VIEWS[row.view][0].padEnd(15)} speed ${q(row.speed, 0.5).toFixed(0).padStart(3)}  warning median ${q(row.warn, 0.5).toFixed(2)} s  worst tenth ${q(row.warn, 0.1).toFixed(2)} s  surprises ${q(row.sur.sort((a, b) => a - b), 0.5).toFixed(2)} s   crashes ${(row.hits / row.min).toFixed(1)}/min` + (process.env.DBG ? '  ' + JSON.stringify(row.where) : ''));
    }
    for (const v in sum) { const S = sum[v]; S.warn.sort((a, b) => a - b); console.log(`ALL       ${VIEWS[v][0].padEnd(15)}            warning median ${q(S.warn, 0.5).toFixed(2)} s  worst tenth ${q(S.warn, 0.1).toFixed(2)} s  surprises ${q(S.sur.sort((a, b) => a - b), 0.5).toFixed(2)} s   crashes ${(S.hits / S.min).toFixed(1)}/min`); }
    if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(o));
  };
  go();
} else {
  const vm = require('vm'), sandbox = LOAD.sandbox({ VIEWS });
  vm.runInContext(LOAD.simCode() + `
;{
  Math.random = mulberry32(5); // camera shake
  const ci = +process.env.SIGHT_CHILD, C = buildCourse(COURSES[ci]), W = buildWorld(C), out = [];
  const REACT = +(process.env.REACT || 0.5), LANES = +(process.env.LANES || 5), REACH = 45;
  // everything solid you can ride into, by course position
  const solids = [];
  for (let o = 0; o < W.ox.length; o++) {
    if (!W.ocol[o] || W.ofl[o] & (OB_NOCOL | OB_HANG | OB_BOUNCE | OB_KNOCK)) continue;
    const q = locateAny(C, W.ox[o], W.oy[o]); if (q.i < 0 || Math.abs(q.lat) > C.hw[q.i] || q.s < C.startS + 200 || q.s > C.finishS - 100) continue;
    solids.push({ o, x: W.ox[o], y: W.oy[o], s: q.s, lat: q.lat, r: W.ocol[o] + 4 });
  }
  for (const q of C.F.tor) { const P = trackPoint(C, q.s, q.lat); solids.push({ o: -1, x: P.x, y: P.y, s: q.s, lat: q.lat, r: q.r + 4 }); }
  solids.sort((a, b) => a.s - b.s);
  // a surprise: nothing else solid for 260 units before it (60 either side), and standing in the run, not at its edge
  solids.forEach((q, k) => { q.sur = C.hw[clamp(Math.round(q.s / STEP), 0, C.n - 1)] - Math.abs(q.lat) > 26; for (let j = k - 1; j >= 0 && solids[j].s > q.s - 260; j--) if (q.s - solids[j].s > 30 && Math.abs(solids[j].lat - q.lat) < 60) q.sur = false; });
  // the paint in front of solid things (58_cues.js), if this build has it: each solid's earliest sign
for (const q of solids) for (const g of C.gores || []) if (q.s - q.r > g.s1 - 12 && q.s - q.r < g.s1 + 62 && Math.abs(q.lat - g.lat) < g.hw + q.r) { const P = trackPoint(C, g.s0 + 16, g.lat); q.px = P.x; q.py = P.y; }
  for (const view of (process.env.VIEW || 'side,up,desk').split(',')) {
    const [, cw, ch, dpr, leadK] = VIEWS[view];
    V.view = C.def.view || 1; viewSize(cw, ch, dpr); V.leadK = leadK;
    const row = { id: C.def.id, view, warn: [], sur: [], speed: [], hits: 0, min: 0, where: {} };
    for (let ln = 0; ln < LANES; ln++) {
      for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE;
      const run = makeRun(C, W), r = run.rider, frac = LANES > 1 ? (ln / (LANES - 1) - 0.5) * 1.2 : 0, G = { C, run, rx: r.x, ry: r.y };
      r.bot = true; r.hype = 0;
      const seen = new Map(), counted = new Set(), gone = new Set();
      let goal = frac * 100, lane = frac, st = 0, i0 = 0;
      cam.ang = C.a[r.i]; updateCam(G, 0, true); camMatrix();
      while (!run.done && run.t < 260) {
        const inp = { steer: 0, up: true, down: false, jump: false, grab: false, boost: false };
        if (run.live) {
          if (!(run.step & 1)) {
            G.rx = r.x; G.ry = r.y; updateCam(G, 1 / 60, false); cam.sx = cam.sy = 0; camMatrix();
            const on = (x, y) => { const sx = scrX(x, y), sy = scrY(x, y); return sx > 4 && sx < V.W - 4 && sy > 8 && sy < V.H; };
            while (i0 < solids.length && solids[i0].s < r.s - 40) i0++;
            for (let k = i0; k < solids.length && solids[k].s < r.s + 1100; k++) {
              const q = solids[k]; if (seen.has(k)) continue;
              if (on(q.x, q.y) || q.px && on(q.px, q.py)) seen.set(k, { t: run.t, lat: r.lat, v: Math.max(120, r.speed) });
            }
          }
          for (let k = i0; k < solids.length && solids[k].s < r.s + 20; k++) if (!counted.has(k) && solids[k].s <= r.s) {
            counted.add(k); const q = solids[k], sn = seen.get(k);
            if (Math.abs(q.lat - r.lat) < REACH && r.bail <= 0 && !r.rail) { const w = sn ? run.t - sn.t : 0; row.warn.push(w); if (q.sur) row.sur.push(w); }
          }
          row.min += DT / 60; if (!(run.step & 31) && r.bail <= 0) row.speed.push(Math.round(r.speed));
          // steer for a lane clear of what has been noticed
          if (!r.air && !r.rail && r.bail <= 0) {
            const hw = C.hw[r.i], near = [];
            for (let k = i0; k < solids.length && solids[k].s < r.s + 700; k++) { const q = solids[k], sn = seen.get(k); if (q.s > r.s - 6 && sn && run.t - sn.t >= REACT) near.push(q); }
            const soon = near.length ? near[0].s : 0, clear = (l) => !near.some(q => q.s < soon + 160 && Math.abs(q.lat - l) < q.r + 7);
            goal = clamp(lane * 100, -hw + 24, hw - 24);
            if (!clear(goal)) { // the nearest clear lane to where you are now
              let best = goal, bd = Infinity;
              for (let l = -hw + 14; l <= hw - 14; l += 6) if (clear(l)) { const d = Math.abs(l - r.lat) + Math.abs(l - goal) * 0.2; if (d < bd) { bd = d; best = l; } }
              goal = best;
            }
            const j = Math.min(C.n - 1, r.i + 6), want = C.a[j] + clamp((goal - r.lat) * 0.016, -0.6, 0.6), e = angDiff(want, r.sw ? r.a + Math.PI : r.a);
            st = Math.abs(e) > (st ? 0.05 : 0.12) ? Math.sign(e) * 0.55 : 0; inp.steer = st; inp.up = !st;
            if (process.env.BOOST && !st) { inp.boost = true; r.hype = 1; }
            // a crevasse coming up on screen: pop it (this measures solid things, not jumps)
            if (C.F.crack.length && C.F.crack.some(c => { const d = crackEdge(c, r.lat) - r.s; return d > 8 && d < 130 && r.lat > c.l0 - 10 && r.lat < c.l1 + 10; })) { const d = Math.min(...C.F.crack.map(c => crackEdge(c, r.lat) - r.s).filter(d => d > 0)); inp.jump = d > 26; }
          }
        }
        stepRun(run, inp);
        // one crash per solid thing: it is cleared away after, so a respawn right behind it can't count it again
        for (const e of r.events) if (run.live && (e.k === 'scrape' || e.k === 'bail' && /^(hit|tor)/.test(e.why || ''))) {
          let hit = -1, bd = 12;
          for (let k = Math.max(0, i0 - 40); k < solids.length && solids[k].s < r.s + 120; k++) { const q = solids[k], d = Math.hypot(q.x - r.x, q.y - r.y) - q.r; if (d < bd && !gone.has(k)) { bd = d; hit = k; } }
          if (hit < 0) continue; // a gorge or rampart wall's shove, not a thing in the way
          gone.add(hit); if (solids[hit].o >= 0) W.ofl[solids[hit].o] |= OB_GONE;
          row.hits++; const w = (e.why || 'scrape') + '@' + Math.round(solids[hit].s / 100) * 100; row.where[w] = (row.where[w] || 0) + 1;
        }
        r.events.length = 0;
      }
    }
    out.push(row);
  }
  console.log(JSON.stringify(out));
}`, sandbox);
}
