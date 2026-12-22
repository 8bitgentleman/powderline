// ==== 48_town_rt_0.js ====
// Rime Temple: shared palette and models for the Antarctica-inspired course (board: project files
// refcourses/board_rime_temple.jpg). Story: midnight sun over a temple buried in the ice; a polar station dug down
// into it and was left. You ride the temple's snowed-in steps and pillar hall, jump into the dig, cross the cavern on
// the old causeway, cross the flooded sump, and get out through the abandoned lab onto the station's runway.
// Ideas only (Snocross Antarctica's temple, cavern, broken-ice pool and lab corridor): every layout, model and colour
// here is Powderline's own. The temple belongs to no real culture: octagons, plain fluted columns, stepped terraces.
//
// Each room is a town piece (48_town_0_kit.js) of its own file, 48_town_rt_<room>.js, id rt_<room>, models
// tn_rt_<room>_*; the course glue is 49_lab_rime.js. Models shared by several rooms live here as tn_rt_*.
// Light: the course runs by 'day' and each room carries its own amb (47_rooms.js roomTod), so the outdoor rooms sit
// in a low peach midnight sun and the cavern and lab go dark with their own lamps.
// Motif: the bronze octagon (pillar caps, lanterns, the inlay in the paving, the lab's specimen crates, the finish arch).
// Visual language (CLAUDE.md): built solids keep the tangerine/ink hazard band at their foot (the station crew taped
// the temple's columns where they stand in the run); rideables are lemon/cyan topped or gold rails.

