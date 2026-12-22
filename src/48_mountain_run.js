// ==== 48_mountain_run.js ====
// The small mountain, Pocket Peak: one short run from a summit start to a dusk finish, the fourth course (added to
// COURSES in 49_lab.js; it was lab only until v0.39.0). Laid out at the plaza's scale (docs/courses/mountain/, phase
// 4): one main feature about every 600 units, three seconds, with nothing else to aim at beside it. What the images
// crowd together is kept in the scenery along the sides. The plaza itself is 48_mountain_plaza.js.
//
// Rules it is built on:
//   * every fork has an easy way: a way over or round each hole that needs no jump and no grind
//   * lanes are spans of lat, set by the holes between them. The lats are in the comments above each room
//   * rails are curved, in the plaza's gold (logs on the slalom), and none ends at the lip of a hole
//   * the light is the course clock: each room's amb goes from white noon at the top to dusk at the finish. The dusk
//     colour is mostly in the snow (col, tint); amb stays light, because it tints rock and props as well
//
// A section is { ev, dress }: ev is its script as [ds, tokens], dress its cliffs and what stands along it.

// a script from events [ds, tokens], like scriptSeq, but a bend among the tokens counts for its own length
function runSeq(ev) {
  let at = 0, out = '';
  for (const [d, t] of ev) {
    if (d < at - 4) throw new Error('runSeq: ' + t + ' at ' + d + ' starts inside the bend before it, which ends at ' + (at | 0));
    if (d > at + 1) { out += ' s' + Math.round(d - at); at = d; }
    if (t) out += ' ' + t;
    for (const q of (t || '').matchAll(/(?:^|\s)(?:b-?\d*)?[lr](\d+):(\d+)/g)) at += +q[1] * Math.PI / 180 * +q[2];
  }
  return out.trim();
}

