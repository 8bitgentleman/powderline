// Headless: a human-modelled player (test/human.js's model) races the five CPU rivals, with the game's own
// place rule (race + style points, raceStandings; the finish-order place in brackets) and
// catch-up moods and shoulder bumps (raceStep). Reports per rider: time, place, tricks, trick points, boost
// seconds, tuck share, mean speed. Player variants: PLAY=bot (boosts and tricks like the pro bot), noboost
// (never presses boost: hype just fills), notrick (no spins, flips or grabs), both (neither).
//   LEVEL=good|average RUNS=8 PLAY=bot node test/race_human.js [course]
const fs = require('fs'), vm = require('vm');
const LOAD = require('./_load.js');
const sandbox = LOAD.sandbox();
let code = LOAD.simCode();
code += `
if (process.env.PHSET) for (const kv of process.env.PHSET.split(',')) { const [k, v] = kv.split('='); PH[k] = +v; }
if (process.env.RIVSET) for (const kv of process.env.RIVSET.split(',')) { const [k, v] = kv.split('='); for (const P of RIVALS) P[k] = +v; }
if (process.env.LVSET) for (const kv of process.env.LVSET.split(',')) { const [k, v] = kv.split('='); RIVAL_LEVELS.pro[k] = +v; }
const LEVELS = {
  average: { delay: 0.2,  noise: 0.3, lapse: 0.03, spinLate: 0.14, railDelay: 0.18, aim: 25 },
  good:    { delay: 0.14, noise: 0.15, lapse: 0.01, spinLate: 0.07, railDelay: 0.12, aim: 12 },
  great:   { delay: 0.1,  noise: 0.08, lapse: 0.005, spinLate: 0.05, railDelay: 0.08, aim: 6 },
};
const PLAY = process.env.PLAY || 'bot', L = LEVELS[process.env.LEVEL || 'good'], N = +(process.env.RUNS || 8), ONLY = process.argv[2];
function humanCtl(C, r, seed) {
  const rng = mulberry32(seed), q = [], d = Math.round(L.delay / DT), dr = Math.round(L.railDelay / DT), mem = {};
  let ou = 0, aimOff = 0, lapseT = 0, held = null, keyLR = 0, late = 0;
  return () => {
    const want = botInput(C, r, 'pro', mem);
    if (PLAY === 'notrick' || PLAY === 'both') { if (r.air) { want.steer = 0; want.grab = false; want.down = false; } mem.plan = 0; }
    if (PLAY === 'noboost' || PLAY === 'both') want.boost = false;
    if (PLAY === 'notuck') want.up = false; // Matt's logs: 2-5% tuck on a pad (stick up is tuck)
    q.push(want); if (q.length > 64) q.shift();
    let inp = Object.assign({}, q[Math.max(0, q.length - 1 - (r.rail ? dr : r.air ? 0 : d))]);
    if (!r.air && !r.rail) inp.jump = q[Math.max(0, q.length - 1 - Math.round(L.spinLate / DT))].jump;
    ou += (-ou * 2 + (rng() - 0.5) * 2 * L.noise * 6) * DT;
    aimOff += (-aimOff * 0.5 + (rng() - 0.5) * L.aim * 2) * DT;
    let st = inp.steer + ou + (r.air || r.rail ? 0 : aimOff * 0.004);
    if (lapseT > 0) { lapseT -= DT; inp = held; }
    else if (!r.air && !r.rail && rng() < L.lapse * DT * 4) { lapseT = 0.25 + rng() * 0.5; held = Object.assign({}, inp); }
    else {
      if (r.rail) keyLR = Math.abs(st) > 0.35 ? Math.sign(st) : 0;
      else keyLR = Math.abs(st) > (keyLR ? 0.2 : 0.45) ? Math.sign(st) : 0;
      inp.steer = keyLR;
      if (r.air) { if (inp.steer) late = L.spinLate * (0.5 + rng()); else if (late > 0) { late -= DT; inp.steer = Math.sign(r.spinRate) || 0; } }
      else late = 0;
    }
    return inp;
  };
}
const fresh = (W) => { if (W) { for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE; W.knocked.length = 0; } };
for (const def of COURSES) {
  if (ONLY && def.id !== ONLY) continue;
  const C = buildCourse(def), W = buildWorld(C);
  SIM_W = W;
  const pro = simulateBot(C, 'pro', 400, W).time; fresh(W);
  const names = ['You'].concat(RIVALS.map(P => P.name)), st = {};
  for (const n of names) st[n] = { t: [], place: [], racePl: [], score: 0, tricks: 0, pts: 0, stomp: 0, boostT: 0, tuckT: 0, T: 0, sp: 0, bails: 0, hypeTrick: 0, wins: 0 };
  for (let k = 0; k < N; k++) {
    const seed = 101 + k * 37;
    fresh(W);
    const run = makeRun(C, W, { grid: RACE_GRID[0] }), me = run.rider; me.hype = 0;
    const ctl = humanCtl(C, me, 1000 + k * 7919);
    const G = { C, W, run, attract: false }; raceStart(G, seed);
    const riders = [['You', run]].concat(G.rivals.map(v => [v.P.name, v.run]));
    for (let step = 0; step < 120 * 400 && riders.some(x => !x[1].done); step++) {
      SIM_T = run.t;
      stepRun(run, run.done ? null : ctl());
      // raceStep, but reading each rival's events before they are cleared
      const Lr = G.rivals;
      if ((G.raceN++ % 60) === 0) for (const v of Lr) rivalMood(v, run.live ? (v.run.rider.s - me.s) / Math.max(200, speedOf(me)) : null);
      for (const v of Lr) {
        let inp = v.run.done ? null : rivalInput(v);
        // BAND experiments (not game code): 1 = choice rubber band on every rival (ahead of you by more than DZ s: no
        // tuck or boost, past 2.5 s carve to your speed); 2 = 1 plus a TM-style pull on the nearest rival only
        if (inp && process.env.BAND && run.live && !run.done) {
          const r = v.run.rider, spd = Math.max(200, speedOf(me)), gap = (r.s - me.s) / spd, DZ = +(process.env.DZ || 0.8);
          if (!r.air && !r.rail && gap > DZ) { inp.up = false; inp.boost = false; if (gap > 2.5 && speedOf(r) > speedOf(me)) inp.down = true; }
        }
        if (v.run.done) stepRun(v.run, null); else stepRun(v.run, inp);
      }
      if (process.env.BAND === '2' && run.live && !run.done && !me.air && !me.rail) {
        // TM: one paired rival within 60 units of track, a = clamp(9 gap + 6 dv, -10, 10) per s at 1.5 tuck; scaled to ours
        let best = null, bd = 1e9; for (const v of Lr) { const r = v.run.rider; const d = Math.abs(r.s - me.s); if (!v.run.done && !r.air && !r.rail && r.bail <= 0 && d < bd) { bd = d; best = r; } }
        if (best && bd < 240) { const sp = Math.max(1, speedOf(best)), ux = best.vx / sp, uy = best.vy / sp, dv = speedOf(me) - sp;
          const a = clamp(1.2 * (me.s - best.s) + 1.0 * dv, -+(process.env.PULL || 80), +(process.env.PULL || 80)); best.vx += ux * a * DT; best.vy += uy * a * DT; }
      }
      raceBump([me].concat(Lr.map(v => v.run.rider)), me);
      for (const [n, R] of riders) {
        const r = R.rider, s = st[n];
        if (R.live && !R.done) { s.T += DT; s.sp += speedOf(r) * DT; if (r.boosting) s.boostT += DT; if (r.tuck && !r.air && !r.rail) s.tuckT += DT; }
        for (const e of r.events) {
          if (e.k === 'trick') { s.tricks++; s.pts += e.pts; s.hypeTrick += e.pts / 2600; if (e.stomp) s.stomp++; }
          if (e.k === 'bail') s.bails++;
        }
        r.events.length = 0;
      }
    }
    // place by race + style points (raceStandings, as the game), and the finish-order place beside it
    const fin = raceStandings(riders.filter(x => x[1].done).sort((a, b) => a[1].time - b[1].time).map(x => ({ n: x[0], score: x[1].rider.score })));
    for (const [n, R] of riders) { const s = st[n]; if (!R.done) continue; s.t.push(R.time); const e = fin.find(x => x.n === n), p = fin.indexOf(e) + 1; s.place.push(p); s.racePl.push(e.racePl); s.score += R.rider.score; if (p === 1) s.wins++; }
  }
  console.log(def.name + '  pro bot ' + (pro || 0).toFixed(1) + ' s  | player ' + (process.env.LEVEL || 'good') + '/' + PLAY + ', ' + N + ' races' + (process.env.RIVSET ? ' RIVSET ' + process.env.RIVSET : '') + (process.env.PHSET ? ' PHSET ' + process.env.PHSET : '') + (process.env.LVSET ? ' LVSET ' + process.env.LVSET : '') + (process.env.BAND ? ' BAND ' + process.env.BAND : ''));
  console.log('  rider  time   (best-worst)    place (race)  wins  score/run  tricks  pts/run  stomps  hype-from-tricks  boost s  tuck%  avg speed  bails');
  for (const n of names) {
    const s = st[n], m = s.t.length || 1, avg = s.t.reduce((a, b) => a + b, 0) / m;
    console.log('  ' + n.padEnd(5) + ' ' + avg.toFixed(1).padStart(6) + ' (' + Math.min(...s.t).toFixed(1) + '-' + Math.max(...s.t).toFixed(1) + ')  ' + (s.place.reduce((a, b) => a + b, 0) / m).toFixed(1).padStart(4) + ' (' + (s.racePl.reduce((a, b) => a + b, 0) / m).toFixed(1) + ')  ' + String(s.wins).padStart(4) + '  ' + (s.score / m).toFixed(0).padStart(9) + '  ' + (s.tricks / N).toFixed(0).padStart(6) + '  ' + (s.pts / N).toFixed(0).padStart(7) + '  ' + (s.stomp / N).toFixed(1).padStart(6) + '  ' + (s.hypeTrick / N).toFixed(2).padStart(16) + '  ' + (s.boostT / N).toFixed(1).padStart(7) + '  ' + (100 * s.tuckT / Math.max(1, s.T)).toFixed(0).padStart(5) + '  ' + (s.sp / Math.max(1, s.T)).toFixed(0).padStart(9) + '  ' + (s.bails / N).toFixed(1).padStart(5));
  }
}
`;
vm.runInContext(code, sandbox);
