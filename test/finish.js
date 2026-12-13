// Headless: cross every course's finish line at 300/750/1000, from edge to edge, on the snow and in the air,
// and check the rider carves to a stop inside the finish corral (finishInput, FINISH_* in 40_course) with no
// crash, never off the drawn world, and at rest at least 14 inside the edge (the side fences stand at 6). node test/finish.js
// where does the rider stop after the finish line? bot to the line, then player-ish input for 1.6 s, then brake (results)
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
let fail = 0;
for (const def of COURSES) {
  const C = buildCourse(def), W = buildWorld(C), out = [];
  for (const sp of [300, 750, 1000]) for (const lf of [-0.95, -0.5, 0, 0.6, 0.95]) for (const air of [0, 1]) {
    const run = makeRun(C, W), r = run.rider, s0 = C.finishS - 60, hw = C.hw[Math.round(s0 / STEP)], lat = lf * hw, P = trackPoint(C, s0, lat);
    r.i = Math.round(s0 / STEP); r.x = r.px = P.x; r.y = r.py = P.y; r.a = r.pa = P.a + lf * 0.2; r.vx = Math.cos(r.a) * sp; r.vy = Math.sin(r.a) * sp; run.live = true; run.t = 0; r.z = terrainSL(C, s0, lat);
    refreshNear(C, r); if (air) launch(r, 200, 'pop');
    let maxS = 0, maxLat = 0, bails = 0, t = 0;
    for (; t < 14; t += DT) { stepRun(run, { steer: 0, up: false, down: false, jump: false, grab: false, boost: false }); if (run.done) { maxS = Math.max(maxS, r.s - C.finishS); maxLat = Math.max(maxLat, Math.abs(r.lat)); } for (const e of r.events) if (e.k === 'bail' && run.done) bails = e.why + '@' + (r.s - C.finishS | 0); r.events.length = 0; if (run.done && speedOf(r) < 1) break; }
    const endLat = Math.abs(r.lat); if (endLat > C.hw[r.i] - 14) { fail++; out.push("ONFENCE end lat " + (endLat|0) + "/" + (C.hw[r.i]|0)); } if (bails || speedOf(r) > 2 || r.s > C.len - 10 || (!air && maxLat > C.hw[r.i] + 10)) { fail++; out.push('FAIL'); }
    out.push(sp + '/' + lf + (air ? 'A' : '') + ': ' + (maxS | 0) + ' lat' + (maxLat | 0) + '/' + (C.hw[r.i] | 0) + (bails ? ' BAIL ' + bails : '') + ' ' + t.toFixed(1) + 's v' + speedOf(r).toFixed(1));
  }
  console.log(def.id, 'corral ends', C.len - C.finishS, '\\n  ' + out.join('\\n  '));
}
console.log(fail ? 'FAIL ' + fail : 'ok: every finish carves to a stop inside the corral'); process.exitCode = fail ? 1 : 0;
`;
vm.runInContext(code, sandbox);
