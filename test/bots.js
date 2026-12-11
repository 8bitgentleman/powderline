// Headless: run the clean and pro bots down every course and report times, score, bails.
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
// the sim and world plus the helper files they lean on (props, cues, fx); not the renderer, audio, UI or main loop
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
// Beat check vs docs/beat_findings.md: median gap 2-3 s, p90 5-9 s, 2-3 rests of 7-12 s per course.
function beatLine(b, T, splits) {
  b = b.slice().sort((x, y) => x - y); const t = [0, ...b.filter(x => x > 0), T], g = [];
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 0.25) g.push(t[i] - t[i - 1]);
  g.sort((a, c) => a - c);
  const q = f => g.length ? g[Math.min(g.length - 1, Math.floor(f * g.length))].toFixed(1) : '-';
  return 'beats ' + b.length + ' (' + (b.length / T * 10).toFixed(1) + '/10s) gap med ' + q(0.5) + ' p90 ' + q(0.9) + ' max ' + q(1) + (g.length && g[g.length - 1] > 12 ? ' !REST>12' : '') + ' | splits ' + splits.map(x => x.toFixed(1)).join(',');
}
// Shape vs the strips: where the rests (>= 6 s) and the longest airs fall (as % of the run), and beats per quarter
function shapeLine(b, airs, T) {
  b = b.slice().sort((x, y) => x - y); const t = [0, ...b, T], rests = [], q = [0, 0, 0, 0], P = x => Math.round(100 * x / T) + '%';
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] >= 6) rests.push(P(t[i - 1]) + ' ' + (t[i] - t[i - 1]).toFixed(1) + 's');
  for (const x of b) q[Math.min(3, Math.floor(4 * x / T))]++;
  const top = airs.slice().sort((a, c) => c[1] - a[1]).slice(0, 3).map(a => a[1].toFixed(1) + 's@' + P(a[0]));
  if (process.env.BEATS) console.log(b.map(x => x.toFixed(1)).join(" "));
  return 'shape: rests ' + (rests.join(', ') || 'none') + ' | quarters ' + q.join('/') + ' | longest airs ' + top.join(' ');
}
for (const def of COURSES) {
  const C = buildCourse(def);
  let line = def.name.padEnd(16) + ' len ' + C.len + ' kick ' + C.F.kick.length + ' rail ' + C.F.rail.length + ' | terrain secs ' + C.F.sec.length + ' drops ' + C.F.drop.length + ' banners ' + C.F.hang.length + ' inflatables ' + C.F.bounce.length;
  // WORLD=1: ride with the scenery in place, so banners and inflatables (and trees) can be hit
  const W = process.env.WORLD ? buildWorld(C) : null;
  for (const skill of ['clean', 'pro']) {
    const run = makeRun(C, W), r = run.rider, mem = {};
    r.hype = 0;
    let bails = 0, tricks = 0, grinds = 0, airs = 0, maxLat = 0, onWall = 0, offCam = 0; const tags = {}, why = []; const beats = [], splits = [], hit = new Set(), airs2 = [];
    while (!run.done && run.t < 400) {
      const wasRail = !!r.rail, s0 = r.s; // the hop off a rail's end is part of that grind's beat, not a new one
      stepRun(run, botInput(C, r, skill, mem));
      for (const e of r.events) { if (e.k === 'bail') { bails++; why.push((e.why || e.msg || '?') + '@' + r.s.toFixed(0)); } if (e.k === 'bounce') tags.inflatable = (tags.inflatable || 0) + 1; if (e.k === 'jump' && e.tag) { tags[e.tag] = (tags[e.tag] || 0) + 1; if (process.env.DBG && e.tag !== 'pop') console.log(e.tag, r.s.toFixed(0), r.lat.toFixed(0), C.hw[r.i], r.vz.toFixed(0), C.xk[r.i], r.gvz.toFixed(0)); } if (e.k === 'trick') tricks++; if (e.k === 'grind' && e.on) { grinds++; hit.add(e.q); beats.push(run.t); } if (e.k === 'jump') { airs++; if (!wasRail) beats.push(run.t); } if (e.k === 'split') splits.push(run.t); if (e.k === 'land') airs2.push([run.t, r.airT]); }
      r.events.length = 0;
      // a berm or off-camber turn is a beat too (the strips count them): entering one counts once
      for (const q of C.F.sec) if ((q.k === XK_WALL || q.k === XK_TILT) && s0 < q.s0 && r.s >= q.s0) beats.push(run.t);
      if (!r.air && !r.rail && Math.abs(r.gsl) > 0.15) { if (C.xk[r.i] === XK_TILT) offCam += DT; else onWall += DT; }
      maxLat = Math.max(maxLat, Math.abs(r.lat) - C.hw[r.i]);
    }
    if (process.env.DBG) line += ' MISSED ' + C.F.rail.filter(q => !hit.has(q.idx)).map(q => q.idx + ':' + q.s.toFixed(0) + '@' + q.lat).join(' ');
    line += '\\n   ' + skill.padEnd(6) + (run.done ? 'time ' + run.time.toFixed(2) : 'DNF at s=' + r.s.toFixed(0) + '/' + C.finishS) + ' score ' + r.score + ' bails ' + bails + ' tricks ' + tricks + ' grinds ' + grinds + ' rails ' + hit.size + '/' + C.F.rail.length + ' jumps ' + airs + ' maxOut ' + maxLat.toFixed(0) + ' avgSpeed ' + (C.finishS / (run.time || 1)).toFixed(0) + '\\n          terrain wall ' + onWall.toFixed(1) + 's offcamber ' + offCam.toFixed(1) + 's ' + JSON.stringify(tags) + (why.length ? ' BAILS ' + why.join(' ') : '') + '\\n          ' + beatLine(beats, run.time || run.t, splits) + '\\n          ' + shapeLine(beats, airs2, run.time || run.t);
  }
  console.log(line);
}
`;
vm.runInContext(code, sandbox);
