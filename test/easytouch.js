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
const SNOW = () => ({ air: false, rail: null }), AIR = () => ({ air: true, rail: null, vz: 80, z: 40, grab: -1, airT: 0.3 });
const rd = (r, st) => ezRead(r, Object.assign({ stick: null, boost: false, jump: false, trick: false, ground: 0 }, st));
{
  let o = rd(SNOW(), {}); ok('nothing held rides straight and tucks', o.steer === 0 && o.up && !o.boost);
  o = rd(SNOW(), { stick: th(0, 0) }); ok('a resting thumb steers nothing', o.steer === 0);
  o = rd(SNOW(), { stick: th(0, -90) }); ok('a thumb slid up steers, boosts and flips nothing', o.steer === 0 && !o.boost && !o.down);
  o = rd(SNOW(), { stick: th(-60) }); ok('slide left: full lock, no tuck', o.steer === -1 && !o.up);
  o = rd(SNOW(), { stick: th(15) }); ok('a small slide steers gently', o.steer > 0.05 && o.steer < 0.25);
  const t = th(200); rd(SNOW(), { stick: t }); t.x -= 60; o = rd(SNOW(), { stick: t }); ok('sliding back past the rim answers at once', o.steer < 0);
  o = rd(SNOW(), { boost: true }); ok('BOOST boosts straight', o.boost && o.steer === 0);
  o = rd(SNOW(), { jump: true, stick: th(60) }); ok('JUMP loads while steering', o.jump && o.steer === 1);
  o = rd(AIR(), { boost: true, stick: th(60, -60) }); ok('in the air BOOST and the slider do nothing', !o.boost && !o.up && !o.down && !o.steer && !o.gk);
  o = rd(AIR(), { jump: true }); ok('a JUMP held into the air does nothing', !o.jump && !o.gk);
  o = rd(AIR(), { trick: true }); ok('TRICK alone grabs', o.gk === 4 && !o.steer);
  o = rd(AIR(), { trick: true, stick: th(-50, 10) }); ok('TRICK and a slide left spins left', o.steer === -1 && !o.up && !o.gk);
  o = rd(AIR(), { trick: true, stick: th(5, -50) }); ok('TRICK and a slide up flips', o.up && !o.steer);
  o = rd(AIR(), { trick: true, stick: th(5, 50) }); ok('TRICK and a slide down backflips', o.down);
  const g = AIR(); g.grab = 4; o = rd(g, { trick: true, stick: th(50) }); ok('sliding in a grab spins and keeps it', o.steer === 1 && o.gk === 4);
  const low = AIR(); low.vz = -80; low.z = 10; o = rd(low, { trick: true, stick: th(50) }); ok('no trick starts too late to land', !o.steer);
  const s = th(0, 40), r = SNOW(); rd(r, { stick: s }); Object.assign(r, AIR()); o = rd(r, { trick: true, stick: s }); ok('a thumb resting low at take-off is no flip', !o.down && o.gk === 4);
}
const N = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
function put(C, s, lat, v) { const run = makeRun(C, null), r = run.rider, P = trackPoint(C, s, lat), i = Math.round(s / STEP); run.live = true; run.t = 1; r.x = r.px = P.x; r.y = r.py = P.y; r.i = i; r.a = r.pa = C.a[i]; r.vx = Math.cos(r.a) * v; r.vy = Math.sin(r.a) * v; r.speed = v; r.tz = r.z = r.pz = groundAt(C, P.x, P.y, i, []).z; r.hype = 1; return run; }
// what a held control does over every kicker: [stick slide, buttons on the snow, buttons in the air]
const HOLD = {
  'BOOST held': [null, { boost: true }, { boost: true }],
  'BOOST held, slider over': [th(60), { boost: true }, { boost: true }],
  'JUMP held': [null, { jump: true }, { jump: true }],
  'TRICK: grab': [null, {}, { trick: true }], 'TRICK: spin': [th(60), {}, { trick: true }],
  'TRICK: frontflip': [th(0, -60), {}, { trick: true }], 'TRICK: backflip': [th(0, 60), {}, { trick: true }],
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
      const st = Object.assign({ ground: r.air ? terrainAt(C, r.x, r.y) : 0, stick: null, boost: false, jump: false, trick: false }, r.air ? H[2] : H[1]);
      // the slide starts in the air for a trick; on the snow only the "slider over" case steers, and only from the lip
      if (r.air && H[0]) st.stick = Object.assign({}, H[0]);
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
    for (let j = 0; j < 4000 && r.rail; j++) { stepRider(C, null, r, Object.assign({}, N, ezRead(r, { stick: null, boost: false, jump: false, trick: false, ground: 0 })), run); run.step++; if (r.events.some((e) => e.why === 'rail-balance')) falls++; r.events.length = 0; }
  }
}
for (const k in tot) { const T = tot[k]; console.log(k.padEnd(26), T.n + ' kickers', T.bail + ' bails', T.sketchy + ' sketchy', T.trick + ' tricks'); ok(k + ' bails under 10%', T.bail <= T.n * 0.1); }
console.log('rails hands off: ' + rides + ' ridden, ' + falls + ' lost balance'); ok('balance is kept', falls <= rides * 0.02);
console.log('easy touch: ' + (n - bad) + ' of ' + n + ' checks passed'); this.EXIT = bad;
`, sb);
process.exit(sb.EXIT ? 1 : 0);
