// ==== 48_mountain_models3_lift.js ====
// Pocket Peak's gondola line over the run (docs/courses/mountain/, phase 5), from the lift models in
// 48_mountain_models2_lift.js (mt_pylon, mt_gondola_a|b) and one new piece:
//   mt_cable          a length of haul rope, 40 along x, hung at MTL_Z. 40 x 2 x 1, no collision
// mtLiftLine lays the whole line as room objs: a pylon each side of the run, the two ropes out past both to a desktop
// window's edge, and cabins hanging still on them. Scenery only: it is not a PROPS lift, so nothing moves and the sim
// never sees it (a moving line would have to be a scripted prop, which changes the course script).
const MTL_Z = 45, MTL_ROPE = 14.5; // rope height on the pylon, and its offset along the run from the pylon's middle
def('mt_cable', { N: 32, col: 0 }, () => {
  const v = new Vox(40, 2, 1);
  for (let x = 0; x < 40; x++) for (let y = 0; y < 2; y++) v.set(x, y, 0, x % 9 === 0 ? 0x4a4e58 : y ? 0x30323c : 0x22242c);
  return v;
});
// ds: where it crosses; L: the pylons' lat (+-L); reach: how far out the ropes run; cabins [[side of the pylon -1|1, lat, 'a'|'b']]
function mtLiftLine(ds, L, reach, cabins) {
  const out = [];
  for (const sd of [-1, 1]) out.push({ m: 'mt_pylon', ds, lat: sd * L, rot: PL_X });
  for (const r of [-1, 1]) for (let l = -reach + 20; l < reach; l += 40) out.push({ m: 'mt_cable', ds: ds + r * MTL_ROPE, lat: l, rot: PL_X, fl: OB_NOCOL, oz0: MTL_Z - 1 });
  for (const [r, lat, k] of cabins) out.push({ m: 'mt_gondola_' + k, ds: ds + r * MTL_ROPE, lat, rot: PL_X + (r > 0 ? 0 : Math.PI), fl: OB_NOCOL, oz0: MTL_Z - 39 });
  return out;
}

