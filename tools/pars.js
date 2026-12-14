// Medal-time bot laps at build time: build.sh runs this and puts the times into the game (53_pars.js PARS_BUILT),
// so the course picker never rides them in the browser. Two bot laps per course with the scenery in, as GAME.par
// needs them; one worker thread per course. Kept in build/pars.json, keyed by a hash of the sim-side code and of each
// course's script, so a build that changes neither costs nothing here.
//   node tools/pars.js            prints {"first":{"k":"<course hash>","t":[clean, pro]}, ...}
//   PL_PARS=0 ./build.sh          skips it (the game then rides them on workers at boot, as before)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const LOAD = require('../test/_load.js');

function sandbox() { const sb = LOAD.sandbox({ __out: null }); vm.runInContext(LOAD.simCode() + '\nbakeModel = () => null; // layout only, no pixels\n', sb); return sb; }

if (!isMainThread) {
  const sb = sandbox();
  sb.__id = workerData.id;
  vm.runInContext(`{ const def = COURSES.find(d => d.id === __id), C = buildCourse(def), W = buildWorld(C); __out = parRide(C, W); }`, sb);
  parentPort.postMessage(sb.__out);
  return;
}
const code = LOAD.simCode(), codeHash = crypto.createHash('sha1').update(code).digest('hex').slice(0, 16);
const sb = sandbox();
const courses = vm.runInContext(`COURSES.map(d => ({ id: d.id, k: parCourseKey(d) }))`, sb);
const cacheF = path.join(LOAD.ROOT, 'build', 'pars.json');
let cache = {}; try { cache = JSON.parse(fs.readFileSync(cacheF, 'utf8')); } catch (e) { /* first build */ }
const out = {}, todo = [];
for (const c of courses) {
  const key = codeHash + ':' + c.k, hit = cache[c.id];
  if (hit && hit.key === key) out[c.id] = { k: c.k, t: hit.t }; else todo.push(c);
}
Promise.all(todo.map(c => new Promise((res, rej) => {
  const w = new Worker(__filename, { workerData: { id: c.id } });
  w.on('message', (t) => { out[c.id] = { k: c.k, t }; cache[c.id] = { key: codeHash + ':' + c.k, t }; res(); });
  w.on('error', rej);
}))).then(() => {
  fs.mkdirSync(path.dirname(cacheF), { recursive: true }); fs.writeFileSync(cacheF, JSON.stringify(cache));
  const ord = {}; for (const c of courses) ord[c.id] = out[c.id];
  process.stdout.write(JSON.stringify(ord));
  if (todo.length) process.stderr.write('medal times ridden for ' + todo.map(c => c.id).join(', ') + '\n');
}).catch((e) => { process.stderr.write('medal times failed: ' + e.message + '\n'); process.exit(1); });