// a room's scenery. spans: its cliffs (cliffTiers). lay(S): the pieces set by hand, with mtSet's helpers. lines(hw): room
// objs laid as they are, for what hangs in the air (48_mountain_models4_start.js mtStartLines). wood: how much of
// the ground out to a desktop window's edge is forest, 0 to 1; pine: how many of those are the taller pines.
// The run bends here, so nothing is stood where the inside of a bend folds onto itself or another stretch of the run, and
// nothing hangs over a hole
const MT_RELIEF = true;
// ---------- stretching a section (docs/courses/mountain/lengthen_plan.md, Matt 2026-12-14: as long as the others) ----------
// A section may say k (its new length over its old one) and fix: ranges of ds that keep their own spacing (the summit
// chutes, the pit rail, rails over rollers). mtMap gives old ds -> new ds: slope 1 inside fix, the rest stretched evenly.
function mtMap(sec) {
  const k = sec.k || 1, fix = (sec.fix || []).slice().sort((a, b) => a[0] - b[0]);
  if (k === 1) return Object.assign((d) => d, { slope: () => 1 });
  const F = fix.reduce((t, [a, b]) => t + b - a, 0), kf = (sec.len * k - F) / (sec.len - F);
  const f = (d) => { let out = 0, at = 0; for (const [a, b] of fix) { if (d <= a) break; out += (a - at) * kf; if (d <= b) return out + d - a; out += b - a; at = b; } return out + (d - at) * kf; };
  return Object.assign(f, { slope: (d) => fix.some(([a, b]) => d >= a && d < b) ? 1 : kf });
}
// a section from its old layout: events moved by mtMap, and the lengths inside tokens that are about distance along the run
// (gorge walls G, ledges E, quarter-pipes Q, bend radii, an island's offset) stretched with it. Kickers, rails, holes, tors
// keep their size. look is its mtDress options; every ds in it (lay, spans, lines) goes through the same map
function mtSection(sec) {
  const f = mtMap(sec);
  const tok = (d, t) => {
    const k = f.slope(d);
    t = t.replace(/(^|\s)i(\d+)\+(\d+)/g, (m, p, n, off) => p + 'i' + n + '+' + Math.round(f(d + +off) - f(d)));
    if (k === 1) return t;
    return t.replace(/(^|\s)([GEQ])(\d+)/g, (m, p, c, n) => p + c + Math.round(n * k)).replace(/((?:^|\s)(?:b-?\d*)?[lr]\d+:)(\d+)/g, (m, p, r) => p + Math.round(r * k));
  };
  return { ev: sec.ev.map(([d, t]) => [Math.round(f(d)), tok(d, t)]), len: Math.round(f(sec.len)), f, dress: mtDress(Object.assign({}, sec.look, sec.k ? { f } : {})) };
}
// mtSet with every ds put through f (mtRow and mtBanners lay their own spacing from S.raw)
function mtScaledSet(S, f) {
  return Object.assign({}, S, { raw: S, f,
    put: (sd, list) => S.put(sd, list.map(([m, ds, ...r]) => [m, f(ds), ...r])),
    folk: (sd, ds, ...r) => S.folk(sd, f(ds), ...r), trees: (sd, ds, ...r) => S.trees(sd, f(ds), ...r),
    rocks: (sd, ds, ...r) => S.rocks(sd, f(ds), ...r), lights: (sd, a, n) => S.lights(sd, f(a), n),
    flags: (a, b, gap) => S.flags(f(a), f(b), gap * (f(b) - f(a)) / Math.max(1, b - a)) });
}
function mtDress(o) {
  const f = o.f || ((d) => d), spans = o.f ? o.spans.map(([sd, a, b, ...r]) => [sd, Math.round(f(a)), Math.round(f(b)), ...r]) : o.spans;
  const tiers = cliffTiers(o.seed, spans), cliff = cliffs(tiers);
  // MT_RELIEF: the plateaus are drawn as raised ground with rock faces (61_depth.js plateauReliefs), not rows of crags
  // a length of wall goes where it would stand in a hole (a gorge wall, a canyon) or where the inside of a bend folds the
  // ground out there to under a third of the run (the crags would pile up), and its plateau with it
  const cliffPrep = (C, s0) => cliff.prune((t, sd, d, l0) => {
    const s = s0 + d + MT_CRAG / 2, lat = sd * (l0 + 20), P1 = trackPoint(C, s - 5, lat), P2 = trackPoint(C, s + 5, lat);
    if (Math.hypot(P2.x - P1.x, P2.y - P1.y) < 3) return false;
    return ![[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]].some(([a, b]) => holeAt(C, s + a, lat + b));
  });
  return { paint: cliff.paint, cliffAt: cliff.at, cliffTiers: tiers, cliffPrep, plateauRelief: MT_RELIEF, objs(C, room) {
    const idx = (ds) => clamp(Math.round((room.s0 + ds) / STEP), 0, C.n - 1), hw = (ds) => C.hw[idx(ds)];
    const bend = (ds) => { const i = clamp(idx(ds), 8, C.n - 9); return angDiff(C.a[i + 8], C.a[i - 8]) / (16 * STEP); };
    const S = mtSet(hw, o.seed), len = room.s1 - room.s0, rnd = mulberry32(o.seed + 1);
    o.lay(o.f ? mtScaledSet(S, f) : S);
    const hand = S.rows.slice(); // the forest keeps clear of these
    for (let d = 10; d < len; d += 30) for (const sd of [-1, 1]) for (let out = 18; out < 520; out += out < 90 ? 24 : 34) {
      const dd = d + rnd() * 24, a = out + rnd() * 20, q = rnd(), rot = (rnd() * 4) | 0, lat = sd * (hw(dd) + a);
      const n = vnoise(dd * 0.011, a * 0.013 + sd * 40, o.seed), need = 1 - (o.wood == null ? 0.67 : o.wood);
      const low = !cliff.at(dd, lat); // at the run's own level it is thin: rocks and a few trees
      if (low && q < (a < 60 ? 0.72 : 0.45)) continue;
      if (n < need && rnd() > 0.1) continue;
      if (hand.some(([m, hd, hl]) => Math.abs(hd - dd) < (/^(fan|mt_flag|lant|lstr|snow)/.test(m) ? 14 : 46) && Math.abs(hl - lat) < (/^(fan|mt_flag|lant|lstr|snow)/.test(m) ? 14 : 44))) continue;
      const rock = n < need || (low && q > 0.8);
      S.rows.push([rock ? 'snowrock' + (rot % 3) : rnd() < (o.pine == null ? 0.2 : o.pine) ? 'snowpine' : 'snowspruce' + (rot % 3), dd, lat, rot]);
    }
    const clear = ({ m, ds, lat }) => {
      if (1 - bend(ds) * lat < 0.3) return false;
      const s = room.s0 + ds, r = /crag/.test(m) ? 40 : 14, P = trackPoint(C, s, lat), q = locateAny(C, P.x, P.y);
      if (q.i >= 0 && Math.abs(q.s - s) > 40 && Math.abs(q.lat) < Math.abs(lat) - 24) return false;
      return ![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => holeAt(C, s + a, lat + b));
    };
    const objs = mtStand(S.rows, cliff, bend).filter(clear);
    // lines(hw): pieces laid as room objs as they are (cables, what hangs on them, the masts they run between). Trees
    // and rocks keep clear of the masts
    let out = objs;
    if (o.lines) {
      const L = o.lines(hw, f), feet = L.filter(q => !q.fl);
      out = out.filter(q => !(/^snow(spruce|rock|pine)/.test(q.m) && feet.some(f => Math.abs(f.ds - q.ds) < 36 && Math.abs(f.lat - q.lat) < 44))).concat(L);
    }
    if (!o.gate) return out;
    const G = mtGate(C, room, o.gate === 'start' ? C.startS : C.finishS, o.gate === 'finish'), ds = G.s - room.s0;
    // the gate stands in a clearing: no tree or rock under its legs or its beam
    return out.filter(q => !(/^snow(spruce|rock|pine)/.test(q.m) && Math.abs(q.ds - ds) < 34 && Math.abs(q.lat) < G.L + 40)).concat(G.objs);
  } };
}
// a start or finish gate across the run at s (models in 48_mountain_models3_gates.js): a lattice leg each side just past the
// edge, the beam between them at MTG_Z, level at the centreline's height, its sign in the middle. Riders pass under it
// (no collision but the legs). The start gets wands across the line on multiples of RACE_GAP, one between each two grid slots (52_rivals.js); the finish a light tower
// each side. Returns { s, L: the legs' lat, objs } in the room's objs form
function mtGate(C, room, s, fin) {
  const hwAt = (q) => C.hw[clamp(Math.round(q / STEP), 0, C.n - 1)], hw = Math.max(hwAt(s - 40), hwAt(s), hwAt(s + 40));
  const ds = s - room.s0, z = terrainSL(C, s, 0), SW = fin ? 144 : 96, n = Math.ceil((hw + 8 - SW / 2) / 24), L = SW / 2 + n * 24;
  const beam = (m, lat, lift) => ({ m, ds, lat, rot: PL_X, fl: OB_NOCOL | OB_OVER, z, oz0: lift });
  const objs = [beam(fin ? 'mt_fin_sign' : 'mt_start_sign', 0, MTG_Z - 22)];
  for (const sd of [-1, 1]) {
    for (let k = 0; k < n; k++) objs.push(beam('mt_truss', sd * (SW / 2 + 12 + k * 24), MTG_Z));
    objs.push({ m: fin ? 'mt_tower_f' : 'mt_tower', ds, lat: sd * L, rot: PL_X });
    if (fin) objs.push({ m: 'mt_spot', ds: ds - 36, lat: sd * (hwAt(s - 36) + 26), rot: PL_X - sd * 0.5 });
    else for (let l = sd < 0 ? RACE_GAP : 0; l < hw - 6; l += RACE_GAP) objs.push({ m: 'mt_wand', ds: ds + 3, lat: sd * l, rot: PL_X, fl: OB_NOCOL });
  }
  return { s, L, objs };
}
// a row of banner boards (48_mountain_models4_canyon.js) along one side, from to to, turned to the camera like boards
function mtBanners(S, sd, from, to, out) {
  const P = S.raw || S, f = S.f || ((d) => d);
  for (let d = f(from), k = 0; d <= f(to); d += 46, k++) P.put(sd, [['mt_banner_' + 'abc'[k % 3], d, out, 'sign']]);
}
// both sides of a stretch lined with the market and stands, in this order, each in its own room along the run
const MT_WIDE = { stand: 84, packed: 76, roof: 88, chalet: 92, board: 70, floodmast: 40, snowman: 34 };
function mtRow(S, sd, from, list, out = 30) {
  const P = S.raw || S; let d = S.f ? S.f(from) : from;
  for (const m of list) {
    const w = MT_WIDE[m] || 48, tent = /^[royb]$/.test(m);
    P.put(sd, [[tent ? 'mt_tent_' + m : m, d + w / 2, out + (tent ? (d * 7 | 0) % 5 : m === 'chalet' ? 14 : 4), /^(stand|packed|roof|chalet)$/.test(m) ? 'in' : m === 'board' ? 'sign' : 0]]);
    if (tent || m === 'stand' || m === 'packed') P.folk(sd, d + w / 2, tent ? 4 : 3, w * 0.5, tent ? 10 : 11);
    d += w;
  }
  return d;
}

