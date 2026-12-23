// ==== 48_lantern_3_hall.js ====
// Gatehouse Hall (Lantern Rampart room 3, rule: levels / architecture). Board tile 3: the line rides through a big
// roofed hall. Ours: the wall comes down its ramp into the gatehouse, a long timber hall on red columns.
//   * Its roof caps your air (the ice cave's sim roof, 63_cave.js, with look: false: our beams are the roof). Pop too
//     big under the beams and you clip them, drop and lose speed. The roof is open rafters, so you see yourself
//     ride: cross beams every 128 hung with lanterns, the tiled eaves only over the side walls.
//   * Two rows of columns split it into three aisles, each its own way through (the bots keep to the one they came in
//     on, the cave's `lines`):
//       left   the bench line: long timber benches end to end as box rails (grind the hall)
//       middle the procession carpet: a red runner down the middle, fast (a room lane with a boost), drums at the
//              light well
//       right  the drum stands: small kickers between festival drums, every one a test of the roof
//   * Halfway the roof opens over a light well (the cave's sky): a K2 in the middle aisle is the one big air in here.
//   * The far doors: burst out over the gatehouse steps (a drop) into the first courtyard.
// Models: lr_hcol (red column on a stone base, hazard foot), lr_hbeam (cross beam the hall's width, lanterns hung
// from it; hung, not solid), lr_heave (tiled eave over a side wall), lr_hdoor (the gate's doorway: frame and open
// leaves; hung over the run, its posts at the walls), lr_drum (a festival drum on its stand, solid).

const LRH = { len: 3300, hw: 135, h: 46, cols: [-48, 48], sky: [1380, 1720], end: 2920, step: 128, col0: 228, // columns: wide enough apart to steer between, the first one past what the gate's roof hides
  // the weave: bronze incense altars stand in the carpet, folding screens across the bench aisle, so no aisle runs clear
  // and the fast line steps between them through the gaps in the columns (the bots switch lines, 63_cave.js)
  altars: [600, 1950], screens: [[1084, 92], [1330, -62], [2400, 92]] }; // (the left one stands inside the bench rails, whose last one lets you off past it)
