// ==== 90_main.js ====
// Input, the game states and the frame loop.
const KEYS = {};
const KMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyJ: 'grab', KeyK: 'boost', ShiftLeft: 'boost', ShiftRight: 'boost',
  // direct grabs (v0.36.0): Z nose, X tail, C melon, V indy. X used to grab and C to boost.
  KeyZ: 'g1', KeyX: 'g2', KeyC: 'g3', KeyV: 'g4',
};
const TOUCH = { left: false, right: false, jump: false, grab: false, boost: false, used: false };

function readInput() {
  const k = (n) => Object.keys(KMAP).some((c) => KMAP[c] === n && KEYS[c]);
  const inp = { steer: (k('right') ? 1 : 0) - (k('left') ? 1 : 0), up: k('up'), down: k('down'), jump: k('jump'), grab: k('grab'), boost: k('boost'), gk: k('g1') ? 1 : k('g2') ? 2 : k('g3') ? 3 : k('g4') ? 4 : 0 };
  // keys: ease straight when no arrow is held (84_keys.js); a pad or thumbs below set their own steer
  if (INPUT.mode === 'key' && GAME.G) inp.steer = keySteer(inp.steer, GAME.G.run.rider, GAME.G.C, inp.down);
  // gamepad: polled once a frame by padPoll (87_pad.js); pause and rewind are handled there
  const g = PAD.inp;
  if (g) {
    if (g.steer) inp.steer = g.steer;
    inp.up = inp.up || g.up; inp.down = inp.down || g.down; inp.jump = inp.jump || g.jump; inp.grab = inp.grab || g.grab; inp.boost = inp.boost || g.boost;
    // a pad tucks on its own on the snow unless you carve hard or brake (Matt 2026-12-14: stick up never happened while
    // steering; his play logs showed 2-5% tuck, worth 8-22 s a run). Touch does the same (85_touch.js)
    const r = GAME.G && GAME.G.run.rider;
    if (PAD.active && r && !r.air && !r.rail && !inp.down && Math.abs(inp.steer) < PADCFG.TUCK) inp.up = true;
  }
  if (TOUCH.used) {
    const r = GAME.G && GAME.G.run.rider;
    if (touchClassic()) {
      if (TOUCH.left || TOUCH.right) inp.steer = (TOUCH.right ? 1 : 0) - (TOUCH.left ? 1 : 0);
      inp.jump = inp.jump || TOUCH.jump; inp.grab = inp.grab || TOUCH.grab; inp.boost = inp.boost || TOUCH.boost;
      // phones tuck on their own when you are not steering
      if (r && !r.air && !inp.steer) inp.up = true;
    } else if (ezOn()) {
      // slider and buttons (86_easytouch.js). Its rail balance and auto-tuck step back while a pad or keys are in hand
      if (INPUT.mode === 'touch') {
        const g = ezTouchRead(r);
        inp.steer = g.steer; inp.up = g.up; inp.down = g.down; inp.jump = g.jump; inp.boost = g.boost; inp.gk = g.gk;
      }
    } else {
      // two-thumb gestures (85_touch.js); keys and pad still work alongside
      const g = touchRead(r);
      if (g.any) inp.steer = g.steer;
      inp.up = inp.up || g.up; inp.down = inp.down || g.down; inp.jump = inp.jump || g.jump; inp.grab = inp.grab || g.grab; inp.boost = inp.boost || g.boost;
    }
  }
  return inp;
}

