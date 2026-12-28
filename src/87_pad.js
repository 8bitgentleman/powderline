// ==== 87_pad.js ====
// Game controllers through the Gamepad API: Xbox, PlayStation, Switch and generic pads, over USB or
// Bluetooth, on desktop, tablet or phone. Nothing to set up: most browsers reveal a pad once you press a
// button on it, and from then on the game is in pad mode (controller glyphs in every prompt, the touch
// layer hidden, the menus driven by the d-pad). A key, mouse click or touch switches back. Unplug the pad
// you are riding with and the run pauses.
//
// Contract:
//   padInit()        once from boot(): connect/disconnect listeners, the toast, the mode switches
//   padPoll(dt)      once a frame from frame(): reads the pads, edge-detects buttons, drives the menus,
//                    pause and rewind, and leaves this frame's race input in PAD.inp (readInput merges it)
//   padRead(p)       pure: a Gamepad-shaped { axes, buttons } -> the readInput struct + `any` (test/pad.js)
//   padRumble(kind)  haptic() calls this for the same cues phones vibrate on (pop, land, hard, trick, bail,
//                    boost, grind); dual-rumble where the browser has it (Chrome, Edge), silent elsewhere
//   padGlyph(act)    HTML for the button that does `act`, drawn in the connected pad's style
//   padHints()       fills every [data-pa] span with its glyph; MENU.set calls it after each screen
//
// Standard mapping (W3C): 0 bottom face, 1 right, 2 left, 3 top, 4 LB, 5 RB, 6 LT, 7 RT, 8 back/view,
// 9 start/menu, 10 L3, 11 R3, 12-15 d-pad up/down/left/right, 16 home. Axes 0/1 left stick, 2/3 right.
// The race layout (docs/controls.md): left stick or d-pad steers, carves, balances, and picks flips, corks,
// grab direction and presses; the right stick is a trick stick (spins and flips) that wins while pushed;
// bottom face = jump (hold to load), left face or LB = grab, RT, RB or right face = boost, LT = brake
// (same as down), start = pause, back = rewind to the last spot.
const PADCFG = { DEAD: 0.18, VERT: 0.55, BTN: 0.3, STEER: 1.15, REP0: 0.35, REP: 0.11, TUCK: 0.6 }; // TUCK: auto-tuck below this much steer (90_main readInput)
const PAD = { active: false, kind: 'gen', id: '', idx: -1, inp: null, prev: {}, hold: {}, rep: { dir: '', t: 0 }, note: '', seen: {}, lastState: '', toastT: 0 };

