#!/usr/bin/env node
// pl: one command for looking at Powderline the way a player sees it, and for checking a change.
// Full guide: docs/tools.md. Run `node tools/pl.js help`.
//
// Headless (plain node, runs anywhere, reads src/ directly):
//   list <course>            what is where: rooms, props (tok#n), kickers, rails, crevasses ... with s and lat
//   audit [--course c]       prop catalogue: unplaced props and models, solids on the natural line, crossings
//                            whose ends stop at the piste edge, what the bots hit
//   line [--course c]        clearable-line report: per room, does the pro bot find a clean line (0 bails)?
//   pack                     ./build.sh, then tar the working tree + index.html into build/sync.tgz (for a
//                            cloud thread: stage that one file, untar, run the render commands there)
// Render (needs Chrome + Playwright; reads the built index.html):
//   shoot <course> <target>  one frame as the player sees it (or centred on the target), zoom, time of day,
//                            overlays, phone bezel, temporary script edits
//   shots <file.json>        many shots in one browser, optional grid sheet
//   live <course> --s N      the real game with HUD, pro bot riding, paused at a flip/grab/stomp/rail (hero shots)
//   clip <course> <target>   a video clip (MP4 + GIF) of the bot riding, stepped clock, optional moment, A/B
//                            side by side (--vs, --vs-ref, --wind both), --hud for the real game with its HUD
//   mockcmp <course> <target> --mock <layer.js | image.png> [--mock-crop x,y,w,h]   mock and game side by side
//   compare <a.png> <b.png> [...] --labels a,b               side-by-side any images
//   sheet props              every prop on a flat strip, labelled, one contact sheet
//   turn <model,model,...>   models side by side, turned to 8 angles in the game's own baked sprites (A/B a model,
//                            check a carved one); --views NAME adds the four drawn views of a carved prop (34_views.js)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const PLX_SRC = fs.readFileSync(path.join(__dirname, 'pl', 'plx.js'), 'utf8');

// ---------- args ----------
function parseArgs(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t.startsWith('--')) {
      const k = t.slice(2), nx = argv[i + 1];
      if (k.includes('=')) { const [kk, vv] = k.split('='); a[kk] = vv; }
      else if (nx == null || nx.startsWith('--')) a[k] = true;
      else { a[k] = nx; i++; }
    } else a._.push(t);
  }
  return a;
}
const num = (v) => (v == null || v === true ? undefined : +v);
const list = (v) => (v == null || v === true ? [] : String(v).split(',').map(s => s.trim()).filter(Boolean));
// --replace 'old=>new' (repeatable as 'a=>b;;c=>d')
const replaces = (v) => (v ? String(v).split(';;').map(p => p.split('=>')) : []);
// shot options from CLI args
function shotOpts(a, course) {
  const o = { course: course || a.course };
  for (const k of ['s', 'pct', 'lat', 'zoom', 'ahead', 'px', 'riderLat', 'ang', 'frames', 'at', 'untilSkip', 'untilDelay']) if (a[k] != null) o[k] = num(a[k]);
  for (const k of ['room', 'prop', 'feat', 'model', 'tod', 'cam', 'bot', 'frame', 'title', 'script', 'until', 'glow']) if (a[k] != null && a[k] !== true) o[k] = String(a[k]);
  if (a['rider-lat'] != null) o.riderLat = num(a['rider-lat']);
  if (a['until-skip'] != null) o.untilSkip = num(a['until-skip']);
  if (a['until-delay'] != null) o.untilDelay = num(a['until-delay']);
  if (a.view) o.view = String(a.view).split('x').map(Number);
  if (a.overlay) o.overlay = a.overlay === true ? ['all'] : list(a.overlay);
  if (a.bezel) o.bezel = true;
  if (a.anchor) o.anchor = true;
  if (a['no-room-light']) o.noRoomLight = true;
  if (a['no-caption']) o.caption = false;
  if (a.replace) o.replace = replaces(a.replace);
  return o;
}

// ---------- headless ----------
function headless() {
  const noop = () => {};
  const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop: noop }) : k === 'measureText' ? () => ({ width: 0 }) : noop, set: () => true });
  const sb = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
  vm.createContext(sb);
  const files = fs.readdirSync(path.join(ROOT, 'vendor')).filter(f => f.endsWith('.js')).sort().map(f => 'vendor/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'src')).filter(f => f.endsWith('.js') && !/^(60|70|72|80|85|90)_/.test(f)).sort().map(f => 'src/' + f));
  vm.runInContext(files.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + '\n' + PLX_SRC, sb, { filename: 'game+plx' });
  return (code) => vm.runInContext(code, sb);
}

function cmdList(a) {
  const ev = headless(), id = a._[1] || a.course;
  if (!id) throw new Error('usage: pl list <course> [--type prop,room,kick,rail,crack,drop,gate,island,secret] [--json]');
  sbSet(ev, { id, types: list(a.type) });
  const R = JSON.parse(ev(`(() => { const ci = PLX.courseIndex(ARG.id), C = buildCourse(COURSES[ci]);
    let T = PLX.targets(C); if (ARG.types.length) T = T.filter(t => ARG.types.includes(t.type));
    return JSON.stringify({ id: C.def.id, name: C.def.name, tod: C.def.tod, len: Math.round(C.finishS), T }); })()`));
  if (a.json) return console.log(JSON.stringify(R, null, 1));
  console.log(`${R.name} (${R.id}, ${R.tod}) finish at s ${R.len}`);
  for (const t of R.T) {
    const extra = [t.s1 != null ? '..' + Math.round(t.s1) : '', t.lat ? '@' + Math.round(t.lat) : '', t.room ? ' [' + t.room + ']' : '', t.size ? ' K' + t.size : '', t.len ? ' len ' + t.len : '', t.h ? ' h ' + t.h : '', t.roles ? ' ' + t.roles.join('/') : '', t.village ? ' village' : ''].join('');
    console.log(`  ${t.type.padEnd(6)} ${t.id.padEnd(14)} s ${String(Math.round(t.s)).padStart(5)}${extra}`);
  }
}
const sbSet = (ev, obj) => ev('var ARG = ' + JSON.stringify(obj) + ';');

