// ==== 80_ui.js ====
// Save data, the HUD and the menus.
const SAVE_KEY = 'powderline.v1';
const SAVE = (() => {
  let d = { best: {}, set: {} };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.best) d = Object.assign(d, s); } catch (e) { /* storage blocked */ }
  d.set = Object.assign({ mute: false, sfx: 1, music: 1, voice: 1, fx: 1, ghost: true, haptics: true, touchSens: 1, mode: 'race', rivals: 'pro', catchup: true }, d.set);
  return d;
})();
function applySettings() { auSet(SAVE.set); FXLEVEL.v = SAVE.set.fx; touchApply(); RIVAL.level = SAVE.set.rivals; RIVAL.catchup = SAVE.set.catchup ? 'light' : 'off'; }
function saveNow() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* storage blocked */ } }
function loadGhost(id) { try { const g = localStorage.getItem('powderline.ghost.' + id); return g ? JSON.parse(g) : null; } catch (e) { return null; } }
function saveGhost(id, data) { try { localStorage.setItem('powderline.ghost.' + id, JSON.stringify(data)); } catch (e) { /* too big or blocked */ } }

const MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
const MEDAL_ICON = ['', '●', '●', '★'];
function medalFor(t, par) { return t == null ? 0 : t <= par[3] ? 3 : t <= par[2] ? 2 : t <= par[1] ? 1 : 0; }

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
      Promise.resolve(p).then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => FS.help());
    } catch (e) { FS.help(); }
  },
  // Blocked (the Claude app's viewer, iPhone Safari): say so and offer the way out
  help() {
    const back = GAME.state === 'paused' ? 'back' : 'title';
    MENU.set(`<div class="logo disp" style="font-size:44px">Full <b>screen</b></div>
      <div class="tag">This viewer doesn't allow full screen. Open the game in your phone's browser (Chrome on Android) and tap Full screen there, or use the browser menu's <b>Add to Home screen</b> to launch it like an app. Turn the phone sideways for the most room.</div>
      <a class="btn disp" style="text-decoration:none;display:inline-block" href="${FS_URL}" target="_blank" rel="noopener">Open in browser</a><button class="btn sec disp" data-go="${back}">Back</button>`, 'fshelp');
  },
};
const FS_URL = 'https://claude.ai/artifact/HSMpUiV2h4aKV8FocjXYw7';
const FS_BTN = () => `<button class="btn sec disp" data-go="fs">${FS.on() ? 'Exit full screen' : 'Full screen'}</button>`;
const HUD = {
  el: {}, callT: 0, msgT: 0, stripT: 0, hkGone: false,
  init() {
    for (const id of ['hud', 'h-t', 'h-split', 'h-sv', 'h-strip', 'h-call', 'h-count', 'h-bal', 'h-hype', 'h-sp', 'touch', 'menu', 'h-hk']) this.el[id] = $(id);
    this.callN = this.el['h-call'].querySelector('.n'); this.callP = this.el['h-call'].querySelector('.p');
    this.fill = this.el['h-hype'].querySelector('.fill'); this.bal = this.el['h-bal'].querySelector('i');
    this.el.place = $('h-place'); this.el.tags = $('h-tags');
  },
  show(on) { this.el.hud.classList.toggle('hide', !on); },
  setCourse(G) {
    // run strip: one line from start (bottom) to finish (top) with you, your ghost and the forks
    const P = (s) => (100 * clamp((s - G.C.startS) / (G.C.finishS - G.C.startS), 0, 1)).toFixed(2) + '%';
    this.el['h-strip'].innerHTML = '<b class="ln"></b><b class="done"></b>' +
      G.C.F.island.map((f) => `<b class="fk" style="bottom:${P(f.s0)};height:calc(${P(f.s1)} - ${P(f.s0)})"></b>`).join('') +
      '<b class="fin"></b><i class="gh"></i>' + (G.rivals || []).map(v => `<i class="rv" style="background:${v.P.col}"></i>`).join('') + '<i class="me"></i>';
    const q = (c) => this.el['h-strip'].querySelector(c);
    this.strip = { done: q('.done'), gh: q('.gh'), me: q('.me'), rv: [...this.el['h-strip'].querySelectorAll('.rv')] };
    // a race: the place chip and ladder under the clock, a name tag over each rival
    this.el.place.classList.toggle('hide', !G.rivals);
    this.el.tags.innerHTML = (G.rivals || []).map(v => `<div class="tag pix"><i style="background:${v.P.col}"></i>${v.P.name}</div>`).join('');
    this.tagEls = [...this.el.tags.children]; this.placeT = 0;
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
    const mult = /x(\d+)/i.exec(m || ''); this.call(n, p, mult && +mult[1] > 1 ? mult[1] : 0, bad);
  },
  // before the start: the three medal times in the callout slot, through the countdown
  targets(par) {
    this.call('MEDAL TIMES', '', 0, false, 3.4);
    this.callP.innerHTML = [3, 2, 1].map((m) => `<span class="m${m}">${MEDAL_ICON[m]} ${fmtTime(par[m])}</span>`).join(' &nbsp;');
  },
  msg(t, dur) { this.msgT = t ? (dur || 1.2) : 0; this.call(t, '', 0, false, dur); },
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
    // key hint: desktop only, until the first boost
    if (r.boosting) this.hkGone = true;
    this.el['h-hk'].classList.toggle('hide', this.hkGone || (TOUCH.used && !PAD.active));
    this.fill.style.width = (r.hype * 100).toFixed(1) + '%';
    this.el['h-hype'].classList.toggle('full', r.hype > 0.98);
    this.el['h-hype'].classList.toggle('on', r.boosting);
    this.el['h-sp'].textContent = Math.round((r.speed || 0) * 0.22);
    const bal = this.el['h-bal'];
    bal.classList.toggle('hide', !r.rail);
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
    const S = this.strip, pc = (prog * 100).toFixed(2) + '%';
    S.me.style.bottom = pc; S.done.style.height = pc;
    if (G.rivals) this.race(G, dt);
    if (G.ghostPos) { S.gh.style.display = ''; S.gh.style.bottom = (clamp((G.ghostPos.s - C.startS) / (C.finishS - C.startS), 0, 1) * 100).toFixed(2) + '%'; } else S.gh.style.display = 'none';
  },
};

