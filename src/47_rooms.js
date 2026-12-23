// ==== 47_rooms.js ====
// Rooms: a course is cut into rooms, each with its own ground, light, edge and dressing, so the run reads
// as places rather than one long strip (method and reasons: docs/course_method.md).
//
// The script marks where a room starts with `Z<name>`; def.rooms[name] says what the room is:
//   title               the name the player reads (results, records: sectionNames, 80_ui.js); without one, the Z name
//   wallPat             pattern for the room's walls (quarter-pipes, berm faces), e.g. glass, graffiti (concrete with pieces)
//   wallPats            [[ds0, ds1, pat, pieces], ...]: a wall pattern for just those stretches of the room ('graffiti':
//                       pieces lists which MT_GRAFF pieces, in order along the stretch)
//   col, tint, pat      ground tint over the piste (hex, 0..1) and a pattern: cord, half, sastrugi, ice, glass, powder, race
//   offTint, offPat     the same for the snow beside the piste (default a lighter tint, no pattern)
//   amb                 ambient light (hex) at dusk or night; eased in over the room's first 400 units
//   light, lightStep, lightA, lightLats, lightSize   coloured light pools (a hex or a list cycled), spacing, alpha,
//                       lats as fractions of the half-width, size
//   clear               true: the stock forest stays out of this room, the room's own edge replaces it
//   objs[].fall {d, drop, delay}  a floor slab that drops away when the player comes within d (render only, 62_fx)
//   edge  [{ m, d0, rows, rowGap, gap, skip, jit, sides, ds0, ds1 }]   edge generator: rows of models from the piste edge out
//   rows  [{ m, step, lats, d, rot, ds0, ds1 }]  models every step; lats 'L'/'R' (the edge, d beyond it) or numbers
//   clumps [{ ds, lat, n, r, m }]                clustered fill
//   logs { per, w, ds0, ds1, jib }                fallen logs in the run, solid across it and grindable down it (47_logyard.js)
//   scatter [{ m, per, w, ds0, ds1 }]           loose pieces inside the run (non-solid: drifts, wind crests), per per
//                       1000 units, within w of the half-width, kept clear of kickers, rails and props
//   objs  [{ m, ds, lat, rot, low, z, fl, oz0, span }] single set pieces; low: drawn under the rails; span: stands even
//         in a hole or on a tor (the model is the tor's look); z: the height of the ground
//                       it stands on (default the terrain's), for scenery up on a painted plateau; fl: world flags
//                       (OB_NOCOL); oz0: hung that far above the ground (a gate's beam). Or a
//                       function (C, room) that returns the list, for scenery that has to know the built course
//   paint (ds, lat, cs) the room's last word on a pixel of ground: change cs, [r, g, b], in place (looks only)
//   water               true or { col, floes }: every X/Y hole starting in this room draws as open water (60_render.js
//                       waterPaint; the same as the :w token flag): col the deep water's hex (default #14425a), floes
//                       0..1 how much floating ice (default 0.3; 0.8+ is an ice-choked lead). Looks only, still a hole to the sim
//   threshold           a model set as a pair either side of the room's first metres: the doorway into it
//   botPath (ds, look, rider)  the bots' line through the room (lat, or null to ride as usual): doorways, gaps in walls
//   cornice { side, w, hold, boost }   a crumbling cornice along one edge (the 'risk' rule): the lip band w wide runs
//                       fast (boost), cracks once you hold it, and gives way after hold seconds
// Transitions: the ground blends into the next room over ROOM_BLEND units in ragged tongues, edges thin out over
// the last and first ROOM_FADE units, the forest feathers in and out, and the ambient light eases over 400 units.
// ds is measured from the room's start. Hooks: buildCourse (Z token), buildWorld (roomClears, roomDress),
// paintChunk (roomPaint), renderFrame (roomTod, roomLights).

const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// the course's rooms, in order, with their spans: [{ name, s0, s1, ...def.rooms[name] }]
function roomsOf(C) {
  if (C._rooms !== undefined) return C._rooms;
  const marks = C.F.room || [];
  if (!marks.length || !C.def.rooms) return (C._rooms = null);
  C._rooms = marks.map((m, k) => {
    const d = C.def.rooms[m.name];
    if (!d) throw new Error('no room ' + m.name);
    return Object.assign({ name: m.name, s0: m.s, s1: k + 1 < marks.length ? marks[k + 1].s : C.len + 400 }, d,
      { rgb: d.col ? hexRGB(d.col) : null, ambRGB: d.amb ? hexRGB(d.amb) : null });
  });
  return C._rooms;
}
function roomAt(C, s) {
  const R = roomsOf(C); if (!R) return null;
  let r = null; for (let k = 0; k < R.length; k++) { if (s >= R[k].s0) r = R[k]; else break; }
  return r;
}
const ROOM_BLEND = 220, ROOM_FADE = 160;
// the forest's edge is feathered across a room line, not cut
const roomClears = (C, s) => { const r = roomAt(C, s + (hashf(Math.floor(s / 12), 7, 3) - 0.5) * 300); return !!(r && r.clear); };
// the room whose ground paints this spot: the new room's ground pushes in tongues over its first ROOM_BLEND units
function roomPaintAt(C, s, lat) {
  const R = roomsOf(C); if (!R) return null;
  let k = -1; for (let j = 0; j < R.length; j++) { if (s >= R[j].s0) k = j; else break; }
  if (k < 0) return null;
  if (k > 0) { const u = (s - R[k].s0) / ROOM_BLEND; if (u < 1 && vnoise(s * 0.02, lat * 0.02, 91 + k) * 1.1 - 0.05 > u) return R[k - 1]; }
  return R[k];
}

