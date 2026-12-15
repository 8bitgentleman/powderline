// ==== 48_town_rt_run.js ====
// Runway (Rime Temple room 8, rule 'finish'). Out of the lab's doors into the sun, through the station's container
// yard and down its runway to the finish. The idea from the reference: the airstrip finish with a cargo plane and
// containers. Ours:
//   The container yard: stacks in chicanes, one long low row with a rail along its roof.
//   The hangar hook: the run swings right round the station's hangar in a tight hook and comes back. A big kicker at
//   the hook's head is a Corner Cut (40_course.js A): send it straight over the hangar's roof to the landing deck on
//   the runway. Tuck and pop (or a boost) makes it; fall short and you go back to before the kicker. The hook is the
//   safe way. The only corner cut on the course (Matt: sparingly, hard, must cost to miss).
//   The runway: dark strip under drifted snow, threshold bars, the centre line; the station's high-wing cargo plane
//   parked on the right, its wing over the run's edge; the bronze octagon finish arch.
// Models (tn_rt_run_*): box1/box2 (containers one and two high, three liveries), hangar (a quonset hangar along the
// kicker's flight), plane (the cargo plane, look only; its fuselage has colliders), oct (the finish arch's medallion).
// scriptSeq does not count an arc's own length, so the hook (one ev string) shifts everything after it: ev positions
// past the hook are written as real ds - RTR_HOOK (objs use real ds).

