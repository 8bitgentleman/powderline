// ==== 57_wind.js ====
// One wind for the whole mountain (2026-12-14, an idea from a pixel-art grass demo where one vector field drives
// every blade, the water and the trees). Render only: the sim never reads it, so bots, pars, ghosts and rivals are
// untouched. Before this there were five winds that disagreed (spindrift across the fall line, prop spindrift turned
// with its prop, chimney smoke along world +x, falling snow on a screen sine, ridge plumes on yet another rule).
//
//   windAt(x, y)       the wind at a world point, units/s, into WIND.u / WIND.v (no allocation), WIND.g its gust 0..1
//   prevailing         one world direction per course (def.wind in radians, else across the mean fall line and a
//                      little downhill) at def.windSpeed units/s (24). A room can turn it (rooms[name].wind, radians,
//                      world) or scale it (windK: 0 still air, as in an ice cave; 1.6 a scoured ridge); the wind eases
//                      to the room's over a couple of seconds as you ride in
//   strength           WIND.k (dev lab slider, 0..2) scales the whole field
//   gusts              fronts travelling downwind (bands along the wind, broken up across it): a gust is a patch that
//                      sweeps over the run, so trees lean in a wave, plumes surge and snow snakes thicken as it passes
//   sources            pushes rebuilt every frame from what is happening: the rider's and rivals' wakes (air dragged
//                      along behind and shoved out beside a fast rider) and the stomp shockwave (an outward blast riding
//                      the ring's front: 62_fx SHOCK.list, same radius curve)
//
// What reads it (all only while WIND.on; off, every one of them draws exactly as before):
//   particles          puffs and streaks ease toward the wind (60_render stepParticles): spray curls downwind
//   falling snow       each flake samples the field where it is on screen (60_render drawWeather)
//   spindrift, smoke   ridge and lip spindrift (61_depth depthFx), plumes and chimney smoke (windScreen), prop
//                      spindrift (48_props_inspo) and emitter smoke all blow one way, and harder in a gust
//   pole flags         turn downwind on their pole and flutter, faster in a gust (windDraw)
//   trees              the top of the stack leans 1 or 2 whole pixels, on a spring (overshoot after a blast): the
//                      baked frame is drawn in three bands, the upper ones shifted (windDraw)
//   snow snakes        thin streams of loose snow skating over the ground, thicker in gusts (drawSnakes). Drawn on
//                      the snow right after the shadows, under every sprite: never over a prop or a kicker
// Cost: one windAt is ~40 flops plus ~4 per live source; a phone frame calls it ~1,000 times (particles, flakes,
// snakes, trees and flags on screen), well under 0.2 ms. Trees cost two extra drawImage calls each, only when leaning.
const WIND = { on: true, k: 1, ang: 0, ang0: 0, dx: 1, dy: 0, base: 24, base0: 24, roomK: 1, u: 0, v: 0, g: 0, src: [], nsrc: 0, C: null, t: 0, lean: null, lv: null, kind: null, snakes: [], W: null };
(() => { if (typeof location !== 'undefined' && /[?#&]nowind\b/.test(location.search + location.hash)) WIND.on = false; })();

// the course's prevailing wind: across the mean fall line, turned 18 deg downhill (it pours off the ridges)
function windInit(C) {
  WIND.C = C;
  let cx = 0, cy = 0;
  for (let i = 0; i < C.n; i += 4) { cx += Math.cos(C.a[i]); cy += Math.sin(C.a[i]); }
  const fall = Math.atan2(cy, cx);
  WIND.ang = WIND.ang0 = C.def.wind != null ? C.def.wind : fall + Math.PI / 2 - 0.32;
  WIND.dx = Math.cos(WIND.ang); WIND.dy = Math.sin(WIND.ang);
  WIND.base = WIND.base0 = C.def.windSpeed || 24; WIND.roomK = 1; WIND.room = undefined;
  WIND.lean = null; WIND.W = null; WIND.snakes.length = 0;
}

// gust strength 0..1 at a point: fronts ~520 u apart moving downwind at ~90 u/s, broken into patches across the wind
function windGust(x, y, t) {
  const p = x * WIND.dx + y * WIND.dy, q = y * WIND.dx - x * WIND.dy;
  const a = 0.5 + 0.5 * Math.sin(p * 0.012 - t * 1.1 + Math.sin(q * 0.004) * 1.3);
  const b = 0.55 + 0.45 * Math.sin(q * 0.009 + p * 0.002 + t * 0.35 + 1.7);
  return a * a * b;
}

function windAt(x, y) {
  const g = windGust(x, y, WIND.t), m = WIND.base * WIND.roomK * WIND.k * (0.4 + 1.5 * g);
  let u = WIND.dx * m, v = WIND.dy * m;
  const S = WIND.src;
  for (let k = 0; k < WIND.nsrc; k++) {
    const s = S[k], dx = x - s.x, dy = y - s.y, d2 = dx * dx + dy * dy;
    if (d2 > s.R2) continue;
    const d = Math.sqrt(d2) || 1;
    if (s.ring) { // outward blast in a band round the ring's front
      const f = (d - s.r) / 12, w = Math.exp(-f * f) * s.p;
      u += dx / d * w; v += dy / d * w;
    } else { // wake: dragged along with the rider, shoved out to the sides
      const f = 1 - d / s.r, w = f * f;
      u += s.vx * 0.45 * w + dx / d * s.sp * 0.2 * f; v += s.vy * 0.45 * w + dy / d * s.sp * 0.2 * f;
    }
  }
  WIND.u = u; WIND.v = v; WIND.g = g;
}

function windSrc() { const S = WIND.src; return S[WIND.nsrc] || (S[WIND.nsrc] = { x: 0, y: 0, r: 0, R2: 0, ring: false, p: 0, vx: 0, vy: 0, sp: 0 }); }
function windWake(x, y, vx, vy) {
  const sp = Math.hypot(vx, vy); if (sp < 60) return;
  const s = windSrc(); WIND.nsrc++;
  s.ring = false; s.x = x - vx * 0.04; s.y = y - vy * 0.04; s.vx = vx; s.vy = vy; s.sp = sp; s.r = 30 + Math.min(30, sp * 0.06); s.R2 = s.r * s.r;
}

// once a frame from renderFrame: time, and the sources from what is on the snow now
function windTick(G, dt) {
  if (WIND.C !== G.C) windInit(G.C);
  WIND.t = G.time || 0; WIND.nsrc = 0;
  const r = G.run && G.run.rider;
  // the room's own wind: turn and scale toward it (rooms[name].wind / windK)
  if (r) {
    const rm = typeof roomAt === 'function' ? roomAt(G.C, r.s) : null, f = Math.min(1, (dt || 0) * 0.8);
    const wa = rm && rm.wind != null ? rm.wind : WIND.ang0, wk = rm && rm.windK != null ? rm.windK : 1;
    if (WIND.room !== rm) { WIND.room = rm; if (G.time < 0.5) { WIND.ang = wa; WIND.roomK = wk; } }
    WIND.ang += angDiff(wa, WIND.ang) * f; WIND.roomK += (wk - WIND.roomK) * f;
    WIND.dx = Math.cos(WIND.ang); WIND.dy = Math.sin(WIND.ang);
  }
  if (r && !r.air && r.bail <= 0) windWake(G.rx, G.ry, r.vx, r.vy);
  if (G.rivals && G.rvDraw) for (let k = 0; k < G.rivals.length; k++) { const d = G.rvDraw[k], q = G.rivals[k].run.rider; if (d && !q.air) windWake(d.x, d.y, q.vx, q.vy); }
  // the stomp rings (62_fx): same radius curve as drawShocks, a blast that fades as the ring settles
  for (const w of SHOCK.list) {
    const o = SHOCK_TIERS[w.tier], f = (G.time - w.t0) / o.dur; if (f < 0 || f > 1.15) continue;
    const rv = w.who >= 0, q = rv ? (G.rvDraw && G.rvDraw[w.who]) : null; if (rv && !q) continue;
    const s = windSrc(); WIND.nsrc++;
    s.ring = true; s.x = rv ? q.x : G.rx; s.y = rv ? q.y : G.ry;
    s.r = 4 + o.r1 * (rv ? SHOCK_RV : 1) * 1.3 * shockEase(Math.min(1, f));
    s.p = (90 + 70 * w.tier) * (rv ? 0.6 : 1) * Math.max(0, 1 - f * 0.9);
    s.R2 = (s.r + 30) * (s.r + 30);
    // the blast lifts the loose snow under it: a ring of short snakes that surf the front outward
    if (!w.windLift && FXLEVEL.v > 0) {
      w.windLift = true;
      const n = 10 + 6 * w.tier;
      for (let j = 0; j < n && WIND.snakes.length < SNAKE_MAX + 30; j++) {
        const th = j / n * TAU + Math.random() * 0.3, rr = 5 + Math.random() * 5, x = s.x + Math.cos(th) * rr, y = s.y + Math.sin(th) * rr, life = 0.6 + Math.random() * 0.5;
        WIND.snakes.push({ x, y, z: rv ? q.gz : G.rgz, life, max: life, ph: Math.random() * TAU, px: [x], py: [y], hot: true, blast: 1 });
      }
    }
  }
  stepSnakes(G, dt);
}

// the wind as a screen direction (unit) and how much of it is gust right now near the rider
function windScreenDir(G) {
  const sx = cam.a * WIND.dx + cam.c * WIND.dy, sy = cam.b * WIND.dx + cam.d * WIND.dy, l = Math.hypot(sx, sy) || 1;
  return [sx / l, sy / l];
}

// ----- what each object does in the wind: 0 nothing, 1 tree (leans), 2 pole flag (turns downwind) -----
const WIND_TREE = /^(snowspruce|snowpine|barebirch|prop_yukipine|mt_pine|mt_spruce|mt_tree|pine|spruce|fir)/;
const WIND_FLAG = /^(parkflag|prop_oldflag|mt_flag_)/;
function windKinds(W) {
  if (WIND.W === W) return WIND.kind;
  const n = W.models.length, K = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const nm = W.models[i].name || ''; K[i] = WIND_TREE.test(nm) ? 1 : WIND_FLAG.test(nm) ? 2 : 0; }
  WIND.W = W; WIND.kind = K;
  WIND.lean = new Float32Array(W.ox.length); WIND.lv = new Float32Array(W.ox.length);
  return K;
}

// draw world object o (renderFrame's sprite loop). Returns false when the wind doesn't touch it.
// foot (with the depth buffer on, 66_zbuf.js): the object's ground row; the frame goes through the buffer
function windDraw(G, ctx, W, o, m, x, y, ang, dt, foot) {
  const K = windKinds(W), k = K[W.om[o]];
  if (!k) return false;
  windAt(W.ox[o], W.oy[o]);
  if (k === 2) {
    // a flag streams downwind: its pole (model x = 0.5) stays put while the cloth turns, and it flaps
    const g = WIND.g, ph = W.oph ? W.oph[o] : o;
    const want = Math.atan2(WIND.v, WIND.u) + Math.sin(WIND.t * (7 + 9 * g) + ph * 1.7) * (0.12 + 0.22 * g);
    const off = -(m.sw / 2 - 0.5), d0 = W.orot[o], ex = (Math.cos(d0) - Math.cos(want)) * off, ey = (Math.sin(d0) - Math.sin(want)) * off;
    if (foot != null) zbB(ctx, m, x + cam.a * ex + cam.c * ey, y + cam.b * ex + cam.d * ey, want + cam.phi, foot);
    else drawBaked(ctx, m, x + cam.a * ex + cam.c * ey, y + cam.b * ex + cam.d * ey, want + cam.phi);
    return true;
  }
  // a tree: the top leans with the wind's screen-x, on a spring, in whole pixels
  const L = WIND.lean, Lv = WIND.lv, sx = (cam.a * WIND.u + cam.c * WIND.v) / WIND.base;
  // calm air leaves it upright; a gust front (or a rider's wake, or the stomp blast) pushes it over 1, then 2 px
  const want = clamp(Math.sign(sx) * Math.max(0, Math.abs(sx) - 0.7) * 1.7, -2.6, 2.6), h = Math.min(dt || 1 / 60, 1 / 30);
  Lv[o] += ((want - L[o]) * 40 - Lv[o] * 5) * h; L[o] += Lv[o] * h;
  const px = Math.round(L[o]);
  if (!px) return false;
  if (foot != null) zbB(ctx, m, x, y, ang, foot, px); else drawBakedLean(ctx, m, x, y, ang, px);
  return true;
}
// a baked frame in three bands: the base where it was, the middle shifted half, the top the whole lean
function drawBakedLean(ctx, m, sx, sy, ang, px) {
  const b = m.bake, n = m.n || 20;
  let i = Math.round(ang / TAU * b.N) % b.N; if (i < 0) i += b.N;
  const fx = (i % b.cols) * b.cw, fy = ((i / b.cols) | 0) * b.ch, X = Math.round(sx) - b.ax, Y = Math.round(sy) - b.ay;
  const c2 = clamp(Math.round(b.ay - n * 0.42), 1, b.ch - 1), c1 = clamp(Math.round(b.ay - n * 0.75), 1, c2 - 1), half = (px / 2) | 0;
  ctx.drawImage(b.atlas, fx, fy + c2, b.cw, b.ch - c2, X, Y + c2, b.cw, b.ch - c2);
  ctx.drawImage(b.atlas, fx, fy + c1, b.cw, c2 - c1, X + half, Y + c1, b.cw, c2 - c1);
  ctx.drawImage(b.atlas, fx, fy, b.cw, c1, X + px, Y, b.cw, c1);
}

// ----- snow snakes: loose snow skating over the ground in thin sinuous ribbons -----
// Each snake is a head that rides the wind (a little faster than it, with a sideways wiggle) and drops a point every
// 2.5 u: the ribbon is those points, bright at the head and thinning to the tail. More of them where a gust is passing.
const SNAKE_MAX = 70, SNAKE_PTS = 11;
function stepSnakes(G, dt) {
  const L = WIND.snakes, C = G.C;
  const inv = 1 / (cam.a * cam.d - cam.b * cam.c);
  const cap = SNAKE_MAX * Math.min(1, FXLEVEL.v) * Math.min(1, WIND.roomK * WIND.k); // Screen FX off or still air: none
  for (let tries = 0; tries < 10 && L.length < cap; tries++) {
    // the camera runs downhill (up the screen), so snakes on the snow slide down the screen as they live: spawn them
    // weighted toward the top and up to 120 px above it, or the top of the screen stays bare while the bottom piles up
    const px = Math.random() * V.W, py = -120 + Math.pow(Math.random(), 1.8) * (V.H + 120), ux = px - cam.e, uy = py - cam.f;
    const x = (cam.d * ux - cam.c * uy) * inv, y = (cam.a * uy - cam.b * ux) * inv;
    const g = windGust(x, y, WIND.t);
    if (Math.random() > g * g * 2.2 + 0.02) continue;
    const q = locateAny(C, x, y);
    if (q.i < 0 || (C.F && holeAt(C, q.s, q.lat))) continue;
    const life = 0.9 + Math.random() * 1.4;
    L.push({ x, y, z: terrainSL(C, q.s, q.lat), life, max: life, ph: Math.random() * TAU, px: [x], py: [y], hot: Math.random() < 0.35 });
  }
  for (let i = L.length - 1; i >= 0; i--) {
    const s = L[i];
    s.life -= dt;
    const sx = scrX(s.x, s.y), sy = scrY(s.x, s.y);
    // gone: off screen, or (checked every third frame) its head ran into a kicker, a rail deck or a solid: loose snow
    // piles up against those, it doesn't skate under them
    if (s.life <= 0 || sx < -60 || sx > V.W + 60 || sy < -160 || sy > V.H + 30 || ((i + V.frame) % 3 === 0 && snakeBlocked(G, s))) { L[i] = L[L.length - 1]; L.pop(); continue; }
    windAt(s.x, s.y);
    const sp = Math.hypot(WIND.u, WIND.v) || 1, wig = Math.sin(WIND.t * 5 + s.ph) * 0.45;
    s.x += (WIND.u - WIND.v * wig) * 1.7 * dt; s.y += (WIND.v + WIND.u * wig) * 1.7 * dt;
    const n = s.px.length, lx = s.px[n - 1], ly = s.py[n - 1];
    if ((s.x - lx) * (s.x - lx) + (s.y - ly) * (s.y - ly) > 6.25) { s.px.push(s.x); s.py.push(s.y); if (n >= SNAKE_PTS) { s.px.shift(); s.py.shift(); } }
  }
}
function snakeBlocked(G, s) {
  const C = G.C, W = G.W, q = locateAny(C, s.x, s.y);
  if (q.i < 0) return true;
  const r = G.run.rider;
  if (r.kicks && r.kicks.length && groundAt(C, s.x, s.y, q.i, r.kicks).kick) return true;
  let hit = false;
  forNear(W, s.x, s.y, 40, (o) => { if (hit || W.ofl[o] & (OB_GONE | OB_NOCOL)) return; const rad = W.ocol[o]; if (rad && Math.hypot(s.x - W.ox[o], s.y - W.oy[o]) < rad + 2) hit = true; });
  return hit;
}
// on the snow, after the shadows and before every sprite (renderFrame): whole pixels, a blue shade under each.
// Pixels go into 4 alpha buckets per colour and each bucket is one path and one fill (a fillRect per pixel cost ~0.4 ms)
const _snB = [[], []];
function drawSnakes(G, ctx) {
  const L = WIND.snakes; if (!L.length) return;
  for (let pass = 0; pass < 2; pass++) { const B = _snB[pass]; for (let k = 0; k < 4; k++) (B[k] || (B[k] = [])).length = 0; }
  for (const s of L) {
    const f = s.life / s.max, a = Math.min(1, f * 3, (1 - f) * 5), lz = zLift(s.z);
    const n = s.px.length + 1, X = (j) => j < n - 1 ? s.px[j] : s.x, Y = (j) => j < n - 1 ? s.py[j] : s.y;
    let x1 = scrX(X(n - 1), Y(n - 1)), y1 = scrY(X(n - 1), Y(n - 1)) - lz;
    for (let j = n - 1; j > 0; j--) {
      const t = j / (n - 1), x0 = x1, y0 = y1; // t: 1 at the head
      x1 = scrX(X(j - 1), Y(j - 1)); y1 = scrY(X(j - 1), Y(j - 1)) - lz;
      const aw = a * (s.hot ? 0.95 : 0.7) * (0.25 + 0.75 * t), as = a * 0.45 * (0.25 + 0.75 * t);
      const bw = _snB[1][Math.min(3, (aw * 4) | 0)], bs = _snB[0][Math.min(3, (as * 4) | 0)];
      const k = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let q = 0; q < k; q++) { const u = q / k, px = Math.round(x0 + (x1 - x0) * u), py = Math.round(y0 + (y1 - y0) * u); bw.push(px, py); if (aw > 0.1) bs.push(px, py + 1); }
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    ctx.fillStyle = pass ? '#ffffff' : '#9cb2d8';
    for (let k = 0; k < 4; k++) {
      const P = _snB[pass][k]; if (!P.length) continue;
      ctx.globalAlpha = (k + 0.75) / 4; ctx.beginPath();
      for (let j = 0; j < P.length; j += 2) ctx.rect(P[j], P[j + 1], 1, 1);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
