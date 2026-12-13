const { chromium } = require('playwright');
const CSS = `
.panel.wide{width:min(96vw,1060px)}
.mdl{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;font-size:18px;color:var(--ink);box-shadow:0 3px 0 var(--ink),inset 0 -3px 0 rgba(0,0,0,.25);font-family:'Saira Extra Condensed';font-weight:900}
.mdl.b1{background:#c98a4a}.mdl.b2{background:#cfd6e0}.mdl.b3{background:var(--sun)}.mdl.b4{background:var(--ice)}.mdl.b0{background:rgba(255,255,255,.1);color:rgba(255,255,255,.3);box-shadow:inset 0 0 0 2px rgba(255,255,255,.2)}
.m4{color:var(--ice)}
.ladder{position:relative;height:30px;margin:10px 0 4px}
.ladder .tr{position:absolute;left:0;right:0;top:12px;height:6px;border-radius:3px;background:linear-gradient(90deg,var(--ice) 0 12%,var(--sun) 12% 38%,#cfd6e0 38% 66%,#c98a4a 66% 100%);opacity:.85;transform:skewX(-9deg)}
.ladder .tk{position:absolute;top:-2px;font-size:10px;transform:translateX(-50%);white-space:nowrap}
.ladder .you{position:absolute;top:6px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--hot);border:2px solid #fff}
.ladder .pb{position:absolute;top:8px;width:3px;height:14px;margin-left:-1px;background:#fff;opacity:.8}
.cards4 .card{padding:14px 14px 12px}
.card .big{display:flex;align-items:center;gap:10px;margin:8px 0 2px}
.card .big .t{font-size:34px;line-height:1}
.card .gap{font-size:13px;color:var(--sun)}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.chip{display:inline-flex;align-items:center;gap:5px;font-size:12px;padding:3px 8px;border-radius:12px;background:rgba(255,255,255,.1)}
.chip.on{background:rgba(255,210,63,.18);color:var(--sun)}
.chip.new{background:var(--hot);color:#fff}
.tabs{display:flex;gap:6px;margin:6px 0 12px}.tabs .btn{font-size:18px;padding:6px 16px}
.grid2{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;text-align:left}
.tbl{width:100%;border-collapse:collapse;font-size:15px}
.tbl th{font-family:Silkscreen;font-size:10px;opacity:.65;text-align:left;font-weight:400;padding:4px 6px}
.tbl td{padding:5px 6px;border-top:1px solid rgba(255,255,255,.08);font-variant-numeric:tabular-nums}
.tbl tr.top td{background:rgba(255,210,63,.1)}
.tbl tr.last td{background:rgba(255,61,127,.22)}
.tbl td.t{font-family:'Saira Extra Condensed';font-weight:900;font-size:22px;transform:skewX(-9deg)}
.boxx{background:var(--glass);border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:12px}
.boxx h4{font-family:Silkscreen;font-weight:400;font-size:11px;opacity:.7;margin-bottom:8px;letter-spacing:.06em}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}
.stats div span{display:block;font-family:Silkscreen;font-size:10px;opacity:.65}
.stats div b{font-family:'Saira Extra Condensed';font-weight:900;font-size:22px;display:inline-block;transform:skewX(-9deg)}
.stats div small{font-size:11px;opacity:.7;display:block}
.splits{display:flex;flex-direction:column;gap:5px;font-size:13px}
.splits .r{display:grid;grid-template-columns:70px 1fr 60px 60px;gap:8px;align-items:center}
.splits .bar{height:8px;border-radius:2px;background:rgba(255,255,255,.12);position:relative;overflow:hidden}
.splits .bar i{position:absolute;left:0;top:0;bottom:0;background:var(--ice)}
.dn{color:var(--good)}.up{color:var(--bad)}
.aw{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;text-align:left}
.badge{display:flex;gap:10px;align-items:center;background:var(--glass);border:1px solid rgba(255,255,255,.1);border-radius:8px;padding:9px}
.badge .ic{flex:none;width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:22px;background:rgba(255,255,255,.08);color:rgba(255,255,255,.3)}
.badge.on .ic{background:linear-gradient(135deg,var(--hot),#ff9a3d);color:#fff;box-shadow:0 3px 0 var(--ink)}
.badge.on.g .ic{background:linear-gradient(135deg,var(--sun),#ff9a3d)}
.badge.on.c .ic{background:linear-gradient(135deg,var(--ice),#7a6cff)}
.badge b{font-family:'Saira Extra Condensed';font-weight:900;font-size:18px;display:block;line-height:1;transform:skewX(-9deg);text-transform:uppercase}
.badge small{font-size:12px;opacity:.75;line-height:1.25;display:block;margin-top:3px}
.badge .pg2{height:4px;border-radius:2px;background:rgba(255,255,255,.12);margin-top:5px;overflow:hidden}.badge .pg2 i{display:block;height:100%;background:var(--ice)}
.badge:not(.on){opacity:.75}
.sum{display:flex;gap:22px;justify-content:center;margin:6px 0 14px;font-size:15px}
.sum b{font-family:'Saira Extra Condensed';font-weight:900;font-size:30px;display:block;transform:skewX(-9deg)}
.secx{font-family:Silkscreen;font-size:11px;opacity:.7;text-align:left;margin:14px 0 6px;letter-spacing:.06em}
.ttl{font-size:12px;opacity:.6;text-align:left;margin-top:4px}

.mrow{display:flex;gap:6px;margin:10px 0 6px}
.mrow .ms{flex:1;border-radius:6px;padding:5px 4px 4px;text-align:center;background:rgba(12,18,32,.88);border:2px solid rgba(255,255,255,.12);filter:saturate(.35) brightness(.75)}
.mrow .ms span{display:block;font-family:Silkscreen;font-size:9px;letter-spacing:.04em}
.mrow .ms b{font-family:'Saira Extra Condensed';font-weight:900;font-size:17px;display:inline-block;transform:skewX(-9deg)}
.mrow .ms.got{filter:none;background:rgba(22,30,50,.92)}
.mrow .ms.got.m1{border-color:#c98a4a}.mrow .ms.got.m2{border-color:#cfd6e0}.mrow .ms.got.m3{border-color:var(--sun)}.mrow .ms.got.m4{border-color:var(--ice)}
.mrow .ms.next{filter:none;border-style:dashed;border-color:currentColor}
.mrow.big .ms{padding:8px 6px 6px}.mrow.big .ms b{font-size:24px}.mrow.big .ms span{font-size:11px}
`;
const ft = (t) => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
// proposed pars (pro bot x 1.15 / 1.40 / 1.75, pro line = pro bot)
const C = [
  { n: 'First Tracks', d: 'BEGINNER · DAY', pro: 112.2, best: 141.62, md: 2, place: 1, aw: 5, awn: 8, score: 18450 },
  { n: 'Glasswing Ridge', d: 'INTERMEDIATE · DUSK', pro: 141.6, best: 176.40, md: 2, place: 2, aw: 3, awn: 8, score: 22100 },
  { n: 'Neon Couloir', d: 'EXPERT · NIGHT', pro: 143.7, best: 214.05, md: 1, place: 4, aw: 1, awn: 8, score: 9800 },
];
C.forEach(c => { c.par = [0, c.pro * 1.75, c.pro * 1.40, c.pro * 1.15, c.pro]; });
const ICON = ['', '●', '●', '★', '◆'], NM = ['', 'Bronze', 'Silver', 'Gold', 'Pro line'];
const ladder = (c, t, pb) => {
  const lo = c.pro * 0.97, hi = c.par[1] * 1.08, x = (v) => (100 * (v - lo) / (hi - lo)).toFixed(1);
  const tr = `<div class="tr" style="background:linear-gradient(90deg,var(--ice) 0 ${x(c.par[4])}%,var(--sun) ${x(c.par[4])}% ${x(c.par[3])}%,#cfd6e0 ${x(c.par[3])}% ${x(c.par[2])}%,#c98a4a ${x(c.par[2])}% ${x(c.par[1])}%,rgba(255,255,255,.15) ${x(c.par[1])}%)"></div>`;
  const tk = [4, 3, 2, 1].map(m => `<div class="tk pix m${m}" style="left:${x(c.par[m])}%;top:${m % 2 ? 22 : -4}px">${ft(c.par[m])}</div>`).join('');
  return `<div class="ladder">${tr}${tk}${pb ? `<div class="pb" style="left:${x(pb)}%"></div>` : ''}<div class="you" style="left:${x(t)}%"></div></div>`;
};
const medrow = (c, t, big) => `<div class="mrow${big ? ' big' : ''}">${[1, 2, 3, 4].map(m => `<div class="ms m${m}${t <= c.par[m] ? ' got' : ''}${m === c.md + 1 ? ' next' : ''}"><span>${t <= c.par[m] ? '✓' : m === 3 ? '★' : m === 4 ? '◆' : ''} ${m === 4 ? 'PRO' : NM[m].toUpperCase()}</span><b>${ft(c.par[m])}</b></div>`).join('')}</div>`;
const S = {};
S.courses = `<div class="logo disp" style="font-size:54px">Pick a <b>run</b></div>
<div class="modes"><button class="btn disp">Race</button><button class="btn sec disp">Time trial</button></div>
<div class="sum"><div><b class="m3">★ 0 / 3</b>Gold</div><div><b class="m2">● 2 / 3</b>Silver or better</div><div><b style="color:var(--sun)">1st</b>Race wins: 3</div></div>
<div class="cards cards4" style="grid-template-columns:repeat(3,1fr)">${C.map(c => {
  const nxt = c.md + 1;
  return `<div class="card" style="text-align:left${c.n === 'First Tracks' ? ';border-color:var(--ice)' : ''}"><h3 class="disp">${c.n}</h3><div class="d pix">${c.d}</div>
  <div class="big"><span class="mdl b${c.md}">${ICON[c.md]}</span><span class="t disp m${c.md}">${ft(c.best)}</span></div>
  ${medrow(c, c.best)}
  <div class="gap disp" style="font-size:16px">${NM[nxt]} ${ft(c.par[nxt])} · ${(c.best - c.par[nxt]).toFixed(1)} s to find</div>
  <div class="chips"><span class="chip on pix">🏁 BEST ${['', '1ST', '2ND', '3RD', '4TH'][c.place]}</span><span class="chip pix">TRICKS ${c.score.toLocaleString()}</span></div></div>`;
}).join('')}</div><button class="btn sec disp">Records</button><button class="btn sec disp">Back</button>`;

