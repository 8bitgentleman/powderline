// ==== 89_dev.js ====
// Dev mode: a lab for checking features by eye and hand. Hidden from players. Turn it on with ?dev or #dev in the
// URL, any #lab=... link, or a long press (1 s) on the title logo (remembered in localStorage 'powderline.dev').
//   Title: a "Dev lab" button opens the lab menu (the hidden LAB courses from 49_lab.js and every course).
//   In a run: the DEV chip (or the ` key) opens the panel: jump to a distance / room / prop, slow-mo, pause and
//   frame step, free camera (drag to pan, wheel or +/- to zoom), overlays (solids, bot lines, labels, rooms,
//   s ticks, edges, the same layers as `node tools/pl.js shoot --overlay`), time of day, no-bail, the pro bot as a
//   ghost, an FPS / chunk readout, and "copy spot" (a deep link and the matching pl command).
//   Tweak mode (in the panel): drag course features (props, kickers, rails, inflatables, banners ...) along and
//   across the run, bend turns and widen or narrow the piste, rebuilt live; export the script change as a snippet
//   to hand to a thread. Nothing is saved into source.
// Deep links: #dev&course=<id>&s=<n>[&lat=<n>][&zoom=<z>]  (add &lab=terrain for a lab course).
// Hooks (by wrapping globals, so game files stay untouched): frame (time scale), updateCam (free camera),
// bail (no-bail), MENU.title (button, long press), GAME.start (ghost, tweaks). Headless tests skip this file's body.
var DEV = { on: false };
if (typeof window !== 'undefined' && typeof frame === 'function' && typeof MENU !== 'undefined') (() => {
  // GAME is declared after this file (90_main.js): touch it only from functions that run later
  const D = DEV, LS = 'powderline.dev';
  const hashArgs = () => { const o = {}; for (const p of (location.hash || '').replace(/^#/, '').split('&')) { const [k, v] = p.split('='); if (k) o[k] = v == null ? true : decodeURIComponent(v); } return o; };
  const H = hashArgs();
  try { D.on = /[?&]dev\b/.test(location.search) || !!H.dev || !!H.lab || localStorage.getItem(LS) === '1'; } catch (e) { D.on = !!H.dev; }
  Object.assign(D, { scale: 1, paused: false, stepReq: 0, free: false, zoom: 1, cx: 0, cy: 0, ca: 0, ov: { solids: false, lines: false, labels: false, rooms: false, s: false, edges: false },
    tod: null, noBail: false, ghost: false, panel: false, tweak: false, fps: 60, ms: 0 });
  const el = (tag, attrs, html) => { const e = document.createElement(tag); Object.assign(e, attrs || {}); if (html != null) e.innerHTML = html; return e; };
  const st = el('style', {}, `
#devchip{position:fixed;left:6px;top:50%;z-index:30;font:bold 11px monospace;padding:5px 7px;border-radius:5px;background:#14161fcc;color:#ffd23f;border:1px solid #ffd23f88;cursor:pointer;user-select:none}
#devpanel{position:fixed;left:6px;top:6px;z-index:31;width:min(300px,72vw);max-height:calc(100% - 12px);overflow:auto;font:12px monospace;color:#e8ecf5;background:#14161fe6;border:1px solid #ffffff22;border-radius:8px;padding:8px;box-sizing:border-box}
#devpanel h4{margin:8px 0 4px;font-size:11px;color:#9fdcf0;letter-spacing:.05em;text-transform:uppercase}
#devpanel button{font:11px monospace;background:#2a2f40;color:#fff;border:1px solid #ffffff2a;border-radius:4px;padding:3px 6px;margin:1px;cursor:pointer}
#devpanel button.on{background:#ffd23f;color:#14161f}
#devpanel select,#devpanel input[type=number],#devpanel input[type=text],#devpanel textarea{font:11px monospace;background:#0b0c10;color:#fff;border:1px solid #ffffff33;border-radius:4px;padding:2px 4px;max-width:100%;box-sizing:border-box}
#devpanel label{display:inline-block;margin:1px 6px 1px 0;cursor:pointer}
#devpanel .ro{white-space:pre;color:#c8d0e0;font-size:11px;line-height:1.35}
#devpanel .x{float:right}
#devov{position:fixed;inset:0;pointer-events:none;z-index:20}
#devdrag{position:fixed;inset:0;z-index:19;cursor:grab;touch-action:none;display:none}
#devtoast{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:32;font:bold 12px monospace;background:#14161fe6;color:#ffd23f;padding:5px 10px;border-radius:5px;opacity:0;transition:opacity .3s;pointer-events:none}`);
  document.head.appendChild(st);
  const ov = el('canvas', { id: 'devov' }), drag = el('div', { id: 'devdrag' }), chip = el('div', { id: 'devchip' }, 'DEV'), panel = el('div', { id: 'devpanel' }), toastEl = el('div', { id: 'devtoast' });
  panel.style.display = 'none';
  for (const e of [ov, drag, chip, panel, toastEl]) document.body.appendChild(e);
  const show = () => { chip.style.display = D.on && !D.panel && GAME.state !== 'menu' ? '' : 'none'; panel.style.display = D.on && D.panel ? '' : 'none'; drag.style.display = D.on && (D.free || D.tweak) ? 'block' : 'none'; };
  let toastT = 0; D.toast = (t) => { toastEl.textContent = t; toastEl.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => (toastEl.style.opacity = 0), 1600); };
  chip.onclick = () => { D.panel = true; D.build(); show(); };

  // ---------- what is where ----------
  const tokOf = (key) => { for (const t in PROP_TOK) if (PROP_TOK[t][0] === key) return t; const m = ((PROPS[key] || {}).token || '').match(/^P([a-z]+)/); return m ? m[1] : key; };
  D.targets = (C) => {
    const out = [], n = {};
    for (const r of (typeof roomsOf === 'function' && roomsOf(C)) || []) out.push({ g: 'room', id: r.name, s: r.s0, lat: 0 });
    for (const p of C.F.prop) { const t = tokOf(p.kind); n[t] = (n[t] || 0) + 1; out.push({ g: 'prop', id: t + '#' + n[t], s: p.s, lat: p.lat }); }
    C.F.kick.forEach((k, i) => out.push({ g: 'kick', id: 'K' + k.size + ' #' + (i + 1), s: k.s, lat: k.lat }));
    C.F.rail.forEach((q, i) => out.push({ g: 'rail', id: 'rail#' + (i + 1), s: q.s, lat: q.lat || 0 }));
    C.F.crack.forEach((q, i) => out.push({ g: 'crack', id: 'crack#' + (i + 1), s: q.s, lat: 0 }));
    C.F.drop.forEach((q, i) => out.push({ g: 'drop', id: 'drop#' + (i + 1), s: q.s, lat: 0 }));
    C.F.gate.forEach((q, i) => out.push({ g: 'gate', id: 'gate#' + (i + 1), s: q.s, lat: 0 }));
    return out;
  };
  const roomName = (C, s) => { const r = typeof roomAt === 'function' ? roomAt(C, s) : null; return r ? r.name : ''; };

  // ---------- jump ----------
  D.jump = (s, lat) => {
    const G = GAME.G; if (!G) return; const C = G.C, r = G.run.rider;
    s = clamp(+s || 0, C.startS, C.finishS - 20); lat = +lat || 0;
    const P = trackPoint(C, s, lat), sp = Math.max(r.speed || 0, 160);
    Object.assign(r, { x: P.x, y: P.y, px: P.x, py: P.y, a: P.a, pa: P.a, vx: Math.cos(P.a) * sp, vy: Math.sin(P.a) * sp, s, lat, air: false, rail: null, bail: 0, vz: 0, flip: 0, flipRate: 0, spin: 0, spinRate: 0, grab: -1, grabbed: -1, load: 0, sketch: 0, hitT: 0.5, speed: sp });
    r.i = clamp(Math.round(s / STEP), 0, C.n - 1); r.gi = r.i; r.glat = lat; r.bailS = s;
    refreshNear(C, r); r.z = r.pz = groundAt(C, P.x, P.y, r.i, r.kicks).z;
    r.nextGate = C.F.gate.filter(g => g.s <= s).length;
    if (G.run.t < 0) G.run.t = 0;
    if (D.free) { D.cx = P.x; D.cy = P.y; D.ca = P.a; } else { cam.ang = C.a[r.i]; interp(G, 1); updateCam(G, 0, true); }
  };

  // ---------- time ----------
  const _frame = frame; let vnow = null, lastReal = null;
  frame = function (now) {
    if (!D.on) { lastReal = null; return _frame(now); }
    if (lastReal == null) { lastReal = now; vnow = GAME.last || now; }
    const real = now - lastReal; lastReal = now;
    if (real > 0) D.fps += (1000 / real - D.fps) * 0.1;
    let d = D.paused ? 0 : real * D.scale;
    if (D.stepReq) { d += 1000 / 60; D.stepReq--; }
    vnow += d;
    const t0 = performance.now(); _frame(vnow); D.ms += (performance.now() - t0 - D.ms) * 0.1;
    try { D.after(); } catch (e) { console.error('dev', e); }
  };

  // ---------- camera ----------
  const _uc = updateCam;
  updateCam = function (G, dt, snap) {
    if (D.on && D.free) { cam.x = D.cx; cam.y = D.cy; cam.ang = D.ca; cam.shake = 0; cam.sx = cam.sy = 0; return; }
    _uc(G, dt, snap);
  };
  D.applyView = () => {
    if (!V.cv) return;
    const rc = V.cv.parentElement.getBoundingClientRect();
    resizeView(Math.max(200, rc.width), Math.max(200, rc.height), Math.min(3, window.devicePixelRatio || 1));
    if (D.zoom === 1) return;
    const cssW = V.W * V.scale, cssH = V.H * V.scale, w = Math.max(40, Math.ceil(V.W / D.zoom)), h = Math.max(40, Math.ceil(V.H / D.zoom));
    const cv = V.cv; cv.width = w; cv.height = h; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    V.W = w; V.H = h; V.ay = Math.round(h * 0.68); V.scale = cssW / w;
    V.ctx = cv.getContext('2d', { alpha: false }); V.ctx.imageSmoothingEnabled = false;
    V.sh = makeCanvas(w, h); V.shx = V.sh.getContext('2d'); V.shx.imageSmoothingEnabled = false;
    V.lt = makeCanvas(w, h); V.ltx = V.lt.getContext('2d');
  };
  addEventListener('resize', () => setTimeout(() => { if (D.zoom !== 1) D.applyView(); }, 0));
  D.setZoom = (z) => { D.zoom = clamp(Math.round(z * 100) / 100, 0.25, 4); D.applyView(); D.build && D.panel && D.sync(); };
  D.setFree = (on) => { D.free = on; if (on) { D.cx = cam.x; D.cy = cam.y; D.ca = cam.ang; } show(); D.sync(); };
  // screen (css px) delta -> world delta, through the camera matrix
  const cssK = () => V.cv.getBoundingClientRect().width / V.W;
  const toWorldD = (dx, dy) => { const k = cssK(); dx /= k; dy /= k; const det = cam.a * cam.d - cam.b * cam.c; return [(cam.d * dx - cam.c * dy) / det, (-cam.b * dx + cam.a * dy) / det]; };
  const toWorld = (px, py) => { const rc = V.cv.getBoundingClientRect(), k = rc.width / V.W; const sx = (px - rc.left) / k - cam.e, sy = (py - rc.top) / k - cam.f; const det = cam.a * cam.d - cam.b * cam.c; return [(cam.d * sx - cam.c * sy) / det, (-cam.b * sx + cam.a * sy) / det]; };
  const toCss = (x, y, z) => { const rc = V.cv.getBoundingClientRect(), k = rc.width / V.W; return [rc.left + scrX(x, y) * k, rc.top + (scrY(x, y) - (z ? zLift(z) : 0)) * k]; };
  let dragAt = null;
  drag.addEventListener('pointerdown', (e) => { drag.setPointerCapture(e.pointerId); dragAt = [e.clientX, e.clientY]; if (D.tweak) D.tw.down(e); });
  drag.addEventListener('pointermove', (e) => {
    if (!dragAt) return;
    if (D.tweak && D.tw.move(e)) { dragAt = [e.clientX, e.clientY]; return; }
    if (!D.free) return;
    const [wx, wy] = toWorldD(e.clientX - dragAt[0], e.clientY - dragAt[1]); D.cx -= wx; D.cy -= wy; dragAt = [e.clientX, e.clientY];
  });
  drag.addEventListener('pointerup', (e) => { dragAt = null; if (D.tweak) D.tw.up(e); });
  drag.addEventListener('wheel', (e) => { e.preventDefault(); D.setZoom(D.zoom * (e.deltaY > 0 ? 0.9 : 1.1)); }, { passive: false });

  // ---------- no-bail ----------
  const _bail = bail;
  bail = function (r, msg, respawn, why) {
    if (D.on && D.noBail && GAME.G && r === GAME.G.run.rider && !/oob|crevasse|REWIND/i.test((why || '') + ' ' + msg)) { if (r.bail <= 0) D.toast('no-bail: ' + (why || msg)); return; }
    return _bail(r, msg, respawn, why);
  };

  // ---------- bot lines and the pro ghost ----------
  D.lines = (G) => {
    if (G.C._devLines) return G.C._devLines;
    const out = {};
    for (const sk of ['pro', 'clean']) {
      const run = makeRun(G.C, G.W), r = run.rider, mem = {}, path = [], bails = []; let last = -1e9; r.hype = 0;
      while (!run.done && run.t < 400) { stepRun(run, botInput(G.C, r, sk, mem)); for (const e of r.events) if (e.k === 'bail') bails.push([r.x, r.y, e.why || e.msg]); r.events.length = 0; if (r.s - last >= 8) { last = r.s; path.push(r.x, r.y); } }
      out[sk] = { path, bails, rec: run.ghostRec, time: run.time };
      for (let o = 0; o < G.W.ofl.length; o++) G.W.ofl[o] &= ~OB_GONE; if (G.W.knocked) G.W.knocked.length = 0;
    }
    return (G.C._devLines = out);
  };
  D.hookStart = () => {
    const _start = GAME.start.bind(GAME);
    GAME.start = function (i, attract) {
      _start(i, attract);
      if (D.on && D.ghost && !attract) { this.G.ghost = D.lines(this.G).pro.rec; }
      if (D.on && D.tod != null) D.applyTod();
      if (D.on && D.zoom !== 1) D.applyView();
    };
  };

  // ---------- time of day ----------
  const hexRGB3 = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  D.applyTod = () => {
    const G = GAME.G; if (!G) return;
    const C = G.C; if (C.def._tod0 == null) C.def._tod0 = C.def.tod;
    if (D.tod == null) { C.def.tod = C.def._tod0; return; }
    const keys = ['day', 'dusk', 'night'], t = clamp(D.tod, 0, 2), k = Math.min(1, Math.floor(t)), f = t - k, A = TOD[keys[k]], B = TOD[keys[k + 1]];
    const amb = (A.amb || B.amb) ? [0, 1, 2].map(j => Math.round(lerp((A.amb || [255, 255, 255])[j], (B.amb || [255, 255, 255])[j], f))) : null;
    const sa = hexRGB3(A.sky), sb = hexRGB3(B.sky), sky = sa.reduce((acc, v, j) => (acc << 8) | Math.round(lerp(v, sb[j], f)), 0);
    TOD.dev = { amb, sky, shadow: lerp(A.shadow, B.shadow, f), snow: lerp(A.snow, B.snow, f), lights: t > 1.4 };
    C.def.tod = 'dev';
    for (const ch of G.chunks.values()) ch.cv.width = 0; G.chunks.clear(); G.job = null;
  };

  // ---------- overlay ----------
  D.after = () => {
    show();
    const G = GAME.G; if (!G) return;
    if (D.panel && (D._ro = (D._ro || 0) + 1) % 15 === 0) D.readout();
    const any = D.tweak || Object.values(D.ov).some(Boolean);
    const dpr = window.devicePixelRatio || 1, W = Math.round(innerWidth * dpr), Hh = Math.round(innerHeight * dpr);
    // a full-size canvas over the game costs the browser time every frame, so it is only there while it shows something
    const on = D.on && any; if (ov._on !== on) { ov._on = on; ov.style.visibility = on ? '' : 'hidden'; if (!on) ov.width = ov.height = 1; }
    if (!on) return;
    if (ov.width !== W || ov.height !== Hh) { ov.width = W; ov.height = Hh; }
    const c = ov.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, Hh);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const C = G.C, Wd = G.W, k = cssK(), inside = (p) => p[0] > -60 && p[1] > -60 && p[0] < innerWidth + 60 && p[1] < innerHeight + 60;
    const label = (t, x, y, col) => { c.font = 'bold 11px monospace'; c.textBaseline = 'middle'; const w = c.measureText(t).width; c.fillStyle = 'rgba(15,18,30,.8)'; c.fillRect(x - 2, y - 8, w + 4, 16); c.fillStyle = col || '#fff'; c.fillText(t, x, y); };
    const poly = (pts, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); for (let j = 0; j < pts.length; j += 2) { const p = toCss(pts[j], pts[j + 1]); j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); c.setLineDash([]); };
    // the stretch of course near the camera
    const q = locateAny(C, cam.x, cam.y), sMid = q.i >= 0 ? q.s : G.run.rider.s, span = Math.max(V.W, V.H) * 1.3, s0 = Math.max(0, sMid - span), s1 = Math.min(C.len, sMid + span);
    if (D.ov.edges) for (const sd of [-1, 1]) { const pts = []; for (let s = s0; s < s1; s += 8) { const P = trackPoint(C, s, sd * C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)]); pts.push(P.x, P.y); } poly(pts, 'rgba(255,255,255,.9)', 1.5, [5, 5]); }
    if (D.ov.lines) {
      const L = D.lines(G);
      for (const [sk, col] of [['clean', '#2f7bff'], ['pro', '#18c964']]) {
        const P = L[sk].path, pts = []; for (let j = 0; j < P.length; j += 2) { const ql = locateAny(C, P[j], P[j + 1]); if (ql.i >= 0 && ql.s > s0 && ql.s < s1) pts.push(P[j], P[j + 1]); }
        poly(pts, col, 2.5);
        for (const b of L[sk].bails) { const p = toCss(b[0], b[1]); if (inside(p)) label('✗ ' + sk + ' ' + b[2], p[0] + 4, p[1], '#ff6b6b'); }
      }
    }
    if (D.ov.solids) {
      c.strokeStyle = 'rgba(255,40,40,.95)'; c.lineWidth = 1.5;
      for (let o = 0; o < Wd.ox.length; o++) {
        if (!(Wd.ocol[o] > 0) || (Wd.ofl[o] & (OB_NOCOL | OB_HANG | OB_GONE))) continue;
        const p = toCss(Wd.ox[o], Wd.oy[o]); if (!inside(p)) continue;
        c.beginPath(); c.ellipse(p[0], p[1], Wd.ocol[o] * k, Wd.ocol[o] * k * SQ, 0, 0, TAU); c.stroke();
      }
    }
    if (D.ov.s) for (let s = Math.ceil(s0 / 100) * 100; s < s1; s += 100) { const A = trackPoint(C, s, -10), B = trackPoint(C, s, 10); poly([A.x, A.y, B.x, B.y], '#ff3d7f', 2); const p = toCss(B.x, B.y); if (inside(p)) label('s' + s, p[0] + 3, p[1], '#ff9ac0'); }
    if (D.ov.rooms) for (const t of D.targets(C)) if (t.g === 'room' && t.s > s0 && t.s < s1) { const hw = C.hw[clamp(Math.round(t.s / STEP), 0, C.n - 1)], A = trackPoint(C, t.s, -hw - 40), B = trackPoint(C, t.s, hw + 40); poly([A.x, A.y, B.x, B.y], '#c08bff', 3, [8, 5]); const p = toCss(B.x, B.y); label('ROOM ' + t.id, Math.min(p[0], innerWidth - 140), p[1] - 10, '#d8b8ff'); }
    if (D.ov.labels && !D.tweak) for (const t of D.targets(C)) {
      if (t.g === 'room' || t.s < s0 || t.s > s1) continue;
      const P = trackPoint(C, t.s, t.lat), p = toCss(P.x, P.y); if (!inside(p)) continue;
      c.fillStyle = t.g === 'prop' ? '#ffd23f' : '#9fdcf0'; c.fillRect(p[0] - 3, p[1] - 3, 6, 6); label(t.id + ' s' + Math.round(t.s), p[0] + 6, p[1] - 9, t.g === 'prop' ? '#ffd23f' : '#9fdcf0');
    }
    if (D.tweak) D.tw.draw(c, label, s0, s1, inside);
  };

  // ---------- panel ----------
  const btn = (id, txt, on) => `<button id="dv-${id}"${on ? ' class="on"' : ''}>${txt}</button>`;
  D.build = () => {
    const G = GAME.G, C = G && G.C;
    const courses = COURSES.map((c, i) => `<option value="c${i}"${C && C.def === c ? ' selected' : ''}>${c.name}</option>`).join('') + Object.keys(typeof LAB !== 'undefined' ? LAB : {}).filter(k => !COURSES.includes(LAB[k])).map(k => `<option value="l${k}">${LAB[k].name} (lab)</option>`).join('');
    const T = C ? D.targets(C) : [], groups = {};
    for (const t of T) (groups[t.g] = groups[t.g] || []).push(t);
    const opts = Object.entries(groups).map(([g, l]) => `<optgroup label="${g}">` + l.map(t => `<option value="${Math.round(t.s)},${Math.round(t.lat)}">${t.id} · s${Math.round(t.s)}${roomName(C, t.s) && g !== 'room' ? ' · ' + roomName(C, t.s) : ''}</option>`).join('') + '</optgroup>').join('');
    panel.innerHTML = `<span class="x">${btn('close', '✕')}</span><b style="color:#ffd23f">DEV</b> <span style="opacity:.6">\` panel · \\ pause · . step · -/= zoom · F free cam</span>
<h4>Course</h4><select id="dv-course">${courses}</select> ${btn('go', 'Ride')} ${btn('restart', 'Restart')}
<h4>Jump</h4><select id="dv-tgt" style="width:100%"><option value="">— room / prop / feature —</option>${opts}</select><br>
s <input id="dv-s" type="number" step="100" style="width:80px"> lat <input id="dv-lat" type="number" step="10" value="0" style="width:56px"> ${btn('jump', 'Jump')} ${btn('back', '−500')}${btn('fwd', '+500')}
<h4>Time</h4>${[1, 0.5, 0.25, 0.1].map(v => btn('ts' + String(v).replace('.', '_'), v === 1 ? '1×' : v + '×', D.scale === v)).join('')} ${btn('pause', D.paused ? '▶ run' : '⏸ pause', D.paused)}${btn('step', '⏭ step')}
<h4>Camera</h4>${btn('free', 'free cam', D.free)} ${btn('zo', '−')}<span id="dv-z">${D.zoom.toFixed(2)}×</span>${btn('zi', '+')}${btn('z1', '1×')} ${btn('follow', 'follow rider')}
<h4>Overlay</h4>${Object.keys(D.ov).map(k => `<label><input type="checkbox" data-ov="${k}"${D.ov[k] ? ' checked' : ''}>${k}</label>`).join('')}
<h4>World</h4>time of day <input id="dv-tod" type="range" min="0" max="2" step="0.05" value="${D.tod == null ? 0 : D.tod}" style="width:110px"> ${btn('todr', 'course default', D.tod == null)}<br>
wind <input id="dv-wind" type="range" min="0" max="2" step="0.1" value="${WIND.on ? WIND.k : 0}" style="width:110px"> <span id="dv-windv">${WIND.on ? WIND.k.toFixed(1) + '×' : 'off'}</span><br>
<label><input type="checkbox" id="dv-nobail"${D.noBail ? ' checked' : ''}>no-bail</label><label><input type="checkbox" id="dv-ghost"${D.ghost ? ' checked' : ''}>pro bot ghost</label>
<h4>Tweak</h4>${btn('tweak', D.tweak ? 'tweak mode ON' : 'tweak mode', D.tweak)} ${btn('twx', 'export')} ${btn('twr', 'revert')}<div id="dv-tw" class="ro" style="white-space:normal"></div>
<h4>Spot</h4>${btn('copy', 'copy spot')} ${btn('off', 'dev mode off')}<input id="dv-spot" type="text" readonly style="width:100%;margin-top:3px">
<h4>Readout</h4><div id="dv-ro" class="ro"></div>`;
    const $d = (id) => panel.querySelector('#dv-' + id), on = (id, f) => { const b = $d(id); if (b) b.onclick = f; };
    on('close', () => { D.panel = false; show(); });
    on('go', () => D.ride($d('course').value));
    on('restart', () => GAME.G && D.ride('c' + COURSES.indexOf(GAME.G.C.def)));
    $d('tgt').onchange = (e) => { if (!e.target.value) return; const [s, l] = e.target.value.split(','); $d('s').value = s; $d('lat').value = l; D.jump(s, l); };
    on('jump', () => D.jump($d('s').value, $d('lat').value));
    on('back', () => D.jump(GAME.G.run.rider.s - 500, GAME.G.run.rider.lat)); on('fwd', () => D.jump(GAME.G.run.rider.s + 500, GAME.G.run.rider.lat));
    for (const v of [1, 0.5, 0.25, 0.1]) on('ts' + String(v).replace('.', '_'), () => { D.scale = v; D.sync(); });
    on('pause', () => { D.paused = !D.paused; D.sync(); }); on('step', () => { D.paused = true; D.stepReq++; D.sync(); });
    on('free', () => D.setFree(!D.free)); on('follow', () => D.setFree(false));
    on('zo', () => D.setZoom(D.zoom / 1.25)); on('zi', () => D.setZoom(D.zoom * 1.25)); on('z1', () => D.setZoom(1));
    panel.querySelectorAll('[data-ov]').forEach(b => (b.onchange = () => { D.ov[b.dataset.ov] = b.checked; }));
    $d('tod').oninput = (e) => { D.tod = +e.target.value; D.applyTod(); D.sync(); };
    on('todr', () => { D.tod = null; D.applyTod(); D.build(); });
    $d('wind').oninput = (e) => { const v = +e.target.value; WIND.on = v > 0; WIND.k = v || 1; if (!WIND.on) WIND.snakes.length = 0; $d('windv').textContent = WIND.on ? v.toFixed(1) + '×' : 'off'; }; // the shared wind (57_wind.js)
    $d('nobail').onchange = (e) => { D.noBail = e.target.checked; };
    $d('ghost').onchange = (e) => { D.ghost = e.target.checked; if (GAME.G) GAME.G.ghost = D.ghost ? D.lines(GAME.G).pro.rec : null; };
    on('tweak', () => { D.tw.toggle(); }); on('twx', () => D.tw.exportIt()); on('twr', () => D.tw.revert());
    on('copy', () => D.copySpot());
    on('off', () => { try { localStorage.removeItem(LS); } catch (e) {} D.on = false; D.panel = false; D.free = false; D.tweak = false; D.zoom = 1; D.applyView(); show(); D.toast('dev mode off'); });
    D.readout(); D.tw.status();
  };
  D.sync = () => { if (D.panel) D.build(); };
  D.readout = () => {
    const ro = panel.querySelector('#dv-ro'), G = GAME.G; if (!ro || !G) return;
    const r = G.run.rider;
    ro.textContent = `fps ${D.fps.toFixed(0)}  frame ${D.ms.toFixed(1)} ms\nchunks ${G.chunks.size}  objects ${G.W.ox.length}  particles ${P.n}\nview ${V.W}×${V.H} u  zoom ${D.zoom}×\ns ${Math.round(r.s)} / ${Math.round(G.C.finishS)}  lat ${Math.round(r.lat)}  speed ${Math.round(r.speed || 0)}\nroom ${roomName(G.C, r.s) || '-'}  tod ${G.C.def.tod}  t ${G.run.t.toFixed(1)} s\ntime ${D.paused ? 'paused' : D.scale + '×'}${D.noBail ? '  no-bail' : ''}${D.free ? '  free cam' : ''}`;
  };
  D.ride = (v) => {
    let i;
    if (v[0] === 'l') { const L = LAB[v.slice(1)]; if (!COURSES.includes(L)) COURSES.push(L); i = COURSES.indexOf(L); } else i = +v.slice(1);
    GAME.go('race', i); D.free = false; D.sync();
  };
  D.copySpot = () => {
    const G = GAME.G; if (!G) return;
    const r = G.run.rider, id = G.C.def.id, s = Math.round(D.free ? (locateAny(G.C, cam.x, cam.y).s || r.s) : r.s), lat = Math.round(D.free ? locateAny(G.C, cam.x, cam.y).lat || 0 : r.lat);
    const lab = Object.keys(typeof LAB !== 'undefined' ? LAB : {}).find(k => LAB[k] === G.C.def);
    const url = location.href.split('#')[0] + '#dev' + (lab ? '&lab=' + lab : '') + '&course=' + id + '&s=' + s + (lat ? '&lat=' + lat : '') + (D.zoom !== 1 ? '&zoom=' + D.zoom : '');
    const cmd = `node tools/pl.js shoot ${id} --s ${s}${lat ? ' --lat ' + lat : ''}${D.zoom !== 1 ? ' --zoom ' + D.zoom : ''}  (room ${roomName(G.C, s) || '-'})`;
    const txt = cmd + '\n' + url, f = panel.querySelector('#dv-spot'); if (f) f.value = cmd;
    try { navigator.clipboard.writeText(txt).then(() => D.toast('spot copied'), () => D.toast('copy blocked: select the text box')); } catch (e) { D.toast('copy blocked: select the text box'); }
  };

  // ---------- keys ----------
  addEventListener('keydown', (e) => {
    if (!D.on || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
    if (e.code === 'Backquote') { D.panel = !D.panel; if (D.panel) D.build(); show(); }
    else if (e.code === 'Backslash') { D.paused = !D.paused; D.sync(); }
    else if (e.code === 'Period') { D.paused = true; D.stepReq++; D.sync(); }
    else if (e.code === 'Minus') D.setZoom(D.zoom / 1.25);
    else if (e.code === 'Equal') D.setZoom(D.zoom * 1.25);
    else if (e.code === 'KeyF' && GAME.state !== 'menu') D.setFree(!D.free);
  });

  // ---------- title: Dev lab button, long press on the logo ----------
  const _title = MENU.title.bind(MENU);
  MENU.title = function () {
    _title();
    const pn = this.el.querySelector('.panel'), logo = this.el.querySelector('.logo');
    if (D.on && pn) { const b = el('button', { className: 'btn sec disp' }, 'Dev lab'); b.onclick = () => D.labMenu(); pn.appendChild(b); }
    if (logo) {
      let t = 0; const cancel = () => clearTimeout(t);
      logo.addEventListener('pointerdown', () => { t = setTimeout(() => { D.on = !D.on; try { D.on ? localStorage.setItem(LS, '1') : localStorage.removeItem(LS); } catch (e) {} D.toast(D.on ? 'dev mode on' : 'dev mode off'); MENU.title(); }, 1000); });
      logo.addEventListener('pointerup', cancel); logo.addEventListener('pointerleave', cancel);
    }
    show();
  };
  D.labMenu = () => {
    const labs = Object.keys(typeof LAB !== 'undefined' ? LAB : {}).map(k => `<div class="card" tabindex="0" data-dv="l${k}"><h3 class="disp">${LAB[k].name}</h3><div class="d pix">LAB · ${LAB[k].tod.toUpperCase()}</div><div class="s">${LAB[k].blurb || ''}</div></div>`).join('');
    const real = COURSES.filter(c => !Object.values(typeof LAB !== 'undefined' ? LAB : {}).includes(c)).map(c => `<div class="card" tabindex="0" data-dv="c${COURSES.indexOf(c)}"><h3 class="disp">${c.name}</h3><div class="d pix">${c.diff.toUpperCase()} · ${c.tod.toUpperCase()}</div><div class="s">${c.id}</div></div>`).join('');
    MENU.set(`<div class="logo disp" style="font-size:44px">Dev <b>lab</b></div>
      <div class="tag">Test courses and every run. In a run, tap DEV (or press the &#96; key) for jump, slow-mo, free camera, overlays, tweak mode and more. Deep link: #dev&amp;course=id&amp;s=1200</div>
      <div class="cards">${labs}${real}</div><button class="btn sec disp" data-go="title">Back</button>`, 'dev');
    MENU.el.querySelectorAll('[data-dv]').forEach(c => (c.onclick = () => { auInit(); D.ride(c.dataset.dv); }));
  };

  // ---------- tweak mode ----------
  // The script is a turtle walk: only s<len> and arcs advance s; every other token sits at the s where it appears.
  const ARC = /^(b(-?\d+)?)?([lr])(\d+):(\d+)$/;
  const tokS = (script) => { const toks = script.trim().split(/\s+/), out = []; let s = 0; for (const t of toks) { let m; const o = { t, s }; if (/^s\d+$/.test(t)) s += +t.slice(1); else if ((m = t.match(ARC))) s += +m[4] * Math.PI / 180 * +m[5]; o.s1 = s; out.push(o); } return out; };
  const MOVABLE = /^(P[a-z]+|K\d|R\d+|B\d*|h\d*|X\d+|i\d+|S\d+|o\d+|H\d+|Q\d+|V\d+|D\d+|[TYEG]\d+)/; // things placed at a point (or starting there)
  const latOfTok = (t) => { const m = t.match(/@(-?\d+(?:,-?\d+)*)/); return m ? +m[1].split(',')[0] : 0; };
  const shiftLat = (t, d) => /@-?\d/.test(t) ? t.replace(/@(-?\d+(?:,-?\d+)*)/, (_, g) => '@' + g.split(',').map(v => Math.round(+v + d)).join(',')) : (Math.round(d) ? t.replace(/^([A-Za-z][a-z]*\d*)/, '$1@' + Math.round(d)) : t);
  const canLat = (t) => /^(P|K|B|h|R|X|i|S|T|Y|E)/.test(t) && !/^(H|Q|V|D|o|G)/.test(t);
  // move token k (an index into toks) so it sits at s = target: cut the s/arc token that spans target in two
  const moveTok = (toks, k, target) => {
    const tk = toks.splice(k, 1)[0];
    let s = 0, j = 0;
    for (; j < toks.length; j++) {
      const t = toks[j]; let len = 0, m;
      if (/^s\d+$/.test(t)) len = +t.slice(1); else if ((m = t.match(ARC))) len = +m[4] * Math.PI / 180 * +m[5];
      if (len && s + len > target + 1e-6) {
        const a = Math.round(target - s);
        if (a <= 0) break;
        if (/^s/.test(t)) { toks.splice(j, 1, 's' + a, tk, 's' + Math.max(0, Math.round(len - a))); return toks.filter(x => x !== 's0'); }
        const deg = +m[4], d1 = Math.max(1, Math.round(deg * a / len)), d0 = deg - d1 > 0 ? deg - d1 : 0, pre = (m[1] || '') + m[3];
        toks.splice(j, 1, pre + d1 + ':' + m[5], tk, ...(d0 ? [pre + d0 + ':' + m[5]] : [])); return toks;
      }
      s += len;
    }
    toks.splice(j, 0, tk); return toks;
  };
  const merge = (toks) => { const o = []; for (const t of toks) { if (/^s\d+$/.test(t) && o.length && /^s\d+$/.test(o[o.length - 1])) o[o.length - 1] = 's' + (+o[o.length - 1].slice(1) + +t.slice(1)); else o.push(t); } return o; };
  const TW = D.tw = { sel: null, orig: {}, handles: [] };
  const fmt = (script) => script.trim().split(/\s+/).join(' ');
  TW.def = () => GAME.G && GAME.G.C.def;
  TW.toggle = () => {
    D.tweak = !D.tweak;
    if (D.tweak) { D.paused = true; if (!D.free) D.setFree(true); const d = TW.def(); if (d && TW.orig[d.id] == null) TW.orig[d.id] = d.script; D.toast('tweak: drag a handle; yellow = feature (s, lat), cyan = turn (bend), white = width'); }
    show(); D.sync();
  };
  TW.status = () => { const e = panel.querySelector('#dv-tw'); if (!e) return; const d = TW.def(); const n = d && TW.orig[d.id] != null ? TW.diff(TW.orig[d.id], d.script).length : 0; e.textContent = D.tweak ? `${n} change(s). Paused, free camera. Drag yellow squares (features) along/across, cyan dots (turns) sideways to bend, white bars (width) out/in. Rebuilds on release.` : (n ? n + ' unsaved change(s): export or revert' : ''); };
  // handles for the current camera stretch
  TW.collect = (s0, s1) => {
    const G = GAME.G, C = G.C, toks = tokS(C.def.script), H = [];
    toks.forEach((o, k) => {
      if (o.s < s0 - 50 || o.s > s1 + 50) return;
      let m;
      if (MOVABLE.test(o.t) && !/^s\d/.test(o.t)) H.push({ kind: 'feat', k, t: o.t, s: o.s, lat: latOfTok(o.t) });
      else if ((m = o.t.match(ARC))) H.push({ kind: 'arc', k, t: o.t, s: (o.s + o.s1) / 2, lat: 0, deg: +m[4], dir: m[3] === 'l' ? -1 : 1 });
      else if (/^w\d+$/.test(o.t)) H.push({ kind: 'w', k, t: o.t, s: o.s, lat: +o.t.slice(1) / 2 + 2 });
    });
    // features at the same spot fan out a little so each can be grabbed
    const seen = {}; for (const h of H) { const key = Math.round(h.s / 12) + ':' + Math.round(h.lat / 12); h.fan = seen[key] = (seen[key] || 0) + 1; }
    return H;
  };
  TW.draw = (c, label, s0, s1, inside) => {
    const C = GAME.G.C; TW.handles = [];
    for (const h of TW.collect(s0, s1)) {
      const P = trackPoint(C, h.s, h.lat), p0 = toCss(P.x, P.y), p = [p0[0] + (h.fan - 1) * 14, p0[1]];
      if (!inside(p)) continue;
      const live = TW.drag && TW.drag.h.k === h.k && TW.drag.h.kind === h.kind;
      if (live) { p[0] = TW.drag.x; p[1] = TW.drag.y; }
      h.px = p[0]; h.py = p[1]; TW.handles.push(h);
      if (h.kind === 'feat') { c.fillStyle = live ? '#fff' : '#ffd23f'; c.fillRect(p[0] - 5, p[1] - 5, 10, 10); c.strokeStyle = '#14161f'; c.lineWidth = 1.5; c.strokeRect(p[0] - 5, p[1] - 5, 10, 10); label(h.t, p[0] + 8, p[1] - 9, '#ffd23f'); }
      else if (h.kind === 'arc') { c.fillStyle = '#4fd8ff'; c.beginPath(); c.arc(p[0], p[1], 7, 0, TAU); c.fill(); label(h.t, p[0] + 10, p[1], '#9fdcf0'); }
      else { c.fillStyle = '#fff'; c.fillRect(p[0] - 3, p[1] - 9, 6, 18); label(h.t, p[0] + 6, p[1], '#fff'); }
    }
    if (TW.drag) label(TW.drag.note || '', 10, innerHeight - 40, '#fff');
  };
  TW.down = (e) => {
    let best = null, bd = 18;
    for (const h of TW.handles) { const d = Math.hypot(h.px - e.clientX, h.py - e.clientY); if (d < bd) { bd = d; best = h; } }
    TW.drag = best ? { h: best, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY } : null;
  };
  TW.move = (e) => {
    if (!TW.drag) return false;
    const d = TW.drag, C = GAME.G.C; d.x = e.clientX; d.y = e.clientY;
    const [wx, wy] = toWorld(e.clientX, e.clientY), q = locateAny(C, wx, wy);
    if (d.h.kind === 'feat') { d.s = Math.round(q.s / 4) * 4; d.lat = canLat(d.h.t) ? Math.round(q.lat) : d.h.lat; d.note = `${d.h.t}: s ${Math.round(d.h.s)} → ${d.s}${canLat(d.h.t) ? ', lat ' + d.h.lat + ' → ' + d.lat : ''}`; }
    else if (d.h.kind === 'arc') { const dl = (e.clientX - d.x0) / cssK(); d.deg = clamp(Math.round(d.h.deg + d.h.dir * dl / 3), 1, 359); d.note = `${d.h.t}: ${d.h.deg}° → ${d.deg}°`; }
    else { d.w = clamp(Math.round(Math.abs(q.lat) * 2 / 10) * 10, 60, 800); d.note = `${d.h.t} → w${d.w}`; }
    return true;
  };
  TW.up = () => {
    const d = TW.drag; TW.drag = null; if (!d || (d.x === d.x0 && d.y === d.y0)) return;
    const def = TW.def(), toks = def.script.trim().split(/\s+/); let t = toks[d.h.k];
    if (d.h.kind === 'feat' && d.s != null) {
      if (d.lat !== d.h.lat) t = shiftLat(t, d.lat - d.h.lat);
      toks[d.h.k] = t;
      TW.apply(def, merge(Math.abs(d.s - d.h.s) >= 4 ? moveTok(toks, d.h.k, d.s) : toks));
    } else if (d.h.kind === 'arc' && d.deg) { toks[d.h.k] = t.replace(ARC, (all, b, ang, lr, deg, r) => (b || '') + lr + d.deg + ':' + r); TW.apply(def, toks); }
    else if (d.h.kind === 'w' && d.w) { toks[d.h.k] = 'w' + d.w; TW.apply(def, toks); }
  };
  TW.apply = (def, toks) => {
    const old = def.script, next = toks.join(' '), G = GAME.G, keep = { s: G.run.rider.s, lat: G.run.rider.lat, cx: D.cx, cy: D.cy, ca: D.ca };
    const ci = COURSES.indexOf(def);
    def.script = next;
    try { buildCourse(def); } catch (e) { def.script = old; D.toast('not applied: ' + e.message); return; }
    GAME._courses[ci] = null; if (GAME.pars) GAME.pars[ci] = null; PARS.t[ci] = null;
    const att = G.attract; GAME.start(ci, att); if (!att) GAME.state = 'race';
    D.jump(keep.s, keep.lat); D.cx = keep.cx; D.cy = keep.cy; D.ca = keep.ca;
    try { localStorage.setItem('powderline.tweak.' + def.id, JSON.stringify({ orig: TW.orig[def.id], script: def.script })); } catch (e) {}
    TW.status();
  };
  TW.diff = (a, b) => {
    const A = tokS(a), B = tokS(b), key = (o) => o.t.replace(/@.*$/, '').replace(/^(s|[lr]|b-?\d*[lr])\d+.*/, '$1'), out = [];
    // match features in order by kind; report the ones whose token or s changed
    const pool = B.filter(o => !/^s\d+$/.test(o.t));
    for (const o of A.filter(o => !/^s\d+$/.test(o.t))) {
      const j = pool.findIndex(p => key(p) === key(o)); if (j < 0) { out.push(`- ${o.t} (s ${Math.round(o.s)})`); continue; }
      const p = pool.splice(j, 1)[0]; if (p.t !== o.t || Math.abs(p.s - o.s) > 2) out.push(`${o.t} @ s ${Math.round(o.s)}  →  ${p.t} @ s ${Math.round(p.s)}`);
    }
    for (const p of pool) out.push(`+ ${p.t} (s ${Math.round(p.s)})`);
    return out;
  };
  TW.exportIt = () => {
    const d = TW.def(); if (!d || TW.orig[d.id] == null) return D.toast('no tweaks on this course');
    const ch = TW.diff(TW.orig[d.id], d.script);
    const txt = `Powderline tweak for course "${d.id}" (made in the dev lab's tweak mode; apply to the course script in src/40_course.js or 49_lab.js):\n\nChanges:\n${ch.map(x => '  ' + x).join('\n')}\n\nNew script:\n${fmt(d.script)}\n\nTry it without editing: node tools/pl.js shoot ${d.id} --s ${Math.round(GAME.G.run.rider.s)} --script '${fmt(d.script)}' --overlay line,solids,props`;
    try { localStorage.setItem('powderline.tweak.' + d.id, JSON.stringify({ orig: TW.orig[d.id], script: d.script, export: txt })); } catch (e) {}
    D.panel = true; D.build();
    const box = el('textarea', { readOnly: true, rows: 10, value: txt }); box.style.width = '100%'; panel.querySelector('#dv-tw').appendChild(box); box.select();
    try { navigator.clipboard.writeText(txt).then(() => D.toast('tweak copied: paste it to a thread'), () => D.toast('select the text and copy')); } catch (e) { D.toast('select the text and copy'); }
  };
  TW.revert = () => { const d = TW.def(); if (!d || TW.orig[d.id] == null) return; const toks = TW.orig[d.id].trim().split(/\s+/); TW.apply(d, toks); delete TW.orig[d.id]; try { localStorage.removeItem('powderline.tweak.' + d.id); } catch (e) {} D.toast('reverted'); D.sync(); };

  // ---------- deep link ----------
  setTimeout(() => {
    D.hookStart(); show();
    if (!D.on || !(H.course || H.lab === 'mountain')) return;
    const want = H.course === 'mountain' || H.lab === 'mountain' ? 'pocket' : H.course; // Pocket Peak's old lab name
    const i = COURSES.findIndex(c => c.id === want || c.id === 'lab_' + want);
    if (i < 0) return D.toast('no course ' + H.course);
    GAME.onBegin = () => { if (H.zoom) D.setZoom(+H.zoom); if (H.s) setTimeout(() => D.jump(+H.s, +(H.lat || 0)), 50); };
    GAME.go('race', i);
  }, 0);
})();
