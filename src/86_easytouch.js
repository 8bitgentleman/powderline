// ==== 86_easytouch.js ====
// The default phone controls (Matt, 2026-12-21): your left thumb slides to steer, and in the air the same slide is the
// arrow keys; BOOST and JUMP are buttons under your right thumb. SAVE.set.touchMode picks the layer:
//   'easy' this file · 'gestures' two thumb sticks (85_touch.js) · 'classic' the old on-screen buttons
//   left thumb     on the snow: slide sideways = steer (resting it anywhere on the left half steers nothing)
//                  in the air: sideways spins, up / down flips, a diagonal corks, like the arrows (Matt, 2026-12-22)
//   BOOST          hold to burn hype, on the snow or a rail. In the air it does nothing.
//   JUMP           hold to load, let go to pop. On a rail a tap hops along it, a hold let go jumps off (the sim's rules)
//   GRAB           what JUMP becomes in the air: hold it, with or without a slide. Still held from the snow, it turns
//                  into a grab by itself: never let go and press again.
// What you were already doing at take-off waits EZ.CARRY s before it counts as a trick, so steering off a lip or letting
// go of JUMP a little late does nothing, and a slide or press held on purpose does. A new slide or press counts at once.
// Three helps, all made only of inputs (the sim is untouched): tricks let go by themselves in time to land (EZ.LAND s
// before touchdown, and none starts later than EZ.START); a slide still held from a spin eases back into steering over
// EZ.EASE s after touchdown, so landing doesn't throw you sideways; and on a rail your balance is kept for you.
// ezStick, ezRead are pure (test/easytouch.js); everything below "wiring" is the page.
const EZ = {
  R: 54, DEAD: 3,      // px of slide to full lock, and the slide that still counts as resting (scaled by Thumb sensitivity)
  CURVE: 1,            // 1: every px of slide adds the same turn. Above 1 is slower to start and quicker to finish
  TUCK: 0.33,          // turning less than this share of full lock tucks for you
  TUCKK: 0.55,         // what a tuck does to your turning in the sim (turnK, 50_sim.js), undone here: ezRead
  DIR: 0.35,           // slide share that picks a trick's direction
  DIAG: 0.7,           // the smaller share over the larger from which a slide is a diagonal (a cork)
  LAND: 0.42, START: 0.55, CARRY: 0.3, EASE: 0.4, // s, see above
  stick: null,         // the steering thumb: { id, x, y, ox, oy }
  btn: { boost: null, jump: null }, // a held button: { id, kind } ; kind 'jump' pressed on the snow, 'grab' in the air or once it has grabbed
};
function ezApply() { const k = clamp(SAVE.set.touchSens || 1, 0.5, 1.5); EZ.R = 54 / k; EZ.DEAD = 3 / k; }

// the slide as -1..1 across and up. The origin follows a thumb past the rim, so sliding back answers at once.
function ezStick(t) {
  if (!t) return { x: 0, y: 0 };
  const rim = EZ.R * 1.15;
  if (Math.abs(t.x - t.ox) > rim) t.ox = t.x - Math.sign(t.x - t.ox) * rim;
  if (Math.abs(t.y - t.oy) > rim) t.oy = t.y - Math.sign(t.y - t.oy) * rim;
  const n = (d) => { const a = Math.abs(d); return a < EZ.DEAD ? 0 : Math.sign(d) * Math.pow(Math.min(1, (a - EZ.DEAD) / (EZ.R - EZ.DEAD)), EZ.CURVE); };
  return { x: n(t.x - t.ox), y: -n(t.y - t.oy) };
}

// Seconds to touchdown if the snow below stayed where it is (the sum stepAir makes for its late settle).
function ezSoon(r, ground) { return (r.vz + Math.sqrt(r.vz * r.vz + 2 * PH.grav * Math.max(0, r.z - ground))) / PH.grav; }