const runs = [[141.62, 2, 'Race · 1st', 'today', 1, 18450], [143.05, 2, 'Trial', 'today', 2, 12200], [147.90, 2, 'Race · 2nd', 'Dec 12', 2, 15300], [151.33, 2, 'Race · 1st', 'Dec 12', 3, 9900], [158.71, 1, 'Trial', 'Dec 11', 4, 7450]];
S.records = `<div class="logo disp" style="font-size:54px">Your <b>records</b></div>
<div class="tabs" style="justify-content:center"><button class="btn disp">First Tracks</button><button class="btn sec disp">Glasswing Ridge</button><button class="btn sec disp">Neon Couloir</button></div>
<div class="grid2"><div class="boxx"><h4>TOP RUNS · 41 RUNS RIDDEN</h4><table class="tbl"><tr><th></th><th>TIME</th><th></th><th>MODE</th><th>BAILS</th><th>TRICKS</th><th>WHEN</th></tr>
${runs.map((r, i) => `<tr class="${i === 0 ? 'top' : ''}"><td class="pix">${i + 1}</td><td class="t m${r[1]}">${ft(r[0])}</td><td><span class="mdl b${r[1]}" style="width:22px;height:22px;font-size:12px">${ICON[r[1]]}</span></td><td>${r[2]}</td><td>${r[4]}</td><td>${r[5].toLocaleString()}</td><td style="opacity:.7">${r[3]}</td></tr>`).join('')}</table>
<h4 style="margin-top:14px">SPLITS · BEST RUN VS YOUR BEST OF EACH</h4><div class="splits">
${[['Village', 31.2, 30.4], ['Rooftops', 34.9, 34.1], ['Log yard', 38.4, 37.0], ['Big air', 37.1, 36.9]].map(s => `<div class="r"><span class="pix" style="font-size:10px">${s[0].toUpperCase()}</span><div class="bar"><i style="width:${(s[1] / 40 * 100).toFixed(0)}%"></i></div><span>${s[1].toFixed(1)}</span><span class="dn">-${(s[1] - s[2]).toFixed(1)}</span></div>`).join('')}
<div class="ttl">Best of each stitched together: <b class="m2">2:18.40</b>, 3.2 s faster than your best run.</div></div></div>
<div><div class="boxx"><h4>MEDAL TIMES · YOUR BEST 2:21.62</h4>${medrow(C[0], 141.62, 1)}<div class="gap disp" style="font-size:16px;color:var(--sun)">Gold 2:09.03 · 12.6 s to find</div></div>
<div class="boxx" style="margin-top:12px"><h4>BESTS</h4><div class="stats">
<div><span>TRICK SCORE</span><b>18,450</b><small>today</small></div><div><span>BIGGEST TRICK</span><b>BS 720 MELON</b><small>4,200 pts · Big air</small></div>
<div><span>LONGEST GRIND</span><b>41 m</b><small>Rooftop rail</small></div><div><span>BIGGEST COMBO</span><b>x6</b><small>village rails</small></div>
<div><span>LONGEST AIR</span><b>2.4 s</b><small>Big air kicker</small></div><div><span>RACES</span><b>3 wins</b><small>of 22 · Pro rivals</small></div></div></div></div></div>
<button class="btn sec disp" style="margin-top:14px">Back</button>`;

