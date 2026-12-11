// Course sketch map + plan lint.
//   node tools/course-sketch.js [id ...]
// Reads docs/courses/<id>.plan.json (story, motif, palette, rooms with s0, moments), lays the rooms over the
// real course line, rides the pro bot for times, runs the portrait frame test per room, then:
//   - writes docs/courses/<id>.svg: a strip map (downhill to the right, cross-slope exaggerated 3x) coloured
//     by room, with the moments, plus a time strip of rooms, jobs and beats underneath
//   - prints the lint: the checklist items in docs/course_method.md that a tool can check.
// The plan describes the target. Lint failures on width or bare frames are the work the rebuild has to do.
const fs = require('fs'), vm = require('vm');
const ids = process.argv.slice(2).filter(a => !a.startsWith('-'));
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) }, OUT: null };
vm.createContext(sb);
const files = fs.readdirSync('vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f)
  .concat(fs.readdirSync('src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
vm.runInContext(files.map(f => fs.readFileSync(f, 'utf8')).join('\n') + `
OUT = COURSES.map(def => {
  const C = buildCourse(def), W = buildWorld(C), run = makeRun(C, W), r = run.rider, mem = {};
  const tAt = new Float32Array(C.n).fill(-1), frames = []; let next = 0;
  while (!run.done && run.t < 400) {
    stepRun(run, botInput(C, r, 'pro', mem));
    if (r.i >= 0 && tAt[r.i] < 0) tAt[r.i] = run.t;
    if (run.t >= next) {
      next += 0.5;
      const j = clamp(Math.round((r.s + 160) / STEP), 0, C.n - 1), ca = Math.cos(C.a[j]), sa = Math.sin(C.a[j]);
      let n = 0;
      for (let o = 0; o < W.ox.length; o++) {
        const dx = W.ox[o] - r.x, dy = W.oy[o] - r.y, u = dx * ca + dy * sa, l = -dx * sa + dy * ca;
        if (u < -162 || u > 344 || l < -118 || l > 118) continue;   // portrait phone view, 236 x 506
        if (W.models[W.om[o]].name === 'snowpole') continue;
        n++;
      }
      frames.push({ s: r.s, n });
    }
    r.events.length = 0;
  }
  if (tAt[0] < 0) tAt[0] = 0;
  let last = 0; for (let i = 0; i < C.n; i++) { if (tAt[i] >= 0) last = i; else if (i > 0) tAt[i] = tAt[last]; }
  const F = C.F, pts = [];
  for (let i = 0; i < C.n; i += 4) pts.push([C.x[i], C.y[i], C.a[i], C.hw[i], i * STEP]);
  return { rooms: (F.room || []).map(q => ({ name: q.name, s: q.s })), id: def.id, name: def.name, diff: def.diff, len: C.len, T: run.time || run.t, step: STEP, tAt: Array.from(tAt),
    hw: Array.from(C.hw), pts, frames,
    beats: [].concat(F.kick.map(q => ({ k: 'kick', s: q.s, size: q.size })), F.rail.map(q => ({ k: 'rail', s: q.s, e: q.s + q.len })),
      F.sec.filter(q => q.wf > 0.7 && q.k !== XK_PIPE).map(q => ({ k: 'berm', s: q.s0, e: q.s1 })),
      F.sec.filter(q => q.k === XK_PIPE).map(q => ({ k: 'pipe', s: q.s0, e: q.s1 })), F.crack.map(q => ({ k: 'crack', s: q.s })),
      F.drop.map(q => ({ k: 'drop', s: q.s }))) };
});
`, sb);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const JOB = { build: '#f0b54a', payoff: '#ff6a5a', release: '#6fd3a0' };
for (const c of sb.OUT) {
  if (ids.length && !ids.includes(c.id)) continue;
  const pf = `docs/courses/${c.id}.plan.json`;
  if (!fs.existsSync(pf)) { console.log(`${c.id}: no plan (${pf})`); continue; }
  const P = JSON.parse(fs.readFileSync(pf, 'utf8'));
  // a course built with rooms (Z tokens, 47_rooms.js) gives their real starts; the plan's s0 are then only the target
  if (c.rooms.length && c.rooms.length === P.rooms.length) P.rooms.forEach((r, k) => { r.s0 = c.rooms[k].s; });
  const ts = s => c.tAt[Math.max(0, Math.min(c.tAt.length - 1, Math.round(s / c.step)))];
  const R = P.rooms.map((r, k) => ({ ...r, k: k + 1, s1: k + 1 < P.rooms.length ? P.rooms[k + 1].s0 : c.len }));
  for (const r of R) {
    r.t0 = ts(r.s0); r.t1 = ts(r.s1); r.dur = r.t1 - r.t0;
    const hw = c.hw.slice(Math.round(r.s0 / c.step), Math.round(r.s1 / c.step));
    r.wMin = Math.round(2 * Math.min(...hw)); r.wMax = Math.round(2 * Math.max(...hw));
    const fr = c.frames.filter(f => f.s >= r.s0 && f.s < r.s1);
    r.bare = fr.length ? fr.filter(f => f.n === 0).length / fr.length : 0;
    let run = 0; r.bareRun = 0; for (const f of fr) { run = f.n === 0 ? run + 0.5 : 0; r.bareRun = Math.max(r.bareRun, run); }
    if (process.env.BARE) { const b = fr.filter(f => f.n === 0).map(f => Math.round(f.s)); if (b.length) console.log('bare', r.name, b.join(' ')); }
    r.objs = fr.length ? fr.reduce((a, f) => a + f.n, 0) / fr.length : 0;
  }
  // ---- lint ----
  const L = [], ok = (pass, msg) => L.push((pass ? 'PASS ' : 'FAIL ') + msg);
  ok(!!P.story && !!P.motif && !!P.palette, 'story, motif and palette written');
  ok(R.length >= 6 && R.length <= 9, `6-9 rooms (${R.length})`);
  const badDur = R.filter(r => r.dur < 8 - 0.01 || r.dur > 30 + 0.01);
  ok(!badDur.length, `rooms 8-30 s` + (badDur.length ? `: ${badDur.map(r => `${r.name} ${r.dur.toFixed(1)} s`).join(', ')}` : ''));
  const same = [];
  for (let k = 1; k < R.length; k++) {
    const a = R[k - 1], b = R[k];
    const d = (a.ground !== b.ground) + (a.edge !== b.edge) + (a.width !== b.width) + (a.kit.join() !== b.kit.join());
    if (d < 2) same.push(`${a.name}/${b.name}`);
  }
  ok(!same.length, 'neighbours differ in 2+ of ground, edge, width, kit' + (same.length ? ': ' + same.join(', ') : ''));
  const wAll = c.hw.slice(0, Math.round(c.len / c.step)).map(h => 2 * h), wmax = Math.max(...wAll), wmin = Math.min(...wAll);
  ok(wmax / wmin >= 2, `width ratio widest:narrowest >= 2 (now ${wmax}:${wmin} = ${(wmax / wmin).toFixed(2)})`);
  const necks = R.filter(r => r.width === 'neck'), thinNecks = necks.filter(r => r.wMin <= 220);
  ok(thinNecks.length >= 2, `2+ necks below 220 u (planned necks: ${necks.length}, already that narrow: ${thinNecks.length})`);
  const mr = (P.motif.rooms || []);
  ok(mr.length >= 3 && Math.max(...mr) > R.length * 2 / 3, `motif in 3+ rooms, peaking in the last third (rooms ${mr.join(', ')})`);
  const M = P.moments.map(m => ({ ...m, t: ts(m.s) }));
  const third = t => t < c.T / 3 ? 0 : t < c.T * 2 / 3 ? 1 : 2;
  ok(M.length >= 3 && [0, 1, 2].every(k => M.some(m => third(m.t) === k)), `three moments in first third, middle, finale (${M.map(m => m.name + ' ' + m.t.toFixed(0) + ' s').join(', ')})`);
  ok(M.every(m => m.framing), 'every moment has a framing');
  const noRel = [];
  for (const m of M) {
    const after = c.beats.filter(b => b.s > m.s + 300).map(b => ts(b.s)).sort((a, b) => a - b);
    let gapFound = false, prev = m.t; for (const t of after) { if (t > m.t + 10) break; if (t - prev >= 4) { gapFound = true; break; } prev = t; }
    if (!gapFound && after.length && after[0] - m.t < 4 && m !== M[M.length - 1]) noRel.push(m.name);
  }
  ok(!noRel.length, 'each moment (not the finale) gets a 4 s+ release within 10 s' + (noRel.length ? ': ' + noRel.join(', ') : ''));
  // play rules: every room changes how you ride, neighbours differ, no rule more than twice
  const noPlay = R.filter(r => !r.play || !r.play.rule || !r.play.what);
  ok(!noPlay.length, 'every room has a play rule' + (noPlay.length ? ': missing in ' + noPlay.map(r => r.name).join(', ') : ''));
  const ruleOf = r => (r.play && r.play.rule) || '';
  const samePlay = []; for (let i = 1; i < R.length; i++) if (ruleOf(R[i]) && ruleOf(R[i]) === ruleOf(R[i - 1])) samePlay.push(R[i - 1].name + ' / ' + R[i].name);
  ok(!samePlay.length, 'neighbouring rooms have different play rules' + (samePlay.length ? ': ' + samePlay.join(', ') : ''));
  const cnt = {}; for (const r of R) if (ruleOf(r)) cnt[ruleOf(r)] = (cnt[ruleOf(r)] || 0) + 1;
  const over = Object.entries(cnt).filter(([, n]) => n > 2);
  ok(!over.length, 'no play rule used more than twice' + (over.length ? ': ' + over.map(([k, n]) => `${k} ×${n}`).join(', ') : ''));
  const kits = R.filter(r => r.kit.length < 3);
  ok(!kits.length, 'every room has a kit of 3+ pieces' + (kits.length ? ': ' + kits.map(r => r.name).join(', ') : ''));
  const bareRooms = R.filter(r => !r.emptyOnPurpose && (r.bare > 0.10 || r.bareRun > 2));
  ok(!bareRooms.length, 'frame test (portrait): <=10% bare frames and no bare run over 2 s per room' +
    (bareRooms.length ? ': ' + bareRooms.map(r => `${r.name} ${(100 * r.bare).toFixed(0)}%/${r.bareRun.toFixed(1)} s`).join(', ') : ''));
  const lint = L.join('\n');
  console.log(`\n# ${c.name}\n${lint}\n\n| # | room | time | width now | bare now | objects in view |\n|---|---|---|---|---|---|`);
  for (const r of R) console.log(`| ${r.k} | ${r.name} | ${r.t0.toFixed(0)}-${r.t1.toFixed(0)} s (${r.dur.toFixed(0)}) | ${r.wMin}-${r.wMax} | ${(100 * r.bare).toFixed(0)}% (${r.bareRun.toFixed(1)} s) | ${r.objs.toFixed(1)} |`);

  // ---- SVG ----
  const Wd = 1800, pad = 40;
  const p0 = c.pts[0], p1 = c.pts[c.pts.length - 1];
  const A = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), ca = Math.cos(A), sa = Math.sin(A);
  const U = c.pts.map(p => [(p[0] - p0[0]) * ca + (p[1] - p0[1]) * sa, -(p[0] - p0[0]) * sa + (p[1] - p0[1]) * ca]);
  const EX = 3; // cross-slope exaggeration
  const uMax = Math.max(...U.map(u => u[0])), vs = U.map((u, i) => [u[1] - c.pts[i][3], u[1] + c.pts[i][3]]);
  const vMin = Math.min(...vs.map(v => v[0])), vMax = Math.max(...vs.map(v => v[1]));
  const k = (Wd - 2 * pad) / uMax, mapH = Math.max(140, (vMax - vMin) * k * EX + 40);
  const top = 120, X = u => pad + u * k, Y = v => top + 20 + (v - vMin) * k * EX;
  const o = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${top + mapH + 330}" font-family="Helvetica, Arial, sans-serif">`);
  o.push(`<rect width="100%" height="100%" fill="#1b2030"/>`);
  o.push(`<text x="${pad}" y="40" font-size="26" font-weight="bold" fill="#fff">${esc(c.name)} — design sketch</text>`);
  o.push(`<text x="${pad}" y="68" font-size="15" fill="#c8d0e0">${esc(P.story)}</text>`);
  o.push(`<text x="${pad}" y="92" font-size="13" fill="#8f9ab0">Motif: ${esc(P.motif.name)} · peaks at ${esc(P.motif.peak)} · map: downhill to the right, cross-slope ×${EX}</text>`);
  let sx = Wd - pad - 6 * 70;
  for (const [nm, col] of Object.entries(P.palette)) if (/^#/.test(col)) { o.push(`<rect x="${sx}" y="22" width="60" height="34" rx="4" fill="${col}" stroke="#000" stroke-opacity=".3"/><text x="${sx + 30}" y="72" font-size="11" fill="#c8d0e0" text-anchor="middle">${nm}</text>`); sx += 70; }
  // ribbon per room
  const idx = s => Math.max(0, Math.min(c.pts.length - 1, Math.round(s / (4 * c.step))));
  for (const r of R) {
    const i0 = idx(r.s0), i1 = idx(r.s1), L1 = [], R1 = [];
    for (let i = i0; i <= i1; i++) { L1.push(`${X(U[i][0]).toFixed(1)},${Y(U[i][1] - c.pts[i][3]).toFixed(1)}`); R1.unshift(`${X(U[i][0]).toFixed(1)},${Y(U[i][1] + c.pts[i][3]).toFixed(1)}`); }
    o.push(`<polygon points="${L1.concat(R1).join(' ')}" fill="${r.col}" stroke="${r.width === 'neck' ? '#ff9a3c' : '#000'}" stroke-width="${r.width === 'neck' ? 2 : 0.6}" stroke-opacity=".8"/>`);
    const im = idx((r.s0 + r.s1) / 2);
    o.push(`<text x="${X(U[im][0]).toFixed(0)}" y="${(Y(vMin) - 6).toFixed(0)}" font-size="12" fill="#fff" text-anchor="middle">${r.k}</text>`);
  }
  // centre line, moments
  o.push(`<polyline points="${U.map(u => X(u[0]).toFixed(1) + ',' + Y(u[1]).toFixed(1)).join(' ')}" fill="none" stroke="#1b2030" stroke-opacity=".35" stroke-width="1"/>`);
  M.forEach((m, n) => { const i = idx(m.s); o.push(`<circle cx="${X(U[i][0]).toFixed(1)}" cy="${Y(U[i][1]).toFixed(1)}" r="11" fill="#ff3f6c" stroke="#fff" stroke-width="2"/><text x="${X(U[i][0]).toFixed(1)}" y="${(Y(U[i][1]) + 4).toFixed(1)}" font-size="12" font-weight="bold" fill="#fff" text-anchor="middle">${n + 1}</text>`); });
  // time strip
  const sy = top + mapH + 20, TX = t => pad + t / c.T * (Wd - 2 * pad);
  for (const r of R) {
    const x0 = TX(r.t0), x1 = TX(r.t1);
    o.push(`<rect x="${x0.toFixed(1)}" y="${sy}" width="${(x1 - x0).toFixed(1)}" height="64" fill="${r.col}" stroke="#1b2030" stroke-width="2"/>`);
    o.push(`<rect x="${x0.toFixed(1)}" y="${sy + 64}" width="${(x1 - x0).toFixed(1)}" height="8" fill="${JOB[r.job] || '#888'}"/>`);
    o.push(`<text x="${(x0 + 5).toFixed(1)}" y="${sy + 18}" font-size="13" font-weight="bold" fill="#1b2030">${r.k}. ${esc(r.name)}</text>`);
    o.push(`<text x="${(x0 + 5).toFixed(1)}" y="${sy + 34}" font-size="10.5" fill="#2a3040">${esc(r.ground)}</text>`);
    o.push(`<text x="${(x0 + 5).toFixed(1)}" y="${sy + 48}" font-size="10.5" fill="#2a3040">edge: ${esc(r.edge)}</text>`);
    o.push(`<text x="${(x0 + 5).toFixed(1)}" y="${sy + 60}" font-size="10.5" fill="#2a3040">${r.width} · density ${r.density}</text>`);
  }
  const by = sy + 96;
  o.push(`<text x="${pad}" y="${by - 8}" font-size="11" fill="#8f9ab0">beats (current script): ▲ kicker  ▬ rail  ◠ berm/pipe  ✕ crevasse/drop</text>`);
  for (const b of c.beats) {
    const x = TX(ts(b.s));
    if (b.k === 'kick') { const h = 6 + 4 * (b.size || 1); o.push(`<path d="M${(x - h / 2).toFixed(1)},${by + 30} L${x.toFixed(1)},${by + 30 - h} L${(x + h / 2).toFixed(1)},${by + 30} Z" fill="#ff5a4a"/>`); }
    else if (b.k === 'rail') o.push(`<rect x="${x.toFixed(1)}" y="${by + 36}" width="${Math.max(2, TX(ts(b.e)) - x).toFixed(1)}" height="5" fill="#ffe14d"/>`);
    else if (b.k === 'berm' || b.k === 'pipe') o.push(`<rect x="${x.toFixed(1)}" y="${by + 46}" width="${Math.max(2, TX(ts(b.e)) - x).toFixed(1)}" height="5" fill="#4aa8ff"/>`);
    else o.push(`<text x="${x.toFixed(1)}" y="${by + 64}" font-size="11" fill="#fff" text-anchor="middle">✕</text>`);
  }
  M.forEach((m, n) => { const x = TX(m.t); o.push(`<line x1="${x}" y1="${sy - 4}" x2="${x}" y2="${by + 70}" stroke="#ff3f6c" stroke-width="2" stroke-dasharray="4 3"/><circle cx="${x}" cy="${by + 84}" r="10" fill="#ff3f6c"/><text x="${x}" y="${by + 88}" font-size="11" font-weight="bold" fill="#fff" text-anchor="middle">${n + 1}</text>`); });
  for (let t = 0; t <= c.T; t += 10) o.push(`<text x="${TX(t).toFixed(1)}" y="${by + 112}" font-size="10" fill="#8f9ab0" text-anchor="middle">${t}s</text>`);
  let ly = by + 136;
  M.forEach((m, n) => { o.push(`<text x="${pad}" y="${ly}" font-size="13" fill="#fff"><tspan fill="#ff3f6c" font-weight="bold">${n + 1}. ${esc(m.name)}</tspan> (${m.t.toFixed(0)} s) — ${esc(m.what)}</text>`); ly += 20; });
  o.push(`<text x="${pad}" y="${ly + 6}" font-size="11" fill="#8f9ab0">job: <tspan fill="${JOB.build}">■ build</tspan>  <tspan fill="${JOB.payoff}">■ payoff</tspan>  <tspan fill="${JOB.release}">■ release</tspan> · orange outline on the map = planned neck</text>`);
  o.push('</svg>');
  fs.writeFileSync(`docs/courses/${c.id}.svg`, o.join('\n'));
}
