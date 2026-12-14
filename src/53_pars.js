// ==== 53_pars.js ====
// Medal times without the wait. A course's medal times (GAME.par) come from two bot runs down it with the scenery in,
// a second or two of sim per course, and the course picker shows all four. They are ridden at build time
// (tools/pars.js, run by build.sh) and written into PARS_BUILT below, with a hash of each course's script; a course
// whose script differs at run time (the dev lab's tweak mode) or a build without them (PL_PARS=0) falls back to a
// worker that rides them as the game boots (the same script up to 70_audio.js, like the ground painter in
// 64_paint_worker.js), kept in localStorage keyed by a hash of the game's script and of the course's own script.
//
//   parsStart()       at boot: start the worker on every course whose times aren't stored yet
//   parTimes(i)       [clean, pro] bot times for COURSES[i]: stored, else ridden here and now (the old way)
//   parsReady()       true once every course has its times
//   parsWhen(cb)      cb() once they all have (or at once); a worker that fails falls back to riding here
// The sim is deterministic, so a worker's times are the main thread's to the last digit.
const PARS_BUILT = /*@@PARS@@*/null; // { courseId: { k: course script hash, t: [clean, pro] } }, filled in by build.sh
const PARS = { t: {}, src: '', w: null, dead: false, wait: [], timer: 0 };
const PARS_LS = 'powderline.pars';

function parStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const parCourseKey = (def) => parStr(String(def.script || '') + '|' + (def.seed || 1));
const parBuilt = (def) => { const b = PARS_BUILT && PARS_BUILT[def.id]; return b && b.k === parCourseKey(def) ? b.t : null; };
function parKey(def) {
  if (!PARS.src) PARS.src = parStr(typeof PW_SRC === 'string' ? PW_SRC : '');
  return PARS.src + ':' + def.id + ':' + parCourseKey(def);
}
// the two bot runs (same in the worker and here): props they knock over stand back up between runs
function parRide(C, W) {
  const bot = (skill) => { const t = simulateBot(C, skill, 400, W).time; for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE; W.knocked.length = 0; return t; };
  const clean = bot('clean'), pro = bot('pro');
  return [clean, pro];
}
function parsLoad() { try { return JSON.parse(localStorage.getItem(PARS_LS) || '{}') || {}; } catch (e) { return {}; } }
function parsSave(i, t) {
  PARS.t[i] = t;
  try { const all = parsLoad(), keep = {}; // only this build's keys: old builds' times are dropped
    for (const k in all) if (k.startsWith(PARS.src + ':')) keep[k] = all[k];
    keep[parKey(COURSES[i])] = t; localStorage.setItem(PARS_LS, JSON.stringify(keep)); } catch (e) { /* storage blocked */ }
}
function parTimes(i) {
  if (PARS.t[i]) return PARS.t[i];
  const bt = parBuilt(COURSES[i]); if (bt) return (PARS.t[i] = bt);
  const st = parsLoad()[parKey(COURSES[i])];
  if (st) return (PARS.t[i] = st);
  const C = GAME.course(i).C, W = GAME.world(i);
  parsSave(i, parRide(C, W));
  return PARS.t[i];
}
const parsReady = () => COURSES.every((d, i) => PARS.t[i]);
function parsDone() { if (!parsReady()) return; clearTimeout(PARS.timer); const w = PARS.wait; PARS.wait = []; for (const cb of w) cb(); }
function parsWhen(cb) {
  if (parsReady()) return cb();
  PARS.wait.push(cb);
  if (PARS.dead || !PARS.w) { parsFallback(); return; }
  if (!PARS.timer) PARS.timer = setTimeout(() => { parsStop('slow'); parsFallback(); }, 20000);
}
// no worker: ride what is missing here (what the picker always did)
function parsFallback() { setTimeout(() => { COURSES.forEach((d, i) => parTimes(i)); parsDone(); }, 30); }
function parsStop(why) { for (const w of PARS.w || []) w.terminate(); PARS.w = null; PARS.dead = true; if (why) console.warn('Powderline: medal times ridden on the main thread (' + why + ')'); }
// one worker per course, so they ride side by side on a machine with the cores for it
function parsStart() {
  const st = parsLoad();
  COURSES.forEach((d, i) => { if (!PARS.t[i]) PARS.t[i] = parBuilt(d) || st[parKey(d)] || null; });
  if (parsReady()) return;
  const end = typeof PW_SRC === 'string' ? PW_SRC.indexOf('// ==== ' + '70_audio.js ====') : -1;
  if (end < 0 || typeof Worker === 'undefined' || typeof Blob === 'undefined') { PARS.dead = true; return; }
  try {
    const url = URL.createObjectURL(new Blob([PW_PRE + PW_SRC.slice(0, end) + '\nparServe();\n'], { type: 'text/javascript' }));
    PARS.w = [];
    COURSES.forEach((d, i) => {
      if (PARS.t[i]) return;
      const w = new Worker(url);
      w.onmessage = ({ data: m }) => {
        if (m.t && COURSES[m.i] && COURSES[m.i].id === m.id && String(COURSES[m.i].script) === String(m.script)) parsSave(m.i, m.t);
        else if (m.none != null && !PARS.t[m.none]) parTimes(m.none);
        w.terminate();
        if (parsReady()) { parsStop(); parsDone(); }
      };
      w.onerror = (e) => { e.preventDefault(); parsStop('error: ' + e.message); if (PARS.wait.length) parsFallback(); };
      w.postMessage({ i, id: d.id, script: d.script });
      PARS.w.push(w);
    });
  } catch (e) { parsStop(String(e)); }
}
// ----- in the worker -----
function parServe() {
  bakeModel = () => null; // the bot laps need the world's layout, not its pixels
  self.onmessage = ({ data: m }) => {
    const def = [...COURSES, ...Object.values(LAB)].find(c => c.id === m.id);
    if (!def) { self.postMessage({ none: m.i }); return; }
    const C = buildCourse(m.script != null ? Object.assign({}, def, { script: m.script }) : def), W = buildWorld(C);
    self.postMessage({ i: m.i, id: m.id, script: m.script, t: parRide(C, W) });
  };
}
