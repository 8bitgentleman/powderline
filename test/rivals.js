// Headless: race the CPU rivals (52_rivals.js) down every course over many seeds.
// Reports per rival: mean/min/max time, places, bails per run, grinds, tricks; bail hotspots (by 200 u of s)
// with the rivals that crashed there; and how varied the lines are (distinct option sets per rival).
//   node test/rivals.js [seeds=12] [course]      WORLD=0 to ride without scenery
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
const NSEED = +(process.argv[2] || 12), ONLY = process.argv[3];
for (const def of COURSES) {
  if (ONLY && def.id !== ONLY) continue;
  const C = buildCourse(def), W = process.env.WORLD === '0' ? null : buildWorld(C);
  const pro = simulateBot(C, 'pro', 400, W).time;
  if (W) { for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE; W.knocked.length = 0; }
  const st = {}, hot = {}, lines = {};
  for (const P of RIVALS) { st[P.id] = { t: [], place: [], bails: 0, grinds: 0, tricks: 0, dnf: 0 }; lines[P.id] = new Set(); }
  for (let seed = 1; seed <= NSEED; seed++) {
    const field = makeRivals(C, W, seed, null, process.env.LEVEL);
    for (let step = 0; step < 120 * 300 && field.some(v => !v.run.done); step++) {
      for (const v of field) {
        if (v.run.done) continue;
        const r = v.run.rider;
        stepRun(v.run, rivalInput(v));
        for (const e of r.events) {
          if (e.k === 'bail') { st[v.P.id].bails++; const k = Math.floor(r.s / 200) * 200; (hot[k] = hot[k] || []).push(v.P.id + ':' + (e.why || e.msg)); }
          if (e.k === 'grind' && e.on) st[v.P.id].grinds++;
          if (e.k === 'trick') st[v.P.id].tricks++;
        }
        r.events.length = 0;
      }
    }
    if (W) { for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE; W.knocked.length = 0; }
    const fin = field.filter(v => v.run.done).sort((a, b) => a.run.time - b.run.time);
    field.forEach(v => { const s = st[v.P.id]; if (!v.run.done) { s.dnf++; return; } s.t.push(v.run.time); s.place.push(fin.indexOf(v) + 1); lines[v.P.id].add(v.mem.R.lineKey()); });
  }
  console.log(def.name + ' (' + def.id + ')  pro bot ' + (pro || 0).toFixed(1) + ' s, ' + NSEED + ' races');
  for (const P of RIVALS) {
    const s = st[P.id], n = s.t.length || 1, avg = s.t.reduce((a, b) => a + b, 0) / n;
    console.log('  ' + P.name.padEnd(5) + ' time ' + avg.toFixed(1) + ' (' + Math.min(...s.t).toFixed(1) + '-' + Math.max(...s.t).toFixed(1) + ')  place ' + (s.place.reduce((a, b) => a + b, 0) / n).toFixed(1) + '  bails/run ' + (s.bails / NSEED).toFixed(1) + '  grinds ' + (s.grinds / NSEED).toFixed(0) + '  tricks ' + (s.tricks / NSEED).toFixed(0) + '  distinct lines ' + lines[P.id].size + '/' + NSEED + (s.dnf ? '  DNF ' + s.dnf : ''));
  }
  const hs = Object.entries(hot).sort((a, b) => b[1].length - a[1].length).slice(0, +(process.env.HOT || 8));
  console.log('  bail hotspots: ' + hs.map(([k, v]) => k + ' x' + v.length + ' [' + [...new Set(v)].slice(0, 4).join(' ') + ']').join('; '));
}
`;
vm.runInContext(code, sandbox);
