// Headless: the movers (src/48_movers.js, docs/movers_survey.md). Each beat gate does what its state says when a rider
// meets it: a sluice and a drawbridge are a deck when flat, launch you as a ramp, stop you as a wall; a geyser throws you
// only while it blows; a portcullis lets you under when up, under a tuck when half, never when shut. Carts on a rail
// knock off a rider who doesn't hop and score a Cart Hop for one who does; on the snow they are solid. Both bots finish
// every course that has movers. Exits 1 on a failure.
'use strict';
const vm = require('vm'), LOAD = require('./_load.js');
const sb = LOAD.sandbox({}); vm.runInContext(LOAD.simCode(), sb);
const R = vm.runInContext(`(function () {
  const out = {}, world = {};
  const get = (id) => world[id] || (world[id] = (() => { const C = buildCourse(COURSES.find(c => c.id === id)); return { C, W: buildWorld(C) }; })());
  // the first time >= 20 s at which f(t) holds
  const when = (f) => { for (let t = 20; t < 200; t += 0.01) if (f(t)) return t; return null; };
  // a rider put on the snow at s, lat, heading down the run at speed sp, riding inp for secs from run time t0
  function meet(id, s, lat, sp, t0, inp, secs) {
    const { C, W } = get(id); SIM_W = W;
    const run = makeRun(C, W), r = run.rider; run.live = true; run.t = t0;
    const P = trackPoint(C, s, lat); r.x = r.px = P.x; r.y = r.py = P.y; r.a = P.a; r.vx = Math.cos(P.a) * sp; r.vy = Math.sin(P.a) * sp;
    r.s = s; r.i = clamp(Math.round(s / STEP), 0, C.n - 1); r.z = r.pz = terrainSL(C, s, lat); r.air = false;
    const ev = { bails: [], pops: [] }; let wasAir = false;
    for (let k = 0; k < secs * 120; k++) {
      // steer back toward lat (a PD on the lateral offset)
      const steer = clamp(-(r.lat - lat) * 0.02, -1, 1);
      stepRun(run, Object.assign({ steer, up: false, down: false, jump: false, grab: false, boost: false }, inp));
      for (const e of r.events) if (e.k === 'bail') ev.bails.push(e.why || e.msg);
      if (r.air && !wasAir) ev.pops.push(r.popTag || '');
      wasAir = r.air; r.events.length = 0;
    }
    return ev;
  }
  const lineOf = (id, kind, n) => get(id).W.lifts.filter(L => L.kind === kind)[n || 0];
  // leaf gates: flat, ramp, up
  for (const [id, kind] of [['glass', 'sluice'], ['pocket', 'drawbridge']]) {
    const L = lineOf(id, kind), sh = L.s + L.ds0, arrive = 0.17; // ~60 at 350
    out[kind] = {};
    for (const [nm, ok] of [['flat', b => b === 0], ['ramp', b => Math.abs(b - 0.4) < 1e-6], ['up', b => b === 1]]) {
      const t = when(t => ok(beatB(L, t + arrive)) && ok(beatB(L, t + arrive + 0.15)));
      out[kind][nm] = meet(id, sh - 60, L.lat, 350, t, {}, 0.6);
    }
  }
  // geyser: blowing, dormant
  { const L = lineOf('hoodoo', 'geyser'), arrive = 60 / 300;
    out.geyser = {};
    for (const [nm, ok] of [['blow', e => e === 1], ['dormant', e => e === 0]]) {
      const t = when(t => ok(geyE(L, t + arrive - 0.05)) && ok(geyE(L, t + arrive + 0.1)));
      out.geyser[nm] = meet('hoodoo', L.s - 60, L.lat, 300, t, {}, 0.5);
    } }
  // portcullis: up, half standing, half tucked, shut
  { const L = lineOf('lantern', 'portcullis', 1), arrive = 60 / 300;
    out.portc = {};
    for (const [nm, ok, inp] of [['up', b => b === 0, {}], ['half', b => Math.abs(b - 0.6) < 1e-6, {}], ['halfTuck', b => Math.abs(b - 0.6) < 1e-6, { up: true }], ['shut', b => b === 1, {}]]) {
      const t = when(t => ok(beatB(L, t + arrive - 0.08)) && ok(beatB(L, t + arrive + 0.12)));
      out.portc[nm] = meet('lantern', L.s - 60, L.lat, 300, t, inp, 0.45);
    } }
  // carts: grinding a cart rail with no hop is knocked off; on the snow beside it, across its path, solid
  { const { C, W } = get('couloir'); SIM_W = W;
    const q = C.F.rail.find(q => q.run), carts = [];
    // ride the rail from its start with no hops, at a time when a cart is just ahead
    const run = makeRun(C, W), r = run.rider; run.live = true;
    const t0 = when(t => { runCarts(q, t, carts); return carts.some(u => u > 80 && u < 140); });
    run.t = t0; refreshNear(C, r); r.rails = [q];
    const P = railAt(q, 20, {}); r.x = P.x; r.y = P.y; r.z = P.z; r.vx = P.tx * 380; r.vy = P.ty * 380; r.a = Math.atan2(P.ty, P.tx); r.s = q.s + 20; r.i = Math.round(r.s / STEP);
    startGrind(C, r, q, 20, 0, 380, P);
    const bails = [];
    for (let k = 0; k < 240 && r.bail <= 0; k++) { stepRun(run, { steer: 0, up: false, down: false, jump: false, grab: false, boost: false }); for (const e of r.events) if (e.k === 'bail') bails.push(e.why || e.msg); r.events.length = 0; }
    out.cartNoHop = bails; }
  // both bots on every course with movers; the pro hops a Couloir cart
  out.bots = {};
  for (const id of ['glass', 'couloir', 'pocket', 'hoodoo', 'lantern', 'coast', 'capital']) for (const skill of ['pro', 'clean']) {
    const { C, W } = get(id); SIM_W = W;
    const C2 = buildCourse(COURSES.find(c => c.id === id)), W2 = buildWorld(C2); SIM_W = W2;
    const run = makeRun(C2, W2), r = run.rider, mem = {}, names = [], bails = [];
    while (!run.done && run.t < 300) { stepRun(run, botInput(C2, r, skill, mem)); for (const e of r.events) { if (e.k === 'trick') names.push(e.name); if (e.k === 'bail') bails.push(e.why || e.msg); } r.events.length = 0; }
    out.bots[id + ' ' + skill] = { done: run.done, t: run.time, carts: names.filter(n => n === 'Cart Hop').length, moverBails: bails.filter(b => /sluice|drawbridge|portcullis|cart/.test(b)) };
  }
  return out;
})()`, sb);
let fail = 0;
const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) fail++; };
const j = (e) => JSON.stringify(e);
for (const k of ['sluice', 'drawbridge']) {
  const G = R[k];
  ok(!G.flat.bails.length && !G.flat.pops.includes(k), `${k} flat: ridden over (${j(G.flat)})`);
  ok(G.ramp.pops.includes(k) && !G.ramp.bails.length, `${k} rising: a ramp that launches (${j(G.ramp)})`);
  ok(G.up.bails.includes(k), `${k} up: a wall (${j(G.up)})`);
}
ok(R.geyser.blow.pops.includes('geyser'), `geyser blowing throws you (${j(R.geyser.blow)})`);
ok(!R.geyser.dormant.pops.includes('geyser'), `dormant geyser is just snow (${j(R.geyser.dormant)})`);
ok(!R.portc.up.bails.length, `portcullis up: ride under (${j(R.portc.up)})`);
ok(R.portc.half.bails.includes('portcullis'), `portcullis half, standing: smacked (${j(R.portc.half)})`);
ok(!R.portc.halfTuck.bails.length, `portcullis half, tucked: under it (${j(R.portc.halfTuck)})`);
ok(R.portc.shut.bails.includes('portcullis'), `portcullis shut: a wall (${j(R.portc.shut)})`);
ok(R.cartNoHop.includes('cart'), `a cart knocks a grinder who doesn't hop off the rail (${j(R.cartNoHop)})`);
for (const [k, b] of Object.entries(R.bots)) ok(b.done && !b.moverBails.length, `${k} finishes (${b.t ? b.t.toFixed(1) : 'DNF'} s), no mover bails ${j(b.moverBails)}${b.carts ? ', ' + b.carts + ' Cart Hop' : ''}`);
ok(R.bots['couloir pro'].carts > 0, 'the pro hops a Couloir cart');
process.exit(fail ? 1 : 0);
