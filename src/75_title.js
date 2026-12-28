// ==== 75_title.js ====
// The start screen (Matt picked it 2026-12-28): Kiko on a ledge above the clouds at sunrise, the logo standing in the
// cloud sea. Play makes him jump, and the camera falls with him through the clouds to whatever screen comes next.
// Render only. Sprites come from 74_title_art.js (tools/title.js); the buttons are ordinary menu buttons (MENU.title).
//
//   TITLE.show()      bring the scene up, letters dropping in (they don't replay if it is up already, behind Settings say)
//   TITLE.drop(cb)    the jump, then clouds rise over everything; cb runs once nothing can be seen through them (open the
//                     next screen there), then they clear off the top. A second press while it runs hurries it.
//   TITLE.back(cb)    the same clouds without the jump, for coming back
//   TITLE.hide()      gone (a run is starting)
//   TITLE.tick(dt)    draws it; called every frame by frame() in 90_main.js while a menu is up. Costs nothing while idle
//
// The scene has its own canvas (#title) under #menu; while the clouds cross it sits above #menu and lets clicks through.
// Behind another menu (Settings, Controls) only the sky and clouds are drawn, so the words stay easy to read.
// Everything is laid out in art pixels: 180 x 360 portrait or 480 x 270 landscape, grown to fit the window. The logo hangs
// from the top, the ledge and all the rest stand on the bottom, so a taller window only gets more sky.
const TITLE = (() => {
  const A = TITLE_ART, IMG = {}, TINT = {}, INK = 0x161422;
  const JUMP = 1.5, WIPE = 1.5, CUT = 0.5; // seconds; the clouds cut at half way
  let cv = null, g = null, w = 0, h = 0, land = true, px = 1, ready = false;
  let on = false, t = 0, out = -1, wipe = -1, bare = false, cb = null, hurry = 1;

  // ---- small helpers ----
  const k01 = (v) => clamp(v, 0, 1), ease = (v) => v * v * (3 - 2 * v), rnd = (a, b, s) => hashf(a | 0, b | 0, s | 0);
  const hexc = (c) => '#' + c.toString(16).padStart(6, '0');
  const each = (a, b, f) => (f(a >> 16, b >> 16) << 16) | (f(a >> 8 & 255, b >> 8 & 255) << 8) | f(a & 255, b & 255);
  const mix = (a, b, u) => each(a, b, (p, q) => Math.round(p + (q - p) * u)), mul = (a, b) => each(a, b, (p, q) => Math.round(p * q / 255));
  const step = (c) => each(c, 0, (p) => Math.min(255, Math.round(p / 12) * 12 + 3)); // few enough shades to keep the copies
  const wave = (x, y, s) => { const i = Math.floor(x), u = ease(x - i); return lerp(rnd(i, y, s), rnd(i + 1, y, s), u); };
  const settle = (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2; // lands a little past, then back

  // a sprite, multiplied by a colour and then hazed towards another; the copies are kept
  function art(k, o) {
    if (o.mul == null && o.haze == null) return IMG[k];
    const key = k + '|' + o.mul + '|' + o.haze + '|' + o.hz; if (TINT[key]) return TINT[key];
    const c = document.createElement('canvas'); c.width = A[k].w; c.height = A[k].h; const q = c.getContext('2d'); q.drawImage(IMG[k], 0, 0);
    if (o.mul != null) { q.globalCompositeOperation = 'multiply'; q.fillStyle = hexc(o.mul); q.fillRect(0, 0, c.width, c.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(IMG[k], 0, 0); }
    if (o.haze != null) { q.globalCompositeOperation = 'source-atop'; q.globalAlpha = o.hz; q.fillStyle = hexc(o.haze); q.fillRect(0, 0, c.width, c.height); }
    return (TINT[key] = c);
  }
  function put(k, x, y, o = {}) {
    const a = A[k], s = o.s || 1, X = Math.round(x - a.ax * s), Y = Math.round(y - a.ay * s), W = Math.round(a.w * s), H = Math.round(a.h * s);
    if (X < w && Y < h && X + W > 0 && Y + H > 0) g.drawImage(art(k, o), X, Y, W, H);
  }
  function clouds(y, speed, seed, o, gap) {
    const off = t * speed, n = Math.ceil(w / gap) + 3;
    for (let k = 0; k < n; k++) { const i = k + Math.floor(off / gap); put('c' + (rnd(i, seed, 8) * 4 | 0), k * gap - (off % gap) - gap / 2, y + Math.round(rnd(i, seed, 9) * 12) + Math.sin(t * 0.5 + i * 2) * 1.5, o); }
  }

  // ---- the logo: ten voxel letters over a hot and an ink drop, falling in one by one ----
  function row(size, from, to, x, y, gap) { const P = []; for (let i = from; i < to; i++) { P.push([x, y, i]); x += A[size + 'L' + i].adv + (i === 5 ? gap : 0); } return P; }
  function logo(size, P, up) {
    const D = size === 'w' ? 3 : 2, Q = [];
    for (const [x, y, i] of P) { const a = k01((t - 0.15 - i * 0.05) / 0.5); if (a > 0) Q.push([x, y - (1 - settle(a)) * 130 - up + Math.sin(t * 0.9 + i * 0.7) * 1.2, i]); }
    for (const [n, c] of [[2, INK], [1, 0xff3d7f]]) for (const [x, y, i] of Q) put(size + 'L' + i, x - n, y + n * D, { haze: c, hz: 1 });
    for (const [x, y, i] of Q) put(size + 'L' + i, x, y);
  }
  // a far range in 2-pixel steps, lit from the left
  function range(base, tall) {
    const F = (q) => Math.abs(wave(q / 46, 3, 12) * 2 - 1);
    for (let x = 0; x < w; x += 2) {
      const X = x + 40, H = tall * (0.35 + 0.65 * (1 - F(X))) + (wave(X / 7, 5, 12) - 0.5) * tall * 0.16, y = Math.round((base - H) / 2) * 2, lit = F(X) < F(X - 2);
      g.fillStyle = lit ? '#b8609e' : '#8f4c96'; g.fillRect(x, y, 2, base - y + 60);
      const cap = Math.round((base - tall * 0.62 - y + rnd(X >> 1, 2, 12) * 5) / 2) * 2; if (cap > 0) { g.fillStyle = lit ? '#ffc9b4' : '#e08aa6'; g.fillRect(x, y, 2, cap); }
    }
  }

  // ---- the scene. u: 0 waiting, 0..1 through the jump ----
  const DAWN = [[0, 0x2b2f7c], [0.12, 0x4a3a92], [0.24, 0x7d459f], [0.35, 0xb9529a], [0.44, 0xec6d86], [0.52, 0xff9a72], [0.6, 0xffc474]];
  function scene(u, plain) {
    const S = land ? 'w' : 'p', B = land ? 270 : 360, oy = h - B, mid = w / 2; // oy: how much taller this window is than the drawing
    const dive = ease(k01((u - 0.18) / 0.82)), up = dive * h * 0.95; // the far world slides up slower than the near
    DAWN.forEach(([f, c], k) => { const y = k ? Math.round(f * B + oy * Math.min(1, f * 2) - dive * h * 0.15) : 0; g.fillStyle = hexc(c); g.fillRect(0, y, w, h - y); if (k) for (let x = 0; x < w; x += 2) g.fillRect(x, y - 1, 1, 1); });
    { const sx = Math.round(mid + (land ? 60 : 32)), sy = Math.round(oy + (land ? 127 : 176) - up * 0.2), R = land ? 46 : 38;
      for (let y = -R; y <= R; y += 2) { if (y > R * 0.1 && y / 2 % 4 === 0) continue; const q = Math.round(Math.sqrt(R * R - y * y) / 2) * 2; g.fillStyle = y < -R * 0.2 ? '#fff3b0' : y < R * 0.35 ? '#ffe07a' : '#ffc45e'; g.fillRect(sx - q, sy + y, 2 * q, 2); } }
    const hz = oy + (land ? 162 : 202); range(hz + 22 - up * 0.25, land ? 62 : 52);
    clouds(hz + 24 - up * 0.32, 2.2, 1, { mul: 0xffc4c0, haze: 0xe87e9c, hz: 0.35 }, 84);
    const haze = { mul: 0xd8a0c8, haze: 0xb0589c, hz: 0.42 };
    for (const [k, f, y] of land ? [['glass', 0.054, 0], ['hoodoo', 0.254, 10], ['coast', 0.625, 6], ['lantern', 0.942, 2]] : [['hoodoo', 0.078, 6], ['lantern', 0.905, 0]]) put('m_' + k, w * f, hz + 34 + y - up * 0.4, haze);
    clouds(hz + 44 - up * 0.5, 4, 2, { mul: 0xffd6cc, haze: 0xf08aa0, hz: 0.16 }, 96);
    const top = Math.max(0, oy) * 0.3 + (land ? Math.min(0, oy) * 0.9 : 0);
    if (!plain) logo(S, land ? row('w', 0, 10, mid - 174, 112 + top, 8) : [...row('p', 0, 6, mid - 79, 72 + top, 0), ...row('p', 6, 10, mid - 76, 126 + top, 0)], up * 0.62);
    clouds(oy + (land ? 212 : 240) - up * 0.6, 6, 6, { mul: 0xffddd4 }, 112);
    { const y = Math.round(oy + (land ? 262 : 300) - up * 0.85); g.fillStyle = '#d9c3cd'; g.fillRect(0, y - 14, w, h * 2); clouds(y, 11, 7, { mul: 0xfff0ea }, 104); }
    const kx = land ? mid + 132 + (w - 480) * 0.3 + Math.max(0, 480 - w) * 0.45 : mid + 8, ky = oy + (land ? 230 : 262), going = u > 0, hop = u > 0.16, j = k01((u - 0.16) / 0.84);
    if (!plain) {
    put(S + 'ledge', kx, ky + 6 + dive * h, { mul: 0xfff0f0 });
    if (hop && j < 0.35) for (let q = 0; q < 26; q++) { const a = rnd(q, 1, 2) * TAU, r = 60 * j / 0.35 * (0.4 + 0.6 * rnd(q, 2, 2)); g.fillStyle = q % 3 ? '#fff' : '#ffd9d0'; g.fillRect(Math.round(kx + Math.cos(a) * r), Math.round(ky - 4 - Math.abs(Math.sin(a)) * r * 0.6), 4, 4); }
    const pose = !going ? (t % 5 > 4.55 ? 'crouch' : 'ride') : !hop ? 'crouch' : j < 0.3 ? 'air' : 'grab1';
    put(S + 'K' + pose, kx + (hop ? j * (land ? -70 : -14) : 0), ky - (hop ? 170 * j * (1 - j * 1.02) : 0), { s: hop ? lerp(1, 0.5, ease(j)) : 1, mul: 0xfff4ee });
    }
    for (let i = 0; i < 30; i++) { const v = 14 + rnd(i, 1, 6) * 26, z = i % 5 ? 1 : 2; g.globalAlpha = 0.45 + 0.5 * rnd(i, 4, 6); g.fillStyle = '#fff'; g.fillRect((rnd(i, 2, 6) * w + Math.sin(t * 0.8 + i) * 6 + t * 7) % w | 0, (rnd(i, 3, 6) * h + t * v) % h | 0, z, z); } g.globalAlpha = 1;
  }
  // the clouds that hide the change of screen: up from below, solid at half way, off the top
  function bank(u) {
    const y0 = h * 1.35 - u * h * 3.2, y1 = y0 + h * 1.75, m = ease(k01(u * 1.6 - 0.3)), o = { mul: step(bare ? mix(0xffffff, 0xfff0ea, m) : mix(0xfff0ea, 0xffffff, m)), s: 1.5 };
    g.fillStyle = hexc(mul(0xf0f2fa, o.mul)); g.fillRect(0, Math.round(y0 + 26), w, Math.max(0, Math.round(y1 - y0 - 40)));
    for (let y = y0 + 40, s = 1; y < y1 + 20; y += 58, s++) if (y > -10 && y < h + 120) for (let k = -1; k < w / 120 + 2; k++) put('c' + ((k + s + 8) % 4), k * 120 + s * 23 % 90, y + rnd(k, s, 3) * 26, o);
  }

  // ---- size, state ----
  function fit() {
    const W = innerWidth, H = innerHeight, d = Math.max(1, window.devicePixelRatio || 1), l = W > H, s = l ? Math.min(W / 430, H / 250) : Math.min(W / 180, H / 330);
    px = Math.max(1, Math.round(s * d)) / d; if (W / px < (l ? 420 : 172)) px = Math.max(1, Math.floor(s * d)) / d; // whole screen pixels, so every art pixel is the same size
    const nw = Math.ceil(W / px), nh = Math.ceil(H / px); land = l; if (nw === w && nh === h && cv.width === w) return;
    w = cv.width = nw; h = cv.height = nh; cv.style.width = w * px + 'px'; cv.style.height = h * px + 'px'; g.imageSmoothingEnabled = false;
  }
  function load() {
    cv = document.getElementById('title'); g = cv.getContext('2d');
    const all = Object.keys(A).map((k) => new Promise((r) => { const i = IMG[k] = new Image(); i.onload = i.onerror = r; i.src = A[k].src; }));
    Promise.all(all).then(() => { ready = true; });
  }
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const shown = () => cv.classList.toggle('hide', !on && wipe < 0), over = (v) => cv.classList.toggle('over', v);
  function start(f, jump) {
    if (cb) { hurry = 2.2; return; } // already on the way
    if (!ready || calm()) { on = false; if (cv) shown(); f(); return; }
    cb = f; hurry = 1; bare = !jump; if (jump && on) { out = 0; SFX.jump(true); } else { wipe = 0; out = -1; }
    shown(); document.body.classList.toggle('leaving', out >= 0 || wipe >= 0); over(wipe >= 0);
  }
  function stop() { out = wipe = -1; cb = null; hurry = 1; document.body.classList.remove('leaving'); over(false); }
  return {
    show() { if (!cv) load(); if (!on) { on = true; t = 0; } shown(); },
    hide() { on = false; if (cv) { stop(); shown(); } },
    drop(f) { start(f, true); },
    back(f) { start(f, false); },
    get busy() { return out >= 0 || wipe >= 0; },
    get up() { return on; },
    tick(dt) {
      if (!cv || !ready || (!on && wipe < 0)) return;
      fit(); dt = Math.min(dt, 0.05);
      const go = dt * hurry;
      t = calm() ? Math.max(t, 9) : t + dt;
      if (out >= 0) { out = Math.min(1, out + go / JUMP); if (out > 0.62 && wipe < 0) { wipe = 0; over(true); } }
      if (wipe >= 0) {
        const was = wipe; wipe += go / WIPE;
        if (was < CUT && wipe >= CUT) { wipe = CUT; out = -1; on = false; const f = cb; cb = null; document.body.classList.remove('leaving'); f(); if (wipe < 0) return; }
        if (wipe >= 1) { stop(); shown(); if (!on) return; }
      }
      if (on) scene(Math.max(0, out), MENU.screen !== 'title' && !cb); else g.clearRect(0, 0, w, h);
      if (wipe >= 0) bank(wipe);
    },
  };
})();
