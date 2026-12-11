// Headless: a straight test run with every prop from 36_props_more.js placed, ridden by both bots
// with the world built. Prints bails and which prop rails got grinded. node test/props_ride.js
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
const script = 'w130 g0.25 s400 Psign@-110 Ppad@-200 s300 Pcarpet@0 s400 Pdeck@0:280 s300 Pchev@-60:-1 s200 Pcave@0 s400 Pbridge@0:280 s300 Pcrane@-150 Ppump@170 s300 Proad@0:300 s300 Pstation@-190 Pcamp@200 s300 Pcarpet@40:2 s500 Pgroomer@0 s700 Ptrestle@0 s300 Pstilts@0 s300 Ppower@0 s300 Pliftx@0 s300 Pstilts@40 s500 Premnant@-30 s300 Pramp@20 s400 Pskijump s100 Plane@0 s500 Pslalom@0 s600 Pxing@0 s700 Pdock@0 s400 Ptop@0 s500';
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
