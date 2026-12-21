// ==== 85_touch.js ====
// The touch layer's shared parts (mode switch, reset, haptics) and the two-thumb gesture controls: Settings > Phone
// controls > Thumb gestures. The default since v0.62.0 is the slider and buttons in 86_easytouch.js.
// Two-thumb touch controls for a snowboard. Each half of the screen is one thumb, read as a drag from
// where it landed (a floating stick), so the slope in the middle stays clear. The grammar:
//   hold still / slide sideways  = lean onto that edge (carve on snow, spin in the air, balance on a rail)
//   push up / pull down          = the verb for where you are: boost / scrub on snow, front / back flip in the air
//   both thumbs                  = crouch on snow (lift one to pop the ollie), grab in the air
//   let go                       = ride flat / ease out of the spin and flip to stomp the landing
//   on a rail: lift one of both quickly = hop (hold both longer, then lift = ollie off); a quick flick of one thumb =
//   switch-up (up nosegrind, down crooked, left boardslide, right lipslide); both thumbs slid to a side, then lift = transfer
// touchGesture() is pure (no DOM), so test/touch.js can drive it headless.
const THUMB = { R: 58, DEAD: 10, LEAN: 0.55, RAIL: 0.3, VERT: 0.5 };
const TP = { L: null, R: null };
// Settings: higher sensitivity means a shorter drag reaches full lean (100 = 58 px stick).
function touchApply() { ezApply(); const k = clamp(SAVE.set.touchSens || 1, 0.5, 1.5); THUMB.R = 58 / k; THUMB.DEAD = 10 / k; }

// A thumb's drag as -1..1 on each axis (y up is +). The origin follows the thumb past the rim,
// so pulling back always answers at once.
function thumbVec(t) {
  let dx = t.x - t.ox, dy = t.y - t.oy;
  const d = Math.hypot(dx, dy), rim = THUMB.R * 1.25;
  if (d > rim) { const k = (d - rim) / d; t.ox += dx * k; t.oy += dy * k; dx = t.x - t.ox; dy = t.y - t.oy; }
  const n = (v) => Math.abs(v) < THUMB.DEAD ? 0 : clamp((v - Math.sign(v) * THUMB.DEAD) / (THUMB.R - THUMB.DEAD), -1, 1);
  return { x: n(dx), y: -n(dy) };
}

// st: { air, rail }. Returns the input fields plus `any` (a thumb is down) and `tag` (what the thumbs mean right now).
function touchGesture(T, st) {
  const o = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false, any: false, tag: '' };
  if (!T.L && !T.R) { T.both = false; return o; }
  o.any = true;
  // both -> one (the pop, or letting go of a grab): the thumb still down is spent, so a pop
  // does not turn into a spin. It wakes up again once it moves half a stick from there.
  if (T.both && !(T.L && T.R)) { const t = T.L || T.R; t.spent = true; t.ox = t.x; t.oy = t.y; }
  T.both = !!(T.L && T.R);
  let L = T.L && thumbVec(T.L), R = T.R && thumbVec(T.R);
  for (const [k, v] of [['L', L], ['R', R]]) if (v && T[k].spent) { if (Math.hypot(v.x, v.y) > 0.5) T[k].spent = false; else if (k === 'L') L = null; else R = null; }
  if (!L && !R) return o;
  if (L && R) {
    const ax = (L.x + R.x) / 2, ay = (L.y + R.y) / 2;
    o.steer = clamp(ax * 1.2, -1, 1);
    if (st.air) {
      o.grab = true; o.up = ay > THUMB.VERT; o.down = ay < -THUMB.VERT;
      o.tag = o.up ? 'NOSE GRAB' : o.down ? 'TAIL GRAB' : 'GRAB';
    } else if (!T.L.air && !T.R.air) {
      // a thumb pressed in the air must lift before it can crouch, or a held grab would pop on landing
      o.jump = true; o.tag = st.rail ? 'LIFT QUICK: HOP · HOLD: OLLIE OFF' : 'CROUCH · LIFT TO POP';
    }
    return o;
  }
  const v = L || R, side = L ? -1 : 1;
  const vert = Math.abs(v.y) >= THUMB.VERT && Math.abs(v.y) > Math.abs(v.x);
  if (vert) {
    o.steer = clamp(v.x, -1, 1);
    if (st.air) { o.up = v.y > 0; o.down = v.y < 0; o.tag = o.up ? 'FRONT FLIP' : 'BACK FLIP'; }
    else if (st.rail) { o.up = v.y > 0; o.down = v.y < 0; o.tag = o.up ? 'NOSEPRESS' : 'TAILPRESS'; }
    else if (v.y > 0) { o.boost = true; o.tag = 'BOOST'; }
    else { o.down = true; o.tag = 'SCRUB'; }
  } else if (st.air) {
    o.steer = Math.abs(v.x) > 0.3 ? Math.sign(v.x) : side; // a slide picks the way, a still hold spins to its side
    o.tag = o.steer < 0 ? 'SPIN LEFT' : 'SPIN RIGHT';
  } else {
    o.steer = clamp(side * (st.rail ? THUMB.RAIL : THUMB.LEAN) + v.x * (st.rail ? 0.9 : 0.6), -1, 1);
    o.tag = st.rail ? 'BALANCE' : 'CARVE';
  }
  return o;
}

