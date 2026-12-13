// ==== 88_playlog.js ====
// Play log (Matt 2026-12-13: "log how I play and analyze it"). Off unless the link has #log (or ?log); once on it
// stays on in this browser (localStorage pl_log) until #nolog. Records each real run (not the attract demo):
//   meta     version, course, mode, rival level, catch-up, input mode, date
//   samples  10 a second: [t, s, lat, speed, tuck, brake, boosting, hype, air, rail, bail, steer, jump, grab,
//            boost key held] and, in a race, each rival's [s, speed, boosting, bail]
//   events   your tricks (name, pts, mult, stomp, sketchy), lands, bails (why), grinds, banks, rewinds, finish;
//            rivals' tricks (who, name, pts, stomp)
// At the finish (or quitting mid-run) the run is kept in localStorage (last 20) and downloaded as
// powderline-log-<course>-<time>.json. A chip at the top centre shows the log is on and saves every kept run in one file.
// Analyse with: node tools/playlog.js <file.json> [more files]. Display and recording only: nothing feeds the sim.
const PLOG = {
  on: false, run: null, n: 0, LS: 'pl_log', RUNS: 'pl_log_runs',
  init() {
    if (typeof location === 'undefined') return;
    // a build saved as playlog.html logs without the flag (double-clicking a file drops any #log)
    const want = /[#&?]log\b/.test(location.hash + '&' + location.search) || /playlog\.html$/.test(location.pathname), off = /[#&]nolog\b/.test(location.hash);
    try { if (want) localStorage.setItem(this.LS, '1'); if (off) localStorage.removeItem(this.LS); this.on = !off && (want || localStorage.getItem(this.LS) === '1'); } catch (e) { this.on = want; }
    if (!this.on) return;
    const chip = document.createElement('button');
    chip.id = 'plog'; chip.className = 'pix';
    chip.style.cssText = 'position:fixed;left:50%;top:max(6px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;font-size:12px;padding:4px 10px;border-radius:5px;border:0;background:#ff3d7f;color:#fff;opacity:.85;cursor:pointer';
    chip.addEventListener('click', () => this.saveAll());
    document.body.appendChild(chip); this.chip = chip; this.label();
  },
  label() { if (this.chip) this.chip.textContent = '● LOG ' + this.kept().length + ' runs ⬇'; },
  kept() { try { return JSON.parse(localStorage.getItem(this.RUNS) || '[]'); } catch (e) { return []; } },
  start(G) {
    if (!this.on || G.attract) { this.run = null; return; }
    const C = G.C;
    this.run = {
      v: 1, version: typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '', course: C.def.id, name: C.def.name,
      mode: G.rivals ? 'race' : 'trial', rivals: G.rivals ? G.rivals.map(v => v.P.id) : [], level: RIVAL.level, catchup: RIVAL.catchup,
      input: typeof INPUT !== 'undefined' ? INPUT.mode : '', date: new Date().toISOString(), startS: C.startS, finishS: C.finishS, seed: G.raceSeed,
      cols: ['t', 's', 'lat', 'sp', 'tuck', 'brake', 'boosting', 'hype', 'air', 'rail', 'bail', 'steer', 'jump', 'grab', 'boostKey'],
      rcols: ['s', 'sp', 'boosting', 'bail'], samples: [], rv: [], ev: [],
    };
    this.n = 0;
  },
  // after each step, before the events are handled
  step(G, inp) {
    const L = this.run; if (!L || G.attract) return;
    const r = G.run.rider, t = +G.run.t.toFixed(3), r2 = (x) => Math.round(x * 100) / 100;
    for (const e of r.events) {
      if (e.k === 'trick') L.ev.push([t, 'trick', e.name, e.pts, e.mult, e.stomp ? 1 : 0, e.sketchy ? 1 : 0]);
      else if (e.k === 'bail') L.ev.push([t, 'bail', e.why || e.msg, Math.round(r.s)]);
      else if (e.k === 'land') L.ev.push([t, 'land', e.hard ? 1 : 0, e.sketchy ? 1 : 0, e.stomp ? 1 : 0]);
      else if (e.k === 'bank') L.ev.push([t, 'bank', e.pts, e.mult]);
      else if (e.k === 'grind') L.ev.push([t, e.on ? 'grind' : 'grindEnd', e.q]);
      else if (e.k === 'secret') L.ev.push([t, 'secret']);
      else if (e.k === 'finish') L.ev.push([t, 'finish', G.run.time]);
    }
    if (G.rvShow) for (const q of G.rvShow) L.ev.push([t, 'rvTrick', q.v.P.id, q.name, q.pts, q.stomp ? 1 : 0]);
    if (G.run.done) { if (L.fin) return; L.fin = 1; } // one last sample on the line
    else if ((this.n++ % 12) !== 0) return; // 10 a second
    L.samples.push([t, Math.round(r.s), Math.round(r.lat), Math.round(speedOf(r)), r.tuck ? 1 : 0, r.brake ? 1 : 0, r.boosting ? 1 : 0, r2(r.hype),
      r.air ? 1 : 0, r.rail ? 1 : 0, r.bail > 0 ? 1 : 0, r2(inp ? inp.steer : 0), inp && inp.jump ? 1 : 0, inp && (inp.grab || inp.gk) ? 1 : 0, inp && inp.boost ? 1 : 0]);
    if (G.rivals) L.rv.push(G.rivals.map(v => { const q = v.run.rider; return [Math.round(q.s), Math.round(speedOf(q)), q.boosting ? 1 : 0, q.bail > 0 ? 1 : 0]; }));
  },
  // the run ended: finished (results) or quit
  end(G, how, extra) {
    const L = this.run; if (!L) return; this.run = null;
    if (L.samples.length < 20) return; // a restart on the line: nothing worth keeping
    L.end = how; L.time = G.run.done ? G.run.time : null; Object.assign(L, extra || {});
    if (G.rivals) L.field = G.rivals.map(v => ({ id: v.P.id, done: v.run.done, t: v.run.done ? v.run.time : null, s: Math.round(v.run.rider.s) }));
    const runs = this.kept(); runs.push(L);
    for (let k = 0; k < 6; k++) { try { localStorage.setItem(this.RUNS, JSON.stringify(runs.slice(-20 + k * 3))); break; } catch (e) { /* full: keep fewer */ } }
    this.label();
    this.download('powderline-log-' + L.course + '-' + L.date.replace(/[:.]/g, '-').slice(0, 19) + '.json', [L]);
  },
  saveAll() { const runs = this.kept(); if (runs.length) this.download('powderline-log-all-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.json', runs); },
  download(name, runs) {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ runs })], { type: 'application/json' }));
      a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    } catch (e) { console.warn('play log download', e); }
  },
};
