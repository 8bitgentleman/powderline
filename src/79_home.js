// ==== 79_home.js ====
// From the finish to the mountain with no cut (prototype, Matt 2026-12-28: "what would a seamless transition from the
// finish race position to the mountain select view look like?"). Kiko stops in the finish corral, jumps, and the camera
// goes up with him, turns round and looks back up the mountain he just rode. The result hangs on the name sign there,
// and the buttons lead on: the next run, the same one again, or any other. The move itself is homeIn in 77_mtn.js.
//
//   HOMEWARD.near(G)     while he rolls to a stop: paint the ground a wide picture will need, a little each frame
//   HOMEWARD.go(G, res)  the run is over: take the pictures, hand them to the mountain. A course that is not on the
//                        mountain (the labs) gets the old results screen
//   HOMEWARD.panel()     the sign and buttons at the foot of the run
//   HOMEWARD.short(G), HOMEWARD.clock(G)   #last: every run starts just before its finish, with a believable time on the clock,
//                        so the move can be seen again and again without riding a whole course
const HOMEWARD = (() => {
  const WIDE = 2.5, TALL = 1.75; // the picture against the screen
  const O = { res: null, pic: null, ms: 0 };
  const LAST = typeof location !== 'undefined' && (/[#&?]last\b/.test(location.href) || window.PL_LAST) ? 1500 : 0; // units before the line

  // draw the game once, wider than the screen, with Kiko left out. Same camera, same scale, so it fits over the last frame
  function plate(G) {
    const keep = {}; for (const k of ['W', 'H', 'ay', 'ctx', 'cv', 'sh', 'shx', 'lt', 'ltx']) keep[k] = V[k];
    const ax = Math.round(V.W * (WIDE - 1) / 2), ay = Math.round(V.H * (TALL - 1) / 2), c = makeCanvas(V.W + 2 * ax, V.H + 2 * ay), gx = G.rx, gh = G.ghostPos, cb = G.chunkBudget;
    cam.shake = cam.sx = cam.sy = 0;
    V.W = c.width; V.H = c.height; V.ay = keep.ay + ay; V.cv = null; V.ctx = c.getContext('2d', { alpha: false }); V.ctx.imageSmoothingEnabled = false;
    V.sh = makeCanvas(V.W, V.H); V.shx = V.sh.getContext('2d'); V.lt = makeCanvas(V.W, V.H); V.ltx = V.lt.getContext('2d');
    G.rx = gx + 1e5; G.ghostPos = null; G.chunkBudget = 1e6;
    try { renderFrame(G, 0); } finally { Object.assign(V, keep); G.rx = gx; G.ghostPos = gh; G.chunkBudget = cb; }
    return { c, ax, ay };
  }
  function near(G) {
    if (GAME.finishT > 1.3 || !MTN.can(GAME.ci)) return;
    const t0 = performance.now(), C = G.C, w = V.W * WIDE / 2, up = (V.ay + V.H * (TALL - 1) / 2) / SQ, dn = (V.H * (1 + (TALL - 1) / 2) - V.ay) / SQ, ca = Math.cos(cam.ang), sa = Math.sin(cam.ang), L = [];
    for (let a = -dn; a <= up; a += 90) for (let b = -w; b <= w; b += 90) L.push([Math.hypot(a, b), Math.floor((cam.x + ca * a - sa * b) / CS), Math.floor((cam.y + sa * a + ca * b) / CS)]);
    L.sort((p, q) => p[0] - q[0]);
    for (const [, cx, cy] of L) { const ch = G.chunks.get(chunkKey(cx, cy)); if (ch && !ch.job) continue; if (ch) ch.job.run(Infinity); else getChunk(G, cx, cy); if (performance.now() - t0 > 5) return; }
  }
  function go(G, res) {
    O.res = res; if (!MTN.can(res.ci) || !G.W) { MENU.results(res); return; }
    const t0 = performance.now(), r = G.run.rider;
    interp(G, 1); G.ghostPos = null; updateCam(G, 0, false); cam.shake = 0; cam.punch = 0; cam.sx = cam.sy = 0; camMatrix();
    const p = plate(G); camMatrix();
    const x = scrX(G.rx, G.ry), y = scrY(G.rx, G.ry) - zLift(G.rz), K = 72, full = makeCanvas(V.W, V.H), k = makeCanvas(K, K);
    drawRider(full.getContext('2d'), 'player', G.rx, G.ry, G.rz, G.ra, 0, 'ride', 1, true, 0); k.getContext('2d').drawImage(full, Math.round(x) - K / 2, Math.round(y) - 52, K, K, 0, 0, K, K);
    const C = G.C, hw = C.hw[clamp(Math.round(C.finishS / STEP), 0, C.n - 1)], off = parseFloat(V.cv.style.left) || 0; // the game's canvas hangs a pixel off the corner
    Promise.all([createImageBitmap(p.c), createImageBitmap(k)]).then(([plate, kiko]) => {
      O.ms = performance.now() - t0;
      MTN.home(res.ci, { plate, px: x + p.ax, py: y + p.ay, sq: SQ, q: V.scale, cell: hw / 2.9, x: x * V.scale + off, y: y * V.scale + off, kiko, kx: K / 2, ky: 52 }, hear);
    });
  }
  function hear(k) {
    if (k === 'up') { GAME.state = 'menu'; SFX.jump(true); }
    else if (k === 'land') { SFX.stomp(2); haptic('hard'); panel(true); MENU.resultsSay(O.res, medalFor(O.res.time, GAME.par(O.res.ci))); }
  }
  const nextOf = (ci) => { const n = MTN_ROUND.length, k = MTN_ROUND[(MTN_ROUND.indexOf(COURSES[ci].id) + 1) % n]; return COURSES.findIndex((c) => c.id === k); };
  function panel(fresh) {
    const res = O.res, ci = res.ci, c = COURSES[ci], P = MTN_SPOT[c.id], par = GAME.par(ci), md = medalFor(res.time, par), nx = nextOf(ci), me = res.order ? res.order.findIndex((e) => e.you) : -1;
    const col = '#' + P.col.toString(16).padStart(6, '0'), ink = (P.col >> 16) * 0.3 + (P.col >> 8 & 255) * 0.59 + (P.col & 255) * 0.11 < 135 ? '#fff' : '#161422';
    MENU.set(`<h1 class="sr">${c.name}: result</h1><div id="m-sign" class="fin" role="status" style="background:${col}"><div class="now" style="background:${col};color:${ink}">
        <div class="top"><span>${c.name}</span>${res.pb ? '<span>New best</span>' : ''}</div>
        <div class="disp">${me < 0 ? (md ? MEDALS[md] : 'Finished') : me === 0 ? 'You win!' : ordinal(me + 1) + ' place'}</div>
        <div class="best">${medalBadge(md)}<span class="t">${fmtTime(res.time)}</span></div><div class="best"><span>${nextMedalLine(par, res.time)}</span></div></div></div>
      <div id="m-bar" class="fin"><div class="go"><button id="m-ride" data-go="race" data-arg="${nx}"><small>Next run</small><span>${COURSES[nx].name}</span></button><button id="m-again" data-go="again">Ride again</button></div>
        <div class="low"><button data-go="standings">${res.order ? 'Standings' : 'Details'}</button><button data-go="courses">All runs</button></div></div>`, 'home');
    $('m-ride').focus({ preventScroll: true }); MTN.hang();
    if (!fresh || !$('m-sign').animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tall = MENU.el.classList.contains('tall'), T = { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' };
    $('m-sign').animate([{ transform: tall ? 'translateY(-130%)' : 'translateX(-120%)' }, { transform: 'none' }], T);
    $('m-bar').animate([{ transform: tall ? 'translateY(120%)' : 'translateX(-120%)' }, { transform: 'none' }], { ...T, delay: 120 });
  }

  function short(G) {
    if (!LAST || G.attract) return; const C = G.C, from = C.finishS - LAST;
    for (const run of [G.run, ...(G.rivals || []).map((v) => v.run)]) {
      const r = run.rider, g = run.opts.grid = { ...(run.opts.grid || { lat: 0 }), back: C.startS - from }, P = trackPoint(C, from - 30, g.lat);
      Object.assign(r, { x: P.x, y: P.y, px: P.x, py: P.y, a: P.a, pa: P.a, s: from - 30, lat: g.lat, bailS: from - 30, glat: g.lat }); r.i = r.gi = clamp(Math.round((from - 30) / STEP), 0, C.n - 1);
      refreshNear(C, r); r.z = r.pz = groundAt(C, P.x, P.y, r.i, r.kicks).z; r.nextGate = C.F.gate.filter((q) => q.s <= from).length;
    }
  }
  function clock(G) {
    if (!LAST || G.attract) return; const C = G.C, t = GAME.par(GAME.ci)[3] * 1.02 * (1 - LAST / (C.finishS - C.startS)), S = C.F.gate.filter((q) => q.s > C.startS + 50 && q.s <= C.finishS - LAST).map((q) => t * (q.s - C.startS) / (C.finishS - LAST - C.startS));
    for (const run of [G.run, ...(G.rivals || []).map((v) => v.run)]) { run.t += t; run.splits.push(...S); }
  }
  return Object.assign(O, { near, go, panel, short, clock });
})();