// ---------- ground ----------
// cs is [r,g,b] in and out; on: on the piste; hw: half-width here
function roomPaint(C, R, s, lat, on, hw, cs, i) {
  let r = cs[0], g = cs[1], b = cs[2];
  if (r < 60 && g < 60) return; // slots and dark paint stay
  const t = on ? (R.tint != null ? R.tint : 0.5) : (R.offTint != null ? R.offTint : 0.3);
  if (R.rgb) { r = r * (1 - t) + r * R.rgb[0] / 255 * t; g = g * (1 - t) + g * R.rgb[1] / 255 * t; b = b * (1 - t) + b * R.rgb[2] / 255 * t; }
  // a room can dress its walls (quarter-pipes, berms) in their own surface: Glasswing's wing walls are glass
  // wallPats [[ds0, ds1, pat], ...] dress only those stretches of the room's walls (Pocket Peak's graffiti bank)
  const wp = R.wallPats && R.wallPats.find(q => s - R.s0 >= q[0] && s - R.s0 < q[1]), wpat = wp ? wp[2] : R.wallPat;
  const wall = on && wpat && i != null && C.xa[i] && Math.sign(lat) === Math.sign(C.xa[i]) && Math.abs(lat) > hw * (1 - (C.xw[i] || 1));
  if (wall && wpat === 'graffiti') { // concrete with our own pieces on it (48_mountain_models5_setpieces.js mtGraffPaint)
    const ww = hw * (C.xw[i] || 1), g = mtGraffPaint(s, (Math.abs(lat) - (hw - ww)) / ww, ww, R.s0 + wp[0], R.s0 + wp[1], wp[3] || [0, 1, 2, 3], Math.sign(lat));
    if (g) { const e = clamp(Math.abs(C.xa[i]) * ww / 22 - 0.15, 0, 1); for (let j = 0; j < 3; j++) cs[j] += (g[j] - cs[j]) * e; if (R.paint) R.paint(s - R.s0, lat, cs, on, hw); return; }
  }
  // a lane of its own surface (the Trident's bare-ice lane): painted here, run fast in roomRider
  const ln = on && R.lanes && R.lanes.find(q => lat >= q.l0 && lat <= q.l1);
  const pat = wall ? wpat : ln && ln.pat ? ln.pat : on ? R.pat : R.offPat;
  // the cornice lip: brighter wind-slab, a hairline crack along its inner edge
  if (R.cornice && on) { const K = R.cornice, d = K.side * lat - (hw - K.w); if (d > 0) { r = r * 0.7 + 255 * 0.3; g = g * 0.7 + 255 * 0.3; b = b * 0.7 + 255 * 0.3; if (d < 1.6 && (Math.floor(s / 3) % 5)) { r *= 0.62; g *= 0.68; b *= 0.82; } } }
  let f = 1;
  if (pat) {
    const L = lat + 1000, h = hashf(Math.floor(s / 2), Math.floor(L / 2), 5);
    if (pat === 'cord') f = (L % 5) < 2.2 ? 0.92 : 1.02;
    else if (pat === 'half') f = lat < -10 ? ((L % 5) < 2.2 ? 0.92 : 1.02) : lat < 0 ? 1.04 : 0.95 + h * 0.08;
    else if (pat === 'sastrugi') { // wind ripples in blue-violet shadow, never sandy
      const w = Math.sin(s * 0.11 + 3 * Math.sin(lat * 0.025) + lat * 0.03);
      if (w > 0.9) { r *= 0.96; g *= 0.97; b = Math.min(255, b * 1.01); } else if (w > 0.8) f = 1.02;
    } else if (pat === 'ice' || pat === 'glass') {
      const ic = pat === 'glass' ? [150, 205, 240] : [175, 215, 230], k = pat === 'glass' ? 0.6 : 0.45;
      r += (ic[0] - r) * k; g += (ic[1] - g) * k; b += (ic[2] - b) * k;
      if (Math.sin((s + lat * 0.7) * 0.045) > 0.93) f = 1.12;
      if (Math.abs(Math.sin(s * 0.013 + lat * 0.031 + 2 * Math.sin(lat * 0.011)) * Math.sin(s * 0.0071 - lat * 0.047 + 1.5 * Math.sin(s * 0.004))) < 0.006) f = 0.78;
      if (pat === 'glass' && h < 0.01) { r = 255; g = 255; b = 255; }
    } else if (pat === 'powder') { f = 0.97 + 0.06 * Math.sin(s * 0.03 + lat * 0.05) * Math.sin(lat * 0.02); if (h < 0.006) f = 1.15; }
    else if (pat === 'ore') { // ore dust: the snow greyed and trodden, coal-dark and rust specks
      const h2 = hashf(Math.floor(s / 5), Math.floor(L / 5), 17); r *= 0.9; g *= 0.9; b *= 0.94;
      if (h < 0.02) { r = r * 0.6 + 20; g = g * 0.6 + 18; b = b * 0.6 + 26; } else if (h2 < 0.05 && h < 0.08) { r = r * 0.8 + 40; g = g * 0.8 + 16; b *= 0.8; }
    }
    else if (pat === 'yard') { // the log yard: corduroy churned by skid trails and dragged trunks, sawdust, bark chips
      f = (L % 5) < 2.2 ? 0.93 : 1.02;
      const sd = vnoise(s * 0.012, L * 0.02, 41), h3 = hashf(Math.floor(s / 3), Math.floor(L / 3), 43);
      if (sd > 0.66) { const k = Math.min(1, (sd - 0.66) * 6) * 0.35; r += (214 - r) * k; g += (176 - g) * k; b += (150 - b) * k; } // sawdust drifts
      if (h3 < 0.009) { r *= 0.55; g *= 0.48; b *= 0.5; } else if (h3 < 0.02 && sd > 0.55) { r = r * 0.7 + 50; g = g * 0.7 + 28; b *= 0.66; } // bark chips
      const tr = yardRut(s, lat); if (tr) f *= tr;
    }
    else if (pat === 'race') { const m = Math.abs(Math.abs(lat) - hw * 0.55); if (m < 1.6 && (Math.floor(s / 14) & 1)) { r = 70; g = 140; b = 255; } }
  }
  // the grown village's streets: packed grey-brown snow with a dark kerb, a little shade along their edges
  const V = C.vil;
  if (V && s > V.S0 - 30 && s < V.S1 + 30) {
    const dm = villageStreetD(V, s, lat);
    if (dm < 0) { const c = hashf(Math.floor(s / 4), Math.floor((lat + 1000) / 4), 13); r = 196 + c * 22; g = 188 + c * 20; b = 182 + c * 18; f = 1; if (dm > -2.5) { r = 120; g = 112; b = 118; } }
    else if (dm < 5) f *= 0.9;
  }
  cs[0] = r * f; cs[1] = g * f; cs[2] = b * f;
  if (R.paint) R.paint(s - R.s0, lat, cs, on, hw);
}

// the log yard's skid trails: long double ruts crossing the floor at a slant, each 800 long, a few to every
// 400 of run, and the single drag scar a trunk leaves. A shade factor, or 0 off them. Paint only
function yardRut(s, lat) {
  const c0 = Math.floor(s / 400);
  for (let c = c0 - 1; c <= c0; c++) for (let k = 0; k < 3; k++) {
    const h = hashf(c, k, 47), h2 = hashf(c, k, 48), u = s - c * 400 - h * 400;
    if (u < 0 || u > 800) continue;
    const sl = (h2 - 0.5) * 1.3, l0 = (hashf(c, k, 49) - 0.5) * 300, l = l0 + sl * u + 18 * Math.sin(u * 0.006 + h * 6);
    const d = Math.abs(lat - l), fade = Math.min(1, u / 60, (800 - u) / 60);
    if (k === 2) { if (d < 2.2) return 1 - 0.14 * fade; continue; } // drag scar
    if (Math.abs(d - 5) < 1.4) return 1 - 0.16 * fade; // a pair of runner ruts
    if (d < 3.4) return 1 + 0.05 * fade; // the packed strip between them
  }
  return 0;
}