function cmdAudit(a) {
  const ev = headless();
  sbSet(ev, { course: a.course || null, margin: num(a.margin) || 24, near: num(a.near) || 10 });
  const R = JSON.parse(ev(`(() => {
    const cis = ARG.course ? [PLX.courseIndex(ARG.course)] : COURSES.map((c, i) => i);
    const placed = {}, models = new Set(), per = [];
    for (const ci of cis) {
      const C = buildCourse(COURSES[ci]), W = buildWorld(C);
      for (const p of C.F.prop) placed[p.kind] = (placed[p.kind] || 0) + 1;
      for (const m of W.models) if (m.name) models.add(m.name.replace(/@night$/, ''));
      // the natural line: the pro bot with no scenery in (it doesn't steer round props, so this is where you'd ride)
      const nat = PLX.ride(C, null, 'pro'), natC = PLX.ride(C, null, 'clean');
      const onLine = [];
      for (const q of PLX.solidPieces(C)) {
        const gp = Math.abs(q.lat - PLX.latOn(nat.path, q.s)) - q.r, gc = Math.abs(q.lat - PLX.latOn(natC.path, q.s)) - q.r;
        if (Math.min(gp, gc) < ARG.near) onLine.push(Object.assign(q, { s: Math.round(q.s), lat: Math.round(q.lat), gapPro: Math.round(gp), gapClean: Math.round(gc), room: PLX.roomName(C, q.s), intended: q.roles.some(r => r === 'obstacle' || r === 'shortcut-gate' || r === 'line'), grind: q.roles.includes('grindable') }));
      }
      // room scenery (not from a prop) that is solid and sits on the piste
      const roomSolids = [];
      const propXY = new Set();
      for (let o = 0; o < W.ox.length; o++) {
        if (!(W.ocol[o] > 0) || (W.ofl[o] & (OB_NOCOL | OB_HANG))) continue;
        const q = locateAny(C, W.ox[o], W.oy[o]); if (q.i < 0) continue;
        const hw = C.hw[q.i]; if (Math.abs(q.lat) > hw) continue;
        const nm = W.models[W.om[o]].name || '?'; if (/^prop_/.test(nm)) continue;
        // villages and tree islands are streets by design: the no-scenery line runs through them, so skip them
        const rm = roomAt(C, q.s); if ((rm && rm.village) || C.F.island.some(i => q.s > i.s0 - 40 && q.s < i.s1 + 40)) continue;
        const g = Math.abs(q.lat - PLX.latOn(nat.path, q.s)) - W.ocol[o];
        if (g < ARG.near) roomSolids.push({ m: nm, s: Math.round(q.s), lat: Math.round(q.lat), gapPro: Math.round(g), room: PLX.roomName(C, q.s) });
      }
      const withW = ['clean', 'pro'].map(k => PLX.ride(C, W, k));
      per.push({ id: C.def.id, name: C.def.name, onLine, roomSolids, crossings: PLX.crossings(C, ARG.margin),
        bots: withW.map(R => ({ skill: R.skill, time: R.time && +R.time.toFixed(1), bails: R.bails })) });
    }
    const unplaced = Object.keys(PROPS).filter(k => !placed[k]).map(k => ({ key: k, tok: PLX.tokOf(k), token: PROPS[k].token, roles: PROPS[k].role || [], what: PROPS[k].what }));
    const propModels = Object.keys(MODEL_DEFS).filter(n => /^prop_/.test(n));
    const unusedModels = ARG.course ? [] : propModels.filter(n => !models.has(n) && !/\\d+$/.test(n));
    return JSON.stringify({ placed, unplaced, unusedModels, per });
  })()`));
  if (a.json) return console.log(JSON.stringify(R, null, 1));
  const out = [];
  out.push('# Prop audit' + (a.course ? ' (' + a.course + ')' : ''));
  out.push('\n## Catalogue');
  out.push('Placed (all courses checked): ' + Object.entries(R.placed).sort().map(([k, v]) => k + ' ' + v).join(', '));
  out.push(`\n**Unplaced props (${R.unplaced.length})** — built in PROPS but no course places them:`);
  for (const u of R.unplaced) out.push(`- \`${u.token}\` ${u.key} [${u.roles.join('/')}]: ${u.what}`);
  if (R.unusedModels.length) out.push(`\n**prop_ models never placed in any world (${R.unusedModels.length}):** ` + R.unusedModels.join(', ') + '\n(some are parts of props built per use; check before calling them unused)');
  for (const c of R.per) {
    out.push(`\n## ${c.name} (${c.id})`);
    out.push('Bots with scenery: ' + c.bots.map(b => `${b.skill} ${b.time ?? 'DNF'} s, ${b.bails.length} bails` + (b.bails.length ? ' (' + b.bails.map(x => x.why + '@' + x.s + (x.room ? ' ' + x.room : '')).join(', ') + ')' : '')).join('; '));
    const un = c.onLine.filter(q => !q.intended && !q.grind), gr = c.onLine.filter(q => !q.intended && q.grind), it = c.onLine.filter(q => q.intended);
    out.push(`\n**Solid prop pieces on the natural line** (within ${num(a.near) || 10} u of where the bots ride with no scenery): ${c.onLine.length}`);
    if (un.length) { out.push('Not an obstacle by role (placed on the line by accident?):'); for (const q of un) out.push(`- ${q.prop} ${q.m} s ${q.s} @${q.lat} r ${q.r}${q.room ? ' [' + q.room + ']' : ''}: gap pro ${q.gapPro}, clean ${q.gapClean}  → pl shoot ${c.id} --prop ${q.prop} --overlay line,solids,props`); }
    if (gr.length) { out.push('Solid part of a grindable prop (hydrant, post, tower): check it doesn\'t block the way on or off:'); for (const q of gr) out.push(`- ${q.prop} ${q.m} s ${q.s} @${q.lat}${q.room ? ' [' + q.room + ']' : ''} gap pro ${q.gapPro}, clean ${q.gapClean}`); }
    if (it.length) { out.push('Obstacles / gates by role (meant to be ridden round or through):'); for (const q of it) out.push(`- ${q.prop} ${q.m} s ${q.s} @${q.lat}${q.room ? ' [' + q.room + ']' : ''} gap pro ${q.gapPro}, clean ${q.gapClean}`); }
    if (c.roomSolids.length) {
      const g = {}; for (const q of c.roomSolids) (g[q.m + (q.room ? ' [' + q.room + ']' : '')] = g[q.m + (q.room ? ' [' + q.room + ']' : '')] || []).push(q.s);
      out.push(`\n**Room scenery, solid, on the piste and on the natural line:** ${c.roomSolids.length}`);
      for (const [k, ss] of Object.entries(g)) out.push(`- ${k}: s ${ss.slice(0, 8).join(', ')}${ss.length > 8 ? ' … (' + ss.length + ')' : ''}`);
    }
    if (c.crossings.length) {
      out.push(`\n**Crossing props** (reach past each piste edge; under ${num(a.margin) || 24} u means it stops dead at the edge):`);
      for (const x of c.crossings) out.push(`- ${x.ok ? 'ok ' : 'FIX'} ${x.prop} s ${x.s} hw ${x.hw}: left ${x.reachL}, right ${x.reachR}${x.ok ? '' : '  → pl shoot ' + c.id + ' --prop ' + x.prop + ' --zoom 0.6 --overlay edge,props'}`);
    }
  }
  out.push('\nRemember (Matt): a bot hitting something is not a reason to cut it. Fix placement only when a prop sits on the line by accident or no clean line exists (pl line).');
  console.log(out.join('\n'));
}