// a bronze incense altar (ding): a stone plinth, a round cauldron on three legs, handles, embers and incense smoke-sticks.
// Solid (a hidden tor, T16)
def('lr_altar', { N: 32, outline: 'soft', night: true }, () => {
  const v = new Vox(32, 32, 26), B = [0x8a6a2a, 0x6e5220, 0xa8843a];
  v.box(2, 2, 0, 30, 30, 5, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z === 4 ? 0xe8e4f0 : 0xc8c4d4);
  for (const [x, y] of [[9, 9], [22, 9], [16, 23]]) v.box(x, y, 5, x + 2, y + 2, 10, B[1]);
  v.cyl(16, 16, 9, 19, (t) => 9 + Math.sin(t * Math.PI) * 2, (x, y, z) => z === 12 || z === 17 ? LRP.gold : lrPick(B, (x + y + z) >> 1));
  for (const x of [5, 26]) v.box(x, 15, 18, x + 1, 17, 23, B[0]);
  v.cyl(16, 16, 18, 19, 8, (x, y) => hashf(x, y, 3) < 0.5 ? 0xff7a30 : 0xffb040, 2);
  for (const [x, y] of [[14, 15], [17, 16], [16, 18]]) v.box(x, y, 19, x + 1, y + 1, 24, (xx, yy, z) => z === 23 ? 0xff8040 : 0x7a3a2a);
  return v;
});
// a folding screen across an aisle, zigzagged as it stands: four lacquered panels, red frames, painted pines on blue-green, gold hinges. Solid
def('lr_screen', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(14, 44, 26);
  for (let y = 0; y < 44; y++) {
    const p = Math.floor(y / 11), t = (y % 11) / 10, x0 = Math.round(1 + 10 * (p & 1 ? 1 - t : t)), frame = y % 11 === 0 || y % 11 === 10;
    for (let z = 0; z < 26; z++) {
      let c = frame || z < 3 || z > 22 ? LRP.red[(p + z) & 1] : (z > 6 && z < 19 && hashf(y >> 1, z >> 1, p) < 0.35 ? 0x2e6a4a : (z === 13 && y % 11 === 5 ? LRP.gold : 0x3a6a7a));
      if (z < 2) c = (((y + z) >> 1) & 1) ? LRP.tang : LRP.ink;
      v.set(x0, y, z, c); v.set(x0 + 1, y, z, c);
    }
    v.set(x0, y, 25, LRP.gold); v.set(x0 + 1, y, 25, LRP.gold);
  }
  return v;
});
def('lr_hcol', { N: 24, col: 4.5, outline: 'soft' }, () => {
  const v = new Vox(14, 14, LRH.h), H = LRH.h;
  // the foot: a wide hazard block under a pale stone cap, the one bright thing down at snow level
  v.box(0, 0, 0, 14, 14, 5, (x, y, z) => ((((x + y + z) >> 2) & 1) ? LRP.tang : LRP.ink));
  v.box(1, 1, 5, 13, 13, 8, (x, y, z) => z === 7 ? 0xf4f0ff : 0xc8c4d4);
  v.cyl(7, 7, 8, H - 6, 3.4, (x, y, z) => z % 9 === 0 ? LRP.gold : lrPick(LRP.red, x + (z >> 2)));
  // the bracket on top: stepped timber arms along the run
  for (let k = 0; k < 3; k++) v.box(Math.round(6 - k * 1.5), 5, H - 6 + k * 2, Math.round(8 + k * 1.5), 9, H - 4 + k * 2, k === 2 ? LRP.gold : LRP.beam[k & 1]); // a dougong bracket set, painted
  return v;
});
// a cross beam: the hall's width, 4 deep, with lanterns hung under it every 30 (hung at the column tops)
function vLrHBeam(w, seed) {
  const v = new Vox(6, w, 14), rnd = mulberry32(seed);
  v.box(0, 0, 10, 6, w, 14, (x, y, z) => z === 13 ? (hashf(y >> 2, x, 4) < 0.7 ? LRP.snow : LRP.snowB) : z === 10 ? LRP.woodD : (x === 0 || x === 5 ? lrBeamCol(y) : LRP.beamD));
  for (let y = 14; y < w - 10; y += 26 + ((rnd() * 8) | 0)) {
    v.set(3, y, 9, 0x3a3040); v.set(3, y, 8, 0x3a3040);
    v.box(1, y - 2, 2, 5, y + 2, 8, (x, yy, z) => z === 2 || z === 7 ? LRP.redD : LRP.lamp, 2);
    v.set(3, y, 1, LRP.gold);
  }
  return v;
}
def('lr_hbeam', { N: 48, shadow: false }, () => vLrHBeam(LRH.hw * 2 + 20, 3));
// an eave over a side wall: a strip of grey tiles under snow, ridge outward, 48 long and 26 deep
def('lr_heave', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(48, 26, 14);
  for (let y = 0; y < 26; y++) { const z = 3 + Math.round(y * 0.3 + y * y * 0.012); v.box(0, y, Math.max(0, z - 3), 48, y + 1, z, (x, yy, zz) => zz === z - 1 ? (y > 23 ? LRP.ridgeJ : (x & 1) && hashf(x >> 1, y, 7) < 0.45 ? LRP.snow : LRP.jade[x & 1]) : LRP.jade[1]); }
  for (let x = 0; x < 48; x++) { v.set(x, 0, 0, lrBeamCol(x)); v.set(x, 0, 1, LRP.red[1]); v.set(x, 0, 2, LRP.ridgeJ); if (x % 6 === 3) v.set(x, 0, 0, 0xcfe6f6); }
  for (let y = 22; y < 26; y++) for (let x = 0; x < 48; x++) v.set(x, y, 14 - 1, LRP.gilt[(x >> 2) & 1]); // the ridge: gold glaze
  return v;
});
def('lr_hwall', { N: 48, outline: 'soft', night: true }, (n) => {
  const v = new Vox(48, 6, 30);
  for (let z = 0; z < 30; z++) for (let y = 0; y < 6; y++) for (let x = 0; x < 48; x++) {
    let c = lrBrick(x, z, 71);
    if (z < 2) c = (((x + z) >> 1) & 1) ? LRP.tang : LRP.ink;
    if (y === 0 && z > 10 && z < 22 && x % 16 > 4 && x % 16 < 12) c = ((x + z) % 3 === 0) ? LRP.woodD : n ? LRP.lampL : 0x8a7050;
    v.set(x, y, z, c);
  }
  return v;
});
// the gate's doorway: two great posts at the walls, a lintel with the hall's board, open door leaves folded back
// against the walls, a roof over the doorway. Spans the run (rot PI/2), hung over the rider
function vLrHDoor(w) {
  const v = new Vox(16, w, 62);
  for (const y0 of [0, w - 12]) v.box(2, y0, 0, 14, y0 + 12, 46, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z % 10 === 0 ? LRP.gold : lrPick(LRP.red, x + y));
  v.box(0, 0, 44, 16, w, 50, (x, y, z) => z === 44 ? LRP.woodD : (y % 20 < 2 ? LRP.gold : LRP.wood[(y >> 2) & 1]));
  // the board over the door: gold frame, ink field, a lantern mark of ours (three gold rings)
  const c = w >> 1;
  v.box(1, c - 18, 36, 2, c + 18, 44, (x, y, z) => (y === c - 18 || y === c + 17 || z === 36 || z === 43) ? LRP.gold : LRP.ink);
  for (const o of [-10, 0, 10]) for (let a = 0; a < 16; a++) { const yy = Math.round(c + o + Math.cos(a / 16 * TAU) * 3), zz = Math.round(40 + Math.sin(a / 16 * TAU) * 2.4); v.set(1, yy, zz, LRP.gold, 2); }
  // the gate's roof: imperial gold glaze, swept eaves
  const V = lrPad(v, 8, 0);
  V.box(8, 0, 50, 24, w, 51, (x, y) => lrBeamCol(y));
  lrRoof(V, 3, 3, 29, w - 3, 51, { tile: LRP.gilt, ridge: LRP.ridgeG, rise: 10, snow: 0.35 });
  return V;
}
def('lr_hdoor', { N: 64, outline: 'soft', shadow: false }, () => vLrHDoor(LRH.hw * 2 + 24));
def('lr_drum', { N: 24, col: 6, outline: 'soft' }, () => {
  const v = new Vox(14, 14, 18);
  for (const [x, y] of [[2, 2], [11, 2], [2, 11], [11, 11]]) v.box(x, y, 0, x + 1, y + 1, 8, LRP.woodD);
  v.cyl(7, 7, 6, 16, 6, (x, y, z) => z === 6 || z === 15 ? LRP.gold : (x + y) % 5 === 0 ? LRP.gold : lrPick(LRP.red, z));
  v.cyl(7, 7, 16, 17, 5.6, 0xf0e2c2);
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  lr_altar: { c: '#ff8a30', dz: 18, sz: 0.8, a: 0.8, flick: 1 },
  lr_hbeam: { c: '#ffa848', dz: 36, sz: 1.2, a: 0.35, night: 1 }, lr_hwall: { c: '#ffb870', dz: 16, sz: 0.8, a: 0.4, night: 1 },
  lr_hdoor: { c: '#ffc070', dz: 40, sz: 1.6, a: 0.6, night: 1 },
});

