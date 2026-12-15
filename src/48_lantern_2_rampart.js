// ==== 48_lantern_2_rampart.js ====
// Rampart Ride (Lantern Rampart room 2, rule: levels). Board tile 2: a long narrow walled path along the ridge. Ours:
// the old wall itself is the fast line, a raised top 44 wide running down the ridge (W token), the snow either side
// of it a slow powder field 20 lower. As the player meets it:
//   0-480     THE GAP: a big kicker (K3) in the middle throws you over the chasm (Y, the gorge's last and widest) and
//             onto the wall's top, which starts sheer on the far side. Miss the kicker or ride the plank bridge on the
//             right and you are on the snow below.
//   480-3300  wall A: sways left then right down the ridge. Merlons along both edges, parapet rails between the watch
//             lofts (grind the battlements), lofts every ~900 (ride under; pop into one and its beam knocks you down).
//             Below: powder, hill pines, rocks, lanterns, and two ways back up: a stair ramp built against the wall's
//             right side (900) and a kicker on the left snow aimed at the wall (2100).
//   3300-3420 THE BREACH: the wall is broken. Ollie the gap (a timber kicker on the top sends you), or drop to the snow.
//   3420-6620 wall B: lofts, the rails; the low snow gets a frozen stream (ice lane) on the left and a stair ramp on
//             the right at 4300. It ends at a second breach (a timber kicker sends you over).
//   6730-10430 wall C: glazed with ice (fast, slippery), and it comes down the ridge in three great steps (D drops
//             across the whole run, the snow below steps down too). Stairs up on both sides. It ends at the
//             gatehouse ramp, rolling down to the hall's door (room 3).
// Lab: #lab=lr_rampart.

const LRR_A = { ds: 500, len: 2800, hw: 22, lats: [-10, -60, -70, -30, 40, 70, 40, 0], h: 22, rin: 0, rout: 0, towers: [1300, 2300] };
lrRailPlan(LRR_A, [[560, 1270, 1], [1330, 2270, -1], [2330, 3260, 1]]);
const LRR_B = { ds: 3420, len: 3200, hw: 22, lats: [0, -40, -50, 0, 60, 80, 40, 10], h: 22, rin: 0, rout: 0, towers: [4200, 5600] };
lrRailPlan(LRR_B, [[3480, 4170, -1], [4230, 5570, 1], [5630, 6460, -1]]);
// wall C: glazed with ice, and it comes down the ridge in three great steps (D drops across the whole run)
const LRR_C = { ds: 6730, len: 3700, hw: 22, lats: [10, 50, 80, 40, -30, -60, -30, 0], h: 22, rin: 0, rout: 260, towers: [7600, 8880], ice: true };
// (the rails stop short of each step: you hop the step off the end)
lrRailPlan(LRR_C, [[6790, 7240, 1], [7340, 7570, -1], [7630, 8140, 1], [8240, 8850, -1], [8910, 9240, 1], [9340, 10160, -1]]);
const LRR_STEPS = [7290, 8190, 9290];