const RT = {
  stone: [0xd6d4d2, 0xc8c6c6, 0xe2e0dc], stoneB: [0xb4b0b2, 0xa8a4a8], stoneD: 0x8a8690, carve: 0x6e6a78,
  bronze: [0xb67c3a, 0xa46e32, 0xc68c48], bronzeD: 0x6e4622, verd: [0x56b09c, 0x4a9e8c, 0x64c0aa], verdD: 0x2f6e62,
  sunSnow: 0xfffaf0, ink: 0x2a2436, tang: 0xff8a3c, lemon: 0xffd84a, cyan: 0x3cc4cc,
};
// Palette themes for the temple rooms (Matt 2026-12-15: "change up the color palette... be more adventurous"). Each
// replaces RT's stone, carve, bronze and verdigris, sets how much of the temple floor shows through the snow (pave:
// noise threshold, lower = more floor) and gives the temple rooms their ground colour and light. Mocked with
// #rtpal=<id>; RT_PAL_DEFAULT is the one the course uses.
const RT_THEMES = {
  rime: { pave: 0.64, room: {} },
  ember: { pave: 0.36, stone: [0xc8683e, 0xb45a34, 0xd87a4c], stoneB: [0x8e3e28, 0x7a3222], stoneD: 0x5a2420, carve: 0x3a1a1e,
    bronze: [0xf0b03a, 0xe09a2c, 0xffc850], bronzeD: 0x8a5418, verd: [0x2fb894, 0x24a080, 0x44d0a8], verdD: 0x146a54,
    room: { col: '#f4c8a4', tint: 0.5, offTint: 0.45, amb: '#ffb890' } },
  lapis: { pave: 0.36, stone: [0x3a4ea8, 0x30428e, 0x4a60c0], stoneB: [0x232e6a, 0x1c2658], stoneD: 0x161c44, carve: 0xe8e4f0,
    bronze: [0xf2c040, 0xe0a830, 0xffd860], bronzeD: 0x8a6418, verd: [0xe85a8a, 0xd04878, 0xf870a0], verdD: 0x7a2448,
    room: { col: '#c8ccf8', tint: 0.5, offTint: 0.45, amb: '#b4b8ff' } },
  jade: { pave: 0.36, stone: [0x34303e, 0x2a2734, 0x403a4c], stoneB: [0x1e1b26, 0x18151e], stoneD: 0x121018, carve: 0x3ce0a0,
    bronze: [0x3ce0a0, 0x2cc890, 0x5cf0b8], bronzeD: 0x147a58, verd: [0xff6aa8, 0xe8508e, 0xff8cc0], verdD: 0x7a2448,
    room: { col: '#cfe8e0', tint: 0.45, offTint: 0.45, amb: '#a8d8cc' } },
  // warm takes (Matt 2026-12-15: Lapis "too blue, more warm colours"): blue kept as an accent, warm stone and light
  sunlit: { pave: 0.36, stone: [0x3a4ea8, 0x30428e, 0x4a60c0], stoneB: [0x232e6a, 0x1c2658], stoneD: 0x161c44, carve: 0xffd070,
    bronze: [0xf2b438, 0xe09a2c, 0xffcc58], bronzeD: 0x8a5418, verd: [0xe0643c, 0xc8522e, 0xf47c50], verdD: 0x7a2c18,
    room: { col: '#f8dcbc', tint: 0.5, offTint: 0.45, amb: '#ffc890' } },
  saffron: { pave: 0.36, stone: [0xe09a48, 0xcc863c, 0xeeac5a], stoneB: [0xa0582c, 0x8a4a24], stoneD: 0x5a2e1c, carve: 0x2a48b8,
    bronze: [0xffd060, 0xf0b840, 0xffe080], bronzeD: 0x8a5a18, verd: [0x2ab0b8, 0x2098a0, 0x44c8cc], verdD: 0x146068,
    room: { col: '#fad8b0', tint: 0.5, offTint: 0.45, amb: '#ffc080' } },
  carnelian: { pave: 0.36, stone: [0xb83a3a, 0xa03030, 0xcc4a44], stoneB: [0x6e2028, 0x5a1a22], stoneD: 0x3a1018, carve: 0xffc850,
    bronze: [0xffc850, 0xf0b038, 0xffdc78], bronzeD: 0x8a5a18, verd: [0x2e9ad0, 0x2484b8, 0x48b4e8], verdD: 0x14507a,
    room: { col: '#f8d4c0', tint: 0.5, offTint: 0.45, amb: '#ffb4a0' } },
};
const RT_PAL_DEFAULT = 'sunlit'; // Matt picked Sunlit Lapis (2026-12-15): Lapis was too blue
const RT_PAL = RT_THEMES[(typeof location !== 'undefined' && /rtpal=(\w+)/.test(location.hash || '') && RT_THEMES[RegExp.$1]) ? RegExp.$1 : RT_PAL_DEFAULT];
for (const k of ['stone', 'stoneB', 'stoneD', 'carve', 'bronze', 'bronzeD', 'verd', 'verdD']) if (RT_PAL[k] != null) RT[k] = RT_PAL[k];
// a temple room's own look under the theme: its ground colour, tint and light (the base look when the theme has none)
const rtLook = (base) => Object.assign({}, base, RT_PAL.room);
// the solid objs of a room inside the run, as room.botSolids ({ ds, lat, r }, 51_bots.js) so bots and CPU rivals steer
// round them (room objs are otherwise invisible to bots). test(q) narrows it to some of them
function rtBotSolids(objs, hw, test, back) { // back: only a bot put back mid-room after a crash minds them (51_bots.js)
  const out = [];
  for (const q of objs) {
    const d = MODEL_DEFS[q.m]; if (!d || !d.col || q.low || (q.fl & OB_NOCOL) || (test && !test(q))) continue;
    const r = typeof d.col === 'number' ? d.col : Math.max(d.col[0], d.col[1]) * 0.7;
    if (Math.abs(q.lat) - r < hw + 6) out.push({ ds: q.ds, lat: q.lat, r, back });
  }
  return out;
}
const rtPick = (a, n, s) => a[(hashf(n, s, 13) * a.length) | 0];
// an octagon of radius r round (cx, cy): true inside (a square with its corners cut at 45 degrees)
const rtOct = (x, y, cx, cy, r) => { const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy); return dx <= r && dy <= r && dx + dy <= r * 1.42; };
// a thick snow cap on every top face, a little uneven, a blue-shaded rim where it meets an edge
function rtSnowCap(v, seed, thick) {
  const tops = [];
  for (let z = 0; z < v.sz; z++) for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) if (v.get(x, y, z) && !v.get(x, y, z + 1)) tops.push([x, y, z]);
  for (const [x, y, z] of tops) {
    const rim = !v.get(x - 1, y, z) || !v.get(x + 1, y, z) || !v.get(x, y - 1, z) || !v.get(x, y + 1, z);
    v.set(x, y, z + 1, rim ? (hashf(x, y, seed) < 0.5 ? MT.snowB : MT.snowD) : MT.snow, 3);
    if (thick && !rim && hashf(x >> 1, y >> 1, seed + 1) < thick) v.set(x, y, z + 2, MT.snow, 3);
  }
  return v;
}
// carved stone: ashlar courses 4 high, a joint every 6 offset each course, a tone per block
const rtAshlar = (u, z, s) => { const c = z >> 2, b = (u + (c & 1) * 3) / 6 | 0; return (z & 3) === 3 || ((u + (c & 1) * 3) % 6 === 0) ? RT.stoneB[0] : rtPick(RT.stone, b * 17 + c, s); };