const GAME = {
  G: null, ci: 0, state: 'menu', acc: 0, last: 0, pars: {}, finishT: 0, stats: null,
  par(i) {
    if (this.pars[i]) return this.pars[i];
    // bot times with the scenery in (the props they steer round cost them time too, as they do you): ridden on a worker
    // at boot and kept between loads (53_pars.js), or here and now if they aren't ready
    const [c0, p0] = parTimes(i), clean = c0 || 120, pro = p0 || clean;
    const r1 = (v) => Math.round(v * 10) / 10;
    // Tuned against test/human.js (docs/medals.md). The pro bot's time is the fourth tier, Pro: the machine's line.
    // Gold, a good rider's best runs (on Couloir a nearly clean one); silver, a decent rider's best, an average
    // rider's typical run; bronze, a finish with a fair few bails. The old gold (pro + 4%) was out of reach.
    const line = r1(Math.min(pro, clean)), gold = r1(line * 1.15), silver = r1(line * 1.4), bronze = r1(line * 1.75);
    return (this.pars[i] = [0, bronze, silver, gold, line]);
  },
  _courses: {},
  course(i) {
    if (!this._courses[i]) { const C = buildCourse(COURSES[i]); this._courses[i] = { C, W: null }; }
    return this._courses[i];
  },
  world(i) { const c = this.course(i); if (!c.W) c.W = buildWorld(c.C); return c.W; },
  built(i) { const c = this._courses[i]; return !!(c && c.W && !c.busy); },
  // Build course i a slice at a time, so the page keeps drawing and answering. prog(0..1) as it goes, done() at the end.
  // Laying the course out and placing its scenery is one block; most of the time is baking its models at every angle
  // (bakeSteps, vendor/10_stack.js), and that is what gets cut up.
  *building(i) {
    if (this.built(i)) return;
    yield 0;
    const c = this.course(i); yield 0.03;
    c.busy = true; BAKE_LATER = [];
    let q; try { this.world(i); } finally { q = BAKE_LATER; BAKE_LATER = null; }
    const cost = ([m, N]) => 2000 + N * m.n * m.sw * m.sh; let all = 0, at = 0; for (const e of q) all += cost(e);
    for (const e of q) { yield 0.08 + 0.92 * at / all; for (const u of bakeSteps(e[0], e[1])) yield 0.08 + 0.92 * (at + cost(e) * u) / all; at += cost(e); }
    c.busy = false;
  },
  load(i, prog, done) {
    const job = this.building(i), turn = MTN.here ? 20 : 30, ch = new MessageChannel(); // ms at a time
    const wait = () => { if (MTN.here && document.visibilityState !== 'hidden') requestAnimationFrame(() => ch.port2.postMessage(0)); else ch.port2.postMessage(0); };
    ch.port1.onmessage = () => {
      const t0 = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t0 < turn);
      if (r.done) { ch.port1.close(); done(); } else { prog(r.value); wait(); }
    };
    wait();
  },
  // into the run. first: draw a frame before the menu goes, so what the start shows is baked
  begin(i, first) {
    this.start(i, false); if (first) renderFrame(this.G, 0);
    this.state = 'race'; MENU.hide(); auMusic(true);
    const f = this.onBegin; this.onBegin = null; if (f) f();
  },
  start(i, attract) {
    this.ci = i; TITLE.hide();
    const C = this.course(i).C, W = this.world(i);
    // knocked-over props stand back up for a new run
    for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE;
    W.knocked.length = 0;
    const view = C.def.view || 1; if (V.view !== view) { V.view = view; fitView(); } // a course can pull the camera back
    const old = this.G;
    if (old && PLOG.run) PLOG.end(old, 'quit'); // a run left for the menu or restarted: keep what was ridden
    const G = this.G = { C, W, run: makeRun(C, W), chunks: old && old.C === C ? old.chunks : new Map(), time: 0, attract: !!attract, mem: {}, rx: 0, ry: 0, rz: 0, rgz: 0, ra: 0, rflip: 0, ghostPos: null };
    if (old && old.C !== C) for (const ch of old.chunks.values()) ch.cv.width = 0;
    // Race: five rivals on a grid with you (the attract demo races them too); Time trial: the ghost
    const race = attract || SAVE.set.mode !== 'trial';
    if (race) { raceStart(G, (Math.random() * 1e9) >>> 0); G.run = makeRun(C, W, { grid: RACE_GRID[0] }); }
    PLOG.start(G); // the play log (88_playlog.js, #log): off unless asked for
    G.ghost = !attract && !race && SAVE.set.ghost ? loadGhost(C.def.id) : null;
    HOMEWARD.short(G);
    P.n = 0;
    this.stats = { bails: 0, biggest: '', biggestPts: 0, grind: 0, grindT0: null, air: 0, combo: 0 };
    interp(G, 1);
    cam.ang = C.a[G.run.rider.i]; updateCam(G, 0, true);
    stuckShow(false);
    if (!attract) { HUD.setCourse(G); if (race) HUD.call('RACE', G.rivals.length + ' RIVALS', 0, false, 3.4); else HUD.targets(this.par(i)); HUD.show(true); TOUCH_EL.classList.toggle('hide', !TOUCH.used); touchReset(); if (TOUCH.used) touchRun(); }
    this.acc = 0;
  },
  go(where, arg) {
    if (where === 'fs') { if (!FS.ok()) return FS.help(); FS.toggle(); setTimeout(() => { if (MENU.screen === 'title') MENU.title(); else if (MENU.screen === 'pause') MENU.pause(); }, 250); return; }
    if (where === 'play') { TITLE.drop(() => this.go('courses', 'drop')); return; } // Kiko jumps; the clouds hide the change
    if (where === 'race') {
      // the ride down the mountain is the loading screen: from the level select, on to another run from the results, or
      // any time a course still has to be built. Retry and Restart start at once.
      const onto = this.state === 'results' && +arg !== this.ci;
      if (MTN.can(+arg) && (MENU.screen === 'courses' || MENU.screen === 'ride' || MENU.screen === 'home' || onto || !this.built(+arg))) { MTN.ride(+arg, onto ? this.ci : +arg); return; }
      if (this.built(+arg)) { this.begin(+arg); return; }
      // a lab course has no place on the mountain: a plain count
      const word = (p) => `Waxing <b>boards</b> ${Math.round(p * 100)}%`;
      MENU.set(`<div class="logo disp" id="waxing" style="font-size:44px">${word(0)}</div>`, 'loading');
      this.load(+arg, (p) => { const e = $('waxing'); if (e) e.innerHTML = word(p); }, () => this.begin(+arg, true)); return; }
    if (where === 'resume') { this.state = 'race'; MENU.hide(); return; }
    if (where === 'rewind') { this.state = 'race'; MENU.hide(); this.rewind(); return; }
    if (where === 'again') { this.begin(this.ci, true); return; }
    if (where === 'standings') { MENU.results(HOMEWARD.res, true); return; }
    if (where === 'homeward') { HOMEWARD.panel(); return; }
    if (where === 'records') { MENU.records(arg); return; }
    if (where === 'book') { MENU.book(); return; }
    if (where === 'relearn') { LESSON.reset(); MENU.settings(); return; }
    if (where === 'mode') { SAVE.set.mode = arg; saveNow(); MENU.courses('mode'); return; }
    if (where === 'back') { if (this.state === 'paused') return MENU.pause(); return MENU.title(); }
    if (where === 'title' || where === 'courses' || where === 'help' || where === 'settings') {
      if (where === 'courses' || where === 'title') this.toMenu();
      MENU[where](arg);
    }
  },
  // out of a run and into the menus, which have their own backdrop (menuFrame): the run behind stops
  toMenu() {
    if (this.state === 'menu') return;
    if (this.G && PLOG.run) PLOG.end(this.G, 'quit');
    this.state = 'menu'; HUD.show(false); TOUCH_EL.classList.add('hide');
  },
  // back to the last spot you were cleanly on the run (the off-course respawn, on demand):
  // pause menu, Q / Backspace, the pad's View/Select, and the touch ↺ that shows when you're stuck
  rewind() {
    const G = this.G, r = G && G.run.rider;
    if (this.state !== 'race' || !G || G.attract || !G.run.live || r.bail > 0) return false;
    bail(r, 'REWIND', true); return true;
  },
  togglePause() {
    if (this.state === 'race') { this.state = 'paused'; touchReset(); MENU.pause(); }
    else if (this.state === 'paused' && MENU.screen === 'pause') this.go('resume');
  },
  finish() {
    const G = this.G, r = G.run.rider, C = G.C, id = C.def.id, time = G.run.time;
    const b = SAVE.best[id] || {};
    const pb = b.t == null || time < b.t, pbScore = !b.score || r.score > b.score;
    if (pb) { b.t = time; b.splits = G.run.splits.slice(); saveGhost(id, G.run.ghostRec); }
    if (pbScore) b.score = r.score;
    SAVE.best[id] = b; saveNow();
    this.state = 'results'; HUD.show(false); TOUCH_EL.classList.add('hide');
    let order = G.rivals ? raceOrder(G).map(e => Object.assign(e, { eta: raceEta(e, C), score: raceScoreEta(e, C) })) : null;
    let place = 0;
    // race place by finish time (riders still out by their pace so far), then the place by race + style points
    if (order) { order.sort((a, b) => (a.done ? a.t : a.eta) - (b.done ? b.t : b.eta)); order = raceStandings(order); place = order.findIndex(e => e.you) + 1; if (!b.place || place < b.place) b.place = place; }
    PLOG.end(G, 'finish', { place, bails: this.stats.bails, score: r.score });
    const st = this.stats;
    const rec = recordRun(C, { time, splits: G.run.splits, mode: order ? 'race' : 'trial', place, bails: st.bails, score: r.score,
      trick: st.biggest ? { name: st.biggest, pts: st.biggestPts } : null, grind: st.grind, air: st.air, combo: st.combo });
    const lost = rec.lost ? { name: sectionNames(C)[rec.lost.k] || 'section ' + (rec.lost.k + 1), d: rec.lost.d } : null;
    HOMEWARD.go(G, { ci: this.ci, time, score: r.score, pb, pbScore: pbScore && r.score > 0, bails: st.bails, biggest: st.biggest, grind: st.grind, order, lost });
  },
};