function cmdLine(a) {
  const ev = headless();
  sbSet(ev, { course: a.course || null, world: !a['no-world'] });
  const R = JSON.parse(ev(`(() => {
    const cis = ARG.course ? [PLX.courseIndex(ARG.course)] : COURSES.map((c, i) => i);
    return JSON.stringify(cis.map(ci => {
      const C = buildCourse(COURSES[ci]), W = ARG.world ? buildWorld(C) : null;
      const rides = ['pro', 'clean'].map(k => PLX.ride(C, W, k));
      let secs = (roomsOf(C) || []).map(r => ({ name: r.name, s0: r.s0, s1: Math.min(r.s1, C.finishS) }));
      if (!secs.length) { const cut = [0, ...C.F.gate.map(g => g.s), C.finishS]; for (let k = 0; k < cut.length - 1; k++) secs.push({ name: 'S' + (k + 1), s0: cut[k], s1: cut[k + 1] }); }
      if (secs.length && secs[0].s0 > 0) secs.unshift({ name: '(start)', s0: 0, s1: secs[0].s0 });
      return { id: C.def.id, name: C.def.name, rides: rides.map(r => ({ skill: r.skill, time: r.time && +r.time.toFixed(1), score: r.score, bails: r.bails.length, grinds: r.grinds })),
        secs: secs.map(sc => {
          const T = PLX.targets(C).filter(t => t.s >= sc.s0 && t.s < sc.s1);
          const per = rides.map(r => { const b = r.bails.filter(x => x.s >= sc.s0 && x.s < sc.s1); const p = r.path.filter(x => x.s >= sc.s0 && x.s < sc.s1); return { skill: r.skill, bails: b, t: p.length ? +(p[p.length - 1].t - p[0].t).toFixed(1) : 0, air: p.filter(x => x.air).length, rail: p.filter(x => x.rail).length, n: p.length }; });
          return { name: sc.name, s0: Math.round(sc.s0), s1: Math.round(sc.s1), kicks: T.filter(t => t.type === 'kick').length, rails: T.filter(t => t.type === 'rail').length, props: T.filter(t => t.type === 'prop').map(t => t.id), per };
        }) };
    }));
  })()`));
  if (a.json) return console.log(JSON.stringify(R, null, 1));
  const out = ['# Clearable-line report' + (a['no-world'] ? ' (no scenery)' : ' (scenery in)'),
    'A room is CLEAR when the pro bot rides it with 0 bails: a skilled player has a clean line. Clean-bot bails are',
    'shown for colour only; they are not a reason to cut or soften content (Matt: hard is fine, boring is worse).'];
  for (const c of R) {
    out.push(`\n## ${c.name} (${c.id}) — ` + c.rides.map(r => `${r.skill} ${r.time ?? 'DNF'} s, ${r.bails} bails, ${r.grinds} grinds`).join('; '));
    out.push('| room | s | time (pro) | kick/rail | pro | clean | air% / rail% (pro) |');
    out.push('|---|---|---:|---:|---|---|---|');
    for (const s of c.secs) {
      const P = s.per[0], Cl = s.per[1];
      const v = P.bails.length ? '✗ ' + P.bails.map(b => b.why + '@' + b.s).join(', ') : 'CLEAR';
      const cv = Cl.bails.length ? Cl.bails.length + ' (' + Cl.bails.map(b => b.why).join(', ') + ')' : '0';
      out.push(`| ${s.name} | ${s.s0}–${s.s1} | ${P.t} | ${s.kicks}/${s.rails} | ${v} | ${cv} | ${P.n ? Math.round(100 * P.air / P.n) : 0}% / ${P.n ? Math.round(100 * P.rail / P.n) : 0}% |`);
    }
    const bad = c.secs.filter(s => s.per[0].bails.length);
    if (bad.length) out.push('Not clear for the pro: ' + bad.map(s => s.name).join(', ') + `. Look: pl shoot ${c.id} --s <bail s> --overlay line,solids,props`);
  }
  console.log(out.join('\n'));
}

function cmdPack() {
  cp.execSync('./build.sh', { cwd: ROOT, stdio: 'inherit' });
  const files = cp.execSync('git ls-files; git ls-files --others --exclude-standard', { cwd: ROOT }).toString().split('\n').filter(f => f && fs.existsSync(path.join(ROOT, f)));
  fs.writeFileSync(path.join(ROOT, 'build', 'sync.list'), files.concat(['index.html']).join('\n'));
  cp.execSync('tar -czf build/sync.tgz -T build/sync.list', { cwd: ROOT });
  console.log('wrote build/sync.tgz (' + files.length + ' files + index.html). Cloud: stage it, then `mkdir -p ~/pl && tar -xzf <staged>/build/sync.tgz -C ~/pl`');
}

// ---------- browser ----------
function findPlaywright() {
  const tries = [process.env.PL_PLAYWRIGHT, 'playwright', '/opt/node-tools/node_modules/playwright', '/opt/node22/lib/node_modules/playwright', path.join(ROOT, 'node_modules', 'playwright')].filter(Boolean);
  for (const t of tries) { try { return require(t); } catch (e) { /* next */ } }
  throw new Error('Playwright not found. Render commands run where Chrome + Playwright are (the cloud container has both). Set PL_PLAYWRIGHT to its path. Headless commands (list, audit, line) need neither.');
}
function findChrome() {
  const tries = [process.env.PL_CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
  return tries.find(t => fs.existsSync(t));
}
function htmlPath(a) {
  const p = a.html ? path.resolve(a.html) : path.join(ROOT, 'index.html');
  if (!fs.existsSync(p)) throw new Error('no ' + p + ': run ./build.sh first (or pass --html)');
  const srcT = Math.max(...fs.readdirSync(path.join(ROOT, 'src')).map(f => fs.statSync(path.join(ROOT, 'src', f)).mtimeMs));
  if (!a.html && fs.existsSync(path.join(ROOT, 'build.sh')) && srcT > fs.statSync(p).mtimeMs) {
    try { cp.execSync('./build.sh', { cwd: ROOT, stdio: 'ignore' }); console.error('(rebuilt index.html: src/ was newer)'); }
    catch (e) { console.error('WARNING: index.html is older than src/ and ./build.sh failed here; shooting the old build'); }
  }
  return p;
}
// pl zscan <course> [--every 1] [--top 6] [--zoom 1] [--throttle 4]: whole-object sort vs per-pixel depth (src/66_zbuf.js)
async function cmdZscan(a) {
  const course = a._[1] || 'first';
  const dir = a.outdir || path.join(defaultDir(), 'zscan');
  fs.mkdirSync(dir, { recursive: true });
  await withGame(a, async (page) => {
    if (a.throttle) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +a.throttle }); }
    const r = await page.evaluate((o) => { try { return PLX.zscan(o); } catch (e) { return { error: e.message + ' ' + e.stack }; } }, { course, every: a.every, top: a.top, zoom: a.zoom, until: a.until, from: a.from, reps: a.reps, pairs: !!a.pairs, pairShots: a['pair-shots'] ? String(a['pair-shots']) : null, probe: a.probe ? String(a.probe).split(',').map(Number) : null });
    if (r.error) throw new Error(r.error);
    const sum = { course: r.course, frames: r.frames, view: r.view, throttle: +(a.throttle || 1), msSortMedP90: r.msOff.map(x => +x.toFixed(2)), msDepthMedP90: r.msOn.map(x => +x.toFixed(2)), firstBakeMs: Math.round(r.prepMs), worst: [] };
    for (let k = 0; k < r.worst.length; k++) {
      const f = r.worst[k], file = path.join(dir, r.course + '_' + String(k + 1).padStart(2, '0') + '_s' + f.s + '.png');
      const url = await compose(page, [{ url: f.A, label: 'sorted (now)' }, { url: f.B, label: 'depth buffer' }], { height: r.view[1] * 2, title: r.course + ' s ' + f.s + ' (' + f.room + ') t ' + f.t + ' s: ' + f.n + ' px differ' });
      writePng(file, url);
      sum.worst.push({ file, s: f.s, room: f.room, t: f.t, px: f.n, box: f.box, ms: f.ms.map(x => +x.toFixed(2)), flushes: f.flushes });
    }
    if (a['pair-shots']) for (const [k, v] of Object.entries(r.pairs)) if (v.shot) {
      const [x0, y0, x1, y1] = v.shot.box, pad = 24, crop = [Math.max(0, x0 - pad), Math.max(0, y0 - pad), 0, 0];
      crop[2] = Math.min(r.view[0], x1 + pad) - crop[0]; crop[3] = Math.min(r.view[1], y1 + pad) - crop[1];
      const file = path.join(dir, 'pair_' + r.course + '_' + k.replace(/[^\w]+/g, '_') + '.png');
      writePng(file, await compose(page, [{ url: v.shot.A, crop, label: 'sorted' }, { url: v.shot.B, crop, label: 'depth' }], { height: Math.max(300, crop[3] * 4), title: r.course + ' s ' + v.shot.s + ': ' + k }));
      v.file = file;
    }
    if (a.pairs) sum.pairs = Object.entries(r.pairs).sort((x, y) => y[1].px - x[1].px).slice(0, +(a.pairs) > 1 ? +a.pairs : 40).map(([k, v]) => k + '  ' + v.px + ' px in ' + v.frames + ' frames, s ' + v.s.join(' ') + (v.file ? '  ' + v.file : ''));
    console.log(JSON.stringify(sum, null, 1));
  });
}