// ---------- summit: the start, three chutes, the ice bowl ----------
// Two rock bands cut the drop-in into three chutes: left (-180..-100), middle (-30..30), right (100..180), a small kicker
// at the bottom of each. Then the first wall of ice, with a rail that swings across the run in front of it
const MT_SUMMIT = mtSection({
  ev: [
    [0, 'Zsummit w360 g0.32 x'],
    [330, 'T36@-66^64 T36@66^64'], [406, 'T32@-68^54 T32@68^54'], [476, 'T26@-66^40 T26@66^40'], [640, 'K1 K1@-140 K1@140'],
    // out of the chutes the run swings right, then hard left round the ice wall (on the outside of the bend, as in the image)
    [720, 'w300 b20r36:500'], [1040, 'Q480r:45 R260@50,44,20,-15,-45,-60^b:gold b25l70:520'], [1700, 'K1@-40 J1@50'],
  ],
  len: 1880, k: 1.6, fix: [[0, 200], [300, 700]], // the start and the chutes keep their spacing
  look: ({ seed: 31, gate: 'start', wood: 0.5, pine: 0.1, spans: [[-1, 60, 1840, 250, 480], [1, 60, 1840, 250, 480]],
  // the gondola line crosses behind the start to its top station on the right; a wire on two poles crosses over the top of the
  // chutes (48_mountain_models4_start.js)
  lines: (hw, f) => mtStartLines(0, 0, 0, 0, null, f(318), hw(f(318)) + 12), // the gondola itself is mtSkyLifts
  lay(S) {
    S.flags(40, 300, 85); S.flags(1040, 1520, 160);
    // the start: the DJ booth and a pop-up tent left of the gate, a tent and the cairn right, speakers at the gate's feet,
    // the timing tower on the left above the chutes (models: 48_mountain_models3_summit.js)
    S.put(-1, [['mt_dj', 60, 42, 'in'], ['mt_popup_c', 8, 40], ['speaker', 100, 14, PL_X], ['mt_timing', 560, 28]]);
    S.put(1, [['mt_popup_o', 30, 40], ['mt_cairn', 92, 26], ['speaker', 100, 14, PL_X], ['mt_helipad', 110, 200, 0]]);
    S.folk(-1, 20, 6, 20, 22); S.folk(1, 50, 6, 24, 24);
    // right of the gate the lodge on stilts, its deck full of fans; stands on the left (48_mountain_models5_setpieces.js)
    mtRow(S, -1, 150, ['stand', 'stand', 'board'], 26); S.put(1, [['mt_stiltlodge', 165, 52, 'in']]);
    for (const sd of [-1, 1]) { S.folk(sd, 120, 12, 100, 12); S.rocks(sd, 330, 5, 14); S.rocks(sd, 440, 4, 20); }
    // then the crowd only where there is something to watch: round the ice wall (right), and below the bend (left)
    mtRow(S, -1, 1620, ['roof', 'r', 'y', 'stand', 'stand', 'board']); S.put(1, [['floodmast', 990, 34], ['mt_bigscreen', 1200, 74, -0.9], ['floodmast', 1400, 34]]); // the jumbotron over the ice wall
    S.folk(1, 1090, 8, 50, 24); S.folk(1, 1320, 8, 50, 24); S.lights(-1, 1080, 8);
  } }),
});