// ---------- scenery ----------
// api: { add(m, x, y, rot), mi(name), at(s, lat), hwAt(s), onPiste(x, y), rnd() } from buildWorld
function roomDress(C, W, api) {
  const R = roomsOf(C); if (!R) return;
  const { add, mi, at, hwAt, onPiste } = api;
  // each room draws from its own random stream, so dressing one room never reshuffles the rooms after it
  let rnd = api.rnd;
  const pick = (a) => a[(rnd() * a.length) | 0];
  const put = (name, s, lat, rot) => { const P = at(clamp(s, 0, C.len), lat); add(mi(name), P.x, P.y, P.a + (rot || 0)); };
  if (C.vil) villageDress(C, add, mi, at); // the grown village's houses, roofs and planks
  for (const r of R) {
    const rs = [...r.name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7); // keyed by name: moving a room keeps its dressing
    rnd = rndKey(C.def.seed || 1, 7, rs);
    const span = (e) => [r.s0 + (e.ds0 || 0), e.ds1 != null ? r.s0 + e.ds1 : Math.min(r.s1, C.endS || C.len)];
    // edges thin out toward the room line and build back up after it (the first room has nothing before it)
    const fade = (s) => Math.min(1, r.s0 > 0 ? (s - r.s0) / ROOM_FADE + 0.15 : 1, (r.s1 - s) / ROOM_FADE + 0.15);
    if (r.threshold && r.s0 > 0) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) {
      const P = at(r.s0 + 20 + k * 26 + rnd() * 10, sd * (hwAt(r.s0) + 18 + k * 14 + rnd() * 8));
      if (!onPiste(P.x, P.y)) add(mi(k ? pick(['snowdrift', r.threshold]) : r.threshold), P.x, P.y, P.a + (sd > 0 ? Math.PI : 0));
    }
    // scatter and edges: one stream per candidate slot, so a piece rejected (a busy spot, a kept lane) or a new
    // prop in the room never moves the other pieces
    for (const [ei, e] of (r.scatter || []).entries()) {
      const [a, b] = span(e), n = Math.round((b - a) / 1000 * (e.per || 6));
      for (let k = 0; k < n; k++) {
        rnd = rndKey(C.def.seed || 1, 8, rs, ei, k);
        const s = a + rnd() * (b - a), lat = (rnd() * 2 - 1) * hwAt(s) * (e.w || 0.85);
        if (rnd() > fade(s) || (e.loose ? roomBusyLoose(C, s, lat) : roomBusy(C, s, lat))) continue;
        if (e.keep && (Array.isArray(e.keep[0]) ? e.keep : [e.keep]).some(q => Math.abs(lat - q[0]) < q[1])) continue; // lanes kept clear: the clean lines
        if (C.F.lane && C.F.lane.some(L => s >= L.s0 && s < L.s1 && lat > L.l0 - 12 && lat < L.l1 + 12)) continue; // braid lanes (t<len>:<surf>@l0,l1) stay clean
        put(pick(e.m), s, lat, rnd() * TAU);
      }
    }
    for (const [ei, e] of (r.edge || []).entries()) {
      const [a, b] = span(e);
      for (let s = a; s < b; s += e.gap || 9) for (const sd of e.sides || [-1, 1]) for (let row = 0; row < (e.rows || 2); row++) {
        rnd = rndKey(C.def.seed || 1, 9, rs, ei, s, sd, row);
        if (rnd() < (e.skip != null ? e.skip : 0.1) || rnd() > fade(s)) continue;
        const d = hwAt(s) + (e.d0 != null ? e.d0 : 4) + row * (e.rowGap || 14) + rnd() * (e.jit || 10);
        const P = at(clamp(s + rnd() * 6, 0, C.len), sd * d), m = pick(e.m), rot = rnd() * TAU;
        if (!onPiste(P.x, P.y) && !(api.clear && api.clear(s, sd * d))) add(mi(m), P.x, P.y, rot); // a crossing's clearing (road, creek, lift line) stays open
      }
    }
    rnd = rndKey(C.def.seed || 1, 10, rs);
    for (const e of r.rows || []) {
      const [a, b] = span(e);
      for (let s = a; s < b; s += e.step) for (const l of e.lats) {
        const lat = l === 'L' ? -(hwAt(s) + (e.d || 10)) : l === 'R' ? hwAt(s) + (e.d || 10) : l;
        if (rnd() < fade(s)) put(pick(e.m), s, lat, e.rot);
      }
    }
    // lamps: light sources along the edge every step, alternating sides (or both), never on the piste
    for (const e of r.lamps || []) {
      const [a, b] = span(e); let k = 0;
      for (let s = a + (e.off || 40); s < b; s += e.step, k++) for (const sd of e.both ? [-1, 1] : [k % 2 ? 1 : -1]) {
        const P = at(clamp(s, 0, C.len), sd * (hwAt(s) + (e.d || 8)));
        if (!onPiste(P.x, P.y)) add(mi(pick(e.m)), P.x, P.y, P.a + (sd > 0 ? Math.PI : 0));
      }
    }
    // lamps at the apex of every berm, on its high side: the line is read from the light pools (Lantern Switchbacks)
    if (r.bermLamps) {
      let i0 = -1;
      for (let i = Math.max(0, Math.round(r.s0 / STEP)); i <= Math.min(C.n - 1, Math.round(r.s1 / STEP)); i++) {
        const on = Math.abs(C.xa[i] || 0) > 0.12;
        if (on && i0 < 0) i0 = i;
        if (!on && i0 >= 0) { const im = (i0 + i) >> 1, sd = Math.sign(C.xa[im]), P = at(im * STEP, sd * (C.hw[im] + 24)); if (!onPiste(P.x, P.y)) add(mi(r.bermLamps), P.x, P.y, P.a + (sd > 0 ? Math.PI : 0)); i0 = -1; }
      }
    }
    // a beacon each side of every snow bridge between two crevasses: the safe path is marked in light (Icefall)
    // a beacon each side of the gap between two cracks (a canyon's plank bridge: outboard of its rope rails)
    if (r.crackLights) for (const c of C.F.crack) {
      if (c.s < r.s0 || c.s > r.s1) continue;
      for (const d of C.F.crack) if (d !== c && Math.abs(d.s - c.s) < 5 && d.l0 > c.l1) for (const l of c.deep ? [c.l1 - 22, d.l0 + 22] : [c.l1 + 6, d.l0 - 6]) { const P = at(c.s - 24, l); add(mi(r.crackLights), P.x, P.y, P.a); }
    }
    // string lights across the run on lantern posts, a warm pool under each (Lantern Switchbacks)
    if (r.strings) { const e = r.strings, [a, b] = span(e);
      for (let s = a + (e.off || 200); s < b; s += e.step) {
        const hw = hwAt(s), z = e.z || 28;
        for (let l = -hw - 8; l <= hw + 8; l += 12) { const P = at(s + Math.sin(l * 0.02) * 6, l); add(mi('lstring'), P.x, P.y, P.a + Math.PI / 2, OB_NOCOL | OB_OVER, 0, undefined, z); }
        for (const sd of [-1, 1]) { const P = at(s, sd * (hw + 12)); add(mi('lanternpost'), P.x, P.y, P.a); }
        const P = at(s, 0); (W.lights || (W.lights = [])).push({ x: P.x, y: P.y, z: terrainAt(C, P.x, P.y) + z, L: { c: '#ff9a50', dz: 0, sz: hw / 125, a: 0.45 }, ph: 0 });
      } }
    // neon gantries over lanes: beam pieces at z 34 on two steel legs, a pool of the lane's colour under each
    for (const g of r.gantries || []) {
      const s = r.s0 + g.ds, z = g.z || 34, m = 'gantry_' + g.c, col = { m: '#ff50c8', a: '#ffb050', v: '#a070ff' }[g.c];
      const np = Math.ceil((g.l1 - g.l0) / 38); for (let k = 0; k < np; k++) { const P = at(s, g.l0 + (k + 0.5) * (g.l1 - g.l0) / np); add(mi(m), P.x, P.y, P.a + Math.PI / 2, OB_NOCOL | OB_OVER, 0, undefined, z); }
      for (const l of [g.l0 - 2, g.l1 + 2]) { const P = at(s, l); add(mi('gantrypost'), P.x, P.y, P.a); }
      const P = at(s, (g.l0 + g.l1) / 2); (W.lights || (W.lights = [])).push({ x: P.x, y: P.y, z: terrainAt(C, P.x, P.y) + z, L: { c: col, dz: 0, sz: (g.l1 - g.l0) / 90, a: 0.8, buzz: 1 }, ph: s * 0.01 });
    }
    // the Ore Line: track pieces along each ore rail at its height, timber bents under the raised stretches, a mine
    // portal in the rock where a track starts or ends out at the edge (the track runs on into it)
    if (r.oreTrack) for (const q of C.F.rail) {
      if (!q.ore || q.s < r.s0 || q.s >= r.s1) continue;
      let lastBent = -99;
      for (let k = 0; k < q.n - 1; k++) {
        const d0 = k * q.ds;
        if (Math.floor(d0 / 12) === Math.floor((d0 + q.ds) / 12) && k) continue;
        const dx = q.px[k + 1] - q.px[k], dy = q.py[k + 1] - q.py[k], oz = terrainAt(C, q.px[k], q.py[k]), h = q.pz[k] - oz;
        add(mi('oretrack'), q.px[k], q.py[k], Math.atan2(dy, dx), OB_NOCOL, 0, oz, Math.max(0, h - 3));
        if (h > 7 && d0 - lastBent >= 24) { add(mi('oretrestle'), q.px[k], q.py[k], Math.atan2(dy, dx), OB_NOCOL, 0, oz); lastBent = d0; }
      }
      for (const [s, lat] of [[q.s, q.la[0]], [q.s + q.len, q.la[q.n - 1]]]) {
        const hw = hwAt(s), sg = Math.sign(lat); if (Math.abs(lat) < hw - 45) continue;
        for (let l = lat + sg * 12; Math.abs(l) < hw + 22; l += sg * 12) { const P = at(s, l); add(mi('oretrack'), P.x, P.y, P.a + Math.PI / 2, OB_NOCOL, 0, undefined, 0); }
        const P = at(s, sg * (hw + 30)); add(mi('mine_portal'), P.x, P.y, P.a - sg * Math.PI / 2);
      }
    }
    // single set pieces: { m, ds, lat, rot } (a headframe, an ore bin, carts on a siding). low: lies under the rails, so draw it before them
    for (const o of (typeof r.objs === 'function' ? r.objs(C, r) : r.objs) || []) {
      const P = at(clamp(r.s0 + o.ds, 0, C.len), o.lat), n0 = W.ox.length;
      add(mi(o.m), P.x, P.y, P.a + (o.rot || 0), o.low ? OB_NOCOL : o.fl || 0, undefined, o.zl ? dUnlift(dLift(terrainAt(C, P.x, P.y)) + o.zl) : o.z, o.oz0, o.span);
      // fall: { d, at } a floor slab that gives way when the player gets within d of it (render only: 62_fx 'fall')
      if (o.fall && W.ox.length > n0) W.emit.push({ kind: 'fall', i: n0, s: r.s0 + o.ds, x: P.x, y: P.y, z: W.oz[n0], base: o.oz0 || 0, t: -1, d: o.fall.d || 70, drop: o.fall.drop || 16, delay: o.fall.delay || 0 });
    }
    for (const e of r.clumps || []) for (let k = 0; k < (e.n || 6); k++) {
      const an = rnd() * TAU, rr = Math.sqrt(rnd()) * (e.r || 30);
      const P = at(clamp(r.s0 + e.ds + Math.cos(an) * rr, 0, C.len), e.lat + Math.sin(an) * rr);
      if (!onPiste(P.x, P.y)) add(mi(pick(e.m)), P.x, P.y, rnd() * TAU);
    }
  }
}

