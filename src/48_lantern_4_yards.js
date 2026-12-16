// ==== 48_lantern_4_yards.js ====
// Three Courtyards (Lantern Rampart room 4, rule: route). Board tile 4: three parallel lanes between long halls, two
// shortcuts. Ours: out of the gatehouse into three walled courtyards one after another, each split into three lanes
// by low garden walls you can grind (a balustrade on top) but not ride through:
//   the canal   frozen water, fast ice, little arched footbridges over it (ride under them)
//   the paving  packed flagstones, planter boxes to grind, a timber kicker, lantern posts
//   the gardens deep powder (slow), but garden rocks with wind lips behind them: the air line
// The lanes change places at every gatehouse: canal left in the first courtyard, middle in the second, right in the
// third (the gardens and the paving move round it), so the lane you like is never where you left it. A moon gate in
// each garden wall halfway down every courtyard lets you cross over. Long halls on both sides, lit windows.
// Models: lr_balu (white stone balustrade on a garden wall), lr_fbridge (a little arched footbridge over the canal,
// hung), lr_moon (a moon gate's round arch, hung over a gap in a garden wall), lr_gate (a courtyard gatehouse arch over
// one lane, hung), lr_planter (a planter box: the box rail's look), lr_grock (a garden rock: the wind lip's tor).

const LRY = { len: 6900, hw: 190, div: 64, cyd: [[150, 2280], [2400, 4570], [4690, 6760]], gates: [2340, 4630], moons: [1200, 3480, 5700],
  // lane order per courtyard, left to right
  order: [['canal', 'pave', 'garden'], ['garden', 'canal', 'pave'], ['pave', 'garden', 'canal']] };
const LRY_LAT = [-127, 0, 127]; // lane middles