function padKind(id) {
  id = String(id || '').toLowerCase();
  if (/054c|playstation|dualshock|dualsense|sony|^wireless controller/.test(id)) return 'ps';
  if (/057e|nintendo|switch|pro controller|joy-con/.test(id)) return 'nin';
  if (/045e|xbox|xinput|microsoft/.test(id)) return 'xbox';
  return 'gen';
}
function padBtn(p, i) { const b = p.buttons[i]; return !b ? 0 : typeof b === 'number' ? b : (b.value || (b.pressed ? 1 : 0)); }
function padStick(x, y) {
  const m = Math.hypot(x, y);
  if (m < PADCFG.DEAD) return { x: 0, y: 0, m: 0 };
  const k = Math.min(1, (m - PADCFG.DEAD) / (1 - PADCFG.DEAD)) / m;
  return { x: x * k, y: y * k, m: m * k };
}
function padRead(p) {
  const b = (i) => padBtn(p, i) > PADCFG.BTN, ax = (i) => +p.axes[i] || 0;
  const L = padStick(ax(0), ax(1)), R = padStick(ax(2), ax(3));
  const dx = (b(15) ? 1 : 0) - (b(14) ? 1 : 0), dy = (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
  // the right stick is the trick stick: while it is pushed it wins on that axis
  const x = dx || (Math.abs(R.x) > Math.abs(L.x) ? R.x : L.x), y = dy || (Math.abs(R.y) > Math.abs(L.y) ? R.y : L.y);
  const o = {
    steer: clamp(x * PADCFG.STEER, -1, 1), up: y < -PADCFG.VERT, down: y > PADCFG.VERT || b(6),
    jump: b(0), grab: b(2) || b(4), boost: b(7) || b(5) || b(1), any: false,
  };
  if (Math.abs(o.steer) < 0.02) o.steer = 0;
  o.any = L.m > 0 || R.m > 0;
  for (let i = 0; i < p.buttons.length && !o.any; i++) if (b(i)) o.any = true;
  return o;
}

// ---- glyphs ----
// Face buttons by position: [label, colour]; the rest are pill labels. Generic pads print ABXY like Xbox.
const PADGLYPH = {
  xbox: { 0: ['A', '#6fd04e'], 1: ['B', '#ff5a4a'], 2: ['X', '#4aa3ff'], 3: ['Y', '#ffd23f'], 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu' },
  ps: { 0: ['✕', '#8fb4ff'], 1: ['○', '#ff6b6b'], 2: ['□', '#f39ad8'], 3: ['△', '#4fe0b5'], 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'Create', 9: 'Options' },
  nin: { 0: ['B', '#e8ecf4'], 1: ['A', '#e8ecf4'], 2: ['Y', '#e8ecf4'], 3: ['X', '#e8ecf4'], 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 8: '−', 9: '+' },
  gen: { 0: ['A', '#e8ecf4'], 1: ['B', '#e8ecf4'], 2: ['X', '#e8ecf4'], 3: ['Y', '#e8ecf4'], 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'Back', 9: 'Start' },
};
// Switch players confirm with the right button (A) and go back with the bottom one (B)
const padOk = () => PAD.kind === 'nin' ? 1 : 0, padBack = () => PAD.kind === 'nin' ? 0 : 1;
const PADACT = { jump: 0, grab: 2, boost: 7, brake: 6, pause: 9, rewind: 8, alt: 5, ok: -1, back: -2, steer: 'L', trick: 'R', dpad: 'D' };
function padGlyph(act, kind) {
  const G = PADGLYPH[kind || PAD.kind] || PADGLYPH.gen;
  let i = PADACT[act]; if (i === undefined) i = act;
  if (i === -1) i = (kind || PAD.kind) === 'nin' ? 1 : 0; else if (i === -2) i = (kind || PAD.kind) === 'nin' ? 0 : 1;
  if (i === 'L' || i === 'R') return `<b class="pg st">${i}</b>`;
  if (i === 'D') return '<b class="pg dp">✚</b>';
  const g = G[i];
  if (Array.isArray(g)) return `<b class="pg f" style="--c:${g[1]}">${g[0]}</b>`;
  return `<b class="pg s">${g}</b>`;
}
function padHints() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-pa]').forEach((e) => { e.innerHTML = e.dataset.pa.split(' ').map((a) => padGlyph(a)).join(''); });
  const hk = $('h-hk');
  if (hk) { if (PAD.active) hk.innerHTML = padGlyph('boost'); else hk.textContent = TOUCH.used ? (touchClassic() ? 'TAP BOOST' : '') : 'K / SHIFT'; }
  document.querySelectorAll('#menu .padbar').forEach((e) => {
    const sl = MENU.el.querySelector('input[type=range]');
    e.innerHTML = `${padGlyph('ok')} Select ${padGlyph('dpad')} Move${sl ? ' ◀▶ Adjust' : ''}${MENU.screen === 'title' ? '' : ' ' + padGlyph('back') + ' Back'}`;
  });
}
function padMode(on) {
  if (PAD.active === !!on) return;
  PAD.active = !!on;
  document.body.classList.toggle('pad', PAD.active);
  if (PAD.active) touchReset();
  inputMode(PAD.active ? 'pad' : TOUCH.used ? 'touch' : 'key'); // 82_teach.js: prompts follow the pad
  padHints();
}
function padToast(t) {
  const e = $('padtoast'); if (!e) return;
  e.textContent = t; e.classList.add('on'); PAD.toastT = 2.4;
}
const PADNAME = { xbox: 'Xbox controller', ps: 'PlayStation controller', nin: 'Switch controller', gen: 'Controller' };