// ---------- the gondola that snakes down the mountain ----------
// Matt: in the images the lift lines run diagonally and cross the piste again and again. A lift is straight between its
// towers, the run winds under it, so one line laid in world space through angle towers either side of the run crosses
// it at a slant every leg. mtSkyLifts lays it as world objects (the course's sky hook, 45_world): a top and a bottom
// station, a pylon at each turn and every ~300 between them on open ground (never on the piste, in a hole or in a
// gate's clearing), both ropes sagging between, cabins on both. Height follows the plateaus (each room's cliffAt).
// Trees and rocks under a pylon or a station are taken away.
const MTS_SPAN = 300, MTS_CAB = 210;
// the ground's height under (s, lat): the room's plateau steps
function mtGroundZ(C, s, lat) {
  let room = null; for (const z of C.F.room) if (z.s <= s) room = z;
  const def = room && C.def.rooms[room.name];
  return def && def.cliffAt ? CLIFF_Z[def.cliffAt(s - room.s, lat)] || 0 : 0;
}
function mtSkyLifts(C, W, h, verts) {
  const hwAt = (q) => C.hw[clamp(Math.round(q / STEP), 0, C.n - 1)];
  const where = (x, y) => { const q = locateAny(C, x, y); return q.i < 0 ? null : { s: q.s, lat: q.lat, hw: C.hw[q.i] }; };
  const groundAt = (x, y, s, lat) => { const q = where(x, y); return q ? mtGroundZ(C, q.s, q.lat) : mtGroundZ(C, s, lat); };
  // a foot is fine off the piste, out of holes, and clear of the gates
  const footOk = (x, y) => { const q = where(x, y); if (!q) return true;
    return Math.abs(q.lat) > q.hw + 34 && !holeAt(C, q.s, q.lat) && Math.abs(q.s - C.startS) > 80 && Math.abs(q.s - C.finishS) > 80; };
  // a turn's tower moves out from the run until it stands on open ground
  const V = verts.map(([s, lat]) => { let P = trackPoint(C, s, lat); for (let o = 0; o < 200 && !footOk(P.x, P.y); o += 20) P = trackPoint(C, s, lat + Math.sign(lat) * o); return Object.assign(P, { s, lat }); });
  const sup = []; // supports along the whole line: { x, y, z (rope height), d (distance along the line), m, a }
  let D = 0;
  for (let k = 0; k < V.length - 1; k++) {
    const A = V[k], B = V[k + 1], L = Math.hypot(B.x - A.x, B.y - A.y), a = Math.atan2(B.y - A.y, B.x - A.x);
    A.a = a; A.d = D;
    if (k === 0) sup.push({ x: A.x, y: A.y, d: D, m: 'mt_station', a: a + Math.PI, end: true });
    else { const a0 = V[k - 1].a; sup.push({ x: A.x, y: A.y, d: D, m: 'mt_pylon', a: a0 + angDiff(a, a0) / 2 }); }
    const n = Math.max(1, Math.round(L / MTS_SPAN));
    for (let j = 1; j < n; j++) { // in between: the planned spot, or the nearest open one within 120 along the line
      for (let o = 0; o <= 120; o += 8) {
        const t = [(j * L / n + o), (j * L / n - o)].map(u => u / L).find(t => footOk(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t));
        if (t != null) { sup.push({ x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, d: D + t * L, m: 'mt_pylon', a }); break; }
      }
    }
    D += L;
    if (k === V.length - 2) { B.d = D; sup.push({ x: B.x, y: B.y, d: D, m: 'mt_station', a, end: true }); }
  }
  for (const p of sup) { p.g = groundAt(p.x, p.y, 0, 0); p.z = p.g + (p.end ? 32 : MTL_Z); }
  // the line's point and heading at distance d, and the rope's height there (sagging between supports)
  const pt = (d) => {
    let k = 0; while (k < V.length - 2 && V[k + 1].d < d) k++;
    const A = V[k], B = V[k + 1], t = (d - A.d) / (B.d - A.d);
    return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, a: A.a };
  };
  const ropeZ = (d) => {
    let j = 0; while (j < sup.length - 2 && sup[j + 1].d < d) j++;
    const p = sup[j], q = sup[j + 1], u = clamp((d - p.d) / (q.d - p.d), 0, 1);
    return lerp(p.z, q.z, u) - (q.d - p.d) * 0.03 * 4 * u * (1 - u);
  };
  const { add, mi } = h;
  for (const p of sup) {
    if (p.end) { // the station stands past the line's end, its bullwheel (-x) towards the line
      const out = 26, X = p.x + Math.cos(p.a + Math.PI) * -out, Y = p.y + Math.sin(p.a + Math.PI) * -out;
      p.sx = X; p.sy = Y; add(mi('mt_station'), X, Y, p.a, 0, undefined, p.g);
    } else add(mi('mt_pylon'), p.x, p.y, p.a, 0, undefined, p.g);
  }
  // ropes: 40-long lengths, each at its own height; never closer than 26 to the ground below
  const cab = mi('mt_cable');
  for (let d = sup[0].d + 20; d < D - 10; d += 40) {
    const P = pt(d), nx = -Math.sin(P.a), ny = Math.cos(P.a);
    for (const r of [-1, 1]) {
      const x = P.x + nx * r * MTL_ROPE, y = P.y + ny * r * MTL_ROPE, z = Math.max(ropeZ(d), groundAt(x, y, 0, 0) + 26);
      add(cab, x, y, P.a, OB_NOCOL, 0, z - 1, 0, true);
    }
  }
  // cabins, both ropes, never on a tower or in a station
  let n = 0;
  for (let d = sup[0].d + 70; d < D - 70; d += MTS_CAB) for (const r of [-1, 1]) {
    const dd = d + (r > 0 ? MTS_CAB / 2 : 0); if (dd > D - 70 || sup.some(p => Math.abs(p.d - dd) < 20)) continue;
    const P = pt(dd), nx = -Math.sin(P.a), ny = Math.cos(P.a), x = P.x + nx * r * MTL_ROPE, y = P.y + ny * r * MTL_ROPE;
    const z = Math.max(ropeZ(dd), groundAt(x, y, 0, 0) + 26);
    add(mi('mt_gondola_' + (n++ % 3 ? 'a' : 'b')), x, y, P.a + (r > 0 ? 0 : Math.PI), OB_NOCOL, 0, z - 39, 0, true);
  }
  // clear the ground under the towers and stations
  for (let i = 0; i < W.ox.length; i++) {
    if (!/^(snow(spruce|rock|pine)|mt_tent|fan|lantern|lstring)/.test(W.om[i])) continue;
    if (sup.some(p => p.end ? Math.hypot(W.ox[i] - p.sx, W.oy[i] - p.sy) < 46 : Math.hypot(W.ox[i] - p.x, W.oy[i] - p.y) < 22)) W.ofl[i] |= OB_GONE;
  }
}