// interpolated rider pose for drawing
function interp(G, a) {
  const r = G.run.rider;
  G.rx = lerp(r.px, r.x, a); G.ry = lerp(r.py, r.y, a); G.rz = lerp(r.pz, r.z, a);
  G.ra = r.pa + angDiff(r.a, r.pa) * a; G.rflip = r.flip;
  G.rgz = r.air || r.rail ? groundAt(G.C, G.rx, G.ry, r.i, r.kicks).z : G.rz;
  G.af = a; // rivals are drawn at the same in-between point
}
function ghostAt(G) {
  const g = G.ghost; if (!g || !G.run.live && !G.run.done) return null;
  const f = Math.max(0, G.run.t) / (4 * DT), i = Math.floor(f), t = f - i, n = g.length / 6;
  if (i >= n - 1) return null;
  const A = i * 6, B = A + 6;
  const x = lerp(g[A], g[B], t), y = lerp(g[A + 1], g[B + 1], t), z = lerp(g[A + 3], g[B + 3], t);
  const a = g[A + 2] / 100 + angDiff(g[B + 2] / 100, g[A + 2] / 100) * t, st = g[A + 4];
  // gz: the snow under the ghost, so raised terrain does not read as air
  const q = locateAny(G.C, x, y), gz = q.i >= 0 ? terrainSL(G.C, q.s, q.lat) : 0;
  return { x, y, z, gz, a, flip: g[A + 5] / 100, pose: ['ride', 'air', 'grab0', 'grind', 'bail'][st] || 'ride', s: q.i >= 0 ? q.s : 0 };
}

