// Ice caves (63_cave.js): bots through every cave (bails, roof clips, icicle hits), an icicle must hit a rider
// parked under it, and a big pop under the low roof must clip it. Headless: node test/cave.js
const fs = require("fs"), vm = require("vm"), path = ".";
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sb);
const files = fs.readdirSync(path + '/vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync(path + '/src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(path + '/' + f, 'utf8')).join('\n');
code += `
let fail = 0;
const defs = COURSES.filter(d => d.rooms && Object.values(d.rooms).some(q => q.cave)).concat([LAB.ice]);
for (const def of defs) {
  const C = buildCourse(def), W = buildWorld(C);
  for (const K of C.caves) {
    const s1 = K.s0 + (K.window || K.ds1) + 100;
    console.log(def.id, 'cave at s', K.s0 | 0, '..', s1 | 0, 'roof', K.h, 'arches', K.arches.length, 'drips', K.dripAt.length);
    for (const skill of ['clean', 'pro']) {
      const run = makeRun(C, W), r = run.rider, mem = {}, bails = [];
      while (!run.done && run.t < 400) {
        stepRun(run, botInput(C, r, skill, mem));
        for (const e of r.events) if (e.k === 'bail' && r.s > K.s0 - 50 && r.s < s1) bails.push(e.msg + '@' + ((r.s - K.s0) | 0) + '/' + (r.lat | 0));
        r.events.length = 0;
      }
      console.log('  ', skill, run.done ? run.t.toFixed(1) + ' s' : 'DNF', 'cave bails', bails.length, bails.join(' '), 'roof clips', r.roofHits || 0);
      if (skill === 'pro' && bails.length) fail++;
    }
    // robust to entry timing: shift every icicle's phase (as if the rider got here earlier or later)
    { const base = K.dripAt.map(q => q.ph), bad = [];
      for (const off of [0.3, 0.65, 1.0, 1.3, 1.6, 1.95, 2.3]) {
        K.dripAt.forEach((q, j) => { q.ph = base[j] + off; });
        const run = makeRun(C, buildWorld(C)), r = run.rider, mem = {}; let n = 0; // a fresh world: knocked props stay knocked
        while (!run.done && run.t < 400 && r.s < s1) { stepRun(run, botInput(C, r, 'pro', mem)); for (const e of r.events) if (e.k === 'bail' && r.s > K.s0 - 50) { n++; bad.push(off + ':' + e.msg + '@' + ((r.s - K.s0) | 0) + '/' + (r.lat | 0)); } r.events.length = 0; }
      }
      K.dripAt.forEach((q, j) => { q.ph = base[j]; });
      console.log('   pro with icicles shifted 7 ways:', bad.length ? bad.join(' ') : '0 cave bails'); if (bad.length) fail++; }
    // an icicle hits a rider parked under it
    // (a low-roofed hall, Lantern Rampart's, has none)
    if (K.dripAt.length) { const q = K.dripAt[0], run = makeRun(C, W), r = run.rider, P = trackPoint(C, q.s, q.lat); r.i = Math.round(q.s / STEP);
      let hit = false;
      for (let k = 0; k < 120 * 3 && !hit; k++) { r.x = P.x; r.y = P.y; r.vx = Math.cos(C.a[r.i]) * 1; r.vy = Math.sin(C.a[r.i]) * 1; r.air = false; r.hitT = 0; r.bail = 0; run.live = true;
        stepRun(run, { steer: 0, up: false, down: true, jump: false, grab: false, boost: false });
        if (r.events.some(e => e.k === 'bail' && /ICICLE/.test(e.msg))) hit = true; r.events.length = 0; }
      console.log('   parked under an icicle:', hit ? 'ICICLE (ok)' : 'NOT HIT'); if (!hit) fail++; }
    // launched hard under the low roof: it must clip
    { const run = makeRun(C, W), r = run.rider, s = K.s0 + 400, P = trackPoint(C, s, 110), a = C.a[clamp(Math.round(s / STEP), 0, C.n - 1)];
      r.i = Math.round(s / STEP); r.x = P.x; r.y = P.y; r.vx = Math.cos(a) * 380; r.vy = Math.sin(a) * 380; run.live = true; r.z = terrainSL(C, s, 110) + 2;
      launch(r, 220, 'pop');
      let top = 0; for (let k = 0; k < 120 && r.air; k++) { stepRun(run, { steer: 0, up: false, down: false, jump: false, grab: false, boost: false }); top = Math.max(top, r.z - terrainSL(C, r.s, r.lat)); }
      console.log('   big pop under the roof: peak', top | 0, 'clips', r.roofHits || 0); if (!r.roofHits || top > K.h) fail++; }
  }
}
console.log(fail ? 'FAIL ' + fail : 'ok'); process.exitCode = fail ? 1 : 0;
`;
vm.runInContext(code, sb);
