// ==== 82_teach.js ====
// Teaching tricks (v0.36.0, Matt 2026-12-13: "how can we teach the player how to do tricks?"). Every prompt
// follows the input you are using right now: keys, a controller (its own glyphs) or thumbs (gesture wording).
//   INPUT / inputMode(m)  'key' | 'pad' | 'touch': the last thing you touched. Sets body.in-key / in-pad /
//                         in-touch, so markup can carry all three and CSS shows one (.in-k / .in-p / .in-t).
//                         keydown, touchstart and padMode() call it.
//   TEACH.M               the moves, each with its three controls. One table for the card, the lessons and the book.
//   TEACH.card()          the "How to ride" trick card (help screen): by moment (snow, air, landing, rail), with
//                         KEYS / PAD / PHONE chips to look at the others.
//   LESSON                first-run lessons: tuck (on the snow), then on kickers pop, spin, flip, grab, stomp, in order. A banner says
//                         what to try; in the air, tags next to the rider show the control; falling while still
//                         holding says LET GO TO LAND. Done lessons are saved (SAVE.learn); Settings turns them off.
//   BOOK                  the trick book (pause menu): 30 tricks in five columns, landed ones saved (SAVE.book);
//                         locked ones say how. Landing one for the first time pops NEW! under the callout.
// Render and UI only: nothing here reaches the sim.
const INPUT = { mode: 'key' };
function inputMode(m) {
  if (typeof document === 'undefined' || !document.body) return;
  if (INPUT.mode === m && document.body.classList.contains('in-' + m)) return;
  INPUT.mode = m;
  for (const k of ['key', 'pad', 'touch']) document.body.classList.toggle('in-' + k, k === m);
  const p = document.querySelector('#menu .panel.teach'); if (p) TEACH.view(p, m);
}

const kc = (...a) => a.map((x) => `<b class="kc">${x}</b>`).join('');
const tpg = (a) => (typeof padGlyph === 'function' ? padGlyph(a) : '');
// the easy phone controls' wording (86_easytouch.js), by move; '' = does itself or isn't there, so the card leaves it out.
// The M table's own t: wording is for the thumb gestures.
const EZ_SAY = {
  carve: 'Slide your left thumb', pop: 'Hold JUMP, let go', tuck: 'Automatic: steer less', boost: 'Hold BOOST', brake: '',
  spin: 'Hold TRICK + slide sideways', flip: 'Hold TRICK + slide up / down', cork: '', grab: 'Hold TRICK', grabd: '',
  land: 'Automatic, or let go of TRICK', bal: 'Automatic', press: '', swup: '', rhop: 'Tap JUMP', rspin: 'Tap JUMP, slide sideways',
  xfer: 'Slide sideways + tap JUMP', hop: 'Hold JUMP, let go',
};
const ezSay = (id, t) => (ezOn() ? EZ_SAY[id] : t);
// one control in all three wordings; CSS shows the one for the current input
const ctl3 = (k, p, t) => `<span class="in-k">${k}</span><span class="in-p">${p}</span><span class="in-t">${t}</span>`;

