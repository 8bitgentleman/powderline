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
//   film <course> <target>   the pro bot riding for a few seconds as a GIF + MP4; --wind both = before/after side by side
//   mockcmp <course> <target> --mock <layer.js | image.png> [--mock-crop x,y,w,h]   mock and game side by side
//   compare <a.png> <b.png> [...] --labels a,b               side-by-side any images
//   sheet props              every prop on a flat strip, labelled, one contact sheet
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
async function withGame(a, fn) {
  const { chromium } = findPlaywright(), exe = findChrome();
  const browser = await chromium.launch(Object.assign({ args: ['--no-sandbox'] }, exe ? { executablePath: exe } : {}));
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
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
// pl film: the pro bot keeps riding and the clock runs; frames become a GIF (and an MP4 beside it). --secs, --fps,
// --scale (nearest-neighbour upscale), --wind on|off|both (both: off and on side by side, same ride; 57_wind.js),
// --lat-wind is not a thing: set a course's wind with --replace or def.wind
async function cmdFilm(a) {
  const o = shotOpts(a, a._[1]);
  if (!o.course) throw new Error('usage: pl film <course> <target> [--secs 4] [--fps 20] [--scale 2] [--wind on|off|both] [shoot options] [--out f.gif]');
  const fps = num(a.fps) || 20, secs = num(a.secs) || 4, scale = num(a.scale) || 2, mode = a.wind || 'on';
  o.film = Math.round(fps * secs); o.fps = fps; o.caption = false;
  const file = a.out || path.join(defaultDir(), outName(o).replace(/\.png$/, '_film.gif'));
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'plfilm-'));
  await withGame(a, async (page) => {
    const runs = mode === 'both' ? ['off', 'on'] : [mode];
    for (const w of runs) {
      await page.evaluate((on) => { WIND.on = on; WIND.snakes.length = 0; P.n = 0; SHOCK.list.length = 0; }, w === 'on');
      const [r] = await shootMany(page, [Object.assign({}, o)]);
      fs.mkdirSync(path.join(tmp, w));
      r.film.forEach((u, i) => fs.writeFileSync(path.join(tmp, w, String(i).padStart(4, '0') + '.png'), Buffer.from(u.split(',')[1], 'base64')));
      console.error('wind ' + w + ': ' + r.film.length + ' frames', JSON.stringify(r.meta));
    }
    const inp = runs.map(w => ['-framerate', String(fps), '-i', path.join(tmp, w, '%04d.png')]).flat();
    const lab = (w, i) => '[' + i + ':v]scale=iw*' + scale + ':ih*' + scale + ':flags=neighbor,pad=iw+8:ih+28:4:24:0x14161f,drawtext=text=' + "'" + 'wind ' + w + "'" + ':x=8:y=4:fontsize=18:fontcolor=white[v' + i + ']';
    let fc = runs.map(lab).join(';') + ';' + (runs.length > 1 ? runs.map((w, i) => '[v' + i + ']').join('') + 'hstack=inputs=' + runs.length + '[v]' : '[v0]copy[v]');
    let ok = true;
    try { cp.execFileSync('ffmpeg', ['-y', '-v', 'error', ...inp, '-filter_complex', fc, '-map', '[v]', '-c:v', 'libx264', '-crf', '14', '-tune', 'animation', '-pix_fmt', 'yuv420p', file.replace(/\.gif$/, '.mp4')]); }
    catch (e) { ok = false; fc = fc.replace(/,drawtext=[^\[]*/g, ''); cp.execFileSync('ffmpeg', ['-y', '-v', 'error', ...inp, '-filter_complex', fc, '-map', '[v]', '-c:v', 'libx264', '-crf', '14', '-tune', 'animation', '-pix_fmt', 'yuv420p', file.replace(/\.gif$/, '.mp4')]); }
    cp.execFileSync('ffmpeg', ['-y', '-v', 'error', ...inp, '-filter_complex', fc + ';[v]split[a][b];[a]palettegen=max_colors=192:stats_mode=full[p];[b][p]paletteuse=dither=none', file]);
    console.log(file); console.log(file.replace(/\.gif$/, '.mp4'));
    if (!ok) console.error('(ffmpeg has no drawtext: no labels)');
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

const HELP = fs.readFileSync(__filename, 'utf8').split("\n").slice(1, 20).map(l => l.replace(/^\/\/ ?/, '')).join('\n') + `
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
// landing: ring, STOMPED!, trick name) or rail. For README and hero shots; shoot/shots draw the world only.
async function cmdLive(a) {
  const course = a._[1] || a.course, s0 = num(a.s);
  if (!course || s0 == null) throw new Error('usage: pl live <course> --s N [--moment flip|grab|air|stomp|rail] [--flip back|front] [--view 390x844] [--skip n] [--out f.png]');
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

(async () => {
  const a = parseArgs(process.argv.slice(2)), cmd = a._[0];
  const C = { list: cmdList, audit: cmdAudit, line: cmdLine, pack: cmdPack, shoot: cmdShoot, shots: cmdShots, live: cmdLive, film: cmdFilm, mockcmp: cmdMockcmp, compare: cmdCompare, sheet: cmdSheet };
  if (!cmd || cmd === 'help' || a.help || !C[cmd]) { console.log(HELP); if (cmd && cmd !== 'help' && !C[cmd]) process.exit(1); return; }
  const cwd = process.cwd(); process.chdir(ROOT);
  // keep user-relative paths working after the chdir
  for (const k of ['out', 'html', 'grid', 'outdir', 'mock', 'mockdata']) if (typeof a[k] === 'string') a[k] = path.resolve(cwd, a[k]);
  if (['compare'].includes(cmd) || cmd === 'shots') a._ = a._.map((x, i) => (i ? path.resolve(cwd, x) : x));
  await C[cmd](a);
})().catch(e => { console.error('pl: ' + e.message); process.exit(1); });