const c0 = C[0], t = 141.62;
S.results = `<div class="pix" style="opacity:.7">FIRST TRACKS</div><div class="disp" style="font-size:44px;color:var(--sun)">You win!</div>
<div class="res disp m2">${ft(t)}</div><div class="disp" style="font-size:30px"><span class="m2">● Silver</span> · <span style="color:var(--ice)">New best</span></div>
<div style="max-width:640px;margin:10px 0">${medrow(c0, t, 1)}</div>
<div class="tag" style="margin:12px 0 6px">Gold is ${ft(c0.par[3])}: <b style="color:var(--sun)">12.6 s</b> to find. You lost the most in the <b>log yard</b> (+1.4 s on your best).</div>
<div class="row" style="justify-content:center;margin-top:16px"><div><span class="pix">TRICK SCORE</span>18,450 ★</div><div><span class="pix">BIGGEST TRICK</span>BS 720 Melon</div><div><span class="pix">LONGEST GRIND</span>41 m</div><div><span class="pix">BAILS</span>1</div></div>
<button class="btn disp">Retry</button><button class="btn sec disp">Next run</button><button class="btn sec disp">Records</button><button class="btn sec disp">Runs</button>`;

const A = [
  ['Every run', [['🏁', 'First finish', 'Finish all three runs', 1, 'g', 1], ['●', 'Silver lining', 'Silver on any run', 1, '', 1], ['★', 'Gold rush', 'Gold on all three', 0, 'g', 0], ['◆', 'On the line', 'Beat the pro line anywhere', 0, 'c', 0]]],
  ['Lines and riding', [['✓', 'Clean run', 'Finish without a bail', 1, '', 1], ['⌁', 'Roof runner', 'Ride the First Tracks rooftop line', 1, 'c', 1], ['❄', 'Secret keeper', 'Find all 5 secret lanes', 0, 'c', 0.4], ['⇢', 'Rail rat', 'Grind 1 km of rail, all time', 0, '', 0.62]]],
  ['Tricks', [['↻', 'Seven twenty', 'Land a 720', 1, '', 1], ['✶', 'Combo x8', 'Bank an x8 combo', 0, '', 0.75], ['⇵', 'Switch hitter', 'Land 10 switch tricks', 1, '', 1], ['☄', 'Hype burner', 'Boost for 20 s in one run', 0, '', 0.5]]],
  ['Racing', [['1', 'Podium', 'Top three in a race', 1, 'g', 1], ['🏆', 'Sweep', 'Win on all three runs', 0, 'g', 0.33], ['⚑', 'Legend slayer', 'Beat Legend rivals', 0, 'g', 0], ['↯', 'Clean pass', 'Pass three rivals on rails', 1, '', 1]]],
];
S.awards = `<div class="logo disp" style="font-size:54px">Your <b>awards</b></div><div class="tag" style="margin:8px 0 6px">9 of 24 earned · stored on this device only</div>
<div class="tabs" style="justify-content:center"><button class="btn sec disp">First Tracks</button><button class="btn sec disp">Glasswing Ridge</button><button class="btn sec disp">Neon Couloir</button><button class="btn disp">Awards</button></div>
${A.map(([h, list]) => `<div class="secx">${h.toUpperCase()}</div><div class="aw">${list.map(a => `<div class="badge${a[3] ? ' on' : ''} ${a[4]}"><div class="ic">${a[0]}</div><div style="flex:1"><b>${a[1]}</b><small>${a[2]}</small>${!a[3] && a[5] ? `<div class="pg2"><i style="width:${a[5] * 100}%"></i></div>` : ''}</div></div>`).join('')}</div>`).join('')}
<button class="btn sec disp" style="margin-top:14px">Back</button>`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:8765/index.html#mute'); await p.waitForTimeout(2500);
  await p.addStyleTag({ content: CSS });
  for (const k of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(S)) {
    await p.evaluate(([h, k]) => { MENU.set(h, 'mock'); document.querySelector('#menu .panel').classList.toggle('wide', k !== 'results'); document.activeElement && document.activeElement.blur(); }, [S[k], k]);
    await p.waitForTimeout(1200);
    await p.screenshot({ path: '/tmp/mock/' + k + '.png' });
  }
  await b.close();
})();
