// Headless: a human-modelled player (test/human.js's model) races the five CPU rivals, with the game's own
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
// HYPE=combo: a trick's hype is scaled by the combo multiplier it lands at (stringing tricks fills the bar faster)
if (process.env.HYPE === 'combo') addTrick = function (r, t) {
  const c = r.combo; c.mult = Math.min(8, c.mult + 1); c.pts += t.pts; c.t = COMBO_HOLD; c.names.push(t.name);
  r.hype = Math.min(1, r.hype + t.pts * (1 + 0.5 * (c.mult - 1)) / (+process.env.HDIV || 2600));
  emit(r, { k: 'trick', name: t.name, pts: t.pts, mult: c.mult, sketchy: t.sketchy, stomp: !!t.stomp });
};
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
  for (const n of names) st[n] = { t: [], place: [], tricks: 0, pts: 0, stomp: 0, boostT: 0, tuckT: 0, T: 0, sp: 0, bails: 0, hypeTrick: 0, wins: 0 };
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
      for (const v of Lr) stepRun(v.run, v.run.done ? null : rivalInput(v));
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
    const fin = riders.filter(x => x[1].done).sort((a, b) => a[1].time - b[1].time);
    for (const [n, R] of riders) { const s = st[n]; if (!R.done) continue; s.t.push(R.time); const p = fin.findIndex(x => x[0] === n) + 1; s.place.push(p); if (p === 1) s.wins++; }
  }
  console.log(def.name + '  pro bot ' + pro.toFixed(1) + ' s  | player ' + (process.env.LEVEL || 'good') + '/' + PLAY + ', ' + N + ' races' + (process.env.RIVSET ? ' RIVSET ' + process.env.RIVSET : '') + (process.env.PHSET ? ' PHSET ' + process.env.PHSET : '') + (process.env.LVSET ? ' LVSET ' + process.env.LVSET : '') + (process.env.HYPE ? ' HYPE ' + process.env.HYPE : ''));
  console.log('  rider  time   (best-worst)    place  wins  tricks  pts/run  stomps  hype-from-tricks  boost s  tuck%  avg speed  bails');
  for (const n of names) {
    const s = st[n], m = s.t.length || 1, avg = s.t.reduce((a, b) => a + b, 0) / m;
    console.log('  ' + n.padEnd(5) + ' ' + avg.toFixed(1).padStart(6) + ' (' + Math.min(...s.t).toFixed(1) + '-' + Math.max(...s.t).toFixed(1) + ')  ' + (s.place.reduce((a, b) => a + b, 0) / m).toFixed(1).padStart(4) + '  ' + String(s.wins).padStart(4) + '  ' + (s.tricks / N).toFixed(0).padStart(6) + '  ' + (s.pts / N).toFixed(0).padStart(7) + '  ' + (s.stomp / N).toFixed(1).padStart(6) + '  ' + (s.hypeTrick / N).toFixed(2).padStart(16) + '  ' + (s.boostT / N).toFixed(1).padStart(7) + '  ' + (100 * s.tuckT / Math.max(1, s.T)).toFixed(0).padStart(5) + '  ' + (s.sp / Math.max(1, s.T)).toFixed(0).padStart(9) + '  ' + (s.bails / N).toFixed(1).padStart(5));
  }
}
`;
vm.runInContext(code, sandbox);