// ---------- gorge: three ways across ----------
// left shelf (-190..-90) ends at a cliff and drops to the lower level; the trestle (-42..42) runs out between two slots and
// off a big kicker over the break; the right shelf (90..190) stays up and crosses the break on a plank bridge (90..175) that
// drops a level as it goes. Waterfalls pour down the far walls of the break and of both slots (the course's falls)
const MT_GORGE = mtSection({
  ev: [
    [0, 'Zgorge w380 g0.28'], [262, 'Pchev@-66:-1 Pchev@66:1'],
    [280, 'Y600:300@-90,-42 Y600:300@42,90'], [660, 'D50@-600,-90'], [980, 'K3'],
    // the break, deep so the waterfalls down its far walls stand tall. Right of it a longer slot that the right shelf crosses on
    // a 200-long plank bridge (90..175), and the bridge rolls down a level as it goes (the D on its span)
    [1070, 'Y200:300@60,90 Y200:300@175,600 D50:200@90,600 Pdraw@132'], [1172, 'Y90:300@-90,60'],
    // below the break the run swings left, then back right into the plaza; past the landing a rock spine with a grandstand on
    // it splits the run into two lines (i...:s, 48_mountain_models5_setpieces.js mt_spinestand)
    [1260, 'g0.32 w260 i156+356@0:40:s R220@-95,-95,-95^b:gold b22l45:520 G700r^90~50'], [1680, 'R230@-70,-62,-35,0,20,20^b:gold'], [1930, 'w210 b20r45:420'],
  ],
  len: 2290, k: 2, fix: [[0, 1260]], // the trestle, the break and the BIG AIR keep their spacing; below the landing 3x, so the spine stands well past it
  look: ({ seed: 47, wood: 0.6, spans: [[-1, 40, 600, 255, 480], [-1, 1300, 2260, 200, 440], [1, 40, 1080, 255, 480], [1, 1300, 2260, 200, 440]], lay(S) {
    S.flags(60, 360, 100); S.flags(1460, 1980, 130);
    mtRow(S, 1, 420, ['chalet', 'o', 'b', 'stand'], 26); mtRow(S, -1, 900, ['snowman'], 24); S.folk(1, 1180, 8, 40, 14); S.folk(-1, 1180, 6, 40, 14);
    mtRow(S, -1, 1500, ['stand', 'r', 'o', 'board']); mtRow(S, 1, 1560, ['b', 'y', 'roof', 'floodmast']);
    S.lights(-1, 1570, 7);
  } }),
});

