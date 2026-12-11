// Headless: a level crossing (Pxing) ridden by both bots at 24 train phases. The bots must never meet
// the train; with their brake planner switched off, some phases must end in a train wipeout (the
// train is solid). node test/crossing.js
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
const C = buildCourse({ id: 'xing', name: 'xing', script: 'w130 g0.25 s900 Pxing@0 s700', seed: 5, tod: 'day' });
const W = buildWorld(C);
const L = W.lifts.find(q => q.grade);
let fail = 0;
const ride = (skill, ph, brakes) => {
  const run = makeRun(C, W), r = run.rider, mem = {}; r.hype = 0; L.phase = ph;
  const keep = botTrainBrake; if (!brakes) botTrainBrake = () => false;
  let bails = [], waited = 0;
  while (!run.done && run.t < 120) {
    const inp = botInput(C, r, skill, mem);
    if (brakes && inp.down && Math.abs(L.s - r.s) < 600) waited += DT;
    stepRun(run, inp);
    for (const e of r.events) if (e.k === 'bail') bails.push((e.why || e.msg || '?'));
    r.events.length = 0;
  }
  botTrainBrake = keep;
  return { done: run.done, time: run.done ? run.time : 0, bails, waited };
};
for (const skill of ['clean', 'pro']) {
  let line = skill.padEnd(6), hitsOff = 0;
  for (let k = 0; k < 24; k++) {
    const ph = k * 0.75, a = ride(skill, ph, true), b = ride(skill, ph, false);
    if (!a.done || a.bails.length) fail = 1;
    if (b.bails.some(x => /train/.test(x))) hitsOff++;
    line += ' ' + (a.bails.length ? 'BAIL' : a.waited > 0.05 ? 'wait' + a.waited.toFixed(1) : 'ok');
  }
  console.log(line + ' | without brakes: train wipeouts in ' + hitsOff + '/24');
  if (!hitsOff) fail = 1;
}
process.exit(fail);
`;
vm.runInContext(code, sandbox);