// ---- rumble ----
// [ms, strong (low motor), weak (high motor)]
const RUMBLE = { pop: [45, 0, 0.35], land: [80, 0.25, 0.45], hard: [160, 0.75, 0.6], trick: [70, 0.1, 0.5], bail: [340, 1, 0.8], boost: [180, 0.2, 0.55], grind: [150, 0.04, 0.2] };
function padRumble(kind) {
  if (!PAD.active || SAVE.set.haptics === false) return;
  const p = padList().find((q) => q.index === PAD.idx); if (!p) return;
  const [d, s, w] = RUMBLE[kind] || [60, 0.2, 0.3];
  try {
    const a = p.vibrationActuator;
    if (a && a.playEffect) { const r = a.playEffect('dual-rumble', { startDelay: 0, duration: d, strongMagnitude: s, weakMagnitude: w }); if (r && r.catch) r.catch(() => {}); }
    else if (p.hapticActuators && p.hapticActuators[0] && p.hapticActuators[0].pulse) p.hapticActuators[0].pulse(Math.max(s, w), d);
  } catch (e) { /* no rumble here */ }
}

// ---- polling ----
function padList() {
  try { return Array.from((navigator.getGamepads && navigator.getGamepads()) || []).filter((p) => p && p.connected !== false); } catch (e) { return []; } // blocked by the frame's permissions policy
}
function padFound(p) {
  if (!p || PAD.seen[p.index] === p.id) return;
  PAD.seen[p.index] = p.id;
  padToast((PADNAME[padKind(p.id)] || 'Controller') + ' connected');
}
function padLost(index) {
  delete PAD.seen[index]; delete PAD.prev[index]; delete PAD.hold[index];
  if (index !== PAD.idx) return;
  PAD.idx = -1; PAD.inp = null;
  const was = PAD.active;
  padMode(false);
  if (!was) return;
  padToast('Controller disconnected');
  if (GAME.state === 'race') { PAD.note = 'Controller disconnected. Turn it back on and press any button, or carry on with keys or touch.'; GAME.togglePause(); }
}
// Menu focus: the nearest item in the pressed direction (grid of course cards, rows of buttons, sliders)
function padFocusables() { return Array.from(MENU.el.querySelectorAll('[data-go],input,a.btn')).filter((e) => e.offsetParent !== null); }
function padMove(dir) {
  if (MTN.key(dir)) return;
  const els = padFocusables(); if (!els.length) return;
  const cur = els.includes(document.activeElement) ? document.activeElement : null;
  if (!cur) { els[0].focus(); return; }
  const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir], c = cur.getBoundingClientRect();
  const cx = c.left + c.width / 2, cy = c.top + c.height / 2;
  let best = null, bs = Infinity;
  for (const e of els) {
    if (e === cur) continue;
    const r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
    const along = dx * v[0] + dy * v[1]; if (along <= 4) continue;
    const s = along + Math.abs(dx * v[1] - dy * v[0]) * (v[0] ? 2.5 : 0.3); // up/down: the next row, wherever it sits across
    if (s < bs) { bs = s; best = e; }
  }
  // nothing that way (a single row of buttons, the end of a row): step through in page order, wrapping
  if (!best) { const i = els.indexOf(cur), d = v[0] + v[1]; best = els[(i + d + els.length) % els.length]; }
  if (best) { best.focus(); if (best.scrollIntoView) best.scrollIntoView({ block: 'nearest' }); SFX.ui(); }
}
function padActivate() {
  const els = padFocusables(), a = document.activeElement, e = els.includes(a) ? a : els[0];
  if (e && e.type !== 'range') e.click();
}
function padSlide(e, d) {
  const st = +e.step || 1, v = clamp(+e.value + d * st, +e.min, +e.max);
  if (v === +e.value) return;
  e.value = v; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change'));
}
function padBackOut() {
  if (MENU.screen === 'title') return;
  for (const g of ['resume', 'back', 'title', 'courses']) {
    const e = MENU.el.querySelector(`[data-go="${g}"]`);
    if (e) { e.click(); return; }
  }
}
function padMenu(p, hit, dt) {
  if (GAME.state === 'race' || !MENU.screen) return;
  const b = (i) => padBtn(p, i) > PADCFG.BTN, L = padStick(+p.axes[0] || 0, +p.axes[1] || 0);
  const dir = b(12) || L.y < -0.5 ? 'up' : b(13) || L.y > 0.5 ? 'down' : b(14) || L.x < -0.5 ? 'left' : b(15) || L.x > 0.5 ? 'right' : '';
  const R = PAD.rep;
  if (dir !== R.dir) { R.dir = dir; R.t = PADCFG.REP0; if (dir) padDir(dir); }
  else if (dir) { R.t -= dt; if (R.t <= 0) { R.t = PADCFG.REP; padDir(dir); } }
  if (hit(padOk())) padActivate();
  else if (hit(padBack())) padBackOut();
  else if (hit(9)) { if (MENU.screen === 'pause') GAME.togglePause(); else padActivate(); }
}
function padDir(dir) {
  const a = document.activeElement;
  if (a && a.type === 'range' && (dir === 'left' || dir === 'right') && MENU.el.contains(a)) return padSlide(a, dir === 'left' ? -1 : 1);
  padMove(dir);
}
function padPoll(dt) {
  if (PAD.toastT > 0) { PAD.toastT -= dt; if (PAD.toastT <= 0) { const e = $('padtoast'); if (e) e.classList.remove('on'); } }
  const pads = padList();
  if (PAD.idx >= 0 && !pads.some((p) => p.index === PAD.idx)) padLost(PAD.idx); // vanished without an event
  for (const i in PAD.seen) if (!pads.some((p) => String(p.index) === i)) padLost(+i);
  // a button held through a menu (A on "Ride", Start on "Resume") does nothing in the race until let go
  const racing = GAME.state === 'race';
  const entered = racing && PAD.lastState !== 'race'; PAD.lastState = GAME.state;
  let use = null, useRead = null;
  for (const p of pads) {
    padFound(p);
    if (p.mapping && p.mapping !== 'standard' && p.buttons.length < 4) continue;
    const held = PAD.hold[p.index] || (PAD.hold[p.index] = {});
    const view = { axes: p.axes, buttons: Array.from(p.buttons, (x, i) => {
      const v = padBtn(p, i);
      if (entered && v > PADCFG.BTN) held[i] = true;
      if (held[i] && v <= PADCFG.BTN) held[i] = false;
      return held[i] ? 0 : v;
    }) };
    const o = padRead(view);
    if (o.any && !use) { use = p; useRead = o; }
    if (!use && p.index === PAD.idx) useRead = o;
  }
  if (use) {
    if (PAD.idx !== use.index || PAD.id !== use.id) { PAD.idx = use.index; PAD.id = use.id; PAD.kind = padKind(use.id); padHints(); }
    padMode(true);
  }
  const p = pads.find((q) => q.index === PAD.idx);
  if (!p || !PAD.active) { PAD.inp = null; return; }
  const prev = PAD.prev[p.index] || (PAD.prev[p.index] = []);
  const now = Array.from(p.buttons, (x, i) => padBtn(p, i) > PADCFG.BTN);
  const hit = (i) => now[i] && !prev[i];
  if (racing) {
    PAD.inp = useRead || padRead({ axes: p.axes, buttons: [] });
    if (hit(9)) GAME.togglePause();
    else if (hit(8)) GAME.go('rewind');
  } else {
    PAD.inp = null;
    padMenu(p, hit, dt);
  }
  PAD.prev[p.index] = now;
}

function padInit() {
  addEventListener('gamepadconnected', (e) => { if (e.gamepad) padFound(e.gamepad); });
  addEventListener('gamepaddisconnected', (e) => { if (e.gamepad) padLost(e.gamepad.index); });
  // any other input takes the prompts back
  addEventListener('keydown', () => padMode(false));
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') padMode(false); });
  addEventListener('touchstart', () => padMode(false), { passive: true });
  const t = document.createElement('div'); t.id = 'padtoast'; t.className = 'pix'; $('wrap').appendChild(t);
}