// ---------- canyon: golden bends between drops ----------
// Under the lift, then right round a pit: the floor opens from lat 50 out, and only the trestle rail (lat 86) crosses it. The
// way round is the inside of the bank, -130..40. A bank left; a bend right with the ledge open on the left and the village on
// the right; two rails over rollers; the small kicker beside the big one; ice on both sides
const MT_CANYON = mtSection({
  ev: [
    [0, 'c Zcanyon w260 g0.32'], [60, 'G660l^90~60 G520r^80~40'], [260, 'Pliftx@0'], [340, 'R250@60,66,48,5,-35,-50^b:gold'],
    [740, 'l26:700'], [1140, 'R560@60,86,86,86,86,60^4,13,20,20,13,4'], [1200, 'Y420:160@50,600 b30r46:560'],
    [1880, 'b34l28:560'], [2160, 'J1@-55 J1@55 b34l28:560'], [2445, 'T22@75^30'],
    [2540, 'E440l:180:260'], [2560, 'r10:700'], [2683, 'R210@55,40,30,40,60^b:gold r20:700'],
    [3120, 'o7 G600l^70~40'], [3150, 'R200@-60,-66,-40,-20^b:gold'], [3300, 'o7'], [3380, 'R200@20,40,66,60^b:gold'], [3480, 'o7'],
    // the two walls on the outsides of an S are concrete, the rivals' tags all over them (wallPats graffiti)
    [3740, 'K1@-75 K3@20'], [4240, 'Q340l:45 b25r40:480'], [4580, 'Q340r:45 b25l40:480'], [4930, 'w150 R300@0,0,0,0^b:gold'],
  ],
  len: 5130, k: 1.6, fix: [[1140, 1700], [3100, 3500]], // the pit rail, the rails over rollers
  look: ({ seed: 73, wood: 0.5, pine: 0.35, spans: [[-1, 80, 2440, 190, 430], [1, 80, 1080, 190, 430], [1, 1670, 4140, 190, 430], [-1, 3120, 5070, 190, 430], [1, 4140, 5070, 190, 430]], lay(S) {
    S.flags(60, 700, 160); S.flags(1690, 1860, 80); S.flags(3640, 4100, 120);
    mtRow(S, -1, 120, ['o', 'r', 'stand', 'chalet']); mtRow(S, 1, 380, ['stand', 'b', 'board']);
    S.rocks(-1, 800, 6, 20); S.rocks(1, 760, 5, 24); S.folk(1, 1130, 7, 30, 12); S.put(-1, [['floodmast', 1230, 34], ['board', 1420, 40, 'sign'], ['floodmast', 1600, 34]]); S.folk(-1, 1320, 9, 60, 26); S.folk(-1, 1520, 8, 50, 26);
    // the bank before the village is concrete with our own graffiti (wallPats below: paint, since a wall model along the lip
    // only shows its top from our camera), banners along its top and the jumbotron over its far end (48_mountain_models5_setpieces.js)
    mtBanners(S, 1, 1950, 2090, 14); S.put(1, [['mt_bigscreen', 2230, 74, -0.9], ['floodmast', 2370, 34]]); S.folk(1, 2120, 9, 40, 22); S.folk(1, 2330, 7, 40, 22);
    mtRow(S, 1, 2460, ['chalet', 'o', 'b', 'roof', 'r', 'y', 'stand', 'chalet', 'o']); S.lights(1, 2560, 8); S.lights(1, 2740, 7);
    mtRow(S, -1, 3640, ['roof', 'r', 'o', 'stand', 'board']); mtRow(S, 1, 3680, ['stand', 'stand', 'y', 'roof', 'b']);
    S.put(-1, [['floodmast', 4260, 34], ['floodmast', 4540, 34]]); S.folk(-1, 4400, 10, 80, 24); S.put(1, [['floodmast', 4560, 34], ['board', 4720, 42, 'sign']]); S.folk(1, 4680, 10, 80, 24);
    // canyon models (48_mountain_models4_canyon.js): banner boards along the tops of the banks, chequered flags round
    // the pit, the lodge with its dish and mast after the village, a walkway and stair on the left after the ledge,
    // ice blocks and a banner stack by the last ice bank
    mtBanners(S, -1, 1250, 1580, 14);  mtBanners(S, 1, 4600, 4700, 12);
    S.put(-1, [['mt_chequer', 1100, 8, PL_X], ['mt_chequer', 1740, 8, PL_X], ['mt_chequer', 1960, 8, PL_X]]); S.put(1, [['mt_chequer', 1720, 8, PL_X], ['mt_chequer', 3290, 8, PL_X]]);
    S.put(1, [['mt_stiltlodge', 3170, 62, 'in'], ['mt_dish', 3092, 30, PL_X], ['mt_mast', 3246, 20, 0]]); S.folk(1, 3170, 8, 50, 14);
    S.put(-1, [['mt_stair', 3010, 44, PL_X], ['mt_walk', 3010, 92, PL_X], ['mt_walk', 3010, 140, PL_X]]);
    S.put(1, [['mt_ice_a', 4380, 22, 1], ['mt_ice_b', 4420, 30, 2], ['mt_ice_a', 4480, 26, 3], ['mt_ice_b', 4760, 24, 0], ['mt_ice_a', 4800, 30, 2]]);
  } }),
});