async function withGame(a, fn) {
  const { chromium } = findPlaywright(), exe = findChrome();
  const browser = await chromium.launch(Object.assign({ args: ['--no-sandbox'] }, exe ? { executablePath: exe } : {}));
  const [vw, vh] = a.viewport || [390, 844];
  const ctx = await browser.newContext(Object.assign({ viewport: { width: vw, height: vh }, deviceScaleFactor: a.dpr || 1 }, a.touch ? { isMobile: true, hasTouch: true } : {}));
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' || /MISSING|plx/.test(m.text())) console.error('[page]', m.text()); });
  // the game loop must not run by itself: we step it
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; try { localStorage.clear(); } catch (e) {} });
  await page.goto('file://' + htmlPath(a), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.G, null, { timeout: 60000 });
  await page.addScriptTag({ content: PLX_SRC });
  // a mock layer monkey-patches the game: reload before the next shot
  page.fresh = async () => { await page.goto('file://' + htmlPath(a), { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.G, null, { timeout: 60000 }); await page.addScriptTag({ content: PLX_SRC }); };
  try { return await fn(page); }
  catch (e) { if (errs.length) console.error('page errors:', errs.slice(0, 5).join(' | ')); throw e; }
  finally { await browser.close(); }
}
const writePng = (file, url) => { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };
const outName = (o) => [o.course, o.room || o.prop || o.feat || o.model || (o.s != null ? 's' + o.s : o.pct != null ? o.pct + 'pct' : ''), o.zoom && o.zoom !== 1 ? 'z' + o.zoom : '', o.tod || '', o.glow || '', o.mock ? 'mock' : ''].filter(Boolean).join('_').replace(/[^\w.-]+/g, '-') + '.png';
const defaultDir = () => (fs.existsSync('/mnt/project-files') ? '/mnt/project-files/shots' : path.join(ROOT, 'build', 'shots'));

async function shootMany(page, shots) {
  const res = [];
  for (const o of shots) {
    if (o.mock && /\.js$/.test(o.mock)) o.mockSrc = fs.readFileSync(path.resolve(o.mock), 'utf8');
    if (typeof o.mockData === 'string') o.mockData = JSON.parse(fs.readFileSync(path.resolve(o.mockData), 'utf8'));
    const r = await page.evaluate((o) => { try { return PLX.shoot(o); } catch (e) { return { error: e.message }; } }, o);
    if (o.mockSrc) await page.fresh();
    if (r.error) throw new Error((o.name || outName(o)) + ': ' + r.error);
    res.push(r);
  }
  return res;
}
// compose images (data URLs or file paths) in the page: a row, or a grid with cols
async function compose(page, items, opt) {
  const imgs = items.map(it => ({ label: it.label || '', crop: it.crop || null, url: it.url || 'data:image/png;base64,' + fs.readFileSync(it.file).toString('base64') }));
  return page.evaluate(async ({ imgs, opt }) => {
    let els = await Promise.all(imgs.map(i => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('bad image ' + i.label)); im.src = i.url; })));
    // crop [x, y, w, h] in source pixels (pick one panel out of a mock sheet)
    els = els.map((e, i) => { let k = imgs[i].crop; if (!k) return e;
      k = [Math.max(0, k[0]), Math.max(0, k[1])]; k.push(Math.min(imgs[i].crop[2], e.width - k[0]), Math.min(imgs[i].crop[3], e.height - k[1]));
      if (k[2] <= 0 || k[3] <= 0) throw new Error('crop is outside the ' + e.width + 'x' + e.height + ' image'); const c = document.createElement('canvas'); c.width = k[2]; c.height = k[3]; c.getContext('2d').drawImage(e, k[0], k[1], k[2], k[3], 0, 0, k[2], k[3]); return c; });
    const cols = opt.cols || els.length, rows = Math.ceil(els.length / cols), gap = 12, lh = imgs.some(i => i.label) ? 40 : 0;
    // same height for every cell (the tallest), widths keep their aspect
    const H = opt.height || Math.max(...els.map(e => e.height)), Ws = els.map(e => Math.round(e.width * H / e.height));
    const colW = []; for (let c = 0; c < cols; c++) colW[c] = Math.max(...Ws.filter((w, i) => i % cols === c));
    const cv = document.createElement('canvas'); cv.width = colW.reduce((a, b) => a + b, 0) + gap * (cols + 1); cv.height = rows * (H + lh + gap) + gap + (opt.title ? 44 : 0);
    const c = cv.getContext('2d'); c.fillStyle = '#14161f'; c.fillRect(0, 0, cv.width, cv.height); c.imageSmoothingEnabled = false;
    let y0 = gap;
    if (opt.title) { c.fillStyle = '#fff'; c.font = 'bold 22px sans-serif'; c.textBaseline = 'middle'; c.fillText(opt.title, gap, 24); y0 += 44; }
    els.forEach((e, i) => {
      const col = i % cols, row = Math.floor(i / cols), x = gap + colW.slice(0, col).reduce((a, b) => a + b + gap, 0), y = y0 + row * (H + lh + gap);
      if (lh) { c.fillStyle = /mock/i.test(imgs[i].label) ? '#ffd23f' : '#9fdcf0'; c.font = 'bold 24px sans-serif'; c.textBaseline = 'middle'; c.fillText(imgs[i].label, x + 4, y + lh / 2, colW[col] - 8); }
      c.drawImage(e, x, y + lh, Ws[i], H);
    });
    return cv.toDataURL('image/png');
  }, { imgs, opt });
}