function lrrBuild() {
  const HW = 175, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  lrWallDress(LRR_A, put); lrWallDress(LRR_B, put); lrWallDress(LRR_C, put);
  // the stair ramps: short walls built against a side, rising to the top (the way back up from the snow)
  const stairs = [lrStair(LRR_A, 760, 280, 1), lrStair(LRR_B, 4180, 300, 1), lrStair(LRR_C, 7900, 280, -1), lrStair(LRR_C, 9500, 300, 1)];
  for (const S of stairs) {
    for (let d = S.ds + 20; d < S.ds + S.len; d += 11) {
      const top = lrWallTop(S, d); if (top < 3) continue;
      const fh = LR_FACES.reduce((b, x) => x <= top + 1 ? x : b, 4);
      put('lr_face' + fh, d, lrWallMid(S, d) + S.side * (S.hw + 1.5), S.side < 0 ? Math.PI : 0, { fl: OB_NOCOL, low: true });
    }
  }
  // the breach: rubble on the snow below the gap
  put('lr_rubble', 3350, lrWallMid(LRR_A, 3290) - 34); put('lr_rubble', 3380, lrWallMid(LRR_B, 3430) + 36, 1.2);
  put('lr_rubble', 6660, lrWallMid(LRR_B, 6600) + 36); put('lr_rubble', 6690, lrWallMid(LRR_C, 6740) - 34, 2);
  // the low snow: pines and rocks off to the sides, lanterns on poles along the wall's foot (they light its faces)
  const rs = mulberry32(41), wallAt = (d) => d < 3360 ? LRR_A : d < 6670 ? LRR_B : LRR_C;
  for (let d = 560; d < 10300; d += 150 + rs() * 90) {
    const W = wallAt(d), mid = lrWallMid(W, d);
    for (const sd of [-1, 1]) {
      const l = mid + sd * (W.hw + 7);
      if (Math.abs(l) < HW - 10 && rs() < 0.8 && !stairs.some(S => d > S.ds - 60 && d < S.ds + S.len + 60 && S.side === sd)) put('lr_lant', d + sd * 40, l, 0, { fl: OB_NOCOL });
    }
  }
  for (let d = 600; d < 10300; d += 120 + rs() * 140) {
    const W = wallAt(d), mid = lrWallMid(W, d), sd = rs() < 0.5 ? -1 : 1, room = HW - Math.abs(mid + sd * (W.hw + 30));
    if (room < 50) continue;
    const l = mid + sd * (W.hw + 40 + rs() * (room - 30));
    if (Math.abs(l) > HW - 14) continue;
    if (d > 2000 && d < 2300 && sd < 0) continue; // the kicker's lane
    put(rs() < 0.65 ? 'lr_pine' : 'snowrock1', d, l, rs() * TAU);
  }
  // watch pavilions and bell towers on the snow below the wall, where there is room beside it (solid, on tors)
  const blds = [];
  [[1700, 'lr_bell'], [2900, 'lr_pavilion0'], [4700, 'lr_pavilion1'], [6000, 'lr_bell'], [7450, 'lr_pavilion0'], [8550, 'lr_bell'], [9900, 'lr_pavilion1']].forEach(([d, m], k) => {
    const W = wallAt(d), mid = lrWallMid(W, d), r = LR_BLD[m];
    const sd = Math.abs(mid + (W.hw + 40 + r)) < Math.abs(mid - (W.hw + 40 + r)) ? 1 : -1, l = Math.round(mid + sd * (W.hw + 40 + r));
    if (Math.abs(l) + r > HW - 4 || stairs.some(S => d > S.ds - 80 && d < S.ds + S.len + 80)) return;
    blds.push([m, d, l, sd > 0 ? Math.PI : 0]);
  });
  // lantern strings over the gap's run-in, and at the gatehouse end
  put('lr_string220', 60, 0, 0, { fl: OB_NOCOL | OB_OVER, oz0: 0 });
  put('lr_string160', 10500, 0, 0, { fl: OB_NOCOL | OB_OVER, oz0: 0 });
  const ev = [
    [0, 'w350 g0.32 t:pow'],
    [100, 'K3'],
    [330, 'Y150:60@-400,96 Y150:60@136,400'],
    ...lrWallEv(LRR_A), ...lrWallEv(LRR_B), ...lrWallEv(LRR_C),
    ...LRR_STEPS.map(d => [d, 'D14']), [6560, `K1w@${Math.round(lrWallMid(LRR_B, 6560))}`], [8600, 't1200:ice@110,175'],
    ...stairs.map(S => [S.ds, lrWallTok(S)]),
    [3240, `K1w@${Math.round(lrWallMid(LRR_A, 3240))}`],
    [2120, `K2@${Math.round(lrWallMid(LRR_A, 2250) - 66)}`],
    [3700, 't2200:ice@-175,-110'],
    ...blds.map(([m, d, l]) => [d, lrBuildingTok(m, l)]),
  ];
  // the room: a slate-blue night, warm lanterns down the wall's foot, the snow below powder (the wall's top is pack)
  const paint = (ds, lat, cs) => {
    // a trodden path along the wall's foot on both sides (the old patrol track), darker
    const W = ds < 3360 ? LRR_A : ds < 6670 ? LRR_B : LRR_C, e = Math.abs(lat - lrWallMid(W, ds)) - W.hw;
    if (lrWallShadow(W, ds, lat, cs)) return;
    if (ds > W.ds && ds < W.ds + W.len && e > 18 && e < 26) for (let j = 0; j < 3; j++) cs[j] *= 0.92;
  };
  return { ev, room: { col: '#dfe4f4', tint: 0.35, pat: 'powder', amb: '#3a4690', light: ['#ffa040', '#ff7040'], lightLats: [-0.95, 0.95], lightStep: 300, lightA: 0.35, clear: true,
    edge: [{ m: ['lr_pine', 'lr_pine', 'snowrock1', 'snowspruce1'], d0: 12, rows: 3, gap: 24, skip: 0.2 }], objs: (C, room) => objs.concat(lrBuildingObjs(C, room, blds)), paint } };
}
lrRoom({ id: 'rampart', name: 'Rampart Ride', rule: 'levels', len: 10800, w: 350,
  what: 'Ride the old wall\'s top: narrow, fast, battlements to grind, lofts to duck under, a breach to jump. Fall off and you ride the slow powder below until a stair or a kicker puts you back up.',
  build: lrrBuild });
