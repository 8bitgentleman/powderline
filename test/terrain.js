// checks: crevasses are jumped by the bots; a rider steered into a secret lane is on-run and scores
// Headless: node test/terrain.js. Prints, per course, whether each bot jumped (air), rode a snow bridge or hit (GROUND) each crevasse,
// and steers a rider through each secret lane (found = points scored, deep = seconds in deep snow while in it).
const fs = require("fs"), vm = require("vm"), path = process.argv[2] || ".";
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sb);
// the sim and world, plus whatever helper files they lean on (cues, fx); not the renderer, audio, UI or main loop
const files = fs.readdirSync(path + '/vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync(path + '/src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(path + '/' + f, 'utf8')).join('\n');
code += `
for (const def of COURSES) {
  const C = buildCourse(def), W = buildWorld(C);
  // 1) bots over cracks: record airborne state when passing each crack
  for (const skill of ['clean', 'pro']) {
    const run = makeRun(C, W), r = run.rider, mem = {}; const seen = {};
    while (!run.done && run.t < 400) {
      stepRun(run, botInput(C, r, skill, mem));
      for (const e of r.events) if (e.k === 'bail') console.log('  BAIL', e.msg, r.s|0);
      r.events.length = 0;
      C.F.crack.forEach((c, j) => { if (Math.abs(r.s - c.s - c.w / 2) < c.w / 2 && r.lat > c.l0 && r.lat < c.l1) seen[j] = (seen[j] || '') + (r.air ? 'A' : r.rail ? 'R' : 'G'); });
    }
    console.log(def.id, skill, 'cracks', C.F.crack.map((c, j) => j + ':' + (seen[j] ? (seen[j].includes('G') ? 'GROUND' : 'air') : 'bridge')).join(' '));
  }
  // 2) secret lanes: a steered rider
  for (const L of C.F.secret) {
    const run = makeRun(C, W), r = run.rider, mem = {};
    let pts = 0, maxOut = 0, deep = 0, inLane = 0, bails = [];
    while (!run.done && run.t < 400 && r.s < L.s1 + 600) {
      const inp = botInput(C, r, 'clean', mem);
      if (r.s > L.s0 - 900 && r.s < L.s1 && !r.air && !r.rail) {
        const P = trackPoint(C, r.s + 120, secretLat(L, clamp(r.s + 120, L.s0, L.s1)));
        const fwd = Math.atan2(P.y - r.y, P.x - r.x); inp.steer = clamp(angDiff(fwd, r.a) * 2.6, -1, 1); inp.jump = false;
      }
      stepRun(run, inp);
      for (const e of r.events) { if (e.k === 'secret') pts += e.pts; if (e.k === 'bail') bails.push(e.msg + '@' + (r.s|0)); }
      r.events.length = 0;
      if (r.s > L.s0 && r.s < L.s1) { if (r.inSecret) inLane += DT; if (r.surf === 'deep') deep += DT; maxOut = Math.max(maxOut, Math.abs(r.lat)); }
    }
    console.log(def.id, 'secret@' + L.s0, 'found', pts, 'inLane', inLane.toFixed(1) + 's', 'deep', deep.toFixed(1) + 's', 'maxLat', maxOut|0, 'bails', bails.join(' ') || 0, 'time', run.t.toFixed(1));
  }
}
`;
vm.runInContext(code, sb);