// a race on the HUD: rival dots on the run strip, name tags over the rivals on screen, and (twice a second)
// the place chip and the ladder: the rider just ahead and just behind, with the gap in seconds
HUD.race = function (G, dt) {
  const C = G.C, L = G.rivals, me = G.run.rider, a = G.af == null ? 1 : G.af;
  L.forEach((v, k) => {
    const r = v.run.rider, dot = this.strip.rv[k];
    if (dot) dot.style.bottom = (clamp((r.s - C.startS) / (C.finishS - C.startS), 0, 1) * 100).toFixed(2) + '%';
    const el = this.tagEls[k]; if (!el) return;
    const x = lerp(r.px, r.x, a), y = lerp(r.py, r.y, a), sx = scrX(x, y), sy = scrY(x, y) - zLift(lerp(r.pz, r.z, a));
    const on = !v.run.done && sx > 8 && sx < V.W - 8 && sy > 20 && sy < V.H - 4;
    el.style.display = on ? '' : 'none';
    if (on) el.style.transform = `translate(${Math.round(sx * V.scale)}px,${Math.round((sy - 22) * V.scale)}px) translate(-50%,-100%)`;
  });
  if ((this.placeT -= dt) > 0) return;
  this.placeT = 0.5;
  const O = raceOrder(G), k = O.findIndex(e => e.you), sp = Math.max(150, speedOf(me));
  const gap = (e) => e.done && G.run.done ? e.t - G.run.time : (e.s - me.s) / sp;
  let h = `<div class="pl disp"><b>${ordinal(k + 1)}</b><small>/ ${O.length}</small></div>`;
  for (let j = Math.max(0, k - 1); j <= Math.min(O.length - 1, k + 1); j++) {
    const e = O[j], g = e.you ? '' : gap(e);
    h += `<div class="ld pix${e.you ? ' you' : ''}"><i style="background:${e.col}"></i>${j + 1} ${e.name}${e.you ? '' : `<em class="${g > 0 ? 'up' : 'dn'}">${g > 0 ? '+' : '\u2212'}${Math.abs(g).toFixed(1)}</em>`}</div>`;
  }
  this.el.place.innerHTML = h;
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
    this.el.classList.remove('hide'); this.el.innerHTML = '<div class="panel">' + html + '</div>' + (screen === 'title' || screen === 'pause' ? '<div class="ver">' + GAME_VERSION + '</div>' : '') + '<div class="padbar pix"></div>'; this.screen = screen;
    const first = this.el.querySelector('[data-go]'); if (first) first.focus();
    this.el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { auInit(); SFX.ui(); GAME.go(b.dataset.go, b.dataset.arg); }));
    padHints();
  },
  title() {
    this.set(`<div class="logo disp">Powder<b>line</b></div>
      <div class="tag">Three runs down one mountain. Go big, land clean, and burn your HYPE to beat the clock.</div>
      <button class="btn disp" data-go="courses">Ride</button><button class="btn sec disp" data-go="help">Controls</button><button class="btn sec disp" data-go="settings">Settings</button>${FS_BTN()}`, 'title');
  },
  courses() {
    const cards = COURSES.map((c, i) => {
      const b = SAVE.best[c.id], par = GAME.par(i), md = b ? medalFor(b.t, par) : 0;
      return `<div class="card" tabindex="0" data-go="race" data-arg="${i}">
        <div class="md m${md}">${MEDAL_ICON[md]}</div>
        <h3 class="disp">${c.name}</h3><div class="d pix">${c.diff.toUpperCase()} · ${c.tod.toUpperCase()}</div>
        <div class="s">${c.blurb}</div>
        <div class="s" style="margin-top:8px"><span class="m3">★ ${fmtTime(par[3])}</span> · <span class="m2">${fmtTime(par[2])}</span> · <span class="m1">${fmtTime(par[1])}</span></div>
        <div class="s">Best: ${b ? fmtTime(b.t) : '—'}${b && b.score ? ' · Tricks ' + b.score.toLocaleString() : ''}</div>
      </div>`;
    }).join('');
    const md = SAVE.set.mode === 'trial' ? 'trial' : 'race';
    const modes = `<div class="modes"><button class="btn${md === 'race' ? '' : ' sec'} disp" data-go="mode" data-arg="race">Race</button><button class="btn${md === 'trial' ? '' : ' sec'} disp" data-go="mode" data-arg="trial">Time trial</button></div>
      <div class="tag" style="font-size:14px">${md === 'race' ? 'Five rivals ride with you: Pip, Bram, Sela, Moz and Dot. Each picks its own lines.' : 'Just you, the clock and your best-run ghost.'}</div>`;
    this.set(`<div class="logo disp" style="font-size:54px">Pick a <b>run</b></div>${modes}<div class="cards">${cards}</div><button class="btn sec disp" data-go="title">Back</button>`, 'courses');
  },
  help() {
    this.set(`<div class="logo disp" style="font-size:54px">How to <b>ride</b></div>
      <div class="tag">The slope does the work. Tuck to go faster, carve or drag an edge to slow down. Hold JUMP to load up and let go to pop, ideally right at a kicker's lip. In the air, spin, flip and grab, then line up with your travel before you touch down; either end of the board can lead, and switch tricks score extra. Ride up to a rail or jump onto it to grind. Every landed trick adds to the combo; stay on your feet for a moment and it banks. Tricks fill HYPE; burn it for speed.</div>
      <div class="keys padonly">
        <div><span data-pa="steer dpad"></span> steer · carve · spin · balance</div><div><span data-pa="trick"></span> trick stick: spin · flip</div>
        <div><b>Stick up</b> tuck · front flip · nosepress</div><div><b>Stick down</b> brake · back flip · tailpress</div>
        <div><b>Diagonal</b> in the air: cork</div><div><span data-pa="jump"></span> jump (hold to load) · hop off</div>
        <div><span data-pa="grab"></span> grab (+ stick: nose, tail, sides)</div><div><span data-pa="boost alt"></span> boost</div>
        <div><span data-pa="brake"></span> brake</div><div><span data-pa="pause"></span> pause</div><div><span data-pa="rewind"></span> back to last spot</div>
      </div>
      <div class="keys keyonly">
        <div><b>← →  A D</b> steer · spin</div><div><b>↑  W</b> tuck · front flip</div>
        <div><b>↓  S</b> carve/brake · back flip</div><div><b>Space</b> jump (hold to load)</div>
        <div><b>J  X</b> grab (+ direction)</div><div><b>K  C  Shift</b> boost</div>
        <div><b>Q  ⌫</b> back to last spot (if stuck)</div><div><b>R</b> restart</div><div><b>Esc  P</b> pause</div><div><b>M</b> mute all sound</div>
        <div><b>Rails</b> push ← → away from the needle · ↑ nosepress · ↓ tailpress</div><div><b>Controller</b> plug one in or press any button on it</div>
      </div>
      <div class="tag keyonly" style="font-size:14px"><b>On a phone</b> each half of the screen is a thumb. <b>Hold a side</b> to lean onto that edge and carve; slide it out to carve harder. <b>Hold both</b> to crouch, <b>lift one</b> to pop. <b>Push a thumb up</b> to boost, <b>pull it down</b> to scrub speed. In the air: <b>hold a side</b> to spin, <b>push up / pull down</b> to front / back flip (diagonal for a cork), <b>both thumbs</b> to grab (both up: nose, both down: tail). <b>Let go</b> to stomp the landing. On rails, push a thumb away from the needle to balance, up for a nosepress, down for a tailpress. Stuck? Tap the pink <b>↺</b> that pops up (or Pause, Back to last spot). Classic buttons are in Settings.</div>
      <div class="tag" style="font-size:12px;opacity:.6">Announcer voice is AI-generated (Gemini text-to-speech).</div>
      <button class="btn disp" data-go="back">Back</button>`, 'help');
  },
  settings() {
    const s = SAVE.set;
    this.set(`<div class="logo disp" style="font-size:54px">Set<b>tings</b></div>
      <label class="chk"><input type="checkbox" id="o-mute" ${s.mute ? 'checked' : ''}> Mute all sound <span class="pix" style="opacity:.6">(M)</span></label>
      ${[['sfx', 'Sound effects'], ['music', 'Music'], ['voice', 'Announcer voice'], ['fx', 'Screen FX (shake, speed lines)']].map(([k, n]) =>
        `<label class="sld"><span>${n}</span><input type="range" min="0" max="100" step="5" data-k="${k}" value="${Math.round(s[k] * 100)}"><b>${Math.round(s[k] * 100)}</b></label>`).join('')}
      <label class="chk"><input type="checkbox" id="o-gh" ${s.ghost ? 'checked' : ''}> Race my best-run ghost</label>
      <label class="sld"><span>Rivals</span><select id="o-rv">${[['chill', 'Chill'], ['pro', 'Pro'], ['legend', 'Legend']].map(([k, n]) => `<option value="${k}"${s.rivals === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="chk"><input type="checkbox" id="o-cu" ${s.catchup ? 'checked' : ''}> Rivals keep the race close <span class="pix" style="opacity:.6">(light catch-up)</span></label>
      <label class="sld"><span>Thumb sensitivity</span><input type="range" min="50" max="150" step="10" data-k="touchSens" value="${Math.round(s.touchSens * 100)}"><b>${Math.round(s.touchSens * 100)}</b></label>
      <label class="chk"><input type="checkbox" id="o-hap" ${s.haptics ? 'checked' : ''}> Vibration and controller rumble <span class="pix" style="opacity:.6">(landings, bails, rails)</span></label>
      <label class="chk"><input type="checkbox" id="o-tb" ${s.touchButtons ? 'checked' : ''}> Classic touch buttons <span class="pix" style="opacity:.6">(instead of thumb gestures)</span></label>
      <button class="btn disp" data-go="back">Done</button>`, 'settings');
    const bind = (id, k) => $(id).addEventListener('change', (e) => { s[k] = e.target.checked; saveNow(); applySettings(); });
    bind('o-mute', 'mute'); bind('o-gh', 'ghost'); bind('o-cu', 'catchup');
    $('o-rv').addEventListener('change', (e) => { s.rivals = e.target.value; saveNow(); applySettings(); }); bind('o-tb', 'touchButtons'); bind('o-hap', 'haptics'); $('o-hap').addEventListener('change', () => haptic('trick'));
    this.el.querySelectorAll('.sld input').forEach((inp) => inp.addEventListener('input', () => {
      s[inp.dataset.k] = inp.value / 100; inp.nextElementSibling.textContent = inp.value; applySettings();
      if (inp.dataset.k === 'sfx') SFX.ui(); if (inp.dataset.k === 'voice') say('clean', true);
    }));
    this.el.querySelectorAll('.sld input').forEach((inp) => inp.addEventListener('change', saveNow));
  },
  pause() {
    const note = PAD.note ? `<div class="tag" style="color:var(--sun)">${PAD.note}</div>` : ''; PAD.note = '';
    this.set(`<div class="logo disp" style="font-size:64px">Paused</div>${note}<div style="margin-top:18px">
      <button class="btn disp" data-go="resume">Resume</button><button class="btn sec disp" data-go="rewind">Back to last spot</button><button class="btn sec disp" data-go="race" data-arg="${GAME.ci}">Restart</button><button class="btn sec disp" data-go="help">Controls</button><button class="btn sec disp" data-go="settings">Settings</button>${FS_BTN()}<button class="btn sec disp" data-go="courses">Quit</button></div>`, 'pause');
  },
  results(res) {
    const par = GAME.par(GAME.ci), md = medalFor(res.time, par), c = COURSES[GAME.ci];
    // the medal the screen shows, then "New record!" for a new best
    if (md) say([, 'bronze', 'silver', 'gold'][md], true);
    if (res.pb) { if (md) setTimeout(() => { if (MENU.screen === 'results') say('record', true); }, 1200); else say('record', true); }
    const next = GAME.ci + 1 < COURSES.length ? `<button class="btn sec disp" data-go="race" data-arg="${GAME.ci + 1}">Next run</button>` : '';
    const nextMedal = md < 3 ? `<div class="tag">${MEDALS[md + 1]} is ${fmtTime(par[md + 1])}: ${fmtDelta(res.time - par[md + 1])} to find.</div>` : '<div class="tag">Gold. The mountain is yours.</div>';
    const O = res.order, me = O ? O.findIndex(e => e.you) : -1;
    const table = O ? `<div class="stand">${O.map((e, j) => `<div class="${e.you ? 'you' : ''}"><b class="disp">${ordinal(j + 1)}</b><i style="background:${e.col}"></i><span class="disp">${e.name}</span><span class="pix">${e.done ? fmtTime(e.t) : '~' + fmtTime(e.eta)}</span></div>`).join('')}</div>` : '';
    this.set(`<div class="pix" style="opacity:.7">${c.name.toUpperCase()}</div>${O ? `<div class="disp" style="font-size:44px;color:${me === 0 ? 'var(--sun)' : 'var(--paper)'}">${me === 0 ? 'You win!' : ordinal(me + 1) + ' place'}</div>` : ''}
      <div class="res disp m${md}">${fmtTime(res.time)}</div>
      <div class="disp" style="font-size:30px">${md ? '<span class="m' + md + '">' + MEDAL_ICON[md] + ' ' + MEDALS[md] + '</span>' : 'No medal'}${res.pb ? ' · <span style="color:var(--ice)">New best</span>' : ''}</div>
      <div class="row"><div><span class="pix">TRICK SCORE</span>${res.score.toLocaleString()}${res.pbScore ? ' ★' : ''}</div><div><span class="pix">BEST TIME</span>${fmtTime(SAVE.best[c.id].t)}</div><div><span class="pix">BIGGEST TRICK</span>${res.biggest || '—'}</div><div><span class="pix">BAILS</span>${res.bails}</div></div>
      <div class="row">${[3, 2, 1].map((m) => `<div class="m${m}"${md === m ? ' style="outline:2px solid currentColor;outline-offset:4px"' : ''}><span class="pix">${MEDAL_ICON[m]} ${MEDALS[m].toUpperCase()}</span>${fmtTime(par[m])}<br><small>${fmtDelta(res.time - par[m])}</small></div>`).join('')}</div>
      ${table}${nextMedal}
      <button class="btn disp" data-go="race" data-arg="${GAME.ci}">Retry</button>${next}<button class="btn sec disp" data-go="courses">Runs</button>`, 'results');
  },
};
