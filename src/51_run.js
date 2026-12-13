// ==== 51_run.js ====
// A run: countdown, start grid, gates and splits, finish and the finish corral. Moved out of 50_sim.js
// unchanged (2026-12-13) so the rider physics, the run and the bots can be edited by different threads.
// Sim code: deterministic, fixed step, no rendering.

// ----- a run: countdown, gates, finish -----
function makeRun(C, W, opts) {
  opts = opts || {};
  const run = { C, W, step: 0, t: -3.2, live: false, done: false, rider: makeRider(C, 'player'), splits: [], ghostRec: [], opts };
  if (opts.grid) { const P = gridPoint(run); Object.assign(run.rider, { x: P.x, y: P.y, px: P.x, py: P.y }); } // a race: its slot in the row on the start line (52_rivals.js)
  refreshNear(C, run.rider);
  return run;
}

// where a rider waits through the countdown: the start line, or its slot on a race grid (opts.grid: { lat, back })
function gridPoint(run) { const g = run.opts.grid; return trackPoint(run.C, run.C.startS - 30 - (g ? g.back : 0), g ? g.lat : 0); }

function stepRun(run, inp) {
  const { C, W } = run, r = run.rider;
  run.step++;
  run.t += DT; SIM_T = run.t;
  if (W) W.t = run.t;
  SIM_W = W; // the bot planner reads movers through this
  if (!run.live && !run.done && run.t >= 0) { run.live = true; const a = C.a[r.i]; r.vx = Math.cos(a) * 110; r.vy = Math.sin(a) * 110; emit(r, { k: 'go' }); }
  if (!run.live && !run.done) { inp = { steer: 0, up: false, down: false, jump: inp.jump, grab: false, boost: false }; }
  if (run.done) inp = finishInput(C, r);
  stepRider(C, W, r, inp, run);
  if (run.done && !r.air && r.bail <= 0 && speedOf(r) < 16) { r.vx *= 0.9; r.vy *= 0.9; } // settle: stand still, don't creep
  if (run.done) corralFence(C, r);
  if (run.done && r.s > C.len - 90) { const k = r.s > C.len - 30 ? 0.5 : 0.85; r.vx *= k; r.vy *= k; } // the corral's end: never off the drawn world
  if (!run.live) { if (!run.done) { const P = gridPoint(run); r.x = r.px = P.x; r.y = r.py = P.y; r.vx = r.vy = 0; } }
  // gates
  if (run.live) {
    const g = C.F.gate[r.nextGate];
    if (g && r.s >= g.s && g.s > C.startS + 50) { run.splits.push(run.t); emit(r, { k: 'split', idx: r.splits.length, t: run.t, gi: r.nextGate }); r.splits.push(run.t); r.nextGate++; }
    else if (g && g.s <= C.startS + 50) r.nextGate++;
    if (r.s >= C.finishS) {
      // interpolate the crossing inside the step
      const prevS = r.s - (speedOf(r) * DT);
      const frac = clamp((C.finishS - prevS) / Math.max(1e-6, r.s - prevS), 0, 1);
      run.time = run.t - DT + frac * DT;
      run.live = false; run.done = true;
      // bank what is pending
      if (r.combo.mult) { r.score += r.combo.pts * r.combo.mult; emit(r, { k: 'bank', pts: r.combo.pts * r.combo.mult, mult: r.combo.mult }); r.combo.mult = 0; r.combo.pts = 0; }
      emit(r, { k: 'finish', t: run.time });
    }
    // ghost: record every 4th step
    if ((run.step & 3) === 0) run.ghostRec.push(Math.round(r.x), Math.round(r.y), Math.round(r.a * 100), Math.round(r.z), r.air ? (r.grab >= 0 ? 2 : 1) : (r.rail ? 3 : r.bail ? 4 : 0), Math.round(r.flip * 100));
  }
}

// Past the finish line the run drives itself: carve across toward the middle of the corral and stand on the
// edge (brake) into a hockey stop, linking turns back if it drifts toward a side. The corral is flat
// (FINISH_FLAT in 40_course), so this always comes to rest on drawn snow.
// past the line the corral's side fences hold: they are knock-over net, so a finished rider carving across used to flatten
// them and come to rest on or outside the fence. Within 16 of the edge the outward part of the speed goes, and a rider
// further out is eased back in. Only for finished riders, so no race time changes
function corralFence(C, r) {
  if (r.s < C.finishS) return;
  const a = C.a[r.i], nx = -Math.sin(a), ny = Math.cos(a), sg = Math.sign(r.lat), over = Math.abs(r.lat) - (C.hw[r.i] - 16);
  if (over <= 0) return;
  const vo = (r.vx * nx + r.vy * ny) * sg;
  if (vo > 0) { r.vx -= nx * sg * vo; r.vy -= ny * sg * vo; }
  if (over > 2) { const k = Math.min(over - 2, 1.5); r.x -= nx * sg * k; r.y -= ny * sg * k; r.px -= nx * sg * k; r.py -= ny * sg * k; }
}
function finishInput(C, r) {
  // in the air (a jump over the line): hands off, land straight; steering there would spin you into a bail
  if (r.air || r.rail) return { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
  const sp = speedOf(r), i = r.i, ta = C.a[i], hw = C.hw[i];
  if (!r.finSide) r.finSide = r.lat > 0 ? -1 : 1;
  if (Math.abs(r.lat) > hw * 0.6) r.finSide = -Math.sign(r.lat); // near a fence: always back toward the middle
  if (r.lat * r.finSide > hw * 0.35) r.finSide = -r.finSide;
  // the slower, the more across the hill: the last of the speed goes in a sideways skid
  const want = ta + r.finSide * (sp > 260 ? 0.9 : sp > 80 ? 1.25 : 1.45);
  const steer = sp < 8 ? 0 : clamp(angDiff(want, r.a) * 2.5, -1, 1);
  return { steer, up: false, down: true, jump: false, grab: false, boost: false };
}
