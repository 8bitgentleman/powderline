// ==== 80_ui.js ====
// Save data, the HUD and the menus.
const SAVE_KEY = 'powderline.v1';
const SAVE = (() => {
  let d = { best: {}, runs: {}, set: {} };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.best) d = Object.assign(d, s); } catch (e) { /* storage blocked */ }
  // saves from before the records screen: the best run becomes the first entry of its top five
  for (const id in d.best) { const b = d.best[id]; if (b.t != null && !d.runs[id]) d.runs[id] = { n: 1, top: [{ t: b.t, mode: '', place: 0, bails: null, score: b.score || 0, d: null }], sec: b.splits ? sectionTimes(b.splits, b.t) : [] }; }
  // audio defaults were 100% until v0.46.1, too loud (Matt). A save from before then that still sits at 100 never
  // moved that slider, so it takes the new default; a level the player set themselves is kept.
  const AUD = { sfx: 0.65, music: 0.6, voice: 0.65 };
  if (d.set && !d.set.audio2) for (const k in AUD) if (d.set[k] === 1) d.set[k] = AUD[k];
  d.set = Object.assign({ mute: false, sfx: AUD.sfx, music: AUD.music, voice: AUD.voice, fx: 1, ghost: true, haptics: true, touchSens: 1, mode: 'race', rivals: 'pro', catchup: true, depth: true, hud: 'quiet' }, d.set, { audio2: true });
  // phone controls (v0.62.0): the slider and buttons for everyone, except a save that had asked for the classic buttons
  if (!d.set.touchMode) d.set.touchMode = d.set.touchButtons ? 'classic' : 'easy';
  return d;
})();
function applySettings() { auSet(SAVE.set); FXLEVEL.v = SAVE.set.fx; touchApply(); RIVAL.level = SAVE.set.rivals; RIVAL.catchup = SAVE.set.catchup ? 'light' : 'off'; ZB.on = ZB.force != null ? ZB.force : SAVE.set.depth !== false; }
// The quiet screen (v0.62.0, Matt picked it over the busy one; Settings > Screen brings the full one back): your place
// (the clock in a time trial), one short message at a time, and boost without the shake and tint. The loud stamps, run
// strip, speed, score and edge tags are the full screen's: shell.html hides them under #hud.quiet.
function hudQuiet() { return SAVE.set.hud !== 'full'; }
const QUIET = { TRICK: 700, BANK: 2500, GAP: 2.5 }; // points a trick or a banked combo needs to get a message, s between them
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked */ } }
function loadGhost(id) { try { const g = localStorage.getItem('powderline.ghost.' + id); return g ? JSON.parse(g) : null; } catch (e) { return null; } }
function saveGhost(id, data) { try { localStorage.setItem('powderline.ghost.' + id, JSON.stringify(data)); } catch (e) { /* too big or blocked */ } }

// four medals: bronze, silver, gold and Pro (the pro bot's own time; GAME.par in 90_main.js)
const MEDALS = ['', 'Bronze', 'Silver', 'Gold', 'Pro'];
const MEDAL_ICON = ['', '●', '●', '★', '◆'];
function medalFor(t, par) { return t == null ? 0 : t <= par[4] ? 4 : t <= par[3] ? 3 : t <= par[2] ? 2 : t <= par[1] ? 1 : 0; }

