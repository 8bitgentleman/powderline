// ==== 48_mountain_models3_lift.js ====
// Pocket Peak's gondola line over the run (docs/courses/mountain/, phase 5), from the lift models in
// 48_mountain_models2_lift.js (mt_pylon, mt_gondola_a|b) and one new piece:
//   mt_cable          a length of haul rope, 40 along x, hung at MTL_Z. 40 x 2 x 1, no collision
//   mt_chair          an open four-seat chair for the canyon chairlift, rope along x at z 31. 16 x 26 x 32, no collision
// mtLiftLine lays the whole line as room objs: a pylon each side of the run, the two ropes out past both to a desktop
// window's edge, and cabins hanging still on them. Scenery only: it is not a PROPS lift, so nothing moves and the sim
// never sees it (a moving line would have to be a scripted prop, which changes the course script).
const MTL_Z = 45, MTL_ROPE = 14.5; // rope height on the pylon, and its offset along the run from the pylon's middle
def('mt_cable', { N: 32, col: 0 }, () => {
  const v = new Vox(40, 2, 1);
  for (let x = 0; x < 40; x++) for (let y = 0; y < 2; y++) v.set(x, y, 0, x % 9 === 0 ? 0x4a4e58 : y ? 0x30323c : 0x22242c);
  return v;
});
// an open chair for the canyon chairlift: grip on the rope at the top (rope along x at z 31), a hanger down to a
// four-seat bench across y, its back uphill (+x), a footrest bar and a safety bar. 16 x 26 x 32, no collision
def('mt_chair', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(16, 26, 32), seat = MT.cyan, seatD = shadeCol(MT.cyan, 0.78);
  v.box(6, 11, 29, 10, 15, 32, MT.ink); v.box(7, 12, 27, 9, 14, 29, MT.stone[1]);             // grip
  v.box(7, 12, 12, 9, 14, 27, MT.stone[2]); v.box(7, 2, 24, 9, 24, 26, MT.stone[1]);          // hanger, top bar
  for (const y of [2, 23]) v.box(7, y, 9, 9, y + 1, 24, MT.stone[1]);                          // side arms
  v.box(3, 2, 8, 12, 24, 10, (x, y) => y % 6 === 0 ? seatD : seat);                            // seat
  v.box(11, 2, 10, 13, 24, 19, (x, y, z) => z === 18 ? MT.snow : y % 6 === 0 ? seatD : seat);  // back, snow on top
  v.box(1, 3, 3, 2, 23, 4, MT.lemon); for (const y of [4, 21]) v.box(2, y, 3, 4, y + 1, 9, MT.stone[1]); // footrest
  v.box(2, 3, 16, 3, 23, 17, MT.lemon);                                                        // safety bar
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

// ---------- the lifts over the mountain ----------
// (Pocket Peak now lays three straight lifts with mtSkyLifts, two stations each: MT_LIFTS in 48_mountain_run.js)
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
  const t = def && def.cliffAt ? def.cliffAt(s - room.s, lat) : 0;
  return t ? dUnlift(dLift(terrainSL(C, s, lat)) + t * MT_CRAG_H) : 0;
}
// the top of a gorge wall under (s, lat) (the whole band 61_depth draws, ~220 thick from its face, tapering at its
// ends), or 0: a tower may stand up there, and a rope must pass over it
function mtGorgeTop(C, s, lat) {
  let z = 0;
  for (const q of C.F.gorge) {
    if (s < q.s0 - 10 || s > q.s1 + 10 || Math.sign(lat) !== q.side) continue;
    const e = Math.abs(lat) - gorgeLine(C, q, s); if (e < -10 || e > 250) continue;
    const g = gorgeZ0(C, q); // the top is gorgeLift up the screen from the ground (61_depth.js)
    z = Math.max(z, dUnlift(dLift(g) + gorgeLift(C, q, clamp(s, q.s0, q.s1), g) + 2));
  }
  return z;
}
// Towers and stations may stand up on a gorge wall's top (the village hub does); those, and every rope and cabin, carry
// OB_SKY so they draw after the rock walls (61_depth sorts a wall piece by its front foot and would paint over them).
// Stalls, screens, lodges and the like stand clear of the ropes: off the piste, anything reaching into the cabins' swing
// is taken out of the lane; crags, chalets, lodges and screens near the line count as obstacles, so the rope climbs them.
// o: { car: 'gondola' (default) | 'chair' }. The rope keeps clear of everything under it: wherever the ground, a gorge
// wall or a tor comes within a cabin's height of the rope, another tower goes in on top of it
function mtSkyLifts(C, W, h, verts, o = {}) {
  const chair = o.car === 'chair', HANG = chair ? 31 : 39;
  const hwAt = (q) => C.hw[clamp(Math.round(q / STEP), 0, C.n - 1)];
  // where (x, y) is in run terms; far off the run (past locateAny's reach) the nearest centreline point, so the plateaus
  // out there still count
  const where = (x, y) => {
    const q = locateAny(C, x, y); if (q.i >= 0) return { s: q.s, lat: q.lat, hw: C.hw[q.i] };
    let b = -1, bd = Infinity; for (let i = 0; i < C.n; i += 2) { const d = (x - C.x[i]) ** 2 + (y - C.y[i]) ** 2; if (d < bd) { bd = d; b = i; } }
    if (b < 0) return null; const a = C.a[b], dx = x - C.x[b], dy = y - C.y[b];
    return { s: b * STEP + dx * Math.cos(a) + dy * Math.sin(a), lat: -dx * Math.sin(a) + dy * Math.cos(a), hw: C.hw[b] };
  };
  const groundAt = (x, y, s, lat) => { const q = where(x, y); return q ? mtGroundZ(C, q.s, q.lat) : mtGroundZ(C, s, lat); };
  // a foot is fine off the piste, out of holes (a gorge wall's top, and the slope behind it, are ground), and clear of the gates
  const footOk = (x, y) => { const q = where(x, y); if (!q) return true;
    return Math.abs(q.lat) > q.hw + 34 && (!holeAt(C, q.s, q.lat) || C.F.gorge.includes(holeAt(C, q.s, q.lat))) && Math.abs(q.s - C.startS) > 80 && Math.abs(q.s - C.finishS) > 80; };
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
  // the crags (a cliff's rocks) near the line: the rope climbs over them, they are never cut away
  const cx0 = V[0].x, cy0 = V[0].y, cx1 = V[V.length - 1].x, cy1 = V[V.length - 1].y, cL2 = (cx1 - cx0) ** 2 + (cy1 - cy0) ** 2;
  const crags = [];
  for (let i = 0; i < W.ox.length; i++) {
    if ((W.ofl[i] & OB_GONE) || !/^mt_(crag|chalet|lodge|screen)/.test(W.models[W.om[i]].name)) continue;
    const t = clamp(((W.ox[i] - cx0) * (cx1 - cx0) + (W.oy[i] - cy0) * (cy1 - cy0)) / cL2, 0, 1);
    if (Math.hypot(W.ox[i] - cx0 - (cx1 - cx0) * t, W.oy[i] - cy0 - (cy1 - cy0) * t) < MTL_ROPE + 60) crags.push({ x: W.ox[i], y: W.oy[i], top: dUnlift(dLift(W.oz[i]) + W.models[W.om[i]].h), nm: W.models[W.om[i]].name });
  }
  // what stands under the line: the plateau, and gorge walls, tors and crags on top of it. Remembered per exact spot:
  // the tower passes below probe the same points again and again (only the span that got a tower moves), and the
  // planner was most of Pocket Peak's load time. Tors are placed once, not per probe. Same numbers either way.
  const tors = C.F.tor.map(t => ({ P: trackPoint(C, t.s, t.lat), r: t.r * 0.6 + 8, top: terrainSL(C, t.s, t.lat) + t.h }));
  const obMemo = new Map();
  const obst = (x, y) => {
    const key = x + ',' + y, had = obMemo.get(key); if (had !== undefined) return had;
    const q = where(x, y); if (!q) { const g = groundAt(x, y, 0, 0); obMemo.set(key, g); return g; }
    let z = mtGroundZ(C, q.s, q.lat);
    const gt = mtGorgeTop(C, q.s, q.lat); if (gt) z = Math.max(z, gt);
    for (const t of tors) if (Math.hypot(t.P.x - x, t.P.y - y) < t.r) z = Math.max(z, t.top);
    for (const k of crags) if (Math.hypot(k.x - x, k.y - y) < 30) z = Math.max(z, k.top);
    obMemo.set(key, z); return z;
  };
  // a station stands on the ground, or up on a gorge wall's top (the village above the canyon wall)
  const stationG = (p) => { const q = where(p.x, p.y); return Math.max(groundAt(p.x, p.y, 0, 0), q ? mtGorgeTop(C, q.s, q.lat) : 0); };
  for (const p of sup) { p.g = p.end ? stationG(p) : obst(p.x, p.y); p.z = p.g + (p.end ? 32 : MTL_Z); }
  // a span that comes too close to what is under it gets a tower at its worst point (or the nearest open spot)
  const lineAt = (d) => { let k = 0; while (k < V.length - 2 && V[k + 1].d < d) k++; const A = V[k], B = V[k + 1], t = (d - A.d) / (B.d - A.d); return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, a: A.a }; };
  for (let pass = 0; pass < 80; pass++) {
    let worst = null;
    for (let j = 0; j < sup.length - 1; j++) {
      const p = sup[j], q = sup[j + 1];
      for (let d = p.d + 24; d < q.d - 24; d += 12) {
        if (p.stuck && q.stuck) continue;
        const u = (d - p.d) / (q.d - p.d), rz = lerp(p.z, q.z, u) - (q.d - p.d) * 0.03 * 4 * u * (1 - u);
        // what is under the rope here and a little either side (a cliff's crags stand at its foot as tall as its top)
        let ob = 0; for (const e of [-36, 0, 36]) { const P = lineAt(clamp(d + e, 0, D)); ob = Math.max(ob, obst(P.x, P.y)); }
        const lack = ob + HANG + 6 - rz;
        if (lack > 0 && (!worst || lack > worst.lack)) worst = { lack, d, j };
      }
    }
    if (!worst) break;
    let put = null;
    for (const gap of [140, 90, 50]) for (let o2 = 0; o2 <= 160 && !put; o2 += 8) for (const d of [worst.d + o2, worst.d - o2]) {
      // towers 140 apart, 90 where they must, and a tower may stand 50 off a station (to lift the rope over a cliff edge)
      const g0 = gap < 90 && !sup[worst.j].end ? 90 : gap, g1 = gap < 90 && !sup[worst.j + 1].end ? 90 : gap;
      if (put || d <= sup[worst.j].d + g0 || d >= sup[worst.j + 1].d - g1) continue;
      const P = lineAt(d); if (footOk(P.x, P.y)) { put = { x: P.x, y: P.y, d, m: 'mt_pylon', a: P.a }; break; }
    }
    // nowhere to stand: raise a tower at the span's end instead (a taller tower), never a station; give up past 120
    if (!put) { const p = sup[worst.j], q = sup[worst.j + 1], u = (worst.d - p.d) / (q.d - p.d);
      // the lower tower if it can do it alone (weighted by how near the worst point it stands), else both towers together
      const lo = p.end ? q : q.end ? p : p.z < q.z ? p : q, w = Math.max(0.2, lo === p ? 1 - u : u), up = worst.lack / w + 4;
      if (!lo.end && (lo.tall || 0) + up <= 120) { lo.z += up; lo.tall = (lo.tall || 0) + up; continue; }
      const both = [p, q].filter(e => !e.end), up2 = worst.lack + 4;
      if (both.length === 2 && both.every(e => (e.tall || 0) + up2 <= 120)) { for (const e of both) { e.z += up2; e.tall = (e.tall || 0) + up2; } continue; }
      p.stuck = q.stuck = true; if (typeof process !== 'undefined' && process.env.PL_LIFTDBG) { const P = lineAt(worst.d), Q = where(P.x, P.y); const near = W.ox.map((x, i) => i).filter(i => !(W.ofl[i] & OB_GONE) && Math.hypot(W.ox[i] - P.x, W.oy[i] - P.y) < 60 && W.oz[i] + W.models[W.om[i]].h > 60).map(i => ({ nm: W.models[W.om[i]].name, top: W.oz[i] + W.models[W.om[i]].h })).map(k => k.nm + ':' + (k.top | 0)).join(','); console.log('lift stuck', near, Math.round(p.d), Math.round(q.d), worst.lack | 0, 'at', Q && Math.round(Q.s), Q && Math.round(Q.lat), 'rz', (p.z | 0) + '/' + (q.z | 0), 'tall', (p.tall | 0) + '/' + (q.tall | 0)); }
      continue; }
    put.g = obst(put.x, put.y); put.z = put.g + MTL_Z; sup.splice(worst.j + 1, 0, put);
  }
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
      p.sx = X; p.sy = Y; add(mi('mt_station'), X, Y, p.a, p.g > groundAt(X, Y, 0, 0) + 1 ? OB_SKY : 0, undefined, p.g, 0, true); // (true: a gorge top counts as a hole to add())
    } else { // a tower stands on the highest ground under it; a raised one stands on a plinth of rock
      const top = p.g > groundAt(p.x, p.y, 0, 0) + 1 || p.tall ? OB_SKY : 0; // up on a wall or a plinth: drawn over the walls
      add(mi('mt_pylon'), p.x, p.y, p.a, top, undefined, p.g + (p.tall || 0), 0, true);
      if (p.tall) for (let z = 0; z < p.tall; z += 18) add(mi('snowrock' + (Math.round(z / 18) % 3)), p.x, p.y, p.a, top, undefined, p.g + z, 0, true);
    }
  }
  // ropes: 40-long lengths, each at its own height; never closer than 26 to the ground below
  const cab = mi('mt_cable');
  for (let d = sup[0].d + 20; d < D - 10; d += 40) {
    const P = pt(d), nx = -Math.sin(P.a), ny = Math.cos(P.a);
    for (const r of [-1, 1]) {
      const x = P.x + nx * r * MTL_ROPE, y = P.y + ny * r * MTL_ROPE, z = Math.max(ropeZ(d), groundAt(x, y, 0, 0) + 26);
      add(cab, x, y, P.a, OB_NOCOL | OB_SKY, 0, z - 1, 0, true);
    }
  }
  // cabins, both ropes, never on a tower or in a station
  let n = 0;
  const gap = chair ? 90 : MTS_CAB;
  for (let d = sup[0].d + 70; d < D - 70; d += gap) for (const r of [-1, 1]) {
    const dd = d + (r > 0 ? gap / 2 : 0); if (dd > D - 70 || sup.some(p => Math.abs(p.d - dd) < 20)) continue;
    const P = pt(dd), nx = -Math.sin(P.a), ny = Math.cos(P.a), x = P.x + nx * r * MTL_ROPE, y = P.y + ny * r * MTL_ROPE;
    const z = Math.max(ropeZ(dd), groundAt(x, y, 0, 0) + 26);
    add(mi(chair ? 'mt_chair' : 'mt_gondola_' + (n++ % 3 ? 'a' : 'b')), x, y, P.a + (r > 0 ? 0 : Math.PI), OB_NOCOL | OB_SKY, 0, z - HANG, 0, true);
  }
  // clear the ground under the towers and stations, and a lift line through the trees (as a real resort cuts one): anything
  // standing within a cabin's swing of the rope's track would be drawn across the ropes and cabins
  const ax = V[0].x, ay = V[0].y, bx = V[V.length - 1].x, by = V[V.length - 1].y, L2 = (bx - ax) ** 2 + (by - ay) ** 2;
  const offLine = (x, y) => { const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2, 0, 1); return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t); };
  for (let i = 0; i < W.ox.length; i++) {
    const nm = W.models[W.om[i]].name;
    if (/^(snow(spruce|rock|pine)|mt_tent|fan|lantern|lstring|mt_flag|snowman|chalet|mt_banner|board|floodmast)/.test(nm) && offLine(W.ox[i], W.oy[i]) < MTL_ROPE + 26 && !sup.some(p => p.tall && Math.hypot(W.ox[i] - p.x, W.oy[i] - p.y) < 4)) { W.ofl[i] |= OB_GONE; continue; }
    // a station needs its own ground: walkways, stairs, tents and trees round it go
    if (/^(mt_walk|mt_stair|mt_popup|speaker)/.test(nm) && (sup.some(p => p.end && Math.hypot(W.ox[i] - p.sx, W.oy[i] - p.sy) < 160) || offLine(W.ox[i], W.oy[i]) < 60)) { W.ofl[i] |= OB_GONE; continue; }
    // anything else standing up into the cabins' swing (stalls, stands, screens, sheds) goes too, off the piste only:
    // a real lift line is a cleared lane, and the piste's own props stay where the course put them
    if (!/^mt_(station|pylon|gondola|chair|cable|crag)|^snowrock/.test(nm) && !(W.ofl[i] & OB_GONE)) {
      const t = ((W.ox[i] - ax) * (bx - ax) + (W.oy[i] - ay) * (by - ay)) / L2;
      if (t > 0 && t < 1 && offLine(W.ox[i], W.oy[i]) < MTL_ROPE + 22 && W.oz[i] + W.models[W.om[i]].h > ropeZ(t * D) - HANG - 4) {
        const q = locateAny(C, W.ox[i], W.oy[i]);
        if (q.i < 0 || Math.abs(q.lat) > C.hw[q.i] + 10) { W.ofl[i] |= OB_GONE; if (typeof process !== 'undefined' && process.env.PL_LIFTDBG) console.log('lift clears', nm, Math.round(q.s), Math.round(q.lat)); continue; }
      }
    }
    if (!/^(snow(spruce|rock|pine)|mt_tent|fan|lantern|lstring)/.test(nm)) continue;
    if (sup.some(p => p.end ? Math.hypot(W.ox[i] - p.sx, W.oy[i] - p.sy) < 46 : Math.hypot(W.ox[i] - p.x, W.oy[i] - p.y) < 22)) W.ofl[i] |= OB_GONE;
  }
}
