// Generated courses (src/49_gen.js): build the room profile, read rhythm exemplars off the reference strips, and
// search seeds for the courses that ride best.
//   node tools/gen-course.js --profile                 ride the source courses, measure every room, rewrite GEN_PROFILE
//   node tools/gen-course.js --search [N] [--theme t]   generate N seeds per theme (default 40), ride each with the pro bot,
//                                                      score against the reference, write docs/gen/search.md
//   node tools/gen-course.js --show <seed> <theme>     one course: its rooms, script and beat strip
//   [--ref <beat_strip.md>]                            the reference digest (default as tools/beat-ours.js)
// The score (lower is better) adds how far each metric sits outside the reference band (beats per 10 s, p90 gap,
// longest quiet, rests, biggest air position, last-quarter share, rail runs, berms, run time), how far the course's
// beat-density curve is from the closest reference course's curve (the "exemplar"), and pro bot bails. A course that
// overlaps itself, crosses at a bad angle or that the pro bot can't finish is thrown out.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const LOAD = require('../test/_load.js');
const BO = require('./beat-ours.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const has = k => process.argv.includes(k);
const ROOT = LOAD.ROOT, GEN = path.join(ROOT, 'src/49_gen.js');
const REF = arg('--ref', BO.REF_DEFAULT);

const sb = LOAD.sandbox({});
vm.runInContext(LOAD.simCode() + BO.RIDE_CODE + `
// beats of one ride, in seconds, counted as tools/beat-ours.js counts them (kicker/drop/crevasse jumps, rail runs, berms)
function beatList(o) {
  const jumps = [...o.ev.filter(e => e.k === 'jump' && (e.size || e.tag === 'drop')), ...o.feat.filter(f => f.k === 'crevasse').map(f => ({ t0: f.t0, air: 0 }))];
  const rails = o.ev.filter(e => e.k === 'rail').map(e => [e.t0, e.t1]).sort((a, b) => a[0] - b[0]), runs = [];
  for (const [a, b] of rails) { if (runs.length && a - runs[runs.length - 1][1] < 2) runs[runs.length - 1][1] = Math.max(runs[runs.length - 1][1], b); else runs.push([a, b]); }
  const berms = o.feat.filter(f => f.k === 'berm' || f.k === 'offcamber').map(f => f.t0);
  return { beats: [...jumps.map(e => e.t0), ...runs.map(p => p[0]), ...berms].sort((a, b) => a - b), airs: jumps.map(e => [e.t0, e.air || 0]) };
}
// the line overlapping itself where it is not an overpass: two stretches more than 2000 apart whose pistes touch
function overlapAt(C) {
  // an overpass brings the two stretches close on either side of the crossing: that is the point of it
  const nearX = s => C.over.some(o => Math.abs(s - o.sU) < 900 || Math.abs(s - o.sL) < 900);
  const G = 200, cells = new Map(), key = (x, y) => Math.floor(x / G) + ',' + Math.floor(y / G);
  for (let i = 0; i < C.n; i += 4) { const k = key(C.x[i], C.y[i]); (cells.get(k) || cells.set(k, []).get(k)).push(i); }
  for (let i = 0; i < C.n; i += 4) {
    const gx = Math.floor(C.x[i] / G), gy = Math.floor(C.y[i] / G);
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (const j of cells.get((gx + dx) + ',' + (gy + dy)) || []) {
      if (j - i < 2000 / STEP) continue;
      const d = Math.hypot(C.x[i] - C.x[j], C.y[i] - C.y[j]);
      if (d < C.hw[i] + C.hw[j] + 60 && !nearX(i * STEP) && !nearX(j * STEP)) return [i * STEP, j * STEP];
    }
  }
  return null;
}
`, sb);

const r1 = v => v == null ? '-' : (Math.round(v * 10) / 10).toString();
const quant = BO.q;

// ---------- the reference: metrics and density curves ----------
const BINS = 10;
const curveOf = (beats, T) => { const c = new Array(BINS).fill(0); for (const b of beats) c[Math.min(BINS - 1, Math.floor(BINS * b / T))]++; const m = c.reduce((a, b) => a + b, 0) / BINS || 1; return c.map(v => v / m); };
const REFC = BO.loadRef(REF, REF.replace(/\.md$/, '.json'));
for (const c of REFC) {
  const V = 47, T = c.len / V;
  const b = c.ev.filter(e => (e.k === 'jump' && e.s0 != null) || e.k === 'berm' || e.k === 'off-camber').map(e => (e.s0 != null ? e.s0 : e.s) / V);
  const rails = c.ev.filter(e => e.k === 'rail' && e.s0 != null).map(e => ({ t0: e.s0 / V, t1: e.s1 / V }));
  c.curve = curveOf([...b, ...BO.mergedStarts(rails)].sort((x, y) => x - y), T);
}
const band = (list, f, lo, hi) => { const v = list.map(c => f(c.m)).filter(x => x != null && isFinite(x)); return [quant(v, lo), quant(v, hi)]; };
const BANDS = REFC.length ? {
  beatsPer10: band(REFC, m => m.beatsPer10, 0.2, 0.9), gapP90: [5, 9], gapMax: [8, band(REFC, m => m.gapMax, 0.1, 0.6)[1]],
  rests: [2, 5], railRunsPerMin: [3, 6.6], bermsPer10: [0.3, 1.6], last4: [12, 32], T: [95, 145],
} : null;

// distance of a value outside [lo, hi], in units of the band's width
const off = (v, [lo, hi]) => v == null ? 1 : v < lo ? (lo - v) / (hi - lo || 1) : v > hi ? (v - hi) / (hi - lo || 1) : 0;

function score(o) {
  const { beats, airs } = sb.beatList(o), T = o.T;
  const m = BO.oursMetrics(o);
  const big = airs.slice().sort((a, b) => b[1] - a[1])[0], bigPos = big ? 100 * big[0] / T : null;
  const parts = {
    beatsPer10: off(m.beatsPer10, BANDS.beatsPer10), gapP90: off(m.gapP90, BANDS.gapP90), gapMax: off(m.gapMax, BANDS.gapMax), rests: off(m.rests, BANDS.rests),
    railRunsPerMin: off(m.railRunsPerMin, BANDS.railRunsPerMin) * 0.5, bermsPer10: off(m.bermsPer10, BANDS.bermsPer10) * 0.5, last4: off(m.quart[3], BANDS.last4),
    T: off(T, BANDS.T), bigAir: bigPos == null ? 1 : (bigPos <= 16 || (bigPos >= 70 && bigPos <= 97)) ? 0 : 0.6,
  };
  // the exemplar: the reference course whose beat-density curve is closest
  const cur = curveOf(beats, T);
  let best = null;
  for (const c of REFC) { const d = c.curve.reduce((a, v, k) => a + Math.abs(v - cur[k]), 0) / BINS; if (!best || d < best.d) best = { d, c }; }
  parts.exemplar = best ? best.d * 2 : 0;
  const bails = o.ev.filter(e => e.k === 'bail').length;
  parts.bails = bails * 0.5;
  const tot = Object.values(parts).reduce((a, b) => a + b, 0);
  return { tot, parts, m, bigPos, bails, exemplar: best && best.c, curve: cur, beats };
}

function rideDef(def, skill) {
  sb.__def = def; sb.__skill = skill || 'pro';
  return vm.runInContext('(() => { const o = rideBeats(__def, __skill, false); o.over = o.C.over.length; o.overlap = overlapAt(o.C); o.roomS = (roomsOf(o.C) || []).map(r => [r.name, r.s0, r.s1]); delete o.C; return o; })()', sb);
}

// ---------- --profile: measure every room of the source courses ----------
if (has('--profile')) {
  const lib = vm.runInContext('genLibrary().map(r => ({ key: r.key, src: r.src, name: r.name, idx: r.idx, of: r.of, len: r.len }))', sb);
  const prof = {};
  for (const id of ['first', 'glass', 'couloir']) {
    const def = vm.runInContext('COURSES.find(c => c.id === ' + JSON.stringify(id) + ')', sb);
    const o = rideDef(def, 'pro'), { beats, airs } = sb.beatList(o);
    const tAtS = s => o.tAt[Math.max(0, Math.min(o.tAt.length - 1, Math.round(s / o.step)))];
    for (const [name, s0, s1] of o.roomS) {
      const t0 = tAtS(s0), t1 = Math.min(o.T, tAtS(Math.min(s1, o.len))), dur = t1 - t0;
      const b = beats.filter(x => x >= t0 && x < t1), g = [t0, ...b, t1], gaps = [];
      for (let k = 1; k < g.length; k++) gaps.push(g[k] - g[k - 1]);
      const air = Math.max(0, ...airs.filter(a => a[0] >= t0 && a[0] < t1).map(a => a[1]));
      const holes = o.feat.filter(f => f.k === 'crevasse' && f.s0 >= s0 && f.s0 < s1).length;
      const bails = o.ev.filter(e => e.k === 'bail' && e.s0 >= s0 && e.s0 < s1).length;
      prof[id + '_' + name] = { dur: +dur.toFixed(1), beats: b.length, per10: +(b.length / dur * 10).toFixed(2), quiet: +Math.max(...gaps).toFixed(1), air: +air.toFixed(2), holes, bails };
    }
  }
  // phrase: payoff = a big air (1.6 s+) or a hole to jump; release = a 6 s+ quiet stretch and not dense; else build
  for (const r of lib) {
    const p = prof[r.key]; if (!p) continue;
    p.phrase = r.idx === 0 ? 'start' : r.idx === r.of - 1 ? 'finish' : (p.air >= 1.6 || p.holes) ? 'payoff' : (p.quiet >= 6 && p.per10 < 3.2) ? 'release' : 'build';
    p.rest = p.quiet >= 6;
  }
  const src = fs.readFileSync(GEN, 'utf8'), A = '// @@GEN_PROFILE', B = '// @@END_GEN_PROFILE';
  const body = A + ' (written by node tools/gen-course.js --profile: pro bot, seconds)\nconst GEN_PROFILE = {\n' +
    Object.entries(prof).map(([k, v]) => '  ' + k + ': ' + JSON.stringify(v).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ') + ',').join('\n') + '\n};\n' + B;
  const i0 = src.indexOf(A), i1 = src.indexOf(B);
  if (i0 < 0 || i1 < 0) throw new Error('GEN_PROFILE markers not found in src/49_gen.js');
  fs.writeFileSync(GEN, src.slice(0, i0) + body + src.slice(i1 + B.length));
  console.log('room'.padEnd(18) + 'phrase   dur  beats/10s quiet  air  holes bails');
  for (const r of lib) { const p = prof[r.key]; if (p) console.log(r.key.padEnd(18) + p.phrase.padEnd(8) + String(p.dur).padStart(5) + String(p.per10).padStart(8) + String(p.quiet).padStart(8) + String(p.air).padStart(6) + String(p.holes).padStart(5) + String(p.bails).padStart(6)); }
  console.log('wrote GEN_PROFILE into src/49_gen.js (' + Object.keys(prof).length + ' rooms)');
}

// ---------- --templates: the reference courses' density curves and rest/air shapes ----------
if (has('--templates')) {
  for (const c of REFC) console.log((c.game.replace('SSX ', '') + ' ' + c.name).padEnd(34) + ' curve ' + c.curve.map(v => r1(v)).join(' ').padEnd(44) + ' rests ' + (c.m.restPos.join(',') || '-') + '  bigAir ' + c.m.bigAirPos.join('/'));
}

function evalDef(def) {
  let o;
  try { o = rideDef(def, 'pro'); } catch (e) { return { bad: e.message.slice(0, 80) }; }
  if (!o.done) return { bad: 'pro DNF at ' + Math.round(o.ev.length ? o.ev[o.ev.length - 1].s0 : 0), o };
  if (o.overlap) return { bad: 'piste overlaps itself at s ' + o.overlap.map(Math.round).join(' / '), o };
  return Object.assign(score(o), { o });
}

// ---------- --search ----------
if (has('--search')) {
  const N = +(process.argv[process.argv.indexOf('--search') + 1]) || 40;
  const themes = arg('--theme') ? [arg('--theme')] : vm.runInContext('Object.keys(GEN_THEMES)', sb);
  const res = [];
  // the hand-made courses, scored the same way, for scale
  for (const id of ['first', 'glass', 'couloir']) {
    const def = vm.runInContext('COURSES.find(c => c.id === ' + JSON.stringify(id) + ')', sb), e = evalDef(def);
    res.push({ ref: true, id, name: def.name, e });
  }
  const t0 = Date.now();
  for (const theme of themes) for (let seed = 1; seed <= N; seed++) {
    sb.__o = { seed, theme, mode: arg('--mode', 'forge') };
    const def = vm.runInContext('genCourse(__o)', sb);
    if (!def) { res.push({ seed, theme, e: { bad: 'rules not met' } }); continue; }
    res.push({ seed, theme, id: def.id, name: def.name, tpl: def.gen.tpl, rooms: def.gen.rooms.map(r => r.name || r.key), e: evalDef(def) });
  }
  const ok = res.filter(r => !r.ref && !r.e.bad).sort((a, b) => a.e.tot - b.e.tot), refs = res.filter(r => r.ref), bad = res.filter(r => !r.ref && r.e.bad);
  const row = r => { const e = r.e, m = e.m; return '| ' + (r.ref ? '**' + r.name + '**' : r.theme + ' ' + r.seed + ' (' + r.tpl + ')') + ' | ' + r1(e.tot) + ' | ' + r1(e.o.T) + ' | ' + r1(m.beatsPer10) + ' | ' + r1(m.gapP90) + ' | ' + r1(m.gapMax) + ' | ' + m.rests + ' | ' + r1(e.bigPos) + ' | ' + m.quart[3] + ' | ' + e.bails + ' | ' + (e.exemplar ? e.exemplar.name : '-') + ' |'; };
  const L = ['# Generated course search (generated)', '', 'By `node tools/gen-course.js --search ' + N + ' --mode ' + arg('--mode', 'forge') + '` (' + (arg('--mode', 'forge') === 'forge' ? 'every room forged new' : 'hand-built rooms shuffled') + '): ' + (res.length - 3) + ' courses, ' + ok.length + ' rideable, ' + bad.length + ' thrown out. Pro bot. Score: lower is better (0 = every metric inside the reference band and the density curve matches a reference course exactly). Exemplar = the reference course with the closest beat-density curve.', '',
    '| Course | Score | Time (s) | Beats/10 s | p90 gap | Longest quiet | Rests 7 s+ | Biggest air (%) | Last quarter (%) | Bails | Exemplar |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|'];
  for (const r of refs) if (!r.e.bad) L.push(row(r));
  for (const r of ok.slice(0, 15)) L.push(row(r));
  L.push('', 'Bands: ' + Object.entries(BANDS).map(([k, v]) => k + ' ' + v.map(r1).join('-')).join(', ') + '.', '');
  L.push('## Best five', '');
  for (const r of ok.slice(0, 5)) L.push('- **' + r.theme + ' ' + r.seed + '** (rhythm ' + r.tpl + '): ' + r.rooms.join(' → ') + '. Score parts: ' + Object.entries(r.e.parts).filter(p => p[1] > 0.01).map(([k, v]) => k + ' ' + r1(v)).join(', '));
  L.push('', '## Thrown out', '');
  const why = {}; for (const r of bad) { const k = r.e.bad.replace(/[\d.]+/g, 'n'); why[k] = (why[k] || 0) + 1; }
  for (const [k, n] of Object.entries(why)) L.push('- ' + n + ': ' + k);
  fs.mkdirSync(path.join(ROOT, 'docs/gen'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'docs/gen/search.md'), L.join('\n') + '\n');
  console.log(L.slice(4, 4 + 3 + refs.length + 15).join('\n'));
  console.log(L.slice(L.indexOf('## Thrown out')).join('\n'));
  console.log('searched ' + (res.length - 3) + ' in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s; wrote docs/gen/search.md');
}

// ---------- --show ----------
if (has('--show')) {
  const i = process.argv.indexOf('--show'), seed = +process.argv[i + 1], theme = process.argv[i + 2];
  sb.__o = { seed, theme, mode: arg('--mode', 'forge') };
  const def = vm.runInContext('genCourse(__o)', sb), e = evalDef(def);
  console.log(def.name, def.gen.tpl, '\n' + def.gen.rooms.map(r => r.slot.padEnd(8) + ' ' + r.key.padEnd(22) + ' ' + r.name + (r.recipe ? '  [' + r.recipe.mods.join(',') + ' w' + r.recipe.w + ' ' + r.recipe.surf + ']' : '')).join('\n'));
  if (e.bad) { console.log('BAD', e.bad); } else {
    console.log('score', r1(e.tot), JSON.stringify(Object.fromEntries(Object.entries(e.parts).map(([k, v]) => [k, +v.toFixed(2)]))));
    console.log('T', r1(e.o.T), 'beats/10', r1(e.m.beatsPer10), 'p90', r1(e.m.gapP90), 'max', r1(e.m.gapMax), 'rests', e.m.restPos.join(','), 'bigAir', r1(e.bigPos), 'quart', e.m.quart.join('/'), 'bails', e.bails, 'exemplar', e.exemplar && e.exemplar.name);
    console.log('rooms', e.o.roomS.map(([n, s0]) => n + '@' + Math.round(e.o.tAt[Math.round(s0 / e.o.step)]) + 's').join(' '));
    console.log('curve', e.curve.map(r1).join(' '), ' exemplar', e.exemplar.curve.map(r1).join(' '));
    for (const b of e.o.ev.filter(x => x.k === 'bail')) console.log('  bail', Math.round(b.s0), r1(b.t0) + 's', b.msg);
  }
  if (has('--script')) console.log(def.script);
}

// ---------- --strip <seed> <theme> <out.svg>: beat strips, the generated course against the hand-made ones ----------
if (has('--strip')) {
  const i = process.argv.indexOf('--strip'), seed = +process.argv[i + 1], theme = process.argv[i + 2], out = process.argv[i + 3];
  sb.__o = { seed, theme, mode: arg('--mode', 'forge') };
  const gdef = vm.runInContext('genCourse(__o)', sb), g = evalDef(gdef);
  const rows = [];
  for (const id of ['first', 'couloir']) { const d = vm.runInContext('COURSES.find(c => c.id === ' + JSON.stringify(id) + ')', sb), e = evalDef(d); rows.push({ name: d.name + ' (hand-made)', e, T: e.o.T, beats: e.beats, airs: sb.beatList(e.o).airs }); }
  const gl = sb.beatList(g.o);
  rows.push({ name: gdef.name + ' (generated)', e: g, T: g.o.T, beats: g.beats, airs: gl.airs, rooms: g.o.roomS.map(([n, s0]) => [n, g.o.tAt[Math.round(s0 / g.o.step)]]) });
  const ex = g.exemplar, V = 47;
  const exB = ex.ev.filter(e => (e.k === 'jump' && e.s0 != null) || e.k === 'berm' || e.k === 'off-camber' || (e.k === 'rail' && e.s0 != null)).map(e => (e.s0 != null ? e.s0 : e.s) / V);
  rows.push({ name: ex.game.replace('SSX ', '') + ': ' + ex.name + ' (closest reference)', T: ex.len / V, beats: exB.sort((a, b) => a - b), airs: ex.ev.filter(e => e.k === 'jump' && e.s0 != null).map(e => [e.s0 / V, (e.s1 - e.s0) / V]), ref: true });
  const W = 1500, L = 330, R = 30, H = 92, top = 64, sx = (t, T) => L + (W - L - R) * t / T;
  const o = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + (top + rows.length * H + 40) + '" font-family="sans-serif">', '<rect width="100%" height="100%" fill="#141824"/>',
    '<text x="16" y="28" fill="#fff" font-size="20" font-weight="bold">Beat strips: generated vs hand-made vs the closest reference course</text>',
    '<text x="16" y="50" fill="#9fb4d4" font-size="13">Time runs left to right, each strip scaled to its own run. Ticks: beats (jumps, rail runs, berms). Orange bars: airs, taller = longer. Shaded: rests of 7 s+. Generated strip: room starts labelled.</text>'];
  rows.forEach((r, k) => {
    const y = top + k * H, mid = y + 50, T = r.T;
    o.push('<text x="16" y="' + (mid - 6) + '" fill="#fff" font-size="15">' + r.name.replace(/&/g, '&amp;') + '</text>');
    const m = r.ref ? r.e : r.e.m;
    const mm = r.ref ? ex.m : r.e.m;
    o.push('<text x="16" y="' + (mid + 14) + '" fill="#9fb4d4" font-size="12">' + r1(T) + ' s' + (r.ref ? ' (est.)' : '') + ', ' + r1(mm.beatsPer10) + ' beats/10 s, p90 gap ' + r1(mm.gapP90) + ' s, ' + mm.rests + ' rests</text>');
    o.push('<line x1="' + L + '" y1="' + mid + '" x2="' + (W - R) + '" y2="' + mid + '" stroke="#3a4560"/>');
    const t = [0, ...r.beats, T];
    for (let j = 1; j < t.length; j++) if (t[j] - t[j - 1] >= 7) o.push('<rect x="' + sx(t[j - 1], T).toFixed(1) + '" y="' + (mid - 26) + '" width="' + (sx(t[j], T) - sx(t[j - 1], T)).toFixed(1) + '" height="40" fill="#2f6f5a" opacity="0.45"/>');
    for (const b of r.beats) o.push('<line x1="' + sx(b, T).toFixed(1) + '" y1="' + (mid - 12) + '" x2="' + sx(b, T).toFixed(1) + '" y2="' + (mid + 12) + '" stroke="#e8eef8" stroke-width="2"/>');
    for (const [a, v] of r.airs) if (v > 0.3) { const h = Math.min(30, v * 9); o.push('<rect x="' + (sx(a, T) - 2).toFixed(1) + '" y="' + (mid - 14 - h).toFixed(1) + '" width="4" height="' + h.toFixed(1) + '" fill="#ffb020"/>'); }
    if (r.rooms) r.rooms.forEach(([n, t0], j) => { const x = sx(t0, T); o.push('<line x1="' + x.toFixed(1) + '" y1="' + (mid - 40) + '" x2="' + x.toFixed(1) + '" y2="' + (mid + 22) + '" stroke="#ff3d7f" stroke-dasharray="3 3"/>', '<text x="' + (x + 3).toFixed(1) + '" y="' + (mid + (j % 2 ? 34 : -30)) + '" fill="#ff8fb4" font-size="11">' + n.replace('_', ' ') + '</text>'); });
  });
  o.push('</svg>');
  fs.writeFileSync(out, o.join('\n'));
  console.log('wrote ' + out);
}
