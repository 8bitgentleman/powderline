// Headless checks for the v0.9.0 playtest fixes (Matt, 2026-12-11). Exits 1 on failure.
//  1. recovering from a crash puts the board back down: no flip or spin left over
//  2. no jump lands you beyond the run's edge (tree walls, barriers): launches thrown hard outward
//     from every edge, on every course, with the world built
//  3. every crevasse can be ollied from a loaded pop on its lip, at every lane it spans
//  4. every course has a working groomer
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
let fails = 0;
const fail = (m) => { fails++; if (fails <= 30) console.log('  FAIL ' + m); };
const IN0 = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
function placed(C, W, s, lat, sp) {
  const run = makeRun(C, W); run.t = 0.01; run.live = true;
  const r = run.rider, P = trackPoint(C, s, lat);
  r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * sp; r.vy = Math.sin(P.a) * sp;
  const q = locate(C, r.x, r.y, clamp(Math.round(s / STEP), 0, C.n - 1)); r.i = q.i; r.s = q.s; r.lat = q.lat; r.gi = q.i; r.glat = q.lat;
  refreshNear(C, r); return run;
}
for (const def of COURSES) {
  const C = buildCourse(def), W = buildWorld(C);
  // 1. crash mid-flip and mid-spin, recover: board down
  let rec = 0;
  for (let s = C.startS + 300; s < C.finishS - 300; s += 1500) {
    const run = placed(C, W, s, 0, 350), r = run.rider;
    r.flip = 2.4; r.flipRate = 5; r.spin = 1.9; r.spinRate = 4;
    bail(r, 'BAIL', false, 'test');
    let n = 0; while (r.bail > 0 && n++ < 1000) stepRun(run, IN0);
    stepRun(run, IN0);
    rec++;
    if (r.flip !== 0 || r.spin !== 0 || r.flipRate !== 0 || r.spinRate !== 0) fail(def.id + ' recover at ' + s + ': flip ' + r.flip.toFixed(2) + ' spin ' + r.spin.toFixed(2));
  }
  // 2. thrown hard outward off each edge: land on the run (or in a secret lane's stretch)
  let throws = 0, worst = 0;
  for (let s = C.startS + 200; s < C.finishS - 400; s += 90) {
    const i = clamp(Math.round(s / STEP), 0, C.n - 1), hw = C.hw[i];
    for (const side of [-1, 1]) for (const out of [250, 600]) {
      for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE;
      const run = placed(C, W, s, side * (hw - 8), 380), r = run.rider, a = C.a[i];
      r.vx += -Math.sin(a) * side * out; r.vy += Math.cos(a) * side * out;
      launch(r, 220, 'test'); r.z = groundAt(C, r.x, r.y, r.i, r.kicks).z + 2;
      let n = 0; while ((r.air || r.rail) && n++ < 2400 && !run.done) stepRun(run, IN0);
      if (r.bail > 0 || run.done || r.rail) continue;
      const q = locate(C, r.x, r.y, r.i), over = Math.abs(q.lat) - C.hw[q.i];
      throws++;
      if (C.F.secret.some(L => q.s > L.s0 - 30 && q.s < L.s1 + 30)) continue;
      worst = Math.max(worst, over);
      if (over > AIR_EDGE + 2) fail(def.id + ' thrown ' + (side < 0 ? 'left' : 'right') + ' ' + out + ' at ' + s + ': landed ' + over.toFixed(0) + ' past the edge');
    }
  }
  // 3. each crevasse: a loaded ollie popped just before the lip clears it, across its span
  let ollies = 0;
  for (const ck of C.F.crack) {
    for (let lat = Math.max(ck.l0 + 14, -C.hw[Math.round(ck.s / STEP)] + 30); lat < Math.min(ck.l1 - 14, C.hw[Math.round(ck.s / STEP)] - 30); lat += 30) {
      const e = crackEdge(ck, lat), run = placed(C, W, e - 200, lat, 280), r = run.rider;
      W.movers.length; let n = 0, landed = null, bailed = null;
      while (n++ < 1200 && !run.done) {
        const q = locate(C, r.x, r.y, r.i), jump = q.s < e - 25;
        // hold the line: steer back to the lane
        stepRun(run, Object.assign({}, IN0, { jump, steer: clamp((lat - q.lat) * 0.05, -1, 1) }));
        for (const ev of r.events) if (ev.k === 'bail' && !bailed) bailed = ev.why;
        r.events.length = 0;
        if (bailed) break;
        if (q.s > e + ck.w + 120 && !r.air) break;
      }
      ollies++;
      if (bailed && /crevasse/.test(bailed)) fail(def.id + ' crevasse at ' + ck.s + ' lat ' + lat + ': ollie fell in (' + bailed + ')');
    }
  }
  // 4. groomers
  const gr = C.F.prop.filter(p => p.kind === 'groomer').length;
  if (!gr) fail(def.id + ': no groomer');
  console.log(def.id.padEnd(8) + ' recoveries ' + rec + '  throws ' + throws + ' (worst ' + worst.toFixed(0) + ' past edge)  crevasse ollies ' + ollies + '  groomers ' + gr);
}
if (fails) { console.log(fails + ' FAILED'); process.exit(1); } else console.log('all OK');
`;
vm.runInContext(code, sandbox);
