// ==== 48_town_rt_cave.js ====
// Hollow Causeway (Rime Temple room 5, rules 'levels' + 'route'). The mid-course signature: the dark ice cavern the
// temple was buried in, lit by the dig's work lamps. The idea from the reference: a raised causeway winding through a
// dark cavern past bronze octagonal pillar tops, with a lower branch under it. Ours:
//   Two lines side by side, split by a black gulf (Y canyons) the whole way through each half of the room.
//   THE CAUSEWAY: the temple's old processional way, a narrow span over the dark with the void on both sides and a rope
//   rail along each edge (grindable). Narrow, fast (a room lane that keeps your speed), lamp-lit; ride off its side
//   and you fall.
//   THE FLOOR: the cavern floor beside it, wide, rough (a lane that drags), weaving between giant octagonal columns of
//   ice-bound rock with bronze caps, a kicker and fallen beams. Safe and slow.
//   The two swap sides halfway, at a crossing where the gulf closes; at the end they rejoin over a last span.
//   Overhead: ice beams across the cavern, hung (look only).
// Models (tn_rt_cave_*): column (a giant cavern column with a bronze octagon cap), beam (an ice beam overhead),
// lamp (a work-lamp mast, lit: the cavern's light), shard (ice shards on the floor).

const RTC_LEN = 6400, RTC_W = 320;
const RTC_ROCK = [0x3e4660, 0x353c54, 0x48506c], RTC_ICE = [0x8ec4e0, 0x7ab4d6, 0xa6d6ec];
def('tn_rt_cave_column', { N: 32, col: 11, outline: 'soft' }, () => {
  const v = new Vox(26, 26, 44), c = 13;
  for (let z = 0; z < 36; z++) for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) {
    const r = 11.5 - (z < 4 ? (4 - z) * -0.4 : 0) + Math.sin(z * 0.5 + x * 0.3) * 0.4;
    if (!rtOct(x, y, c, c, r)) continue;
    const ice = hashf(x >> 1, y >> 1, z >> 2) < 0.3 || z < 3;
    v.set(x, y, z, ice ? rtPick(RTC_ICE, x + z, 35) : (z % 6 === 0 ? RT.carve : rtPick(RTC_ROCK, (x >> 2) + z, 36)));
  }
  // the bronze cap: a wide stepped octagon, verdigris on top, a lamp-lit rim
  for (let z = 36; z < 42; z++) for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) {
    const r = [12.2, 13, 12, 10, 7, 3][z - 36]; if (!rtOct(x, y, c, c, r)) continue;
    v.set(x, y, z, z >= 39 ? rtPick(RT.verd, x + y, 37) : z === 36 ? RT.bronzeD : rtPick(RT.bronze, x * 3 + y, 38));
  }
  for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) if (rtOct(x, y, c, c, 6) && hashf(x, y, 39) < 0.4) v.set(x, y, 42, MT.snow, 3);
  return prHazard(v, 3);
});
def('tn_rt_cave_beam', { N: 64, outline: 'soft' }, () => {
  const v = new Vox(80, 8, 8);
  for (let x = 0; x < 80; x++) { const sag = Math.round(3 * Math.sin(Math.PI * x / 79)); v.box(x, 1, 4 - sag, x + 1, 7, 8 - sag, (xx, y, z) => rtPick(RTC_ICE, (xx >> 3) + z, 40)); if (x % 7 === 3) v.box(x, 3, 1 - sag, x + 1, 5, 4 - sag, 0xd8f0fa); }
  return v;
});
def('tn_rt_cave_lamp', { N: 16, col: 2, outline: 'soft', night: true }, () => {
  const v = new Vox(8, 8, 26);
  for (const [x, y] of [[0, 0], [7, 0], [3, 7]]) v.line(x, y, 0, 4, 4, 8, 0x4a4e5a);
  v.box(3, 3, 8, 5, 5, 22, 0x5a5e6a); v.box(1, 1, 22, 7, 7, 25, 0x2a2e38); v.box(2, 2, 21, 6, 6, 22, 0xfff0c8, 2);
  return prHazard(v, 2);
});
for (let k = 0; k < 3; k++) def('tn_rt_cave_shard' + k, { N: 16, col: 3, outline: 'soft' }, () => {
  const v = new Vox(10, 10, 16), rnd = mulberry32(50 + k);
  for (let j = 0; j < 3; j++) { const x = 2 + rnd() * 6, y = 2 + rnd() * 6, h = 6 + rnd() * 9, r = 1.5 + rnd() * 1.5; v.cyl(x, y, 0, h | 0, (t) => r * (1 - t * 0.85), (xx, yy, z) => rtPick(RTC_ICE, z + j, 41)); }
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  tn_rt_cave_lamp: { c: '#ffd8a0', dz: 22, sz: 1.3, a: 0.75 }, tn_rt_cave_column: { c: '#ffb860', dz: 40, sz: 0.9, a: 0.25 },
});
// the halves: the causeway's span (lats) and the gulf's, per half. A: causeway left, B: right
const RTC_A = { s0: 500, s1: 2900, cw: [-104, -44], gulf: [-44, 6], outer: [-480, -104] };
const RTC_B = { s0: 3300, s1: 5700, cw: [44, 104], gulf: [-6, 44], outer: [104, 480] };
function rtcBuild() {
  const hw = RTC_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, rnd = mulberry32(503);
  const ev = [[0, `w${RTC_W} g0.24 t:pack`]];
  // the voids: Y canyons in lengths of 1200 (each gets its own strata), the outer void and the gulf at the same s so the
  // causeway between them is a span with a rope rail along each edge (40_course.js bridgeRails)
  for (const H of [RTC_A, RTC_B]) for (let d = H.s0; d < H.s1; d += 1200) {
    const w = Math.min(1200, H.s1 - d);
    ev.push([d, `Y${w}:140@${H.outer[0]},${H.outer[1]} Y${w}:140@${H.gulf[0]},${H.gulf[1]}`]);
  }
  // the line winds through the cavern (a meander: the heading sways, the voids follow the centre line) (the voids follow the centre line)
  ev.push([200, 'M12:2400'], [6000, 'M0']);
  // the floor: columns to weave, a kicker, shards; for A the floor is lat 6..hw, for B -hw..-6
  const floor = (H, sd) => {
    const l0 = sd > 0 ? H.gulf[1] + 20 : -hw + 20, l1 = sd > 0 ? hw - 20 : H.gulf[0] - 20;
    for (let d = H.s0 + 180, k = 0; d < H.s1 - 100; d += 330, k++) put('tn_rt_cave_column', d, lerp(l0, l1, (k & 1) ? 0.75 : 0.25) + 6 * Math.sin(k), rnd() * 0.4);
    for (let d = H.s0 + 60; d < H.s1; d += 90) if (rnd() < 0.6) put('tn_rt_cave_shard' + ((rnd() * 3) | 0), d, lerp(l0, l1, rnd()), rnd() * TAU);
    ev.push([H.s0 + 1000, `K1@${Math.round((l0 + l1) / 2)}`]);
    rtFallenJib(put, ev, H.s0 + 1600, Math.round(lerp(l0, l1, 0.5)), 3, 0);
  };
  floor(RTC_A, 1); floor(RTC_B, -1);
  // work lamps along the causeway (both sides of the span, on the lip) and a few on the floor
  for (const H of [RTC_A, RTC_B]) for (let d = H.s0 + 80; d < H.s1; d += 260) for (const l of H.cw) put('tn_rt_cave_lamp', d + (l === H.cw[0] ? 0 : 130), l + (l === H.cw[0] ? 9 : -9), 0, { fl: NC });
  // the crossing between the halves and the run-out: columns at the sides, the lamps on the walls
  for (const d of [3000, 3150, 5900, 6100]) for (const sd of [-1, 1]) put('tn_rt_cave_column', d, sd * (hw - 22));
  // ice beams overhead every 500, hung high (look only)
  for (let d = 400; d < RTC_LEN; d += 500) for (const l of [-80, 0, 80]) put('tn_rt_cave_beam', d + (l / 4), l, Math.PI / 2 + 0.1, { fl: NC, oz0: 54 });
  // the walls of the cavern: dark rock masses and ice
  const paint = (ds, lat, cs) => {
    const n = vnoise(ds * 0.02, lat * 0.03, 81), h = hashf(Math.floor(ds / 4), Math.floor(lat / 4), 82);
    // the floor: dark slate rubble under a skin of snow, ice puddles
    cs[0] = 150 + n * 40; cs[1] = 160 + n * 40; cs[2] = 186 + n * 36;
    if (h < 0.06) { cs[0] -= 50; cs[1] -= 46; cs[2] -= 34; }
    if (n > 0.72) { cs[0] = 160; cs[1] = 210; cs[2] = 236; }
  };
  const lanes = [];
  for (const H of [RTC_A, RTC_B]) {
    lanes.push({ l0: H.cw[0], l1: H.cw[1], boost: 0.05, ds0: H.s0, ds1: H.s1 });
    const fl = H === RTC_A ? [H.gulf[1], 400] : [-400, H.gulf[0]];
    lanes.push({ l0: fl[0], l1: fl[1], boost: -0.18, ds0: H.s0, ds1: H.s1 });
  }
  // the pro rides in at ~500 and would ollie for the causeway's outer rail from wide of it, straight into the outer void:
  // line it up on the span's inner side before each half's causeway starts (the others pick their own side)
  const botPath = (ds, look, r, skill) => {
    if (skill !== 'pro') return null;
    for (const H of [RTC_A, RTC_B]) if (ds > H.s0 - 500 && ds < H.s0 + 60) return H === RTC_A ? H.cw[1] - 12 : H.cw[0] + 12; // its inner edge, away from the outer void
    return null;
  };
  return { ev, room: { botPath, botSolids: rtBotSolids(objs, hw, q => /column|shard/.test(q.m), true), col: '#a8b4d0', tint: 0.4, pat: 'ice', offTint: 0.5, amb: '#3e4676', light: '#ffc888', lightLats: [-0.95, 0.95], lightStep: 300, lightA: 0.45, clear: true, objs, paint, lanes, deck: 'stone', holeTrees: false,
    // the causeway's balustrades are 1228 long (~3 s): something every ~250, staggered so a transfer pays
    bridgeItems: { min: 900, a: 'tok240,bar500,tok760,gap980:80', b: 'bar300,tok560,gap760:80,tok1040' },
    edge: [{ m: ['tn_rt_cave_shard0', 'tn_rt_cave_shard1', 'tn_rt_cave_shard2', 'snowrock1'], d0: 6, rows: 3, gap: 20, skip: 0.2 }] } };
}
townPiece({
  id: 'rt_cave', name: 'Hollow Causeway', rule: 'levels', len: RTC_LEN, w: RTC_W, tod: 'day',
  what: 'A dark cavern split by a black gulf. Ride the old causeway, a narrow lamp-lit span over the void with rope rails along its edges (fast, and a fall if you leave it), or the wide cavern floor beside it, weaving giant bronze-capped columns (safe, slow). The two swap sides halfway.',
  build: rtcBuild,
});