async function cmdShoot(a) {
  const o = shotOpts(a, a._[1]);
  if (!o.course) throw new Error('usage: pl shoot <course> (--s N | --pct P | --room R [--at 0..1] | --prop tok[#n] | --feat kick#2 | --model name[#n]) [options]');
  if (a.mock) o.mock = String(a.mock);
  if (a.mockdata) o.mockData = String(a.mockdata);
  const file = a.out || path.join(defaultDir(), outName(o));
  await withGame(a, async (page) => {
    const [r] = await shootMany(page, [o]);
    writePng(file, r.url);
    console.log(file); console.log(JSON.stringify(r.meta));
  });
}
async function cmdShots(a) {
  const spec = JSON.parse(fs.readFileSync(a._[1], 'utf8')), shots = Array.isArray(spec) ? spec : spec.shots, dir = a.outdir || spec.outdir || defaultDir();
  await withGame(a, async (page) => {
    const res = await shootMany(page, shots.map(s => Object.assign({}, spec.defaults || {}, s)));
    res.forEach((r, i) => { const f = path.join(dir, (shots[i].name || outName(shots[i]).replace(/\.png$/, '')) + '.png'); writePng(f, r.url); console.log(f, JSON.stringify(r.meta)); });
    const grid = a.grid || spec.grid;
    if (grid) { writePng(grid, await compose(page, res.map((r, i) => ({ url: r.url, label: shots[i].label || shots[i].name || '' })), { cols: num(a.cols) || spec.cols || Math.min(4, res.length), title: spec.title })); console.log(grid); }
  });
}
async function cmdMockcmp(a) {
  const o = shotOpts(a, a._[1]);
  if (!a.mock) throw new Error('usage: pl mockcmp <course> <target> --mock <layer.js | mock.png> [--out f]');
  const file = a.out || path.join(defaultDir(), outName(o).replace(/\.png$/, '_mock_vs_game.png'));
  await withGame(a, async (page) => {
    let items;
    if (/\.js$/.test(a.mock)) {
      const [m, g] = await shootMany(page, [Object.assign({}, o, { mock: a.mock, mockData: a.mockdata }), Object.assign({}, o)]);
      items = [{ url: m.url, label: 'MOCK (' + path.basename(a.mock) + ')' }, { url: g.url, label: 'GAME (now)' }];
    } else {
      const [g] = await shootMany(page, [o]);
      { const b = fs.readFileSync(path.resolve(a.mock)); if (b.readUInt32BE(12) === 0x49484452) console.error('mock is ' + b.readUInt32BE(16) + 'x' + b.readUInt32BE(20) + ' px (crop is in these pixels)'); }
      items = [{ file: path.resolve(a.mock), crop: a['mock-crop'] ? String(a['mock-crop']).split(',').map(Number) : null, label: 'MOCK (' + path.basename(a.mock) + ')' }, { url: g.url, label: 'GAME (now)' }];
    }
    writePng(file, await compose(page, items, { title: a.title || 'Mock vs game: same frame, same intensity?' }));
    console.log(file);
  });
}
async function cmdCompare(a) {
  const files = a._.slice(1), labels = list(a.labels);
  if (files.length < 2) throw new Error('usage: pl compare <a.png> <b.png> [...] [--labels a,b] [--cols n] [--title t] --out f.png');
  const file = a.out || path.join(defaultDir(), 'compare.png');
  await withGame(Object.assign({}, a), async (page) => {
    writePng(file, await compose(page, files.map((f, i) => ({ file: f, label: labels[i] || path.basename(f) })), { cols: num(a.cols), title: a.title }));
    console.log(file);
  });
}
async function cmdSheet(a) {
  const what = a._[1] || 'props';
  if (what !== 'props') throw new Error('pl sheet props [--only a,b] [--tod night] [--zoom 1.4] [--cols 6] --out f.png');
  const file = a.out || path.join(defaultDir(), 'props_sheet.png');
  await withGame(a, async (page) => {
    const keys = await page.evaluate(() => Object.keys(PROPS).map(k => [k, PLX.tokOf(k)]));
    const only = list(a.only);
    const sel = keys.filter(([k, t]) => !only.length || only.includes(k) || only.includes(t));
    const shots = sel.map(([k, t]) => ({ course: 'strip:w' + (num(a.width) || 240) + ' g0.25 s500 P' + t + (a.opt ? ':' + a.opt : '') + ' s700', prop: t, cam: 'target', view: [num(a.w) || 260, num(a.h) || 260], zoom: num(a.zoom) || 1, tod: a.tod, px: 520, overlay: a.overlay ? list(a.overlay) : [], title: t + ' · ' + k, bot: 'none' }));
    const res = []; for (const s of shots) { try { res.push(...await shootMany(page, [s])); } catch (e) { console.error('skip', s.prop, e.message); } }
    writePng(file, await compose(page, res.map(r => ({ url: r.url })), { cols: num(a.cols) || 6, title: 'Props on a flat strip' + (a.tod ? ' (' + a.tod + ')' : '') }));
    console.log(file);
  });
}