// ---------- village blocks ----------
// `i<len>@<lat>:<hw>:v`: an island filled with chalets instead of trees, so the run braids between
// blocks of houses (First Tracks' base village). Built over time: a core of two or three houses close
// together, then later ones set at their own angles, a woodpile or a snowman in the yards; the nose and
// tail of the block are snowbanks so the lanes read where they split and rejoin.
function villageBlock(C, isl, api) {
  const { add, mi, at, rnd } = api, len = isl.s1 - isl.s0;
  const RB = roomAt(C, isl.s0), H = (RB && RB.blockHouses) || ['cottage_blue', 'cottage_snow', 'cottage_blue', 'lodge'];
  // a rail laid along the block is its rooftop line: flat-roofed sheds under it, houses only beside it
  const rr = C.F.rail.find(q => q.s >= isl.s0 - 20 && q.s < isl.s1 && q.lats.every(l => Math.abs(l - isl.lat) < isl.hw));
  const roofLat = rr ? rr.lats[0] : null;
  if (rr) { let k = 0; for (let s = rr.s + 120; s < rr.s + rr.len - 60; s += (RB && RB.roofStep) || (k & 1 ? 66 : 44), k++) { const P = at(s, roofLat + (k % 3 - 1) * 4); add(mi(RB && RB.roofSheds ? RB.roofSheds[k % RB.roofSheds.length] : k % 3 === 1 ? 'roofshed2' : 'roofshed'), P.x, P.y, P.a + (k % 3 - 1) * 0.12); } }
  for (const s of [isl.s0 + 30, isl.s1 - 20]) { const P = at(s, isl.lat + (rnd() - 0.5) * 10); add(mi('snowdrift'), P.x, P.y, rnd() * TAU); }
  let s = isl.s0 + 60, row = 0;
  while (s < isl.s1 - 50) {
    const k = 1 - Math.pow(Math.abs((s - isl.s0) / len * 2 - 1), 3), w = isl.hw * 0.7 * k;
    // a row of 1-3 houses across the block, each nudged on its own: a lane through the middle now and then
    const n = Math.max(1, Math.min(3, Math.round(w / 26))), lane = rnd() < 0.25;
    for (let j = 0; j < n; j++) {
      if (lane && n === 3 && j === 1) continue;
      const lat = isl.lat + (n === 1 ? 0 : (j / (n - 1) * 2 - 1) * w * 0.75) + (rnd() - 0.5) * 12;
      if (roofLat != null && Math.abs(lat - roofLat) < 30) continue;
      if (rnd() < 0.12) continue;
      const P = at(s + (rnd() - 0.5) * 18 + (j & 1) * 14, lat), name = H[(rnd() * H.length) | 0];
      add(mi(name), P.x, P.y, P.a + (((row + j) & 1) ? Math.PI / 2 : 0) + (rnd() - 0.5) * 0.6);
    }
    if (rnd() < 0.4) { const P = at(s + 24, isl.lat + (rnd() - 0.5) * w * 1.4); add(mi(rnd() < 0.5 ? 'woodpile' : 'snowman'), P.x, P.y, rnd() * TAU); }
    s += 40 + rnd() * 26; row++;
  }
}

// a rail's lat at s (its lats spread evenly along it, joined straight: near enough to keep scenery off it), so a
// rail that crosses the run (a log bridge) keeps its middle clear, not just its ends
function railLatAt(q, s) {
  const L = q.lats; if (L.length < 2) return L[0];
  const f = clamp((s - q.s) / q.len, 0, 1) * (L.length - 1), j = Math.min(L.length - 2, Math.floor(f));
  return lerp(L[j], L[j + 1], f - j);
}
// a log yard is meant to be cluttered: only keep pieces off kicker run-ins and landings, rail lines and islands
function roomBusyLoose(C, s, lat) {
  for (const k of C.F.kick) if (s > k.s - 90 && s < k.s + 220 && Math.abs(k.lat - lat) < 34) return true;
  for (const q of C.F.rail) if (s > q.s - 30 && s < q.s + q.len + 30 && (q.lats.some(l => Math.abs(l - lat) < 22) || Math.abs(railLatAt(q, s) - lat) < 22)) return true;
  for (const p of C.F.prop) if (Math.abs(p.s - s) < 60 && Math.abs(p.lat - lat) < 40) return true;
  for (const I of C.F.island) if (s > I.s0 - 30 && s < I.s1 + 30 && Math.abs(lat - I.lat) < I.hw + 12) return true;
  if (C.F.logs && logNear(C, s, lat, 14)) return true; // not on a fallen log (47_logyard.js)
  if (C.xk[clamp(Math.round(s / STEP), 0, C.n - 1)]) return true; // nor on a bank or pipe wall: lying flat, it reads wrong there
  return false;
}
// keep loose pieces off the lines people ride: near a kicker, rail or prop
function roomBusy(C, s, lat) {
  for (const k of C.F.kick) if (Math.abs(k.s - s) < 160 && Math.abs(k.lat - lat) < 45) return true;
  for (const q of C.F.rail) if (s > q.s - 60 && s < q.s + q.len + 60 && (q.lats.some(l => Math.abs(l - lat) < 40) || Math.abs(railLatAt(q, s) - lat) < 40)) return true;
  for (const p of C.F.prop) if (Math.abs(p.s - s) < 140 && Math.abs(p.lat - lat) < 70) return true;
  for (const I of C.F.island) if (s > I.s0 - 30 && s < I.s1 + 30 && Math.abs(lat - I.lat) < I.hw + 12) return true;
  return false;
}

// ---------- the crumbling cornice (sim) ----------
// Called from stepRider on the ground. Holding the lip band runs fast but loads it: cracks at half its hold time,
// gone at its hold time. Off it, the load bleeds away twice as fast.
function roomRider(C, r, hw) {
  const R = roomAt(C, r.s), K = R && R.cornice;
  // lanes: bare ice runs fast (boost per second while you hold it)
  if (R && R.lanes && !r.air) { const q = R.lanes.find(q => r.lat >= q.l0 && r.lat <= q.l1 && r.s > R.s0 + (q.ds0 || 0) && r.s < R.s0 + (q.ds1 || 1e9)); if (q) { const f = 1 + q.boost * DT; r.vx *= f; r.vy *= f; } }
  const on = K && !r.air && K.side * r.lat > hw - K.w && K.side * r.lat < hw + 6;
  if (!on) { if (r.cornT) r.cornT = Math.max(0, r.cornT - DT * 2); return; }
  r.cornT = (r.cornT || 0) + DT;
  const f = 1 + (K.boost || 0.1) * DT; r.vx *= f; r.vy *= f;
  if (r.cornT > (K.hold || 1.1)) { r.cornT = 0; r.glat = K.side * (hw - K.w - 24); bail(r, 'CORNICE!', true, 'cornice'); } // back on solid snow, inside the crack
  else if (r.cornT > (K.hold || 1.1) * 0.5 && !r.cornWarn) { r.cornWarn = 1; emit(r, { k: 'cornice' }); }
  if (r.cornT < 0.05) r.cornWarn = 0;
}

