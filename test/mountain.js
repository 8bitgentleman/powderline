// The small mountain (src/48_mountain_run.js): every lane on the board must be rideable, not just the one the bots pick.
// A steered rider holds a list of [room, ds, lat] waypoints; each lane says what must happen on the way
// (air time, a grind) and that nobody goes down. Then one check that the canyon ledge really drops you.
// Headless: node test/mountain.js [lane] (exits 1 on failure)
const fs = require('fs'), vm = require('vm'), path = require('path').resolve(__dirname, '..');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sb);
const files = fs.readdirSync(path + '/vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync(path + '/src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(path + '/' + f, 'utf8')).join('\n');
code += `
const C = buildCourse(MOUNTAIN), W = buildWorld(C), room = {};
for (const z of C.F.room) room[z.name] = z.s;
const at = (w) => w[0] ? MOUNTAIN.roomAt(C, w[0], w[1]) : w[1]; // [room, ds] in the old layout, through the stretch (48_mountain_run.js mtSection)
// lane: start at the first waypoint already on its lat, ride to the last one. min: grind length or air time needed
const LANES = {
  'chute left': { way: [['summit', 250, -140], ['summit', 1000, -120]] },
  'chute middle': { way: [['summit', 250, 0], ['summit', 1000, 0]] },
  'chute right': { way: [['summit', 250, 140], ['summit', 1000, 120]] },
  'left shelf, off the cliff': { way: [['gorge', 100, -140], ['gorge', 1200, -135], ['gorge', 1500, -60]], air: 0.5 },
  // past the break the grandstand's spine (gorge 1616..1772, lat -40..40) splits the run: this line takes the left side
  'trestle, over the break': { way: [['gorge', 100, 0], ['gorge', 1500, 0], ['gorge', 1600, 75], ['gorge', 1800, 75]], air: 0.9 },
  // the trestle's rope rail (bridgeRails, lat -39) spits you off its end just short of the big kicker: you still clear the break
  'trestle rope rail, over the break': { way: [['gorge', 100, -39], ['gorge', 900, -39], ['gorge', 1000, 0], ['gorge', 1500, 0], ['gorge', 1600, 75], ['gorge', 1800, 75]], air: 0.9 },
  // the shelf's break has a drawbridge on a beat (48_movers.js): shut it is a wall, so arrive at any of nine moments of its cycle
  'right shelf, no jump': { way: [['gorge', 100, 130], ['gorge', 1600, 130]], beat: 5.4 },
  'plaza left bridge': { way: [['plaza', 2250, -52], ['plaza', 2800, -52]] },
  'plaza right bridge': { way: [['plaza', 2250, 80], ['plaza', 2800, 80]] },
  'trestle rail over the pit': { way: [['canyon', 900, 40], ['canyon', 1800, 40]], rail: 560 },
  'round the pit': { way: [['canyon', 900, -30], ['canyon', 1800, -20]] },
  'canyon small kicker': { way: [['canyon', 3520, -75], ['canyon', 4180, -60]], air: 0.3 },
  'canyon big kicker': { way: [['canyon', 3520, 20], ['canyon', 4240, 20]], air: 0.9 },
  'along the ledge': { way: [['canyon', 2460, -60], ['canyon', 3080, -60]] },
};
const latAt = (way, s) => { const p = way.map(w => [at(w), w[2]]); if (s <= p[0][0]) return p[0][1]; for (let k = 1; k < p.length; k++) if (s < p[k][0]) return lerp(p[k - 1][1], p[k][1], (s - p[k - 1][0]) / (p[k][0] - p[k - 1][0])); return p[p.length - 1][1]; };
function ride(way, end, rail, wait) {
  const run = makeRun(C, W), r = run.rider, mem = {}, out = { bails: [], air: 0, rail: 0 }, s0 = at(way[0]);
  while (run.t < 4 && r.s < 130) stepRun(run, botInput(C, r, 'clean', mem)); // off the line first
  run.t += wait || 0;
  const i = Math.round(s0 / STEP), P = trackPoint(C, s0, way[0][2]);
  Object.assign(r, { x: P.x, y: P.y, a: C.a[i], i, s: s0, lat: way[0][2], vx: Math.cos(C.a[i]) * 230, vy: Math.sin(C.a[i]) * 230, vz: 0, air: false, rail: null, bail: 0 });
  r.z = r.tz = terrainSL(C, s0, way[0][2]); r.events.length = 0;
  const t0 = run.t; let airT = 0;
  while (run.t - t0 < 30 && r.s < end) {
    const sl = r.s + 60 + speedOf(r) * 0.25, q = rail ? C.F.rail.find(c => c.len === rail) : null;
    const lat = q && r.s > q.s - 400 && r.s < q.s + q.len ? botRailLat(q, sl) : latAt(way, sl), T = trackPoint(C, sl, lat);
    const inp = { steer: 0, up: false, down: false, jump: false, grab: false, boost: false };
    if (r.rail) { const R = railAt(r.rail, r.railU); inp.steer = -clamp(r.bal * 2 + r.balV * 0.8 + R.kappa * r.railSpeed * r.railSpeed * 0.004 / 4.2, -1, 1); out.rail = Math.max(out.rail, r.s - r.rail.s); }
    else if (!r.air) inp.steer = clamp(angDiff(Math.atan2(T.y - r.y, T.x - r.x), r.a) * 3, -1, 1);
    airT = r.air && !r.rail ? airT + 1 / 120 : 0; out.air = Math.max(out.air, airT);
    stepRun(run, inp);
    for (const e of r.events) if (e.k === 'bail') out.bails.push(e.msg + '@' + (r.s | 0) + '/' + (r.lat | 0));
    r.events.length = 0;
  }
  out.done = r.s >= end; return out;
}
let bad = 0;
for (const [name, L] of Object.entries(LANES)) {
  if (process.argv[2] && name !== process.argv[2]) continue;
  let o, ok, made = 0; const tries = L.beat ? 9 : 1;
  for (let k = 0; k < tries; k++) {
    const p = ride(L.way, at(L.way[L.way.length - 1]), L.rail, k * (L.beat || 0) / tries);
    const good = p.done && !p.bails.length && (!L.air || p.air >= L.air) && (!L.rail || p.rail >= L.rail * 0.9);
    if (good) made++; if (!o || good) { o = p; ok = good; }
  }
  if (L.beat) ok = made >= tries / 3; // open or half up for most of the beat: a third is the least that is fair
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(28), 'air', o.air.toFixed(2), 'rail', o.rail | 0, o.done ? '' : 'never got there', o.bails.join(' '), L.beat ? made + ' of ' + tries + ' moments' : '');
}
{ const q = C.F.ledge[0], o = ride([[null, q.s0 + 40, -60], [null, q.s0 + 300, -400]], q.s1);
  const ok = o.bails.length > 0; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', 'over the canyon ledge'.padEnd(28), o.bails[0] || 'no fall'); }
process.exitCode = bad ? 1 : 0;
`;
vm.runInContext(code, sb);
