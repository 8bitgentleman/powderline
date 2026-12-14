// Analyse play logs from the game's #log mode (src/88_playlog.js).
//   node tools/playlog.js <powderline-log-*.json> [more files]     one report per run, then a summary over all
// Per run: result and the field; boost (seconds, share, full bar left unspent, presses on an empty bar), tuck and
// brake share on the snow, average speed against each rival, bails (causes, seconds down), tricks (count, points,
// stomps, sketchy) against the rivals' tricks; and where the time went: the course cut in ten sections by distance,
// your time in each against the fastest rival and the field's median.
'use strict';
const fs = require('fs');
const files = process.argv.slice(2);
if (!files.length) { console.log('usage: node tools/playlog.js <log.json> [...]'); process.exit(1); }
const runs = [];
for (const f of files) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); for (const r of j.runs || [j]) runs.push(r); }
const fmt = (x, d = 1) => x == null ? '-' : x.toFixed(d);
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
// time a rider first reached distance s, from (t, s) samples (linear between samples)
function crossT(ts, ss, s) {
  for (let i = 1; i < ss.length; i++) if (ss[i] >= s && ss[i - 1] < s) { const u = (s - ss[i - 1]) / Math.max(1, ss[i] - ss[i - 1]); return ts[i - 1] + u * (ts[i] - ts[i - 1]); }
  return null;
}
const all = { n: 0, place: [], boostShare: [], fullIdle: [], tuck: [], bails: [], bailT: [], tricks: [], rvTricks: [], spRatio: [] };
for (const R of runs) {
  const C = R.cols, ix = Object.fromEntries(C.map((c, i) => [c, i])), S = R.samples, dt = 0.1;
  const col = (k) => S.map(x => x[ix[k]]);
  const t = col('t'), s = col('s'), sp = col('sp');
  const live = S.filter(x => x[ix.t] >= 0);
  const snow = live.filter(x => !x[ix.air] && !x[ix.rail] && !x[ix.bail]);
  const n = live.length, T = n * dt;
  const boostT = live.filter(x => x[ix.boosting]).length * dt;
  const fullIdle = live.filter(x => x[ix.hype] >= 0.98 && !x[ix.boosting]).length * dt;
  const emptyPress = live.filter(x => x[ix.boostKey] && x[ix.hype] < 0.02).length * dt;
  const avgHype = live.reduce((a, x) => a + x[ix.hype], 0) / Math.max(1, n);
  const tuck = snow.filter(x => x[ix.tuck]).length / Math.max(1, snow.length), brake = snow.filter(x => x[ix.brake]).length / Math.max(1, snow.length);
  const bailT = live.filter(x => x[ix.bail]).length * dt;
  const ev = R.ev || [], tricks = ev.filter(e => e[1] === 'trick'), bails = ev.filter(e => e[1] === 'bail'), rvT = ev.filter(e => e[1] === 'rvTrick');
  const why = {}; for (const b of bails) why[b[2]] = (why[b[2]] || 0) + 1;
  const mySp = live.reduce((a, x) => a + x[ix.sp], 0) / Math.max(1, n);
  console.log(`\n=== ${R.name} (${R.course}) ${R.mode} ${R.level || ''} ${R.date} ${R.version} input ${R.input}`);
  const field = (R.field || []).slice().sort((a, b) => (a.t || 1e9) - (b.t || 1e9));
  console.log(`  you ${fmt(R.time)} s, place ${R.place || '-'} of ${(R.field || []).length + 1}${R.end !== 'finish' ? '  (QUIT at ' + Math.round((s[s.length - 1] - R.startS) / (R.finishS - R.startS) * 100) + '%)' : ''} | field: ${field.map(f => f.id + ' ' + (f.t ? fmt(f.t) : '~')).join(', ')}`);
  console.log(`  boost ${fmt(boostT)} s (${pct(boostT, T)} of the run), full bar unspent ${fmt(fullIdle)} s, boost held on an empty bar ${fmt(emptyPress)} s, average hype ${fmt(avgHype, 2)}`);
  console.log(`  on the snow: tuck ${Math.round(tuck * 100)}%, brake ${Math.round(brake * 100)}% | average speed ${Math.round(mySp)}`);
  console.log(`  bails ${bails.length} (${Object.entries(why).map(([k, v]) => k + ' ' + v).join(', ') || 'none'}), ${fmt(bailT)} s down`);
  const pts = tricks.reduce((a, e) => a + e[3], 0);
  console.log(`  tricks ${tricks.length}, ${pts.toLocaleString()} pts, stomps ${tricks.filter(e => e[5]).length}, sketchy ${tricks.filter(e => e[6]).length}; biggest ${tricks.slice().sort((a, b) => b[3] - a[3]).slice(0, 3).map(e => e[2] + ' ' + e[3]).join(', ')}`);
  // rivals
  const ids = R.rivals || [], RV = R.rv || [];
  const rvLine = [];
  ids.forEach((id, k) => {
    const rs = RV.map(row => row[k][0]), rsp = RV.map(row => row[k][1]), rb = RV.map(row => row[k][2]);
    const liveK = RV.map((row, i) => t[i] >= 0);
    const avg = rsp.filter((_, i) => liveK[i]).reduce((a, b) => a + b, 0) / Math.max(1, liveK.filter(Boolean).length);
    const bo = rb.filter((b, i) => b && liveK[i]).length * dt;
    rvLine.push(`${id} speed ${Math.round(avg)} boost ${fmt(bo, 0)} s tricks ${rvT.filter(e => e[2] === id).length}`);
    all.spRatio.push(mySp / Math.max(1, avg));
  });
  if (ids.length) console.log('  rivals (while you rode): ' + rvLine.join(' | '));
  // where the time went: ten sections by distance
  if (ids.length && R.end === 'finish') {
    const S0 = R.startS, S1 = R.finishS, marks = Array.from({ length: 11 }, (_, i) => S0 + (S1 - S0) * i / 10);
    const mine = marks.map(m => crossT(t, s, m));
    const theirs = ids.map((id, k) => marks.map(m => crossT(t, RV.map(row => row[k][0]), m)));
    const rows = [];
    for (let i = 0; i < 10; i++) {
      const me = mine[i + 1] != null && mine[i] != null ? mine[i + 1] - mine[i] : null;
      const th = theirs.map(T => T[i + 1] != null && T[i] != null ? T[i + 1] - T[i] : null).filter(x => x != null).sort((a, b) => a - b);
      const best = th[0], med = th[Math.floor(th.length / 2)];
      const bl = bails.filter(b => b[3] >= marks[i] && b[3] < marks[i + 1]).length;
      const bo = S.filter(x => x[ix.s] >= marks[i] && x[ix.s] < marks[i + 1] && x[ix.boosting]).length * dt;
      rows.push(`  ${String(i * 10).padStart(3)}-${String(i * 10 + 10).padEnd(3)}% you ${fmt(me).padStart(5)}  best rival ${fmt(best).padStart(5)}  median ${fmt(med).padStart(5)}  lost vs median ${me != null && med != null ? (me - med >= 0 ? '+' : '') + fmt(me - med) : '-'}  boost ${fmt(bo)}${bl ? '  bails ' + bl : ''}`);
    }
    console.log('  where the time went (seconds per tenth of the course):\n' + rows.join('\n'));
  }
  all.n++; if (R.place) all.place.push(R.place); all.boostShare.push(boostT / Math.max(1, T)); all.fullIdle.push(fullIdle); all.tuck.push(tuck);
  all.bails.push(bails.length); all.bailT.push(bailT); all.tricks.push(tricks.length); all.rvTricks.push(rvT.length / Math.max(1, ids.length));
}
if (all.n > 1) {
  const m = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  console.log(`\n=== ${all.n} runs: place ${fmt(m(all.place))}, boost ${Math.round(m(all.boostShare) * 100)}% of the run, full bar unspent ${fmt(m(all.fullIdle))} s/run, tuck ${Math.round(m(all.tuck) * 100)}%, bails ${fmt(m(all.bails))}/run (${fmt(m(all.bailT))} s down), tricks ${fmt(m(all.tricks))}/run vs ${fmt(m(all.rvTricks))} per rival (seen), your speed ${Math.round(m(all.spRatio) * 100)}% of the rivals'`);
}