// What the announcer says about a landed trick (e from addTrick). Each line names what the callout shows:
// rail lines for rails, spin and flip lines for those, big-air for an air with no trick, praise by points.
const RAIL_TRICK = /50-50|Boardslide|press/;
function trickLine(e) {
  const n = e.name, rail = RAIL_TRICK.test(n);
  if (e.sketchy) return Math.random() < 0.5 ? 'sketchy' : null;
  if (rail) {
    if (/press/.test(n) || e.pts < 500 || Math.random() < 0.4) return null;
    return /Boardslide/.test(n) ? 'railslide' : 'grind';
  }
  if (/^Switch/.test(n) && e.pts >= 800) return 'switch';
  if (/Big Air/.test(n)) return 'bigair';
  if (e.pts >= 1400) return pickOne(/flip/i.test(n) ? ['huge', 'massive', 'unreal', 'insane', 'stomped'] : /\b(720|900|1080|1260|1440)\b/.test(n) ? ['spin', 'huge', 'unreal', 'stomped'] : ['huge', 'massive', 'stomped', 'clean']);
  if (/\b(720|900|1080)\b/.test(n) && Math.random() < 0.5) return 'spin';
  if (e.pts >= 500 && Math.random() < 0.35) return pickOne(['nice', 'smooth', 'clean']);
  return null;
}

// rival tricks (raceStep collects them): a stomp ring in their colour from under those on screen. The names that
// followed them, and the trick names over those, went in v0.62.0 (Matt: "Don't really add").
function rivalShow(G) {
  for (const q of G.rvShow) {
    if (G.attract || !q.v.onScr) continue;
    if (q.stomp) shockStart(G, q.pts, q.k);
  }
  G.rvShow.length = 0;
}