// ----- local records (SAVE.runs[course id], this device only) -----
// { n: runs finished, top: [5 fastest {t, mode, place, bails, score, d}], sec: best time of each section,
//   score, trick {name, pts}, grind (s), air (s), combo (x), races, wins }
// A section runs from one split gate to the next (the last one to the finish) and is named for the room it starts in.
function sectionNames(C) {
  const gs = C.F.gate.filter(g => g.s > C.startS + 50).map(g => g.s), starts = [C.startS, ...gs];
  const room = (s) => { let n = ''; for (const r of C.F.room) if (r.s <= s + 1) n = r.name; const d = C.def.rooms && C.def.rooms[n]; return (d && d.title) || n; };
  const names = starts.map((s, k) => { const n = room(s + 60); return n ? n.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase()) : 'Section ' + (k + 1); });
  return names.map((n, k) => names.filter(m => m === n).length > 1 ? n + ' ' + (names.slice(0, k).filter(m => m === n).length + 1) : n);
}
function sectionTimes(splits, time) { const out = []; let a = 0; for (const t of [...splits, time]) { out.push(t - a); a = t; } return out; }
function recordRun(C, run) {
  const id = C.def.id, R = SAVE.runs[id] || (SAVE.runs[id] = { n: 0, top: [], sec: [] });
  const secs = sectionTimes(run.splits, run.time), was = R.sec.length === secs.length ? R.sec.slice() : null;
  R.n++;
  R.top.push({ t: run.time, mode: run.mode, place: run.place || 0, bails: run.bails, score: run.score, d: Date.now() });
  R.top.sort((a, b) => a.t - b.t); R.top.length = Math.min(R.top.length, 5);
  R.sec = was ? was.map((v, k) => Math.min(v, secs[k])) : secs;
  if (run.score > (R.score || 0)) R.score = run.score;
  if (run.trick && run.trick.pts > ((R.trick && R.trick.pts) || 0)) R.trick = run.trick;
  for (const k of ['grind', 'air', 'combo']) if (run[k] > (R[k] || 0)) R[k] = run[k];
  if (run.place) { R.races = (R.races || 0) + 1; if (run.place === 1) R.wins = (R.wins || 0) + 1; }
  saveNow();
  // where this run lost the most against the best of each section before it
  let lost = null;
  if (was && secs.length > 1) secs.forEach((v, k) => { const d = v - was[k]; if (d > 0.3 && (!lost || d > lost.d)) lost = { k, d }; });
  return { secs, was, lost };
}
// the four medal times as tiles: earned ones lit with a tick, the rest greyed out
function medalTiles(par, t, big) {
  return `<div class="mwrap"><div class="mrow${big ? ' big' : ''}">${[1, 2, 3, 4].map(m => { const got = t != null && t <= par[m];
    return `<div class="ms m${m}${got ? ' got' : ''}"><span class="pix">${got ? '✓' : m > 2 ? MEDAL_ICON[m] : ''} ${MEDALS[m].toUpperCase()}</span><b>${fmtTime(par[m])}</b></div>`; }).join('')}</div></div>`;
}
function medalBadge(md, small) { return `<span class="mdl b${md}${small ? ' sm' : ''}">${MEDAL_ICON[md] || '–'}</span>`; }
function nextMedalLine(par, t) { const md = medalFor(t, par); return md < 4 ? `${MEDALS[md + 1]} ${fmtTime(par[md + 1])} · ${(t - par[md + 1]).toFixed(1)} s to find` : 'Faster than the pro line'; }
function whenStr(d) {
  if (!d) return 'earlier';
  const a = new Date(d), n = new Date();
  if (a.toDateString() === n.toDateString()) return 'today';
  const y = new Date(n); y.setDate(n.getDate() - 1); if (a.toDateString() === y.toDateString()) return 'yesterday';
  return a.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const $ = (id) => document.getElementById(id);

// Fullscreen: Android Chrome and desktop. iPhone Safari has no element fullscreen (FS.ok() is false there, so the
// buttons hide); inside an iframe it also needs the frame to allow it.
const FS = {
  ok: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
  on: () => !!(document.fullscreenElement || document.webkitFullscreenElement),
  toggle() {
    if (!FS.ok()) return FS.help();
    try {
      if (FS.on()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      const el = document.documentElement, p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen && el.webkitRequestFullscreen();
      Promise.resolve(p).catch(() => FS.help()); // whichever way the phone is held: upright sees further ahead
    } catch (e) { FS.help(); }
  },
  // Blocked (the Claude app's viewer, iPhone Safari): say so and offer the way out
  help() {
    const back = GAME.state === 'paused' ? 'back' : 'title';
    MENU.set(`<div class="logo disp" style="font-size:44px">Full <b>screen</b></div>
      <div class="tag">This viewer doesn't allow full screen. Open the game in your phone's browser (Chrome on Android) and tap Full screen there, or use the browser menu's <b>Add to Home screen</b> to launch it like an app.</div>
      <a class="btn disp" style="text-decoration:none;display:inline-block" href="${FS_URL}" target="_blank" rel="noopener">Open in browser</a><button class="btn sec disp" data-go="${back}">Back</button>`, 'fshelp');
  },
};
const FS_URL = 'https://claude.ai/artifact/HSMpUiV2h4aKV8FocjXYw7';
const FS_BTN = () => `<button class="btn sec disp" data-go="fs">${FS.on() ? 'Exit full screen' : 'Full screen'}</button>`;
const HUD = {
  el: {}, callT: 0, msgT: 0, stripT: 0, hkGone: false,
  init() {
    for (const id of ['hud', 'h-t', 'h-split', 'h-sv', 'h-strip', 'h-call', 'h-count', 'h-bal', 'h-hype', 'h-sp', 'touch', 'menu', 'h-hk', 'h-stomp', 'h-airL', 'h-airR', 'h-send', 'h-edge', 'h-boost', 'h-new', 'h-tk']) this.el[id] = $(id);
    this.callN = this.el['h-call'].querySelector('.n'); this.callP = this.el['h-call'].querySelector('.p');
    this.segs = [...this.el['h-hype'].querySelectorAll('.segs i')];
    this.segs.forEach((e, i) => e.style.setProperty('--c', `color-mix(in srgb, var(--hot) ${Math.round(i / 9 * 100)}%, var(--ice))`));
    this.bal = this.el['h-bal'].querySelector('i');
    this.el.place = $('h-place');
  },
  show(on) { this.el.hud.classList.toggle('hide', !on); },
  setCourse(G) {
    // run strip (HUD v2, Matt 2026-12-13): a line from start (bottom) to finish (top), mostly straight with a few
    // bends where the course really turns, with you, your ghost, the rivals and the forks on it
    const S = this.strip = stripShape(G.C);
    const pt = (f) => S.at(f), pts = (a, b) => { const o = []; for (let k = 0; k <= 60; k++) { const q = pt(a + (b - a) * k / 60); o.push(q[0].toFixed(1) + ',' + (1000 - q[1] * 10).toFixed(1)); } return o.join(' '); };
    const F = (s) => clamp((s - G.C.startS) / (G.C.finishS - G.C.startS), 0, 1);
    this.el['h-strip'].innerHTML = `<svg viewBox="0 0 44 1000" preserveAspectRatio="none"><polyline class="ol" points="${pts(0, 1)}"/><polyline class="ln" points="${pts(0, 1)}"/><polyline class="done" points=""/>` +
      G.C.F.island.map((f) => `<polyline class="fk" points="${pts(F(f.s0), F(f.s1)).split(' ').map(p => { const [x, y] = p.split(','); return (+x - 7).toFixed(1) + ',' + y; }).join(' ')}"/>`).join('') + '</svg>' +
      `<b class="fin" style="left:${pt(1)[0].toFixed(1)}px"></b><i class="gh"></i>` + (G.rivals || []).map(v => `<i class="rv" style="background:${v.P.col}"></i>`).join('') + '<i class="me"></i>';
    const q = (c) => this.el['h-strip'].querySelector(c);
    Object.assign(S, { done: q('.done'), gh: q('.gh'), me: q('.me'), rv: [...this.el['h-strip'].querySelectorAll('.rv')], pts });
    // a race: the place chip under the clock
    this.el.place.classList.toggle('hide', !G.rivals);
    this.placeT = 0; this.quietT = 0;
    this.el['h-split'].textContent = ''; this.el['h-split'].className = '';
    this.trick('', '', ''); this.msg('');
  },
  // One callout slot at the top centre (far look-ahead band) for tricks, combo and messages.
  // Line 1: the name; line 2: points and the multiplier. Messages win over tricks while they show.
  call(n, p, mult, bad, dur) {
    const e = this.el['h-call'];
    this.callN.textContent = n;
    this.callP.textContent = p || '';
    if (mult) { const em = document.createElement('em'); em.textContent = (p ? ' ' : '') + '\u00d7' + mult; this.callP.appendChild(em); }
    e.classList.toggle('bad', !!bad); e.classList.toggle('on', !!n);
    e.classList.remove('pop'); void e.offsetWidth; if (n) e.classList.add('pop');
    this.callT = n ? (dur || 1.2) : 0;
  },
  trick(n, p, m, bad) {
    if (this.msgT > 0 && n) return;
    if (n && !bad && hudQuiet()) {
      // quiet: only a trick worth reading, and never on top of the last one before it could be read
      const pts = +String(p).replace(/\D/g, '');
      if (pts < QUIET.TRICK || this.quietT > 0) return;
      this.quietT = QUIET.GAP;
    }
    const mult = /x(\d+)/i.exec(m || ''); this.call(n, p, mult && +mult[1] > 1 ? mult[1] : 0, bad);
  },
  // before the start: the three medal times in the callout slot, through the countdown
  targets(par) {
    this.call('MEDAL TIMES', '', 0, false, 3.4);
    this.callP.innerHTML = [3, 2, 1].map((m) => `<span class="m${m}">${MEDAL_ICON[m]} ${fmtTime(par[m])}</span>`).join(' &nbsp;');
  },
  msg(t, dur) { this.msgT = t ? (dur || 1.2) : 0; this.call(t, '', 0, false, dur); },
  // a banked combo: every one on the full screen, on the quiet one only a big one that isn't talking over a trick
  bank(pts, mult) {
    if (hudQuiet() && (pts < QUIET.BANK || this.quietT > 0)) return;
    this.quietT = QUIET.GAP; this.msg('+' + pts.toLocaleString() + (mult > 1 ? '  (x' + mult + ')' : ''), 1.2);
  },
  split(delta) {
    const e = this.el['h-split'];
    if (delta == null) { e.textContent = ''; e.className = 'disp'; return; }
    e.textContent = fmtDelta(delta); e.className = 'disp ' + (delta > 0 ? 'up' : 'dn');
    this.splitT = 3; this.stripT = 1.5;
  },
  update(G, dt) {
    const run = G.run, r = run.rider, C = G.C;
    const t = run.done ? run.time : Math.max(0, run.t);
    this.el['h-t'].textContent = fmtTime(t);
    this.el['h-sv'].textContent = r.score ? r.score.toLocaleString() : '';
    const prog = clamp((r.s - C.startS) / (C.finishS - C.startS), 0, 1);
    this.el.hud.classList.toggle('paused', GAME.state === 'paused');
    // the quiet screen, a race (its clock goes there), and the easy phone buttons (their BOOST carries the hype)
    const q = hudQuiet(), cl = (q ? 'q' : '') + (G.rivals ? 'r' : '') + (TOUCH.used && !PAD.active && ezOn() ? 'e' : '');
    if (cl !== this.cl) { this.cl = cl; this.el.hud.classList.toggle('quiet', q); this.el.hud.classList.toggle('race', !!G.rivals); this.el.hud.classList.toggle('ez', cl.includes('e')); }
    if (this.quietT > 0) this.quietT -= dt;
    // key hint: desktop only, until the first boost
    if (r.boosting) this.hkGone = true;
    this.el['h-hk'].classList.toggle('hide', this.hkGone || (TOUCH.used && !PAD.active));
    const lit = Math.round(r.hype * this.segs.length);
    if (lit !== this.litN) { this.litN = lit; this.segs.forEach((e, i) => e.classList.toggle('on', i < lit)); }
    this.el['h-hype'].classList.toggle('full', r.hype > 0.98);
    this.el['h-hype'].classList.toggle('on', r.boosting);
    // BOOST BOOST over the bar: shows once there is hype to spend, lit when full, flashing while you boost
    const bo = this.el['h-boost'];
    bo.classList.toggle('show', run.live && (r.hype > 0.3 || r.boosting)); bo.classList.toggle('lit', r.hype > 0.98 || r.boosting); bo.classList.toggle('go', r.boosting);
    // AIR! pops at the sides: one at 0.7 s of air, the other at 1.4 s
    if (r.air && run.live) {
      if (!this.airA && r.airT > 0.7) { this.airA = true; this.pop('h-airL'); }
      if (!this.airB && r.airT > 1.4) { this.airB = true; this.pop('h-airR'); }
    } else this.airA = this.airB = false;
    this.el['h-sp'].textContent = Math.round((r.speed || 0) * 0.22);
    this.el['h-tk'].classList.toggle('on', run.live && r.tuck && !r.air && !r.rail); // you're tucked: the speed you're gaining
    const bal = this.el['h-bal'];
    bal.classList.toggle('hide', !r.rail || cl.includes('e')); // the easy phone controls balance for you
    if (r.rail) {
      this.bal.style.left = (50 + clamp(r.bal, -1, 1) * 48) + '%';
      // under the rider, never above it
      const ry = (scrY(G.rx, G.ry) - zLift(G.rz)) * V.scale, rx = scrX(G.rx, G.ry) * V.scale;
      bal.style.top = Math.round(ry + 34) + 'px'; bal.style.left = Math.round(rx) + 'px';
      // the arrow says which way to push: away from the needle
      bal.children[0].classList.toggle('on', r.bal > 0.3); bal.children[2].classList.toggle('on', r.bal < -0.3);
    }
    // countdown
    const cd = this.el['h-count'];
    if (GAME.state === 'paused') cd.textContent = '';
    else if (!run.live && !run.done && run.t < 0) cd.textContent = String(Math.min(3, Math.ceil(-run.t))); // in step with the voice: "three" at -3 s
    else if (run.live && run.t < 0.8) cd.textContent = 'GO!';
    else cd.textContent = '';
    if (this.msgT > 0) this.msgT -= dt;
    if (this.callT > 0) { this.callT -= dt; if (this.callT <= 0) this.el['h-call'].classList.remove('on'); }
    if (this.stripT > 0) this.stripT -= dt;
    this.el['h-strip'].classList.toggle('lit', this.stripT > 0);
    if (this.splitT > 0) { this.splitT -= dt; if (this.splitT <= 0) this.split(null); }
    // run strip
    const S = this.strip;
    this.dot(S.me, prog);
    const pk = Math.round(prog * 200); if (pk !== S.pk) { S.pk = pk; S.done.setAttribute('points', prog > 0 ? S.pts(0, prog) : ''); }
    if (G.rivals) this.race(G, dt);
    if (G.ghostPos) { S.gh.style.display = ''; this.dot(S.gh, clamp((G.ghostPos.s - C.startS) / (C.finishS - C.startS), 0, 1)); } else S.gh.style.display = 'none';
  },
  dot(el, f) { const q = this.strip.at(f); el.style.left = q[0].toFixed(1) + 'px'; el.style.bottom = q[1].toFixed(2) + '%'; },
  // the loud stamps (shell.html .loud): restart the CSS animation
  pop(id) { const e = this.el[id]; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  stomp() { this.pop('h-stomp'); },
  newTrick(n) { const e = $('h-new'); e.innerHTML = '<b>NEW!</b> ' + n.toUpperCase(); this.pop('h-new'); },
  send() { this.pop('h-send'); },
};
// The run strip's shape: the course centre line seen from start to finish, its sideways wander smoothed hard and
// snapped to a few steps, so it reads as a vertical line with a bend or two where the course really turns.
// at(f) for f 0..1 (start..finish) gives [x px in the 44 px strip, y % from the bottom].
function stripShape(C) {
  const n = 160, xs = [], ys = [], i0 = clamp(Math.round(C.startS / STEP), 0, C.n - 1), i1 = clamp(Math.round(C.finishS / STEP), 0, C.n - 1);
  for (let k = 0; k <= n; k++) { const i = Math.round(i0 + (i1 - i0) * k / n); xs.push(C.x[i]); ys.push(C.y[i]); }
  const ax = xs[n] - xs[0], ay = ys[n] - ys[0], L = Math.hypot(ax, ay) || 1, ux = ax / L, uy = ay / L;
  const lat = xs.map((x, k) => -(x - xs[0]) * uy + (ys[k] - ys[0]) * ux);
  const w = Math.max(3, Math.round(n / 10)), sm = lat.map((_, k) => { let a = 0, c = 0; for (let j = Math.max(0, k - w); j <= Math.min(n, k + w); j++) { a += lat[j]; c++; } return a / c; });
  const mx = Math.max(1e-6, ...sm.map(Math.abs));
  let off = sm.map(v => Math.round(v / mx * 2) / 2 * 11);
  for (let p = 0; p < 2; p++) off = off.map((v, k) => (off[Math.max(0, k - 1)] + v + off[Math.min(n, k + 1)]) / 3); // short diagonal bends
  return { at(f) { const u = clamp(f, 0, 1) * n, k = Math.min(n - 1, Math.floor(u)), t = u - k; return [22 + off[k] + (off[k + 1] - off[k]) * t, clamp(f, 0, 1) * 100]; } };
}

// a race on the HUD: rival dots on the run strip, who is on screen, the full screen's edge tag, and (twice a second)
// the place chip. No names follow the rivals (Matt, 2026-12-21: "Don't really add"): the jacket colour tells them apart
HUD.race = function (G, dt) {
  const C = G.C, L = G.rivals, me = G.run.rider, a = G.af == null ? 1 : G.af;
  L.forEach((v, k) => {
    const r = v.run.rider, dot = this.strip.rv[k];
    if (dot) this.dot(dot, clamp((r.s - C.startS) / (C.finishS - C.startS), 0, 1));
    const x = lerp(r.px, r.x, a), y = lerp(r.py, r.y, a), sx = scrX(x, y), sy = scrY(x, y) - zLift(lerp(r.pz, r.z, a));
    const on = !v.run.done && sx > 8 && sx < V.W - 8 && sy > 20 && sy < V.H - 4;
    v.onScr = on; v.scrX = sx;
  });
  // the nearest rival you can't see, within 3 s: a tag on the screen edge it's beyond (HUD v2; the ladder of
  // pills under the place went, Matt: clutter)
  const spd = Math.max(150, speedOf(me)), eg = this.el['h-edge'];
  let near = null, nd = 3;
  for (const v of L) { if (v.run.done || v.onScr) continue; const g = (v.run.rider.s - me.s) / spd; if (Math.abs(g) < nd) { nd = Math.abs(g); near = { v, g }; } }
  if (near && G.run.live && !hudQuiet()) {
    // the one behind sits on the bottom edge, and beside you when it would land on you (it covered the rider for up to
    // a third of a run on a phone held sideways, where the bottom of the screen is only just below the board)
    const up = near.g > 0, mx = scrX(G.rx, G.ry);
    let ex = clamp(near.v.scrX, 40, V.W - 40); if (!up && Math.abs(ex - mx) < 60) ex = mx + (ex < mx ? -60 : 60);
    const x = ex * V.scale;
    if (eg.dataset.id !== near.v.P.id + up) { eg.dataset.id = near.v.P.id + up; eg.className = 'pix ' + (up ? 'up' : 'dn'); eg.style.setProperty('--c', near.v.P.col);
      eg.innerHTML = up ? `<span class="ar"></span><span style="color:${near.v.P.col}">${near.v.P.name.toUpperCase()}</span><em></em>` : `<span style="color:${near.v.P.col}">${near.v.P.name.toUpperCase()}</span><em></em><span class="ar"></span>`; }
    eg.querySelector('em').textContent = (up ? '+' : '\u2212') + Math.abs(near.g).toFixed(1) + 's';
    eg.style.display = 'block';
    eg.style.transform = `translate(${Math.round(x)}px, ${up ? 'calc(var(--st) + 150px)' : 'calc(' + Math.round(V.H * V.scale) + 'px - var(--sb) - 44px)'}) translate(-50%, 0)`;
  } else if (eg.style.display !== 'none') { eg.style.display = 'none'; eg.dataset.id = ''; }
  if ((this.placeT -= dt) > 0) return;
  this.placeT = 0.5;
  // the place by race + style points (raceStandings), and under it where you stand in each
  const O = raceStandings(raceOrder(G)), k = O.findIndex(e => e.you), mine = O[k];
  this.el.place.innerHTML = `<div class="pl disp"><b>${ordinal(k + 1)}</b><small>/ ${O.length}</small></div>` +
    `<div class="rs pix">RACE <b>${mine.racePl}</b> · STYLE <b>${mine.stylePl || '–'}</b></div>`;
};
function ordinal(n) { return n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'); }

// ----- menus -----
// Game version: VERSION file + git short hash, stamped in by build.sh. Shown bottom-right on title and pause.
const GAME_VERSION = '@@VERSION@@';
const MENU = {
  el: null, screen: '',
  init() { this.el = $('menu'); },
  hide() { this.el.classList.add('hide'); this.screen = ''; },
  set(html, screen) {
    this.el.classList.remove('hide'); this.el.classList.toggle('home', screen === 'title'); this.el.classList.toggle('sky', screen !== 'title' && TITLE.up); this.el.innerHTML = '<div class="panel">' + html + '</div>' + (screen === 'title' || screen === 'pause' ? '<div class="ver">' + GAME_VERSION + '</div>' : '') + '<div class="padbar pix"></div>'; this.screen = screen;
    const first = this.el.querySelector('[data-go]'); if (first) first.focus({ preventScroll: true });
    this.el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { auInit(); SFX.ui(); GAME.go(b.dataset.go, b.dataset.arg); }));
    padHints();
  },
  title() {
    // the scene (Kiko, clouds, the logo) is 75_title.js. .logo is the words for screen readers and the long-press target
    // over the drawn letters (89_dev.js); coming back from the level select, the clouds cover the change
    if (this.screen === 'courses' && !TITLE.up) return TITLE.back(() => { this.screen = ''; this.title(); });
    TITLE.show();
    this.set(`<h1 class="logo">Powderline</h1>
      <button class="btn disp play" data-go="play">Play</button><div class="more"><button class="btn sec disp" data-go="help">Controls</button><button class="btn sec disp" data-go="settings">Settings</button>${FS_BTN()}</div>`, 'title');
  },
  courses() {
    let gold = 0, silver = 0, wins = 0;
    const cards = COURSES.map((c, i) => {
      const b = SAVE.best[c.id], R = SAVE.runs[c.id] || {}, par = GAME.par(i), t = b ? b.t : null, md = medalFor(t, par);
      if (md >= 3) gold++; if (md >= 2) silver++; wins += R.wins || 0;
      const chips = (b && b.place ? `<span class="chip on pix">🏁 BEST ${ordinal(b.place).toUpperCase()}</span>` : '') + (b && b.score ? `<span class="chip pix">TRICKS ${b.score.toLocaleString()}</span>` : '');
      const pic = COURSE_THUMBS[c.id]; // a side-on scene of the course (73_thumbs_data.js, tools/thumbs.js)
      return `<div class="card" tabindex="0" data-go="race" data-arg="${i}">
        ${pic ? `<img class="thumb" src="${pic}" alt="">` : ''}<h3 class="disp">${c.name}</h3><div class="d pix">${c.diff.toUpperCase()} · ${c.tod.toUpperCase()}</div>
        ${t != null ? `<div class="big">${medalBadge(md)}<span class="t disp m${md}">${fmtTime(t)}</span></div>` : `<div class="s">${c.blurb}</div>`}
        ${medalTiles(par, t)}
        ${t != null ? `<div class="gap disp">${nextMedalLine(par, t)}</div>` : ''}
        ${chips ? `<div class="chips">${chips}</div>` : ''}
      </div>`;
    }).join('');
    const md = SAVE.set.mode === 'trial' ? 'trial' : 'race', n = COURSES.length;
    const modes = `<div class="modes"><button class="btn${md === 'race' ? '' : ' sec'} disp" data-go="mode" data-arg="race">Race</button><button class="btn${md === 'trial' ? '' : ' sec'} disp" data-go="mode" data-arg="trial">Time trial</button></div>
      <div class="tag">${md === 'race' ? 'Five rivals ride with you: Pip, Bram, Sela, Moz and Dot. Each picks its own lines.' : 'Just you, the clock and your best-run ghost.'}</div>`;
    const sum = `<div class="sum"><div><b class="m3">★ ${gold}/${n}</b>Gold</div><div><b class="m2">● ${silver}/${n}</b>Silver+</div><div><b style="color:var(--sun)">${wins}</b>Race wins</div></div>`;
    // header in one band (logo left, totals right) so four cards fit an artifact frame without much scrolling
    this.set(`<div class="chead"><div class="logo disp">Pick a <b>run</b></div>${sum}</div>${modes}<div class="cards c${n}">${cards}</div><button class="btn sec disp" data-go="records" data-arg="0">Records</button><button class="btn sec disp" data-go="title">Back</button>`, 'courses');
    const pn = this.el.querySelector('.panel'); pn.classList.add('wide', 'cpick'); pn.scrollTop = 0;
  },
  // per-course records: top five runs, best of each section, medal times, bests
  records(ci) {
    ci = +ci || 0;
    const c = COURSES[ci], C = GAME.course(ci).C, b = SAVE.best[c.id] || {}, R = SAVE.runs[c.id] || { n: 0, top: [], sec: [] }, par = GAME.par(ci);
    const tabs = COURSES.map((k, i) => `<button class="btn${i === ci ? '' : ' sec'} disp" data-go="records" data-arg="${i}">${k.name}</button>`).join('');
    const rows = R.top.map((r, j) => { const m = medalFor(r.t, par);
      return `<tr class="${j === 0 ? 'top' : ''}"><td class="pix">${j + 1}</td><td class="t m${m}">${fmtTime(r.t)}</td><td>${m ? medalBadge(m, true) : ''}</td><td>${!r.mode ? '—' : r.mode === 'trial' ? 'Trial' : 'Race' + (r.place ? ' · ' + ordinal(r.place) : '')}</td><td>${r.bails == null ? '—' : r.bails}</td><td>${(r.score || 0).toLocaleString()}</td><td class="dim">${whenStr(r.d)}</td></tr>`; }).join('');
    const table = R.top.length ? `<table class="tbl"><tr><th></th><th>TIME</th><th></th><th>MODE</th><th>BAILS</th><th>TRICKS</th><th>WHEN</th></tr>${rows}</table>`
      : `<div class="s dim" style="padding:8px 0">${b.t != null ? 'Your best so far is ' + fmtTime(b.t) + '. Runs from now on are listed here.' : 'No runs yet. Finish one and it shows up here.'}</div>`;
    // splits: the best run's sections against the best of each
    const names = sectionNames(C), bs = b.splits && b.t != null ? sectionTimes(b.splits, b.t) : null;
    let splits = '';
    if (bs && bs.length === names.length && R.sec.length === names.length) {
      const mx = Math.max(...bs), sob = R.sec.reduce((a, v) => a + v, 0);
      splits = `<h4 style="margin-top:14px">SPLITS · BEST RUN VS YOUR BEST OF EACH</h4><div class="splits">${bs.map((v, k) => { const d = v - R.sec[k];
        return `<div class="r"><span class="pix">${names[k].toUpperCase()}</span><div class="bar"><i style="width:${(v / mx * 100).toFixed(0)}%"></i></div><span>${v.toFixed(1)}</span><span class="${d > 0.05 ? 'dn' : 'dim'}">${d > 0.05 ? '−' + d.toFixed(1) : '='}</span></div>`; }).join('')}
        ${b.t - sob > 0.05 ? `<div class="ttl">Best of each stitched together: <b class="m${medalFor(sob, par)}">${fmtTime(sob)}</b>, ${(b.t - sob).toFixed(1)} s faster than your best run.</div>` : ''}</div>`;
    }
    const stat = (k, v, sub) => `<div><span>${k}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const bests = [
      stat('TRICK SCORE', (b.score || 0).toLocaleString()),
      stat('BIGGEST TRICK', R.trick ? R.trick.name : '—', R.trick ? R.trick.pts.toLocaleString() + ' pts' : ''),
      stat('LONGEST GRIND', R.grind ? R.grind.toFixed(1) + ' s' : '—'),
      stat('BIGGEST COMBO', R.combo ? 'x' + R.combo : '—'),
      stat('LONGEST AIR', R.air ? R.air.toFixed(1) + ' s' : '—'),
      stat('RACES', R.races ? (R.wins || 0) + (R.wins === 1 ? ' win' : ' wins') : '—', R.races ? 'of ' + R.races + (b.place ? ' · best ' + ordinal(b.place) : '') : ''),
    ].join('');
    this.set(`<div class="logo disp" style="font-size:54px">Your <b>records</b></div><div class="tabs">${tabs}</div>
      <div class="grid2"><div class="boxx"><h4>TOP RUNS${R.n ? ' · ' + R.n + ' RUNS RIDDEN' : ''}</h4>${table}${splits}</div>
      <div><div class="boxx"><h4>MEDAL TIMES${b.t != null ? ' · YOUR BEST ' + fmtTime(b.t) : ''}</h4>${medalTiles(par, b.t, true)}${b.t != null ? `<div class="gap disp">${nextMedalLine(par, b.t)}</div>` : ''}</div>
      <div class="boxx" style="margin-top:12px"><h4>BESTS</h4><div class="stats">${bests}</div></div></div></div>
      <button class="btn sec disp" data-go="courses" style="margin-top:14px">Back</button>`, 'records');
    this.el.querySelector('.panel').classList.add('wide');
    const cur = this.el.querySelector(`.tabs [data-arg="${ci}"]`); if (cur) cur.focus();
  },
  // the trick card (82_teach.js): by moment, in the wording of the input you are using
  help() { this.set(TEACH.card() + '<button class="btn disp" data-go="back">Back</button>', 'help'); TEACH.bind(this.el); this.el.querySelector('.panel').classList.add('wide'); },
  book() { this.set(BOOKS.screen() + '<button class="btn disp" data-go="back">Back</button>', 'book'); TEACH.bind(this.el); this.el.querySelector('.panel').classList.add('wide'); },
  settings() {
    const s = SAVE.set;
    this.set(`<div class="logo disp" style="font-size:54px">Set<b>tings</b></div>
      <label class="chk"><input type="checkbox" id="o-mute" ${s.mute ? 'checked' : ''}> Mute all sound <span class="pix" style="opacity:.6">(M)</span></label>
      ${[['sfx', 'Sound effects'], ['music', 'Music'], ['voice', 'Announcer voice'], ['fx', 'Screen FX (shake, speed lines)']].map(([k, n]) =>
        `<label class="sld"><span>${n}</span><input type="range" min="0" max="100" step="5" data-k="${k}" value="${Math.round(s[k] * 100)}"><b>${Math.round(s[k] * 100)}</b></label>`).join('')}
      <label class="chk"><input type="checkbox" id="o-gh" ${s.ghost ? 'checked' : ''}> Race my best-run ghost</label>
      <label class="sld"><span>Rivals</span><select id="o-rv">${[['chill', 'Chill'], ['pro', 'Pro'], ['legend', 'Legend']].map(([k, n]) => `<option value="${k}"${s.rivals === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="chk"><input type="checkbox" id="o-cu" ${s.catchup ? 'checked' : ''}> Rivals keep the race close <span class="pix" style="opacity:.6">(light catch-up)</span></label>
      <label class="sld"><span>Screen</span><select id="o-hud">${[['quiet', 'Quiet'], ['full', 'Full']].map(([k, n]) => `<option value="${k}"${s.hud === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="sld"><span>Phone controls</span><select id="o-tm">${[['easy', 'Slider and buttons'], ['gestures', 'Thumb gestures'], ['classic', 'Classic buttons']].map(([k, n]) => `<option value="${k}"${s.touchMode === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="sld"><span>Thumb sensitivity</span><input type="range" min="50" max="150" step="10" data-k="touchSens" value="${Math.round(s.touchSens * 100)}"><b>${Math.round(s.touchSens * 100)}</b></label>
      <label class="chk"><input type="checkbox" id="o-hap" ${s.haptics ? 'checked' : ''}> Vibration and controller rumble <span class="pix" style="opacity:.6">(landings, bails, rails)</span></label>
      <label class="chk"><input type="checkbox" id="o-zb" ${s.depth !== false ? 'checked' : ''}> Pixel-exact depth <span class="pix" style="opacity:.6">(rails over roofs, riders under bridges; off on a slow phone)</span></label>
      <label class="chk"><input type="checkbox" id="o-ls" ${s.lessons !== false ? 'checked' : ''}> Trick lessons on kickers <span class="pix" style="opacity:.6">(${LESSONS.filter((l) => SAVE.learn && SAVE.learn[l.id]).length} of ${LESSONS.length} done)</span></label>
      <button class="btn sec disp" data-go="relearn">Replay lessons</button>
      <button class="btn disp" data-go="back">Done</button>`, 'settings');
    const bind = (id, k) => $(id).addEventListener('change', (e) => { s[k] = e.target.checked; saveNow(); applySettings(); });
    bind('o-mute', 'mute'); bind('o-gh', 'ghost'); bind('o-zb', 'depth'); bind('o-cu', 'catchup'); bind('o-ls', 'lessons');
    $('o-rv').addEventListener('change', (e) => { s.rivals = e.target.value; saveNow(); applySettings(); });
    for (const [id, k] of [['o-hud', 'hud'], ['o-tm', 'touchMode']]) $(id).addEventListener('change', (e) => { s[k] = e.target.value; saveNow(); touchReset(); padHints(); });
    bind('o-hap', 'haptics'); $('o-hap').addEventListener('change', () => haptic('trick'));
    this.el.querySelectorAll('.sld input').forEach((inp) => inp.addEventListener('input', () => {
      s[inp.dataset.k] = inp.value / 100; inp.nextElementSibling.textContent = inp.value; applySettings();
      if (inp.dataset.k === 'sfx') SFX.ui(); if (inp.dataset.k === 'voice') say('clean', true);
    }));
    this.el.querySelectorAll('.sld input').forEach((inp) => inp.addEventListener('change', saveNow));
  },
  pause() {
    const note = PAD.note ? `<div class="tag" style="color:var(--sun)">${PAD.note}</div>` : ''; PAD.note = '';
    this.set(`<div class="logo disp" style="font-size:64px">Paused</div>${note}<div style="margin-top:18px">
      <button class="btn disp" data-go="resume">Resume</button><button class="btn sec disp" data-go="rewind">Back to last spot</button><button class="btn sec disp" data-go="race" data-arg="${GAME.ci}">Restart</button><button class="btn sec disp" data-go="help">Controls</button><button class="btn sec disp" data-go="book">Trick book</button><button class="btn sec disp" data-go="settings">Settings</button>${FS_BTN()}<button class="btn sec disp" data-go="courses">Quit</button></div>`, 'pause');
  },
  results(res) {
    const par = GAME.par(GAME.ci), md = medalFor(res.time, par), c = COURSES[GAME.ci];
    // the medal the screen shows, then "New record!" for a new best (no Pro clip yet: Pro says gold)
    if (md) say([, 'bronze', 'silver', 'gold', 'gold'][md], true);
    if (res.pb) { if (md) setTimeout(() => { if (MENU.screen === 'results') say('record', true); }, 1200); else say('record', true); }
    const next = GAME.ci + 1 < COURSES.length ? `<button class="btn sec disp" data-go="race" data-arg="${GAME.ci + 1}">Next run</button>` : '';
    const lost = res.lost ? ` You lost the most in <b>${res.lost.name}</b> (+${res.lost.d.toFixed(1)} s on your best there).` : '';
    const nextMedal = md < 4 ? `<div class="tag">${MEDALS[md + 1]} is ${fmtTime(par[md + 1])}: <b style="color:var(--sun)">${(res.time - par[md + 1]).toFixed(1)} s</b> to find.${lost}</div>` : `<div class="tag">Faster than the pro line. The mountain is yours.${lost}</div>`;
    const O = res.order, me = O ? O.findIndex(e => e.you) : -1;
    // race + style points (raceStandings): the time and the score, the points each earned under it, and the total. ~: still out, by pace
    const cell = (pts, txt) => `<span class="c${pts === RACE_PTS[0] ? ' top' : ''}">${txt}<em>+${pts}</em></span>`;
    const table = O ? `<div class="stand pts"><div class="hd pix"><span></span><span>RIDER</span><span class="c">RACE</span><span class="c">STYLE</span><span class="t">PTS</span></div>${O.map((e, j) => `<div class="${e.you ? 'you' : ''}"><b class="disp">${ordinal(j + 1)}</b><span class="disp who"><i style="background:${e.col}"></i>${e.name}</span>${cell(e.racePts, e.done ? fmtTime(e.t) : '~' + fmtTime(e.eta))}${cell(e.stylePts, (e.done ? '' : '~') + e.score.toLocaleString())}<span class="disp t">${e.pts}</span></div>`).join('')}</div>` : '';
    this.set(`<div class="pix" style="opacity:.7">${c.name.toUpperCase()}</div>${O ? `<div class="disp" style="font-size:44px;color:${me === 0 ? 'var(--sun)' : 'var(--paper)'}">${me === 0 ? 'You win!' : ordinal(me + 1) + ' place'}</div>` : ''}
      <div class="res disp m${md}">${fmtTime(res.time)}</div>
      <div class="disp" style="font-size:30px">${md ? '<span class="m' + md + '">' + MEDAL_ICON[md] + ' ' + MEDALS[md] + '</span>' : 'No medal'}${res.pb ? ' · <span style="color:var(--ice)">New best</span>' : ''}</div>
      <div style="max-width:640px">${medalTiles(par, res.time, true)}</div>
      ${nextMedal}
      <div class="row rstat"><div><span class="pix">TRICK SCORE</span>${res.score.toLocaleString()}${res.pbScore ? ' ★' : ''}</div><div><span class="pix">BEST TRICK</span>${res.biggest || '—'}</div><div><span class="pix">GRIND</span>${res.grind ? res.grind.toFixed(1) + ' s' : '—'}</div><div><span class="pix">BAILS</span>${res.bails}</div></div>
      ${table}
      <button class="btn disp" data-go="race" data-arg="${GAME.ci}">Retry</button>${next}<button class="btn sec disp" data-go="records" data-arg="${GAME.ci}">Records</button><button class="btn sec disp" data-go="courses">Runs</button>`, 'results');
  },
};
