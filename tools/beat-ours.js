// Beat strips for our own courses, in the reference digest's format, plus a comparison against it.
//   node tools/beat-ours.js [--ref <beat_strip.md>] [--refjson <beat_strip.json>] [--skill pro|clean] [--world]
// Writes docs/beat_ours.md (strips + comparison) and docs/maps/<course>.svg (top-down maps).
// Times are measured from a bot run (default the pro bot), not estimated from a speed like the reference's 47 u/s,
// so the comparison is made in seconds and in % of the run.
const fs = require('fs'), vm = require('vm'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const REF = arg('--ref', path.join(process.env.HOME || '', 'Downloads/claude_scratch/tricky_mods/authoring/tools/beat/beat_strip.md'));
const REFJ = arg('--refjson', REF.replace(/\.md$/, '.json'));
const SKILL = arg('--skill', 'pro'), WORLD = process.argv.includes('--world');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) }, OUT: null, SKILL, WORLD };
vm.createContext(sb);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f)
  .concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
vm.runInContext(files.map(f => fs.readFileSync(f, 'utf8')).join('\n') + `
// ride each course with a bot and log every beat with its place and time
OUT = COURSES.map(def => {
  const C = buildCourse(def), W = WORLD ? buildWorld(C) : null, run = makeRun(C, W), r = run.rider, mem = {};
  r.hype = SKILL === 'pro' ? r.hype : 0;
  const tAt = new Float32Array(C.n).fill(-1), ev = [];
  let air0 = null, grind = null;
  while (!run.done && run.t < 400) {
    stepRun(run, botInput(C, r, SKILL, mem));
    if (r.i >= 0 && tAt[r.i] < 0) tAt[r.i] = run.t;
    for (const e of r.events) {
      if (e.k === 'jump') air0 = { s: r.s, t: run.t, tag: e.tag, kick: (C.F.kick.find(k => Math.abs(k.s + k.k.L - r.s) < 40) || {}).size };
      if (e.k === 'land' && air0) { ev.push({ k: 'jump', s0: air0.s, s1: r.s, t0: air0.t, t1: run.t, air: r.airT, size: air0.kick, tag: air0.tag }); air0 = null; }
      if (e.k === 'grind') { if (e.on) grind = { s: r.s, t: run.t, mat: r.rail && r.rail.mat }; else if (grind) { ev.push({ k: 'rail', s0: grind.s, s1: r.s, t0: grind.t, t1: run.t, mat: grind.mat }); grind = null; } }
      if (e.k === 'bail') ev.push({ k: 'bail', s0: r.s, t0: run.t, msg: e.msg });
    }
    r.events.length = 0;
  }
  // fill the time table for samples the rider skipped (airs) by interpolation
  if (tAt[0] < 0) tAt[0] = 0;
  let last = 0; for (let i = 0; i < C.n; i++) { if (tAt[i] >= 0) last = i; else if (i > 0) tAt[i] = tAt[last]; }
  const T = run.time || run.t, ts = s => tAt[clamp(Math.round(s / STEP), 0, C.n - 1)];
  const F = C.F;
  const feat = [];
  for (const q of F.sec) feat.push({ k: q.k === XK_TILT ? 'offcamber' : q.k === XK_PIPE ? 'halfpipe' : q.k === XK_V ? 'chute' : q.wf > 0.7 ? 'berm' : 'quarterpipe', s0: q.s0, s1: q.s1, deg: q.deg });
  for (const q of F.roll) feat.push({ k: 'roller', s0: q.s, s1: q.s, h: q.h });
  for (const q of F.drop) feat.push({ k: 'drop', s0: q.s, s1: q.s + q.L, h: q.h });
  // a bridged crevasse is scripted as two halves at the same s: list it once
  for (const q of F.crack) { const o = feat.find(f => f.k === 'crevasse' && f.s0 === q.s); if (o) { o.bridge = true; continue; } feat.push({ k: 'crevasse', s0: q.s, s1: q.s + q.w, w: q.w, bridge: q.l0 > -1e3 || q.l1 < 1e3 }); }
  for (const q of F.island) feat.push({ k: 'fork', s0: q.s0, s1: q.s1, lat: q.lat });
  for (const q of F.secret) feat.push({ k: 'secret', s0: q.s0, s1: q.s1, lat: q.lat });
  for (const q of F.kick) feat.push({ k: 'kicker', s0: q.s, s1: q.s, size: q.size, lat: q.lat });
  for (const q of F.rail) feat.push({ k: 'railpiece', s0: q.s, s1: q.s + q.len, mat: q.mat, lat: q.lat });
  for (const q of F.prop) feat.push({ k: 'prop', s0: q.s, s1: q.s, kind: q.kind, lat: q.lat });
  for (const q of F.gate) feat.push({ k: 'checkpoint', s0: q.s, s1: q.s });
  for (const f of feat) { f.t0 = ts(f.s0); f.t1 = ts(f.s1); }
  // drop: base grade and drops, in units; heading for turning
  let drop = 0; for (let i = 0; i < C.n; i++) drop += C.gr[i] * STEP; for (const d of F.drop) drop += d.h;
  const a = Array.from(C.a), gr = Array.from(C.gr), x = [], y = [], hw = [];
  for (let i = 0; i < C.n; i += 4) { x.push(+C.x[i].toFixed(1)); y.push(+C.y[i].toFixed(1)); hw.push(C.hw[i]); }
  return { id: def.id, name: def.name, diff: def.diff, tod: def.tod, len: C.len, T, done: run.done, drop, ev, feat, a, gr, x, y, hw, step: STEP, tAt: Array.from(tAt),
    rails: F.rail.map(q => ({ s: q.s, len: q.len, px: Array.from(q.px).filter((_, k) => k % 3 == 0).map(v => +v.toFixed(1)), py: Array.from(q.py).filter((_, k) => k % 3 == 0).map(v => +v.toFixed(1)) })),
    secretPath: F.secret.map(q => { const p = []; for (let s = q.s0; s <= q.s1; s += 40) { const P = trackPoint(C, s, secretLat(q, s)); p.push([+P.x.toFixed(1), +P.y.toFixed(1), q.hw]); } return p; }),
    crackPath: F.crack.map(q => { const p = []; const l0 = Math.max(q.l0, -240), l1 = Math.min(q.l1, 240); for (let l = l0; l <= l1; l += 8) { const P = trackPoint(C, crackEdge(q, l) + q.w / 2, l); p.push([+P.x.toFixed(1), +P.y.toFixed(1)]); } return p; }),
    kickXY: F.kick.map(k => [+k.x.toFixed(1), +k.y.toFixed(1), k.size]) };
});
`, sb);
const OURS = sb.OUT;

