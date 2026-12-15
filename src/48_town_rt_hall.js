// ==== 48_town_rt_hall.js ====
// Pillar Hall (Rime Temple room 3, rule 'jib'). The temple's great hall, its roof long gone, snow to the column bases.
// The idea from the reference: the temple's columns in rows. Ours:
//   Three aisles. Two inner rows of columns (lat +-72, a gap every other bay so you can switch aisle) split the hall.
//   The NAVE (middle) is the jib line: toppled columns lie down it, straight and on a slant, end to end with short
//   hops between, so you chain grind to grind down the hall (a gold rail along each crown); two sets of steps drop the
//   nave a little, and a down-rail runs off each. The SIDE AISLES are the air line: kickers and wind lips off drifted
//   rubble, cold bronze braziers to weave. Lintels still span the hall on some bays: you pass under them.
// Models (tn_rt_hall_*): brazier (a cold bronze octagon brazier), runner (no: the nave paving is painted).

const RTH_LEN = 5200, RTH_W = 290, RTH_IN = 72;
// a cold brazier: a square stone plinth, a wide bronze octagon bowl gone green at the lip, old ash under snow in it.
// 14 x 14 x 11
def('tn_rt_hall_brazier', { N: 16, col: 5, outline: 'soft' }, () => {
  const v = new Vox(14, 14, 11);
  v.box(3, 3, 0, 11, 11, 5, (x, y, z) => z === 2 ? RT.carve : rtPick(RT.stone, x + y + z, 29));
  for (let z = 5; z < 10; z++) for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
    const r = [4.5, 5.8, 6.6, 7, 7][z - 5]; if (!rtOct(x, y, 7, 7, r)) continue;
    if (z > 6 && rtOct(x, y, 7, 7, r - 1.2)) continue;
    v.set(x, y, z, z === 9 ? rtPick(RT.verd, x + y, 30) : rtPick(RT.bronze, x * 2 + z, 31));
  }
  v.box(1, 1, 7, 13, 13, 9, (x, y, z) => rtOct(x, y, 7, 7, 5.6) ? (z === 7 ? 0x3a3238 : hashf(x, y, 32) < 0.25 ? 0x4a4048 : MT.snow) : -1, 3);
  return prHazard(v, 2);
});
function rthBuild() {
  const hw = RTH_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, rnd = mulberry32(307);
  const ev = [[0, `w${RTH_W} g0.27 t:pack`]];
  // the two inner rows: a column every 128, every third bay left open (stumps instead, low and solid) so you can cross
  for (let d = 160, k = 0; d < RTH_LEN - 200; d += 128, k++) for (const sd of [-1, 1]) {
    const open = (k + (sd > 0 ? 1 : 0)) % 3 === 2; if (open) continue;
    put(k % 7 === 3 ? 'tn_rt_stump' + (k & 1) : 'tn_rt_pillar' + (k % 4 === 1 ? 2 : 0), d, sd * RTH_IN);
  }
  // the outer colonnade along both walls, tall, with lintels joining them to the inner rows on four bays
  for (let d = 96; d < RTH_LEN + 120; d += 64) for (const sd of [-1, 1]) put('tn_rt_pillar1', d, sd * (hw + 8));
  for (const d of [160 + 128 * 6, 160 + 128 * 15, 160 + 128 * 24, 160 + 128 * 33]) rtGateway(put, d, [-hw - 8, -RTH_IN, RTH_IN, hw + 8]);
  // ---- the nave: chains of toppled columns ----
  // phrase 1: straight, slant right, straight
  rtFallenJib(put, ev, 300, -24, 4, 0);
  rtFallenJib(put, ev, 470, 0, 4, 1, 40);
  rtFallenJib(put, ev, 640, 24, 3, 0);
  // phrase 2 after a short rest: slant left into a long straight, then the first nave steps with a down-rail
  rtFallenJib(put, ev, 1150, 40, 4, 1, -20);
  rtFallenJib(put, ev, 1320, -28, 5, 0);
  ev.push([1600, 'D16:48@-60,60'], [1594, 'R90@0,0,0,0^9,9,8,6:gold']);
  // phrase 3: a zigzag of three short slants
  rtFallenJib(put, ev, 2050, -36, 3, 0, 0); rtFallenJib(put, ev, 2180, 4, 3, 1, 40); rtFallenJib(put, ev, 2310, 36, 3, 0, -4);
  // phrase 4: two side by side (pick one, or hop across between them), then the second nave steps
  rtFallenJib(put, ev, 2850, -34, 5, 1); rtFallenJib(put, ev, 2900, 30, 5, 0);
  ev.push([3200, 'D16:48@-60,60'], [3194, 'R90@0,0,0,0^9,9,8,6:gold']);
  // phrase 5: the longest chain, curving through the last bays (four slants that bend the line)
  rtFallenJib(put, ev, 3650, -30, 3, 0, -6); rtFallenJib(put, ev, 3770, -2, 3, 1, 26); rtFallenJib(put, ev, 3890, 30, 3, 0, 30); rtFallenJib(put, ev, 4010, 26, 4, 1, -10);
  // braziers on the nave's rests
  for (const [d, l] of [[900, -30], [960, 34], [1850, 0], [2600, -20], [3450, 24], [4500, -26], [4560, 26]]) put('tn_rt_hall_brazier', d, l);
  // ---- the side aisles: air ----
  ev.push([520, 'K1@-112'], [1250, 'J1@112'], [1900, 'K2@-112'], [2700, 'K1@112'], [3550, 'J2@-110'], [4300, 'K2@110']);
  for (const [d, l] of [[1220, 112], [3520, -110]]) put('tn_rt_stump' + (d & 1), d - 26, l - Math.sign(l) * 14);
  for (const [d, l] of [[800, 110], [1500, -112], [2300, 110], [3050, -112], [3900, 112], [4700, -110]]) put('tn_rt_hall_brazier', d, l);
  // ---- beyond the walls: snowed-in rubble, broken columns, lantern stubs ----
  for (const sd of [-1, 1]) for (let d = 20; d < RTH_LEN + 200; d += 40 + rnd() * 34) {
    const q = rnd(), l = sd * (hw + 40 + rnd() * 120);
    put(q < 0.35 ? 'tn_rt_stump' + ((rnd() * 2) | 0) : q < 0.55 ? 'tn_rt_cheek' : q < 0.7 ? 'tn_rt_fallen' + ((rnd() * 2) | 0) : 'snowrock' + ((rnd() * 3) | 0), d, l, rnd() * TAU, q >= 0.55 && q < 0.7 ? { fl: NC } : undefined);
  }
  const paint = (ds, lat, cs) => {
    // the nave runner: long flags down the middle, a carved border, octagon studs every 600 in bronze
    const a = Math.abs(lat), n = vnoise(ds * 0.014, lat * 0.03, 61);
    const sd = ds % 600, oct = Math.max(Math.abs(sd - 300), a, (Math.abs(sd - 300) + a) / 1.42);
    if (oct < 18) { const c = oct > 14 ? RT.bronze[(oct | 0) % 3] : RT.verd[((ds / 5 | 0) + (lat / 5 | 0)) % 3]; if (n < 0.75) { cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; } return; }
    if (a < 58 && n > RT_PAL.pave - 0.14 || n > RT_PAL.pave + 0.1) {
      const border = a > 52, b = Math.floor(ds / 40), c = border ? RT.stoneB[1] : rtPick(RT.stone, b * 3 + (lat > 0 ? 1 : 0), 62), k = n > RT_PAL.pave - 0.06 ? 0.8 : 0.35;
      if (!border && (ds % 40 < 1.2 || Math.abs(a) < 0.8)) { cs[0] -= 60 * k; cs[1] -= 60 * k; cs[2] -= 52 * k; return; }
      cs[0] += (((c >> 16) & 255) - cs[0]) * k; cs[1] += (((c >> 8) & 255) - cs[1]) * k; cs[2] += ((c & 255) - cs[2]) * k; return;
    }
    // the column rows' bases: trodden grey rings in the snow (paint only)
    if (Math.abs(a - RTH_IN) < 14 && ((ds - 160) % 128 + 128) % 128 < 14) { cs[0] *= 0.94; cs[1] *= 0.94; cs[2] *= 0.96; }
  };
  return { ev, room: rtLook({ col: '#fbf7f4', tint: 0.2, pat: 'powder', offTint: 0.25, amb: '#fff0e6', clear: true, objs, paint }) };
}
townPiece({
  id: 'rt_hall', name: 'Pillar Hall', rule: 'jib', len: RTH_LEN, w: RTH_W, tod: 'day',
  what: 'The roofless great hall in three aisles. Toppled columns lie down the middle aisle end to end (straight, slanted, zigzag): chain grind to grind. The side aisles are kickers and wind lips. Switch aisle through the gaps in the column rows.',
  build: rthBuild,
});