// One sim step's input for rider r. st: { stick, boost, jump, grab, ground }: boost / jump / grab are booleans, jump for a
// button pressed on the snow, grab for one pressed in the air.
function ezRead(r, st) {
  const o = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false, gk: 0 };
  // up and down are measured from where the thumb was at take-off, so resting it lower on the glass is not a flip
  if (!r.air && st.stick) st.stick.oy = st.stick.y;
  const v = ezStick(st.stick);
  if (r.air) {
    let sx = Math.abs(v.x) > EZ.DIR ? Math.sign(v.x) : 0, sy = Math.abs(v.y) > EZ.DIR ? Math.sign(v.y) : 0;
    if (sx && sy) { const ax = Math.abs(v.x), ay = Math.abs(v.y); if (Math.min(ax, ay) < Math.max(ax, ay) * EZ.DIAG) { if (ax >= ay) sy = 0; else sx = 0; } }
    const held = r.airT > EZ.CARRY;
    if (r.ezC && (held || Math.sign(v.x) !== r.ezC || Math.abs(v.x) <= EZ.DIR)) r.ezC = 0;
    if (r.ezC) sx = 0;
    const grab = (st.grab && r.airT >= 0.03) || (st.jump && held), left = ezSoon(r, st.ground); // (the sim wants one step without a grab after take-off)
    const go = (sx || sy || grab) && left >= (r.ezT ? EZ.LAND : EZ.START); // a trick already going may run on until LAND; a new one needs START
    if (r.ezG && !(go && grab)) { r.ezG = false; r.ezN = (r.ezN || 0) + 1; } // each grab is the next one in turn
    r.ezT = !!go; r.ezS = sx * EZ.EASE; // the side still held, and the s left to ease it back into steering
    if (!go) return o;
    o.steer = sx; o.up = sy > 0; o.down = sy < 0;
    if (grab) { r.ezG = true; o.gk = 1 + (3 + (r.ezN || 0)) % 4; } // indy, nose, tail, melon in turn
    return o;
  }
  r.ezT = r.ezG = false;
  r.ezC = Math.abs(v.x) > EZ.DIR ? Math.sign(v.x) : 0;
  o.boost = !!st.boost; o.jump = !!st.jump;
  if (r.rail) {
    r.ezS = 0;
    // balance is kept for you: lean against the needle. A full slide while JUMP is down, or in a hop, is yours
    // (a hop to the rail beside this one, or a spin in the hop)
    if ((st.jump || r.hopOn || r.jumpWas) && Math.abs(v.x) > 0.6) o.steer = Math.sign(v.x);
    else if (!r.hopOn) o.steer = clamp(-(r.bal * 3 + r.balV * 1.4), -0.59, 0.59);
    return o;
  }
  if (r.ezS) {
    r.ezS = Math.sign(r.ezS) === r.ezC ? r.ezC * Math.max(0, Math.abs(r.ezS) - DT) : 0;
    v.x *= 1 - Math.abs(r.ezS) / EZ.EASE;
  }
  // The slide sets how fast you turn. A tuck turns the board at TUCKK of the steer, so a tucked steer is sent larger to
  // match; without that the turn nearly doubled at the px where the tuck ended (Matt, 2026-12-23: slow to start, then real fast)
  o.up = Math.abs(v.x) < EZ.TUCK;
  o.steer = o.up ? v.x / EZ.TUCKK : v.x;
  return o;
}