// pl turn: one row per model, turned through --angles (default 8) with the game's bakeModel/drawBaked and shadow,
// upscaled --scale (default 4). --tod night builds the models' night variants on a dark ground. --views NAME (repeatable
// as a,b) draws those view grids (src/34_views.js) above the rows: what was drawn, then what the game made of it.
// A model may be a prefix ending in * (prop_groomer*) for every frame of an animated model.
async function cmdTurn(a) {
  const names = list(a._[1]);
  if (!names.length) throw new Error('pl turn <model[,model...]> [--angles 8] [--scale 4] [--tod night] [--views NAME[,NAME]] [--out f.png]');
  const file = a.out || path.join(defaultDir(), 'turn_' + names.join('_').replace(/[^\w-]+/g, '') + (a.tod ? '_' + a.tod : '') + '.png');
  await withGame(a, async (page) => {
    const url = await page.evaluate(({ names, N, S, night, views }) => {
      const all = Object.keys(MODEL_DEFS), models = [];
      for (const n of names) { if (n.endsWith('*')) models.push(...all.filter(k => k.startsWith(n.slice(0, -1))).sort()); else models.push(n); }
      for (const n of models) if (!MODEL_DEFS[n]) throw new Error('no model ' + n);
      const ms = models.map(n => { const m = getModel(n, night); bakeModel(m, m.Nang || 48); return m; });
      const cell = Math.max(48, ...ms.map(m => m.bake.cw + 8)), rowH = Math.max(48, ...ms.map(m => m.bake.ch + 6)), lab = 12;
      // the drawn views, one voxel = 2 px before the upscale
      const VS = views.map(v => { let V; try { V = eval(v); } catch (e) { throw new Error('no views ' + v); } return [v, V]; });
      const vgrids = VS.map(([, V]) => [['top', V.top], ['side', V.side], ['front', V.front], ['back', V.back]]);
      const vH = vgrids.map(gs => Math.max(...gs.map(([, g]) => g.length)) * 2 + lab + 6);
      const W = Math.max(cell * N, ...vgrids.map(gs => gs.reduce((w, [, g]) => w + g[0].length * 2 + 8, 4)));
      const H = vH.reduce((x, y) => x + y, 0) + (rowH + lab) * ms.length;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      x.fillStyle = night ? '#3a3d66' : '#e9eef5'; x.fillRect(0, 0, W, H);
      const ink = night ? '#c8cce8' : '#223';
      x.font = '8px monospace';
      let y = 0;
      VS.forEach(([name, V], k) => {
        x.fillStyle = ink; x.fillText(name + ' (drawn views)', 3, y + 9);
        let ox = 4;
        for (const [t, g] of vgrids[k]) {
          g.forEach((row, r) => [...row].forEach((ch, i) => { if (ch === '.' || ch === ' ') return; x.fillStyle = '#' + V.pal[ch].toString(16).padStart(6, '0'); x.fillRect(ox + i * 2, y + lab + r * 2, 2, 2); }));
          ox += g[0].length * 2 + 8;
        }
        y += vH[k];
      });
      ms.forEach((m, r) => {
        x.fillStyle = ink; x.fillText(models[r], 3, y + 9);
        for (let i = 0; i < N; i++) {
          const a = i / N * Math.PI * 2, cx = i * cell + cell / 2, cy = y + lab + m.bake.ay + 3;
          x.globalAlpha = 0.3; drawBakedShadow(x, m, cx, cy, a); x.globalAlpha = 1; drawBaked(x, m, cx, cy, a);
        }
        y += rowH + lab;
      });
      const o = document.createElement('canvas'); o.width = W * S; o.height = H * S;
      const ox = o.getContext('2d'); ox.imageSmoothingEnabled = false; ox.drawImage(c, 0, 0, o.width, o.height);
      return o.toDataURL('image/png');
    }, { names, N: num(a.angles) || 8, S: num(a.scale) || 4, night: a.tod === 'night', views: list(a.views) });
    writePng(file, url);
    console.log(file);
  });
}

const HELP = fs.readFileSync(__filename, 'utf8').split("\n").slice(1, fs.readFileSync(__filename, 'utf8').split("\n").findIndex(l => l.startsWith("'use strict'"))).map(l => l.replace(/^\/\/ ?/, '')).join('\n') + `
Targets (pick one): --s N | --pct P | --room name [--at 0..1] | --prop tok[#n] | --feat kick#3 | --model lamppost[#n]
Shot options:
  --cam rider|target   rider: the player's camera with the rider at the spot (default for --s/--pct);
                       target: the camera centred on the target, rider --ahead units before it (default otherwise)
  --zoom Z             2 = twice as close, 0.5 = twice as much ground (the frame is the phone's 236x509 world view)
  --frame phone|landscape|square, --view WxH (world units), --bezel (phone outline), --px N (output long side)
  --tod day|dusk|night (rooms keep their own ambient and lights; add --no-room-light to drop them), --glow classic|soft|full (night light path, 59_light.js), --lat L (target lat), --rider-lat L, --ahead N, --bot pro|clean|none
  --overlay line,edge,props,solids,s,rooms,inview|all  (line = where the pro (green) and clean (blue) bots ride)
  --replace 'old=>new;;old2=>new2' / --script '...'   try a course-script edit for this shot only (nothing saved)
  --anchor             with --prop: aim at the anchor point, not the middle of the prop's pieces
  --mock layer.js      evaluate a mock layer (tools/mockup/layer.js style) before the shot; --mockdata f.json
                       is merged into window.SHOT for it (rooms, models ...)
  --html path, --out file.png (default /mnt/project-files/shots/ in the cloud, build/shots/ locally), --no-caption
Each shot prints its file and a JSON line: target s/lat, room, what models are in frame, which props/kicks/rails.
Guide: docs/tools.md`;

// pl live: the real game loop in Chrome with the HUD, the pro bot riding the player (optionally forcing a flip on every
// air), paused at a moment: flip (upside down mid-air), grab (grabbing mid-spin), air, stomp (just after a stomped
// landing: ring, STOMPED!, trick name), rail, gate (nearing the finish
// gate, its clock running) or finish (just over the line). For README and hero shots; shoot/shots draw the world only.
async function cmdLive(a) {
  const course = a._[1] || a.course, s0 = num(a.s);
  if (!course || s0 == null) throw new Error('usage: pl live <course> --s N [--moment flip|grab|air|stomp|rail|gate|finish] [--flip back|front] [--view 390x844] [--skip n] [--out f.png]');
  const moment = a.moment || 'stomp', flip = a.flip === true ? 'back' : (a.flip || ''), skip = num(a.skip) || 0;
  const [vw, vh] = a.view ? String(a.view).split('x').map(Number) : [390, 844];
  const ci = Number.isFinite(+course) ? +course : course;
  const file = a.out || path.join(defaultDir(), ['live', course, 's' + s0, moment, flip].filter(Boolean).join('_') + '.png');
  const { chromium } = findPlaywright(), exe = findChrome();
  const browser = await chromium.launch(Object.assign({ args: ['--no-sandbox'] }, exe ? { executablePath: exe } : {}));
  try {
    const page = await (await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: num(a.dpr) || 2, isMobile: vh > vw, hasTouch: vh > vw })).newPage();
    await page.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
    await page.goto('file://' + htmlPath(a) + '#dev&mute&course=' + encodeURIComponent(ci) + '&s=' + s0, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.G && GAME.state === 'race', null, { timeout: 60000 });
    await page.addStyleTag({ content: '#devchip,#devov,#devtoast,#devpanel{display:none!important}' });
    const res = await page.evaluate(({ moment, flip, skip }) => new Promise((done) => {
      const t0 = performance.now(); let seen = 0, was = false;
      window.readInput = function () { // the pro bot rides; --flip holds a flip until nearly round, then lets go (so it can stomp)
        const g = GAME.G, r = g.run.rider, inp = botInput(g.C, r, 'pro', g.mem);
        if (flip && r.air) {
          const hold = r.airT > 0.12 && Math.abs(r.flip) < Math.PI * 2 - 1.1;
          inp.up = hold && flip === 'front'; inp.down = hold && flip === 'back';
        }
        return inp;
      };
      const want = {
        flip: (g, r) => r.air && r.airT > 0.35 && Math.abs(Math.abs(r.flip) % (2 * Math.PI) - Math.PI) < 0.7,
        grab: (g, r) => r.air && r.airT > 0.35 && r.grab >= 0 && Math.abs(r.spin) > 1.5,
        air: (g, r) => r.air && r.airT > 0.5,
        stomp: (g) => SHOCK.list.length > 0 && g.time - SHOCK.list[SHOCK.list.length - 1].t0 > 0.28,
        rail: (g, r) => !!r.rail,
        gate: (g, r) => !g.run.done && r.s > g.C.finishS - 260, // riding at the finish gate: its clock and the HUD timer
        finish: (g) => g.run.done && g.run.t - g.run.time > 0.6, // just over the line: both frozen on the finish time
      }[moment];
      if (!want) return done({ err: 'unknown --moment ' + moment });
      const _f = frame;
      frame = function (now) {
        _f(now);
        const g = GAME.G; if (!g || DEV.paused) return;
        const ok = !!want(g, g.run.rider);
        if (ok && !was && seen++ >= skip) { DEV.paused = true; done({ s: Math.round(g.run.rider.s), t: +g.run.t.toFixed(2) }); }
        was = ok;
        if (performance.now() - t0 > 60000) { DEV.paused = true; done({ err: 'no ' + moment + ' within 60 s of s ' + Math.round(g.run.rider.s) }); }
      };
    }), { moment, flip, skip });
    if (res.err) throw new Error(res.err);
    await page.waitForTimeout(200);
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    await page.screenshot({ path: file });
    console.log(file); console.log(JSON.stringify(Object.assign({ course, moment, flip: flip || null }, res)));
  } finally { await browser.close(); }
}

