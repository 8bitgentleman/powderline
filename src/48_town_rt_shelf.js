// ==== 48_town_rt_shelf.js ====
// Shelf Start (Rime Temple room 1, rule 'route'). The station on the ice shelf, under the midnight sun, where the run
// leaves from. The idea from the reference: the start's flat shoreline with a second line running beside and above the
// main one. Ours:
//   The pad: red station huts on stilts, a radar dome, aerial masts, the station's octagon painted on the snow.
//   Then a pressure ridge runs down the left side for most of the room: a narrow crest of bare blue ice between two
//   rows of upthrust ice blocks, with rollers along it. On the crest you go faster (bare ice, rollers to pop), but it
//   is narrow and the blocks are solid. Below it, the open flat: the station's clutter (a dead snowcat, fuel drums,
//   sledges, a fuel line as a curved rail) to weave or jib. Get on at the head, bail off at the mid gap, or ride it out.
// Models (tn_rt_shelf_*): hut (a red module on stilts), radome (a white dome on a frame), mast (an aerial, no
// collision), cat (an abandoned snowcat), drum (fuel drums in a cluster), sledge (a cargo sledge).

const RTF_LEN = 4600, RTF_W = 340, RTF_RIDGE = [700, 3700], RTF_CREST = [-160, -92], RTF_GAP = 2150;
def('tn_rt_shelf_hut', { N: 32, col: 12, outline: 'soft', night: true }, (n) => {
  const v = new Vox(36, 20, 22);
  for (const x of [2, 16, 31]) for (const y of [2, 16]) v.box(x, y, 0, x + 2, y + 2, 6, 0x4a4e5a); // the stilts
  v.box(0, 0, 6, 36, 20, 19, (x, y, z) => z === 6 || z === 18 ? 0x8a2a22 : (x % 9 === 0 ? 0xa83428 : (z === 12 ? 0xe8e4dc : 0xc83c2c)));
  for (const x of [6, 15, 24]) v.box(x, 0, 11, x + 4, 1, 15, n ? 0xffe0a0 : 0x3a4a60, n ? 2 : 1), v.box(x, 19, 11, x + 4, 20, 15, n ? 0xffe0a0 : 0x3a4a60, n ? 2 : 1);
  v.box(30, 0, 7, 34, 1, 16, 0x6a2a22); // the door
  v.box(0, 0, 19, 36, 20, 20, 0x9a9ea8);
  rtSnowCap(v, 61, 0.7);
  return prHazard(v, 3);
});
def('tn_rt_shelf_radome', { N: 24, col: 14, outline: 'soft' }, () => {
  const v = new Vox(36, 36, 44);
  for (const [x, y] of [[4, 4], [30, 4], [4, 30], [30, 30]]) v.line(x, y, 0, 18, 18, 14, 0x6a6e7a), v.box(x - 1, y - 1, 0, x + 2, y + 2, 2, 0x4a4e5a);
  v.box(8, 8, 12, 28, 28, 15, 0x8a8e9a);
  for (let z = 14; z < 44; z++) for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) {
    const d = Math.hypot(x - 17.5, y - 17.5, z - 29); if (d > 15) continue;
    const a = Math.atan2(y - 17.5, x - 17.5), u = Math.floor(a * 6 / Math.PI + 6), w = Math.floor((z - 14) / 5);
    v.set(x, y, z, ((u + w) & 1) ? 0xf2f2f4 : 0xe2e4ea);
  }
  rtSnowCap(v, 62, 0.4);
  return prHazard(v, 2);
});
def('tn_rt_shelf_mast', { N: 8, col: 0, outline: 'soft', shadow: true }, () => {
  const v = new Vox(6, 6, 50);
  v.box(2, 2, 0, 4, 4, 48, (x, y, z) => (z >> 2) & 1 ? 0xe8e4dc : 0xc83c2c);
  v.box(0, 2, 40, 6, 4, 41, 0x4a4e5a); v.box(2, 0, 34, 4, 6, 35, 0x4a4e5a); v.set(2, 2, 48, 0xff5040, 2);
  return v;
});
def('tn_rt_shelf_cat', { N: 32, col: 9, outline: 'soft' }, () => {
  const v = new Vox(30, 18, 16);
  for (const y of [0, 13]) v.box(0, y, 0, 30, y + 5, 5, (x, yy, z) => (x + z) % 3 ? 0x2a2a30 : 0x4a4a52); // the tracks
  v.box(3, 4, 4, 27, 14, 9, 0xe8762a); // the body
  v.box(14, 3, 9, 26, 15, 15, (x, y, z) => z > 10 && z < 14 && (x === 14 || x === 25 || y === 3 || y === 14) ? 0x3a4a60 : 0xf08a3c); // the cab
  v.box(0, 2, 2, 3, 16, 6, 0xb8bcc6); // the blade
  v.cut(18, 3, 11, 22, 4, 14); // a window gone
  return prHazard(v.snow(0.75, 63), 2);
});
def('tn_rt_shelf_drum', { N: 16, col: 4, outline: 'soft' }, () => {
  const v = new Vox(14, 12, 9);
  for (const [cx, cy, c] of [[3.5, 3.5, 0x2a6ab0], [10, 3.5, 0xc83c2c], [6.5, 9, 0x2a6ab0]]) v.cyl(cx, cy, 0, 8, 3, (x, y, z) => z === 2 || z === 6 ? 0x1a3a60 : c);
  return v.snow(0.6, 64);
});
def('tn_rt_shelf_sledge', { N: 24, col: 6, outline: 'soft' }, () => {
  const v = new Vox(24, 12, 8);
  for (const y of [1, 10]) v.box(0, y, 0, 24, y + 1, 1, 0x4a4e5a), v.box(0, y, 1, 1, y + 1, 3, 0x4a4e5a);
  v.box(2, 0, 2, 22, 12, 3, 0x8a6a42);
  v.box(4, 1, 3, 13, 11, 8, 0x4a7aa0); v.box(14, 2, 3, 21, 10, 6, 0x3a6a42); // crates under a tarp
  return v.snow(0.7, 65);
});
function rtfBuild() {
  const hw = RTF_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, rnd = mulberry32(101), [R0, R1] = RTF_RIDGE, [C0, C1] = RTF_CREST;
  const ev = [[0, `w${RTF_W} g0.24 t:pack`]];
  // ---- the pad: huts and the dome off to the sides, masts, the start between them
  for (const [d, l, r] of [[60, 120, 0], [120, -130, 0.1], [330, 132, -0.1], [420, -136, 0]]) put('tn_rt_shelf_hut', d, l, r + Math.PI / 2);
  put('tn_rt_shelf_radome', 220, hw + 30, 0, { fl: NC }); put('tn_rt_shelf_radome', 560, -hw - 34, 0, { fl: NC });
  for (const [d, l] of [[20, 86], [200, -90], [480, 96], [640, -hw + 10]]) put('tn_rt_shelf_mast', d, l, 0, { fl: NC });
  // ---- the pressure ridge: a narrow crest of bare ice between rows of upthrust blocks (tors), rollers along it.
  // In at its head (open), out at the mid gap or the foot
  ev.push([R0, `t${R1 - R0}:ice@${C0},${C1}`]);
  for (let d = R0 + 60; d < R1; d += 34 + ((d * 7) % 11)) {
    if (Math.abs(d - RTF_GAP) < 110) continue; // the bail-out gap
    const k = (d / 34) | 0;
    ev.push([d, `T${12 + (k % 3) * 3}@${C1 + 8}^${12 + (k % 4) * 3}:ice`]);
    ev.push([d + 17, `T${14 + (k % 2) * 4}@${C0 - 10}^${16 + (k % 3) * 4}:ice`]);
  }
  for (let d = R0 + 260; d < R1 - 100; d += 300) if (Math.abs(d - RTF_GAP) > 140) ev.push([d + 5, `U30@${(C0 + C1) / 2}^7`]);
  // ---- the flat: the station's clutter, a curved fuel-line rail, a drift to pop
  for (const [d, l, m] of [[1000, 30, 'tn_rt_shelf_cat'], [1300, 110, 'tn_rt_shelf_drum'], [1480, -40, 'tn_rt_shelf_sledge'], [1900, 70, 'tn_rt_shelf_drum'],
    [2500, 0, 'tn_rt_shelf_sledge'], [2700, 120, 'tn_rt_shelf_cat'], [3100, -30, 'tn_rt_shelf_drum'], [3350, 90, 'tn_rt_shelf_sledge'], [3900, -60, 'tn_rt_shelf_drum']]) put(m, d, l, rnd() * TAU);
  ev.push([1600, 'R420@40,70,100,80^4,5,5,4:gold'], [2300, 'J1@60'], [2950, 'R360@-20,10,40^4,5,4:gold'], [4100, 'K2@0']);
  for (const [d, l] of [[1700, 142], [3000, 150]]) put('tn_rt_shelf_hut', d, l, Math.PI / 2 + 0.2);
  // the fuel line's pipe runs on from each rail's end along the snow, look only
  const paint = (ds, lat, cs) => {
    // the station's octagon on the pad, in bronze-orange paint scoured by wind
    const dx = Math.abs(ds - 260), dy = Math.abs(lat), oct = Math.max(dx, dy, (dx + dy) / 1.42);
    if (oct < 70 && oct > 58 || oct < 30 && oct > 24) { if (hashf(Math.floor(ds / 3), Math.floor(lat / 3), 66) < 0.25) return; const c = RT.bronze[(oct / 6 | 0) % 3]; cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return; }
    // the crest: blue bare ice, cracked (the lane paints its own seam; this adds cracks and wind-blown snow streaks)
    if (ds > R0 && ds < R1 && lat > C0 && lat < C1) {
      const qd = Math.floor(ds / 3), ql = Math.floor(lat / 3);
      if (Math.abs(((ds * 0.13 + lat * 0.7) % 23) - 11) < 0.7 && hashf(qd >> 2, ql, 67) < 0.7) { cs[0] *= 0.7; cs[1] *= 0.8; cs[2] *= 0.9; }
      else if (vnoise(ds * 0.004, lat * 0.08, 68) > 0.62) { cs[0] = 248; cs[1] = 250; cs[2] = 252; }
      return;
    }
    // the flat: the shelf's wind-packed snow, sastrugi in long shallow ridges, snowcat tracks
    const n = vnoise(ds * 0.006, lat * 0.05, 69); cs[0] *= 0.96 + n * 0.04; cs[1] *= 0.97 + n * 0.03;
    if (Math.abs(Math.abs(lat - 40 - 30 * Math.sin(ds * 0.002)) - 12) < 2 && ds > 700) { cs[0] *= 0.9; cs[1] *= 0.92; cs[2] *= 0.95; }
  };
  return { ev, room: { col: '#fffaf4', tint: 0.18, pat: 'powder', offTint: 0.22, amb: '#fff0e2', clear: true, objs, paint,
    lanes: [{ l0: C0, l1: C1, boost: 0.06, ds0: R0, ds1: R1 }],
    edge: [{ m: ['seracglow', 'snowrock1', 'serac'], d0: 12, rows: 2, gap: 28, skip: 0.25, ds0: 600 }] } };
}
townPiece({
  id: 'rt_shelf', name: 'Shelf Start', rule: 'route', len: RTF_LEN, w: RTF_W, tod: 'day',
  what: 'Leave the polar station on its ice shelf. A pressure ridge runs down the left: a narrow fast crest of bare ice between solid blocks, with rollers. Or take the flat below through the station clutter.',
  build: rtfBuild,
});