// ---------- light ----------
// the time of day with the current room's ambient, eased in from the previous room's
const _rtod = {};
// per frame: the room's ambient (returned) and the cornice crumbling under a rider who holds it
function roomTod(G, base) {
  const R = roomsOf(G.C); if (!R) return base;
  const rr = G.run.rider;
  if (rr.cornT > 0.2 && typeof burst === 'function' && V.frame % 3 === 0) {
    const K = roomAt(G.C, rr.s).cornice || { side: 1 }, hw = G.C.hw[clamp(Math.round(rr.s / STEP), 0, G.C.n - 1)], P = trackPoint(G.C, rr.s - 10, K.side * (hw + 2));
    burst(P.x, P.y, terrainSL(G.C, rr.s - 10, K.side * (hw + 2)), 2 + Math.round(rr.cornT * 4), 30 + rr.cornT * 40, '#eef4ff', 0.6);
  }
  // a day course has no light layer unless its rooms tint the light (First Tracks: gold morning sun at the top)
  if (!base.amb && !R.some(q => q.ambRGB)) return base;
  const s = G.run.rider.s; let k = 0; while (k + 1 < R.length && s >= R[k + 1].s0) k++;
  const cur = R[k], prev = k ? R[k - 1] : cur, white = [255, 255, 255];
  const A = cur.ambRGB || base.amb || white, B = prev.ambRGB || base.amb || white, t = clamp((s - cur.s0) / 400, 0, 1);
  Object.assign(_rtod, base);
  _rtod.amb = [0, 1, 2].map(j => Math.round(B[j] + (A[j] - B[j]) * t));
  _rtod.lights = base.lights || R.some(q => q.light) || !!(G.W && G.W.lights);
  _rtod.roomLights = R.some(q => q.light) || !!(G.W && G.W.lights); _rtod.baseLights = !!base.lights;
  return _rtod;
}
const _rglow = {};
function roomGlow(c) {
  if (_rglow[c]) return _rglow[c];
  const cv = makeCanvas(64, 64), x = cv.getContext('2d', { willReadFrequently: true }), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32), [R, G, B] = hexRGB(c);
  gr.addColorStop(0, `rgba(${R},${G},${B},1)`); gr.addColorStop(0.5, `rgba(${R},${G},${B},.45)`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return (_rglow[c] = cv);
}
// ---------- light sources ----------
// Models that give off light (37_room_models.js plus a few props): the colour, the lamp's height (where the
// bloom sits), the pool's size and strength. world add() registers one per placed piece in W.lights.
const LIGHT_SRC = {
  lamppost: { c: '#ffc070', dz: 20, sz: 1, a: 0.85 }, lamppost_w: { c: '#e8f0ff', dz: 20, sz: 1, a: 0.85 },
  lamppost_s: { c: '#ffbc84', dz: 20, sz: 1.1, a: 0.9 }, lanternpost: { c: '#ffa83a', dz: 22, sz: 0.7, a: 0.8 },
  floodmast: { c: '#f4f8ff', dz: 42, sz: 1.9, a: 1 },
  neon_m: { c: '#ff50c8', dz: 16, sz: 0.9, a: 0.8, buzz: 1 }, neon_c: { c: '#50e0ff', dz: 16, sz: 0.9, a: 0.8, buzz: 1 },
  neon_v: { c: '#a070ff', dz: 16, sz: 0.9, a: 0.85, buzz: 1 }, neon_a: { c: '#ffb050', dz: 16, sz: 0.9, a: 0.8, buzz: 1 },
  beacon_r: { c: '#ff4030', dz: 16, sz: 0.55, a: 0.8, blink: 1 }, beacon_t: { c: '#30f0d0', dz: 16, sz: 0.6, a: 0.8 },
  seracglow: { c: '#50d8ff', dz: 10, sz: 0.75, a: 0.6 },
  prop_lifttower: { c: '#ffc070', dz: 30, sz: 0.8, a: 0.6, night: 1 },
  prop_sawmill: { c: '#ffc08c', dz: 8, sz: 1.5, a: 0.55, night: 1 },
  prop_bleachers: { c: '#f0f0ff', dz: 14, sz: 1.2, a: 0.5, night: 1 },
  prop_cavearch: { c: '#30f0c8', dz: 6, sz: 1.3, a: 0.7, night: 1 },
  prop_stilthouse: { c: '#ffc070', dz: 6, sz: 1.2, a: 0.6, night: 1 },
  prop_hgsheave: { c: '#ff6050', dz: 58, sz: 0.9, a: 0.55, night: 1 }, prop_hgcollar: { c: '#ffd070', dz: 6, sz: 1.1, a: 0.7, night: 1 },
  prop_windhouse: { c: '#ffc060', dz: 10, sz: 1.2, a: 0.6, night: 1 }, prop_cartpier: { c: '#ffb040', dz: 16, sz: 0.6, a: 0.6, night: 1 },
  prop_millshed: { c: '#ffc090', dz: 6, sz: 0.8, a: 0.3, night: 1 }, prop_millbarn: { c: '#ffbc84', dz: 8, sz: 1.1, a: 0.3, night: 1 },
  mine_portal: { c: '#ffb030', dz: 12, sz: 0.9, a: 0.75, night: 1 }, headframe: { c: '#ffc060', dz: 30, sz: 1.4, a: 0.7, night: 1 }, orebin: { c: '#ffc060', dz: 24, sz: 1, a: 0.65, night: 1 },
};
// from the world's add(): a light where a light-giving model was placed. Props marked night only light up on night courses
function roomLightAdd(W, md, x, y, z) {
  const L = md && LIGHT_SRC[md.name]; if (!L) return;
  if (L.night && W.C.def.tod !== 'night') return;
  (W.lights || (W.lights = [])).push({ x, y, z, L, ph: (x * 0.013 + y * 0.007) % 6.28 });
}
// a light's strength this frame: neon buzzes, beacons blink
const lightK = (q) => q.L.blink ? (Math.sin(V.frame * 0.09 + q.ph) > -0.2 ? 1 : 0.25) : q.L.buzz ? (hashf(V.frame >> 2, q.ph * 100 | 0, 5) < 0.03 ? 0.4 : 1) : 1;
// pools on the snow (into the light layer, before it multiplies the frame)
function sourceLights(lx, G, r) {
  const Ls = G.W.lights; if (!Ls) return;
  const W = V.W, H = V.H;
  for (const q of Ls) {
    if (Math.abs(q.x - r.x) + Math.abs(q.y - r.y) > 1100) continue;
    const px = scrX(q.x, q.y), py = scrY(q.x, q.y) - zLift(q.z), sz = q.L.sz;
    if (px < -260 || px > W + 260 || py < -200 || py > H + 200) continue;
    lx.globalAlpha = q.L.a * lightK(q) * LGAIN; lx.drawImage(roomGlow(q.L.c), px - 120 * sz, py - 80 * sz, 240 * sz, 160 * sz);
  }
  lx.globalAlpha = 1;
}
// after the light layer: the lamps themselves glow (additive), so you see where the light comes from
function roomBloom(ctx, G, r) {
  const Ls = G.W.lights; if (!Ls) return;
  const W = V.W, H = V.H;
  ctx.globalCompositeOperation = 'lighter';
  for (const q of Ls) {
    if (Math.abs(q.x - r.x) + Math.abs(q.y - r.y) > 1100) continue;
    const px = scrX(q.x, q.y), py = scrY(q.x, q.y) - zLift(q.z + q.L.dz), s = 14 + 16 * q.L.sz;
    if (px < -60 || px > W + 60 || py < -60 || py > H + 60) continue;
    ctx.globalAlpha = 0.55 * lightK(q) * LGAIN; ctx.drawImage(roomGlow(q.L.c), px - s, py - s * 0.7, s * 2, s * 1.4);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// coloured pools along the room's piste (replaces the white floodlights where a course has room lights)
function roomLights(lx, G, r) {
  sourceLights(lx, G, r);
  const C = G.C, W = V.W, H = V.H;
  for (let s = Math.floor((r.s - 400) / 130) * 130; s < r.s + 900; s += 130) {
    if (s < 0 || s > C.len) continue;
    const R = roomAt(C, s); if (!R || !R.light) continue;
    const step = R.lightStep || 260; if (Math.round(s / 130) % Math.round(step / 130)) continue;
    const hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
    for (const fr of R.lightLats || [-0.7, 0.7]) {
      const lat = fr * hw, Pt = trackPoint(C, s, lat), px = scrX(Pt.x, Pt.y), py = scrY(Pt.x, Pt.y) - zLift(terrainSL(C, s, lat));
      if (px < -150 || px > W + 150 || py < -150 || py > H + 150) continue;
      const c = R.lightByLane ? R.light[(R.lightLats || [-0.7, 0.7]).indexOf(fr)] : Array.isArray(R.light) ? R.light[(Math.round(s / step) + (fr > 0 ? 1 : 0)) % R.light.length] : R.light, sz = R.lightSize || 1;
      lx.globalAlpha = (R.lightA || 0.8) * LGAIN; lx.drawImage(roomGlow(c), px - 110 * sz, py - 70 * sz, 220 * sz, 140 * sz);
    }
  }
}

// ---------- room props ----------
// Glass wings as props, so they sit with the features they frame:
//   Pwings[@lat][:gap]     a small pair either side of lat (Glasswing's Crest Leap)
//   Pwingsbig[@lat][:gap]  the giant pair (Wingspan, either side of the K4)
//   Pwingwall[@lat][:side] one giant wing standing behind a quarter-pipe wall's lip, facing the run
//                          (write it with the Q: `Q320l Pwingwall@-150:-1`; the wall is what you ride)
Object.assign(PROPS, {
  wingpair: {
    name: 'Glass wings', what: 'two leaning fins of clear ice either side of the line',
    role: ['landmark'], size: [34, 30, 34], token: 'Pwings[@lat][:gap]', opts: { gap: 156 },
    pieces(o) { const g = ((o && o.gap) || 156) / 2; return [
      { m: prM('wing'), ds: 0, dl: -g, rot: 0, col: 6, sort: 'up' },
      { m: prM('wing'), ds: -10, dl: g, rot: Math.PI, col: 6, sort: 'up' }]; },
  },
  wingpairbig: {
    name: 'Giant glass wings', what: 'the giant pair of ice fins that frame the finale',
    role: ['landmark'], size: [60, 46, 48], token: 'Pwingsbig[@lat][:gap]', opts: { gap: 264 },
    pieces(o) { const g = ((o && o.gap) || 264) / 2; return [
      { m: prM('wingbig'), ds: 0, dl: -g, rot: 0, col: 10, sort: 'up' },
      { m: prM('wingbig'), ds: -20, dl: g, rot: Math.PI, col: 10, sort: 'up' }]; },
  },
  wingwall: {
    name: 'Wing wall', what: 'a giant glass wing behind a quarter-pipe lip: the wall you wallride',
    role: ['landmark'], size: [60, 46, 48], token: 'Pwingwall[@lat][:side]', opts: { side: 1 },
    pieces(o) { const sd = (o && o.side) < 0 ? -1 : 1; return [{ m: prM('wingbig'), ds: 0, dl: 0, rot: sd < 0 ? 0 : Math.PI, col: 10, sort: 'up' }]; },
  },
});
Object.assign(PROP_TOK, { wings: ['wingpair', 'gap'], wingsbig: ['wingpairbig', 'gap'], wingwall: ['wingwall', 'side'] });

// ---------- grown village ----------
// room option village: { ds0, ds1, seed, cores: [[ds, lat]..], streets: [[lat, w]..], roof: { ds0, ds1, lat } }
// A port of tools/mockup/villagegrow.py (the approved spec, identity/village_readable.png): a village built over
// time by different people. 1. old cores. 2. streets grown by walkers (momentum and noise, pulled through the
// cores, branching, merging on contact); the first street is the main street, kept gentle enough to ride at
// speed (turns at most 0.28 rad off the fall line). 3. houses in eras: old stone round the cores, then builders who each take a stretch of frontage in their
// own style, then back-lot infill. 4. the rooftop line: one builder's wobbly row of flat roofs, ridden as rails
// at roof height, plank bridges where it crosses a street, broken once by a gap you jump.
// Built in buildCourse (villagePlan: its rails join F.rail), dressed in roomDress, streets painted in roomPaint.
const VIL_ROOF_Z = 17;
function roomPlan(C) {
  const R = roomsOf(C); if (!R) return;
  for (const RM of R) if (RM.village) C.vil = villageGrow(C, RM);
  roomWings(C, R);
  logYardPlan(C, R); // fallen logs lying in the run (47_logyard.js)
  // ore track: the room's rails are drawn as mine track (sleepers and two steel rails), not as a bar
  for (const RM of R) if (RM.oreTrack) for (const q of C.F.rail) if (q.s >= RM.s0 && q.s < RM.s1) { q.bar = false; q.ore = true; }
}

// ---------- glass wing ramps ----------
// room options: wingRamps: [{ ds, lat }] free-standing glass wings in the run, kickers set at an angle so you ride
// up the face on a diagonal and launch off it toward the middle (a slalom, left, right, left); wingLaunch: true
// turns the room's mega air (K4) into the giant pair of wings, the course's final launch.
KICK[5] = { L: 40, W: 72, H: 22, pop: 0.32, name: 'glass wing' };      // blade on its left end (a wing on the left of the run)
KICK[6] = KICK[5];                                                     // blade on its right end
KICK[7] = { L: 92, W: 96, H: 32, pop: 0.72, name: 'wing launch' };    // the giant pair
const WING_YAW = 0.45;
function roomWings(C, R) {
  let any = false;
  for (const RM of R) {
    for (const w of RM.wingRamps || []) {
      const s = RM.s0 + w.ds, size = w.lat < 0 ? 5 : 6, i = clamp(Math.round(s / STEP), 0, C.n - 1), P = trackPoint(C, s, w.lat);
      const k = { s, size, lat: w.lat, wing: true };
      k.a = C.a[i] - Math.sign(w.lat) * WING_YAW; k.cs = Math.cos(k.a); k.sn = Math.sin(k.a); k.x = P.x; k.y = P.y; k.k = KICK[size];
      // centre the ramp on its anchor: it starts half its width back along the run
      k.x -= k.cs * k.k.L * 0.4; k.y -= k.sn * k.k.L * 0.4;
      k.z0 = terrainSL(C, s, w.lat);
      C.F.kick.push(k); any = true;
    }
    if (RM.wingLaunch) for (const k of C.F.kick) if (k.size === 4 && k.s >= RM.s0 && k.s < RM.s1) { k.size = 7; k.k = KICK[7]; k.wing = true; any = true; }
  }
  if (!any) return;
  C.F.kick.sort((p, q) => p.s - q.s);
  for (const z of [5, 6, 7]) if (!_kickers[z]) {
    const m = vWingRamp(KICK[z], z === 5 ? -1 : z === 6 ? 1 : 2, z === 7 ? 46 : 40).toModel({ grain: 0.03 });
    m.name = 'kick' + z; m.Nang = 64; m.outline = 'soft'; _kickers[z] = m;
  }
}
function villageGrow(C, RM) {
  const V = RM.village, S0 = RM.s0 + V.ds0, S1 = RM.s0 + V.ds1;
  const hwAt = (s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  const HW = hwAt((S0 + S1) / 2) - 18;
  const rnd = mulberry32(V.seed || 11);
  const U = (a, b) => a + (b - a) * rnd(), gauss = (sd) => sd * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());
  const pick = (a) => a[(rnd() * a.length) | 0], randint = (a, b) => a + ((rnd() * (b - a + 1)) | 0);
  const cores = V.cores.map(([ds, l]) => [S0 + ds, l]);
  const paths = [];
  // distance from (s, lat) to the nearest street's edge: [d, path, heading]
  const nearPath = (s, lat, skip) => {
    let bd = 1e9, bp = -1, ba = 0;
    for (let pi = 0; pi < paths.length; pi++) {
      if (pi === skip) continue;
      const P = paths[pi].pts, hw = paths[pi].w / 2;
      for (let k = 0; k < P.length - 1; k++) {
        const a0 = P[k][0], b0 = P[k][1], a1 = P[k + 1][0], b1 = P[k + 1][1];
        if ((a0 < s - 40 && a1 < s - 40) || (a0 > s + 40 && a1 > s + 40)) continue;
        const ds = a1 - a0, dl = b1 - b0, L2 = ds * ds + dl * dl || 1, t = clamp(((s - a0) * ds + (lat - b0) * dl) / L2, 0, 1);
        const d = Math.hypot(s - (a0 + t * ds), lat - (b0 + t * dl)) - hw;
        if (d < bd) { bd = d; bp = pi; ba = Math.atan2(dl, ds); }
      }
    }
    return [bd, bp, ba];
  };
  // ---- streets ----
  const walkers = V.streets.map(([l, w], k) => ({ s: S0, lat: l, a: U(-0.15, 0.15), w, main: k === 0 }));
  while (walkers.length && paths.length < 14) {
    const wk = walkers.shift(), me = paths.length, amax = wk.main ? 0.28 : 0.95;
    paths.push({ pts: [[wk.s, wk.lat]], w: wk.w, main: wk.main });
    let s = wk.s, lat = wk.lat, a = wk.a, n = 0;
    while (s < S1) {
      let cs = 0, cl = 0, best = 1e9;
      for (const c of cores) if (c[0] > s) { const k = Math.abs(c[0] - s) + Math.abs(c[1] - lat) * 0.5; if (k < best) { best = k; cs = c[0]; cl = c[1]; } }
      const pull = best < 1e9 && cs - s < 320 ? 0.25 * Math.atan2(cl - lat, cs - s) - 0.25 * a : 0;
      a += gauss(wk.main ? 0.05 : 0.07) + pull * 0.3 - (Math.abs(lat) > HW - 70 ? 0.0009 * lat : 0);
      if (wk.main) a -= 0.002 * (lat - (V.mainLat || 0)) * 0.1; // the main street wanders but comes back
      a = clamp(a, -amax, amax);
      s += 10 * Math.cos(a); lat = clamp(lat + 10 * Math.sin(a), -HW + 12 + wk.w / 2, HW - 12 - wk.w / 2); n++;
      paths[me].pts.push([s, lat]);
      if (n > 18 && !wk.main) { const [d, pi] = nearPath(s, lat, me); if (d < 2 && pi >= 0 && pi < me) { paths[me].into = pi; break; } } // merged into an older street
      if (n > 8 && rnd() < 0.022 && walkers.length + paths.length < 14) walkers.push({ s, lat, a: a + pick([-1, 1]) * U(0.55, 0.9), w: pick([24, 28, 32]) });
    }
  }
  // ---- buildings ----
  const placed = [], objs = [];
  // keep the setpieces standing in the span (the stilt house, kickers) clear of houses
  for (const p of C.F.prop) if (p.s > S0 - 80 && p.s < S1 + 80) placed.push([p.s, p.lat, 46]);
  for (const k of C.F.kick) if (k.s > S0 - 120 && k.s < S1 + 40) placed.push([k.s + 40, k.lat, 40]);
  const free = (s, lat, r, gap) => {
    if (Math.abs(lat) > HW - r - 4 || s < S0 + 40 || s > S1 - 30) return false;
    for (const q of placed) if (Math.abs(q[0] - s) < q[2] + r + gap && Math.hypot(q[0] - s, q[1] - lat) < q[2] + r + gap) return false;
    return true;
  };
  const put = (m, s, lat, r, rot, o) => { placed.push([s, lat, r]); objs.push(Object.assign({ m, s, lat, rot }, o)); };
  const OLD = [['vh_stone', 14], ['vh_stone2', 11], ['vh_chapel', 18]];
  const BUILDERS = [
    { ms: [['vh_chalet', 13], ['vh_chalet2', 15]], set: 4, gap: [2, 6], turn: 0, jit: 0.05 },          // the chalet boom, tidy rows
    { ms: [['cottage_snow', 12], ['cottage_blue', 10]], set: 7, gap: [4, 12], turn: 0.3, jit: 0.18 },   // cottages, gable ends turned
    { ms: [['vh_barn', 15], ['woodpile', 7], ['icehut', 6]], set: 10, gap: [6, 18], turn: 0.5, jit: 0.3 }, // farm folk
    { ms: [['vh_modern', 12], ['vh_modern2', 10]], set: 3, gap: [1, 4], turn: 0, jit: 0.02 },          // newer builds
  ];
  // the rooftop line first: one builder's row of flat roofs, a wobbly line of its own
  const chain = [];
  { let s = S0 + V.roof.ds0, lat = V.roof.lat, a = 0.1;
    put('vh_roofkick', s - 40, lat, 12, a);
    while (s < S0 + V.roof.ds1) {
      const L = pick([44, 44, 36]);
      a += gauss(0.1) - 0.004 * (lat - V.roof.lat); a = clamp(a, -0.5, 0.5);
      const [dp] = nearPath(s, lat);
      if (dp > 8 && free(s, lat, 16, 0)) { const rot = a + gauss(0.06); put(L === 44 ? 'vh_roof' : 'vh_roof2', s, lat, 16, rot); chain.push([s, lat, L, rot]); }
      const d = L / 2 + pick([8, 14, 22, 30]) + 22;
      s += d * Math.cos(a); lat += d * Math.sin(a);
    }
  }
  // the finale: the last roof kicks up and throws you clear, so its landing (on along the line's heading) stays open
  if (chain.length > 1) { const p = chain[chain.length - 1], q = chain[chain.length - 2], a = Math.atan2(p[1] - q[1], p[0] - q[0]);
    for (let d = 50; d < 300; d += 25) placed.push([p[0] + d * Math.cos(a), p[1] + d * Math.sin(a), 22]); }
  // era 1: old houses round the cores, packed, facing whatever street is nearest
  for (const [cs, cl] of cores) {
    put('parkflag', cs, cl, 3, 0);
    for (let k = 0; k < 70; k++) {
      const r_ = U(18, 120), th = U(0, TAU), s = cs + r_ * Math.cos(th), lat = cl + r_ * Math.sin(th) * 0.8;
      const [m, rad] = pick(OLD), [d, , ang] = nearPath(s, lat);
      if (d < rad * 0.7 || d > 45) continue;
      if (free(s, lat, rad, 1)) put(m, s, lat, rad, ang + Math.PI / 2 + gauss(0.07));
    }
  }
  // era 2: builders take stretches of street frontage
  for (const p of paths) {
    const P = p.pts; let k = 0;
    while (k < P.length - 1) {
      const B = pick(BUILDERS), run = randint(8, 22), side = pick([-1, 1, 0]);
      for (let j = k; j < Math.min(P.length - 1, k + run); j++) {
        const [s0, l0] = P[j], [s1, l1] = P[j + 1], ang = Math.atan2(l1 - l0, s1 - s0);
        for (const sd of side === 0 ? [-1, 1] : [side]) {
          if (rnd() < 0.2) continue;
          const [m, rad] = pick(B.ms), off = p.w / 2 + B.set + rad + U(0, B.gap[1] * 0.3);
          const s = s0 - sd * off * Math.sin(ang), lat = l0 + sd * off * Math.cos(ang);
          if (nearPath(s, lat)[0] < rad * 0.75) continue;
          const rot = ang + Math.PI / 2 + (rnd() < B.turn ? Math.PI / 2 : 0) + gauss(B.jit);
          if (free(s, lat, rad, U(B.gap[0], B.gap[1]))) put(m, s, lat, rad, rot);
        }
      }
      k += run;
    }
  }
  // era 3: back-lot infill (sheds, huts, woodpiles, a few trees and snowmen in the yards)
  for (let k = 0; k < 1600; k++) {
    const s = U(S0, S1), lat = U(-HW, HW), [d, , ang] = nearPath(s, lat);
    if (d < 12 || d > 95) continue;
    const [m, rad] = pick([['icehut', 6], ['woodpile', 7], ['snowspruce1', 6], ['snowspruce2', 7], ['vh_modern2', 10], ['cottage_blue', 10], ['snowman', 3]]);
    if (free(s, lat, rad, 2)) put(m, s, lat, rad, ang + Math.PI / 2 + gauss(0.5));
  }
  // trail signs where the branches start
  for (const p of paths.slice(V.streets.length)) { const [s0, l0] = p.pts[0];
    for (const [s, lat] of [[s0 + 8, l0 + p.w / 2 + 16], [s0 + 8, l0 - p.w / 2 - 16]]) if (nearPath(s, lat)[0] > 4 && free(s, lat, 2, 0)) { put('prop_trailsign', s, lat, 2, 0); break; } }
  // ---- the rooftop line as rails: split where the gap to the next roof is wide (a jump), planks elsewhere ----
  const runs = [[chain[0]]];
  for (let k = 1; k < chain.length; k++) {
    const p = chain[k - 1], q = chain[k], gap = Math.hypot(q[0] - p[0], q[1] - p[1]) - (p[2] + q[2]) / 2;
    // a wide street crossing, roughly straight ahead, after a run of at least three roofs: a gap you jump
    const ds = q[0] - p[0], dl = q[1] - p[1];
    if (gap > (V.roof.jump || 60) && gap < 170 && Math.abs(dl) < ds * 0.3 && runs[runs.length - 1].length >= 3) { runs.push([q]); continue; }
    // otherwise plank bridges, one every 30 across the gap
    const np = Math.max(1, Math.round(gap / 30)), a = Math.atan2(dl, ds);
    if (gap > 6) for (let k = 0; k < np; k++) { const t = (k + 0.5) / np, e0 = p[2] / 2 / Math.hypot(ds, dl), e1 = 1 - q[2] / 2 / Math.hypot(ds, dl), u = e0 + (e1 - e0) * t;
      objs.push({ m: 'vh_plank', s: p[0] + ds * u, lat: p[1] + dl * u, rot: a, fl: OB_NOCOL, oz0: 14, col: 0 }); }
    runs[runs.length - 1].push(q);
  }
  const rails = [];
  runs.forEach((run, ri) => {
    // the first run starts on the snow at the kicker; later ones start a little high (a lip to drop onto past the gap)
    const s0 = ri === 0 ? run[0][0] - 60 : run[0][0] - run[0][2] / 2 + 2, s1 = run[run.length - 1][0] + run[run.length - 1][2] / 2 - 2;
    const latAt = (s) => { if (s <= run[0][0]) return run[0][1]; for (let k = 1; k < run.length; k++) if (s <= run[k][0]) return lerp(run[k - 1][1], run[k][1], (s - run[k - 1][0]) / (run[k][0] - run[k - 1][0])); return run[run.length - 1][1]; };
    const n = Math.max(2, Math.round((s1 - s0) / 40) + 1), lats = [], hs = [];
    for (let k = 0; k < n; k++) { const s = s0 + (s1 - s0) * k / (n - 1); lats.push(Math.round(latAt(s))); hs.push(k === 0 ? (ri === 0 ? 2 : VIL_ROOF_Z + 4) : VIL_ROOF_Z); }
    if (ri === runs.length - 1 && n > 3) { hs[n - 1] = VIL_ROOF_Z + 7; hs[n - 2] = VIL_ROOF_Z + 1; } // the finale's kink up
    const r = { s: s0, len: Math.round(s1 - s0), lats, hs, lat: lats[0], mat: 'metal', roof: true };
    C.F.rail.push(r); rails.push(r);
  });
  // street index for painting and the bots: segments bucketed by s
  const bk = {};
  for (const p of paths) for (let k = 0; k < p.pts.length - 1; k++) {
    const a = p.pts[k], b = p.pts[k + 1], seg = [a[0], a[1], b[0], b[1], p.w / 2];
    for (let q = Math.floor((Math.min(a[0], b[0]) - 30) / 64); q <= Math.floor((Math.max(a[0], b[0]) + 30) / 64); q++) (bk[q] = bk[q] || []).push(seg);
  }
  return { S0, S1, HW, paths, objs, bk, rails, main: paths[0] };
}
// distance from (s, lat) to the nearest street's edge (negative inside a street)
function villageStreetD(vil, s, lat) {
  let dm = 1e9;
  for (const g of vil.bk[Math.floor(s / 64)] || []) {
    const ds = g[2] - g[0], dl = g[3] - g[1], L2 = ds * ds + dl * dl || 1, t = clamp(((s - g[0]) * ds + (lat - g[1]) * dl) / L2, 0, 1);
    dm = Math.min(dm, Math.hypot(s - g[0] - t * ds, lat - g[1] - t * dl) - g[4]);
  }
  return dm;
}
// the main street's lat at s (the bots' line through the village), or null outside it
function villageMainLat(vil, s) {
  const P = vil.main.pts; if (s < P[0][0] || s > P[P.length - 1][0]) return null;
  let lo = 0, hi = P.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][0] <= s) lo = m; else hi = m; }
  return lerp(P[lo][1], P[hi][1], (s - P[lo][0]) / ((P[hi][0] - P[lo][0]) || 1));
}
// the bots' hook (botInput): ride the main street, unless a rail line is being taken (that wins after this)
// whichever street it is on (after a fall off the roofs, say), followed into the one it merges with
function roomBotLat(C, r, look, mem, skill) {
  // a cluttered room with kept-clear lanes (botLanes): off the middle one, hold the nearest lane, never cut across
  const RM = roomAt(C, r.s);
  // a room can lay its own line for the bots (botPath(ds, look, rider, skill) -> lat or null, ds from the room's start): doorways
  mem.pathHold = false; // set while a room's botPath steers: it wins over the pro's rail plan (51_bots.js)
  if (RM && RM.botPath) { const l = RM.botPath(r.s - RM.s0, look, r, skill); if (l != null) { mem.pathHold = true; return l; } }
  if (RM && RM.botLanes) { let b = 0; for (const l of RM.botLanes) if (Math.abs(l - r.lat) < Math.abs(b - r.lat)) b = l; return b === 0 ? null : b; }
  const v = C.vil; if (!v || r.s < v.S0 - 700 || r.s > v.S1) return null;
  if (r.s < v.S0) { mem.vp = 0; return villageMainLat(v, v.S0 + 1); }
  let p = mem.vp != null ? v.paths[mem.vp] : null;
  const latOf = (P, s) => villageMainLat({ main: P }, s);
  if (!p || latOf(p, r.s) == null || Math.abs(latOf(p, r.s) - r.lat) > p.w / 2 + 40) {
    let bd = 1e9, bk = -1; for (let k = 0; k < v.paths.length; k++) { const l = latOf(v.paths[k], r.s); if (l != null && Math.abs(l - r.lat) - v.paths[k].w / 2 < bd) { bd = Math.abs(l - r.lat) - v.paths[k].w / 2; bk = k; } }
    // not in any street (put back in a back lot after a crash): hold the line until one comes alongside
    if (bk < 0 || bd > 30) { mem.vp = null; return r.lat; }
    mem.vp = bk; p = v.paths[bk];
  }
  const sl = clamp(r.s + look, v.S0 + 1, v.S1 - 1);
  let l = latOf(p, sl);
  if (l == null) { const q = v.paths[p.into != null ? p.into : 0]; l = latOf(q, sl); if (r.s > p.pts[p.pts.length - 1][0] - 10) mem.vp = p.into != null ? p.into : 0; }
  return l != null ? l : villageMainLat(v, sl);
}
function villageDress(C, add, mi, at) {
  for (const o of C.vil.objs) {
    const P = at(clamp(o.s, 0, C.len), o.lat);
    add(mi(o.m), P.x, P.y, P.a + (o.rot || 0), o.fl || 0, o.col, undefined, o.oz0 || 0);
  }
}
