// Headless: a straight test run with every prop from 48_props_inspo.js placed, ridden by both bots
// with the world built. Prints bails and which prop rails got grinded. node test/props_inspo.js
const fs = require('fs'), vm = require('vm');
const LOAD = require('./_load.js');
const sandbox = LOAD.sandbox();
let code = LOAD.simCode();
code += `
const script = 'w260 g0.25 s500 Pstairs@0 s600 Pwall@0 s700 Pwrap@0 s700 Pfest@0 s700 Pover@0 s800 Pwall@0:-1 s700 Pwrap@0:-1 s700';
const C = buildCourse({ id: 'props', name: 'props', script, seed: 5, tod: 'day' });
const W = buildWorld(C);
let fail = 0;
for (const skill of ['clean', 'pro']) {
  const run = makeRun(C, W), r = run.rider, mem = {}; r.hype = 0;
  const bails = [], hit = new Set(); let blades = 0;
  while (!run.done && run.t < 200) {
    stepRun(run, botInput(C, r, skill, mem));
    for (const e of r.events) { if (e.k === 'bail') bails.push((e.why || e.msg || '?') + '@' + r.s.toFixed(0)); if (e.k === 'grind' && e.on) hit.add(e.q); if (e.k === 'jump' && e.tag === 'blade') blades++; }
    r.events.length = 0;
  }
  console.log(skill.padEnd(6) + ' time ' + (run.done ? run.time.toFixed(2) : 'DNF') + ' bails ' + bails.length + ' ' + bails.join(' ') + ' | rails ' + hit.size + '/' + C.F.rail.length + ' props ' + C.F.prop.length + ' objects ' + W.ox.length + ' groomer launches ' + blades);
  if (!run.done || bails.length) fail = 1;
}
process.exit(fail);
`;
vm.runInContext(code, sandbox);
