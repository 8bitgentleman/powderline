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
// ---- the colossi (Matt 2026-12-15: "statues you ride up and jump off") ----
// A seated guardian, as tall as the hall, beyond the side wall: an octagon helmet in bronze, broad shoulders, its arm
// reaching out over the wall into the aisle. Model x runs down the run, y across it (+y toward the run at rot 0 on the
// left side). 48 x 60 x 64
function vRtColossus() {
  const v = new Vox(48, 60, 64), st = (x, y, z) => rtPick(RT.stone, (x >> 2) + (z >> 2) * 3 + (y >> 3), 41);
  v.box(2, 4, 0, 46, 56, 6, (x, y, z) => z === 5 ? RT.stoneB[0] : rtAshlar(x + y, z, 42)); // the plinth
  v.ell(24, 30, 10, 20, 24, 9, st); // the crossed legs
  for (let z = 14; z < 44; z++) { const t = (z - 14) / 30, rx = 11 - 2 * t, ry = 15 + 4 * t; v.ell(26, 30, z, rx, ry, 0.6, st); } // the torso, wider at the shoulders
  v.ell(26, 30, 43, 9, 21, 4, st); // the shoulders
  v.ell(27, 30, 52, 8, 8, 7, (x, y, z) => z > 52 ? -1 : st(x, y, z)); // the head
  for (let z = 52; z < 62; z++) for (let y = 0; y < 60; y++) for (let x = 0; x < 48; x++) { // the helmet: a stepped bronze octagon
    const r = 9.5 - (z - 52) * 0.7; if (!rtOct(x, y, 27, 30, r)) continue;
    v.set(x, y, z, z > 58 ? rtPick(RT.verd, x + y, 43) : z === 52 ? RT.bronzeD : rtPick(RT.bronze, x + y * 2 + z, 44));
  }
  v.box(33, 27, 48, 35, 33, 51, RT.carve); // the face's brow, looking down the run
  // the far arm resting on its knee; the near arm reaches toward the run (out of the model through +y, the arm model goes on)
  v.line(26, 12, 42, 30, 10, 20, (x, y, z) => st(x, y, z)); v.ell(30, 10, 18, 4, 4, 3, st);
  for (let k = 0; k < 6; k++) v.ell(27 + k, 48 + k * 2, 40 - k * 5, 4.5, 4.5, 4, st);
  rtSnowCap(v, 45, 0.6);
  return prHazard(v, 3);
}
def('tn_rt_colossus', { N: 32, col: 18, outline: 'soft' }, () => vRtColossus());
// the fallen colossus's carved parts, standing proud of its painted body (U...:giant) so it reads from above: the
// helmeted head lying face up (you launch off it), the hands at its sides, the feet uphill. Look only
def('tn_rt_giant_head', { N: 32, outline: 'soft' }, () => { // 30 (along) x 32 x 14
  const v = new Vox(30, 32, 14);
  v.ell(15, 16, 4, 13, 13, 9, (x, y, z) => rtPick(RT.stone, x + z, 50));
  for (let z = 4; z < 14; z++) for (let y = 0; y < 32; y++) for (let x = 0; x < 30; x++) { // the helmet over the crown
    if (x < 13 || !rtOct(x, y, 15, 16, 14.5 - Math.max(0, z - 8) * 1.6)) continue;
    v.set(x, y, z, z > 11 ? rtPick(RT.verd, x + y, 51) : rtPick(RT.bronze, x + y + z, 52));
  }
  v.box(4, 14, 9, 9, 18, 12, RT.carve); v.box(9, 9, 10, 11, 13, 11, RT.carve); v.box(9, 19, 10, 11, 23, 11, RT.carve); // nose, eyes
  return v.snow(0.2, 53);
});
def('tn_rt_giant_hand', { N: 24, outline: 'soft' }, () => { // 22 x 14 x 8, fingers toward +x
  const v = new Vox(22, 14, 8);
  v.ell(7, 7, 3, 7, 6, 4, (x, y, z) => rtPick(RT.stone, x + z, 54));
  for (const y of [2, 5, 8, 11]) for (let x = 12; x < 20 + (y === 5 || y === 8 ? 2 : 0); x++) v.ell(x + 0.5, y + 0.5, 2, 0.6, 1.5, 2, (xx) => (xx % 5) ? rtPick(RT.stone, xx, 55) : RT.carve);
  v.box(0, 2, 0, 3, 12, 6, RT.bronze[1]); // a cuff
  return v.snow(0.25, 56);
});
def('tn_rt_giant_foot', { N: 24, outline: 'soft' }, () => { // 12 x 12 x 18, toes up
  const v = new Vox(12, 12, 18);
  v.box(2, 2, 0, 10, 10, 12, (x, y, z) => rtPick(RT.stone, z + x, 57)); v.ell(6, 6, 13, 4.5, 4.5, 4, (x, y, z) => rtPick(RT.stone, z, 58));
  v.box(1, 1, 0, 11, 11, 2, RT.bronze[0]); // a sandal strap of bronze
  return rtSnowCap(v, 59, 0.5);
});
// a fallen colossus in an aisle (U...:giant: ride up its legs, off its head), its seated twin still watching from
// beyond the wall beside it; side sd (-1 left, +1 right), the giant's middle at ds, lat
function rtColossus(put, ev, ds, lat, sd, hw) {
  const L = 190, W = L * 0.225;
  ev.push([ds, `U${L}@${lat}^24:giant`]);
  put('tn_rt_giant_head', ds + L * 0.33, lat, 0, { fl: OB_NOCOL, low: true, oz0: 2 });
  for (const e of [-1, 1]) { put('tn_rt_giant_hand', ds - L * 0.02, lat + e * (W + 2), 0, { fl: OB_NOCOL, low: true, oz0: 8 }); put('tn_rt_giant_foot', ds - L * 0.47, lat + e * 13, 0, { fl: OB_NOCOL, low: true }); }
  put('tn_rt_colossus', ds - 60, sd * (hw + 30), sd < 0 ? 0 : Math.PI);
}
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
  rtCaveIn(put, ev, 1600, -60, 60, 16, 2); ev.push([1594, 'R90@0,0,0,0^9,9,8,6:gold']); // the nave floor gives way under you
  // phrase 3: a zigzag of three short slants
  rtFallenJib(put, ev, 2050, -36, 3, 0, 0); rtFallenJib(put, ev, 2180, 4, 3, 1, 40); rtFallenJib(put, ev, 2310, 36, 3, 0, -4);
  // phrase 4: two side by side (pick one, or hop across between them), then the second nave steps
  rtFallenJib(put, ev, 2850, -34, 5, 1); rtFallenJib(put, ev, 2900, 30, 5, 0);
  ev.push([3200, 'D16:48@-60,60'], [3194, 'R90@0,0,0,0^9,9,8,6:gold']);
  // phrase 5: the longest chain, curving through the last bays (four slants that bend the line)
  rtFallenJib(put, ev, 3650, -30, 3, 0, -6); rtFallenJib(put, ev, 3770, -2, 3, 1, 26); rtFallenJib(put, ev, 3890, 30, 3, 0, 30); rtFallenJib(put, ev, 4010, 26, 4, 1, -10);
  // braziers on the nave's rests
  for (const [d, l] of [[900, -30], [960, 34], [2600, -20], [3450, 24], [4500, -26], [4560, 26]]) put('tn_rt_hall_brazier', d, l);
  // ---- the side aisles: air ----
  ev.push([520, 'K1@-112'], [1250, 'J1@112'], [2700, 'K1@112'], [3550, 'J2@-110']);
  // two fallen colossi lie down the aisles: ride up the legs onto the chest and launch off the head
  rtColossus(put, ev, 2250, -110, -1, hw); rtColossus(put, ev, 4250, 110, 1, hw);
  for (const [d, l] of [[1220, 112], [3520, -110]]) put('tn_rt_stump' + (d & 1), d - 26, l - Math.sign(l) * 14);
  for (const [d, l] of [[800, 110], [1500, -112], [2300, 110], [3050, -112], [3900, 112], [4700, -110]]) put('tn_rt_hall_brazier', d, l);
  // ---- beyond the walls: snowed-in rubble, broken columns, lantern stubs ----
  for (const sd of [-1, 1]) for (let d = 20; d < RTH_LEN + 200; d += 40 + rnd() * 34) {
    const q = rnd(), l = sd * (hw + 40 + rnd() * 120);
    put(q < 0.35 ? 'tn_rt_stump' + ((rnd() * 2) | 0) : q < 0.55 ? 'tn_rt_cheek' : q < 0.7 ? 'tn_rt_fallen' + ((rnd() * 2) | 0) : 'snowrock' + ((rnd() * 3) | 0), d, l, rnd() * TAU, q >= 0.55 && q < 0.7 ? { fl: NC } : undefined);
  }
  const paint = (ds, lat, cs) => {
    // the nave runner: long flags down the middle, a carved border, octagon studs every 600 in bronze
    const a = Math.abs(lat), qd = Math.floor(ds / 3) * 3, ql = Math.floor(lat / 3) * 3, n = vnoise(qd * 0.014, ql * 0.03, 61) + (hashf(qd, ql, 63) - 0.5) * 0.06; // drift edges in 3 u cells, ragged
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
  // the bots: the pro rides its rail plan; the others keep to the aisle they are in (the column rows only open every
  // third bay, and a slow rider cutting across them hits a column), which puts them over a colossus in a side aisle
  // (before the first column, ds 160: head for an aisle only while there is still room to get round it)
  const inNave = (ds, r) => Math.abs(r.lat) < RTH_IN && (ds >= 200 || (ds > 0 && RTH_IN + 14 - Math.abs(r.lat) > (160 - ds) * 0.35));
  const botPath = (ds, look, r, skill) => skill === 'pro' ? null : inNave(ds, r) ? clamp(r.lat, -RTH_IN + 22, RTH_IN - 22) : ds < 200 ? null : Math.sign(r.lat) * (RTH_IN + hw) / 2;
  return { ev, room: rtLook({ col: '#fbf7f4', tint: 0.2, pat: 'powder', offTint: 0.25, amb: '#fff0e6', clear: true, objs, paint, botPath, botSolids: rtBotSolids(objs, hw, q => q.m === 'tn_rt_hall_brazier' && Math.abs(q.lat) < RTH_IN) }) };
}
townPiece({
  id: 'rt_hall', name: 'Pillar Hall', rule: 'jib', len: RTH_LEN, w: RTH_W, tod: 'day',
  what: 'The roofless great hall in three aisles. Toppled columns lie down the middle aisle end to end (straight, slanted, zigzag): chain grind to grind. The side aisles are kickers and wind lips. Switch aisle through the gaps in the column rows.',
  build: rthBuild,
});
