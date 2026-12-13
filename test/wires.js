// Headless: ride straight under every Pwires on every course at several lats and speeds. Riding or tucked on
// the snow must never clip a wire (they sit over a roller on Neon Couloir); an ollie under them may. node test/wires.js
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
const kind = process.argv[2] || 'wires'; let fail = 0;
for (const def of COURSES) {
  const C = buildCourse(def), W = buildWorld(C);
  for (const p of C.F.prop.filter(p => p.kind === kind)) {
    const res = [];
    for (const sp of [250, 400, 550, 700]) for (const lat of [-120, -80, -40, 0, 40, 80, 120]) for (const mode of ['ride', 'tuck', 'jump']) {
      const run = makeRun(C, W), r = run.rider;
      run.live = true; run.t = 0;
      const P = trackPoint(C, p.s - 260, lat);
      r.x = r.px = P.x; r.y = r.py = P.y; r.i = Math.round((p.s - 260) / STEP); r.i = locate(C, P.x, P.y, r.i).i; r.gi = r.i; r.glat = lat; r.s = p.s - 260; r.a = r.pa = P.a; r.vx = Math.cos(P.a) * sp; r.vy = Math.sin(P.a) * sp;
      r.z = groundAt(C, r.x, r.y, r.i, r.kicks).z; refreshNear(C, r);
      let bailed = null, maxZ = 0;
      for (let k = 0; k < 120 && r.s < p.s + 160; k++) {
        const q = locate(C, r.x, r.y, r.i), st = Math.max(-1, Math.min(1, (q.lat - lat) * 0.05));
        const inp = { steer: 0, up: false, grab: false, boost: false, down: mode === 'tuck', jump: mode === 'jump' && Math.abs(r.s - (p.s - 60)) < 20 };
        stepRun(run, inp);
        for (const e of r.events) if (e.k === 'bail' && !bailed) bailed = (e.why || e.msg) + '@' + (r.s - p.s).toFixed(0) + ' z' + (r.z - terrainAt(C, r.x, r.y)).toFixed(1) + (r.air ? ' air' : '');
        r.events.length = 0;
      }
      if (bailed && mode !== 'jump' && Math.abs(lat) < C.hw[Math.round(p.s / STEP)] - 10) fail++;
      if (bailed) res.push(mode + ' sp' + sp + ' lat' + lat + ': ' + bailed);
    }
    console.log(def.id + ' ' + kind + ' s' + p.s + ' lat' + p.lat + ' bails ' + res.length + '/84');
    for (const x of res) console.log('   ' + x);
  }
}
console.log(fail ? 'FAIL ' + fail + ' ground riders clipped' : 'ok: no ground rider on the piste clips a wire'); process.exitCode = fail ? 1 : 0;
`;
vm.runInContext(code, sandbox);
