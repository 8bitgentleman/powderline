// ==== 48_town_rt_drop.js ====
// Temple Drop (Rime Temple room 4, rule 'commit'). The first-third signature moment: the temple's altar platform ends
// in the air over the station's dig. The idea from the reference: the 311 unit jump off the temple into the cavern,
// 300 lower. Ours:
//   A paved approach between giant columns and cold braziers to the altar: a huge bronze octagon set in the floor.
//   Past it the platform's middle ends at a cliff, 60 down (a partial D across the middle third), with a big kicker
//   on its lip: tuck and send it, and you fly the dig to land far down the slope. Either side, behind cheek walls, the
//   old stairways ride down the same height over 600 units: safe and slow. You choose at the altar.
//   Below: the excavation's mouth, the station's gear left where it stood (a winch tripod, crates, work lamps),
//   narrowing between ice walls into the cavern.
// Models (tn_rt_drop_*): tripod (the dig's winch tripod), crate (a station crate stencilled with the octagon),
// worklamp (a lamp mast, dead by day, lit when the cavern's amb is dark).

const RTD_LEN = 3000, RTD_W = 300, RTD_LIP = 1250, RTD_H = 60;
def('tn_rt_drop_tripod', { N: 24, col: 5, outline: 'soft' }, () => {
  const v = new Vox(18, 18, 30);
  for (const [x, y] of [[1, 1], [16, 3], [6, 16]]) v.line(x, y, 0, 9, 9, 27, 0xc8402e);
  v.box(7, 7, 26, 11, 11, 29, 0x3a3e4a); v.box(8, 8, 8, 10, 10, 26, 0x5a5e6a); // the cable down the middle
  v.box(6, 6, 0, 12, 12, 2, 0x5a5e6a); // the bucket at the foot
  return prHazard(v.snow(0.5, 33), 3);
});
def('tn_rt_drop_crate', { N: 16, col: 5, outline: 'soft' }, () => {
  const v = new Vox(12, 10, 9);
  v.box(0, 0, 0, 12, 10, 8, (x, y, z) => x === 0 || x === 11 || y === 0 || y === 9 || z === 0 || z === 7 ? 0x3a5a7a : 0x4a7aa0);
  for (let y = 2; y < 8; y++) for (let z = 2; z < 7; z++) if (rtOct(y, z, 5, 4.5, 2.6) && !rtOct(y, z, 5, 4.5, 1.6)) { v.set(0, y, z, RT.lemon); v.set(11, y, z, RT.lemon); }
  v.box(0, 0, 8, 12, 10, 9, (x, y) => hashf(x, y, 34) < 0.7 ? MT.snow : -1, 3);
  return v;
});
def('tn_rt_drop_worklamp', { N: 16, col: 2, outline: 'soft', night: true }, (n) => {
  const v = new Vox(8, 8, 30);
  for (const [x, y] of [[0, 0], [7, 0], [3, 7]]) v.line(x, y, 0, 4, 4, 8, 0x4a4e5a);
  v.box(3, 3, 8, 5, 5, 26, 0x5a5e6a);
  v.box(1, 2, 26, 7, 6, 29, 0x2a2e38); v.box(1, 6, 26, 7, 7, 29, n ? 0xfff0c8 : 0xc8ccd6, n ? 2 : 1);
  return prHazard(v, 2);
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, { tn_rt_drop_worklamp: { c: '#fff0d0', dz: 26, sz: 1.1, a: 0.35 } });
// a floor slab over a cave-in (objs fall, 62_fx): a thin plate of paving held up at the old floor's height (oz0) over
// the fallen stretch, so the floor looks whole until it gives way. 24 x 24 x 3, cracked flags on top
def('tn_rt_slab', { N: 4, outline: false, shadow: false }, () => {
  const v = new Vox(24, 24, 3);
  v.box(0, 0, 0, 24, 24, 2, RT.stoneD);
  v.box(0, 0, 2, 24, 24, 3, (x, y) => x === 0 || y === 0 ? RT.stoneB[0] : Math.abs(x - y * 0.6 - 4) < 0.8 || Math.abs(x + y - 30) < 0.7 ? RT.stoneD : rtPick(RT.stone, (x >> 3) + (y >> 3) * 3, 61));
  return v;
});
// a cave-in: a D drop across lats [l0, l1] at ds, and slabs over the fallen stretch that give way as you arrive,
// the ones nearest your line first and outward in a ripple
function rtCaveIn(put, ev, ds, l0, l1, h, rows) {
  ev.push([ds, `D${h}:30@${l0},${l1}`]);
  for (let k = 0; k < rows; k++) for (let l = l0 + 12; l <= l1 - 12; l += 24) {
    put('tn_rt_slab', ds + 14 + k * 24, l, 0, { fl: OB_NOCOL, low: true, oz0: h - 2, fall: { d: 150 + k * 20, drop: h + 8, delay: 0.05 * k + 0.04 * ((Math.abs(l) / 24) | 0) } });
  }
}
function rtdBuild() {
  const hw = RTD_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, rnd = mulberry32(401), CL = 104;
  const ev = [[0, `w${RTD_W} g0.26 t:pack`]];
  // the approach: giant columns in pairs, braziers between, a gateway at the altar's head
  for (const d of [150, 420, 690]) for (const sd of [-1, 1]) { put('tn_rt_pillar1', d, sd * 128); put('tn_rt_hall_brazier', d + 60, sd * 96); }
  rtGateway(put, 860, [-hw - 14, -86, 86, hw + 14], 'tn_rt_pillar1');
  // the floor gives way twice on the approach (Matt: "floor that drops out"): all the way across, then the middle
  rtCaveIn(put, ev, 380, -hw + 4, hw - 4, 14, 3);
  rtCaveIn(put, ev, 620, -72, 72, 12, 3);
  // the altar is a stepped temple at the lip of the middle third (Matt: "riding on top of temples"): ride up its grand
  // stair and fly off its top over the cliff into the dig. Cheek walls split it from the stairways either side
  ev.push([RTD_LIP - 95, 'U190@0^26:zig'], [RTD_LIP, `D${RTD_H}@-${CL - 8},${CL - 8}`]);
  for (const sd of [-1, 1]) for (let d = RTD_LIP - 140; d < RTD_LIP + 520; d += 8) put('tn_rt_cheek', d, sd * CL, 0);
  for (const sd of [-1, 1]) put('tn_rt_lantern', RTD_LIP - 160, sd * (CL + 8));
  // the stairways: step bands across each side lane every 40 down the ramp (paint only would read flat: real steps)
  const [st] = rtsStepModels(36);
  for (let d = RTD_LIP + 10; d < RTD_LIP + 560; d += 40) for (const sd of [-1, 1]) for (const l of [CL + 20, CL + 54]) put(st, d, sd * l, 0, { fl: NC, low: true });
  // the dig below: gear where the crew left it, kept off the landing (the middle, RTD_LIP+300..+900)
  for (const [d, l, m] of [[1700, -110, 'tn_rt_drop_tripod'], [1760, 118, 'tn_rt_drop_crate'], [1790, 96, 'tn_rt_drop_crate'], [2050, -70, 'tn_rt_drop_crate'],
    [2300, 60, 'tn_rt_drop_tripod'], [2380, -110, 'tn_rt_drop_crate'], [2500, 110, 'tn_rt_drop_crate']]) put(m, d, l, rnd() * TAU);
  for (let d = 1600; d < RTD_LEN + 100; d += 220) for (const sd of [-1, 1]) put('tn_rt_drop_worklamp', d + (sd > 0 ? 110 : 0), sd * (hw - 16));
  ev.push([2000, 'K1@40'], [2200, `w220`]);
  // the edges: the temple's outer wall on the platform, then ice walls of the dig closing in
  for (const sd of [-1, 1]) {
    for (let d = 0; d < RTD_LIP + 40; d += 16) put('tn_rt_balust', d, sd * (hw + 6), Math.PI / 2, { fl: NC });
    for (let d = 20; d < RTD_LIP; d += 50 + rnd() * 30) put(rnd() < 0.5 ? 'tn_rt_stump' + ((rnd() * 2) | 0) : 'tn_rt_cheek', d, sd * (hw + 40 + rnd() * 100), rnd() * TAU);
  }
  const ALT = [560, 0, 84];
  const paint = (ds, lat, cs) => {
    const dx = Math.abs(ds - ALT[0]), dy = Math.abs(lat - ALT[1]), oct = Math.max(dx, dy, (dx + dy) / 1.42), r = ALT[2];
    if (oct < r) { // the altar: rings of bronze and verdigris, a carved stone centre, snow blown into the joints
      const band = (oct / 10 | 0), c = oct < 16 ? rtPick(RT.stone, 1, 1) : band % 2 ? RT.bronze[band % 3] : RT.verd[((ds / 6 | 0) + (lat / 6 | 0)) % 3];
      if (hashf(Math.floor(ds / 3), Math.floor(lat / 3), 71) < 0.18) return;
      cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return;
    }
    if (ds < RTD_LIP) { // the platform paving, swept down the middle
      const n = vnoise(ds * 0.012, lat * 0.02, 72); if (n < 0.5 && Math.abs(lat) > 60) return;
      const c = rtPick(RT.stone, Math.floor(ds / 32) * 5 + Math.floor((lat + 600) / 32), 73), k = 0.6;
      if (ds % 32 < 1.2 || ((lat + 600) % 32) < 1.2) { cs[0] -= 50; cs[1] -= 50; cs[2] -= 44; return; }
      cs[0] += (((c >> 16) & 255) - cs[0]) * k; cs[1] += (((c >> 8) & 255) - cs[1]) * k; cs[2] += ((c & 255) - cs[2]) * k; return;
    }
    // the dig: churned grey-blue snow, tracks of the crew's sledges, cold blue ice showing at the edges
    const n = vnoise(ds * 0.03, lat * 0.03, 74); cs[0] *= 0.92 + n * 0.06; cs[1] *= 0.94 + n * 0.05; cs[2] = Math.min(255, cs[2] * 1.02);
    if (Math.abs(Math.abs(lat + 10 * Math.sin(ds * 0.01)) - 30) < 2) { cs[0] *= 0.86; cs[1] *= 0.88; cs[2] *= 0.92; }
  };
  return { ev, room: rtLook({ col: '#f6f4f8', tint: 0.2, pat: 'powder', offTint: 0.25, amb: '#ffe8d8', clear: true, objs, paint,
    edge: [{ m: ['seracglow', 'snowrock1', 'snowrock2'], d0: 10, rows: 2, gap: 26, skip: 0.2, ds0: RTD_LIP + 200 }] }) };
}
townPiece({
  id: 'rt_drop', name: 'Temple Drop', rule: 'commit', len: RTD_LEN, w: RTD_W, tod: 'day',
  what: 'The altar platform ends in the air. The middle is a 60 unit cliff with a big kicker on its lip: send it over the dig. Either side, behind cheek walls, the old stairways ride down the same height slowly.',
  build: rtdBuild,
});