// ---------- metrics, the same for ours and the reference ----------
const q = (arr, f) => { if (!arr.length) return null; const b = arr.slice().sort((m, n) => m - n); return b[Math.min(b.length - 1, Math.floor(f * b.length))]; };
const r1 = v => v == null ? '-' : (Math.round(v * 10) / 10).toString();
// beats: start times of jumps, rail runs and berms (rollers are not listed per event in the reference)
function metrics(o) {
  const { T, beats, airs, railRuns, berms, forks, turn } = o;
  const b = beats.slice().sort((m, n) => m - n), t = [0, ...b, T], g = [];
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > 0.25) g.push(t[i] - t[i - 1]);
  const rests = [];
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] >= 7) rests.push([t[i - 1] / T, t[i] - t[i - 1]]);
  const quart = [0, 0, 0, 0]; for (const x of b) quart[Math.min(3, Math.floor(4 * x / T))]++;
  const qs = quart.reduce((m, n) => m + n, 0) || 1;
  const big = airs.slice().sort((m, n) => n.v - m.v).slice(0, 3).map(a => a.t / T);
  // berm chains: berms starting within 4 s of the last
  const ch = []; let c = 0, lastB = -99; for (const x of berms.slice().sort((m, n) => m - n)) { if (x - lastB > 4) { if (c) ch.push(c); c = 0; } c++; lastB = x; } if (c) ch.push(c);
  return {
    T, beatsPer10: b.length / T * 10, gapMed: q(g, 0.5), gapP90: q(g, 0.9), gapMax: q(g, 1), rests: rests.length, restPos: rests.map(rr => Math.round(rr[0] * 100) + '%'),
    quart: quart.map(n => Math.round(100 * n / qs)), bigAirPos: big.map(v => Math.round(v * 100)), longRails: railRuns.filter(d => d > 6).length, railRunsPerMin: railRuns.length / T * 60,
    bermsPer10: berms.length / T * 10, maxChain: ch.length ? Math.max(...ch) : 0, forksPerMin: forks / T * 60, turnPer10: turn,
  };
}
// merge rail pieces less than 2 s apart into one run, like the reference does
function railRunsOf(list) { const L = list.slice().sort((m, n) => m[0] - n[0]), out = []; for (const [a, b] of L) { if (out.length && a - out[out.length - 1][1] < 2) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b); else out.push([a, b]); } return out.map(([a, b]) => b - a); }
const turnPer10 = (a, step, T, len) => { let tot = 0; for (let i = 1; i < a.length; i++) { let d = a[i] - a[i - 1]; d = (d + Math.PI) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI; tot += Math.abs(d - Math.PI); } return tot * 180 / Math.PI / T * 10; };

