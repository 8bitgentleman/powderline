// The mountain level select's engine (src/77_mtn.js), headless on a stub canvas: every course has a side of the mountain,
// a line and landmarks; the arrows go right round; a drag of any size settles on one lit course facing you; pressing
// again, dragging or riding mid-move never leaves it half way; the ride waits for the build and ends once.
'use strict';
const THIN = 0.12;
const fs = require('fs'), path = require('path'), vm = require('vm'), LOAD = require('./_load.js');
const src = (f) => fs.readFileSync(path.join(LOAD.ROOT, 'src', f), 'utf8');
const frames = []; let now = 1000, said = [];
const sb = LOAD.sandbox({ atob, performance: { now: () => now }, requestAnimationFrame: (f) => frames.push(f) });
vm.runInContext(LOAD.simCode() + '\n' + src('76_mtn_data.js') + '\n' + src('77_mtn.js') + '\nglobalThis.X = { COURSES, MTN_SPOT, MTN_GEO, MTN_ROUND, mtnEngine };', sb);
const { COURSES, MTN_SPOT, MTN_GEO, MTN_ROUND, mtnEngine } = sb.X;
let bad = 0; const ok = (c, what) => { if (!c) { bad++; console.log('FAIL ' + what); } };
const E = mtnEngine({ width: 0, height: 0, getContext: () => LOAD.ctx2d }, (m) => said.push(m)), S = E.S;
const run = (s) => { for (let t = 0; t < s; t += 0.05) { now += 50; frames.splice(0).forEach((f) => f(now)); } };
const away = () => { let d = (S.v.yaw / Math.PI * 180 + MTN_SPOT[S.id].th - 90) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return Math.abs(d); };
const rest = (what) => ok(S.k.u === 1 && Object.keys(S.Z).join() === S.id && S.Z[S.id].lit === 1 && S.Z[S.id].b === 1 && S.arm === 1 && away() < 6, what + ': not at rest on ' + S.id + ' ' + JSON.stringify({ u: S.k.u, Z: S.Z, away: away() }));

const real = COURSES.filter((c) => !/^lab/.test(c.id));
for (const c of real) ok(MTN_SPOT[c.id] && MTN_GEO[c.id] && MTN_GEO[c.id].tod === c.tod && E.M.runs[c.id].length > 30, c.id + ' is not on the mountain (MTN_SPOT, then node tools/mountain.js)');
ok(MTN_ROUND.length === real.length, 'the round visits ' + MTN_ROUND.length + ' of ' + real.length);

ok(MTN_ROUND.join(' ') === 'first lampline glass pocket hoodoo couloir coast lantern capital rime', 'not from easy to hard (docs/course_method.md): ' + MTN_ROUND.join(' '));

// no see-through slits: every landmark's walls and the mountain's own are at least two voxels deep. A lone skin voxel has
// nothing touching it on either axis of the map; the lighthouse shaft is solid across.
{ const N = 256, count = (z, id) => { const at = new Set(E.M.real[z].filter((v) => v[3] === id && v[4] === 3).map((v) => v[0])); return [...at].filter((k) => !at.has(k + N) && !at.has(k - N)).length / (at.size || 1); };
  for (const id of ['coast', 'glass', 'couloir', 'hoodoo', 'rime']) { const zs = E.M.real.map((L, z) => z).filter((z) => E.M.real[z].filter((v) => v[3] === id && v[4] === 3).length > 30); const thin = zs.reduce((a, z) => a + count(z, id), 0) / zs.length; if (process.env.V) console.log(id, zs.length, thin.toFixed(3)); ok(zs.length > 10 && thin < THIN, id + ': its landmark is one voxel thin (' + thin.toFixed(2) + '), slits will show'); } }

E.msg({ k: 'size', w: 180, h: 360, wide: false }); E.msg({ k: 'open', id: 'first', drop: true }); run(1);
ok(said[0] && said[0].k === 'up' && S.k.z > E.M.runs.first[0][2] + 10, 'the drop: he should still be in the air after 1 s'); run(3); rest('drop');
for (const d of [1, -1]) { const seen = []; for (let i = 0; i < MTN_ROUND.length; i++) { E.msg({ k: 'step', d }); seen.push(S.id); run(3.2); rest('step ' + d); } ok(new Set(seen).size === MTN_ROUND.length && S.id === 'first', 'the arrows do not go right round: ' + seen); }
for (const n of [2, 5, 13]) { for (let i = 0; i < n; i++) { E.msg({ k: 'step', d: 1 }); run(0.15); } run(3.5); rest(n + ' quick presses'); }
for (const a of [0.2, 1, 2, 3.14, -3.14, -5, 9]) { E.msg({ k: 'grab' }); for (let i = 0; i < 20; i++) { E.msg({ k: 'drag', a: a / 20 }); run(0.05); } E.msg({ k: 'drop' }); run(3.5); rest('drag ' + a); }
// ride mid-move, with a build that stalls
said = []; E.msg({ k: 'step', d: 1 }); run(0.3); E.msg({ k: 'ride' }); E.msg({ k: 'prog', p: 0.4 }); run(6);
ok(S.ride && !said.some((m) => m.k === 'in') && S.ride.at > 0.3 && S.ride.at < 0.6, 'the ride should wait for the build, at ' + (S.ride && S.ride.at));
E.msg({ k: 'step', d: 1 }); ok(S.ride, 'an arrow ended the ride'); E.msg({ k: 'prog', p: 1 }); run(2);
ok(said.filter((m) => m.k === 'in').length === 1, 'the ride should end once'); ok(said.filter((m) => m.k === 'at').every((m, i, L) => !i || m.p >= L[i - 1].p), 'the count went backwards');
// reduced motion: straight there
E.msg({ k: 'open', id: 'rime', calm: true, drop: true }); run(0.1); rest('calm open'); E.msg({ k: 'step', d: 1 }); run(0.1); rest('calm step');
E.msg({ k: 'stop' }); run(0.2); ok(!frames.length, 'still drawing after stop');
console.log(bad ? bad + ' failed' : 'mountain: ' + MTN_ROUND.length + ' courses round, drags, presses, ride and reduced motion ok'); process.exit(bad ? 1 : 0);
