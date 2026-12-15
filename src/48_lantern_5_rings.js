// ==== 48_lantern_5_rings.js ====
// Ring Terraces (Lantern Rampart room 5, rule: flow). Board tile 5: concentric stepped rings, a jump off the middle.
// Ours: below the courtyards the hillside is cut into a round terraced theatre, its rings stepping down to a frozen
// round pond where the festival's drummers play. Two ways down:
//   the steps  straight down the middle: four curved stone lips (D with an arc lip, 40_course.js), each a drop of 12,
//              close enough that you string them as a set of hops, landing ring to ring
//   the aisles the theatre's sides roll down smooth (the drops' ride-around ramps), each with a long curved handrail
//              down it: grind round the bowl instead of flying it
// They meet at the pond (ice), where a drum stage stands on the far bank with a kicker each side of it into the fair.
// Models: lr_ring (a short length of ring face: stone seat edge, hazard foot), lr_stage (the drum stage, solid).

const LRG = { len: 3600, hw: 205, C: 2100, rings: [560, 430, 310, 200], h: 12, span: 172, pond: 280,
  // the run-in: a frozen lotus pond with a zigzag bridge (a chain of short timber rails, each leg turned the other way:
  // hop leg to leg) and a pavilion on each bank
  lotus: { ds0: 180, ds1: 1360, hw: 130 }, zig: { ds: 260, leg: 210, gap: 22, amp: 34, n: 5 },
  pavs: [['lr_pavilion0', 560, -166], ['lr_pavilion1', 1080, 166]] };
