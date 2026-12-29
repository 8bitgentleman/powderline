// ==== 78_mtn_host.js ====
// The page's half of the mountain (77_mtn.js draws it): the level select's sign and buttons, input, and the ride in that
// covers a course being built. MENU.courses() opens it.
//
//   MTN.open(how)     the level select, on the last run picked. how: 'drop' = Kiko comes down on his parachute (the start
//                     screen's Play), 'mode' = same screen again, focus on the mode buttons
//   MTN.ride(i, from) push into course i's run while GAME.load builds it, then start it. Off the level select the mountain
//                     comes up first; from: the course just ridden, so Kiko travels from its gate to the new one
//   MTN.next(i)       the course after i, easy to hard as on the level select; -1 after the last (and for lab courses)
//   MTN.home(i, m, on)  back from a finish: m is what the engine's home wants (79_home.js takes the pictures), on(k) hears
//                     'up' (the mountain covers the game), 'land', 'home' and 'pick' (another run was picked)
//   MTN.again(i)      ride the same run again, straight into its gate
//   MTN.key(dir)      left / right from the keyboard or a controller; true if it was used
//   MTN.sync()        called whenever the menu changes: puts the mountain away when nothing on screen wants it
//   MTN.ready(i)      get it ready behind the results of course i
//   MTN.warm()        start the engine early, behind the start screen, so Play finds it ready
//
// The engine runs on a worker with the canvas handed over to it, so it keeps moving while the page builds a course. Where
// that isn't possible it runs here, and GAME.load works in shorter turns to leave it time (MTN.here). In an app's built-in
// browser on Android (a WebView: the Claude app, links opened inside other apps) a canvas handed to a worker shows as plain
// white (Matt's phone, 2026-12-29) and nothing tells the page so. There the worker sends each frame over as a picture
// instead (SEND), which needs the short turns too. #mtn=send tries that anywhere.
const MTN = (() => {
  const LV = { Beginner: 1, Intermediate: 2, Advanced: 3, Expert: 4 }, hexOf = (c) => '#' + c.toString(16).padStart(6, '0');
  const inkOn = (q) => (q >> 16) * 0.3 + (q >> 8 & 255) * 0.59 + (q & 255) * 0.11 < 135 ? '#fff' : '#161422';
  const SEND = /[?#&]mtn=send\b/.test(location.href) || (/Android/.test(navigator.userAgent) && (/; ?wv\)|Version\/\d/.test(navigator.userAgent) || window.top !== window || !window.chrome));
  const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cid = (i) => COURSES[i].id, num = (id) => COURSES.findIndex((c) => c.id === id);
  let cv = null, w = null, E = null, here = false, up = false, id = '', riding = null, gone = 0, px = 2, hear = null, shown = null, pics = null;

  // ---- the engine: on a worker if we can, else here ----
  function canvas() { const c = document.createElement('canvas'); c.id = 'mtn'; c.className = 'hide'; if (cv) cv.replaceWith(c); else $('menu').before(c); return (cv = c); }
  const SRC = (() => { // the engine's text for the worker; '' where a worker can't draw (or #mtn=here, to test that)
    const a = PW_SRC.indexOf('// ==== ' + '76_mtn_data.js ===='), b = PW_SRC.indexOf('// ==== ' + '78_mtn_host.js ====');
    return a >= 0 && b > a && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && HTMLCanvasElement.prototype.transferControlToOffscreen && !/[?#&]mtn=here\b/.test(location.href) ? PW_SRC.slice(a, b) : '';
  })();
  function start() {
    if (w || E) return;
    canvas();
    if (SRC) {
      try {
        w = new Worker(URL.createObjectURL(new Blob([PW_PRE + (SEND ? 'self.requestAnimationFrame = null;\n' : '') + SRC + '\nmtnServe();\n'], { type: 'text/javascript' })));
        w.onmessage = (e) => got(e.data); w.onerror = (e) => { e.preventDefault(); local('error: ' + e.message); };
        if (SEND) { pics = cv.getContext('bitmaprenderer', { alpha: false }); w.postMessage({ send: true }); here = true; return; }
        const o = cv.transferControlToOffscreen(); w.postMessage({ canvas: o }, [o]); here = false; return;
      } catch (e) { local(String(e)); return; }
    }
    local('');
  }
  function local(why) { // no worker, or it broke: a new canvas (the old one belongs to the worker) and the same engine here
    if (why) console.warn('Powderline: the mountain is drawn on the main thread (' + why + ')');
    if (w) { w.terminate(); w = null; canvas(); }
    here = true; E = mtnEngine(cv, got);
    if (up) { cv.classList.remove('hide'); size(); send({ k: 'open', id, calm: calm() }); if (riding) { send({ k: 'ride' }); send({ k: 'prog', p: riding.p }); } }
  }
  const send = (m, give) => { if (w) w.postMessage(m, give || []); else if (E) E.msg(m); };
  function got(m) {
    if (m.k === 'pic') { pics.transferFromImageBitmap(m.b); requestAnimationFrame(() => { if (w) w.postMessage({ k: 'got' }); }); return; }
    if (hear && (m.k === 'up' || m.k === 'land' || m.k === 'home')) hear(m.k);
    if (m.k === 'sel') { id = m.id; if (hear && !riding) { hear('pick'); hear = null; open('keep'); } SAVE.set.run = id; saveNow(); SFX.ui(); sign(m.dir); bar(); }
    else if (m.k === 'at') { const e = $('m-pct'); if (e) e.textContent = 'Loading ' + Math.round(m.p * 100) + '%'; }
    else if (m.k === 'up') { const f = shown; shown = null; if (f) f(); } // the first picture is drawn
    else if (m.k === 'in' && riding) { riding.in = true; go(); }
  }

  // ---- layout: square pixels, about 270 lines on a wide window or 180 columns on a tall one ----
  function size() {
    if (!cv) return; const r = $('wrap').getBoundingClientRect(), W = Math.max(200, r.width), H = Math.max(160, r.height), wide = W > H * 1.05;
    px = Math.max(2, Math.round(wide ? H / 270 : W / 190)); const cw = Math.ceil(W / px), ch = Math.ceil(H / px);
    cv.style.width = cw * px + 'px'; cv.style.height = ch * px + 'px'; $('menu').classList.toggle('tall', !wide);
    send({ k: 'size', w: cw, h: ch, wide }); hang();
  }
  // where the sign ends up, for the pole that ties it to the start gate
  function hang() { const f = $('m-sign'); if (!f) return send({ k: 'sign', r: null }); const r = { left: 0, top: 0, width: f.offsetWidth, height: f.offsetHeight }; for (let e = f; e && e !== $('wrap'); e = e.offsetParent) { r.left += e.offsetLeft; r.top += e.offsetTop; } if (MENU.el.classList.contains('tall')) r.left -= r.width / 2; const o = { left: 0, top: 0 }, _ = $('wrap').getBoundingClientRect(); send({ k: 'sign', r: [(r.left - o.left) / px, (r.top - o.top) / px, r.width / px, r.height / px].map(Math.round) }); }

  // ---- the sign and the buttons ----
  function words(k) {
    const i = num(k), c = COURSES[i], b = SAVE.best[k], P = MTN_SPOT[k]; let best = '';
    if (b && b.t != null && !riding) { const par = parsReady() ? GAME.par(i) : null; best = `<div class="best">${par ? medalBadge(medalFor(b.t, par), true) : ''}<span class="t">${fmtTime(b.t)}</span>${par ? `<span>${nextMedalLine(par, b.t)}</span>` : ''}</div>`; }
    return `<div class="now" style="background:${hexOf(P.col)};color:${inkOn(P.col)}"><div class="disp">${c.name}</div>
      <div class="meta"><span class="lv">${c.diff}<b aria-hidden="true">${[1, 2, 3, 4].map((n) => `<i${n <= LV[c.diff] ? ' class="on"' : ''}></i>`).join('')}</b></span><span id="m-pct">${riding ? 'Loading 0%' : P.hook}</span></div>${best}</div>`;
  }
  // dir: the new words push the old ones out from that side; 0: just there
  function sign(dir) {
    const f = $('m-sign'); if (!f) return; f.className = '';
    const was = f.querySelector('.now'), w0 = f.offsetWidth, h0 = f.offsetHeight; f.querySelectorAll('.old').forEach((e) => e.remove());
    f.style.background = hexOf(MTN_SPOT[id].col); f.innerHTML = words(id);
    const w1 = f.offsetWidth, h1 = f.offsetHeight; hang();
    if (!dir || !was || !f.animate || calm()) return;
    was.className = 'old'; was.setAttribute('aria-hidden', 'true'); const p = was.querySelector('#m-pct'); if (p) p.removeAttribute('id'); was.style.width = w0 + 'px'; f.appendChild(was);
    const T = { duration: 300, easing: 'cubic-bezier(.45,.05,.4,1)' };
    f.animate([{ width: w0 + 'px', height: h0 + 'px' }, { width: w1 + 'px', height: h1 + 'px' }], T);
    f.querySelector('.now').animate([{ transform: `translateX(${dir * w1}px)` }, { transform: 'none' }], T);
    was.animate([{ transform: 'none' }, { transform: `translateX(${-dir * w0}px)` }], { ...T, fill: 'forwards' }).onfinish = () => was.remove();
  }
  function bar() {
    const go = $('m-ride'); if (!go || !$('m-dots')) return; go.dataset.arg = num(id);
    $('m-dots').innerHTML = MTN_ROUND.map((k) => { const b = SAVE.best[k], md = b && parsReady() ? medalFor(b.t, GAME.par(num(k))) : 0; return `<i class="d${md}${k === id ? ' on' : ''}"${k === id ? ` style="background:${hexOf(MTN_SPOT[k].col)}"` : ''}></i>`; }).join('');
  }

  function open(how) {
    const md = SAVE.set.mode === 'trial' ? 'trial' : 'race', keep = up && !riding && cv && !cv.classList.contains('gone');
    if (!keep) id = MTN_SPOT[SAVE.set.run] ? SAVE.set.run : 'first';
    riding = null; hear = null; start(); clearTimeout(gone); cv.classList.remove('hide', 'gone'); up = true;
    MENU.set(`<h1 class="sr">Pick a run</h1><div id="m-sign" role="status"></div>
      <div id="m-bar"><div id="m-dots" aria-hidden="true"></div>
        <div class="go"><button class="nx" data-step="-1" aria-label="Previous run">◀</button><button id="m-ride" data-go="race">Ride</button><button class="nx" data-step="1" aria-label="Next run">▶</button></div>
        <div class="low"><button data-go="title">Back</button><span class="sw"><button data-go="mode" data-arg="race" aria-pressed="${md === 'race'}">Race</button><button data-go="mode" data-arg="trial" aria-pressed="${md === 'trial'}">Time trial</button></span><button data-go="records" data-arg="${num(id)}">Records</button></div></div>`, 'courses');
    const el = MENU.el; el.querySelectorAll('[data-step]').forEach((b) => (b.onclick = () => step(+b.dataset.step)));
    el.querySelector('[data-go="records"]').addEventListener('click', (e) => { e.currentTarget.dataset.arg = num(id); }, true);
    (how === 'mode' ? el.querySelector(`[data-arg="${md}"]`) : $('m-ride')).focus({ preventScroll: true });
    size(); if (!keep) send({ k: 'open', id, drop: how === 'drop', calm: calm() }); sign(0); bar();
    if (!parsReady()) parsWhen(() => { if (MENU.screen === 'courses') { sign(0); bar(); } }); // the medals, once their times are in
  }
  const step = (d) => send({ k: 'step', d });
  function key(dir) {
    if ((MENU.screen !== 'courses' && !(MENU.screen === 'home' && $('m-bar'))) || (dir !== 'left' && dir !== 'right')) return false;
    const a = document.activeElement; if (PAD.active && a && a.closest && a.closest('.low')) return false; // a stick walks along the bottom row
    step(dir === 'left' ? -1 : 1); return true;
  }

  // ---- back from a finish ----
  function home(i, m, on) {
    id = SAVE.set.run = cid(i); saveNow(); riding = null; start(); clearTimeout(gone); up = true; cv.style.visibility = 'hidden'; cv.classList.remove('hide', 'gone');
    MENU.set('', 'home'); size();
    hear = (k) => { if (k === 'up') requestAnimationFrame(() => { cv.style.visibility = ''; on(k); }); else on(k); };
    const o = { k: 'home', id, calm: calm(), ...m, x: m.x / px, y: m.y / px, q: m.q / px }; send(o, w ? [m.plate, m.kiko] : null);
  }
  function again(i) {
    if (!GAME.built(i)) return ride(i);
    riding = { i, p: 1, in: false, built: true }; MENU.screen = 'ride'; MENU.el.classList.add('riding'); send({ k: 'again' }); send({ k: 'prog', p: 1 }); SFX.jump(false);
  }

  // ---- riding in ----
  function ride(i, from) {
    if (riding) return;
    let trip = false; const foot = MENU.screen === 'home', cold = MENU.screen !== 'courses' && !foot; hear = null;
    if (cold) { // from the results screen, or a link straight to a course
      trip = from !== i && can(from); SAVE.set.run = cid(trip ? from : i); GAME.toMenu(); TITLE.hide(); open();
    }
    if (trip || (foot && cid(i) !== id)) send({ k: 'set', id: cid(i) }); // Kiko goes over there, then rides; the engine's 'sel' brings the sign along
    else if (cid(i) !== id) { id = cid(i); send({ k: 'open', id, calm: calm() }); }
    riding = { i, p: 0, in: false, built: false }; MENU.screen = 'ride'; MENU.el.classList.add('riding'); sign(0); send({ k: 'ride' }); SFX.jump(false);
    const R = riding, done = () => { if (riding !== R) return; R.p = 1; R.built = true; send({ k: 'prog', p: 1 }); go(); setTimeout(() => { if (riding === R) { R.in = true; go(); } }, 6000); }; // never hang on the picture
    const load = () => GAME.load(i, (p) => { if (riding === R) { R.p = p; send({ k: 'prog', p: p * 0.97 }); } }, done);
    if (!cold) { load(); return; }
    // The first thing a build does is hold the page for a second or so: let the mountain get on screen before that, or it's black
    // (until then the canvas stays see-through, so the run just ridden fades into it).
    cv.classList.add('gone'); let off = false; const once = () => { if (!off) { off = true; cv.classList.remove('gone'); setTimeout(load, 60); } };
    shown = () => requestAnimationFrame(() => requestAnimationFrame(once)); setTimeout(once, 2500);
  }
  const can = (i) => !!(COURSES[i] && MTN_SPOT[COURSES[i].id] && MTN_GEO[COURSES[i].id]);
  const next = (i) => { const k = can(i) ? MTN_ROUND.indexOf(cid(i)) : -1; return k < 0 || k + 1 >= MTN_ROUND.length ? -1 : num(MTN_ROUND[k + 1]); };
  function go() { const R = riding; if (!R || !R.in || !R.built) return; riding = null; GAME.begin(R.i, true); }

  function sync() {
    const s = MENU.screen, want = up && (s === 'courses' || s === 'ride' || s === 'home' || s === 'standings' || (s === 'records' && GAME.state === 'menu'));
    MENU.el.classList.toggle('mtn', s === 'courses' || s === 'ride' || s === 'home'); if (s !== 'ride') MENU.el.classList.remove('riding');
    MENU.el.classList.toggle('dim', (s === 'records' || s === 'standings') && want);
    if (!up || want) return;
    up = false; riding = null; const fade = GAME.state === 'race'; cv.classList.add(fade ? 'gone' : 'hide'); // the race shows through as it fades
    clearTimeout(gone); gone = setTimeout(() => { if (!up) { cv.classList.add('hide'); send({ k: 'stop' }); } }, fade ? 450 : 0);
  }

  // behind the results: the course just ridden, ready to draw for Next run
  function ready(i) { if (SRC && can(i)) { start(); if (w) for (const k of [i, next(i)]) if (k >= 0) send({ k: 'warm', id: cid(k) }); } }

  // ---- a hand on the mountain: drag it round, tap the slope beside ----
  function init() {
    const el = MENU.el; let x = null, far = 0;
    el.addEventListener('pointerdown', (e) => { if (MENU.screen === 'home') send({ k: 'hurry' }); if ((MENU.screen !== 'courses' && !(MENU.screen === 'home' && $('m-bar'))) || e.target.closest('button') || !e.isPrimary) return; x = e.clientX; far = 0; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (x == null || !e.isPrimary) return; const d = e.clientX - x; x = e.clientX;
      if (far < 8 && (far += Math.abs(d)) >= 8) send({ k: 'grab' });
      if (far >= 8) send({ k: 'drag', a: d / el.clientWidth * (el.classList.contains('tall') ? 2.6 : 5) });
    });
    const end = (e) => {
      if (x == null || !e.isPrimary) return; x = null;
      if (far >= 8) send({ k: 'drop' }); else if (e.type === 'pointerup') { const r = $('wrap').getBoundingClientRect(); send({ k: 'tap', x: (e.clientX - r.left) / px, y: (e.clientY - r.top) / px }); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    addEventListener('resize', () => { if (up) size(); });
    addEventListener('keydown', (e) => {
      if (MENU.screen === 'home' && !$('m-bar')) send({ k: 'hurry' });
      if (MENU.screen !== 'courses' && !(MENU.screen === 'home' && $('m-bar'))) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); key(e.key === 'ArrowLeft' ? 'left' : 'right'); }
      else if (e.key === 'Escape') GAME.go('title');
    });
  }
  function warm(late) {
    if (!SRC && !late) { setTimeout(() => { if (MENU.screen === 'title') warm(true); }, 2500); return; } // the page has to stop for it: wait until the logo has landed
    start(); if (w) send({ k: 'warm', id: MTN_SPOT[SAVE.set.run] ? SAVE.set.run : 'first' });
  }
  return { open, ride, home, again, hang, key, sync, init, warm, get here() { return here; }, get up() { return up; }, can, next, ready, dbg: () => ({ E, w, id, riding, px }) };
})();