def('lr_balu', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(11, 5, 7);
  for (let x = 0; x < 11; x++) for (let y = 0; y < 5; y++) {
    v.set(x, y, 0, 0xc8c4d4); if (y === 0 || y === 4) v.set(x, y, 0, 0xb0acc0);
    const post = x % 5 === 0;
    if ((post || x % 2 === 1) && y >= 1 && y <= 3) for (let z = 1; z < 5; z++) v.set(x, y, z, post ? 0xe2deec : (z === 2 ? 0xc8c4d4 : 0xe2deec));
    if (y >= 1 && y <= 3) { v.set(x, y, 5, 0xeeeaf6); v.set(x, y, 6, LRP.snow, 3); }
  }
  return v;
});
def('lr_fbridge', { N: 48, outline: 'soft', shadow: false }, () => {
  const v = new Vox(20, 140, 30);
  for (let y = 0; y < 140; y++) {
    const t = (y - 70) / 70, z = Math.round(24 - 10 * t * t);
    for (let x = 2; x < 18; x++) { v.set(x, y, z, (x === 2 || x === 17) ? 0x8a3028 : LRP.wood[(y >> 2) & 1]); v.set(x, y, z + 1, hashf(x, y, 3) < 0.8 ? LRP.snow : LRP.snowB, 3); }
    for (const x of [1, 18]) { if (y % 10 === 0) for (let k = 1; k < 6; k++) v.set(x, y, z + k, LRP.red[0]); v.set(x, y, z + 5, LRP.red[1]); }
    if (y % 18 === 9) { v.set(1, y, z + 6, LRP.lamp, 2); v.set(18, y, z + 6, LRP.lamp, 2); }
  }
  return v;
});
def('lr_moon', { N: 48, outline: 'soft', shadow: false }, () => {
  const v = new Vox(12, 70, 44);
  for (let a = 0; a <= 64; a++) { const t = Math.PI * a / 64, y = 35 + Math.cos(t) * 31, z = 4 + Math.sin(t) * 36; v.box(2, Math.round(y) - 2, Math.round(z) - 2, 10, Math.round(y) + 2, Math.round(z) + 2, (x, yy, zz) => zz > z + 0.5 ? LRP.snow : 0xe2deec, 0); }
  for (const y0 of [0, 64]) v.box(1, y0, 0, 11, y0 + 6, 8, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : 0xd8d4e4);
  return v;
});
// a pailou gate over a lane: two red posts on stone drums, a painted lintel, a name board, a jade tile roof with
// swept eaves and two little side roofs lower down, lanterns under the lintel
def('lr_gate', { N: 48, outline: 'soft', shadow: false, night: true }, () => {
  const v = new Vox(28, 136, 62), X = 6; // posts and lintel at x 6..22, roofs overhang to x 3..25
  for (const y0 of [3, 121]) {
    v.box(2 + X, y0, 0, 14 + X, y0 + 12, 6, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : 0xd8d4e4);
    v.box(4 + X, y0 + 2, 6, 12 + X, y0 + 10, 44, (x, y, z) => z % 12 === 0 ? LRP.gold : lrPick(LRP.red, (z >> 3) + x));
    lrRoof(v, 4, y0 - 1, 24, y0 + 13, 40, { tile: LRP.jade, ridge: LRP.ridgeJ, rise: 5, snow: 0.4, orn: false, ext: 1 });
  }
  v.box(X, 3, 36, 16 + X, 133, 42, (x, y, z) => z === 36 ? LRP.woodD : lrBeamCol(y + z));
  v.box(X, 53, 30, 2 + X, 83, 36, (x, y, z) => (y === 53 || y === 82 || z === 30) ? LRP.gold : LRP.beamD);
  v.box(X, 3, 42, 16 + X, 133, 43, (x, y) => lrBeamCol(y));
  lrRoof(v, 3, 16, 25, 120, 43, { tile: LRP.jade, ridge: LRP.ridgeJ, rise: 9, snow: 0.4 });
  for (const y of [25, 47, 89, 111]) { v.set(X, y, 35, 0x3a3040); v.box(X, y - 1, 29, 2 + X, y + 2, 34, (x, yy, z) => z === 29 || z === 33 ? LRP.redD : LRP.lamp, 2); }
  return v;
});
def('lr_planter', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(40, 10, 7);
  v.box(0, 0, 0, 40, 10, 5, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : (x === 0 || x === 39 || y === 0 || y === 9) ? 0xd8d4e4 : 0x5a3a2a);
  for (let x = 2; x < 38; x += 4) v.ell(x + 1, 5, 6, 2.2, 2.6, 2, (xx, y, z) => z > 6 ? LRP.snow : 0x2e5a4a);
  return v;
});
def('lr_grock', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(22, 20, 22), rnd = mulberry32(9);
  for (let k = 0; k < 6; k++) v.ell(8 + rnd() * 6, 7 + rnd() * 6, 3 + k * 3, 6 - k * 0.6, 5 - k * 0.5, 3.4, (x, y, z) => hashf(x, y, z) < 0.3 ? 0x7a7890 : 0x8e8ca4);
  return v.snow(0.5, 7);
});
// garden dressing (not solid): a snow-heaped shrub, a stone lantern with its flame
def('lr_shrub', { N: 16, outline: 'soft' }, () => { const v = new Vox(14, 14, 9); v.ell(7, 7, 3, 6, 5.5, 4, (x, y, z) => z > 3 ? (hashf(x, y, z) < 0.8 ? LRP.snow : LRP.snowB) : hashf(x, y, 2) < 0.5 ? 0x24483e : 0x34604e); return v; });
def('lr_slant', { N: 16, outline: 'soft' }, () => {
  const v = new Vox(9, 9, 16);
  v.box(3, 3, 0, 6, 6, 6, 0xb8b4c6); v.box(1, 1, 6, 8, 8, 7, 0xc8c4d4); v.box(2, 2, 7, 7, 7, 11, (x, y, z) => (x === 2 || x === 6) && (y === 2 || y === 6) ? 0xb8b4c6 : 0xffb050, 0);
  v.box(3, 3, 8, 6, 6, 10, 0xffc060, 2); v.box(0, 0, 11, 9, 9, 12, 0xc8c4d4); v.box(1, 1, 12, 8, 8, 14, LRP.snow, 3); v.set(4, 4, 14, LRP.snow, 3);
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, { lr_slant: { c: '#ffb050', dz: 9, sz: 0.5, a: 0.6 }, lr_gate: { c: '#ffa848', dz: 34, sz: 1.6, a: 0.6, night: 1 }, lr_fbridge: { c: '#ffb060', dz: 26, sz: 1.0, a: 0.4 } });

function lryBuild() {
  const L = LRY, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, ev = [[0, `w${L.hw * 2} g0.3 t:pack`]];
  // the garden walls: two long low walls at +-div, broken by the moon gates
  const segs = [];
  let a = 120;
  for (const m of L.moons) { segs.push([a, m - 60]); a = m + 60; }
  segs.push([a, L.len - 120]);
  for (const sd of [-1, 1]) for (const [s0, s1] of segs) {
    const W = { ds: s0, len: s1 - s0, hw: 4, lats: [sd * L.div], h: 10, rin: 40, rout: 40, merlon: 'lr_balu', single: true, rails: [] };
    ev.push(...lrWallEv(W));
    lrWallDress(W, put);
    // the balustrade's coping is a grind in lengths of ~340 between its piers (hop pier to pier), the first ridden on
    // from the wall's foot
    const n = Math.max(1, Math.round((s1 - s0) / 440));
    for (let k = 0; k < n; k++) {
      const a0 = s0 + 4 + k * (s1 - s0) / n, len = Math.round((s1 - s0) / n - 100);
      ev.push([Math.round(a0), `R${len}@${sd * L.div}^${k ? 4 : 2},4,4,4`]);
      if (k) put('lr_slant', Math.round(a0 - 50), sd * L.div, 0, { fl: NC });
    }
  }
  for (const m of L.moons) for (const sd of [-1, 1]) put('lr_moon', m, sd * L.div, 0, { fl: NC | OB_OVER });
  // the gatehouses between the courtyards: an arch over every lane
  for (const g of L.gates) for (const l of LRY_LAT) put('lr_gate', g, l, 0, { fl: NC | OB_OVER });
  // a portcullis under every arch, each lane on its own third of the beat (48_movers.js): up, half (tuck), shut
  L.gates.forEach((g, i) => LRY_LAT.forEach((l, j) => ev.push([g + 16, `Pportc@${l}:${(j * 18 + i * 9) % 54}`])));
  // the long halls down both sides
  for (let d = 40; d < L.len; d += 48) for (const sd of [-1, 1]) {
    put('lr_hwall', d, sd * (L.hw + 6), sd < 0 ? Math.PI : 0, { fl: NC });
    put('lr_heave', d, sd * (L.hw + 16), sd < 0 ? Math.PI : 0, { fl: NC | OB_OVER, oz0: 28 });
  }
  // each courtyard: its lanes' surfaces and furniture
  const pavs = [];
  L.cyd.forEach(([s0, s1], k) => {
    const len = s1 - s0;
    L.order[k].forEach((kind, j) => {
      const lat = LRY_LAT[j], l0 = j === 0 ? -L.hw - 20 : lat - 63, l1 = j === 2 ? L.hw + 20 : lat + 63;
      if (kind === 'canal') {
        ev.push([s0, `t${len}:ice@${l0},${l1}`]);
        for (let d = s0 + 260; d < s1 - 150; d += 420) put('lr_fbridge', d, lat, 0, { fl: NC | OB_OVER });
      } else if (kind === 'garden') {
        ev.push([s0, `t${len}:pow@${l0},${l1}`]);
        for (let d = s0 + 220, n = 0; d < s1 - 200; d += 360, n++) {
          const ro = lat + (n & 1 ? 26 : -26);
          if (n === 2) { ev.push([d, lrBuildingTok('lr_pavilion' + (k & 1), ro)]); pavs.push(['lr_pavilion' + (k & 1), d, ro]); continue; } // a garden pavilion
          ev.push([d, `T12@${ro}^16`]); ev.push([d + 70, `J${n % 3 === 2 ? 2 : 1}@${ro + (n & 1 ? -6 : 6)}`]);
          put('lr_grock', d, ro, n);
          put('lr_shrub', d + 150, lat + (n & 1 ? -44 : 44), n, { fl: NC }); put('lr_shrub', d + 175, lat + (n & 1 ? -52 : 52), n + 1, { fl: NC });
          put('lr_slant', d + 250, lat + (n & 1 ? 50 : -50), 0, { fl: NC });
        }
      } else {
        for (let d = s0 + 200, n = 0; d < s1 - 260; d += 460, n++) {
          const pl = lat + (n & 1 ? 28 : -28);
          ev.push([d, `R44@${pl}^b`]);
          if (n === 1) ev.push([d + 200, `K1w@${lat}`]);
        }
        for (let d = s0 + 120; d < s1; d += 150) for (const sd of [-1, 1]) put('lr_lant', d, lat + sd * 52, 0, { fl: NC });
      }
    });
  });
  ev.push([300, 'M5:2600'], [L.len - 500, 'M0'], [L.len - 160, 'w300']);
  const paint = (ds, lat, cs) => {
    // the paving's flagstones, the canal's ice dark and clear with snow blown in at its banks
    const k = ds < L.cyd[1][0] - 60 ? 0 : ds < L.cyd[2][0] - 60 ? 1 : 2, j = lat < -L.div ? 0 : lat > L.div ? 2 : 1, kind = L.order[k][j];
    if (kind === 'pave') {
      const row = Math.floor(ds / 10), col = Math.floor((lat + 400 + (row & 1) * 5) / 10);
      if ((ds % 10) < 1 || ((lat + 400 + (row & 1) * 5) % 10) < 1) for (let q = 0; q < 3; q++) cs[q] *= 0.8;
      else if (hashf(row, col, 4) < 0.3) for (let q = 0; q < 3; q++) cs[q] *= 0.93;
    } else if (kind === 'canal') {
      const e = Math.min(Math.abs(lat - (j === 0 ? -L.div : L.div)), j === 1 ? Math.abs(lat + L.div) : 99, Math.abs(Math.abs(lat) - L.hw));
      const ice = e > 14 ? 1 : e / 14;
      cs[0] = cs[0] * (1 - ice * 0.5) + 70 * ice * 0.5; cs[1] = cs[1] * (1 - ice * 0.35) + 120 * ice * 0.35; cs[2] = cs[2] * (1 - ice * 0.2) + 170 * ice * 0.2;
      if (hashf(Math.floor(ds / 6), Math.floor(lat / 6), 8) < 0.04) for (let q = 0; q < 3; q++) cs[q] = Math.min(255, cs[q] * 1.4);
    }
  };
  return { ev, room: { col: '#e2e0ee', tint: 0.3, amb: '#3c3a88', light: ['#ffa848', '#ff7a50'], lightLats: [-0.67, 0, 0.67], lightStep: 300, lightA: 0.3, clear: true,
    edge: [{ m: ['lr_pine', 'snowrock1'], d0: 50, rows: 2, gap: 30, skip: 0.4 }], objs: (C, room) => objs.concat(lrBuildingObjs(C, room, pavs)), paint } };
}
lrRoom({ id: 'yards', name: 'Three Courtyards', rule: 'route', len: LRY.len, w: LRY.hw * 2,
  what: 'Three lanes between garden walls: a fast frozen canal, packed paving with box rails, slow powder gardens with the air. The lanes swap places at every gatehouse; moon gates let you cross.',
  build: lryBuild });