// ---------- shared models ----------
// a temple column: an octagonal fluted shaft on a square plinth, two carved bands, a bronze octagon cap gone green,
// snow on top. tall: the shaft height. The hazard tape at its foot (it stands in the run). 12 x 12 x tall+9
function vRtPillar(tall, broken, seed) {
  const v = new Vox(12, 12, tall + 10), c = 6;
  v.box(0, 0, 0, 12, 12, 3, (x, y, z) => z === 2 && (x === 0 || y === 0 || x === 11 || y === 11) ? RT.stoneB[1] : rtPick(RT.stone, x + y * 3, 4));
  const top = broken ? Math.round(tall * (0.5 + 0.3 * hashf(seed, 1, 2))) + 3 : tall + 3;
  for (let z = 3; z < top; z++) for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    if (!rtOct(x, y, c, c, 4.6)) continue;
    const a = Math.atan2(y + 0.5 - c, x + 0.5 - c), flute = (Math.round(a / (Math.PI / 8)) & 1) === 0;
    const band = z === 8 || z === tall - 2;
    if (!band && flute && !rtOct(x, y, c, c, 4.2)) continue; // the flutes: every other facet cut back a voxel
    v.set(x, y, z, band ? RT.carve : (z + x) % 9 === 0 ? RT.stoneB[0] : rtPick(RT.stone, z >> 2, 5 + seed));
  }
  if (broken) { // a snapped shaft: a jagged top, a chunk lying at its foot
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (rtOct(x, y, c, c, 4.6) && hashf(x, y, seed) < 0.45) v.del(x, y, top - 1);
    v.box(8, 0, 3, 12, 4, 6, RT.stone[1]);
  } else { // the cap: a stepped bronze octagon, verdigris on its upper faces, a knob in the middle
    for (let z = tall + 3; z < tall + 7; z++) for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
      const r = z === tall + 3 ? 5.2 : z === tall + 4 ? 6 : z === tall + 5 ? 5 : 2.2;
      if (!rtOct(x, y, c, c, r)) continue;
      v.set(x, y, z, z >= tall + 5 ? rtPick(RT.verd, x + y, 7) : z === tall + 3 ? RT.bronzeD : rtPick(RT.bronze, x * 3 + y, 6));
    }
  }
  rtSnowCap(v, 30 + seed, 0.4);
  return prHazard(v, 3);
}
for (const [k, t] of [[0, 26], [1, 34], [2, 20]]) def('tn_rt_pillar' + k, { N: 24, col: 5, outline: 'soft' }, () => vRtPillar(t, false, k));
for (let k = 0; k < 2; k++) def('tn_rt_stump' + k, { N: 24, col: 5, outline: 'soft' }, () => vRtPillar(20, true, k + 5));

// a stone lantern: square foot, octagonal post, a lantern box with four openings (dark: nobody lights them now),
// a bronze octagon hat. 10 x 10 x 22
def('tn_rt_lantern', { N: 16, col: 3.6, outline: 'soft' }, () => {
  const v = new Vox(10, 10, 22);
  v.box(1, 1, 0, 9, 9, 3, (x, y) => rtPick(RT.stone, x + y, 8));
  v.box(3, 3, 3, 7, 7, 10, (x, y, z) => z === 6 ? RT.carve : rtPick(RT.stone, z, 9));
  v.box(1, 1, 10, 9, 9, 11, RT.stoneB[0]);
  v.box(2, 2, 11, 8, 8, 16, (x, y, z) => (x === 2 || x === 7 || y === 2 || y === 7) && z > 11 && z < 15 && (x + y) % 5 > 0 && (x > 3 && x < 6 || y > 3 && y < 6) ? 0x3a3446 : rtPick(RT.stone, x * y, 10));
  for (let z = 16; z < 20; z++) for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    const r = [5.2, 4.2, 2.8, 1.2][z - 16];
    if (rtOct(x, y, 5, 5, r)) v.set(x, y, z, z > 17 ? rtPick(RT.verd, x + y, 11) : rtPick(RT.bronze, x + y * 2, 12));
  }
  rtSnowCap(v, 40, 0.2);
  return v;
});

