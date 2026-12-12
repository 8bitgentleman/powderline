// The plaza scale versions (src/48_mountain_plaza.js): in each one both bridges, the middle kicker and
// the coaster rail must be rideable by a steered rider, without going down.
// Headless: node test/plaza.js [plaza1..plaza5] (exits 1 on failure)
const fs = require('fs'), vm = require('vm'), path = require('path').resolve(__dirname, '..');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sb);
const files = fs.readdirSync(path + '/vendor').filter(f => f.endsWith('.js')).map(f => 'vendor/' + f).concat(fs.readdirSync(path + '/src').filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
let code = files.map(f => fs.readFileSync(path + '/' + f, 'utf8')).join('\n');
code += `

let bad = 0;
for (const id of ['plaza1', 'plaza2', 'plaza3', 'plaza4', 'plaza5']) {
if (process.argv[2] && id !== process.argv[2]) continue;
const C = buildCourse(LAB[id]), W = buildWorld(C), z0 = C.F.room.find(z => z.name === 'plaza').s;
const at = (w) => z0 + w[0];
const holes = C.F.crack.filter(c => c.deep), lip = Math.min(...holes.map(c => c.s)) - z0, hl = holes[0].w;
// the two bridges are the gaps between the three spans
const sp = holes.map(c => [c.l0, c.l1]).sort((a, b) => a[0] - b[0]), bl = (sp[0][1] + sp[1][0]) / 2, br = (sp[1][1] + sp[2][0]) / 2;
const kick = C.F.kick.filter(k => k.s > z0 + lip - 350 && k.s < z0 + lip).sort((a, b) => b.size - a.size)[0];
const coaster = C.F.rail.filter(r => r.s < z0 + lip + hl).sort((a, b) => b.len - a.len)[0];
const end = lip + hl + 60, run0 = kick.s - z0 - 160;
const LANES = {
  'left bridge': { way: [[lip - 130, bl, 0], [end, bl, 0]] },
  'right bridge': { way: [[lip - 130, br, 0], [end, br, 0]] },
  'middle kicker': { way: [[run0, kick.lat, 0], [lip + hl + 20, kick.lat, 0]], air: 0.5 },
  'coaster rail': { way: [[coaster.s - z0 - 60, coaster.lat, 0], [coaster.s + coaster.len - z0 + 40, coaster.lat, 0]], rail: coaster.len },
};
if (process.argv[3] === 'info') console.log(id, 'lip', lip, 'len', hl, 'bridges', bl, br, 'widths', sp[1][0] - sp[0][1], sp[2][0] - sp[1][1], 'kick', kick.s - z0, kick.lat, 'coaster', coaster.s - z0, coaster.len);
const latAt = (way, s) => { const p = way.map(w => [at(w), w[1]]); if (s <= p[0][0]) return p[0][1]; for (let k = 1; k < p.length; k++) if (s < p[k][0]) return lerp(p[k - 1][1], p[k][1], (s - p[k - 1][0]) / (p[k][0] - p[k - 1][0])); return p[p.length - 1][1]; };
function ride(way, end, rail) {
  const run = makeRun(C, W), r = run.rider, mem = {}, out = { bails: [], air: 0, rail: 0 }, s0 = at(way[0]);
  while (run.t < 4 && r.s < 130) stepRun(run, botInput(C, r, 'clean', mem)); // off the line first
  const i = Math.round(s0 / STEP), P = trackPoint(C, s0, way[0][1]);
  Object.assign(r, { x: P.x, y: P.y, a: C.a[i], i, s: s0, lat: way[0][1], vx: Math.cos(C.a[i]) * 300, vy: Math.sin(C.a[i]) * 300, vz: 0, air: false, rail: null, bail: 0 });
  r.z = r.tz = terrainSL(C, s0, way[0][1]); r.events.length = 0;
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

for (const [name, L] of Object.entries(LANES)) {
  const o = ride(L.way, at(L.way[L.way.length - 1]), L.rail);
  const ok = o.done && !o.bails.length && (!L.air || o.air >= L.air) && (!L.rail || o.rail >= L.rail * 0.9);
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', id, name.padEnd(16), 'air', o.air.toFixed(2), 'rail', o.rail | 0, o.done ? '' : 'never got there', o.bails.join(' '));
}
}
process.exitCode = bad ? 1 : 0;
`;
vm.runInContext(code, sb);
