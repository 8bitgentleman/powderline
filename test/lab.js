// The test courses in src/49_lab.js: bots ride each one (times and every bail with its cause), and for
// ledges (E) a rider steered out over the edge must go down ("OVER THE EDGE") and come back on the shelf.
// Headless: node test/lab.js [name]
const fs = require("fs"), vm = require("vm"), path = ".";
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sb);
const files = fs.readdirSync(path + '/vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync(path + '/src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(path + '/' + f, 'utf8')).join('\n');
code += `
const only = process.argv[2];
for (const [name, def] of Object.entries(LAB)) {
  if (only && name !== only) continue;
  const C = buildCourse(def), W = buildWorld(C);
  console.log(name, 'length', C.len | 0, 'holes: canyons', C.F.crack.filter(c => c.deep).length, 'ledges', C.F.ledge.length);
  for (const skill of ['clean', 'pro']) {
    const run = makeRun(C, W), r = run.rider, mem = {}, bails = [];
    while (!run.done && run.t < 300) {
      stepRun(run, botInput(C, r, skill, mem));
      for (const e of r.events) if (e.k === 'bail') bails.push(e.msg + '@' + (r.s | 0) + '/' + (r.lat | 0));
      r.events.length = 0;
    }
    console.log(' ', skill, run.done ? run.t.toFixed(1) + ' s' : 'DNF', 'bails', bails.length, bails.join(' '));
  }
  // ledges: steer out over the edge
  for (const q of C.F.ledge) {
    const run = makeRun(C, W), r = run.rider, mem = {};
    let got = null;
    while (!run.done && run.t < 300 && r.s < q.s1) {
      const inp = botInput(C, r, 'clean', mem);
      if (r.s > (q.s0 + q.s1) / 2 && !r.air && r.bail <= 0) { inp.steer = q.side * (r.a - C.a[r.i]) * q.side < 0.5 ? q.side : 0; inp.jump = false; }
      stepRun(run, inp);
      for (const e of r.events) if (e.k === 'bail' && !got) got = e.msg + ' at lat ' + (r.lat | 0) + ' (hw ' + (C.hw[r.i] | 0) + ')';
      r.events.length = 0;
      if (got && r.bail <= 0) { stepRun(run, botInput(C, r, 'clean', mem)); break; }
    }
    console.log('  ledge', q.side > 0 ? 'right' : 'left', '@' + q.s0, got || 'NO FALL', 'back on at lat', r.lat | 0);
  }
}
`;
vm.runInContext(code, sb);