// ---- wiring: pointers, the read each sim step, the thumb rings, hints ----
const TOUCHUI = { tag: '', hint: '', hintT: 0, rings: null };
const TOUCH_HINTS = {
  start: 'HOLD A SIDE TO CARVE · HOLD BOTH, LIFT ONE TO POP',
  air: 'AIR: HOLD A SIDE TO SPIN · PUSH UP / PULL DOWN TO FLIP · BOTH THUMBS TO GRAB',
  rail: 'RAIL: PUSH AWAY FROM THE NEEDLE · FLICK A THUMB TO SWITCH UP · BOTH, LIFT ONE QUICKLY TO HOP',
  hype: 'HYPE: PUSH A THUMB UP TO BOOST',
};
function touchClassic() { return SAVE.set.touchMode === 'classic'; }
function touchHint(k) {
  const seen = SAVE.set.hints || (SAVE.set.hints = {});
  if (seen[k] || TOUCHUI.hintT > 0) return;
  seen[k] = 1; saveNow();
  TOUCHUI.hint = TOUCH_HINTS[k]; TOUCHUI.hintT = 4.5;
}

function touchInit() {
  ezInit();
  const z = $('tz');
  const find = (e) => TP.L && TP.L.id === e.pointerId ? 'L' : TP.R && TP.R.id === e.pointerId ? 'R' : null;
  z.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    let s = e.clientX < innerWidth / 2 ? 'L' : 'R';
    if (TP[s]) s = s === 'L' ? 'R' : 'L'; // a second finger on the same side takes the free thumb
    if (TP[s]) return;
    TOUCHUI.touched = true;
    TP[s] = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, air: false, t0: performance.now(), x0: e.clientX, y0: e.clientY };
    try { z.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
  });
  z.addEventListener('pointermove', (e) => { const s = find(e); if (s) { TP[s].x = e.clientX; TP[s].y = e.clientY; } });
  const up = (e) => {
    const s = find(e); if (!s) return;
    const t = TP[s], dx = t.x - t.x0, dy = t.y - t.y0;
    // a quick flick (on a rail: a switch-up, read by touchRead)
    if (performance.now() - t.t0 < 220 && Math.hypot(dx, dy) > THUMB.R * 0.5 && !(TP.L && TP.R)) TP.flick = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : 2) : (dx < 0 ? 3 : 4);
    TP[s] = null;
  };
  z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
  $('t-pause').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); GAME.togglePause(); });
  // rewind: back to the last spot you were cleanly on the run; the button shows only while you're stuck (stuckStep, 90_main.js)
  $('t-rew').addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    GAME.rewind();
  });
  $('t-fs').classList.toggle('hide', !FS.ok());
  $('t-fs').addEventListener('pointerdown', (e) => e.stopPropagation()); // keep it from becoming a thumb
  $('t-fs').addEventListener('click', (e) => { e.stopPropagation(); FS.toggle(); }); // click: a touch pointerdown does not count as a user gesture for fullscreen
  TOUCHUI.rings = { L: $('tr-l'), R: $('tr-r') }; TOUCHUI.halves = { L: $('th-l'), R: $('th-r') };
}
// A new race: the side pads, divider and gesture names are onboarding, shown on the first runs only.
function touchRun() { SAVE.set.touchRuns = (SAVE.set.touchRuns || 0) + 1; saveNow(); TOUCHUI.touched = false; }
function touchReset() { ezReset(); TP.L = TP.R = null; TP.both = false; TP.flick = 0; TOUCHUI.tag = ''; }

