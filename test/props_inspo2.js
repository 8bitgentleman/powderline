// Headless: a straight test run with every prop from 48_props_inspo2.js placed, ridden by both bots
// with the world built. Prints bails and which prop rails got grinded. node test/props_inspo2.js
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
const script = process.env.PLS || 'w260 g0.25 s500 Ptram@0 s700 Pyuki@0 s700 Phoops@0 s800 Pfoot@0 s700 Plean@0 s700 Picicle@0 s700 Pwires@0 s800 Pburied@0 s1000 Pfoot@0:-1 s700 Plean@0:-1 s700 Picicle@0:-1 s700 Pwires@0:-1 s800 Pburied@0:-1 s1000';
const C = buildCourse({ id: 'props', name: 'props', script, seed: 5, tod: 'day' });
const W = buildWorld(C);
let fail = 0;
for (const skill of ['clean', 'pro']) {
  const run = makeRun(C, W), r = run.rider, mem = {}; r.hype = 0;
  const bails = [], hit = new Set(); let blades = 0;
  while (!run.done && run.t < 200) {
    stepRun(run, botInput(C, r, skill, mem));
    for (const e of r.events) { if (e.k === 'bail') bails.push((e.why || e.msg || '?') + '@' + r.s.toFixed(0)); if (e.k === 'grind' && e.on) hit.add(e.q); if (e.k === 'jump' && e.tag === 'blade') blades++; }
    r.events.length = 0;
  }
  console.log(skill.padEnd(6) + ' time ' + (run.done ? run.time.toFixed(2) : 'DNF') + ' bails ' + bails.length + ' ' + bails.join(' ') + ' | rails ' + hit.size + '/' + C.F.rail.length + ' props ' + C.F.prop.length + ' objects ' + W.ox.length + ' groomer launches ' + blades);
  if (!run.done || bails.length) fail = 1;
}
process.exit(fail);
`;
vm.runInContext(code, sandbox);
