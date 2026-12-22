// ==== tools/pl/plx.js ====
// Shared helpers for tools/pl.js. Plain script, no modules: it is loaded AFTER the game files, both into a
// node vm sandbox (headless commands) and into the built index.html in Chrome (render commands), so it can
// use every game global (COURSES, buildCourse, buildWorld, trackPoint, botInput, PROPS, roomsOf ...).
// Nothing here changes how the game plays; it only reads it.
var PLX = (() => {
  const X = {};
  // ---- courses ------------------------------------------------------------------------------------------
  // find a course by id, name prefix or index; 'strip:<script>' makes a throwaway course (wide, straight)
  X.courseIndex = (id) => {
    if (typeof id === 'number') return id;
    if (/^\d+$/.test(id)) return +id;
    if (/^strip:/.test(id)) {
      const script = id.slice(6);
      let k = COURSES.findIndex(c => c.id === 'plx:' + script);
      if (k < 0) { COURSES.push({ id: 'plx:' + script, name: 'strip', diff: '', tod: 'day', seed: 1, cap: 8, blurb: '', script }); k = COURSES.length - 1; }
      return k;
    }
    // a generated course (src/49_gen.js): 'gen:<theme>:<seed>', e.g. gen:night:36
    if (/^gen:/.test(id) && typeof genCourse === 'function') {
      const [, theme, seed] = id.split(':'), d = genCourse({ theme, seed: +seed });
      let k = COURSES.findIndex(c => c.id === d.id);
      if (k < 0) { COURSES.push(d); k = COURSES.length - 1; }
      return k;
    }
    const lo = String(id).toLowerCase();
    // lab courses (49_lab.js) by key or id: 'ice', 'lab_ice' or 'lab:ice'
    const lk = lo.replace(/^lab[:_]/, '');
    if (typeof LAB !== 'undefined' && LAB[lk] && /^lab[:_]/.test(lo) && !COURSES.includes(LAB[lk])) COURSES.push(LAB[lk]);
    let k = COURSES.findIndex(c => c.id === lo || (/^lab:/.test(lo) && (c.id === 'lab_' + lk || c === LAB[lk])));
    if (k < 0) k = COURSES.findIndex(c => c.name.toLowerCase().startsWith(lo) || c.id.startsWith(lo));
    if (k < 0) throw new Error('no course ' + id + ' (have ' + COURSES.map(c => c.id).join(', ') + ')');
    return k;
  };
  // apply a temporary edit to a course def: { tod, script, replace: [[old, new], ...] }. Returns an undo function.
  X.patch = (ci, o) => {
    const d = COURSES[ci], keep = { tod: d.tod, script: d.script, rooms: d.rooms };
    if (o.tod) d.tod = o.tod;
    // rooms carry their own ambient and light pools whatever the course's time of day: noRoomLight drops them
    if (o.noRoomLight && d.rooms) { d.rooms = {}; for (const k in keep.rooms) { const r = Object.assign({}, keep.rooms[k]); delete r.amb; delete r.light; delete r.lamps; d.rooms[k] = r; } }
    if (o.script) d.script = o.script;
    for (const [a, b] of o.replace || []) {
      if (!d.script.includes(a)) throw new Error('replace: "' + a + '" not found in ' + d.id + ' script');
      d.script = d.script.replace(a, b);
    }
    return () => { d.tod = keep.tod; d.script = keep.script; d.rooms = keep.rooms; };
  };
  const tokOf = (key) => { for (const t in PROP_TOK) if (PROP_TOK[t][0] === key) return t; const m = (PROPS[key].token || '').match(/^P([a-z]+)/); return m ? m[1] : key; };
  X.tokOf = tokOf;
  const hwAt = (C, s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  X.hwAt = hwAt;
  const roomName = (C, s) => { const r = typeof roomAt === 'function' ? roomAt(C, s) : null; return r ? r.name : null; };
  X.roomName = roomName;

  // ---- what is where -----------------------------------------------------------------------------------
  // every addressable thing on a course: rooms, props (kind#n), kickers, rails, crevasses, drops, gates
  X.targets = (C) => {
    const out = [], R = typeof roomsOf === 'function' ? roomsOf(C) : null, n = {};
    for (const r of R || []) out.push({ type: 'room', id: r.name, s: r.s0, s1: Math.min(r.s1, C.finishS), lat: 0 });
    for (const p of C.F.prop) {
      const t = tokOf(p.kind); n[t] = (n[t] || 0) + 1;
      out.push({ type: 'prop', id: t + '#' + n[t], key: p.kind, s: p.s, lat: p.lat, room: roomName(C, p.s), roles: PROPS[p.kind].role || [] });
    }
    C.F.kick.forEach((k, i) => out.push({ type: 'kick', id: 'kick#' + (i + 1), s: k.s, lat: k.lat, size: k.size, room: roomName(C, k.s) }));
    C.F.rail.forEach((q, i) => out.push({ type: 'rail', id: 'rail#' + (i + 1), s: q.s, lat: q.lat, len: Math.round(q.len || 0), room: roomName(C, q.s) }));
    C.F.crack.forEach((q, i) => out.push({ type: 'crack', id: 'crack#' + (i + 1), s: q.s, lat: 0, room: roomName(C, q.s) }));
    C.F.drop.forEach((q, i) => out.push({ type: 'drop', id: 'drop#' + (i + 1), s: q.s, lat: 0, h: q.h, room: roomName(C, q.s) }));
    C.F.gate.forEach((q, i) => out.push({ type: 'gate', id: 'gate#' + (i + 1), s: q.s, lat: 0 }));
    C.F.island.forEach((q, i) => out.push({ type: 'island', id: 'island#' + (i + 1), s: q.s0, s1: q.s1, lat: q.lat, room: roomName(C, q.s0), village: !!q.v }));
    C.F.secret.forEach((q, i) => out.push({ type: 'secret', id: 'secret#' + (i + 1), s: q.s0, s1: q.s1, lat: q.lat }));
    return out;
  };
  // a target spec -> { s, lat, label }. spec is one of:
  //   { s }  { pct }  { room: 'name', at: 0..1 }  { prop: 'tok' | 'tok#n' | PROPS key }  { feat: 'kick#2' }
  //   { model: 'lamppost' | 'lamppost#n' } (needs W: the n-th placed object whose model name starts with that)
  X.resolve = (C, spec, W) => {
    const T = X.targets(C);
    if (spec.s != null) return { s: +spec.s, lat: +(spec.lat || 0), label: 's ' + spec.s };
    if (spec.pct != null) { const s = C.finishS * spec.pct / 100; return { s, lat: +(spec.lat || 0), label: spec.pct + '%' }; }
    if (spec.room) {
      const r = T.find(t => t.type === 'room' && t.id === spec.room);
      if (!r) throw new Error('no room ' + spec.room + ' (rooms: ' + T.filter(t => t.type === 'room').map(t => t.id).join(', ') + ')');
      const at = spec.at != null ? +spec.at : 0.5;
      return { s: r.s + (r.s1 - r.s) * at, lat: +(spec.lat || 0), label: 'room ' + r.id + (spec.at != null ? ' @' + at : '') };
    }
    if (spec.prop || spec.feat) {
      const q = String(spec.prop || spec.feat), [nm, k] = q.split('#'), want = +(k || 1);
      const tok = PROPS[nm] ? tokOf(nm) : nm;
      const list = T.filter(t => (spec.prop ? t.type === 'prop' : true) && t.id.split('#')[0] === tok);
      const t = list[want - 1];
      if (!t) throw new Error('no ' + q + ' on ' + C.def.id + ' (found ' + list.length + '; run: pl list ' + C.def.id + ')');
      // a prop: aim at the middle of its pieces (side props like the ski jump stand well off their anchor)
      let ds = 0, dl = 0;
      if (t.type === 'prop' && spec.anchor !== true) {
        const p = C.F.prop.find(q => q.s === t.s && q.lat === t.lat && q.kind === t.key), pcs = p ? PROPS[p.kind].pieces(p.o) : [];
        if (pcs.length) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const pc of pcs) { a = Math.min(a, pc.ds); b = Math.max(b, pc.ds); c = Math.min(c, pc.dl); d = Math.max(d, pc.dl); } ds = (a + b) / 2; dl = (c + d) / 2; }
      }
      return { s: t.s + ds, lat: spec.lat != null ? +spec.lat : t.lat + dl, label: t.id, t };
    }
    if (spec.model) {
      if (!W) throw new Error('--model needs the world');
      const [nm, k] = String(spec.model).split('#'), want = +(k || 1); let n = 0;
      for (let o = 0; o < W.ox.length; o++) {
        if (!(W.models[W.om[o]].name || '').startsWith(nm)) continue;
        if (++n < want) continue;
        const q = locateAny(C, W.ox[o], W.oy[o]);
        return { s: q.s, lat: q.lat, label: W.models[W.om[o]].name + '#' + want };
      }
      throw new Error('no model ' + spec.model + ' (' + n + ' placed)');
    }
    throw new Error('no target: give --s, --pct, --room, --prop, --feat or --model');
  };

  // ---- bots --------------------------------------------------------------------------------------------
  // ride a bot from the top; samples every ~8 units of s: { s, lat, x, y, t, air, rail }, plus bails and features hit
  X.ride = (C, W, skill, maxT) => {
    const run = makeRun(C, W || null), r = run.rider, mem = {}, path = [], bails = [], grinds = new Set(), hits = [];
    r.hype = 0; let lastS = -1e9;
    while (!run.done && run.t < (maxT || 400)) {
      stepRun(run, botInput(C, r, skill, mem));
      for (const e of r.events) {
        if (e.k === 'bail') bails.push({ s: Math.round(r.s), lat: Math.round(r.lat), t: +run.t.toFixed(1), why: e.why || e.msg || '?', room: roomName(C, r.s) });
        if (e.k === 'grind' && e.on) grinds.add(e.q);
      }
      r.events.length = 0;
      if (r.s - lastS >= 8) { lastS = r.s; path.push({ s: r.s, lat: r.lat, x: r.x, y: r.y, t: run.t, air: !!r.air, rail: !!r.rail }); }
    }
    if (W) { for (let o = 0; o < W.ofl.length; o++) W.ofl[o] &= ~OB_GONE; if (W.knocked) W.knocked.length = 0; }
    return { skill, done: run.done, time: run.done ? run.time : null, score: r.score, path, bails, grinds: grinds.size };
  };
  // the bot's lat at s (path sampled by s)
  X.latOn = (path, s) => {
    let lo = 0, hi = path.length - 1;
    if (!path.length) return 0;
    if (s <= path[0].s) return path[0].lat; if (s >= path[hi].s) return path[hi].lat;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path[m].s < s) lo = m; else hi = m; }
    const a = path[lo], b = path[hi], t = (s - a.s) / Math.max(1e-6, b.s - a.s);
    return a.lat + (b.lat - a.lat) * t;
  };

  // ---- audit -------------------------------------------------------------------------------------------
  // solid pieces of placed props: [{ prop, key, s, lat, r, m }] (not low pieces, not hanging pieces)
  X.solidPieces = (C) => {
    const out = [], T = X.targets(C).filter(t => t.type === 'prop');
    C.F.prop.forEach((p, i) => {
      const PK = PROPS[p.kind];
      for (const pc of PK.pieces(p.o)) if (pc.sort !== 'low' && !pc.hang && pc.col > 0) out.push({ prop: T[i].id, key: p.kind, roles: PK.role || [], s: p.s + pc.ds, lat: p.lat + pc.dl, r: pc.col, m: pc.m.name });
    });
    return out;
  };
  // crossing props: pieces on both sides of the centre line; do both ends reach past the piste edge?
  X.crossings = (C, margin) => {
    margin = margin || 24;
    const out = [], T = X.targets(C).filter(t => t.type === 'prop');
    C.F.prop.forEach((p, i) => {
      const PK = PROPS[p.kind], pcs = PK.pieces(p.o).filter(pc => !pc.ghost);
      if (!pcs.length) return;
      let lo = 1e9, hi = -1e9;
      for (const pc of pcs) { const l = p.lat + pc.dl; lo = Math.min(lo, l); hi = Math.max(hi, l); }
      const hw = hwAt(C, p.s);
      // a crossing spans the run: props sized from the half-width (half) or a span option, or pieces on both sides
      const opt = (Object.values(PROP_TOK).find(v => v[0] === p.kind) || [])[1];
      const crossing = opt === 'half' || opt === 'span' || (lo < -0.6 * hw && hi > 0.6 * hw && !/^wing/.test(p.kind));
      if (!crossing) return;
      const L = -lo - hw, Rr = hi - hw; // how far each end reaches past its edge (negative: stops on the piste)
      out.push({ prop: T[i].id, key: p.kind, s: Math.round(p.s), hw: Math.round(hw), reachL: Math.round(L), reachR: Math.round(Rr), ok: L >= margin && Rr >= margin });
    });
    return out;
  };

  // ---- render (browser only) ---------------------------------------------------------------------------
  // frame presets: the low-res world view the game uses on that screen (resizeView), in world units
  X.FRAMES = { phone: [236, 509], landscape: [635, 295], square: [300, 300] };
  X.setView = (w, h) => {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h));
    const cv = V.cv; cv.width = w; cv.height = h;
    V.W = w; V.H = h; V.portrait = h >= w; V.ay = Math.round(h * 0.68); V.k = 1; V.scale = 1;
    V.ctx = cv.getContext('2d', { alpha: false }); V.ctx.imageSmoothingEnabled = false;
    V.sh = makeCanvas(w, h); V.shx = V.sh.getContext('2d'); V.shx.imageSmoothingEnabled = false;
    V.lt = makeCanvas(w, h); V.ltx = V.lt.getContext('2d');
  };
  const _orig = {};
  // one shot. o: { course, target spec fields, lat, zoom, view:[w,h] or frame name, tod, replace, script,
  //   cam: 'rider' | 'target', ahead, bot: 'pro'|'clean'|'none', overlay: [...], px, caption, mockSrc }
  // ---- zscan: where does whole-object sorting disagree with a per-pixel depth buffer (src/66_zbuf.js)? ----
  // Rides the attract race (pro bot + rivals) down a course at the phone view; every o.every s renders the frame
  // both ways, counts the pixels that differ and times both. Returns the worst frames as side-by-side images.
  X.zscan = (o) => {
    const ci = X.courseIndex(o.course);
    GAME._courses[ci] = null;
    if (!_orig.render) _orig.render = renderFrame;
    // seeded, so a scan repeats (the rivals' grid seed and the bots draw from Math.random)
    const rndSys = Math.random; { let q = 777; Math.random = () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296); }
    GAME.start(ci, true); GAME.state = 'menu'; MENU.hide && MENU.hide(); HUD && HUD.show && HUD.show(false);
    const G = GAME.G, r = G.run.rider;
    const base = X.FRAMES[o.frame || 'phone'], z = +(o.zoom || 1); X.setView(base[0] / z, base[1] / z);
    G.chunkBudget = 1e9;
    const _sl = drawSpeedLines; drawSpeedLines = () => {};
    const every = +(o.every || 1), reps = +(o.reps || 3), top = +(o.top || 6), out = [], times = { off: [], on: [] };
    let nextT = +(o.from || 2), tick = 0; const pairsOut = {}; ZB.pairs = {};
    const snap = () => V.ctx.getImageData(0, 0, V.W, V.H).data;
    // the same frame both ways: weather and flicker draw from Math.random and V.frame, so both are pinned per render
    const rnd0 = Math.random; let F0 = 0; // (the seeded one above)
    const pin = () => { V.frame = F0; let q = 12345; Math.random = () => ((q = (q * 1103515245 + 12345) >>> 0) / 4294967296); };
    const timeIt = (on) => { ZB.on = on; ZB.budget = 0; let best = 1e9; for (let k = 0; k < reps; k++) { pin(); const t0 = performance.now(); renderFrame(G, 1 / 60); best = Math.min(best, performance.now() - t0); } return best; };
    try {
      while (!G.run.done && G.run.t < (o.until || 400)) {
        stepRun(G.run, botInput(G.C, r, 'pro', G.mem)); r.events.length = 0;
        if (G.rivals) raceStep(G);
        if (++tick % 2) continue;
        G.time += 1 / 60; stepParticles(1 / 60); stepEmitters(G.W, r, 1 / 60); interp(G, 1); updateCam(G, 1 / 60, true); cam.shake = 0; cam.sx = cam.sy = 0;
        if (G.run.t < nextT) continue;
        nextT += every;
        // render both ways (warm the zb atlases first so prep time isn't counted as frame time)
        F0 = V.frame + 1; ZB.on = true; pin();
        let fresh = null;
        if (o.pairs) { ZB.audit = true; ZB.pairBox = {}; const before = Object.assign({}, ZB.pairs); renderFrame(G, 1 / 60); ZB.audit = false; fresh = {};
          for (const k in ZB.pairs) { const dlt = ZB.pairs[k] - (before[k] || 0); if (dlt > 0) { const e = pairsOut[k] || (pairsOut[k] = { px: 0, frames: 0, s: [], best: 0 }); e.px += dlt; e.frames++; if (e.s.length < 4) e.s.push(Math.round(r.s)); fresh[k] = dlt; } } }
        else renderFrame(G, 1 / 60);
        const tOff = timeIt(false), a = snap(), A = V.cv.toDataURL();
        const tOn = timeIt(true), b = snap(), B = V.cv.toDataURL();
        times.off.push(tOff); times.on.push(tOn);
        let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
        const mask = new Uint8Array(V.W * V.H);
        for (let i = 0, p = 0; i < V.W * V.H; i++, p += 4) {
          if (Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]) > 60) {
            n++; mask[i] = 1; const x = i % V.W, y = (i / V.W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          }
        }
        if (o.probe) { ZB.probe = o.probe[1] * V.W + o.probe[0]; ZB.log = []; ZB.on = true; pin(); renderFrame(G, 1 / 60); ZB.probe = -1; console.error('plx probe ' + JSON.stringify(ZB.log)); }
        if (fresh && o.pairShots) { const re = new RegExp(o.pairShots);
          for (const k in fresh) if (re.test(k) && fresh[k] > pairsOut[k].best) { pairsOut[k].best = fresh[k]; pairsOut[k].shot = { A, B, box: ZB.pairBox[k], s: Math.round(r.s) }; } }
        out.push({ t: +G.run.t.toFixed(1), s: Math.round(r.s), room: roomName(G.C, r.s), n, box: [x0, y0, x1, y1], A, B, mask, ms: [tOff, tOn], zbMs: ZB.ms, zbPx: ZB.px, flushes: ZB.flushes });
        out.sort((p, q) => q.n - p.n); if (out.length > top) out.length = top;
        Math.random = rnd0;
      }
    } finally { ZB.on = false; drawSpeedLines = _sl; GAME._courses[ci] = null; Math.random = rndSys; }
    const med = (L) => { const q = L.slice().sort((x, y) => x - y); return q.length ? q[q.length >> 1] : 0; };
    const p90 = (L) => { const q = L.slice().sort((x, y) => x - y); return q.length ? q[Math.floor(q.length * 0.9)] : 0; };
    return { course: G.C.def.id, pairs: pairsOut, frames: times.off.length, view: [V.W, V.H], prepMs: ZB.prepMs,
      msOff: [med(times.off), p90(times.off)], msOn: [med(times.on), p90(times.on)],
      worst: out.map(f => ({ t: f.t, s: f.s, room: f.room, n: f.n, box: f.box, A: f.A, B: f.B, ms: f.ms, zbMs: f.zbMs, flushes: f.flushes })) };
  };
  X.shoot = (o) => {
    const ci = X.courseIndex(o.course);
    const undo = X.patch(ci, o); let undoSL = () => {};
    // --glow classic|soft|dither|full: the night light path for this shot only (59_light.js)
    const glowKeep = typeof LIGHTFX !== 'undefined' ? [LIGHTFX.mode, LIGHTFX.res, LIGHTFX.dither] : null;
    if (o.glow && glowKeep) { const g = o.glow; LIGHTFX.mode = g === 'classic' ? 'classic' : 'soft'; LIGHTFX.dither = g === 'dither' || g === 'full'; if (g === 'full') LIGHTFX.res = 1; }
    try {
      if (o.mockSrc) { window.SHOT = Object.assign({ after: true }, o.mockData || {}, o); (0, eval)(o.mockSrc); }
      GAME._courses[ci] = null; GAME.pars && (GAME.pars[ci] = null);
      if (!_orig.render) _orig.render = renderFrame;
      renderFrame = () => {};
      GAME.start(ci, true); GAME.state = 'menu'; MENU.hide && MENU.hide(); HUD && HUD.show && HUD.show(false);
      const G = GAME.G, C = G.C, W = G.W, r = G.run.rider;
      const tgt = X.resolve(C, o, W);
      const camMode = o.cam || (o.s != null || o.pct != null ? 'rider' : 'target');
      const ahead = o.ahead != null ? +o.ahead : 110;
      const rs = camMode === 'rider' ? tgt.s : Math.max(0, tgt.s - ahead);
      // ride the bot there so the rider arrives with real speed, lean and spray; or just put it there
      const bot = o.bot || 'pro';
      let guard = 0;
      if (bot !== 'none') while (r.s < rs && guard++ < 120 * 400 && !G.run.done) { stepRun(G.run, botInput(C, r, bot, G.mem)); r.events.length = 0; }
      // --until: keep riding past the spot until a moment worth a screenshot (within ~6 s), for hero shots:
      //   air (well off the snow), spin (mid-spin), grab (grabbing mid-spin), flip (mid-flip), rail (grinding)
      if (o.until && bot !== 'none') {
        const want = X.MOMENTS[o.until];
        if (!want) throw new Error('--until ' + Object.keys(X.MOMENTS).join('|'));
        let n = 0, ev = []; const skip = o.untilSkip || 0; let seen = 0, was = false;
        while (n++ < 120 * 6 && !G.run.done) {
          const ok = !!want(C, r, ev);
          if (ok && !was && seen++ >= skip) break;
          was = ok; stepRun(G.run, botInput(C, r, bot, G.mem)); ev = r.events.slice(); r.events.length = 0;
        }
        if (!want(C, r, ev)) throw new Error('--until ' + o.until + ': no such moment within 6 s of s ' + Math.round(rs));
        if (o.untilDelay) for (let k = 0; k < o.untilDelay * 120; k++) { stepRun(G.run, botInput(C, r, bot, G.mem)); r.events.length = 0; }
      }
      if (bot === 'none' || o.riderLat != null || r.s < rs - 50) {
        const P = trackPoint(C, rs, o.riderLat != null ? +o.riderLat : (camMode === 'rider' ? tgt.lat : 0));
        r.x = r.px = P.x; r.y = r.py = P.y; r.a = r.pa = P.a; r.s = rs; r.i = clamp(Math.round(rs / STEP), 0, C.n - 1); r.air = false; r.z = r.pz = terrainSL(C, rs, 0); r.bail = 0;
      }
      if (camMode === 'rider' && o.lat != null && o.riderLat == null) { const P = trackPoint(C, r.s, +o.lat); r.x = r.px = P.x; r.y = r.py = P.y; }
      // view: frame preset scaled by zoom (zoom 2 shows half as much ground, bigger)
      const base = Array.isArray(o.view) ? o.view : X.FRAMES[o.frame || 'phone'] || X.FRAMES.phone, z = +(o.zoom || 1);
      X.setView(base[0] / z, base[1] / z);
      G.chunkBudget = 1e9;
      // speed lines are motion: frozen in a still they read as scratches across the frame, so a shot leaves them out
      // unless asked (speedLines: true)
      const _sl = drawSpeedLines; if (!o.speedLines) drawSpeedLines = () => {};
      undoSL = () => { drawSpeedLines = _sl; };
      renderFrame = _orig.render;
      const P0 = trackPoint(C, tgt.s, tgt.lat);
      const aimCam = () => {
        if (camMode !== 'target') return;
        cam.ang = o.ang != null ? +o.ang : P0.a; cam.lead = 0;
        const d = (V.ay - V.H / 2) / SQ; // put the target at the middle of the frame
        cam.x = P0.x - Math.cos(cam.ang) * d; cam.y = P0.y - Math.sin(cam.ang) * d; cam.sx = cam.sy = 0; cam.shake = 0;
      };
      for (let k = 0; k < (o.frames || 12); k++) {
        stepParticles(1 / 60); stepEmitters(G.W, r, 1 / 60); interp(G, 1);
        updateCam(G, 1 / 60, true); cam.shake = 0; cam.sx = cam.sy = 0; aimCam();
        renderFrame(G, 1 / 60);
      }
      // upscale (nearest) and draw the overlay crisp at the output size
      const sc = Math.max(1, Math.round((o.px || 1400) / Math.max(V.W, V.H)));
      const out = makeCanvas(V.W * sc, V.H * sc), ox = out.getContext('2d');
      ox.imageSmoothingEnabled = false; ox.drawImage(V.cv, 0, 0, out.width, out.height);
      const meta = X.overlay(ox, G, sc, o.overlay || [], tgt, o);
      meta.course = C.def.id; meta.target = tgt.label; meta.s = Math.round(tgt.s); meta.lat = Math.round(tgt.lat);
      meta.room = roomName(C, tgt.s); meta.riderS = Math.round(r.s); meta.view = [V.W, V.H]; meta.scale = sc; meta.tod = C.def.tod; meta.cam = camMode;
      let fin = out;
      if (o.bezel) fin = X.bezel(fin);
      if (o.caption !== false) fin = X.caption(fin, o.title || [C.def.id, tgt.label, 's ' + meta.s + (tgt.lat ? ' lat ' + meta.lat : ''), meta.room && 'room ' + meta.room, 'zoom ' + z, C.def.tod, o.glow ? 'glow ' + o.glow : '', o.mock ? 'MOCK' : ''].filter(Boolean).join(' · '));
      return { url: fin.toDataURL('image/png'), meta };
    } finally { undo(); undoSL(); if (glowKeep) { LIGHTFX.mode = glowKeep[0]; LIGHTFX.res = glowKeep[1]; LIGHTFX.dither = glowKeep[2]; } GAME._courses[ci] = null; }
  };
  // ---- moments (shoot --until, clip --moment) -----------------------------------------------------------
  // (C, rider, events of the last sim step) -> true while the moment lasts; the first tick it turns true counts.
  // State moments: air (well off the snow), spin (mid-spin), grab (grabbing mid-spin), flip (upside down), rail.
  // Event moments (one tick): jump (pop), land, stomp (a stomped landing: ring and STOMPED!), trick, bail.
  const evk = (k, f) => (C, r, ev) => ev.some(e => e.k === k && (!f || f(e)));
  X.MOMENTS = {
    air: (C, r) => r.air && r.airT > 0.3 && r.z - terrainSL(C, r.s, r.lat) > 14,
    spin: (C, r) => r.air && r.airT > 0.2 && Math.abs(r.spin) > 1.2 && Math.abs(Math.abs(r.spin) % Math.PI - Math.PI / 2) < 0.9,
    grab: (C, r) => r.air && r.grab >= 0 && Math.abs(r.spin) > 0.8,
    flip: (C, r) => r.air && Math.abs(Math.abs(r.flip) % TAU - Math.PI) < 1.2,
    rail: (C, r) => !!r.rail,
    jump: evk('jump'), land: evk('land'), stomp: evk('trick', e => e.stomp), trick: evk('trick'), bail: evk('bail'),
  };

  // ---- clips (pl clip) -----------------------------------------------------------------------------------
  // Deterministic: Math.random is seeded for the clip (rivals' grid seed, particles, shake), the sim steps at its
  // fixed 120 Hz and every video frame is exactly 120/fps steps, so the same options film the same ride, in any
  // build: that is what makes an A/B (two builds, two settings) line up frame for frame.
  // Two passes: the first rides the sim alone to find the anchor (the rider reaching the target, or the moment
  // after it), the second restarts, fast-forwards to `pre` seconds before the anchor and films.
  //   world (default): the shoot renderer, low-res canvas, no HUD; frames come back as PNG data URLs
  //   hud: the real game loop (frame()) with the DOM HUD, CSS animations stepped by hand; pl screenshots the page
  X.seed = (n) => {
    if (!_orig.random) _orig.random = Math.random;
    let a = (n >>> 0) || 1;
    Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  X.unseed = () => { if (_orig.random) Math.random = _orig.random; };
  // the bot's input; flip 'back'|'front' holds a flip on every air until nearly round, then lets go (so it can stomp)
  X.botIn = (G, bot, flip) => {
    const r = G.run.rider;
    const inp = bot === 'none' ? { steer: 0, up: false, down: true, jump: false, grab: false, boost: false } : botInput(G.C, r, bot || 'pro', G.mem);
    if (flip && r.air) { const hold = r.airT > 0.12 && Math.abs(r.flip) < TAU - 1.1; inp.up = hold && flip === 'front'; inp.down = hold && flip === 'back'; }
    return inp;
  };
  // the screen side of the game's events (90_main handleEvents) without sound, HUD or Math.random use
  X.fx = (G, ev) => {
    const r = G.run.rider;
    for (const e of ev) {
      if (e.k === 'jump') burst(r.x, r.y, r.z, 4, 40);
      else if (e.k === 'bounce') burst(r.x, r.y, r.z, 8, 60);
      else if (e.k === 'scrape') { cam.shake = Math.max(cam.shake, 0.35); burst(r.x, r.y, r.z, 6, 60); }
      else if (e.k === 'land') { burst(r.x, r.y, r.z, e.hard ? 12 : 6, e.hard ? 90 : 60); if (e.hard) cam.shake = Math.max(cam.shake, 0.6); }
      else if (e.k === 'trick' && e.stomp && typeof shockStart === 'function') shockStart(G, e.pts);
      else if (e.k === 'bail') { cam.shake = e.msg === 'CREVASSE' ? 0.45 : 1; burst(r.x, r.y, r.tz, 16, 110); }
    }
  };
  let K = null;
  // o: shoot's target and view options, plus fps, secs, pre, moment, skip, within, bot, flip, rivals, seed, hud
  X.clipStart = (o) => {
    if (K) X.clipEnd();
    const ci = X.courseIndex(o.course), fps = o.fps || 30, sub = Math.max(1, Math.round(120 / fps));
    K = { o, ci, fps, sub, dtf: sub / 120, log: [], undo: X.patch(ci, o), hud: !!o.hud };
    if (o.mockSrc) { window.SHOT = Object.assign({ after: true }, o.mockData || {}, o); (0, eval)(o.mockSrc); } // --mock layer.js (monkey-patches the page: one clip per page)
    // --glow for the clip only, as in shoot (59_light.js)
    if (o.glow && typeof LIGHTFX !== 'undefined') {
      K.glowKeep = [LIGHTFX.mode, LIGHTFX.res, LIGHTFX.dither]; const g = o.glow;
      LIGHTFX.mode = g === 'classic' ? 'classic' : 'soft'; LIGHTFX.dither = g === 'dither' || g === 'full'; if (g === 'full') LIGHTFX.res = 1;
    }
    GAME._courses[ci] = null;
    const begin = () => {
      X.seed(o.seed || 1);
      if (K.hud) {
        SAVE.set.lessons = false; SAVE.set.ghost = false; SAVE.set.mode = o.rivals ? 'race' : 'trial';
        GAME.world(ci); // built now, so go() starts the run at once (a fresh course starts it on a timer, after the fast-forward)
        GAME.go('race', ci);
      } else {
        GAME.start(ci, true); GAME.state = 'menu'; MENU.hide && MENU.hide(); HUD && HUD.show && HUD.show(false);
        if (!o.rivals) GAME.G.rivals = null;
      }
      return GAME.G;
    };
    const tick = (G) => {
      const r = G.run.rider;
      stepRun(G.run, X.botIn(G, o.bot, o.flip));
      if (G.rivals) { raceStep(G); if (G.rvShow) G.rvShow.length = 0; }
      const ev = r.events.slice(); r.events.length = 0; return ev;
    };
    K.tick = tick;
    // pass 1: find the anchor tick
    let G = begin(), C = G.C, r = G.run.rider;
    const tgt = X.resolve(C, o, G.W);
    const camMode = K.hud ? 'rider' : o.cam || (o.s != null || o.pct != null ? 'rider' : 'target');
    const rs = camMode === 'rider' ? tgt.s : Math.max(0, tgt.s - (o.ahead != null ? +o.ahead : 110));
    let t = 0;
    while (r.s < rs && !G.run.done && t < 120 * 400) { tick(G); t++; }
    if (r.s < rs) throw new Error('the bot never reached s ' + Math.round(rs) + ' (stopped at ' + Math.round(r.s) + ')');
    if (o.moment) {
      const want = X.MOMENTS[o.moment];
      if (!want) throw new Error('--moment ' + Object.keys(X.MOMENTS).join('|'));
      let seen = 0, was = false, found = false;
      for (let n = 0; n < 120 * (o.within || 10) && !G.run.done; n++) {
        const ev = tick(G); t++;
        const ok = !!want(C, r, ev);
        if (ok && !was && seen++ >= (o.skip || 0)) { found = true; break; }
        was = ok;
      }
      if (!found) throw new Error('--moment ' + o.moment + ': none within ' + (o.within || 10) + ' s of s ' + Math.round(rs) + (o.skip ? ' (skipping ' + o.skip + ')' : ''));
    }
    const anchor = t, anchorS = r.s;
    const pre = o.pre != null ? +o.pre : o.moment ? 1.5 : 0;
    const start = Math.max(0, anchor - Math.round(pre * 120));
    const warm = Math.min(Math.round(0.5 * fps), Math.floor(start / sub));
    // pass 2: same seed, same ride, up to the first warm-up frame
    G = begin(); C = G.C; r = G.run.rider;
    for (let k = 0; k < start - warm * sub; k++) tick(G);
    K.t = start - warm * sub; K.anchor = anchor;
    K.meta = { course: C.def.id, target: tgt.label, s: Math.round(tgt.s), moment: o.moment || null, anchorS: Math.round(anchorS), anchorT: +(anchor / 120).toFixed(2), clipT0: +(start / 120).toFixed(2), room: roomName(C, anchorS), fps, cam: camMode };
    if (K.hud) {
      K.vnow = 1e6; GAME.last = K.vnow; GAME.acc = 0;
      K.readInput = readInput; readInput = () => X.botIn(GAME.G, o.bot, o.flip);
      K.handleEvents = handleEvents;
      handleEvents = (G) => { for (const e of G.run.rider.events) K.log.push(Object.assign({ t: +((K.t - start) / 120).toFixed(2), s: Math.round(G.run.rider.s) }, e)); K.handleEvents(G); };
      K.anims = new Map();
    } else {
      const base = Array.isArray(o.view) ? o.view : X.FRAMES[o.frame || 'phone'] || X.FRAMES.phone, z = +(o.zoom || 1);
      X.setView(base[0] / z, base[1] / z);
      G.chunkBudget = 1e9;
      const P0 = trackPoint(C, tgt.s, tgt.lat);
      K.aim = () => {
        if (camMode !== 'target') return;
        cam.ang = o.ang != null ? +o.ang : P0.a; cam.lead = 0;
        const d = (V.ay - V.H / 2) / SQ;
        cam.x = P0.x - Math.cos(cam.ang) * d; cam.y = P0.y - Math.sin(cam.ang) * d; cam.sx = cam.sy = 0; cam.shake = 0;
      };
      P.n = 0; if (typeof SHOCK !== 'undefined') SHOCK.list.length = 0;
      interp(G, 1); cam.ang = C.a[r.i]; updateCam(G, 0, true); K.aim();
    }
    K.start = start;
    X.clipFrames(warm, true);
    K.meta.view = K.hud ? [innerWidth, innerHeight] : [V.W, V.H];
    return K.meta;
  };
  // n frames; world mode returns their PNG data URLs, hud mode returns nothing (pl screenshots the page)
  X.clipFrames = (n, skip) => {
    const out = [], G = GAME.G, r = G.run.rider;
    for (let k = 0; k < n; k++) {
      if (K.hud) {
        K.vnow += 1000 / K.fps; frame(K.vnow); K.t += K.sub;
        X.animStep(1000 / K.fps);
        continue;
      }
      for (let j = 0; j < K.sub; j++) {
        const ev = K.tick(G); K.t++;
        X.fx(G, ev);
        for (const e of ev) if (e.k !== 'grind' || e.on) K.log.push(Object.assign({ t: +((K.t - K.start) / 120).toFixed(2), s: Math.round(r.s) }, e));
      }
      G.time += K.dtf; interp(G, 1);
      stepParticles(K.dtf); stepKnocked(G.W, K.dtf); stepEmitters(G.W, r, K.dtf); riderFx(G, K.dtf);
      updateCam(G, K.dtf, false); K.aim();
      renderFrame(G, K.dtf);
      if (!skip) out.push(V.cv.toDataURL('image/png'));
    }
    return out;
  };
  // CSS animations and transitions (the HUD's stamps) run on the stepped clock, not the wall clock
  X.animStep = (ms) => {
    for (const an of document.getAnimations()) {
      if (!K.anims.has(an)) { an.pause(); K.anims.set(an, 0); }
      const t = K.anims.get(an) + ms; K.anims.set(an, t); an.currentTime = t;
    }
  };
  X.clipEnd = () => {
    if (!K) return null;
    const meta = K.meta || {}, r = GAME.G && GAME.G.run.rider;
    if (meta && r) { meta.endS = Math.round(r.s); meta.events = K.log.filter(e => e.t >= 0 && /^(trick|bail|land|jump|grind)$/.test(e.k)).map(e => ({ t: e.t, s: e.s, k: e.k, name: e.name, stomp: e.stomp || undefined, msg: e.msg, on: e.on })); }
    if (K.readInput) readInput = K.readInput;
    if (K.handleEvents) handleEvents = K.handleEvents;
    if (K.glowKeep) { LIGHTFX.mode = K.glowKeep[0]; LIGHTFX.res = K.glowKeep[1]; LIGHTFX.dither = K.glowKeep[2]; }
    K.undo(); X.unseed(); GAME._courses[K.ci] = null; K = null;
    return meta;
  };
  // a label strip for an A/B panel, w px wide
  X.labelStrip = (w, txt, h) => {
    h = h || 40; const cv = makeCanvas(w, h), c = cv.getContext('2d');
    c.fillStyle = '#14161f'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9fdcf0'; c.font = 'bold ' + Math.round(h * 0.55) + 'px monospace'; c.textBaseline = 'middle'; c.fillText(txt, 10, h / 2 + 1, w - 20);
    return cv.toDataURL('image/png');
  };
  // overlay layers: line (pro bot green, clean bot blue), edge, props, solids, s (ticks), rooms, inview
  X.overlay = (ctx, G, sc, layers, tgt, o) => {
    const C = G.C, W = G.W, has = (k) => layers.includes(k) || layers.includes('all');
    const S = (x, y, z) => [scrX(x, y) * sc, (scrY(x, y) - (z ? zLift(z) : 0)) * sc];
    const inside = ([x, y]) => x > -40 && y > -40 && x < ctx.canvas.width + 40 && y < ctx.canvas.height + 40;
    const label = (txt, x, y, col, size) => {
      ctx.font = 'bold ' + (size || Math.max(11, 4 * sc)) + 'px monospace'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(15,18,30,0.78)'; ctx.fillRect(x - 3, y - 9, w + 6, 18);
      ctx.fillStyle = col || '#fff'; ctx.fillText(txt, x, y);
    };
    const poly = (pts, col, w, dash) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore(); };
    const meta = { inView: {} };
    const s0 = tgt.s - 900, s1 = tgt.s + 900;
    if (has('edge')) for (const sd of [-1, 1]) {
      const pts = []; for (let s = Math.max(0, s0); s < Math.min(C.len, s1); s += 8) { const P = trackPoint(C, s, sd * X.hwAt(C, s)); pts.push(S(P.x, P.y)); }
      poly(pts, 'rgba(255,255,255,0.9)', 2, [6, 6]);
    }
    if (has('line')) for (const [sk, col] of [['clean', '#2f7bff'], ['pro', '#18c964']]) {
      G._plxPaths = G._plxPaths || {};
      const R = G._plxPaths[sk] || (G._plxPaths[sk] = X.ride(C, W, sk));
      const pts = R.path.filter(p => p.s > s0 && p.s < s1).map(p => S(p.x, p.y));
      poly(pts, col, Math.max(2, sc * 0.8));
      for (const b of R.bails) if (b.s > s0 && b.s < s1) { const P = trackPoint(C, b.s, b.lat), q = S(P.x, P.y); if (inside(q)) label('✗ ' + sk + ' ' + b.why, q[0] + 6, q[1], '#ff6b6b'); }
    }
    if (has('solids')) {
      ctx.save(); ctx.strokeStyle = 'rgba(255,40,40,0.95)'; ctx.lineWidth = 2;
      for (let k = 0; k < W.ox.length; k++) {
        if (!(W.ocol[k] > 0) || (W.ofl[k] & (OB_NOCOL | OB_HANG))) continue;
        const q = S(W.ox[k], W.oy[k]); if (!inside(q)) continue;
        const lq = locateAny(C, W.ox[k], W.oy[k]); if (lq.i < 0 || Math.abs(lq.lat) > C.hw[lq.i] + 30) continue; // only solids on or at the edge of the piste
        ctx.beginPath(); ctx.ellipse(q[0], q[1], W.ocol[k] * sc, W.ocol[k] * sc * SQ, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
    }
    if (has('props')) for (const t of X.targets(C)) {
      if (t.type === 'room' || t.type === 'gate' || t.type === 'secret' || t.type === 'island') continue;
      if (t.s < s0 || t.s > s1) continue;
      const P = trackPoint(C, t.s, t.lat), q = S(P.x, P.y); if (!inside(q)) continue;
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(q[0] - 4, q[1] - 4, 8, 8);
      label(t.id + ' s' + Math.round(t.s) + (t.lat ? ' @' + Math.round(t.lat) : ''), q[0] + 8, q[1] - 10, t.type === 'prop' ? '#ffd23f' : '#9fdcf0');
    }
    if (has('s')) for (let s = Math.ceil(Math.max(0, s0) / 100) * 100; s < Math.min(C.len, s1); s += 100) {
      const A = trackPoint(C, s, -10), B = trackPoint(C, s, 10), q = S(B.x, B.y);
      if (!inside(q)) continue; poly([S(A.x, A.y), q], '#ff3d7f', 2); label('s' + s, q[0] + 4, q[1], '#ff9ac0', 11);
    }
    if (has('rooms')) for (const t of X.targets(C)) if (t.type === 'room' && t.s > s0 && t.s < s1) {
      const hw = X.hwAt(C, t.s), A = trackPoint(C, t.s, -hw - 40), B = trackPoint(C, t.s, hw + 40);
      poly([S(A.x, A.y), S(B.x, B.y)], '#c08bff', 3, [10, 6]); const q = S(B.x, B.y); label('ROOM ' + t.id, Math.min(q[0], ctx.canvas.width - 160), q[1] - 12, '#d8b8ff');
    }
    // what is in frame (always reported in meta; drawn as a legend with 'inview')
    for (let k = 0; k < W.ox.length; k++) {
      const x = scrX(W.ox[k], W.oy[k]), y = scrY(W.ox[k], W.oy[k]);
      if (x < 0 || y < 0 || x > V.W || y > V.H) continue;
      const nm = W.models[W.om[k]].name || '?'; meta.inView[nm] = (meta.inView[nm] || 0) + 1;
    }
    meta.props = X.targets(C).filter(t => t.type === 'prop' || t.type === 'kick' || t.type === 'rail').filter(t => { const P = trackPoint(C, t.s, t.lat), x = scrX(P.x, P.y), y = scrY(P.x, P.y); return x >= 0 && y >= 0 && x <= V.W && y <= V.H; }).map(t => t.id);
    if (has('inview')) { let y = 30; for (const [k, v] of Object.entries(meta.inView).sort((a, b) => b[1] - a[1]).slice(0, 14)) { label(v + ' ' + k, 8, y, '#fff', 12); y += 20; } }
    return meta;
  };
  X.caption = (cv, txt) => {
    const h = 34, out = makeCanvas(cv.width, cv.height + h), c = out.getContext('2d');
    c.fillStyle = '#14161f'; c.fillRect(0, 0, out.width, out.height); c.drawImage(cv, 0, h);
    c.fillStyle = '#e8ecf5'; c.font = 'bold 15px monospace'; c.textBaseline = 'middle'; c.fillText(txt, 10, h / 2, out.width - 20);
    return out;
  };
  X.bezel = (cv) => {
    const p = Math.round(cv.width * 0.045), out = makeCanvas(cv.width + 2 * p, cv.height + 2 * p), c = out.getContext('2d');
    c.fillStyle = '#0b0c10'; c.beginPath(); c.roundRect(0, 0, out.width, out.height, p * 2.4); c.fill();
    c.save(); c.beginPath(); c.roundRect(p, p, cv.width, cv.height, p * 1.4); c.clip(); c.drawImage(cv, p, p); c.restore();
    c.fillStyle = '#0b0c10'; c.beginPath(); c.roundRect(out.width / 2 - cv.width * 0.16, p + 6, cv.width * 0.32, p * 0.9, p * 0.45); c.fill();
    return out;
  };
  return X;
})();
if (typeof globalThis !== 'undefined') globalThis.PLX = PLX;