// the hook: s40, r70 on radius 220, s260, l140 on radius 220, s260, r70 on radius 220 (an arc's number is its radius)
const RTR_HOOK = Math.round(40 + 260 * 2 + 220 * (70 + 140 + 70) * Math.PI / 180), RTR_LEN = 4400 + RTR_HOOK, RTR_W = 300, RTR_K = 1500;
const RTR_LIV = [[0xc8642a, 0xa84e1e], [0x3a8a96, 0x2a6a76], [0xb8b4ac, 0x96928c]]; // bronze-orange, teal, grey
const vRtBox = (h, liv) => {
  const v = new Vox(32, 12, 12 * h), [c, d] = RTR_LIV[liv];
  for (let k = 0; k < h; k++) v.box(0, 0, k * 12, 32, 12, k * 12 + 11, (x, y, z) => x === 0 || x === 31 || z === k * 12 ? d : (x % 3 === 0 ? d : c));
  for (let k = 0; k < h; k++) for (let y = 3; y < 9; y++) for (let z = 2; z < 9; z++) if (rtOct(y, z, 6, 5.5, 3) && !rtOct(y, z, 6, 5.5, 2)) v.set(31, y, k * 12 + z, RT.lemon);
  v.box(0, 0, 12 * h - 1, 32, 12, 12 * h, (x, y) => hashf(x, y, 81 + liv) < 0.75 ? MT.snow : -1, 3);
  return prHazard(v, 3);
};
for (let liv = 0; liv < 3; liv++) for (const h of [1, 2]) def(`tn_rt_run_box${h}${liv}`, { N: 32, col: 6, outline: 'soft' }, () => vRtBox(h, liv));
def('tn_rt_run_hangar', { N: 64, outline: 'soft' }, () => {
  const v = new Vox(110, 76, 34), R = 36;
  for (let x = 0; x < 110; x++) for (let y = 0; y < 76; y++) for (let z = 0; z < 34; z++) {
    const d = Math.hypot(y - 37.5, z * 1.05); if (d > R || d < R - 2.5 && x > 2 && x < 107) continue;
    const rib = x % 12 === 0;
    v.set(x, y, z, x <= 2 || x >= 107 ? (Math.abs(y - 37.5) < 12 && z < 22 ? 0x5a5e6a : 0x8a8e9a) : rib ? 0x7a7e8a : ((x >> 2) & 1 ? 0xa8acb6 : 0x9a9ea8));
  }
  rtSnowCap(v, 82, 0.8);
  // big octagon on the roof, in the station's bronze, and a lemon strip down the ridge: the line over the top
  for (let x = 0; x < 110; x++) for (let y = 0; y < 76; y++) { let z = 33; while (z > 0 && !v.get(x, y, z)) z--; if (!z) continue;
    if (rtOct(x, y, 55, 38, 20) && !rtOct(x, y, 55, 38, 16)) v.set(x, y, z, RT.bronze[0]); else if (Math.abs(y - 37.5) < 1.2 && x % 8 < 5) v.set(x, y, z, RT.lemon); }
  return prHazard(v, 3);
});
def('tn_rt_run_plane', { N: 64, outline: 'soft' }, () => {
  const v = new Vox(112, 132, 26), W = 0xe8e6e0, G = 0xb8bcc6, B = 0x3a8a96;
  // the fuselage along x on its gear, high wings across it, a T tail, four engines under the wings
  v.ell(56, 66, 12, 52, 9, 8, (x, y, z) => z < 7 ? G : (Math.abs(z - 13) < 2 ? B : (x > 20 && x < 90 && z === 17 && (x >> 2) % 3 === 0 ? 0x3a4a60 : W)));
  v.box(4, 62, 6, 14, 70, 18, 0x2a2e38); // the cargo ramp open at the back
  v.box(100, 60, 12, 108, 72, 16, 0x3a4a60); // the cockpit glass
  for (let x = 46; x < 70; x++) for (let y = 2; y < 130; y++) { const t = Math.abs(y - 66) / 64; if (x < 46 + t * 10 || x > 70 - t * 4) continue; v.set(x, y, 19, y % 20 < 2 ? G : W); v.set(x, y, 18, G); }
  for (const y of [30, 48, 84, 102]) v.box(54, y - 3, 12, 74, y + 3, 18, (x) => x > 71 ? 0x2a2e38 : G);
  v.box(2, 66, 12, 14, 67, 26, W); for (let y = 46; y < 88; y++) for (let x = 2; x < 12; x++) v.set(x, y, 25, W);
  for (const [x, y] of [[30, 58], [30, 74], [92, 66]]) v.box(x, y, 0, x + 3, y + 2, 5, 0x2a2a30);
  v.box(1, 63, 24, 12, 70, 25, B, 1);
  for (let y = 4; y < 128; y++) for (let x = 46; x < 72; x++) if (v.get(x, y, 19) && (y < 12 || y > 120)) v.set(x, y, 19, RT.tang); // wing tips in hazard orange
  return v.snow(0.06, 83);
});
def('tn_rt_run_oct', { N: 8, col: 0, outline: 'soft', shadow: false }, () => {
  const v = new Vox(4, 44, 44);
  for (let y = 0; y < 44; y++) for (let z = 0; z < 44; z++) if (rtOct(y, z, 22, 22, 21) && !rtOct(y, z, 22, 22, 15)) v.box(0, y, z, 4, y + 1, z + 1, rtPick(RT.bronze, y + z, 84));
  for (let y = 0; y < 44; y++) for (let z = 0; z < 44; z++) if (rtOct(y, z, 22, 22, 10) && !rtOct(y, z, 22, 22, 8)) v.box(1, y, z, 3, y + 1, z + 1, RT.verd[0]);
  return v;
});
function rtrBuild() {
  const hw = RTR_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, rnd = mulberry32(801), H = RTR_HOOK, K = RTR_K, RW = K + H; // RW: where the runway's straight starts
  const ev = [[0, `w${RTR_W} g0.26 t:pack`]];
  const box = (d, l, h, r, o) => put(`tn_rt_run_box${h}${(rnd() * 3) | 0}`, d, l, r == null ? 0 : r, o);
  // ---- the container yard (250..1300); rows alternate sides so the line weaves, the railed row comes after them: chicane rows, a long low row with a rail along its roof
  for (const [d, a, b] of [[260, -hw, -40], [470, 30, hw], [1230, -hw, -50]]) for (let l = a + 8; l < b - 6; l += 14) box(d, l, l % 3 ? 2 : 1, Math.PI / 2);
  for (let d = 820; d < 1080; d += 32) box(d + 16, 90, 1, 0, { fl: NC, low: true }); // the rail on its roof is the solid part
  ev.push([820, 'R260@90^12'], [960, 'K1@-70']);
  // ---- the hangar hook: K3 + corner cut, the hook itself (one string: see the banner)
  ev.push([K - 260, 'w240 g0.3'], [K, `K3 A1520:220 s40 r70:220 s260 l140:220 s260 r70:220`]);
  // two hangars end to end in the hook's pocket, square to the flight (measured off the hook's shape with the kicker at
  // world (0, 0) flying along +x: (490, 0) is ds +285, lat -281 on the first leg, heading 64 degrees; (610, 0) is ds +1392,
  // lat -267 on the last, heading -63). Off the piste, so no colliders: only the flight goes over them
  const deg = Math.PI / 180;
  put('tn_rt_run_hangar', K + 285, -190, -64 * deg, { fl: NC }); put('tn_rt_run_hangar', K + 1392, -176, 63 * deg, { fl: NC }); // lats tuned by eye under the flight's cue
  for (const [dd, l, m] of [[278, -165, 'tn_rt_run_box20'], [1400, -151, 'tn_rt_shelf_sledge'], [1469, -137, 'tn_rt_shelf_drum']]) put(m, K + dd, l, rnd() * TAU, { fl: NC });
  for (const [dd, l] of [[120, -70], [180, 70], [520, 80], [900, -60], [1200, 70]]) put('tn_rt_shelf_drum', K + dd, l, rnd() * TAU);
  // ---- the runway (from RW): the plane on the right, wing over the edge; containers on the left; the arch
  ev.push([RW + 160 - H, `w${RTR_W} g0.24`], [RW + 900 - H, 'J1@-90'], [RW + 1500 - H, 'K1@40']);
  put('tn_rt_run_plane', RW + 700, hw + 12, Math.PI, { fl: NC });
  for (let d = RW + 650; d < RW + 760; d += 12) put('tn_rt_lab_stop', d, hw + 12);
  for (const d of [RW + 300, RW + 1250, RW + 1700]) { box(d, -hw - 20, 2, 0); box(d + 34, -hw - 24, 1, 0.1); }
  for (let d = RW; d < RTR_LEN - 100; d += 90) for (const sd of [-1, 1]) if (sd < 0 || Math.abs(d + 45 - (RW + 700)) > 90) put('tn_rt_lantern', d + (sd > 0 ? 45 : 0), sd * (hw - 6), 0, { fl: NC, low: true });
  const ARCH = RTR_LEN - 420;
  rtGateway(put, ARCH, [-hw - 10, -84, 84, hw + 10], 'tn_rt_pillar0');
  put('tn_rt_run_oct', ARCH, 0, 0, { fl: NC, oz0: 20 });
  const paint = (ds, lat, cs) => {
    if (ds < RW) { // the yard: churned, ploughed snow with tracks
      const n = vnoise(ds * 0.02, lat * 0.02, 85); cs[0] *= 0.95 + n * 0.05; cs[1] *= 0.96 + n * 0.04;
      if (Math.abs((lat + 600) % 46 - 23) < 1.5 && ds > 200) { cs[0] *= 0.9; cs[1] *= 0.92; cs[2] *= 0.96; }
      return;
    }
    // the runway: the strip shows dark through the drifts, threshold bars, the dashed centre line
    if (Math.abs(lat) > 110) return;
    const qd = Math.floor(ds / 3), ql = Math.floor(lat / 3);
    if (vnoise(qd * 0.012, ql * 0.06, 86) + (hashf(qd, ql, 87) - 0.5) * 0.1 > 0.5) return; // drifted over
    let c = 0x767a88;
    if (ds > RW + 200 && ds < RW + 300 && Math.abs(lat) > 12 && (Math.floor((lat + 600) / 10) & 1)) c = 0xf2f2ee;
    else if (Math.abs(lat) < 2.5 && (ds % 60) < 34) c = RT.lemon;
    else if (Math.abs(Math.abs(lat) - 104) < 2) c = 0xf2f2ee;
    cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255;
  };
  return { ev, room: { col: '#fffaf2', tint: 0.16, pat: 'powder', offTint: 0.2, amb: '#fff2e0', clear: true, objs, paint,
    // the bots' line through the yard: through each row's gap, then the rail plan takes over for the railed row
    botPath: (ds) => ds > 60 && ds < 290 ? 40 : ds >= 290 && ds < 500 ? -50 : null,
    edge: [{ m: ['snowrock1', 'snowrock2', 'seracglow'], d0: 14, rows: 2, gap: 30, skip: 0.3, ds0: RW, ds1: RW + 560 }, { m: ['snowrock1', 'snowrock2', 'seracglow'], d0: 14, rows: 2, gap: 30, skip: 0.3, ds0: RW + 840 }] } };
}
townPiece({
  id: 'rt_run', name: 'Runway', rule: 'finish', len: RTR_LEN - RTR_HOOK, w: RTR_W, tod: 'day',
  what: 'Out into the sun: the container yard, the hook round the hangar (or the Corner Cut straight over its roof: hard, and a miss costs), down the runway past the cargo plane to the bronze octagon arch.',
  build: rtrBuild,
});