const TEACH = {
  M: {
    carve: { n: 'Carve', k: () => kc('←', '→'), p: () => tpg('steer') + ' stick', t: () => 'Hold a side' },
    pop: { n: 'Load + pop', k: () => kc('Space') + ' hold, let go', p: () => tpg('jump') + ' hold, let go', t: () => 'Both thumbs down, lift one' },
    tuck: { n: 'Tuck (your speed)', k: () => kc('↑') + ' hold on the straights', p: () => 'automatic: steer less, go faster', t: () => 'Automatic: lift your thumbs' },
    boost: { n: 'Boost (spends HYPE)', k: () => kc('Shift') + ' or ' + kc('K'), p: () => tpg('boost'), t: () => 'Push a thumb up' },
    brake: { n: 'Brake', k: () => kc('↓'), p: () => 'stick ▼ or ' + tpg('brake'), t: () => 'Pull a thumb down' },
    spin: { n: 'Spin', k: () => kc('←', '→'), p: () => 'stick ◀ ▶', t: () => 'Hold a side' },
    flip: { n: 'Flip', k: () => kc('↑', '↓'), p: () => 'stick ▲ ▼', t: () => 'Push up / pull down' },
    cork: { n: 'Cork (flip + spin)', k: () => kc('↑') + '+' + kc('→'), p: () => 'stick diagonal', t: () => 'Push diagonally' },
    grab: { n: 'Grab', k: () => kc('J') + ' + arrow', p: () => tpg('grab') + ' + stick', t: () => 'Both thumbs down' },
    grabd: { n: 'Grab, direct', k: () => kc('Z', 'X', 'C', 'V'), p: () => '', t: () => '' },
    land: { n: 'Stomp it: let go before touchdown', k: () => 'let go', p: () => 'let go', t: () => 'Let go' },
    bal: { n: 'Balance', k: () => kc('←', '→'), p: () => 'stick ◀ ▶', t: () => 'Push away from the needle' },
    press: { n: 'Nose / tail press', k: () => kc('↑', '↓'), p: () => 'stick ▲ ▼', t: () => 'Thumb up / down' },
    swup: { n: 'Switch up', k: () => kc('Z', 'X', 'C', 'V') + ' or ' + kc('J'), p: () => tpg('grab') + ' + stick', t: () => 'Flick a thumb' },
    rhop: { n: 'Hop (stay on)', k: () => kc('Space') + ' tap', p: () => tpg('jump') + ' tap', t: () => 'Both thumbs, lift one quickly' },
    rspin: { n: 'Hop spin', k: () => 'hop + ' + kc('←', '→'), p: () => 'hop + stick ◀ ▶', t: () => 'Hop, then hold a side' },
    xfer: { n: 'Transfer to the next rail', k: () => 'hold ' + kc('←') + '/' + kc('→') + ' + tap ' + kc('Space'), p: () => 'stick ◀ ▶ + tap ' + tpg('jump'), t: () => 'Both thumbs to a side, lift one' },
    hop: { n: 'Ollie off', k: () => kc('Space') + ' hold, let go', p: () => tpg('jump') + ' hold, let go', t: () => 'Both thumbs, hold, lift one' },
  },
  ctl(id) { const m = this.M[id]; return ctl3(m.k(), m.p(), ezSay(id, m.t()) || 'Not on these controls'); },
  view(panel, m) {
    for (const k of ['key', 'pad', 'touch']) panel.classList.toggle('v-' + k, k === m);
    panel.querySelectorAll('.vchip').forEach((b) => b.classList.toggle('on', b.dataset.v === m));
  },
  card() {
    const sec = (cls, title, rows) => `<div class="tsec ${cls}"><h4 class="disp">${title}</h4>${rows.map((id) => {
      const m = this.M[id], key = id === 'grabd';
      return `<div class="trow${key ? ' konly' : ezOn() && !EZ_SAY[id] ? ' noez' : ''}"><span class="tn">${m.n}</span><span class="tc">${this.ctl(id)}</span></div>`;
    }).join('')}</div>`;
    const chips = [['key', 'KEYS'], ['pad', 'PAD'], ['touch', 'PHONE']].map(([v, n]) => `<button class="vchip pix" data-v="${v}">${n}</button>`).join('');
    return `<div class="logo disp" style="font-size:54px">How to <b>ride</b></div>
      <div class="vchips">${chips}</div>
      <div class="tgrid">
        ${sec('snow', 'On the snow', ['carve', 'tuck', 'pop', 'boost', 'brake'])}
        ${sec('air', 'In the air', ['spin', 'flip', 'cork', 'grab', 'grabd'])}
        ${sec('landg', 'Landing', ['land'])}
        ${sec('rail', 'On a rail', ['bal', 'swup', 'rhop', 'rspin', 'xfer', 'press', 'hop'])}
      </div>
      <div class="tfoot pix">
        <span class="in-k">GRAB PICKED BY THE ARROW YOU HOLD: NONE METHOD · ↑ NOSE · ↓ TAIL · ← MELON · → INDY. DIRECT: Z NOSE · X TAIL · C MELON · V INDY, ARROWS STAY FREE TO SPIN.<br>Q / ⌫ BACK TO LAST SPOT · R RESTART · ESC / P PAUSE · M MUTE · PLUG IN A CONTROLLER OR PRESS ANY BUTTON ON IT</span>
        <span class="in-p">GRAB PICKED BY THE STICK: NONE METHOD · ▲ NOSE · ▼ TAIL · ◀ MELON · ▶ INDY. RIGHT STICK IS A TRICK STICK.<br><span data-pa="pause"></span> PAUSE · <span data-pa="rewind"></span> BACK TO LAST SPOT</span>
        <span class="in-t">${ezOn() ? 'JUMP TURNS INTO TRICK WHILE YOU ARE IN THE AIR.' : 'EACH HALF OF THE SCREEN IS A THUMB STICK. GRAB: BOTH THUMBS UP NOSE, BOTH DOWN TAIL.'} STUCK? TAP THE PINK ↺. OTHER PHONE CONTROLS ARE IN SETTINGS.</span>
      </div>
      <div class="tag" style="font-size:14px;margin:10px 0">Every landed trick adds to the combo; stay on your feet for a moment and it banks. Tricks fill HYPE; burn it for speed. Land straight and let go early for a STOMP.</div>
      <div class="tag" style="font-size:12px;opacity:.6;margin:6px 0 12px">Announcer voice is AI-generated (Gemini text-to-speech).</div>`;
  },
  // wire the KEYS / PAD / PHONE chips once the card is in the menu
  bind(root) {
    const p = root.querySelector('.panel'); p.classList.add('teach'); this.view(p, INPUT.mode);
    p.querySelectorAll('.vchip').forEach((b) => b.addEventListener('click', () => { SFX.ui(); this.view(p, b.dataset.v); }));
  },
};