function oursMetrics(c) {
  // count course features the way the reference survey does: kickers, drops and crevasses are jumps;
  // the bot's ollies off rail ends and roller pops are not (the reference lists neither)
  const jumps = [...c.ev.filter(e => e.k === 'jump' && (e.size || e.tag === 'drop')), ...c.feat.filter(f => f.k === 'crevasse').map(f => ({ t0: f.t0, air: 0 }))], rails = c.ev.filter(e => e.k === 'rail'), berms = c.feat.filter(f => f.k === 'berm' || f.k === 'offcamber');
  return metrics({ T: c.T, beats: [...jumps.map(e => e.t0), ...railRunsOf(rails.map(e => [e.t0, e.t1])).length ? mergedStarts(rails) : [], ...berms.map(f => f.t0)], airs: jumps.map(e => ({ t: e.t0, v: e.air })),
    railRuns: railRunsOf(rails.map(e => [e.t0, e.t1])), berms: berms.map(f => f.t0), forks: c.feat.filter(f => f.k === 'fork' || f.k === 'secret').length, turn: turnPer10(c.a, c.step, c.T, c.len) });
}
function mergedStarts(rails) { const L = rails.map(e => [e.t0, e.t1]).sort((m, n) => m[0] - n[0]), out = []; for (const [a, b] of L) { if (out.length && a - out[out.length - 1][1] < 2) out[out.length - 1][1] = Math.max(out[out.length - 1][1], b); else out.push([a, b]); } return out.map(p => p[0]); }