function handleEvents(G) {
  const r = G.run.rider, ev = r.events, play = !G.attract;
  for (const e of ev) {
    if (!play) { if (e.k === 'land') burst(r.x, r.y, r.z, e.hard ? 10 : 5, 70); continue; }
    LESSON.ev(e); BOOKS.ev(e); // trick teaching (82_teach.js)
    switch (e.k) {
      case 'go': HOMEWARD.clock(G); SFX.count(true); say('go', true); break;
      case 'jump': haptic('pop'); SFX.jump(e.big); burst(r.x, r.y, r.z, 4, 40); if (e.big && e.tag === 'pop') HUD.send(); if (e.big && (e.tag === 'pop' || e.tag === '') && Math.random() < 0.25) say('flip'); break;
      case 'bounce': SFX.jump(true); if (e.blade) say('groomer', true); else if (Math.random() < 0.5) say('bounce'); burst(r.x, r.y, r.z, 8, 60); break;
      case 'scrape': haptic('land'); SFX.knock(); cam.shake = Math.max(cam.shake, 0.35); burst(r.x, r.y, r.z, 6, 60); break;
      case 'land':
        haptic(e.hard ? 'hard' : 'land'); SFX.land(e.hard, e.sketchy); burst(r.x, r.y, r.z, e.hard ? 12 : 6, e.hard ? 90 : 60);
        if (e.hard) cam.shake = Math.max(cam.shake, 0.6);
        // landing weight (feel pass): every landing punches the camera down (bigger with air time), squashes the rider,
        // and a stomp or a big landing gets a short shake (Matt: no freeze-frame)
        if (FXLEVEL.v > 0) { cam.punch = Math.max(cam.punch || 0, Math.min(7, 1.5 + r.airT * 3.5) * FXLEVEL.v); cam.squash = 1; }
        if (e.stomp || e.hard) cam.shake = Math.max(cam.shake, e.stomp ? 0.42 : 0.5); // a short, subtle shake instead of a freeze
        if (e.sketchy && !hudQuiet()) HUD.msg('SKETCHY', 0.9);
        if (r.airT > GAME.stats.air) GAME.stats.air = r.airT;
        break;
      case 'trick': {
        if (!e.sketchy) haptic('trick'); SFX.trick(e.mult);
        if (e.stomp) { const tier = e.pts >= 2500 ? 3 : e.pts >= 1000 ? 2 : 1; shockStart(G, e.pts); SFX.stomp(tier); haptic(tier > 1 ? 'hard' : 'land'); HUD.stomp(); }
        HUD.trick(e.name, '+' + e.pts.toLocaleString() + (e.stomp && hudQuiet() ? ' STOMPED' : ''), e.mult > 1 ? 'COMBO x' + e.mult : '', false);
        if (e.pts > GAME.stats.biggestPts) { GAME.stats.biggestPts = e.pts; GAME.stats.biggest = e.name; }
        say(trickLine(e));
        break;
      }
      case 'bank': if (e.mult > GAME.stats.combo) GAME.stats.combo = e.mult; SFX.bank(); HUD.bank(e.pts, e.mult); if (e.pts >= 5000) say('combo'); else if (e.pts >= 2000) say('banked'); break;
      // a bail that loses a combo emits lost then bail in the same step: one callout and one line for both
      case 'lost': G.lostPts = e.pts; break;
      case 'bail': {
        haptic('bail'); SFX.bail(); GAME.stats.bails++;
        if (e.msg === 'CREVASSE') {
          // the camera beat: a short thump, not the full crash shake, and snow pouring in after you
          cam.shake = 0.45;
          for (let k = 0; k < 14; k++) { const a = Math.random() * TAU, v = 30 + Math.random() * 50; spawnP(1, r.x + Math.cos(a) * 8, r.y + Math.sin(a) * 8, r.tz + 2, -Math.cos(a) * v * 0.3, -Math.sin(a) * v * 0.3, 20 + Math.random() * 30, 0.9, 2, 0, '#eef4ff', r.tz - 60); }
          burst(r.x, r.y, r.tz, 8, 60);
        } else { cam.shake = 1; burst(r.x, r.y, r.tz, 16, 110); }
        const lost = G.lostPts || 0; G.lostPts = 0;
        if (e.msg === 'BAIL') HUD.trick('BAIL', lost ? 'COMBO LOST -' + lost.toLocaleString() : '', '', true);
        else HUD.msg(e.msg, 1.2);
        if (e.msg === 'REWIND') break;
        // each callout has its own line; a plain BAIL (a landing or a rail) keeps "Ooh, bail!"
        const BAIL_LINE = { 'OFF COURSE': 'offcourse', CREVASSE: 'crevasse', WIPEOUT: 'wipeout', SMACKED: 'smacked' };
        if (lost >= 1000) say('lost', true);
        else if (BAIL_LINE[e.msg]) say(BAIL_LINE[e.msg], true);
        else if (Math.random() < 0.6) say('bail', true);
        break;
      }
      case 'hop': SFX.jump(false); haptic('pop'); burst(r.x, r.y, r.z, 3, 30); break;
      case 'hopland': SFX.grindOn((r.rail || {}).mat); break;
      case 'switchup': haptic('trick'); burst(r.x, r.y, r.z, 4, 50); break;
      case 'railtok': { const it = (G.C.F.rail[e.q] || {}).items[e.j]; if (it && it.oi != null) G.W.ofl[it.oi] |= OB_GONE; SFX.bank(); burst(r.x, r.y, r.z + 6, 8, 70); break; }
      case 'recover': if (e.respawn && e.why !== 'REWIND' && Math.random() < 0.5) say('recover', false, 1500); break;
      case 'grind': {
        const st = GAME.stats;
        if (e.on) {
          SFX.grindOn((G.C.F.rail[e.q] || {}).mat); if (!e.xfer) st.grindT0 = G.run.t;
          const q = G.C.F.rail[e.q]; if (q && q.items) for (const it of q.items) if (it.oi != null) G.W.ofl[it.oi] &= ~OB_GONE; // tokens back for this ride
        }
        else if (st.grindT0 != null) { st.grind = Math.max(st.grind, G.run.t - st.grindT0); st.grindT0 = null; }
        break;
      }
      case 'knock': SFX.knock(); break;
      case 'bump': SFX.knock(); haptic('land'); break;
      case 'secret': SFX.gate(); say('secret', true); HUD.trick('SECRET LINE', '+' + e.pts.toLocaleString(), '', false); break;
      case 'gap': SFX.gate(); HUD.trick('CORNER CUT', '+' + e.pts.toLocaleString(), '', false); break;
      case 'split': {
        SFX.gate();
        const best = SAVE.best[G.C.def.id];
        const bs = best && best.splits && best.splits[e.idx - 1];
        HUD.split(bs != null ? e.t - bs : null);
        if (bs != null) say(e.t < bs ? 'faster' : 'slower', false, 2500);
        break;
      }
      case 'finish': SFX.finish(); HUD.msg('FINISH', 2); say('finish', true); GAME.finishT = 1.6; break;
    }
  }
  ev.length = 0;
}