// One sim step's touch input for rider r.
function touchRead(r) {
  const st = { air: !!(r && r.air), rail: !!(r && r.rail) };
  if (st.air) { if (TP.L) TP.L.air = true; if (TP.R) TP.R.air = true; }
  const g = touchGesture(TP, st);
  if (TP.flick) { if (st.rail) { g.gk = TP.flick; g.tag = 'SWITCH-UP'; } TP.flick = 0; }
  // nothing pressed on the snow: tuck and let it run
  if (!st.air && !st.rail && !g.steer && !g.down) g.up = true;
  TOUCHUI.tag = g.tag;
  if (r && GAME.state === 'race' && GAME.G.run.live) {
    if (!(SAVE.set.hints && SAVE.set.hints.start)) { if (GAME.G.run.t > 1) touchHint('start'); }
    else if (st.air && r.airT > 0.25) touchHint('air');
    else if (st.rail) touchHint('rail');
    else if (r.hype >= 0.5) touchHint('hype');
  }
  return g;
}

// Once a frame: classic buttons or the thumb layer, the rings under each thumb, the gesture tag and hints.
function touchDraw(dt) {
  const classic = touchClassic(), easy = ezOn();
  $('ez').classList.toggle('hide', !easy);
  if (easy) { $('t-btns').classList.add('hide'); $('tz').classList.add('hide'); $('t-hint').classList.add('hide'); ezDraw(dt); return; }
  V.leadK = 1.15; // thumbs sit over the lower screen: look a little further down the hill
  $('t-btns').classList.toggle('hide', !classic); $('tz').classList.toggle('hide', !!classic);
  if (classic) return;
  for (const s of ['L', 'R']) {
    const t = TP[s], el = TOUCHUI.rings[s];
    el.classList.toggle('on', !!t);
    if (t) {
      el.style.transform = `translate(${t.ox}px,${t.oy}px)`;
      const lim = 72 - 30, dx = clamp((t.x - t.ox) / THUMB.R * lim, -lim, lim), dy = clamp((t.y - t.oy) / THUMB.R * lim, -lim, lim);
      el.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
    }
  }
  const runs = SAVE.set.touchRuns || 0;
  $('t-tag').textContent = runs <= 2 ? TOUCHUI.tag : '';
  // pads and divider are hints: gone after the first touch, 6 s in, or after the first three runs
  $('tz').classList.toggle('quiet', runs > 3 || TOUCHUI.touched || !!(GAME.G && GAME.G.run.t > 6));
  if (TOUCHUI.hintT > 0) TOUCHUI.hintT -= dt;
  const h = $('t-hint');
  h.textContent = TOUCHUI.hint; h.classList.toggle('hide', !(TOUCHUI.hintT > 0));
}

// ---- haptics: Android buzzes through navigator.vibrate. iPhone Safari has no vibrate, but since iOS 18
// clicking the label of a switch-style checkbox gives the system tap, so that stands in (one tap per cue,
// best effort: it may only fire close to a touch).
const HAPTIC = { el: null, t: 0, grindT: 0 };
const HAPTIC_PAT = { land: 15, trick: [12, 50, 20], hard: 35, bail: [70, 50, 110], grind: 7, boost: 25, pop: 10 };
function haptic(kind) {
  if (SAVE.set.haptics === false) return;
  if (PAD.active) return padRumble(kind); // a controller in hand: rumble it, not the phone (87_pad.js)
  if (!TOUCH.used) return;
  const now = performance.now();
  if (now - HAPTIC.t < 60 && kind !== 'bail') return;
  HAPTIC.t = now;
  if (navigator.vibrate) { try { navigator.vibrate(HAPTIC_PAT[kind] || 12); } catch (e) { /* blocked */ } return; }
  if (kind === 'grind' || kind === 'pop') return; // too many single taps feel like noise on iPhone
  if (!HAPTIC.el) {
    const l = document.createElement('label'), i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i);
    l.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    document.body.appendChild(l); HAPTIC.el = l;
  }
  HAPTIC.el.click();
  if (kind === 'bail') setTimeout(() => HAPTIC.el.click(), 110);
}
// Grind pulse, once a frame while on a rail (phone buzz or pad rumble).
function hapticTick(r, dt) {
  if (!r || !r.rail) { HAPTIC.grindT = 0; return; }
  HAPTIC.grindT -= dt;
  if (HAPTIC.grindT <= 0) { HAPTIC.grindT = 0.16; haptic('grind'); }
}