// a stone stair step for a flight w wide: a pale tread with a dark carved nose, snow lodged at its back and in drifts
// at both ends. 8 x w x 3 (drawn under the rider: the flight rides as the D roll-over it sits on)
function vRtStep(w, seed) {
  const v = new Vox(8, w, 3);
  v.box(0, 0, 0, 8, w, 2, (x, y, z) => (y + seed * 5) % 14 === 0 ? RT.stoneB[0] : rtPick(RT.stone, (y / 14 | 0) + seed * 7, 14));
  v.box(6, 0, 0, 7, w, 2, RT.stoneD); v.box(7, 0, 0, 8, w, 2, RT.ink);
  v.box(0, 0, 2, 4, w, 3, (x, y) => hashf(x, y, 15 + seed) < 0.55 ? MT.snow : -1);
  for (let y = 0; y < w; y++) { const e = Math.min(y, w - 1 - y), sn = e < 8 + 6 * hashf(y, seed, 16); if (sn) v.box(0, y, 0, 8, y + 1, 3, (x, yy, z) => z === 2 && x > 5 ? MT.snowB : MT.snow, 3); }
  return v;
}
// the paved landing at the top of a flight: big flags, a lemon edge where the steps begin (the visual language: a
// rideable edge), an octagon inlay in bronze. 24 x w x 2
function vRtLanding(w) {
  const v = new Vox(24, w, 2);
  v.box(0, 0, 0, 24, w, 1, (x, y) => (x % 12 === 0 || y % 12 === 0) ? RT.stoneB[0] : rtPick(RT.stone, (x / 12 | 0) + (y / 12 | 0) * 5, 17));
  v.box(0, 0, 1, 24, w, 2, (x, y) => hashf(x >> 1, y >> 1, 18) < 0.4 || Math.min(y, w - 1 - y) < 6 ? MT.snow : -1, 3);
  v.box(21, 0, 0, 24, w, 2, (x, y, z) => z === 1 ? RT.lemon : 0xc8a020);
  return v;
}
// a cheek wall beside a flight: an ashlar block with a coping stone and the hazard band (solid). 8 x 6 x 10
def('tn_rt_cheek', { N: 16, col: 4, outline: 'soft' }, () => {
  const v = new Vox(8, 6, 10);
  v.box(0, 0, 0, 8, 6, 8, (x, y, z) => rtAshlar(x + y, z, 19));
  v.box(0, 0, 8, 8, 6, 9, RT.stoneB[1]);
  rtSnowCap(v, 41, 0.5);
  return prHazard(v, 3);
});
// a run of balusters under a balustrade rail: stout turned posts every 4, a plinth. 16 x 4 x 9 (the rail is the bar)
def('tn_rt_balust', { N: 32, outline: 'soft', shadow: false }, () => {
  const v = new Vox(16, 4, 9);
  v.box(0, 0, 0, 16, 4, 2, (x) => rtPick(RT.stone, x >> 2, 20));
  for (let x = 1; x < 16; x += 4) for (let z = 2; z < 8; z++) { const r = z === 4 || z === 5 ? 1.4 : 0.9; v.box(x, 2 - r, z, x + 2, 2 + r, z + 1, rtPick(RT.stone, x, 21)); }
  return v.snow(0.5, 22);
});