// ----- stuck: no headway down the run for a while (wedged between trees, nosed into a bank) -----
// After STUCK_HINT s the callout says how to rewind (and the touch ↺ shows); after STUCK_AUTO s it rewinds for you.
// Headway is the furthest point reached along the run: rocking back and forth in a tree pocket doesn't count.
const STUCK_GAIN = 50, STUCK_HINT = 2, STUCK_AUTO = 5;
function stuckHow() {
  if (PAD.active) return { html: padGlyph('rewind') + ' back to last spot' };
  if (TOUCH.used) return { text: 'tap \u21ba back to last spot' };
  return { text: 'Q \u00b7 back to last spot' };
}
function stuckShow(on) { const b = $('t-rew'); if (b) b.classList.toggle('on', on); }
function stuckStep(G) {
  const r = G.run.rider, k = G.stuck || (G.stuck = { s: r.s, t: 0, hint: false });
  const clear = () => { k.s = r.s; k.t = 0; if (k.hint) { k.hint = false; stuckShow(false); } };
  if (!G.run.live || r.bail > 0 || r.rail) return clear();
  if (r.s > k.s + STUCK_GAIN) return clear();
  if (r.air) return; // airborne you're going somewhere; don't count it either way
  k.t += DT;
  if (k.t > STUCK_HINT && !k.hint) {
    k.hint = true; stuckShow(true);
    const h = stuckHow();
    HUD.call('STUCK?', h.text || '', 0, false, STUCK_AUTO - STUCK_HINT);
    if (h.html) HUD.callP.innerHTML = h.html;
  }
  if (k.t > STUCK_AUTO) { clear(); GAME.rewind(); }
}

// how to boost, in the words of the control in hand
function boostHow() {
  if (TOUCH.used && !PAD.active) return ezOn() ? 'HOLD BOOST' : touchClassic() ? 'TAP BOOST' : 'PUSH A THUMB UP TO BOOST';
  return 'BOOST ' + $('h-hk').textContent;
}