// ---- wiring: pointers on #ez, the read each sim step, the look, the first-run tips ----
const EZUI = { el: null, k: {}, tip: '', tipT: 0, gap: 0, did: {} };
function ezOn() { return SAVE.set.touchMode === 'easy'; }
function ezReset() { EZ.stick = EZ.btn.boost = EZ.btn.jump = null; }
// which button a touch on the right half means: the nearer one, from anywhere in reach, so a thumb needn't look
function ezHit(x, y) {
  let best = '', bd = 1e9;
  for (const k of ['boost', 'jump']) {
    const q = EZUI[k].getBoundingClientRect(), d = Math.hypot(x - (q.left + q.width / 2), y - (q.top + q.height / 2)) - q.width / 2;
    if (d < bd) { bd = d; best = k; }
  }
  return { k: best, d: bd };
}
function ezInit() {
  const z = $('ez');
  Object.assign(EZUI, { el: z, pill: $('ez-pill'), knob: $('ez-knob'), boost: $('ez-boost'), jump: $('ez-jump'), word: $('ez-word'), tipEl: $('ez-tip') });
  const rider = () => GAME.G && GAME.G.run.rider;
  const press = (k, id) => { const r = rider(); EZ.btn[k] = { id, kind: k === 'boost' ? 'boost' : r && r.air ? 'grab' : 'jump' }; if (k === 'boost' && r && r.hype <= 0.01) EZUI.emptyT = 0.5; };
  // Chrome on Android holds back a finger's first few px of movement (its tap allowance) unless the page claims the touch,
  // which would make every slide start late and with a jump
  z.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  z.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && !TOUCH.used) return;
    e.preventDefault();
    if (e.clientX < innerWidth / 2) {
      if (!EZ.stick) EZ.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY };
    } else {
      const h = ezHit(e.clientX, e.clientY); if (h.d > 70 || EZ.btn[h.k]) return;
      press(h.k, e.pointerId);
    }
    try { z.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
  });
  z.addEventListener('pointermove', (e) => {
    const t = EZ.stick; if (t && t.id === e.pointerId) { t.x = e.clientX; t.y = e.clientY; return; }
    // a right thumb rolled from one button onto the other presses that one instead
    for (const k of ['boost', 'jump']) {
      const o = k === 'boost' ? 'jump' : 'boost';
      if (EZ.btn[k] && EZ.btn[k].id === e.pointerId && !EZ.btn[o]) { const h = ezHit(e.clientX, e.clientY); if (h.k === o && h.d < 0) { EZ.btn[k] = null; press(o, e.pointerId); } return; }
    }
  });
  const up = (e) => { if (EZ.stick && EZ.stick.id === e.pointerId) EZ.stick = null; for (const k of ['boost', 'jump']) if (EZ.btn[k] && EZ.btn[k].id === e.pointerId) EZ.btn[k] = null; };
  z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
}
function ezTouchRead(r) {
  if (!r) return { steer: 0 };
  const j = EZ.btn.jump, o = ezRead(r, { stick: EZ.stick, boost: !!EZ.btn.boost, jump: !!j && j.kind === 'jump', grab: !!j && j.kind === 'grab', ground: r.air ? terrainAt(GAME.G.C, r.x, r.y) : 0 });
  if (o.gk && j) j.kind = 'grab'; // it has been used: letting go after you land is not another jump
  if (GAME.G.run.live) ezDid(r, o);
  return o;
}