// ---------- gully, slalom, finish ----------
const MT_GULLY = mtSection({
  ev: [[0, 'Zgully w150'], [60, 'G420l^100 G420r^100'], [120, 'R230@-10,20,24,0,-22,-20^b:gold'], [470, 'w240']],
  len: 560, k: 1.6,
  look: ({ seed: 83, wood: 0.4, spans: [], lay() {} }),
});
// the slalom's kickers are timber (K<n>w): planks on an open frame, and they pop harder than snow
const MT_SLALOM = mtSection({
  ev: [
    [0, 'c Zslalom w240'], [140, 'Pslalom@0:5'], [560, 'R240@-55,-60,-35,5,40,50^b:wood'],
    [940, 'K1w@40'], [1120, 'K2w@-45 b28l50:600'], [1660, 'b28r28:600 G560l^80~50'], [1960, 'K1w@-30 b28r28:600'], [2260, 'R300@50,56,30,-5,-40,-55^b:wood'],
  ],
  len: 2720, k: 1.6,
  look: ({ seed: 97, wood: 0.75, spans: [[-1, 20, 2680, 180, 420], [1, 20, 2680, 180, 420]], lay(S) {
    S.flags(60, 400, 150); S.flags(2240, 2680, 140);
    // the village slope: chalets in two clusters, open snow between, the crowd only round the big screen and the end
    mtRow(S, -1, 160, ['chalet', 'b', 'chalet', 'chalet'], 40); mtRow(S, 1, 560, ['chalet', 'chalet', 'o', 'chalet'], 40);
    S.put(1, [['floodmast', 1140, 34], ['board', 1300, 42, 'sign'], ['floodmast', 1460, 34]]); S.folk(1, 1220, 8, 50, 26); S.folk(1, 1390, 8, 50, 26); 
    S.put(-1, [['floodmast', 1660, 34], ['mt_screen', 1830, 42, -2.2], ['floodmast', 1990, 34]]); S.folk(-1, 1740, 8, 50, 26); S.folk(-1, 1920, 8, 50, 26); mtRow(S, 1, 1670, ['b', 'y', 'stand']);
    mtRow(S, 1, 2280, ['roof', 'r', 'y', 'board']); S.lights(1, 2370, 7);
  } }),
});
// one last hit between the stands. The line is 520 before the end of the course
const MT_FINISH = mtSection({
  ev: [[0, 'Zfinish w280 x'], [180, 'K2'], [760, 'g0.1']],
  len: 1200,
  look: ({ seed: 101, gate: 'finish', wood: 0.75, spans: [[-1, 20, 1180, 210, 450], [1, 20, 1180, 210, 450]], lay(S) {
    S.flags(40, 1100, 75);
    // the rows break for the finish gate (its legs at 680) and the light towers beside it (48_mountain_run.js mtGate); past
    // it, the packed stands
    // an inflatable arch in a gap in each row, flame machines just past the gate (48_mountain_models3_finish.js)
    mtRow(S, -1, 60, ['stand', 'stand', 'roof']); S.put(-1, [['mt_arch_r', 352, 32, PL_X]]); mtRow(S, -1, 376, ['stand', 'stand', 'o', 'b']); mtRow(S, -1, 722, ['packed', 'packed', 'chalet']);
    mtRow(S, 1, 40, ['roof', 'o', 'stand', 'stand']); S.put(1, [['mt_arch_c', 368, 30, PL_X]]); mtRow(S, 1, 392, ['b', 'stand', 'roof']); mtRow(S, 1, 722, ['packed', 'r', 'packed']);
    S.put(-1, [['mt_flame_t', 712, 6]]); S.put(1, [['mt_flame_v', 712, 6]]);
    S.put(1, [['mt_screen', 720, 84, -0.9]]);
    for (const sd of [-1, 1]) { S.folk(sd, 300, 16, 200, 10); S.folk(sd, 700, 16, 160, 10); S.lights(sd, 460, 14); }
  } }),
});

