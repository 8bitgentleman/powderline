// Headless check of the easy phone controls (src/86_easytouch.js): the slider's maths, what each button may do on the
// snow, in the air and on a rail, then real kickers and rails ridden through ezRead.
//   node test/easytouch.js            every course
//   node test/easytouch.js 0 3 5      only these
const fs = require('fs'), path = require('path'), vm = require('vm');
const L = require('./_load.js');
const sb = L.sandbox();
sb.WANT = process.argv.slice(2).map(Number);
vm.runInContext(L.simCode() + '\n' + fs.readFileSync(path.join(L.ROOT, 'src/86_easytouch.js'), 'utf8') + `
let n = 0, bad = 0; const ok = (name, c) => { n++; if (!c) { bad++; console.log('FAIL ' + name); } };
const th = (dx, dy) => ({ id: 1, ox: 100, oy: 100, x: 100 + dx, y: 100 + (dy || 0) });
const turn = (o) => o.steer * (o.up ? 0.55 : 1); // how hard the sim turns for this input (turnK, 50_sim.js)
const SNOW = () => ({ air: false, rail: null }), AIR = () => ({ air: true, rail: null, vz: 80, z: 40, grab: -1, airT: 0.3 });
const rd = (r, st) => ezRead(r, Object.assign({ stick: null, boost: false, jump: false, grab: false, ground: 0 }, st));
{
  let o = rd(SNOW(), {}); ok('nothing held rides straight and tucks', o.steer === 0 && o.up && !o.boost);
  o = rd(SNOW(), { stick: th(0, 0) }); ok('a resting thumb steers nothing', o.steer === 0);
  o = rd(SNOW(), { stick: th(0, -90) }); ok('a thumb slid up steers, boosts and flips nothing', o.steer === 0 && !o.boost && !o.down);
  o = rd(SNOW(), { stick: th(-60) }); ok('slide left: full lock, no tuck', o.steer === -1 && !o.up);
  o = rd(SNOW(), { stick: th(15) }); ok('a small slide turns gently', turn(o) > 0.15 && turn(o) < 0.35);
  // the slide sets the turn evenly: every px adds about the same, with no jump where the tuck ends
  let last = 0, lo = 9, hi = 0; for (let d = EZ.DEAD + 1; d <= EZ.R; d++) { const w = turn(rd(SNOW(), { stick: th(d) })); lo = Math.min(lo, w - last); hi = Math.max(hi, w - last); last = w; }
  ok('the turn builds evenly to full lock', lo > 0.01 && hi < 0.03 && last === 1);
  const t = th(200); rd(SNOW(), { stick: t }); t.x -= 75; o = rd(SNOW(), { stick: t }); ok('sliding back past the rim answers at once', o.steer < 0);
  o = rd(SNOW(), { boost: true }); ok('BOOST boosts straight', o.boost && o.steer === 0);
  o = rd(SNOW(), { jump: true, stick: th(60) }); ok('JUMP loads while steering', o.jump && o.steer === 1);
  // in the air: the slide is the arrow keys, the button grabs
  o = rd(AIR(), { boost: true }); ok('BOOST does nothing in the air', !o.boost && !o.up && !o.down && !o.steer && !o.gk);
  o = rd(AIR(), { stick: th(0, 0) }); ok('a resting thumb does no trick', !o.steer && !o.up && !o.down);
  o = rd(AIR(), { stick: th(-50, 10) }); ok('a slide left alone spins left', o.steer === -1 && !o.up && !o.down && !o.gk);
  o = rd(AIR(), { stick: th(5, -50) }); ok('a slide up alone flips', o.up && !o.steer);
  o = rd(AIR(), { stick: th(5, 50) }); ok('a slide down alone backflips', o.down && !o.steer);
  o = rd(AIR(), { stick: th(45, -45) }); ok('a diagonal corks', o.up && o.steer === 1);
  o = rd(AIR(), { grab: true }); ok('GRAB alone grabs', o.gk === 4 && !o.steer);
  o = rd(AIR(), { grab: true, stick: th(50) }); ok('GRAB and a slide do both', o.gk === 4 && o.steer === 1);
  const low = AIR(); low.vz = -80; low.z = 10; o = rd(low, { grab: true, stick: th(50) }); ok('no trick starts too late to land', !o.steer && !o.gk);
  // what was held at take-off waits, then counts without letting go
  const off = (stick, st, airT) => { const r = SNOW(); rd(r, { stick }); Object.assign(r, AIR(), { airT }); return [r, rd(r, Object.assign({ stick }, st))]; };
  ok('steering off a lip is no spin', !off(th(50), {}, 0.1)[1].steer);
  ok('still held, it spins without letting go', off(th(50), {}, 0.35)[1].steer === 1);
  ok('JUMP let go a little late is no grab', !off(null, { jump: true }, 0.1)[1].gk);
  ok('JUMP still held grabs without letting go, and does not jump', off(null, { jump: true }, 0.35)[1].gk === 4 && !off(null, { jump: true }, 0.35)[1].jump);
  { const s = th(50), [r] = off(s, {}, 0.1); s.x = 40; o = rd(r, { stick: s }); ok('a new slide the other way spins at once', o.steer === -1); }
  { const s = th(0, 40); o = off(s, {}, 0.35)[1]; ok('a thumb resting low at take-off is no flip', !o.down); }
  // touchdown with the spin still held: steering eases in, a slide let go and made again steers at once
  { const s = th(60), r = AIR(); rd(r, { stick: s }); Object.assign(r, SNOW()); o = rd(r, { stick: s }); ok('a spin held into the snow does not carve at once', o.steer < 0.1);
    for (let i = 0; i < 60; i++) o = rd(r, { stick: s }); ok('and steers fully soon after', o.steer === 1); }
  { const s = th(60), r = AIR(); rd(r, { stick: s }); Object.assign(r, SNOW()); s.x = 30; o = rd(r, { stick: s }); ok('steering the other way after a spin answers at once', o.steer < -0.5); }
}
const N = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
function put(C, s, lat, v) { const run = makeRun(C, null), r = run.rider, P = trackPoint(C, s, lat), i = Math.round(s / STEP); run.live = true; run.t = 1; r.x = r.px = P.x; r.y = r.py = P.y; r.i = i; r.a = r.pa = C.a[i]; r.vx = Math.cos(r.a) * v; r.vy = Math.sin(r.a) * v; r.speed = v; r.tz = r.z = r.pz = groundAt(C, P.x, P.y, i, []).z; r.hype = 1; return run; }
// what a held control does over every kicker: [slide on the snow, slide in the air, buttons on the snow, buttons in the air]
const B = { boost: true }, J = { jump: true }, G = { grab: true };
const HOLD = {
  'BOOST held': [null, null, B, B], 'JUMP held (grabs)': [null, null, J, J],
  'steering, never let go': [th(60), th(60), {}, {}], 'BOOST, steering, held': [th(60), th(60), B, B], 'all held': [th(60), th(60), { boost: true, jump: true }, { boost: true, jump: true }],
  'spin': [null, th(60), {}, {}], 'frontflip': [null, th(0, -60), {}, {}], 'backflip': [null, th(0, 60), {}, {}], 'cork': [null, th(50, -50), {}, {}],
  'BOOST and frontflip': [null, th(0, -60), B, B], 'grab': [null, null, {}, G], 'spin and grab': [null, th(60), {}, G],
};
const tot = {}; let rides = 0, falls = 0;
for (let c = 0; c < COURSES.length; c++) {
  if (WANT.length && !WANT.includes(c)) continue;
  const C = buildCourse(COURSES[c]);
  for (const k in HOLD) for (const q of C.F.kick) {
    if (q.gap || q.s < C.startS + 300) continue;
    const run = put(C, q.s - 110, q.lat, 350), r = run.rider, H = HOLD[k], T = tot[k] || (tot[k] = { n: 0, bail: 0, sketchy: 0, trick: 0 });
    let air = false; const ev = [];
    for (let j = 0; j < 700; j++) {
      const st = Object.assign({ ground: r.air ? terrainAt(C, r.x, r.y) : 0, stick: null, boost: false, jump: false, grab: false }, r.air ? H[3] : H[2]);
      // steering starts 30 u before the lip, so it still leaves the ramp
      if (r.air) { if (H[1]) st.stick = Object.assign({}, H[1]); } else if (H[0] && r.s > q.s - 30) st.stick = Object.assign({}, H[0]);
      if (r.air) air = true;
      stepRider(C, null, r, Object.assign({}, N, ezRead(r, st)), run); run.step++;
      for (const e of r.events) ev.push(e); r.events.length = 0;
      if (r.bail > 0 || (air && !r.air)) break;
    }
    if (!air) continue;
    T.n++; if (r.bail > 0) T.bail++; if (ev.some((e) => e.k === 'land' && e.sketchy)) T.sketchy++; if (ev.some((e) => e.k === 'trick' && !/^(Switch )?(Big )?Air$/.test(e.name))) T.trick++;
  }
  for (const q of C.F.rail) { // hands off, every rail long enough to fall from
    if (q.L < 300) continue;
    const R = railAt(q, 4), run = put(C, clamp(q.s0 != null ? q.s0 : locateAny(C, R.x, R.y).s, C.startS + 10, C.finishS), 0, 350), r = run.rider;
    r.x = r.px = R.x; r.y = r.py = R.y; r.vx = R.tx * 350; r.vy = R.ty * 350; startGrind(C, r, q, 4, 0, 350, R);
    rides++;
    for (let j = 0; j < 4000 && r.rail; j++) { stepRider(C, null, r, Object.assign({}, N, ezRead(r, { stick: null, boost: false, jump: false, grab: false, ground: 0 })), run); run.step++; if (r.events.some((e) => e.why === 'rail-balance')) falls++; r.events.length = 0; }
  }
}
for (const k in tot) { const T = tot[k]; console.log(k.padEnd(26), T.n + ' kickers', T.bail + ' bails', T.sketchy + ' sketchy', T.trick + ' tricks'); ok(k + ' bails under 10%', T.bail <= T.n * 0.1); }
console.log('rails hands off: ' + rides + ' ridden, ' + falls + ' lost balance'); ok('balance is kept', falls <= rides * 0.02);
console.log('easy touch: ' + (n - bad) + ' of ' + n + ' checks passed'); this.EXIT = bad;
`, sb);
process.exit(sb.EXIT ? 1 : 0);