let TOUCH_EL = null;
// Frame cap, adaptive: draw every refresh while a frame's work (sim steps + renderFrame) stays well inside a 120 Hz
// refresh (8.3 ms), and fall back to at most ~60 a second (skip a refresh closer than 11 ms to the last drawn one) once
// it doesn't. On a 120 Hz display a frame that sometimes overruns swings between one and two sim steps (the chop
// Matt saw in v0.46.1, when Pocket Peak drew in ~11 ms on an M1 Max; ~5.4 ms since v0.47.1). 90 Hz and slower displays
// draw every refresh either way. #fps=max never caps, #fps=60 always does (dev, measuring).
const FRAME_MODE = (() => { const m = /[?#&]fps=(max|60)\b/.exec(typeof location !== 'undefined' ? location.href : ''); return m ? m[1] : 'auto'; })();
const FRAME_CAP = { work: 0, cap: FRAME_MODE === '60' };
// slow average of a frame's work; cap above 7 ms, uncap again below 5 ms (hysteresis, so it doesn't flap)
function frameWork(ms) {
  if (FRAME_MODE !== 'auto') return;
  FRAME_CAP.work = FRAME_CAP.work ? FRAME_CAP.work * 0.97 + ms * 0.03 : ms;
  if (!FRAME_CAP.cap && FRAME_CAP.work > 7) FRAME_CAP.cap = true;
  else if (FRAME_CAP.cap && FRAME_CAP.work < 5) FRAME_CAP.cap = false;
}
// The menus' frame: no course is built or drawn behind them (until v0.67.0 a bot rode First Tracks there, so the game
// built that course before it could show its title). The start screen and the level select draw themselves.
const menuShowing = () => GAME.state === 'menu' && !!MENU.screen;
function menuFrame(dt) {
  padPoll(dt);
  if (typeof TITLE !== 'undefined') TITLE.tick(dt);
  if (GAME.G) auRider(GAME.G.run.rider, false, GAME.G.rgz);
  auTick(); sayTick();
}
function frame(now) {
  requestAnimationFrame(frame);
  if (FRAME_CAP.cap && GAME.drawn && now - GAME.drawn < 11) return;
  GAME.drawn = now;
  const w0 = performance.now();
  const dt = clamp((now - (GAME.last || now)) / 1000, 0, 0.1); GAME.last = now;
  if (menuShowing()) { menuFrame(dt); return; }
  const G = GAME.G; if (!G) return;
  padPoll(dt);
  const running = GAME.state === 'race' || GAME.state === 'results' || GAME.state === 'menu';
  if (running) {
    GAME.acc += dt;
    const live = GAME.state === 'race';
    let steps = 0;
    while (GAME.acc >= DT && steps < 24) {
      const prevCount = Math.floor(G.run.t);
      const wasBoost = G.run.rider.boosting;
      const inp = G.attract ? botInput(G.C, G.run.rider, 'pro', G.mem) : live ? readInput() : { steer: 0, up: false, down: true, jump: false, grab: false, boost: false };
      stepRun(G.run, inp);
      if (live && !G.attract) stuckStep(G);
      if (G.rivals) raceStep(G);
      if (live && !G.run.live && !G.run.done && Math.floor(G.run.t) !== prevCount && G.run.t < 0) { SFX.count(false); say([, 'one', 'two', 'three'][-Math.floor(G.run.t)], true); }
      if (live && !wasBoost && G.run.rider.boosting) { SFX.boost(); haptic('boost'); if (G.hypeFull) say('boost'); }
      // the hype bar fills (the HUD lights it at 0.98): say so once per fill
      if (live) { const h = G.run.rider.hype; if (h > 0.98 && !G.hypeFull) { G.hypeFull = true; say('hypemax', false, 1500); } else if (h < 0.5) G.hypeFull = false; }
      // a full bar sitting unspent: every trick now is wasted fuel. Nudge, at most every 10 s (tricks fill hype, boost wins)
      if (live && G.run.live && !G.attract) {
        const r = G.run.rider;
        G.hypeIdle = r.hype > 0.98 && !r.boosting && !r.air && !r.rail ? (G.hypeIdle || 0) + DT : 0;
        G.nudgeT = Math.max(0, (G.nudgeT || 0) - DT);
        if (G.hypeIdle > 2 && !G.nudgeT && HUD.callT <= 0) { G.nudgeT = 10; HUD.call('FULL HYPE', boostHow(), 0, false, 1.8); }
      }
      if (PLOG.run) PLOG.step(G, inp);
      handleEvents(G);
      if (G.rvShow && G.rvShow.length) rivalShow(G);
      GAME.acc -= DT; steps++;
    }
    if (steps >= 24) GAME.acc = 0;
    G.time += dt;
    // attract mode: loop the demo run
    if (G.attract && (G.run.done || G.run.t > 200)) { GAME.start(GAME.ci, true); }
    if (GAME.state === 'race' && G.run.done) { GAME.finishT -= dt; HOMEWARD.near(G); if (GAME.finishT <= 0 && (speedOf(G.run.rider) < 60 || GAME.finishT < -1.6)) GAME.finish(); }
  }
  interp(G, running ? GAME.acc / DT : 1);
  G.ghostPos = ghostAt(G);
  stepParticles(dt); stepKnocked(G.W, dt); stepEmitters(G.W, G.run.rider, dt);
  if (running) riderFx(G, dt);
  updateCam(G, dt, false);
  renderFrame(G, dt);
  frameWork(performance.now() - w0);
  if (GAME.state === 'race' || GAME.state === 'paused') { HUD.update(G, dt); LESSON.update(G, dt); }
  if (TOUCH.used) TOUCH_EL.classList.toggle('hide', GAME.state !== 'race'); // off under the pause menu
  if (GAME.state === 'race' && TOUCH.used) touchDraw(dt);
  if (GAME.state === 'race' && (TOUCH.used || PAD.active)) hapticTick(G.run.rider, dt);
  auRider(G.run.rider, GAME.state === 'race' && !G.attract, G.rgz);
  auTick(); sayTick();
}

function fitView() { const r = V.cv.parentElement.getBoundingClientRect(); resizeView(Math.max(200, r.width), Math.max(200, r.height), Math.min(3, window.devicePixelRatio || 1)); }

function boot() {
  parsStart(); // medal times ridden on a worker while the title shows (53_pars.js)
  V.cv = $('cv');
  TOUCH_EL = $('touch'); touchInit(); padInit();
  HUD.init(); MENU.init(); LESSON.init(); PLOG.init();
  inputMode(matchMedia && matchMedia('(pointer: coarse)').matches ? 'touch' : 'key');
  fitView(); addEventListener('resize', fitView);
  applySettings();
  addEventListener('keydown', (e) => {
    auInit();
    if (KMAP[e.code] && GAME.state === 'race') e.preventDefault();
    if (e.repeat) return;
    KEYS[e.code] = true; inputMode('key');
    if (e.code === 'Escape' || e.code === 'KeyP') GAME.togglePause();
    if (e.code === 'KeyM') { SAVE.set.mute = !SAVE.set.mute; saveNow(); applySettings(); if (GAME.state === 'race') HUD.msg(SAVE.set.mute ? 'SOUND OFF' : 'SOUND ON', 0.8); if (MENU.screen === 'settings') MENU.settings(); }
    if ((e.code === 'KeyQ' || e.code === 'Backspace') && GAME.state === 'race') { e.preventDefault(); GAME.rewind(); }
    if (e.code === 'KeyR' && (GAME.state === 'race' || GAME.state === 'paused' || GAME.state === 'results')) GAME.go('race', GAME.ci);
  });
  addEventListener('keyup', (e) => { KEYS[e.code] = false; });
  addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; touchReset(); if (GAME.state === 'race') GAME.togglePause(); });
  // touch buttons
  const tb = { 't-l': 'left', 't-r': 'right', 't-j': 'jump', 't-g': 'grab', 't-b': 'boost' };
  for (const id in tb) {
    const el = $(id), key = tb[id];
    const on = (v) => (e) => { e.preventDefault(); TOUCH[key] = v; el.classList.toggle('on', v); };
    el.addEventListener('pointerdown', on(true)); el.addEventListener('pointerup', on(false)); el.addEventListener('pointercancel', on(false)); el.addEventListener('pointerleave', on(false));
  }
  addEventListener('touchstart', () => { auInit(); inputMode('touch'); if (!TOUCH.used) { TOUCH.used = true; padHints(); if (GAME.state === 'race') TOUCH_EL.classList.remove('hide'); } }, { passive: true });
  addEventListener('pointerdown', () => auInit());
  MTN.init(); MENU.title();
  setTimeout(() => MTN.warm(), 600); // once the start screen is up
  requestAnimationFrame(frame);
}
boot();
