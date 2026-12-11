// Headless: a "human-like" rider. The bots' own planner decides what to do, then a human model
// spoils it: a reaction delay, keyboard steering (full lock or nothing), wandering aim, lapses of
// attention, and spins and flips let go late. Reports bails by cause and medals against GAME.par.
//   node test/human.js            (average player, 8 runs per course, world on)
//   LEVEL=novice|average|good RUNS=12 COURSE=0 SKILL=clean|pro node test/human.js
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
// GAME.par copied from 90_main.js (keep in step)
const main = fs.readFileSync('src/90_main.js', 'utf8');
const parSrc = main.match(/par\(i\) \{[\s\S]*?\n  \},/)[0];
code += `
if (process.env.PHSET) for (const kv of process.env.PHSET.split(',')) { const [k, v] = kv.split('='); PH[k] = +v; }
const LEVELS = {
  novice:  { delay: 0.28, noise: 0.5, lapse: 0.06, spinLate: 0.22, railDelay: 0.24, aim: 40 },
  decent:  { delay: 0.24, noise: 0.4, lapse: 0.045, spinLate: 0.18, railDelay: 0.21, aim: 32 },
  average: { delay: 0.2,  noise: 0.3, lapse: 0.03, spinLate: 0.14, railDelay: 0.18, aim: 25 },
  good:    { delay: 0.14, noise: 0.15, lapse: 0.01, spinLate: 0.07, railDelay: 0.12, aim: 12 },
};
const WS = [];
const PARGAME = { pars: {}, course: (i) => ({ C: CS[i] }), world: (i) => WS[i] || (WS[i] = buildWorld(CS[i])), ${parSrc} };
const CS = COURSES.map(d => buildCourse(d));
function human(C, W, L, seed, skill) {
  const rng = mulberry32(seed);
  const run = makeRun(C, W), r = run.rider, mem = {};
  r.hype = 0;
  const q = [], d = Math.round(L.delay / DT), dr = Math.round(L.railDelay / DT);
  let carryS = 0, carryT = 0, ou = 0, aimOff = 0, lapseT = 0, held = null, keyLR = 0, late = 0;
  const why = {}, where = []; let bails = 0;
  while (!run.done && run.t < 400) {
    const want = botInput(C, r, skill, mem);
    q.push(want); if (q.length > 64) q.shift();
    // what the hand does now: what the eye decided a reaction time ago (rails: their own delay)
    let inp = Object.assign({}, q[Math.max(0, q.length - 1 - (r.rail ? dr : r.air ? 0 : d))]);
    // pops are timed by eye against something seen coming (a lip, a crack), so they run only spinLate behind
    if (!r.air && !r.rail) inp.jump = q[Math.max(0, q.length - 1 - Math.round(L.spinLate / DT))].jump;
    // wandering aim and noise on the stick
    ou += (-ou * 2 + (rng() - 0.5) * 2 * L.noise * 6) * DT;
    aimOff += (-aimOff * 0.5 + (rng() - 0.5) * L.aim * 2) * DT;
    let st = inp.steer + ou + (r.air || r.rail ? 0 : aimOff * 0.004);
    // lapses: keep doing whatever the hands were doing
    if (lapseT > 0) { lapseT -= DT; inp = held; }
    else if (!r.air && !r.rail && rng() < L.lapse * DT * 4) { lapseT = 0.25 + rng() * 0.5; held = Object.assign({}, inp); }
    else {
      // keyboard: full lock or nothing, with a little hysteresis
      if (r.rail) keyLR = Math.abs(st) > 0.35 ? Math.sign(st) : 0;
      else keyLR = Math.abs(st) > (keyLR ? 0.2 : 0.45) ? Math.sign(st) : 0;
      inp.steer = keyLR;
      // in the air: let go of the spin late
      // touch-style: the carving thumb stays down off the lip for a moment (CARRY=1)
      if (process.env.CARRY && r.air && r.airT < carryT) inp.steer = carryS;
      else if (r.air) { if (inp.steer) late = L.spinLate * (0.5 + rng()); else if (late > 0) { late -= DT; inp.steer = Math.sign(r.spinRate) || 0; } }
      else { late = 0; carryS = inp.steer; carryT = rng() * 0.5; }
    }
    stepRun(run, inp);
    for (const e of r.events) if (e.k === 'bail') { bails++; why[e.why] = (why[e.why] || 0) + 1; where.push(e.why + '@' + r.s.toFixed(0)); }
    r.events.length = 0;
  }
  return { t: run.done ? run.time : null, bails, why, where, score: r.score };
}
const level = process.env.LEVEL || 'average', L = LEVELS[level], N = +(process.env.RUNS || 8), skill = process.env.SKILL || 'pro';
const all = {};
CS.forEach((C, ci) => {
  if (process.env.COURSE && +process.env.COURSE !== ci) return;
  const W = process.env.NOWORLD ? null : PARGAME.world(ci);
  const par = PARGAME.par(ci);
  const res = []; const why = {};
  for (let k = 0; k < N; k++) {
    if (W) { for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE; }
    const h = human(C, W, L, 1000 + k * 7919, skill); res.push(h);
    for (const w in h.why) { why[w] = (why[w] || 0) + h.why[w]; all[w] = (all[w] || 0) + h.why[w]; }
    if (process.env.DBG) console.log('   run', k, h.t && h.t.toFixed(1), 'bails', h.bails, h.where.join(' '));
  }
  const ts = res.map(h => h.t || 999).sort((a, b) => a - b), med = ts[Math.floor(ts.length / 2)];
  const medal = (t) => t <= par[3] ? 'G' : t <= par[2] ? 'S' : t <= par[1] ? 'B' : '-';
  console.log(C.def.name.padEnd(16) + ' par B/S/G ' + par.slice(1).join('/') + ' | ' + level + '/' + skill + ' median ' + med.toFixed(1) + ' best ' + ts[0].toFixed(1) + ' medals ' + res.map(h => medal(h.t || 999)).join('') + ' | bails/run ' + (res.reduce((a, h) => a + h.bails, 0) / N).toFixed(1));
  console.log('   causes ' + Object.entries(why).sort((a, b) => b[1] - a[1]).map(([w, n]) => w + ' ' + n).join(', '));
});
console.log('ALL causes ' + Object.entries(all).sort((a, b) => b[1] - a[1]).map(([w, n]) => w + ' ' + n).join(', '));
`;
vm.runInContext(code, sandbox);