// ---------- clips ----------
// pl clip: a short video of the bot riding, filmed by stepping the clock (PLX.clipStart / clipFrames), so the same
// options give the same ride in any build. Panels side by side for an A/B: --vs '<options>' (same clip with those
// options changed), --vs-ref <git ref> (the same clip in that commit's build, on the left), --wind both.
// ffmpeg: nearest-neighbour upscale; MP4 is H.264 CRF 14 -tune animation; GIF is palettegen/paletteuse with no
// dither (the frame is already pixel art; a second dither muddies it). Settings from docs/glow.md.
const CLIP_HELP = 'usage: pl clip <course> <target> [--secs 4] [--fps 30] [--moment ' + 'air|spin|grab|flip|rail|jump|land|stomp|trick|bail' + '] [--pre 1.5] [--skip n]\n' +
  '  [--flip back|front] [--rivals] [--bot pro|clean] [--seed n] [--hud [--view 390x844] [--dpr 1]] [--scale 2] [--gif-fps 15] [--gif-scale s]\n' +
  '  [--vs \'<options>\' | --vs-ref <git ref> | --wind both] [--labels a,b] [--format mp4,gif] [--keep] [shoot options] [--out f.mp4]';
// split an option string like a shell would (quotes group)
const argv = (str) => { const out = []; let cur = null, q = null; for (const ch of String(str)) { if (q) { if (ch === q) q = null; else cur += ch; } else if (ch === '"' || ch === "'") { q = ch; cur = cur || ''; } else if (/\s/.test(ch)) { if (cur != null) out.push(cur); cur = null; } else cur = (cur || '') + ch; } if (cur != null) out.push(cur); return out; };
// build another commit's game once into build/ref/<sha> (a detached worktree; build/ is git-ignored)
function refHtml(ref) {
  const sha = cp.execFileSync('git', ['rev-parse', '--verify', ref + '^{commit}'], { cwd: ROOT }).toString().trim();
  const dir = path.join(ROOT, 'build', 'ref', sha.slice(0, 12)), html = path.join(dir, 'index.html');
  if (fs.existsSync(html)) return html;
  if (!fs.existsSync(dir)) { fs.mkdirSync(path.dirname(dir), { recursive: true }); cp.execFileSync('git', ['worktree', 'add', '--detach', dir, sha], { cwd: ROOT, stdio: 'ignore' }); }
  console.error('building ' + ref + ' (' + sha.slice(0, 7) + ') in ' + path.relative(ROOT, dir));
  cp.execSync('./build.sh', { cwd: dir, stdio: 'ignore', env: Object.assign({}, process.env, { PL_MAPS: '0' }) });
  return html;
}
// film one panel into dir/%04d.png; returns { meta, w, h }
async function filmPanel(P, dir) {
  const o = shotOpts(P, P._[1]);
  if (!o.course) throw new Error(CLIP_HELP);
  for (const k of ['fps', 'secs', 'pre', 'skip', 'within', 'seed']) if (P[k] != null && P[k] !== true) o[k] = num(P[k]);
  for (const k of ['moment', 'flip']) if (P[k] != null && P[k] !== true) o[k] = String(P[k]);
  if (P.flip === true) o.flip = 'back';
  if (P.rivals) o.rivals = true;
  if (P.hud) o.hud = true;
  if (P.mock && /\.js$/.test(P.mock)) { o.mockSrc = fs.readFileSync(path.resolve(P.mock), 'utf8'); if (P.mockdata) o.mockData = JSON.parse(fs.readFileSync(path.resolve(P.mockdata), 'utf8')); } // a mock layer for this clip (as shoot)
  o.fps = o.fps || 30; o.secs = o.secs || 4;
  if (120 % o.fps) throw new Error('--fps must divide 120 (15, 20, 24, 30, 40, 60): the sim steps at 120 Hz');
  const G = Object.assign({}, P);
  if (o.hud) { G.viewport = o.view || [390, 844]; delete o.view; G.dpr = num(P.dpr) || 1; G.touch = G.viewport[1] > G.viewport[0]; }
  fs.mkdirSync(dir, { recursive: true });
  const N = Math.round(o.fps * o.secs);
  return withGame(G, async (page) => {
    if (P.wind != null && P.wind !== true && !await page.evaluate((on) => { if (typeof WIND === 'undefined') return false; WIND.on = on; if (WIND.snakes) WIND.snakes.length = 0; return true; }, P.wind !== 'off')) throw new Error('--wind: this build has no wind field (57_wind.js)');
    if (P.eval) await page.evaluate(String(P.eval));
    const st = await page.evaluate((o) => { try { return PLX.clipStart(o); } catch (e) { return { error: e.message }; } }, o);
    if (st.error) throw new Error(st.error);
    let w = 0, h = 0, k = 0;
    if (o.hud) {
      await page.addStyleTag({ content: '#devchip,#devov,#devtoast,#devpanel{display:none!important}' });
      for (; k < N; k++) {
        await page.evaluate(() => PLX.clipFrames(1));
        await page.screenshot({ path: path.join(dir, String(k).padStart(4, '0') + '.png') });
      }
      w = G.viewport[0] * G.dpr; h = G.viewport[1] * G.dpr;
    } else {
      while (k < N) {
        const urls = await page.evaluate((n) => PLX.clipFrames(n), Math.min(30, N - k));
        for (const u of urls) fs.writeFileSync(path.join(dir, String(k++).padStart(4, '0') + '.png'), Buffer.from(u.split(',')[1], 'base64'));
      }
      [w, h] = st.view;
    }
    const meta = await page.evaluate(() => PLX.clipEnd());
    meta.frames = N;
    if (P._label) {
      const sc = num(P.scale) || (o.hud ? 1 : 2);
      writePng(path.join(dir, 'label.png'), await page.evaluate(([w, t]) => PLX.labelStrip(w, t), [Math.round(w * sc), P._label]));
    }
    return { meta, w, h, fps: o.fps, hud: !!o.hud };
  });
}
async function cmdClip(a) {
  const base = Object.assign({}, a);
  let panels = [base];
  const labels = list(a.labels);
  if (a['vs-ref']) {
    const ref = String(a['vs-ref']);
    panels = [Object.assign({}, base, { html: refHtml(ref), _label: labels[0] || ref }), Object.assign({}, base, { _label: labels[1] || 'now' })];
  } else if (a.vs) {
    const B = parseArgs(argv(a.vs)); delete B._;
    for (const k of ['out', 'html', 'mock', 'mockdata']) if (typeof B[k] === 'string') B[k] = path.resolve(B[k]);
    panels = [Object.assign({}, base, { _label: labels[0] || 'A' }), Object.assign({}, base, B, { _label: labels[1] || String(a.vs) })];
  } else if (a.wind === 'both') {
    panels = [Object.assign({}, base, { wind: 'off', _label: labels[0] || 'wind off' }), Object.assign({}, base, { wind: 'on', _label: labels[1] || 'wind on' })];
  } else if (labels[0] || (a.title && a.title !== true)) panels[0]._label = labels[0] || String(a.title);
  const o0 = shotOpts(base, base._[1]);
  if (!o0.course) throw new Error(CLIP_HELP);
  const stem = outName(o0).replace(/\.png$/, '') + (a.moment ? '_' + a.moment : '') + (a.hud ? '_hud' : '') + (panels.length > 1 ? '_ab' : '');
  const out = a.out ? String(a.out).replace(/\.(mp4|gif)$/, '') : path.join(fs.existsSync('/mnt/project-files') ? '/mnt/project-files/clips' : path.join(ROOT, 'build', 'clips'), stem);
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'plclip-'));
  const res = [];
  for (let i = 0; i < panels.length; i++) {
    const r = await filmPanel(panels[i], path.join(tmp, 'p' + i));
    console.error((panels[i]._label ? panels[i]._label + ': ' : '') + r.meta.frames + ' frames ' + r.w + 'x' + r.h + ' ' + JSON.stringify(r.meta));
    res.push(r);
  }
  if (panels.length > 1) {
    const ss = res.map(r => r.meta.anchorS + '@' + r.meta.anchorT);
    if (new Set(ss).size > 1) console.error('note: the panels ride differently (anchor s@t ' + ss.join(' vs ') + '): the change moved the bot');
  }
  const fps = res[0].fps, scale = num(a.scale) || (res[0].hud ? 1 : 2);
  const fmts = a.format ? list(a.format) : ['mp4', 'gif'];
  // one filter graph for both encodes: upscale each panel, stack its label on top, panels side by side, even size
  const graph = (sc, rate) => {
    const inputs = [], parts = [];
    res.forEach((r, i) => {
      const dir = path.join(tmp, 'p' + i), lab = fs.existsSync(path.join(dir, 'label.png'));
      inputs.push('-framerate', String(fps), '-i', path.join(dir, '%04d.png'));
      const vi = inputs.filter(x => x === '-i').length - 1;
      let f = '[' + vi + ':v]' + (rate ? 'fps=' + rate + ',' : '') + 'scale=iw*' + sc + ':ih*' + sc + ':flags=neighbor';
      if (lab) {
        inputs.push('-loop', '1', '-framerate', String(rate || fps), '-i', path.join(dir, 'label.png'));
        const li = vi + 1;
        parts.push(f + '[v' + i + ']', '[' + li + ':v]scale=' + Math.round(r.w * sc) + ':-1:flags=neighbor[l' + i + ']', '[l' + i + '][v' + i + ']vstack=shortest=1[c' + i + ']');
      } else parts.push(f + '[c' + i + ']');
    });
    const pad = res.length > 1 ? res.map((r, i) => '[c' + i + ']').join('') + 'hstack=inputs=' + res.length + ':shortest=1,' : '[c0]';
    parts.push(pad + 'pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:0x14161f[v]');
    return { inputs, fc: parts.join(';') };
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const made = [];
  if (fmts.includes('mp4')) {
    const g = graph(scale);
    cp.execFileSync('ffmpeg', ['-y', '-v', 'error', ...g.inputs, '-filter_complex', g.fc, '-map', '[v]', '-c:v', 'libx264', '-crf', String(num(a.crf) || 14), '-tune', 'animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '.mp4']);
    made.push(out + '.mp4');
  }
  if (fmts.includes('gif')) {
    const gf = num(a['gif-fps']) || Math.min(fps, 15), gs = num(a['gif-scale']) || (res[0].hud ? ((num(a.dpr) || 1) >= 2 ? scale / 2 : scale) : 1);
    const g = graph(gs, gf);
    cp.execFileSync('ffmpeg', ['-y', '-v', 'error', ...g.inputs, '-filter_complex', g.fc.replace(/\[v\]$/, ',split[a][b];[a]palettegen=max_colors=' + (num(a.colors) || 256) + ':stats_mode=full[p];[b][p]paletteuse=dither=none[v]'), '-map', '[v]', '-loop', '0', out + '.gif']);
    made.push(out + '.gif');
  }
  for (const f of made) console.log(f + '  (' + (fs.statSync(f).size / 1048576).toFixed(1) + ' MB)');
  console.log(JSON.stringify(res.length > 1 ? res.map(r => r.meta) : res[0].meta));
  if (a.keep) console.log('frames kept in ' + tmp); else fs.rmSync(tmp, { recursive: true, force: true });
}

(async () => {
  const a = parseArgs(process.argv.slice(2)), cmd = a._[0];
  const C = { list: cmdList, audit: cmdAudit, line: cmdLine, pack: cmdPack, shoot: cmdShoot, shots: cmdShots, live: cmdLive, clip: cmdClip, film: cmdClip, mockcmp: cmdMockcmp, compare: cmdCompare, sheet: cmdSheet, turn: cmdTurn, zscan: cmdZscan };
  if (!cmd || cmd === 'help' || a.help || !C[cmd]) { console.log(HELP); if (cmd && cmd !== 'help' && !C[cmd]) process.exit(1); return; }
  const cwd = process.cwd(); process.chdir(ROOT);
  // keep user-relative paths working after the chdir
  for (const k of ['out', 'html', 'grid', 'outdir', 'mock', 'mockdata']) if (typeof a[k] === 'string') a[k] = path.resolve(cwd, a[k]);
  if (['compare'].includes(cmd) || cmd === 'shots') a._ = a._.map((x, i) => (i ? path.resolve(cwd, x) : x));
  await C[cmd](a);
})().catch(e => { console.error('pl: ' + e.message); process.exit(1); });
