// Frame fullness: what the player actually sees, sampled along a bot run.
//   node tools/course-frames.js [--skill pro|clean] [--json out.json]
// The camera shows a small window (portrait phone ~236 x 506 world units, landscape ~633 x 293), so a
// course "feels sparse" when most frames show nothing but piste. For each course this rides the bot,
// samples a frame every 0.5 s and counts the scenery objects (W, from buildWorld) and course features
// inside the view. Reports, per course and per checkpoint section: mean objects in view, share of bare
// frames (0 objects), longest bare stretch, distinct model kinds seen, and how much of the frame the
// piste covers. See docs/course_method.md ("frame test") for the targets.
const fs = require('fs'), vm = require('vm');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SKILL = arg('--skill', 'pro'), JSON_OUT = arg('--json', null);
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) }, OUT: null, SKILL };
vm.createContext(sb);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f)
  .concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
vm.runInContext(files.map(f => fs.readFileSync(f, 'utf8')).join('\n') + `
const VIEWS = { portrait: { w: 236, h: 506 }, landscape: { w: 633, h: 293 } };
const FILL = new Set(['snowpole']); // edge poles: present everywhere, don't count as dressing
OUT = COURSES.map(def => {
  const C = buildCourse(def), W = buildWorld(C), run = makeRun(C, W), r = run.rider, mem = {};
  const frames = []; let next = 0;
  while (!run.done && run.t < 400) {
    stepRun(run, botInput(C, r, SKILL, mem));
    if (run.t >= next) {
      next += 0.5;
      const j = clamp(Math.round((r.s + 160) / STEP), 0, C.n - 1), a = C.a[j]; // the camera looks down the fall line ahead
      const ca = Math.cos(a), sa = Math.sin(a);
      const f = { t: +run.t.toFixed(1), s: Math.round(r.s) };
      for (const [vk, v] of Object.entries(VIEWS)) {
        const ahead = v.h * 0.68, behind = v.h * 0.32, half = v.w / 2;
        let n = 0; const kinds = new Set();
        for (let o = 0; o < W.ox.length; o++) {
          const dx = W.ox[o] - r.x, dy = W.oy[o] - r.y;
          const u = dx * ca + dy * sa, l = -dx * sa + dy * ca;   // u: ahead, l: right
          if (u < -behind || u > ahead || l < -half || l > half) continue;
          const nm = W.models[W.om[o]].name || '?';
          if (FILL.has(nm)) continue;
          n++; kinds.add(nm);
        }
        let feat = 0;
        for (const q of C.F.kick) if (q.s > r.s - behind && q.s < r.s + ahead) feat++;
        for (const q of C.F.rail) if (q.s + q.len > r.s - behind && q.s < r.s + ahead) feat++;
        for (const q of C.F.prop) if (q.s > r.s - behind && q.s < r.s + ahead) feat++;
        const hw = C.hw[clamp(Math.round(r.s / STEP), 0, C.n - 1)];
        f[vk] = { n, kinds: [...kinds], feat, piste: Math.min(1, (2 * hw) / v.w) };
      }
      frames.push(f);
    }
  }
  return { id: def.id, name: def.name, T: run.time || run.t, gates: C.F.gate.map(g => g.s), frames };
});
`, sb);

const pct = x => (100 * x).toFixed(0) + '%';
const out = [];
for (const c of sb.OUT) {
  out.push(`\n## ${c.name} (${c.T.toFixed(1)} s, ${c.frames.length} frames)`);
  out.push('| section | view | mean objects | bare frames | longest bare | kinds seen | piste covers |');
  out.push('|---|---|---:|---:|---:|---:|---:|');
  const cuts = [0, ...c.gates, 1e9];
  const secs = [];
  for (let k = 0; k < cuts.length - 1; k++) secs.push({ name: 'S' + (k + 1), fr: c.frames.filter(f => f.s >= cuts[k] && f.s < cuts[k + 1]) });
  secs.push({ name: 'whole', fr: c.frames });
  for (const sct of secs) for (const vk of ['portrait', 'landscape']) {
    const fr = sct.fr; if (!fr.length) continue;
    const mean = fr.reduce((a, f) => a + f[vk].n, 0) / fr.length;
    const bare = fr.filter(f => f[vk].n === 0).length / fr.length;
    let run = 0, best = 0; for (const f of fr) { run = f[vk].n === 0 ? run + 0.5 : 0; best = Math.max(best, run); }
    const kinds = new Set(); fr.forEach(f => f[vk].kinds.forEach(k => kinds.add(k)));
    const piste = fr.reduce((a, f) => a + f[vk].piste, 0) / fr.length;
    out.push(`| ${sct.name} (${fr[0].t}-${fr[fr.length - 1].t}s) | ${vk} | ${mean.toFixed(1)} | ${pct(bare)} | ${best.toFixed(1)} s | ${kinds.size} | ${pct(piste)} |`);
  }
}
console.log(out.join('\n'));
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(sb.OUT));