// ---------- the three rooms added to lengthen the run (docs/courses/mountain/lengthen_plan.md, Matt 2026-12-14) ----------
// Cornice Ridge, after the summit: a narrow powder ridge with the cornice falling away on the left, wind lips in the lee of
// rock; the cornice drop (a cliff across the whole run) onto a shelf that opens round two outcrops, then the drop falls away
// on the right; it ends on a gentler open run-in, so the gorge's BIG AIR is met at a speed it was built for
const MT_RIDGE = mtSection({
  ev: [
    [0, 'c Zridge w230 t:pow'], [150, 'E2200l:220:320'], [300, 'J1@50'], [700, 'R380@30,40,30,10,-10^b:gold'], [1300, 'J2@-20'],
    [1700, 'b20r40:900'],
    [2330, 'D60'], [2400, 'w380 t:pack'], [2700, 'o6'], [3000, 'T32@-128^50 T28@130^40 T40@0^56'], [3080, 'J1@-128 J1@130 J1@0'],
    [3500, 'R300@-40,-50,-40,-20^b:gold'], [3900, 'K2@0'],
    [4300, 'w240 t:pow E2000r:220:320'], [4500, 'J2@30'], [5000, 'b22l45:800'],
    [5700, 'K1@-50 K1@50'], [6200, 'R260@0,20,40,30^b:gold'], [6650, 'T22@-85^28 T22@85^28'], [6900, 'w380 t:pack g0.2'], [7150, 'T30@-55^36 T30@60^36'],
  ],
  len: 7600, k: 1.25,
  look: ({ seed: 113, wood: 0.25, pine: 0.3, spans: [[1, 100, 2300, 220, 460], [-1, 4300, 6300, 220, 460]], lay(S) {
    S.flags(100, 2200, 140); S.flags(4300, 6300, 140);
    S.rocks(1, 600, 5, 30); S.rocks(-1, 4800, 5, 30);
    mtRow(S, 1, 2780, ['o', 'r', 'stand']); S.folk(1, 2900, 8, 60, 14); S.put(-1, [['floodmast', 2700, 34], ['board', 2860, 40, 'sign']]);
    // the crowd at the cornice drop
    mtRow(S, -1, 2180, ['stand', 'board']); mtRow(S, 1, 2200, ['roof', 'y']); S.folk(-1, 2300, 10, 80, 24); S.folk(1, 2300, 10, 80, 24);
  } }),
});
// Mid Station, after the canyon: a street that rolls down a level into the grown village (47_rooms.js villageGrow, the
// generator behind First Tracks' village: curved streets between houses, a rooftop line), out under the lift crossing
// and down a second level, string lights along the streets; it narrows into the gully
const MT_VILLAGE = mtSection({
  ev: [
    [0, 'c Zvillage w240 t:pack'], [300, 'b18l35:900'], [1000, 'R320@-40,-30,0,30,40^b:gold'], [1400, 'J1@-60 J1@60'], [1500, 'D30:240'], [1750, 'T24@0^30'], [1900, 'w560'],
    [4900, 'w260 D30:240'], [5300, 'Pliftx@0'], [5500, 'K1@0'],
    [5900, 'w380'], [6000, 'R240@-60,-60,-50^b R240@60,60,50^b'], [6700, 'o6'], [6900, 'b20l45:900'], [7800, 'K2'], [8200, 'J1@-55 J1@55'], [8450, 'T22@-85^28'], [8600, 'w200 R300@-20,-10,10,20^b:wood'],
  ],
  len: 9200,
  look: ({ seed: 127, wood: 0.5, pine: 0.3, spans: [[-1, 100, 1800, 200, 440], [1, 100, 1800, 200, 440], [-1, 4900, 9100, 200, 440], [1, 4900, 9100, 200, 440]], lay(S) {
    mtRow(S, -1, 60, ['chalet', 'chalet', 'o', 'chalet', 'roof', 'chalet'], 24); mtRow(S, 1, 100, ['chalet', 'b', 'chalet', 'chalet', 'y', 'chalet'], 24);
    S.lights(-1, 700, 10); S.lights(1, 900, 10); S.folk(-1, 1500, 8, 80, 12); S.folk(1, 1550, 8, 80, 12);
    S.put(-1, [['floodmast', 5200, 34]]); S.put(1, [['floodmast', 5400, 34], ['mt_stiltlodge', 5700, 62, 'in']]);
    mtRow(S, -1, 6000, ['chalet', 'o', 'chalet', 'b', 'chalet'], 24); mtRow(S, 1, 6100, ['chalet', 'chalet', 'roof', 'chalet'], 24); S.lights(1, 6400, 10); S.lights(-1, 6600, 10);
    mtRow(S, -1, 7700, ['stand', 'stand', 'board'], 26); mtRow(S, 1, 7800, ['packed', 'packed'], 26); S.folk(-1, 7850, 10, 100, 12); S.folk(1, 7900, 10, 100, 12);
  } }),
});
// Larch Glades, after the slalom: soft powder among trees, islands that split the run into lanes, the frozen creek crossed on
// three log bridges (pick one, or jump it), deadfall, a last kicker, then out to the finish stands
const MT_GLADES = mtSection({
  ev: [
    [0, 'c Zglades w300 t:pow'], [200, 'i900@0:40'], [300, 'J1@-110 J1@110'], [1200, 'b18r20:800 T20@-80^16 T20@75^16'], [1485, 'Plog@-50 Plog@50 b18r20:800'],
    [1900, 'w360'], [2000, 'Y200:70@-600,-110 Y200:70@-70,-20 Y200:70@20,70 Y200:70@110,600'],
    [2500, 'w320 i500@-60:34 i500+650@60:30'],
    // the lower glades: clumps of larch in the run, deadfall, the creek again (two bridges, or jump the middle), wind lips by
    // the rocks, and pairs of clumps like gates leading out to the finish (Matt: the first pass was empty here)
    [3300, 'w280 b20l45:600 i180+100@50:20'], [3800, 'Plog@-60 Plog@60 T18@0^14'],
    [4000, 'R300@-20,0,30,40^b:wood'], [4350, 'K1@0'], [4500, 'Y120:50@-600,-80 Y120:50@-40,40 Y120:50@80,600'],
    [4900, 'J1@-90 J1@90 T16@-112^12 T16@112^12 i50+150@-45:10 i50+330@60:10'], [5200, 'K2@0 i50+200@-95:9'], [5700, 'o6 i160+120@-112:16 i160+120@112:16 i50+120@40:9'], [5950, 'i500@0:30'],
    [6000, 'w240 t:pack b18r35:800'], [6600, 'i220@0:26'],
  ],
  len: 7600, k: 1.25,
  look: ({ seed: 139, wood: 0.95, pine: 0.6, spans: [], lay(S) {
    for (const sd of [-1, 1]) for (let d = 100; d < 7400; d += 300) S.trees(sd, d, 8, 22);
    S.folk(-1, 2050, 8, 60, 14); S.folk(1, 2050, 8, 60, 14); S.folk(-1, 4550, 6, 40, 12); S.folk(1, 4550, 6, 40, 12);
    S.rocks(-1, 3800, 4, 20); S.rocks(1, 3850, 4, 20); S.rocks(-1, 4900, 3, 16); S.rocks(1, 4950, 3, 16);
  } }),
});

