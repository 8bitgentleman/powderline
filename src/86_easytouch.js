// ==== 86_easytouch.js ====
// The default phone controls (Matt, 2026-12-21): one job per control. Your left thumb slides to steer, and that is all
// it does; BOOST and JUMP are buttons under your right thumb. SAVE.set.touchMode picks the layer:
//   'easy' this file · 'gestures' two thumb sticks (85_touch.js) · 'classic' the old on-screen buttons
//   left thumb     slide sideways = steer (resting it anywhere on the left half steers nothing)
//   BOOST          hold to burn hype, on the snow or a rail. In the air it does nothing.
//   JUMP           hold to load, let go to pop. On a rail a tap hops along it, a hold let go jumps off (the sim's rules)
//   TRICK          what JUMP becomes in the air: hold it with the left thumb slid sideways to spin, up / down to flip,
//                  not slid to grab. Slide after grabbing and the spin joins the grab. Without TRICK the left thumb
//                  does nothing in the air, and a JUMP or BOOST held off a kicker stays what it was, so neither can
//                  start a flip you didn't ask for.
// Two helps, both made only of inputs (the sim is untouched): tricks let go by themselves in time to land (EZ.LAND s
// before touchdown, and none starts later than EZ.START), and on a rail your balance is kept for you.
// ezStick, ezRead are pure (test/easytouch.js); everything below "wiring" is the page.
const EZ = {
  R: 46, DEAD: 5,      // px of slide to full lock, and the slide that still counts as resting (scaled by Thumb sensitivity)
  CURVE: 1.35,         // above 1: gentle near the middle, full lock still at the rim
  TUCK: 0.6,           // steering less than this tucks for you, like a pad (PADCFG.TUCK)
  DIR: 0.35,           // slide share that picks a trick's direction
  LAND: 0.42, START: 0.55,
  stick: null,         // the steering thumb: { id, x, y, ox, oy }
  btn: { boost: null, jump: null }, // a held button: { id, kind } ; kind 'jump' or 'trick' is fixed when you press it
};
function ezApply() { const k = clamp(SAVE.set.touchSens || 1, 0.5, 1.5); EZ.R = 46 / k; EZ.DEAD = 5 / k; }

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

// One sim step's input for rider r. st: { stick, boost, jump, trick, ground } with boost / jump / trick booleans.
function ezRead(r, st) {
  const o = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false, gk: 0 };
  if (r.air) {
    const end = () => { if (r.ezT) r.ezN = (r.ezN || 0) + 1; r.ezT = false; return o; }; // each trick takes the next grab
    // up and down are measured from where the thumb was at take-off, so resting it lower on the glass is not a flip
    const v = ezStick(st.stick), left = ezSoon(r, st.ground);
    if (!st.trick || r.airT < 0.03) return end(); // (the sim wants one step without a grab after take-off)
    const busy = r.ezT; // a trick already going may run on until LAND; a new one needs START
    if (left < (busy ? EZ.LAND : EZ.START)) return end();
    r.ezT = true;
    const side = Math.abs(v.x) > EZ.DIR && Math.abs(v.x) >= Math.abs(v.y), vert = Math.abs(v.y) > EZ.DIR && !side;
    if (side) o.steer = Math.sign(v.x);
    else if (vert) { o.up = v.y > 0; o.down = v.y < 0; }
    if (!side && !vert || r.grab >= 0) o.gk = 1 + (3 + (r.ezN || 0)) % 4; // no direction: a grab (indy, nose, tail, melon in turn), held on if you then slide into a spin
    return o;
  }
  r.ezT = false;
  if (st.stick) st.stick.oy = st.stick.y;
  const v = ezStick(st.stick);
  o.boost = !!st.boost; o.jump = !!st.jump;
  if (r.rail) {
    // balance is kept for you: lean against the needle. A full slide while JUMP is down, or in a hop, is yours
    // (a hop to the rail beside this one, or a spin in the hop)
    if ((st.jump || r.hopOn || r.jumpWas) && Math.abs(v.x) > 0.6) o.steer = Math.sign(v.x);
    else if (!r.hopOn) o.steer = clamp(-(r.bal * 3 + r.balV * 1.4), -0.59, 0.59);
    return o;
  }
  o.steer = v.x;
  o.up = Math.abs(v.x) < EZ.TUCK;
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
  const press = (k, id) => { const r = rider(); EZ.btn[k] = { id, kind: k === 'boost' ? 'boost' : r && r.air ? 'trick' : 'jump' }; if (k === 'boost' && r && r.hype <= 0.01) EZUI.emptyT = 0.5; };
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
  const j = EZ.btn.jump, o = ezRead(r, { stick: EZ.stick, boost: !!EZ.btn.boost, jump: !!j && j.kind === 'jump', trick: !!j && j.kind === 'trick', ground: r.air ? terrainAt(GAME.G.C, r.x, r.y) : 0 });
  if (GAME.G.run.live) ezDid(r, o);
  return o;
}

