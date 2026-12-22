// ==== 49_gen_forge.js ====
// The room forge (prototype, lab only): makes rooms that never existed by smashing two play rules together, then
// dressing the result in a material and light picked on their own. Used by genCourse (49_gen.js) in 'forge' mode.
//
// The ingredients are the ones the hand-built rooms are made of, taken apart:
//   FORGE_EL     elements: one short stretch of play (2-4 s), written as script tokens at a lateral position and lane
//                width. Each belongs to a family (rails, air, terrain, carve, jib) and says whether it needs the whole
//                width (a crevasse, a roller, a berm can't sit in one lane of a split)
//   FORGE_RULES  play rules: a palette of elements plus the modifiers that set the room's shape (ice, powder, a neck,
//                a bowl, staggered gorge benches, a ledge, a meander, a lane split). The rules echo the real rooms:
//                Trident's lanes, Ore Line's mounds, Icefall's crevasses, Lantern's berms, the rail gardens, the jib park
//   FORGE_MAT    materials: ground tint and pattern, edge kit, in-run scatter, doorway model, the lamp that lights it
// forgeRoom(rng, opt) picks two different rules. Their elements are interleaved (primary, secondary, primary...),
// their modifiers merged, and when one of them is the lane split every lane gets a discipline of its own from a
// different rule. The material is drawn apart from the rules, so ice crevasses can turn up in a mill yard.
// opt.phrase shapes the room: 'build' packs the elements, 'release' spaces a few with open snow, 'payoff' builds to
// one big moment (a big air over a crevasse, a mega kicker, a cliff huck) and leaves a run-out, 'start' and 'finish'
// add stands, a crowd and (finish) the big air. Everything is deterministic in the rng.

const FORGE_EL = {
  // ---- rails ----
  curve: { fam: 'rails', run(r, lat, lw) { const L = 500 + 50 * r.i(0, 6), d = Math.min(lw - 30, 50 + r.i(0, 40)), sd = r.sgn(); return [`R${L}@${lat - sd * d},${lat},${lat + sd * d},${lat + sd * Math.round(d / 2)}^3,5,6,4:gold`, `s${L + 80}`]; } },
  braid: { fam: 'rails', min: 70, run(r, lat, lw) { const L = 520 + 40 * r.i(0, 5), a = Math.min(lw - 25, 60); return [`R${L}@${lat - a},${lat - 18},${lat - a}^b`, `R${L}@${lat + a},${lat + 18},${lat + a}^b`, `s${L + 80}`]; } },
  wood: { fam: 'rails', run(r, lat, lw) { const L = 260 + 40 * r.i(0, 5), d = Math.min(lw - 30, 30); return [`R${L}@${lat - d},${lat + d}:wood`, `s${L + 160}`]; } },
  kink: { fam: 'rails', run(r, lat) { return [`R140@${lat}^k`, `s${420 + 40 * r.i(0, 3)}`]; } },
  // ---- air ----
  kick: { fam: 'air', run(r, lat) { return [`K${r.i(1, 2)}${r.f() < 0.3 ? 'w' : ''}@${lat}`, `s${480 + 40 * r.i(0, 3)}`]; } },
  lip: { fam: 'air', run(r, lat, lw) { const o = r.sgn() * Math.min(lw - 30, 40); return [`T${24 + r.i(0, 10)}@${lat + o}^${40 + r.i(0, 20)}`, 's60', `J${r.i(1, 2)}@${lat + o}`, `s${380 + 40 * r.i(0, 3)}`]; } },
  bridge: { fam: 'air', wide: true, run(r, lat, lw, C) { const b = 28; return ['Pchev@' + (lat - 50) + ':1', 'Pchev@' + (lat + 50) + ':-1', 's120', `X${40 + r.i(0, 3) * 5}@-600,${lat - b}`, `X${40 + r.i(0, 3) * 5}@${lat + b},600`, `s${520 + 40 * r.i(0, 3)}`]; } },
  bounce: { fam: 'air', run(r, lat) { return [`B@${lat}`, `s${360 + 40 * r.i(0, 2)}`]; } },
  // ---- terrain ----
  mounds: { fam: 'terrain', run(r, lat, lw) { const o = []; const n = r.i(3, 5); for (let k = 0; k < n; k++) o.push(`U${44 + r.i(0, 5) * 5}@${lat + Math.round((r.f() - 0.5) * Math.min(lw, 80))}^${6 + r.i(0, 3)}`, 's150'); o.push('s250'); return o; } },
  deck: { fam: 'terrain', run(r, lat) { return [`U70@${lat}^7:log`, 's120', `R140@${lat}:wood`, `s${320 + 40 * r.i(0, 3)}`]; } },
  tors: { fam: 'terrain', min: 60, run(r, lat, lw) { const a = Math.min(lw - 26, 55); return [`T${26 + r.i(0, 8)}@${lat - a}^${40 + r.i(0, 20)}`, 's260', `T${26 + r.i(0, 8)}@${lat + a}^${40 + r.i(0, 20)}`, `s${300 + 40 * r.i(0, 3)}`]; } },
  roller: { fam: 'terrain', wide: true, run(r) { return [`o${7 + r.i(0, 2)}`, `s${280 + 40 * r.i(0, 2)}`]; } },
  walls: { fam: 'terrain', wide: true, run(r) { const L = 500 + 100 * r.i(0, 3); return [`Q${L}l:45`, `Q${L}r:45`, `s${L}`]; } },
  pipe: { fam: 'terrain', wide: true, run(r) { const L = 900 + 100 * r.i(0, 4); return [`H${L}:30`, `s${L}`, `R140@0`, 's400']; } },
  // ---- carve ----
  berms: { fam: 'carve', wide: true, run(r) { const o = [], n = r.i(2, 4); let sd = r.sgn(); for (let k = 0; k < n; k++) { const off = r.f() < 0.25; o.push(`b${off ? -12 : 30 + 5 * r.i(0, 2)}${sd < 0 ? 'l' : 'r'}${25 + 5 * r.i(0, 3)}:${560 + 40 * r.i(0, 3)}`, `s${100 + 50 * r.i(0, 2)}`); sd = -sd; } return o; } },
  // ---- jib ----
  fence: { fam: 'jib', run(r, lat) { return [`Pfence@${lat}:${r.i(2, 4)}`, `s${420 + 40 * r.i(0, 2)}`]; } },
  log: { fam: 'jib', run(r, lat) { return [`Plog@${lat}`, `s${340 + 40 * r.i(0, 2)}`]; } },
  snowpipe: { fam: 'jib', run(r, lat) { return [`Ppipe@${lat}:2`, `s${420 + 40 * r.i(0, 2)}`]; } },
};
// the big moments a payoff room builds to (whole width)
const FORGE_BIG = {
  gapair: () => ['Pchev@-60:1', 'Pchev@60:-1', 's200', 'K3', 's300', 'X90', 's1000'],
  mega: () => ['K4', 's260', 'X110', 's1000'],
  huck: (r) => { const sd = r.sgn(); return [`D40@${sd < 0 ? '-600,15' : '-15,600'}`, 's900']; },
  bigair: () => ['K3', 's1000'],
};