function lrhBuild() {
  const L = LRH, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL;
  // the doors at both ends, the walls and eaves down both sides, the columns, the beams
  put('lr_hdoor', 40, 0, 0, { fl: NC | OB_OVER }); put('lr_hdoor', L.end, 0, 0, { fl: NC | OB_OVER });
  for (let d = 70; d < L.end; d += 48) for (const sd of [-1, 1]) {
    put('lr_hwall', d, sd * (L.hw + 4), sd < 0 ? Math.PI : 0, { fl: NC });
    if (!(d > L.sky[0] && d < L.sky[1])) put('lr_heave', d, sd * (L.hw + 14), sd < 0 ? Math.PI : 0, { fl: NC | OB_OVER, oz0: 30 });
  }
  const feet = []; // where a column stands: its footing is painted on the floor too
  for (let d = L.col0; d < L.end - 40; d += L.step) for (const c of L.cols) {
    if (d > L.sky[0] + 20 && d < L.sky[1] - 20) continue;
    put('lr_hcol', d, c); feet.push(d);
  }
  for (let d = L.col0; d < L.end - 40; d += L.step) if (!(d > L.sky[0] && d < L.sky[1])) put('lr_hbeam', d, 0, 0, { fl: NC | OB_OVER, oz0: L.h - 14 });
  // the drum stands in the right aisle, the drums at the light well
  for (const d of [420, 820, 1200, 1900, 2300, 2650]) { put('lr_drum', d - 30, 118); put('lr_drum', d - 30, 64); }
  for (const sd of [-1, 1]) for (const d of [L.sky[0] + 40, L.sky[1] - 40]) put('lr_drum', d, sd * 30);
  // the weave's altars and screens (models put on their tors in the objs function)
  // lanterns on the light well's corners, strings across it
  put('lr_string160', L.sky[0] + 60, 0, 0, { fl: NC | OB_OVER }); put('lr_string160', L.sky[1] - 60, 0, 0, { fl: NC | OB_OVER });
  // the procession carpet: a red runner with a gold border down the middle aisle; the floor elsewhere old flagstones
  const paint = (ds, lat, cs) => {
    if (ds < 20 || ds > L.end + 30) return;
    const a = Math.abs(lat);
    // a column's footing: a square hazard border on the floor round its base, so what is solid reads from above
    const fl = Math.abs(a - L.cols[1]), k = Math.round((ds - L.col0) / L.step), fd = Math.abs(ds - L.col0 - k * L.step);
    if (fl < 11 && fd < 11 && feet.includes(L.col0 + k * L.step)) {
      const c = Math.max(fl, fd) < 7 ? [58, 48, 66] : (Math.floor((ds + lat + 4000) / 4) & 1) ? [255, 122, 26] : [42, 34, 48];
      for (let j = 0; j < 3; j++) cs[j] = c[j]; return;
    }
    if (a < 26) { const c = a > 23 ? [236, 180, 70] : (Math.floor(ds / 14) % 6 === 0 && a < 8) ? [200, 150, 60] : [138, 34, 40]; const sn = hashf(Math.floor(ds / 3), Math.floor(lat / 3), 3) < 0.15 ? 0.5 : 0.1; for (let j = 0; j < 3; j++) cs[j] = c[j] + (cs[j] - c[j]) * sn; return; }
    const row = Math.floor(ds / 12), col = Math.floor((lat + 400 + (row & 1) * 6) / 12);
    const st = LRP.stone[Math.floor(hashf(row, col, 5) * 3)], f = ((ds % 12) < 1 || ((lat + 400 + (row & 1) * 6) % 12) < 1) ? 0.7 : 1;
    const sn = clamp(vnoise(ds * 0.04, lat * 0.04, 9) - 0.2, 0, 0.6);
    for (let j = 0; j < 3; j++) { const c = ((st >> (16 - 8 * j)) & 255) * f; cs[j] = c + (cs[j] - c) * sn; }
  };
  const objsFn = (C, room) => {
    const out = objs.slice();
    for (const t of C.F.tor) if (t.s > room.s0 && t.s < room.s0 + L.end) {
      t.hide = true;
      out.push(t.r === 16 ? { m: 'lr_altar', ds: t.s - room.s0, lat: t.lat, span: true } : { m: 'lr_screen', ds: t.s - room.s0, lat: t.lat, span: true });
    }
    return out;
  };
  const ev = [
    [0, `w${L.hw * 2} g0.24 t:pack G${L.end}l^${L.h} G${L.end}r^${L.h}`],
    [200, 'R300@-92^b:wood' + lrRailItems(300, null, true)], [540, 'R300@-92^b:wood' + lrRailItems(300, null, true)], [960, 'R180@-92,-98,-108^b:wood'], [1820, 'R290@-92^b:wood' + lrRailItems(290, null, true)], [2150, 'R290@-92^b:wood' + lrRailItems(290, null, true)],
    [420, 'K1@92'], [820, 'K1@92'], [1200, 'K1@92'], [1900, 'K1@92'], [2300, 'K1@92'], [2650, 'K1@92'],
    [L.sky[0] + 60, 'K2@0'],
    ...L.altars.map(d => [d, 'T16@0^24']), ...L.screens.map(([d, l]) => [d, `T18@${l}^24`]),
    [L.end + 70, 'D26@-400,400'],
    [L.end + 200, 'w300 g0.3'],
  ];
  return { ev, room: { col: '#cfc8d8', tint: 0.5, amb: '#3a3070', light: ['#ffa848'], lightLats: [-0.62, 0.62], lightStep: 192, lightA: 0.3, clear: true,
    lanes: [{ l0: -24, l1: 24, boost: 0.05, ds0: 40, ds1: L.end }],
    cave: { h: L.h, ds1: L.end, sky: [L.sky], look: false, melt: [-24, 24],
      lines: { at: [[-L.hw + 8, L.cols[0] - 10], [L.cols[0] + 10, L.cols[1] - 10], [L.cols[1] + 10, L.hw - 8]], end: L.end - 40 } },
    edge: [{ m: ['lr_pine', 'snowrock1'], d0: 40, rows: 2, gap: 26, skip: 0.4, ds0: L.end }], objs: objsFn, paint } };
}
lrRoom({ id: 'hall', name: 'Gatehouse Hall', rule: 'levels', len: LRH.len, w: LRH.hw * 2,
  what: 'Ride the gatehouse hall: its roof caps your air, three aisles split by red columns (bench rails, the fast carpet, drum-stand kickers), one big air under the light well, and burst out of the far doors.',
  build: lrhBuild });