def('lr_ring', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(12, 4, 13);
  for (let z = 0; z < 12; z++) for (let y = 0; y < 4; y++) for (let x = 0; x < 12; x++) {
    let c = y === 3 ? (z === 10 ? 0xd8d4e4 : LRP.stone[(x >> 2) % 3]) : 0x8a8698;
    if (z < 2 && y === 3) c = (((x + z) >> 1) & 1) ? LRP.tang : LRP.ink;
    v.set(x, y, z, c);
  }
  for (let x = 0; x < 12; x++) v.set(x, 1, 12, LRP.snow, 3);
  return v;
});
def('lr_lily', { N: 16 }, () => { const v = new Vox(12, 12, 2); v.ell(6, 6, 0.5, 5.5, 5, 1, (x, y) => (x === 6 && y > 6) ? null : hashf(x, y, 1) < 0.3 ? LRP.snow : 0x2a6a4a); v.set(6, 4, 1, 0xff9ac0); return v; });
def('lr_reed', { N: 16 }, () => { const v = new Vox(8, 8, 14); for (const [x, y, h] of [[2, 3, 12], [4, 5, 9], [6, 2, 13], [5, 6, 7]]) for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? 0x8a5a2a : 0x7a8a4a); return v; });
def('lr_stage', { N: 48, col: [24, 40], outline: 'soft', night: true }, () => {
  const v = new Vox(40, 70, 46);
  v.box(0, 0, 0, 40, 70, 8, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z === 7 ? LRP.wood[(x >> 1) & 1] : 0x8a8698);
  for (const [x, y] of [[2, 2], [37, 2], [2, 67], [37, 67]]) v.box(x, y, 8, x + 2, y + 2, 30, (xx, yy, z) => lrPick(LRP.red, z >> 2));
  v.box(1, 1, 30, 39, 69, 31, (x, y) => lrBeamCol(x + y));
  lrRoof(v, 1, 1, 39, 69, 31, { tile: LRP.gilt, ridge: LRP.ridgeG, rise: 10, snow: 0.35 });
  for (const y of [18, 35, 52]) { v.cyl(20, y, 8, 18, 6, (x, yy, z) => z === 8 || z === 17 ? LRP.gold : lrPick(LRP.red, z)); v.cyl(20, y, 18, 19, 5.6, 0xf0e2c2); }
  for (const [x, y] of [[0, 10], [0, 60], [39, 10], [39, 60]]) v.box(x, y, 24, x + 1, y + 1, 28, LRP.lamp, 2);
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, { lr_stage: { c: '#ffa040', dz: 26, sz: 1.8, a: 0.75, night: 1 } });

function lrgBuild() {
  const L = LRG, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, ev = [[0, `w${L.hw * 2} g0.3 t:pack`]];
  // the rings: a drop with a curved lip each, the ring's face just below it, lanterns along it
  for (const R of L.rings) {
    const s0 = L.C - R;
    ev.push([s0, `D${L.h}@-${L.span},${L.span})${R}`]);
    for (let a = -L.span + 6; a < L.span; a += 11) {
      const ds = L.C - Math.sqrt(R * R - a * a) + 2, rot = Math.atan2(a, Math.sqrt(R * R - a * a)); // tangent of the ring
      put('lr_ring', ds + 3, a, -rot + Math.PI / 2, { fl: NC, low: true, z: undefined });
      if (Math.abs(a) > 30 && Math.round(a / 11) % 4 === 0) put('lr_lant', ds - 6, a, 0, { fl: NC });
    }
  }
  // the aisles: a curved handrail down each side, in three lengths,, round the bowl, starting low (ride on from the snow)
  for (const sd of [-1, 1]) {
    const lats = [176, 182, 184, 182, 176, 166, 150].map(x => sd * x), len = 1300, d0 = L.C - L.rings[0] - 120;
    // three lengths with hop gaps between (no rail runs past ~2 s), each following the one curve
    for (const [a, b] of [[0, 400], [460, 860], [920, 1300]]) {
      const n = 4, ls = [];
      for (let k = 0; k <= n; k++) ls.push(Math.round(splineAt(lats, (a + (b - a) * k / n) / len)));
      ev.push([d0 + a, `R${b - a}@${ls.join(',')}^${a ? 4 : 2},7,8,7,4${lrRailItems(b - a)}`]);
    }
    for (let d = L.C - L.rings[0] - 100; d < L.C - L.rings[0] + len; d += 160) put('lr_lant', d, sd * (L.hw - 8), 0, { fl: NC });
  }
  // the pond and the drum stage on its far bank, a kicker each side of it
  put('lr_stage', L.C + L.pond * 0.7, 0);
  // the lotus pond: its ice, the zigzag bridge's legs (each a box rail with its items), lily pads and reeds in the ice
  const Z = L.zig, P = L.lotus;
  ev.push([P.ds0, `t${P.ds1 - P.ds0}:ice@-${P.hw},${P.hw}`]);
  for (let k = 0; k < Z.n; k++) {
    const d = Z.ds + k * (Z.leg + Z.gap), a = (k & 1 ? 1 : -1) * Z.amp;
    ev.push([d, `R${Z.leg}@${a},${-a}^b:wood${lrRailItems(Z.leg, k === 2 ? 0 : 1)}`]);
    for (const sd of [-1, 1]) put('lr_lant', d + 6, a + sd * 12, 0, { fl: NC });
  }
  const rl = mulberry32(23);
  for (let k = 0; k < 40; k++) { const d = P.ds0 + 40 + rl() * (P.ds1 - P.ds0 - 80), l = (rl() * 2 - 1) * (P.hw - 10); if (Math.abs(l) < 60) continue; put(rl() < 0.75 ? 'lr_lily' : 'lr_reed', d, l, rl() * TAU, { fl: NC, low: true }); }
  for (const [m, d, l] of L.pavs) ev.push([d, lrBuildingTok(m, l)]);
  for (const sd of [-1, 1]) put('lr_flag', L.C + L.pond * 0.7 - 30, sd * 46, sd < 0 ? 0 : Math.PI);
  for (let k = 0; k < 14; k++) put('fan' + (k % 6), L.C - 160 + (k % 7) * 40, (k < 7 ? -1 : 1) * (L.hw - 20), k, { fl: NC });
  ev.push([L.C - L.pond * 0.5, `t${L.pond}:ice@-120,120`]);
  ev.push([L.C + L.pond * 0.55, 'K2@-90 K2@90']);
  ev.push([L.C + L.pond * 0.7 + 80, 'x']);
  put('lr_string220', L.C - L.rings[0] - 60, 0, 0, { fl: NC | OB_OVER });
  // paint: the terraces' paving in rings, the pond's ice dark in a round
  const paint = (ds, lat, cs) => {
    if (ds > P.ds0 && ds < P.ds1 && Math.abs(lat) < P.hw) { // the lotus pond's dark ice, a white rim, faint cracks
      const e = Math.min(P.hw - Math.abs(lat), ds - P.ds0, P.ds1 - ds), crack = Math.abs(vnoise(ds * 0.03, lat * 0.03, 12) - 0.5) < 0.012;
      if (e < 4) { for (let j = 0; j < 3; j++) cs[j] = cs[j] * 0.5 + 120; return; }
      cs[0] = cs[0] * 0.45 + (crack ? 90 : 34); cs[1] = cs[1] * 0.52 + (crack ? 110 : 58); cs[2] = cs[2] * 0.6 + (crack ? 130 : 84); return;
    }
    const r = Math.hypot(L.C - ds, lat);
    if (r < L.pond * 0.5 && ds < L.C + L.pond * 0.4) {
      const k = r > L.pond * 0.5 - 6 ? 0.8 : 1; cs[0] = cs[0] * 0.55 * k + 40; cs[1] = cs[1] * 0.62 * k + 60; cs[2] = cs[2] * 0.7 * k + 80; return;
    }
    if (r < L.rings[0] + 20 && ds < L.C) {
      const band = (r % 24), seat = band < 2 ? 0.74 : band < 5 ? 0.9 : 1;
      const rad = Math.floor(Math.atan2(lat, L.C - ds) * r / 14);
      const sn = vnoise(ds * 0.05, lat * 0.05, 31) > 0.55 ? 0.4 : 0.85;
      const f = 1 - (1 - seat) * sn - (hashf(Math.floor(r / 24), rad, 2) < 0.2 ? 0.05 : 0);
      for (let j = 0; j < 3; j++) cs[j] *= f;
    }
  };
  return { ev, room: { col: '#e4e0f0', tint: 0.3, amb: '#3a3c8c', light: ['#ffa040', '#ff6a40'], lightLats: [-0.8, 0, 0.8], lightStep: 280, lightA: 0.3, clear: true,
    edge: [{ m: ['lr_pine', 'lr_pine', 'snowrock1'], d0: 12, rows: 3, gap: 22, skip: 0.3 }], objs: (C, room) => objs.concat(lrBuildingObjs(C, room, L.pavs)), paint } };
}
lrRoom({ id: 'rings', name: 'Ring Terraces', rule: 'flow', len: LRG.len, w: LRG.hw * 2,
  what: 'A round terraced theatre: hop its four curved steps straight down the middle, or grind the long curved handrails round its aisles. Both meet at the frozen pond and the drum stage.',
  build: lrgBuild });