// ---------- the reference: parse the digest (and the profile json for turning, when it is there) ----------
function parseRef(md) {
  const C = []; let cur = null, game = null;
  for (const ln of md.split('\n')) {
    let m;
    if (ln.startsWith('## ')) { game = ln.slice(3).trim(); continue; }
    if ((m = ln.match(/^### (.+?) \(`(.+?)`\)/))) { cur = { game, name: m[1], id: m[2], ev: [] }; C.push(cur); continue; }
    if (!cur) continue;
    if ((m = ln.match(/^Length (\d+) u, drop (\d+) u, mean grade ([\d.]+) deg, ~(\d+)s/))) { cur.len = +m[1]; cur.grade = +m[3]; cur.T = +m[4]; continue; }
    if ((m = ln.match(/^  - (\d+): (jump|rails?|berm|off-camber|shortcut)\b(.*)/))) {
      const e = { s: +m[1], k: m[2] === 'rails' ? 'rail' : m[2] }, rest = m[3], rr = rest.match(/ (\d+)-(\d+) u/), gp = rest.match(/gap (\d+) u/);
      if (rr) { e.s0 = +rr[1]; e.s1 = +rr[2]; }
      if (gp) e.gap = +gp[1];
      if (/^shortcut/.test(m[2])) { const sc = rest.match(/: (\d+) u vs (\d+) u/); if (!sc || +sc[2] === 0) continue; }
      cur.ev.push(e);
    }
  }
  return C.filter(c => c.T && !/^Snocross/i.test(c.game));
}
function refMetrics(c, turnByLen) {
  const V = 47, T = c.len / V, ev = c.ev;
  const jumps = ev.filter(e => e.k === 'jump' && e.s0 != null), rails = ev.filter(e => e.k === 'rail' && e.s0 != null), berms = ev.filter(e => e.k === 'berm' || e.k === 'off-camber');
  // a reference "jump" can span a long hole; airtime is capped at 6 s for ranking
  return metrics({ T, beats: [...jumps.map(e => e.s0 / V), ...mergedStarts(rails.map(e => ({ t0: e.s0 / V, t1: e.s1 / V }))), ...berms.map(e => e.s / V)],
    airs: jumps.map(e => ({ t: e.s0 / V, v: Math.min(6, (e.s1 - e.s0) / V) + (e.gap || 0) / 100 })), railRuns: railRunsOf(rails.map(e => [e.s0 / V, e.s1 / V])),
    berms: berms.map(e => e.s / V), forks: ev.filter(e => e.k === 'shortcut').length, turn: turnByLen });
}
let REFC = [];
try {
  REFC = parseRef(fs.readFileSync(REF, 'utf8'));
  let J = null; try { J = JSON.parse(fs.readFileSync(REFJ, 'utf8')); } catch (e) {}
  const prof = {};
  if (J) for (const c of (J.courses || J)) if (c.profile) {
    const p = c.profile, xs = Array.isArray(p) ? p.map(v => v.x != null ? v.x : v[3]) : p.x, ys = Array.isArray(p) ? p.map(v => v.y != null ? v.y : v[4]) : p.y;
    const a = []; for (let i = 0; i + 1 < xs.length; i++) a.push(Math.atan2(ys[i + 1] - ys[i], xs[i + 1] - xs[i]));
    prof[c.id || c.name] = a;
  }
  for (const c of REFC) { const a = prof[c.id] || prof[c.id.split('/').pop()]; c.m = refMetrics(c, a ? turnPer10(a, 5, c.len / 47, c.len) : null); }
} catch (e) { console.error('reference not read (' + e.message + '); writing our strips only'); }

// ---------- write the strips ----------
const L = [];
L.push('# Powderline -- beat strips, text digest (generated)', '');
L.push('Generated by `node tools/beat-ours.js` from a ' + SKILL + ' bot run' + (WORLD ? ' with scenery' : '') + '. Distances are world units along the centre line, 0 = start; times are **measured** from that run (the reference estimates them at 47 u/s). Rail pieces less than 2 s apart are listed as one run, as in the reference. Maps: `docs/maps/<id>.svg`.', '');
for (const c of OURS) {
  const m = oursMetrics(c); c.m = m;
  const cnt = k => c.feat.filter(f => f.k === k).length;
  L.push('### ' + c.name + ' (`' + c.id + '`)');
  L.push('Length ' + c.len + ' u, drop ' + Math.round(c.drop) + ' u, mean grade ' + r1(Math.atan(c.drop / c.len) * 180 / Math.PI) + ' deg, ' + r1(c.T) + 's (' + SKILL + ' bot' + (c.done ? '' : ', DNF') + '). ' +
    c.ev.filter(e => e.k === 'jump').length + ' jumps, ' + (cnt('berm') + cnt('offcamber')) + ' berms, ' + c.ev.filter(e => e.k === 'rail').length + ' grinds (' + cnt('railpiece') + ' rail pieces), ' + cnt('roller') + ' rollers, ' + (cnt('fork') + cnt('secret')) + ' shortcuts, ' + cnt('crevasse') + ' crevasses.');
  L.push(c.diff + ', ' + c.tod + '. Map `docs/maps/' + c.id + '.svg`.', '');
  // sections between checkpoints
  const cps = [0, ...c.feat.filter(f => f.k === 'checkpoint').map(f => f.s0), c.len];
  const items = [];
  for (const e of c.ev) items.push({ s: e.s0, txt: e.k === 'jump' ? 'jump ' + Math.round(e.s0) + '-' + Math.round(e.s1) + ' u (' + r1(e.t0) + 's-' + r1(e.t1) + 's), air ' + r1(e.air) + 's' + (e.size ? ', K' + e.size : e.tag ? ', ' + e.tag : '') : e.k === 'rail' ? 'grind ' + Math.round(e.s0) + '-' + Math.round(e.s1) + ' u (' + r1(e.t0) + 's-' + r1(e.t1) + 's), ' + (e.mat || 'metal') : 'BAIL ' + e.msg + ' (' + r1(e.t0) + 's)' });
  for (const f of c.feat) {
    if (f.k === 'berm' || f.k === 'offcamber') items.push({ s: f.s0, txt: (f.k === 'berm' ? 'berm ' : 'off-camber ') + Math.round(f.s0) + '-' + Math.round(f.s1) + ' u (' + r1(f.t0) + 's-' + r1(f.t1) + 's), bank ' + f.deg });
    else if (f.k === 'halfpipe' || f.k === 'quarterpipe' || f.k === 'chute') items.push({ s: f.s0, txt: f.k + ' ' + Math.round(f.s0) + '-' + Math.round(f.s1) + ' u (' + r1(f.t0) + 's-' + r1(f.t1) + 's), walls ' + f.deg });
    else if (f.k === 'drop') items.push({ s: f.s0, txt: 'drop ' + f.h + ' u at ' + Math.round(f.s0) + ' (' + r1(f.t0) + 's)' + (f.s1 > f.s0 ? ', roll-over' : ', cliff') });
    else if (f.k === 'crevasse') items.push({ s: f.s0, txt: 'crevasse ' + Math.round(f.s0) + '-' + Math.round(f.s1) + ' u (' + r1(f.t0) + 's), ' + f.w + ' u wide' + (f.bridge ? ', part width (bridge)' : '') });
    else if (f.k === 'fork') items.push({ s: f.s0, txt: 'shortcut (tree-island fork) ' + Math.round(f.s0) + '-' + Math.round(f.s1) + ' u (' + r1(f.t0) + 's-' + r1(f.t1) + 's), island at lat ' + f.lat });
    else if (f.k === 'secret') items.push({ s: f.s0, txt: 'secret lane ' + Math.round(f.s0) + '-' + Math.round(f.s1) + ' u (' + r1(f.t0) + 's-' + r1(f.t1) + 's), ' + Math.abs(f.lat) + ' u ' + (f.lat < 0 ? 'left' : 'right') + ' of the line' });
    else if (f.k === 'prop' && !['bleachers', 'chevron', 'trailsign'].includes(f.kind)) items.push({ s: f.s0, txt: 'landmark: ' + f.kind + ' (' + r1(f.t0) + 's)' });
  }
  items.sort((p, q2) => p.s - q2.s);
  for (let k = 0; k + 1 < cps.length; k++) {
    const s0 = cps[k], s1 = cps[k + 1], inS = items.filter(it => it.s >= s0 && it.s < s1);
    const g = c.gr.slice(Math.floor(s0 / c.step), Math.floor(s1 / c.step)), mg = g.reduce((m, n) => m + n, 0) / (g.length || 1);
    const rl = c.feat.filter(f => f.k === 'roller' && f.s0 >= s0 && f.s0 < s1).length;
    L.push('- **Section ' + (k + 1) + '**, ' + Math.round(s0) + '-' + Math.round(s1) + ' u (' + r1(c.tAt[Math.min(c.tAt.length - 1, Math.round(s0 / c.step))]) + 's-' + r1(c.tAt[Math.min(c.tAt.length - 1, Math.round(s1 / c.step))]) + 's), grade ' + r1(Math.atan(mg) * 180 / Math.PI) + '; ' + rl + ' rollers');
    for (const it of inS) L.push('  - ' + Math.round(it.s) + ': ' + it.txt);
  }
  L.push('');
}

// ---------- the comparison ----------
const groups = [['SSX On Tour', REFC.filter(c => /On Tour/.test(c.game))], ['SSX Tricky', REFC.filter(c => /Tricky/.test(c.game))]];
const rows = [
  ['Run time (s)', m => m.T], ['Beats per 10 s', m => m.beatsPer10], ['Beat gap median (s)', m => m.gapMed], ['Beat gap p90 (s)', m => m.gapP90], ['Longest quiet (s)', m => m.gapMax],
  ['Rests of 7 s or more', m => m.rests], ['Rail runs per minute', m => m.railRunsPerMin], ['Rail runs over 6 s', m => m.longRails], ['Berms per 10 s', m => m.bermsPer10], ['Longest berm chain', m => m.maxChain],
  ['Shortcuts per minute', m => m.forksPerMin], ['Turning (deg per 10 s)', m => m.turnPer10], ['Beats in last quarter (%)', m => m.quart[3]], ['Biggest air (% of run)', m => m.bigAirPos[0]],
];
if (REFC.length) {
  L.push('## Comparison with the reference', '');
  L.push('Reference times are at the digest\'s estimated 47 u/s; ours are measured. On Tour / Tricky columns are median [10th-90th percentile] over their courses (Pipedream, The Peak and The Village included). Beats are jump, rail-run and berm starts. A jump is a course feature (kicker, drop or crevasse on our side; the survey\'s jumps and holes on theirs), so our bot\'s ollies off rail ends and roller pops are not counted. Rollers are left out on both sides because the reference does not list them one by one.', '');
  L.push('| Metric | ' + OURS.map(c => c.name).join(' | ') + ' | ' + groups.map(g => g[0] + ' (' + g[1].length + ')').join(' | ') + ' |');
  L.push('|---|' + OURS.map(() => '---:').join('|') + '|' + groups.map(() => '---:').join('|') + '|');
  for (const [lab, f] of rows) {
    const gcell = list => { const v = list.map(c => f(c.m)).filter(x => x != null && isFinite(x)); return v.length ? r1(q(v, 0.5)) + ' [' + r1(q(v, 0.1)) + '-' + r1(q(v, 0.9)) + ']' : '-'; };
    L.push('| ' + lab + ' | ' + OURS.map(c => r1(f(c.m))).join(' | ') + ' | ' + groups.map(g => gcell(g[1])).join(' | ') + ' |');
  }
  L.push('', 'Rests (start, % of run): ' + OURS.map(c => c.name + ' ' + (c.m.restPos.join(', ') || 'none')).join('; ') + '.');
  L.push('Beats per quarter (%): ' + OURS.map(c => c.name + ' ' + c.m.quart.join('/')).join('; ') + '.');
  L.push('Biggest three airs (% of run): ' + OURS.map(c => c.name + ' ' + c.m.bigAirPos.join('/')).join('; ') + '.', '');
}
fs.mkdirSync('docs/maps', { recursive: true });
fs.writeFileSync('docs/beat_ours.md', L.join('\n'));

// ---------- maps ----------
for (const c of OURS) {
  const xs = c.x, ys = c.y; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < xs.length; i++) { x0 = Math.min(x0, xs[i] - 400); x1 = Math.max(x1, xs[i] + 400); y0 = Math.min(y0, ys[i] - 400); y1 = Math.max(y1, ys[i] + 400); }
  const W = 900, sc = W / (x1 - x0), H = Math.round((y1 - y0) * sc), X = v => ((v - x0) * sc).toFixed(1), Y = v => ((v - y0) * sc).toFixed(1);
  const pl = pts => pts.map(p => X(p[0]) + ',' + Y(p[1])).join(' ');
  const line = xs.map((v, i) => [v, ys[i]]);
  const o = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="sans-serif">',
    '<rect width="100%" height="100%" fill="#1b2030"/>',
    // piste as a fat line (width to scale, using the mean half-width)
    '<polyline points="' + pl(line) + '" fill="none" stroke="#e8eef8" stroke-width="' + (2 * (c.hw.reduce((m, n) => m + n, 0) / c.hw.length) * sc).toFixed(1) + '" stroke-linejoin="round" stroke-linecap="round"/>',
    '<polyline points="' + pl(line) + '" fill="none" stroke="#9fb4d4" stroke-width="1" stroke-dasharray="4 6"/>'];
  for (const p of c.secretPath) o.push('<polyline points="' + pl(p) + '" fill="none" stroke="#bfe8c8" stroke-width="' + (2 * p[0][2] * sc).toFixed(1) + '" stroke-linecap="round" opacity="0.9"/>');
  for (const p of c.crackPath) o.push('<polyline points="' + pl(p) + '" fill="none" stroke="#14203c" stroke-width="' + Math.max(2, 50 * sc).toFixed(1) + '"/>');
  for (const r of c.rails) o.push('<polyline points="' + r.px.map((v, k) => X(v) + ',' + Y(r.py[k])).join(' ') + '" fill="none" stroke="#ff3d7f" stroke-width="2"/>');
  for (const k of c.kickXY) o.push('<circle cx="' + X(k[0]) + '" cy="' + Y(k[1]) + '" r="' + (1.5 + k[2] * 1.3) + '" fill="#ffb020" stroke="#000" stroke-width="0.5"/>');
  // time ticks every 10 s along the line, from the bot's time table
  let next = 10;
  for (let i = 0; i < c.tAt.length; i += 1) if (c.tAt[i] >= next) { const j = Math.min(xs.length - 1, Math.round(i / 4)); o.push('<text x="' + X(xs[j] + 260) + '" y="' + Y(ys[j]) + '" fill="#9fb4d4" font-size="11">' + next + 's</text>'); next += 10; }
  o.push('<text x="10" y="20" fill="#fff" font-size="15">' + c.name + ' (' + r1(c.T) + ' s, ' + SKILL + ' bot)</text>',
    '<text x="10" y="38" fill="#9fb4d4" font-size="11">piste white, secret lanes green, crevasses dark, rails pink, kickers orange (size by K)</text></svg>');
  fs.writeFileSync('docs/maps/' + c.id + '.svg', o.join('\n'));
}
console.log('wrote docs/beat_ours.md and docs/maps/*.svg (' + OURS.map(c => c.id + ' ' + r1(c.T) + 's').join(', ') + '; reference courses ' + REFC.length + ')');