// ----- first-run lessons on kickers -----
const LESSONS = [
  // tuck is taught on the snow, not at a kicker: done after 3 s tucked (LESSON.update)
  { id: 'tuck', name: 'TUCK', move: 'tuck', snow: true, say: { k: 'HOLD ↑ ON THE STRAIGHTS: TUCK FOR SPEED', p: 'STEER LESS AND YOU TUCK: THAT IS YOUR SPEED', t: 'LIFT YOUR THUMBS AND YOU TUCK: THAT IS YOUR SPEED' } },
  { id: 'pop', name: 'POP', move: 'pop', say: { k: 'HOLD SPACE, LET GO AT THE LIP', p: null, t: 'BOTH THUMBS DOWN, LIFT ONE AT THE LIP' } },
  { id: 'spin', name: 'SPIN', move: 'spin', say: { k: 'HOLD ← OR → IN THE AIR', p: 'PUSH THE STICK ◀ OR ▶ IN THE AIR', t: 'HOLD A SIDE IN THE AIR' } },
  { id: 'flip', name: 'FLIP', move: 'flip', say: { k: 'HOLD ↑ OR ↓ IN THE AIR', p: 'PUSH THE STICK ▲ OR ▼ IN THE AIR', t: 'PUSH UP OR PULL DOWN IN THE AIR' } },
  { id: 'grab', name: 'GRAB', move: 'grab', say: { k: 'HOLD J (OR Z X C V) IN THE AIR', p: null, t: 'BOTH THUMBS DOWN IN THE AIR' } },
  { id: 'land', name: 'STOMP', move: 'land', say: { k: 'LAND STRAIGHT, LET GO EARLY', p: 'LAND STRAIGHT, LET GO EARLY', t: 'LAND STRAIGHT, LET GO EARLY' } },
];
const LESSON = {
  el: null, tags: null, near: false, doneT: 0, doneName: '', big: false, finT: 0, key: '',
  init() {
    if (typeof document === 'undefined') return;
    this.el = $('h-lesson'); this.tags = { l: $('h-tl'), r: $('h-tr'), u: $('h-tu'), d: $('h-td'), land: $('h-tland') };
    if (!SAVE.learn) SAVE.learn = {};
  },
  on() { return SAVE.set.lessons !== false && LESSONS.some((l) => !SAVE.learn[l.id]); },
  cur() { return LESSONS.findIndex((l) => !SAVE.learn[l.id]); },
  reset() { SAVE.learn = {}; SAVE.set.ezTips = {}; if (typeof EZUI !== 'undefined') EZUI.did = {}; SAVE.set.lessons = true; saveNow(); },
  done(id) {
    // lessons go in order: only the current one counts, so a plain kicker air can't tick off STOMP untaught
    if (SAVE.learn[id] || SAVE.set.lessons === false) return;
    const c = this.cur(); if (c < 0 || LESSONS[c].id !== id) return;
    SAVE.learn[id] = true; saveNow();
    this.doneT = 1.8; this.doneName = LESSONS.find((l) => l.id === id).name;
    if (!LESSONS.some((l) => !SAVE.learn[l.id])) this.finT = 4;
  },
  // sim events from the player's rider (90_main.js)
  ev(e) {
    if (e.k === 'switchup' && !SAVE.learn.rsw) { SAVE.learn.rsw = true; saveNow(); }
    if (e.k === 'hop' && !SAVE.learn.rhop) { SAVE.learn.rhop = true; saveNow(); }
    if (e.k === 'jump') { this.big = !!e.big; if (e.tag === 'pop' && (e.big || this.near)) this.done('pop'); }
    if (e.k === 'trick' && !e.sketchy) {
      if (/\b\d{3,4}\b/.test(e.name)) this.done('spin');
      if (/flip/i.test(e.name)) this.done('flip');
      if (GRAB_NAMES.some((g) => e.name.includes(g))) this.done('grab');
      if (e.stomp && e.name !== 'Air' && e.name !== 'Big Air') this.done('land');
    }
  },
  hideTags() { for (const k in this.tags) this.tags[k].className = 'tl pix'; },
  tag(k, html, x, y) {
    const e = this.tags[k];
    if (e.dataset.h !== html) { e.innerHTML = html; e.dataset.h = html; }
    e.className = 'tl pix on'; e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`;
  },
  update(G, dt) {
    if (!this.el) return;
    const r = G.run.rider, run = G.run, el = this.el;
    this.doneT = Math.max(0, this.doneT - dt); this.finT = Math.max(0, this.finT - dt);
    // the easy phone controls teach themselves, beside each button (EZ_TIPS, 86_easytouch.js)
    if (INPUT.mode === 'touch' && ezOn()) { el.classList.remove('on'); this.hideTags(); return; }
    const railTip = !hudQuiet() && r.rail && SAVE.set.lessons !== false && !(SAVE.learn.rsw && SAVE.learn.rhop);
    if (G.attract || !run.live || r.bail > 0 || (!this.on() && !this.finT && !railTip)) { el.classList.remove('on'); this.hideTags(); return; }
    const m = INPUT.mode, k = this.cur();
    // banner: a kicker coming up, in the air off a big pop, or just after a lesson is done
    let near = false;
    for (const q of r.kicks) if (q.s - r.s > -70 && q.s - r.s < 650 && Math.abs(q.lat - r.lat) < 150) { near = true; break; }
    this.near = near && !r.air;
    const airy = r.air && (this.big || r.airT > 0.22); // a real jump, not a roller's hop (a kicker at low speed isn't 'big')
    let html = '', key = '';
    if (railTip && !this.doneT) {
      // on a rail until you have switched up and hopped once: what a rail asks of you (Matt 2026-12-15)
      const RT = { k: kc('Z', 'X', 'C', 'V') + ' SWITCH UP · TAP ' + kc('SPACE') + ' HOP', p: tpg('grab') + ' SWITCH UP · TAP ' + tpg('jump') + ' HOP', t: 'FLICK A THUMB: SWITCH UP · BOTH, LIFT ONE QUICKLY: HOP' };
      key = 'rail' + m + (SAVE.learn.rsw ? 's' : '') + (SAVE.learn.rhop ? 'h' : '');
      html = `<div class="lh">ON A RAIL</div><div class="lb disp">${RT[m[0]] || RT.k}</div>`;
    }
    else if (this.finT) { key = 'fin'; html = `<div class="lh">ALL LESSONS DONE</div><div class="lb disp">TRICK BOOK IS IN THE PAUSE MENU</div>`; }
    else if (this.doneT) { key = 'ok' + this.doneName; html = `<div class="lh">LESSON DONE</div><div class="lb disp ok">✓ ${this.doneName}!</div>`; }
    else if (k >= 0 && LESSONS[k].snow && !r.air && !r.rail && run.t > 0.5) {
      // the snow lesson: shown on the snow until you have tucked for 3 s (long enough to read it on a pad, which tucks itself)
      this.tuckT = r.tuck ? (this.tuckT || 0) + dt : this.tuckT || 0;
      if (this.tuckT > 3) { this.tuckT = 0; this.done(LESSONS[k].id); }
      const L = LESSONS[k], dots = LESSONS.map((l, j) => `<i class="${SAVE.learn[l.id] ? 'd' : j === k ? 'c' : ''}"></i>`).join('');
      key = 'l' + k + m + (r.tuck ? 't' : '');
      html = `<div class="lh">LESSON ${k + 1} OF ${LESSONS.length} · ${L.name}<span class="ld">${dots}</span></div><div class="lb disp${r.tuck ? ' ok' : ''}">${L.say[m[0]] || L.say.k}</div>`;
    }
    else if (k >= 0 && !LESSONS[k].snow && (near || airy)) {
      const L = LESSONS[k], dots = LESSONS.map((l, j) => `<i class="${SAVE.learn[l.id] ? 'd' : j === k ? 'c' : ''}"></i>`).join('');
      const say = L.say[m[0]] || (m === 'pad' ? (L.id === 'pop' ? `HOLD ${tpg('jump')} LET GO AT THE LIP` : `HOLD ${tpg('grab')} IN THE AIR`) : L.say.k);
      key = 'l' + k + m + (typeof PAD !== 'undefined' ? PAD.kind : '');
      html = `<div class="lh">LESSON ${k + 1} OF ${LESSONS.length} · ${L.name}<span class="ld">${dots}</span></div><div class="lb disp">${say}</div>`;
    }
    if (key !== this.key) { el.innerHTML = html; this.key = key; }
    el.classList.toggle('on', !!html);
    // tags next to the rider in the air (after a real pop, while the current lesson is a move)
    if (!airy || r.airT < 0.08 || k < 0) { this.hideTags(); return; }
    const sx = scrX(G.rx, G.ry) * V.scale, sy = (scrY(G.rx, G.ry) - zLift(G.rz)) * V.scale - 18 * V.scale, d = 52 * V.scale;
    const L = LESSONS[k], hold = r.spinHeld || r.flipHeld || r.grab >= 0;
    const T = (kk, pp, tt) => m === 'pad' ? pp : m === 'touch' ? tt : kk;
    this.hideTags();
    if (hold && r.vz < 0 && L.id !== 'pop') { this.tag('land', T('LET GO TO LAND', 'LET GO TO LAND', 'LET GO TO LAND'), sx, sy + d * 1.5); return; }
    if (L.id === 'spin' || L.id === 'pop') {
      this.tag('l', T(kc('←') + ' SPIN', '◀ SPIN', 'HOLD LEFT'), sx - d * 1.25, sy);
      this.tag('r', T('SPIN ' + kc('→'), 'SPIN ▶', 'HOLD RIGHT'), sx + d * 1.25, sy);
    } else if (L.id === 'flip') {
      this.tag('u', T(kc('↑') + ' FRONTFLIP', '▲ FRONTFLIP', 'PUSH UP · FRONTFLIP'), sx, sy - d * 1.1);
      this.tag('d', T(kc('↓') + ' BACKFLIP', '▼ BACKFLIP', 'PULL DOWN · BACKFLIP'), sx, sy + d * 1.1);
    } else if (L.id === 'grab') {
      this.tag('d', T(kc('J') + ' GRAB', tpg('grab') + ' GRAB', 'BOTH THUMBS · GRAB'), sx, sy + d * 1.1);
    } else if (L.id === 'land' && r.vz < 0) {
      this.tag('land', 'LAND STRAIGHT', sx, sy + d * 1.5);
    }
  },
};

// ----- the trick book -----
// [name, test(trick name, event), how: [move id, extra words]]
const BOOK = [
  ['SPINS', 'sp', [
    ['180', (n) => /\b180\b/.test(n), ['spin', 'a half turn']], ['360', (n) => /\b360\b/.test(n), ['spin', 'a full turn']],
    ['540', (n) => /\b540\b/.test(n), ['spin', 'hold a little longer']], ['720', (n) => /\b720\b/.test(n), ['spin', 'two full turns']],
    ['900', (n) => /\b900\b/.test(n), ['spin', 'big air, hold on']], ['1080', (n) => /\b1080\b/.test(n), ['spin', 'the biggest kickers']]]],
  ['FLIPS', 'fl', [
    ['Frontflip', (n) => /(^|[^e] )Frontflip/.test(n) || /^Frontflip/.test(n), ['flip', 'forward']], ['Backflip', (n) => /(^|[^e] )Backflip/.test(n) || /^Backflip/.test(n), ['flip', 'backward']],
    ['Double Front', (n) => /Double Frontflip/.test(n), ['flip', 'twice, big air']], ['Double Back', (n) => /Double Backflip/.test(n), ['flip', 'twice, big air']],
    ['Cork', (n) => /flip/.test(n) && /\b\d{3,4}\b/.test(n), ['cork', 'flip and spin together']], ['Switch Flip', (n) => /^Switch .*flip/.test(n), ['flip', 'take off riding backwards']]]],
  ['GRABS', 'gr', [
    ['Method', (n) => /\bMethod\b/.test(n), ['grab', 'no direction']], ['Nose Grab', (n) => /Nose Grab/.test(n), ['grab', 'nose: up']],
    ['Tail Grab', (n) => /Tail Grab/.test(n), ['grab', 'tail: down']], ['Melon', (n) => /\bMelon\b/.test(n), ['grab', 'left']],
    ['Indy', (n) => /\bIndy\b/.test(n), ['grab', 'right']], ['Flip + Grab', (n) => /flip/.test(n) && GRAB_NAMES.some((g) => n.includes(g)), ['grab', 'during a flip']]]],
  ['RAILS + STYLE', 'ra', [
    ['50-50', (n) => /^50-50/.test(n), ['bal', 'ride a rail straight']], ['Boardslide', (n) => /^Boardslide/.test(n), ['bal', 'jump on sideways']],
    ['Nosepress', (n) => /^Nosepress/.test(n), ['press', 'nose: up, on a rail']], ['Tailpress', (n) => /^Tailpress/.test(n), ['press', 'tail: down, on a rail']],
    ['Switch Rail', (n) => /^Switch (50-50|Boardslide|Nosepress|Tailpress)/.test(n), ['bal', 'ride on backwards']], ['Stomped', (n, e) => !!e.stomp, ['land', 'land straight, let go early']]]],
  ['RAIL MOVES', 'rm', [
    ['Nosegrind', (n) => /^(to )?(Switch )?Nosegrind/.test(n), ['swup', 'up, or Z']], ['Crooked', (n) => /^(to )?(Switch )?Crooked/.test(n), ['swup', 'down, or X']],
    ['Lipslide', (n) => /^(to )?(Switch )?Lipslide/.test(n), ['swup', 'right, or V']], ['Switch-up x3', (n, e) => /^to /.test(n) && e.mult >= 3, ['swup', 'three in one rail']],
    ['180 Hop', (n) => /^\d+ Hop/.test(n), ['rspin', 'spin a hop']], ['Transfer', (n) => /Transfer$/.test(n), ['xfer', 'rails side by side']]]],
];
const BOOKN = BOOK.reduce((a, c) => a + c[2].length, 0);
const BOOKS = {
  ev(e) {
    if (e.k !== 'trick' || e.sketchy) return;
    if (!SAVE.book) SAVE.book = {};
    const fresh = [];
    for (const [, , list] of BOOK) for (const [n, test] of list) if (!SAVE.book[n] && test(e.name, e)) { SAVE.book[n] = Date.now(); fresh.push(n); }
    if (fresh.length) { saveNow(); HUD.newTrick(fresh.join(' · ')); }
  },
  count() { return Object.keys(SAVE.book || {}).length; },
  screen() {
    const B = SAVE.book || {};
    const cols = BOOK.map(([title, cls, list]) => `<div class="bcol ${cls}"><h4 class="disp">${title}</h4>${list.map(([n, , how]) => B[n]
      ? `<div class="bk got"><b class="disp">${n}</b><small class="pix">LANDED</small><i>✓</i></div>`
      : `<div class="bk"><b class="disp">${n}</b><small class="pix">HOW: ${TEACH.ctl(how[0])} ${how[1].toUpperCase()}</small></div>`).join('')}</div>`).join('');
    return `<div class="bhead"><div class="logo disp" style="font-size:54px">Trick <b>book</b></div><div class="bcount pix">${this.count()} / ${BOOKN} LANDED</div></div>
      <div class="bgrid">${cols}</div>
      <div class="tag pix" style="font-size:11px;margin:10px 0">LOCKED TRICKS SAY HOW TO DO THEM. LANDING A NEW ONE SHOWS NEW! UNDER THE CALLOUT.</div>`;
  },
};