// First-run tips: one at a time, beside the control they are about and off the slope, until you have done the thing
// once. Steer first, then whichever moment comes up: a kicker ahead, the air off it (slides, then grabs), hype to burn. Replay lessons (Settings) brings them back.
const EZ_TIPS = [
  { id: 'steer', at: 'pill', say: 'SLIDE TO STEER', when: () => true, on: (r) => !r.rail && !r.air },
  { id: 'boost', at: 'boost', say: 'HOLD TO GO FASTER', when: (r) => !r.air && !r.rail && r.hype > 0.25, on: (r) => !r.air },
  { id: 'jump', at: 'jump', say: 'HOLD, LET GO TO JUMP', when: (r) => !r.air && !r.rail && r.kicks.some((q) => q.s > r.s && q.s - r.s < 700 && Math.abs(q.lat - r.lat) < 160), on: (r) => !r.air && !r.rail },
  { id: 'air', at: 'pill', say: 'SLIDE TO SPIN OR FLIP', when: (r) => r.air && r.airT > 0.05 && r.vz > 0, on: (r) => r.air },
  { id: 'grab', at: 'jump', say: 'HOLD TO GRAB', when: (r) => r.air && r.airT > 0.05 && r.vz > 0, on: (r) => r.air },
];
function ezDid(r, o) {
  const d = EZUI.did, add = (k) => { d[k] = (d[k] || 0) + DT; };
  if (!r.air && !r.rail && Math.abs(o.steer) > 0.3) add('steer');
  if (r.boosting) add('boost');
  if (r.air && r.popTag === 'pop') add('jump');
  if (r.ezT && (o.steer || o.up || o.down)) add('air');
  if (r.ezG) add('grab');
}
function ezTips(G, dt) {
  const done = SAVE.set.ezTips || (SAVE.set.ezTips = {}), r = G.run.rider, U = EZUI;
  const t = EZ_TIPS.find((q) => q.id === U.tip && !done[q.id]) || EZ_TIPS.find((q) => !done[q.id] && (q.id === 'steer' || (done.steer && q.when(r))));
  if (t && (U.did[t.id] || 0) > 0.35) { done[t.id] = 1; saveNow(); U.tip = ''; U.gap = 1.5; }
  U.gap = Math.max(0, U.gap - dt);
  const live = G.run.live || (t && t.id === 'steer' && !G.run.done);
  let show = t && t.on(r) && SAVE.set.lessons !== false && live && r.bail <= 0 && !U.gap && !done[t.id];
  if (show && U.tip !== t.id) { if (t.when(r)) { U.tip = t.id; U.tipT = 0; } else show = false; }
  if (show) { U.tipT += dt; if (t.id !== 'steer' && t.id !== 'air' && t.id !== 'grab' && U.tipT > 6) { U.tip = ''; U.gap = 5; show = false; } }
  const e = U.tipEl; e.classList.toggle('on', !!show);
  if (show && U.k.tip !== t.id) { U.k.tip = t.id; e.textContent = t.say; e.className = 'pix on at-' + t.at; }
}

// Once a frame: the knob under your thumb, the hype ring round BOOST, JUMP filling as it loads or saying GRAB.
function ezDraw(dt) {
  const G = GAME.G, r = G.run.rider, U = EZUI, K = U.k, set = (k, v, f) => { if (K[k] !== v) { K[k] = v; f(v); } };
  V.leadK = 1.15;
  const t = EZ.stick, half = (U.pill.clientWidth - U.knob.offsetWidth) / 2 - 3;
  const kx = t ? Math.round(clamp((t.x - t.ox) / EZ.R, -1, 1) * half) : 0, ky = t && r.air ? Math.round(clamp((t.y - t.oy) / EZ.R, -1, 1) * 24) : 0; // up and down only mean something in the air
  set('knob', `translate(${kx}px,${ky}px)`, (v) => { U.knob.style.transform = v; });
  set('held', !!t, (v) => U.pill.classList.toggle('on', v));
  set('boost', !!EZ.btn.boost, (v) => U.boost.classList.toggle('on', v));
  set('jump', !!EZ.btn.jump, (v) => U.jump.classList.toggle('on', v));
  set('hype', Math.round(r.hype * 40) / 40, (v) => { U.boost.style.setProperty('--h', v * 100 + '%'); U.boost.classList.toggle('low', v < 0.03); });
  const air = r.air && (r.airT > 0.08 || r.vz > 60);
  set('word', air ? 'GRAB' : 'JUMP', (v) => { U.word.textContent = v; U.jump.classList.toggle('trick', v === 'GRAB'); });
  set('load', !r.air && EZ.btn.jump && EZ.btn.jump.kind === 'jump' ? Math.round(r.load * 20) * 5 : 0, (v) => U.jump.style.setProperty('--h', v + '%'));
  ezTips(G, dt);
}