const FORGE_RULES = {
  braid: { name: 'Rail Braid', els: ['curve', 'braid', 'wood', 'kink'], mods: ['meander'] },
  crevasse: { name: 'Crevasse Field', els: ['bridge', 'kick', 'lip'], mods: ['ice'] },
  garden: { name: 'Rock Garden', els: ['tors', 'lip', 'kick'], mods: ['gorge', 'pow'] },
  pump: { name: 'Spoil Pump', els: ['mounds', 'deck', 'roller'], mods: ['bowl'] },
  chicane: { name: 'Chicane', els: ['berms', 'kick', 'curve'], mods: ['neck'] },
  lanes: { name: 'Split Lanes', els: ['kick', 'curve', 'bounce'], mods: ['lanes'] },
  walls: { name: 'Wall Run', els: ['walls', 'pipe', 'kink'], mods: ['neck'] },
  shelf: { name: 'Cliff Shelf', els: ['kick', 'lip', 'wood'], mods: ['ledge'] },
  jib: { name: 'Jib Yard', els: ['fence', 'log', 'snowpipe', 'bounce', 'kick'], mods: ['bowl'] },
  // Matt (2026-12-15) on the first forge: "the twisty jagged canyon runs... are hard and fun!" A narrow run that snakes
  // between staggered rock benches on both sides, wind lips and kinks to hit between the turns. Picked more often
  canyon: { name: 'Canyon Run', els: ['lip', 'kick', 'kink', 'curve', 'bounce'], mods: ['gorge', 'twist', 'neck'], weight: 2.5 },
};

