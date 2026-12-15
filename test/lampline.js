// Headless: Lampline (#lab=lampline, 48_town_lp_*.js). The clean and pro bots ride the whole course with its scenery:
// time, bails (with the room they happen in), time spent in each room. Then each room's own lab course (#lab=town_lp_*)
// must be finished by both bots. Exits 1 if a bot fails to finish.
'use strict';
const vm = require('vm'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({}); vm.runInContext(LOAD.simCode(), sb);
vm.runInContext(`
function lpRide(def, skill) {
  const C = buildCourse(def), W = buildWorld(C); SIM_W = W;
  const run = makeRun(C, W), r = run.rider, mem = {}, bails = [], inRoom = {}, rails = new Set();
  let jumps = 0, nb = 0;
  while (!run.done && run.t < 400) {
    stepRun(run, botInput(C, r, skill, mem));
    const RM = roomAt(C, r.s), nm = RM ? RM.name : '-';
    inRoom[nm] = (inRoom[nm] || 0) + DT;
    for (const e of r.events) { if (e.k === 'bail') { if (bails.length < 8) bails.push((e.why || e.msg || '?') + '@' + nm + ':' + Math.round(r.s - (RM ? RM.s0 : 0))); nb++; } if (e.k === 'grind' && e.on) rails.add(e.q); if (e.k === 'jump') jumps++; }
    r.events.length = 0;
  }
  return { len: C.len, time: run.done ? run.time : null, s: r.s, bails, nb, inRoom, rails: rails.size + '/' + C.F.rail.length, jumps };
}
// ride the pro bot to 'lead' before a kicker, then take over: straight at the kicker with the given mode (tuck: hold up
// on the run-in, pop: jump at the lip, boost: boost from that far before it). Returns where the first landing was
function lpTrial(def, kickS, mode, lead) {
  const C = buildCourse(def), W = buildWorld(C); SIM_W = W;
  const run = makeRun(C, W), r = run.rider, mem = {};
  while (!run.done && r.s < kickS - lead && run.t < 400) { stepRun(run, botInput(C, r, 'pro', mem)); r.events.length = 0; }
  const v0 = Math.hypot(r.vx, r.vy);
  const KP = trackPoint(C, kickS, 0); let fly = 0;
  let vk = null, out = 'none', land = null, t = 0, hadAir = false, after = -1;
  while (t < 14 && !run.done) {
    const bi = botInput(C, r, 'pro', mem); r.bot = false; // botInput marks the rider a bot, and bots never take a corner cut
    const inp = { steer: r.air || r.s > kickS ? 0 : bi.steer, up: !!mode.tuck && !r.air, down: false,
      jump: !!mode.pop && !r.air && r.s > kickS - 60 && r.s < kickS + 200, boost: !!mode.boost && !r.air && r.s > kickS - mode.boost && r.s < kickS + 100, grab: false };
    stepRun(run, inp); t += DT;
    if (vk == null && r.s >= kickS - 10) vk = Math.hypot(r.vx, r.vy);
    if (r.air && r.s > kickS - 40) hadAir = true;
    if (r.air) fly = Math.hypot(r.x - KP.x, r.y - KP.y);
    for (const e of r.events) { if (e.k === 'gap') { out = 'made'; after = 0; } if (e.k === 'bail' && out === 'none') out = 'bail:' + e.why + (process.env.DBG ? '@' + Math.round(r.s - kickS) + ',' + Math.round(r.lat) : ''); if (e.k === 'land' && hadAir && land == null) land = r.s - kickS; }
    r.events.length = 0;
    if (after >= 0 && (after += DT) > 1) break;
    if (land != null && out === 'none' && !C.F.gap.some(g => g.k.s === kickS)) break;
    if (out.startsWith('bail') && r.bail <= 0) break;
  }
  return { out, land, v0, vk, fly, back: kickS - r.i * STEP };
}`, sb);
let fail = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fail++; };
// the frozen falls: the plunge pool (slush) runs from the face's foot; a tucked, popped run-in must land past it
{
  const k = vm.runInContext(`(() => { const C = buildCourse(LAMPLINE), R = roomsOf(C).find(q => q.name === 'lp_falls'); return { k: C.F.kick.find(q => q.s > R.s0 && q.s < R.s1).s, s0: R.s0 }; })()`, sb);
  const pool = vm.runInContext('LP_FALLS_POOL', sb) + k.s0 - k.k; // the slush lane's end, from the kicker
  for (const m of [{}, { tuck: 1, pop: 1 }]) {
    const q = vm.runInContext(`lpTrial(LAMPLINE, ${k.k}, ${JSON.stringify(m)}, 700)`, sb);
    console.log(`falls ${JSON.stringify(m)}: speed ${q.v0.toFixed(0)} -> ${(q.vk || 0).toFixed(0)} at the lip, lands ${q.land == null ? '-' : q.land.toFixed(0)} past the kicker (slush ends ${pool.toFixed(0)}) ${q.out}`);
  }
}
// the pond: the corner cut is missed riding straight off the kicker, made with a pop at cruising speed (Matt crashed on
// Hoodoo's tuck-and-pop tuning every time: a corner cut a player meets must be made by a plain pop)
{
  const g = vm.runInContext(`(() => { const C = buildCourse(LAMPLINE), g = C.F.gap[0], K = trackPoint(C, g.k.s, 0), D0 = trackPoint(C, g.ls - 220, 0), D1 = trackPoint(C, g.ls + g.len + 320, 0);
    return { k: g.k.s, d0: Math.hypot(D0.x - K.x, D0.y - K.y), d1: Math.hypot(D1.x - K.x, D1.y - K.y) }; })()`, sb), kS = g.k;
  console.log('pond deck ' + Math.round(g.d0) + '..' + Math.round(g.d1) + ' from the kicker, straight line');
  for (const [m, want] of [[{}, 'miss'], [{ pop: 1 }, 'made'], [{ tuck: 1, pop: 1 }, 'made']]) {
    const q = vm.runInContext(`lpTrial(LAMPLINE, ${kS}, ${JSON.stringify(m)}, 900)`, sb);
    const got = q.out === 'made' ? 'made' : q.out === 'bail:gap-short' ? 'miss' : q.out;
    check(got === want, 'pond corner cut ' + JSON.stringify(m) + ': speed ' + q.v0.toFixed(0) + ' -> ' + (q.vk || 0).toFixed(0) + ' at the lip, flew ' + Math.round(q.fly) + ', ' + q.out + (got === 'miss' ? ' (back ' + Math.round(q.back) + ' before the kicker)' : ''));
  }
}
for (const skill of ['pro', 'clean']) {
  const q = vm.runInContext(`lpRide(LAMPLINE, '${skill}')`, sb);
  console.log(`lampline ${skill.padEnd(5)} len ${q.len} ${q.time ? 'time ' + q.time.toFixed(1) : 'DNF at ' + Math.round(q.s)} rails ${q.rails} jumps ${q.jumps} bails ${q.nb} ${q.bails.join(' ')}`);
  console.log('   rooms ' + Object.entries(q.inRoom).map(([k, v]) => k.replace('lp_', '') + ' ' + v.toFixed(1)).join(', '));
  if (!q.time) fail++;
}
if (!process.argv.includes('--quick')) for (const id of vm.runInContext('LP_ORDER', sb)) {
  const out = [];
  for (const skill of ['pro', 'clean']) {
    const q = vm.runInContext(`lpRide(LAB['town_${id}'], '${skill}')`, sb);
    out.push(skill + ' ' + (q.time ? q.time.toFixed(1) : 'DNF') + ' bails ' + q.nb + (q.bails.length ? ' (' + q.bails.join(' ') + ')' : ''));
    if (!q.time) fail++;
  }
  console.log(('#lab=town_' + id).padEnd(22) + out.join(' | '));
}
process.exit(fail ? 1 : 0);