// a lintel: a carved stone beam laid across two columns, an octagon boss every 24 along its face (bronze, green on
// top), snow along its top. Hung over the run (oz0) between columns, OB_NOCOL. len x 10 x 9
function vRtLintel(len) {
  const v = new Vox(len, 10, 10);
  v.box(0, 0, 0, len, 10, 7, (x, y, z) => z === 0 || z === 6 ? RT.stoneB[0] : z === 3 && (y === 0 || y === 9) ? RT.carve : rtPick(RT.stone, (x >> 3) + z, 25));
  for (let k = 12; k < len - 4; k += 24) for (const y of [-1, 10]) for (let z = 1; z < 6; z++) for (let x = k - 3; x < k + 3; x++)
    if (rtOct(x, z, k, 3.5, 3)) v.set(x, Math.max(0, Math.min(9, y)), z, z > 3 ? rtPick(RT.verd, x, 26) : rtPick(RT.bronze, x + z, 27));
  return rtSnowCap(v, 28, 0.5);
}
for (const L of [48, 64, 80]) def('tn_rt_lintel' + L, { N: 48, outline: 'soft' }, () => vRtLintel(L));
// a gateway across the run: columns at lats (solid), lintels hung between neighbours at the columns' top. Pass under
function rtGateway(put, ds, lats, col) {
  const m = col || 'tn_rt_pillar0', top = m === 'tn_rt_pillar1' ? 38 : m === 'tn_rt_pillar2' ? 24 : 30;
  for (const l of lats) put(m, ds, l, 0, Math.abs(l) > 166 ? { fl: OB_NOCOL } : undefined); // the end columns stand in the edge row
  for (let k = 0; k + 1 < lats.length; k++) {
    const gap = lats[k + 1] - lats[k], n = Math.ceil((gap + 4) / 80), seg = gap / n, L = seg > 60 ? 80 : seg > 46 ? 64 : 48;
    for (let j = 0; j < n; j++) put('tn_rt_lintel' + L, ds, lats[k] + seg * (j + 0.5), Math.PI / 2, { fl: OB_NOCOL, oz0: top });
  }
}

// a toppled column lying along the run, half sunk in the snow: the shaft's upper half, its flutes, a carved band,
// snow along its crown. A gold rail rides its top (the room places it), so it reads as a jib. 32 x 12 x 7
function vRtFallen(seed) {
  const v = new Vox(32, 12, 7);
  for (let x = 0; x < 32; x++) for (let y = 0; y < 12; y++) for (let z = 0; z < 6; z++) {
    const dy = y + 0.5 - 6, r = Math.hypot(dy, z + 1.5); if (r > 6) continue;
    const band = x % 16 === 3, flute = (Math.round(Math.atan2(z + 1.5, dy) / (Math.PI / 8)) & 1) === 0 && r > 5.4;
    if (flute && !band) continue;
    v.set(x, y, z, band ? RT.carve : (x + z) % 11 === 0 ? RT.stoneB[0] : rtPick(RT.stone, (x >> 3) + seed, 23));
  }
  for (let x = 0; x < 32; x++) for (let y = 4; y < 8; y++) if (hashf(x, y, 24 + seed) < 0.7) v.set(x, y, 6, MT.snow, 3);
  for (const x of [0, 31]) for (let y = 0; y < 12; y++) for (let z = 0; z < 6; z++) if (v.get(x, y, z) && hashf(y, z, x + seed) < 0.5) v.set(x, y, z, RT.stoneD);
  return v;
}
for (let k = 0; k < 2; k++) def('tn_rt_fallen' + k, { N: 48, outline: 'soft', shadow: false }, () => vRtFallen(k));

// a toppled column you grind: n pieces of fallen shaft end to end down the run at lat, with a gold rail on its crown
// (the bar 6 over the snow, low enough to ride straight on at its upper end). Adds objs via put and the R to ev
// lat1: it lies on a slant, from lat at its top to lat1 at its foot
function rtFallenJib(put, ev, ds, lat, n, seed, lat1) {
  const l1 = lat1 == null ? lat : lat1, run = 32 * n, rot = Math.atan2(l1 - lat, run), dd = 32 * Math.cos(rot);
  for (let k = 0; k < n; k++) put('tn_rt_fallen' + ((k + seed) & 1), ds + dd * (k + 0.5), lat + (l1 - lat) * (k + 0.5) / n, rot, { fl: OB_NOCOL, low: true });
  ev.push([ds, `R${Math.round(dd * n)}@${lat},${Math.round(l1)}^5,6,6,6,5:gold`]);
}

// light pools (night only: these rooms set their own amb, the cavern and lab carry lamps of their own)
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {});