// materials: ground, edge, scatter, doorway, lamp. Edge rows and scatter are the room options of 47_rooms.js
const FORGE_MAT = {
  forest: { name: 'Pines', col: '#eef2fa', pat: 'powder', door: 'snowspruce2', lamp: 'lamppost',
    edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowspruce2', 'snowpine'], d0: 6, rows: 3, gap: 14, skip: 0.2 }], scatter: [{ m: ['snowdrift'], per: 4, w: 0.9 }] },
  rock: { name: 'Crags', col: '#e2e6f0', pat: 'sastrugi', door: 'snowrock2', lamp: 'beacon_r',
    edge: [{ m: ['snowrock0', 'snowrock1', 'snowrock2', 'snowrock1', 'snowdrift'], d0: 8, rows: 2, gap: 24, rowGap: 22, skip: 0.35, jit: 20 }], scatter: [{ m: ['snowdrift', 'iceplate1'], per: 5, w: 0.9 }] },
  ice: { name: 'Seracs', col: '#c8dce6', pat: 'ice', door: 'serac', lamp: 'beacon_t',
    edge: [{ m: ['serac', 'serac', 'snowrock2'], d0: 12, rows: 3, gap: 14, rowGap: 18, skip: 0.2 }], scatter: [{ m: ['iceplate0', 'iceplate1', 'iceplate2'], per: 8, w: 0.8 }] },
  works: { name: 'Spoil Works', col: '#b8b4cc', pat: 'ore', door: 'spoilheap', lamp: 'lamppost_s',
    edge: [{ m: ['spoilheap', 'spoilheap', 'snowrock1', 'woodpile'], d0: 30, rows: 2, gap: 34, skip: 0.35, jit: 30 }], scatter: [{ m: ['snowdrift'], per: 3, w: 0.9 }] },
  resort: { name: 'Park', col: '#f6faff', pat: 'cord', door: 'parkflag2', lamp: 'lamppost_w',
    edge: [{ m: ['snowdrift', 'snowdrift', 'snowman', 'snowrock0'], d0: 6, rows: 1, gap: 36, skip: 0.4, jit: 20 }], rows: [{ m: ['parkflag', 'parkflag2'], step: 90, lats: ['L', 'R'], d: 10 }] },
  mill: { name: 'Timber Yard', col: '#e0d0d8', pat: 'yard', door: 'woodpile', lamp: 'lamppost_s',
    edge: [{ m: ['prop_logpile', 'woodpile', 'prop_logstack', 'woodpile'], d0: 10, rows: 1, gap: 60, skip: 0.25, jit: 12 }, { m: ['snowspruce0', 'snowspruce1'], d0: 60, rows: 2, gap: 20, skip: 0.3 }] },
  glass: { name: 'Glass', col: '#a8c8e8', pat: 'glass', wallPat: 'glass', door: 'wing', lamp: 'beacon_t',
    edge: [{ m: ['serac', 'snowdrift', 'snowrock1'], d0: 20, rows: 2, gap: 20, skip: 0.35, jit: 16 }], scatter: [{ m: ['iceplate0', 'iceplate2'], per: 6, w: 0.8 }] },
};
// a rule's home materials; it takes another one a third of the time
const FORGE_HOME = { braid: ['resort', 'mill'], crevasse: ['ice', 'rock'], garden: ['rock', 'forest'], pump: ['works', 'mill'], chicane: ['forest', 'resort'],
  lanes: ['forest', 'glass'], walls: ['glass', 'ice'], shelf: ['rock', 'ice'], jib: ['resort', 'mill'], canyon: ['rock', 'ice', 'forest'] };

function forgeR(rng) {
  return { f: rng, i: (a, b) => a + Math.floor(rng() * (b - a + 1)), sgn: () => (rng() < 0.5 ? -1 : 1), pick: a => a[Math.floor(rng() * a.length)] };
}

// one forged room: { key, name, recipe, toks, def, entry, len, turn, phrase }
function forgeRoom(rng, opt) {
  const r = forgeR(rng), phrase = opt.phrase || 'build', keys = Object.keys(FORGE_RULES);
  const wpick = list => { let t = 0; const w = list.map(k => (t += FORGE_RULES[k].weight || 1)); const x = r.f() * t; return list[w.findIndex(v => v >= x)]; };
  const A = opt.rules ? opt.rules[0] : wpick(keys);
  let B = opt.rules ? opt.rules[1] : wpick(keys.filter(k => k !== A));
  const RA = FORGE_RULES[A], RB = FORGE_RULES[B];
  const mods = new Set([...RA.mods, ...RB.mods]);
  // pairs that fight: a neck has no room for lanes, a bowl and a neck cancel, a ledge has no second edge for gorge benches
  // a canyon wins over a lane split (the split rule still lends its elements); any other room without lanes or a
  // ledge turns into a canyon a third of the time
  if (mods.has('twist')) mods.delete('lanes');
  else if (!mods.has('lanes') && !mods.has('ledge') && r.f() < 0.33) { mods.add('gorge'); mods.add('twist'); }
  if (mods.has('lanes')) { mods.delete('neck'); mods.delete('gorge'); mods.delete('ledge'); }
  if (mods.has('gorge')) mods.add('twist'); // a gorge always snakes: the straight ones were the dull ones
  if (mods.has('neck') && mods.has('bowl')) mods.delete(r.f() < 0.5 ? 'neck' : 'bowl');
  if (mods.has('ledge')) { if (A === 'canyon' || B === 'canyon') mods.delete('ledge'); else mods.delete('gorge'); }
  if (mods.has('ice') && mods.has('pow')) mods.delete(r.f() < 0.5 ? 'ice' : 'pow');
  const lanes = mods.has('lanes');
  const w = lanes ? 340 + 20 * r.i(0, 2) : mods.has('neck') ? 200 + 10 * r.i(0, 2) : mods.has('bowl') ? 320 + 20 * r.i(0, 2) : 240 + 20 * r.i(0, 2);
  const hw = w / 2, g = +(0.28 + 0.02 * r.i(0, 4)).toFixed(2), surf = mods.has('ice') ? 'ice' : mods.has('pow') ? 'pow' : 'pack';
  const home = FORGE_HOME[A], matKey = opt.mat || (r.f() < 0.67 ? r.pick(home) : r.pick(Object.keys(FORGE_MAT))), mat = FORGE_MAT[matKey];
  // how many elements and how much open snow between them
  const nEl = { build: r.i(6, 8), payoff: r.i(4, 5), release: r.i(2, 3), start: r.i(4, 6), finish: r.i(4, 5) }[phrase];
  // in a canyon the snow between elements is a bend: the run snakes, so the benches come at you from both sides
  let tw = r.sgn();
  const gap = () => {
    const open = phrase === 'release' ? 700 + 100 * r.i(0, 6) : 40 * r.i(1, 4);
    if (!mods.has('twist')) return open;
    tw = -tw; const deg = 18 + 4 * r.i(0, 4), rad = 420 + 40 * r.i(0, 5), bank = r.f() < 0.5 ? 'b' + (14 + 4 * r.i(0, 3)) : '';
    return open > 300 ? [`${bank}${tw < 0 ? 'l' : 'r'}${deg}:${rad}`, 's' + (open - 300)] : [`${bank}${tw < 0 ? 'l' : 'r'}${deg}:${rad}`];
  };
  const pushGap = () => { const g = gap(); if (Array.isArray(g)) toks.push(...g); else toks.push('s' + g); };
  const toks = [];
  if (mods.has('meander')) toks.push('M9:1300');
  if (phrase === 'start') { const so = Math.round(hw + 95); toks.push(`Pstand@-${so}:-1`, `Pstand@${so}`, 's250', 'x', 's150'); }
  // the element list: interleave the two rules (primary twice as often)
  const pickEl = (palette, laneOK) => { const c = palette.filter(e => FORGE_EL[e] && (!laneOK || !FORGE_EL[e].wide)); return c.length ? r.pick(c) : 'kick'; };
  if (lanes) {
    // two or three lanes, each its own discipline: lane k takes rule k's palette (the other rule, then the third)
    const n = hw >= 175 ? 3 : 2, ihw = n === 3 ? 28 : 36, c = n === 3 ? Math.round(hw * 0.4) : 0;
    const lats = n === 3 ? [-Math.round((c + ihw + hw) / 2), 0, Math.round((c + ihw + hw) / 2)] : [-Math.round((ihw + hw) / 2), Math.round((ihw + hw) / 2)];
    const lw = n === 3 ? Math.min(c - ihw, Math.round((hw - c - ihw) / 2)) : Math.round((hw - ihw) / 2);
    const other = A === 'lanes' ? B : A, third = r.pick(keys.filter(k => k !== 'lanes' && k !== other));
    const pals = [FORGE_RULES[other].els, FORGE_RULES[third].els, FORGE_RULES[other].els.concat(FORGE_RULES[third].els)];
    // each lane's elements as [ds, tokens], merged in order of ds (a token placed at the current s; the s tokens
    // between them come from the merge)
    const items = [];
    lats.forEach((lt, k) => {
      let ds = 200;
      for (let j = 0; j < nEl; j++) {
        const el = FORGE_EL[pickEl(pals[k % pals.length], true)];
        if (el.min && lw < el.min) continue;
        const tk = el.run(r, lt, lw), body = tk.filter(t => !/^s\d+$/.test(t)), adv = tk.reduce((a, t) => a + (/^s\d+$/.test(t) ? +t.slice(1) : 0), 0);
        // an element's own spacing (like T then s60 then J) is kept by splitting at its s tokens
        let off = 0; for (const t of tk) { if (/^s\d+$/.test(t)) off += +t.slice(1); else items.push([ds + off, t]); }
        ds += adv + gap();
      }
    });
    // islands between the lanes, over the whole stretch
    const L = Math.max(...items.map(q => q[0])) + 500;
    const isl = n === 3 ? [`i${L}@${-c}:${ihw}`, `i${L}@${c}:${ihw}`] : [`i${L}@0:${ihw}`];
    toks.push('s100', ...isl);
    items.sort((a, b) => a[0] - b[0]);
    let at = 0;
    for (const [ds, t] of items) { const d = Math.round((ds - at) / 4) * 4; if (d > 0) toks.push('s' + d); at += Math.max(0, d); toks.push(t); }
    toks.push('s' + Math.max(200, L - at + 200));
  } else {
    for (let j = 0; j < nEl; j++) {
      const pal = (j % 3 === 1 ? RB : RA).els, name = pickEl(pal, false), el = FORGE_EL[name];
      const lat = el.wide ? 0 : Math.round((r.f() - 0.5) * (hw - 60));
      const lw = el.wide ? hw : Math.max(40, hw - Math.abs(lat));
      if (el.min && lw < el.min) { toks.push(...FORGE_EL.kick.run(r, lat, lw)); continue; }
      toks.push(...el.run(r, lat, lw));
      if (j < nEl - 1) pushGap();
    }
  }
  if (phrase === 'payoff' || phrase === 'finish') {
    const big = phrase === 'finish' ? r.pick(['mega', 'gapair', 'bigair']) : r.pick(mods.has('ledge') || lanes ? ['bigair'] : ['gapair', 'huck', 'bigair', 'gapair']);
    toks.push('s200', 'w' + Math.max(240, w), ...FORGE_BIG[big](r));
  }
  if (phrase === 'finish') toks.push('g0.2', 'x', `Pstand@-${Math.round(hw + 95)}:-1`, `Pstand@${Math.round(hw + 95)}`, 's900');
  else toks.push('s300');
  // whole-room shape modifiers, written after the length is known
  const len = toks.reduce((a, t) => a + (/^s\d+$/.test(t) ? +t.slice(1) : 0), 0) + toks.reduce((a, t) => { const m = t.match(/^(b-?\d+)?[lr](\d+):(\d+)$/); return a + (m ? +m[2] * Math.PI / 180 * +m[3] : 0); }, 0);
  const pre = [];
  // canyon walls: tall, jagged (staggered benches stepping in 50-80), ice in an icy room, nearly the whole room long
  const iceW = surf === 'ice' || matKey === 'ice' || matKey === 'glass' ? ':ice' : '';
  if (mods.has('gorge')) { const gl = Math.round(len * 0.92); pre.push(`G${gl}l^${130 + 10 * r.i(0, 4)}${iceW}~${50 + 10 * r.i(0, 3)}`, `G${gl}r^${130 + 10 * r.i(0, 4)}${iceW}~${50 + 10 * r.i(0, 3)}`); }
  if (mods.has('ledge')) pre.push(`E${Math.round(len * 0.7)}${r.sgn() < 0 ? 'l' : 'r'}:200`);
  const allToks = pre.concat(toks);
  let turn = 0; for (const t of allToks) { const m = t.match(/^(b-?\d+)?([lr])(\d+):(\d+)$/); if (m) turn += (m[2] === 'l' ? -1 : 1) * +m[3]; }
  // the look: material ground and kit, a doorway, light by the theme (lamps of the material's kind at night)
  const def = { col: mat.col, tint: 0.35, pat: mat.pat, clear: true, threshold: mat.door, edge: mat.edge, scatter: mat.scatter, rows: mat.rows };
  if (mat.wallPat) def.wallPat = mat.wallPat;
  if (opt.tod === 'night') def.lamps = [{ m: [mat.lamp], step: 360, d: 22, both: phrase !== 'release' }];
  if (opt.amb) def.amb = opt.amb;
  const name = mat.name + ': ' + RA.name + ' × ' + RB.name;
  return { key: 'f' + opt.k + '_' + A + '_' + B, name, recipe: { rules: [A, B], mods: [...mods], mat: matKey, w, surf }, toks: allToks, def,
    entry: { w, g, t: surf, M: 'M0' }, len: Math.round(len), turn: ((turn % 360) + 540) % 360 - 180, phrase, tod: opt.tod, src: 'forge' };
}