// First-run tips: one at a time, beside the control they are about and off the slope, until you have done the thing
// once. Steer first, then whichever moment comes up: a kicker ahead, the air off it, hype to burn. Replay lessons (Settings) brings them back.
const EZ_TIPS = [
  { id: 'steer', at: 'pill', say: 'SLIDE TO STEER', when: () => true, on: (r) => !r.rail && !r.air },
  { id: 'boost', at: 'boost', say: 'HOLD TO GO FASTER', when: (r) => !r.air && !r.rail && r.hype > 0.25, on: (r) => !r.air },
  { id: 'jump', at: 'jump', say: 'HOLD, LET GO TO JUMP', when: (r) => !r.air && !r.rail && r.kicks.some((q) => q.s > r.s && q.s - r.s < 700 && Math.abs(q.lat - r.lat) < 160), on: (r) => !r.air && !r.rail },
  { id: 'trick', at: 'jump', say: 'HOLD AND SLIDE LEFT THUMB', when: (r) => r.air && r.airT > 0.05 && r.vz > 0, on: (r) => r.air },
];
function ezDid(r, o) {
  const d = EZUI.did, add = (k) => { d[k] = (d[k] || 0) + DT; };
  if (!r.air && !r.rail && Math.abs(o.steer) > 0.3) add('steer');
  if (r.boosting) add('boost');
  if (r.air && r.popTag === 'pop') add('jump');
  if (r.ezT) add('trick');
}
function ezTips(G, dt) {
  const done = SAVE.set.ezTips || (SAVE.set.ezTips = {}), r = G.run.rider, U = EZUI;
  const t = EZ_TIPS.find((q) => q.id === U.tip && !done[q.id]) || EZ_TIPS.find((q) => !done[q.id] && (q.id === 'steer' || (done.steer && q.when(r))));
  if (t && (U.did[t.id] || 0) > 0.35) { done[t.id] = 1; saveNow(); U.tip = ''; U.gap = 1.5; }
  U.gap = Math.max(0, U.gap - dt);
  const live = G.run.live || (t && t.id === 'steer' && !G.run.done);
  let show = t && t.on(r) && SAVE.set.lessons !== false && live && r.bail <= 0 && !U.gap && !done[t.id];
  if (show && U.tip !== t.id) { if (t.when(r)) { U.tip = t.id; U.tipT = 0; } else show = false; }
  if (show) { U.tipT += dt; if (t.id !== 'steer' && t.id !== 'trick' && U.tipT > 6) { U.tip = ''; U.gap = 5; show = false; } }
  const e = U.tipEl; e.classList.toggle('on', !!show);
  if (show && U.k.tip !== t.id) { U.k.tip = t.id; e.textContent = t.say; e.className = 'pix on at-' + t.at; }
}

// Once a frame: the knob under your thumb, the hype ring round BOOST, JUMP filling as it loads or saying TRICK.
function ezDraw(dt) {
  const G = GAME.G, r = G.run.rider, U = EZUI, K = U.k, set = (k, v, f) => { if (K[k] !== v) { K[k] = v; f(v); } };
  V.leadK = 1.15;
  const t = EZ.stick, half = (U.pill.clientWidth - U.knob.offsetWidth) / 2 - 3;
  set('knob', t ? Math.round(clamp((t.x - t.ox) / EZ.R, -1, 1) * half) : 0, (x) => { U.knob.style.transform = `translateX(${x}px)`; });
  set('held', !!t, (v) => U.pill.classList.toggle('on', v));
  set('boost', !!EZ.btn.boost, (v) => U.boost.classList.toggle('on', v));
  set('jump', !!EZ.btn.jump, (v) => U.jump.classList.toggle('on', v));
  set('hype', Math.round(r.hype * 40) / 40, (v) => { U.boost.style.setProperty('--h', v * 100 + '%'); U.boost.classList.toggle('low', v < 0.03); });
  const air = r.air && (r.airT > 0.08 || r.vz > 60);
  set('word', air ? 'TRICK' : 'JUMP', (v) => { U.word.textContent = v; U.jump.classList.toggle('trick', v === 'TRICK'); });
  set('load', !r.air && EZ.btn.jump && EZ.btn.jump.kind === 'jump' ? Math.round(r.load * 20) * 5 : 0, (v) => U.jump.style.setProperty('--h', v + '%'));
  ezTips(G, dt);
}