// [base [room, ds, lat], top [room, ds, lat], car]: each lift runs straight from its base station up to its top station
// (room ds, before stretching: mtAt turns them into s on the built course)
const MT_LIFTS = [
  // (the run grew to 53k in v0.45: each lift now climbs one stretch of it, base to top, instead of the whole mountain)
  [['finish', 836, 300], ['glades', 2600, -320], 'gondola'], // valley gondola: from the finish base up over the glades
  [['canyon', 3210, -270], ['plaza', 66, -390], 'chair'],     // canyon chair: climbs along the left, never over the run
  [['ridge', 1500, -330], ['summit', 380, 195], 'gondola'],   // summit gondola: from the ridge up to its top station beside the chutes
  // (Matt: the plaza hub sits out in the trees left of the plaza, below the crag step, so the lines stay clear of the lodge)
];
const MOUNTAIN = (() => {
  const P = plazaBeats();
  const room = (sec, r) => Object.assign({ clear: true }, r, sec.dress);
  // a spot given as [room, ds] in the old layout -> s on the built course
  const MAP = { summit: MT_SUMMIT.f, ridge: MT_RIDGE.f, village: MT_VILLAGE.f, glades: MT_GLADES.f, gorge: MT_GORGE.f, canyon: MT_CANYON.f, gully: MT_GULLY.f, slalom: MT_SLALOM.f, finish: MT_FINISH.f };
  const mtAt = (C, name, ds) => { const z = C.F.room.find(q => q.name === name); return z.s + (MAP[name] ? MAP[name](ds) : ds); };
  const lift = (C, [name, ds, lat]) => [mtAt(C, name, ds), lat];
  const script = (sec) => runSeq([...sec.ev, [sec.len, '']]);
  return {
    id: 'pocket', name: 'Pocket Peak', diff: 'Advanced', tod: 'day', seed: 59, cap: 8, wide: true, ownGates: true,
    // three straight lifts in a chain, every rope end a station seen from the run (docs/courses/mountain/setpieces_plan.md):
    // the valley gondola from the finish base up to the village hub (left, up on the canyon wall by the chalets), the canyon chair from there up to
    // the plaza hub (out in the trees left of the plaza), the summit gondola from there to the summit station by the start
    sky: (C, W, h) => { for (const [a, b, car] of MT_LIFTS) mtSkyLifts(C, W, h, [lift(C, a), lift(C, b)], { car }); },
    // waterfalls down the far walls the camera sees all the way in (61_depth.js drawFalls): a broad one down the gorge break
    // right under the BIG AIR jump, and a tall one at the end of each slot beside the trestle. Matt: big, and the player must see it
    falls: (C) => [[1152, -90, 60], [872, -90, -42], [872, 42, 90], [1262, 175, 280]].map(([ds, a, b]) => [mtAt(C, 'gorge', ds), a, b]), // the break, the far ends of the two slots beside the trestle, beside the drop bridge
    // the trestle used to cross the break: its ends stick out over it, snapped (61_depth.js drawSnapped)
    snapped: (C) => [[mtAt(C, 'gorge', 1152), -40, 40]],
    roomAt: mtAt, // tests: a lane's waypoints are [room, ds] in the old layout (test/mountain.js)
    blurb: 'A whole mountain in one short run: noon at the summit, dusk at the gate.',
    rooms: {
      summit: room(MT_SUMMIT, { col: '#fbfaf6', tint: 0.25, pat: 'cord', wallPat: 'ice', amb: '#ffffff' }),
      ridge: room(MT_RIDGE, { col: '#f2f4fb', tint: 0.3, pat: 'cord', wallPat: 'ice', amb: '#fbfcff' }),
      gorge: room(MT_GORGE, { col: '#eff0f6', tint: 0.35, pat: 'cord', wallPat: 'ice', amb: '#fffaf6' }),
      plaza: P.room,
      canyon: room(MT_CANYON, { col: '#f4dfe2', tint: 0.6, pat: 'cord', wallPat: 'ice', wallPats: [[1860, 2460, 'graffiti', [0, 1, 2, 3]], [4240, 4580, 'graffiti', [4, 5, 6]], [4580, 4920, 'graffiti', [7, 8]]].map(([a, b, ...r]) => [Math.round(MT_CANYON.f(a)), Math.round(MT_CANYON.f(b)), ...r]), amb: '#fff4ea' }),
      village: room(MT_VILLAGE, { col: '#f3dcd8', tint: 0.55, pat: 'cord', amb: '#ffeedd',
        village: { ds0: 2300, ds1: 4560, seed: 7, cores: [[220, -95], [900, 135], [1670, -40]], streets: [[-10, 48], [-175, 40], [165, 36]], roof: { ds0: 200, ds1: 2000, lat: -55 } } }),
      gully: room(MT_GULLY, { col: '#e8d4e0', tint: 0.6, pat: 'ice', amb: '#fdeadf' }),
      slalom: room(MT_SLALOM, { col: '#f0d4dc', tint: 0.6, pat: 'race', wallPat: 'ice', amb: '#fbe0d6' }),
      glades: room(MT_GLADES, { col: '#f1d6c8', tint: 0.6, pat: 'cord', amb: '#ffe2c4',
        // deadfall across the lower glades (47_logyard.js: ollie them, or grind the ones lying down the run) and drifts in the powder
        logs: { per: 8, w: 0.8, ds0: 4600, ds1: 7900, jib: 0.5, skip: [[7224, 57]], long: { per: 3, ang: 0.3 } }, scatter: [{ m: ['snowdrift'], per: 14, w: 0.85, ds0: 3800 }] }),
      finish: room(MT_FINISH, { col: '#e8c8d8', tint: 0.6, pat: 'cord', amb: '#f6d2d0' }),
    },
    script: [script(MT_SUMMIT), script(MT_RIDGE), script(MT_GORGE), 'c ' + scriptSeq([...P.ev, [PLAZA_LEN, '']]), script(MT_CANYON), script(MT_VILLAGE), script(MT_GULLY), script(MT_SLALOM), script(MT_GLADES), script(MT_FINISH)].join('\n'),
  };
})();
