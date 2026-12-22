// ==== 48_hoodoo_4_creek.js ====
// Creek Town (Hoodoo room `creek`, rule `surface`): a little stone town on a bench, a frozen creek running down beside its
// main street. As the player meets it (len 9000):
//   0..400      a frozen spring at the creek's head on the left (a turquoise icefall), the town's first cabins.
//   400..7700   the creek (left, lat -200..-80) and the street (right, lat -40..180), split by a row of red-stone cabins
//               at lat -62 with an alley through every ~1800 to change sides. The run bends four times.
//                 creek:  glare ice (Braid lane), fastest, slides wide at every bend, three little frozen falls to pop
//                         off (partial drops), nothing to grind.
//                 street: packed snow, grip; porch rails along the cabins (curved), a kicker or two, a lemon box.
//   7700..8690  the town ends at a timber footbridge over the creek; the creek runs on down the left of a red-rock knob
//               (ice, a frozen fall, a kicker), the street's end down its right (wind lip, curved rail).
//   8690..9000  the run narrows to 150 onto a covered timber truss bridge over the creek gorge: ride through it, posts
//               and lattice either side, trusses overhead; out of it into the slot.
//   ~3700       an ice geyser (a cone of turquoise ice terraces and spires) stands past the creek's far bank: a landmark.
// Play rule (surface): ice or grip, all the way down. The creek is quicker if you hold it round the bends; the street
// scores (rails) and never slides.
// Models (hd_creek_*): cabin_a/b/c (red-stone cabin, pitched roof under thick snow, porch, chimney; three trims),
// icefall (frozen spring), woodpile, bridge (timber footbridge, look only, over the creek where the town ends).
const HD_CB0 = 8760, HD_CB1 = 9000, HD_CB_HW = 75; // the covered bridge's stretch and inside half-width
const HD_CK_DIV = -62, HD_CK_ALLEYS = [[1500, 1700], [3300, 3500], [5100, 5300], [6800, 7000]];

// cabin: a red-stone cottage, gable along x (the run), a porch on the -y side (the street) with posts. 40 x 32 x 34
function vHdCabin(trim, door, seed) {
  const W = 40, D = 32, v = new Vox(W, D, 34), x0 = 3, x1 = 37, y0 = 7, y1 = 29, cy = 18, WZ = 14;
  const roofZ = (y) => WZ + (12 - Math.abs(y + 0.5 - cy)) * 0.85;
  const stone = (u, z, s) => { const row = Math.floor(z / 3), off = row & 1 ? 3 : 0, blk = Math.floor((u + off) / 6); return (u + off) % 6 === 0 || z % 3 === 2 ? 0x8a4a3a : mtPick(HD.red.concat(HD.pale.slice(0, 1)), blk + row * 13, s); };
  for (let x = x0; x < x1; x++) for (let z = 0; z < WZ; z++) {
    const u = x - x0, win = (u % 11 > 3 && u % 11 < 9) && z > 5 && z < 11, dr = Math.abs(x - 20) < 3 && z < 11;
    v.set(x, y0, z, dr ? (Math.abs(x - 20) === 2 || z === 10 ? MT.cream : door) : win ? (u % 11 === 6 || z === 8 ? trim : MT.glow) : stone(u, z, seed), win && !(u % 11 === 6 || z === 8) ? 2 : 1);
    v.set(x, y1 - 1, z, stone(u, z, seed + 1));
  }
  for (const x of [x0, x1 - 1]) for (let y = y0; y < y1; y++) for (let z = 0; z < roofZ(y); z++) {
    const win = Math.abs(y + 0.5 - cy) < 3 && z > 15 && z < 20;
    v.set(x, y, z, win ? (z === 17 ? trim : MT.glow) : stone(y, z, seed + 2), win && z !== 17 ? 2 : 1);
  }
  v.box(x0 + 1, y0 + 1, 0, x1 - 1, y1 - 1, WZ, 0x5a3028);
  // roof: dark timber under a thick snow cap, a blue rim, icicles at the eaves
  for (let x = x0 - 2; x < x1 + 2; x++) for (let y = y0 - 2; y < y1 + 2; y++) {
    const z = Math.floor(roofZ(y)), eave = y === y0 - 2 || y === y1 + 1, end = x === x0 - 2 || x === x1 + 1;
    v.set(x, y, z, eave || end ? trim : 0x4a2d1e);
    const th = eave || end ? 1 : 2 + (hashf(x >> 2, y >> 2, seed) > 0.7 ? 1 : 0);
    for (let k = 0; k < th; k++) v.set(x, y, z + 1 + k, eave || end ? HD.snowB : HD.snow, 3);
    if (y === y0 - 2 && hashf(x, seed, 77) < 0.35) v.set(x, y, z - 1, 0xd6ecff);
  }
  // chimney of the same stone, smoking (drawSmoke finds no chimney here: it is just the look)
  v.box(29, 20, Math.floor(roofZ(20)), 32, 23, 33, (x, y, z) => z === 32 ? HD.ink : stone(x, z, seed + 3));
  // the porch: a timber deck along the street side, posts, a snowy roof edge over it
  v.box(x0, 0, 0, x1, y0, 2, (x, y, z) => z === 1 ? mtPick(MT.deck, x >> 1, seed) : MT.beam);
  for (const x of [x0, x0 + 11, x0 + 22, x1 - 1]) v.box(x, 0, 2, x + 1, 1, 11, MT.beam);
  v.box(x0 - 1, 0, 11, x1 + 1, y0, 12, trim); v.box(x0 - 1, 0, 12, x1 + 1, y0, 13, HD.snow, 3);
  // a bench and a lantern on the porch, a barrel by the door
  v.box(8, 2, 2, 14, 4, 4, MT.beam); v.set(25, 1, 9, MT.glow, 2); v.cyl(33, 3, 2, 6, 1.6, (x, y, z) => z === 4 ? HD.ink : 0x9a6238);
  return v;
}
def('hd_creek_cabin_a', { N: 48, col: [19, 15], outline: 'soft', night: true }, () => vHdCabin(HD.tq[0], MT.rose, 3));
def('hd_creek_cabin_b', { N: 48, col: [19, 15], outline: 'soft', night: true }, () => vHdCabin(MT.tang, HD.tq[1], 8));
def('hd_creek_cabin_c', { N: 48, col: [19, 15], outline: 'soft', night: true }, () => vHdCabin(MT.lemon, 0x3c78c8, 13));

// frozen spring: where the creek comes out of the rock, a cascade frozen in turquoise lobes down a red-rock step. Big,
// look-only scenery at the edge of the run. 70 x 60 x 50
def('hd_creek_icefall', { N: 32, col: 24, outline: 'soft' }, () => {
  const v = new Vox(70, 60, 52);
  // the rock step behind: strata benches
  for (let x = 0; x < 70; x++) for (let y = 34; y < 60; y++) { const h = 40 + Math.round(6 * Math.sin(x * 0.09) + 3 * Math.sin(y * 0.3)); for (let z = 0; z < h; z++) v.set(x, y, z, hdStrata(z, x, 9)); v.set(x, y, h, HD.snow, 3); }
  // the frozen cascade: lobes stacked down the face and spreading on the snow, pale at the rims, deep where thick
  for (let k = 0; k < 9; k++) {
    const t = k / 8, cx = 35 + Math.sin(k * 1.9) * 9, cy = 36 - t * 30, cz = 40 - t * 36, rx = 8 + t * 10, ry = 6 + t * 6;
    v.ell(cx, cy, cz, rx, ry, 5 + (1 - t) * 3, (x, y, z) => { const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); return d > 0.85 ? HD.tqW : d > 0.6 ? HD.tqL : z % 4 === 0 ? HD.tqD : mtPick(HD.tq, x + y, k); });
  }
  // icicle fringe along the rock lip
  for (let x = 12; x < 60; x += 2) { const L = 3 + (hashf(x, 3, 9) * 8 | 0); for (let z = 40 - L; z < 40; z++) v.set(x, 34, z, HD.tqW); }
  return v;
});
def('hd_creek_bridge', { N: 32, col: 0, outline: 'soft' }, () => {
  // a timber footbridge over the creek: a deck across (along y), railings, a snow cap. Look only: the rider passes under it
  const v = new Vox(14, 130, 30);
  v.box(0, 0, 22, 14, 130, 25, (x, y, z) => z === 24 ? (x === 0 || x === 13 ? MT.beam : mtPick(MT.deck, y >> 1, 4)) : MT.beam);
  v.box(1, 0, 25, 13, 130, 26, HD.snow, 3);
  for (const x of [0, 13]) { v.box(x, 0, 25, x + 1, 130, 26, MT.beam); v.box(x, 0, 30 - 1, x + 1, 130, 30, MT.beam); for (let y = 0; y < 130; y += 8) v.box(x, y, 25, x + 1, y + 1, 30, MT.beam); }
  for (const y of [0, 1, 128, 129]) v.box(2, y, 0, 12, y + 1, 22, MT.beam); // the abutment posts at the two banks
  return v;
});

// ---- the covered bridge out of town (Matt picked it from the reference, 2026-12-15): the run narrows onto a long
// timber truss bridge over the creek gorge and rides THROUGH it, lattice walls either side, tie beams and a gable
// truss overhead every 40 (the roof boards long gone, so the rider stays in sight), plank deck painted underfoot.
// wall panel: a 40-long lattice truss between two posts, 30 tall (look only: the posts are the solid part)
def('hd_cb_wall', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(40, 4, 31);
  v.box(0, 0, 0, 40, 4, 3, MT.beam); v.box(0, 0, 26, 40, 4, 29, MT.beam); v.box(0, 0, 29, 40, 4, 31, HD.snow, 3);
  for (let k = -40; k < 40; k += 8) { v.line(k, 1, 3, k + 23, 1, 26, MT.logD); v.line(k + 23, 2, 3, k, 2, 26, MT.logD); }
  for (const x of [0, 1, 38, 39]) v.box(x, 0, 0, x + 1, 4, 29, MT.beam);
  for (let x = 2; x < 38; x++) for (let z = 3; z < 26; z++) if (!v.get(x, 1, z) && hashf(x >> 2, z >> 2, 41) < 0.12) v.set(x, 0, z, HD.snowB); // snow caught in the lattice
  return v;
});
// post: a squared timber post with a snow cap, the bridge's only solid parts
def('hd_cb_post', { N: 16, col: 3, outline: 'soft' }, () => { const v = new Vox(5, 6, 33); v.box(0, 0, 0, 5, 6, 31, MT.beam); v.box(0, 0, 31, 5, 6, 33, HD.snow, 3); v.box(0, 0, 0, 5, 6, 3, MT.logD); return v; });
// overhead truss: a tie beam right across, a king post and two rafters to a ridge, snow along the top (hung over the run)
def('hd_cb_truss', { N: 32, col: 0, outline: 'soft' }, () => {
  const W = 164, v = new Vox(6, W, 22), c = W / 2;
  v.box(0, 0, 0, 6, W, 3, MT.beam);
  for (let y = 0; y < W; y++) { const z = Math.round(3 + (1 - Math.abs(y + 0.5 - c) / c) * 15); v.box(1, y, z, 5, y + 1, z + 2, MT.beam); v.box(1, y, z + 2, 5, y + 1, z + 3, HD.snow, 3); }
  v.box(2, c - 2, 3, 4, c + 2, 18, MT.logD);
  for (const sd of [-1, 1]) v.line(3, c + sd * 2, 4, 3, c + sd * 40, 12, MT.logD);
  return v;
});
// ---- the ice sculpture by the town (reference idea 2, our own shape): a frozen geyser, a cone of turquoise ice
// terraces with white rims, frozen spills between them, five spires of clear ice. Look only, off the piste past the
// creek's far bank, tall enough to show from the street. A cluster: 160, 110 and 72 across
function vHdIceGeyser(S, H, seed) {
  const v = new Vox(S, S, H), c = S / 2, CH = Math.round(H * 0.67), R = S * 0.47, T = Math.max(6, Math.round(H / 11));
  const rad = (z, a) => { const t = z / CH, step = Math.floor(z / T); return (1 - t) * R * (0.9 + 0.1 * Math.sin(a * 3 + step * 1.7 + seed) + 0.06 * Math.sin(a * 7 + step)) - (z % T) * 0.9; };
  for (let z = 0; z < CH; z++) for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), r = rad(z, a);
    if (d > r) continue;
    const rim = d > r - 2.2 && (z % T) > T - 3, spill = Math.sin(a * 5 + seed) > 0.86;
    v.set(x, y, z, rim ? HD.tqW : spill ? HD.tqL : d > r - 5 ? mtPick(HD.tq, (x >> 2) + (z >> 3), seed) : HD.tqD);
  }
  // spires: clear ice needles off the top terraces
  const sc = S / 120;
  for (const [sx, sy, h, r0] of [[0, 0, 1, 7], [-14, 8, 0.85, 5], [12, 12, 0.79, 5], [10, -14, 0.88, 6], [-10, -12, 0.75, 4]]) {
    const top = Math.round(H * h), z0 = Math.round(CH * 0.7);
    for (let z = z0; z < top; z++) { const r = r0 * sc * (1 - (z - z0) / (top - z0)) + 0.6; v.cyl(c + sx * sc, c + sy * sc, z, z + 1, r, (x, y) => ((x + z) & 3) ? HD.tqL : HD.tqW); }
  }
  return v;
}
def('hd_ice_geyser', { N: 48, col: 0, outline: 'soft' }, () => vHdIceGeyser(160, 136, 5));
def('hd_ice_geyser1', { N: 48, col: 0, outline: 'soft' }, () => vHdIceGeyser(110, 96, 9));
def('hd_ice_geyser2', { N: 32, col: 0, outline: 'soft' }, () => vHdIceGeyser(72, 60, 13));

hoodooRoom({
  id: 'creek', name: 'Creek Town', rule: 'surface', len: 9000, w: 360,
  what: 'A frozen creek runs down beside the main street of a stone town, split from it by a row of cabins with an alley every few seconds: glare ice that slides wide on the bends and pops off little frozen falls, or packed street with porch rails.',
  build() {
    const objs = [], o = (m, ds, lat, rot, ex) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, ex));
    const rnd = mulberry32(4401);
    const alley = (d) => HD_CK_ALLEYS.some(([a, b]) => d > a - 30 && d < b + 30);
    // the divider: cabins in little clusters of two to four, each set a touch off the line and turned its own way, the
    // gaps between clusters filled with a woodpile, a ponderosa or a boulder (a town that grew, not a row; Matt
    // 2026-12-15). Porches to the street (+lat: rot PI turns the porch to +y). The run can slip between clusters.
    let k = 0;
    for (let d = 420; d < 7660;) {
      if (alley(d)) { d += 40; continue; }
      // each cluster sits back from the creek by its own amount and curves a little (lat -66 .. -34: never on the ice)
      const n = 2 + (rnd() * 3 | 0), bend = (rnd() - 0.5) * 0.7, back = rnd() * 22;
      for (let j = 0; j < n && d < 7660 && !alley(d); j++) {
        o('hd_creek_cabin_' + 'abc'[k++ % 3], d, Math.min(-34, HD_CK_DIV - 4 + back + (rnd() - 0.5) * 6 + Math.sin(j * 1.3) * bend * 14), Math.PI + bend + (rnd() - 0.5) * 0.5);
        d += 46 + rnd() * 14;
      }
      const gap = 50 + rnd() * 70;
      if (!alley(d + gap / 2)) o(rnd() < 0.45 ? 'woodpile' : rnd() < 0.6 ? 'hd_ponderosa' + (rnd() * 2 | 0) : 'hd_boulder' + (rnd() * 3 | 0), d + gap / 2 - 20, HD_CK_DIV + (rnd() - 0.5) * 10, rnd() * TAU);
      d += gap;
    }
    // the creek's head: the frozen spring and its rocks
    o('hd_creek_icefall', 120, -250, 0, { fl: OB_NOCOL }); o('hd_boulder1', 260, -215); o('hd_hoodoo0', 60, -170);
    // the far bank of the creek: past the ice, ponderosas and boulders in clumps of two to five, set back at different
    // depths, with open snow between (not a line down the ice)
    for (let d = 480; d < 7700;) {
      const n = 2 + (rnd() * 4 | 0), back = 214 + rnd() * 70;
      for (let j = 0; j < n; j++) o(rnd() < 0.35 ? 'hd_boulder' + (rnd() * 3 | 0) : 'hd_ponderosa' + (rnd() * 2 | 0), d + (rnd() - 0.5) * 60, -back - rnd() * 50, rnd() * TAU);
      d += 140 + rnd() * 260;
    }
    // the town's last split: a red-rock knob between the creek and the street's end, a hoodoo standing on it
    for (let d = 7920; d < 8560; d += 60) o('hd_bluff' + (d / 60 % 3 | 0), d, (rnd() - 0.5) * 10, (rnd() - 0.5) * 0.4);
    o('hd_hoodoo2', 8300, 0);
    // the ice geyser past the creek's far bank, where the town's middle bend swings the street toward it
    // a cluster of three cones, the big one in the middle, as wide together as the street and creek
    o('hd_ice_geyser', 3720, -340, 0, { fl: OB_NOCOL }); o('hd_ice_geyser1', 3560, -290, 1.1, { fl: OB_NOCOL }); o('hd_ice_geyser2', 3880, -280, 2.3, { fl: OB_NOCOL });
    o('hd_ice_geyser2', 3420, -390, 0.6, { fl: OB_NOCOL });
    // the covered bridge: posts every 40 either side of the narrowed run, lattice walls between, a truss overhead at each post
    for (let d = HD_CB0; d <= HD_CB1; d += 40) for (const sd of [-1, 1]) {
      o('hd_cb_post', d, sd * (HD_CB_HW + 4));
      if (d < HD_CB1) o('hd_cb_wall', d + 20, sd * (HD_CB_HW + 4), 0, { fl: OB_NOCOL });
    }
    for (let d = HD_CB0; d <= HD_CB1; d += 40) o('hd_cb_truss', d, 0, 0, { fl: OB_HANG, oz0: 30 });
    // the footbridge where the town ends, high over the creek (look only)
    o('hd_creek_bridge', 7740, -140, Math.PI / 2, { fl: OB_NOCOL });
    const ev = [
      [0, 'w360 g0.24 t:pack'],
      [300, 't7400:ice@-260,' + (HD_CK_DIV - 16)],
      [600, 'R360@30,20,10^b'],
      [900, 'K1@70'],
      [1200, 'D10@-260,' + (HD_CK_DIV - 18)],                     // frozen fall 1 (creek only)
      [1500, 'Pchev@' + (HD_CK_DIV + 6) + ':-1'],
      [1700, 'r20:1000'],
      [2049, 'R560@-30,-28,-26,-14^3,9,9,4'],                      // porch rail along the cabins
      [2250, 'Pgeyser@90'], [2350, 'Pgeyser@25:23'],                // geysers in the street (48_movers.js): ride one as it blows
      [2400, 'D10@-260,' + (HD_CK_DIV - 18)],                     // more frozen falls down the creek
      [2700, 'K2@60'],
      [2900, 'R420@150,160,140^3,9,4'],
      [3000, 'D12@-260,' + (HD_CK_DIV - 18)],                     // frozen fall 2
      [3300, 'K1@-10'],
      [3500, 'l24:900'],
      [3877, 'o6'],
      [3910, 'Pgeyser@70'], [4010, 'Pgeyser@140:23'],
      [4100, 'R600@-28,-30,-26,-32^3,10,10,4'],
      [4300, 'D10@-260,' + (HD_CK_DIV - 18)],
      [4400, 'K1@100'],
      [4800, 'D12@-260,' + (HD_CK_DIV - 18)],                     // frozen fall 3
      [4900, 'Pgeyser@40'], [5020, 'Pgeyser@110:15'], [5140, 'Pgeyser@50:30'],
      [5300, 'r18:1000'],
      [5614, 'R360@120,90,60^b'],
      [6100, 'K2@30 D10@-260,' + (HD_CK_DIV - 18)],
      [6750, 'D12@-260,' + (HD_CK_DIV - 18)],
      [6400, 'R520@-30,-26,-30^3,10,4'],
      [7000, 'l20:900'],
      [7314, 'K1@40'],
      // past the footbridge the creek runs on down the left of a red-rock knob (the town's last split): the creek side
      // is glare ice with a frozen fall to pop, the right side wind lips and a curved rail; the run weaves round the knob
      [7700, 'w340 g0.34 t1060:ice@-180,-50'],
      [7760, 'i760+100@0:40 r24:900'],
      [8150, 'J2@100 D14@-180,-50'],
      [8180, 'R360@110,120,100^3,9,4'],
      [8300, 'K1@-110 l24:900'],
      [8690, 'w' + HD_CB_HW * 2],                                  // onto the covered bridge
    ];
    const room = {
      col: '#fbf8f6', tint: 0.2, pat: 'cord', clear: true, objs, threshold: 'hd_creek_cabin_b',
      edge: [{ m: ['hd_creek_cabin_a', 'hd_creek_cabin_c', 'woodpile', 'hd_creek_cabin_b', 'hd_ponderosa1'], d0: 30, rows: 2, gap: 62, rowGap: 34, skip: 0.3, jit: 26, sides: [1], ds0: 300, ds1: 7700 },
        { m: ['hd_ponderosa0', 'hd_bluff1', 'hd_ponderosa1', 'hd_bluff0'], d0: 90, rows: 2, gap: 50, rowGap: 40, skip: 0.3, jit: 20, sides: [1] },
        { m: ['hd_bluff0', 'hd_bluff2', 'hd_bluff1'], d0: 40, rows: 1, gap: 64, skip: 0.1, ds0: 7700, ds1: HD_CB0 - 60 }],
      paint(ds, lat, cs, on, hw) {
        hdNoon(cs, ds, lat);
        // the covered bridge: a plank deck across the run, the creek gorge far below either side of it
        if (ds > HD_CB0 - 20 && ds < HD_CB1 + 100) {
          const al = Math.abs(lat), e = Math.min(ds - (HD_CB0 - 20), HD_CB1 + 100 - ds);
          if (al < HD_CB_HW + 6) { const row = Math.floor(ds / 6), c = (ds % 6) < 1 ? MT.logD : mtPick(MT.deck, row + (Math.floor(lat / 30) & 1), 7); cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return; }
          if (e > 30) { const k = clamp((al - HD_CB_HW - 6) / 60, 0, 1), c = vnoise(ds * 0.03, lat * 0.03, 72) > 0.6 ? HD.tq[1] : HD.tqD; const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, dk = 0.45 + 0.3 * k; cs[0] = r * dk; cs[1] = g * dk; cs[2] = b * dk; return; }
        }
        // the creek: glare turquoise ice with white cracks, snow banks along its edges
        const bank = -(hw || 180) - 22 - 14 * Math.sin(ds * 0.006) - 8 * Math.sin(ds * 0.023 + 1); // the far bank wanders
        const cR = ds < 7720 ? HD_CK_DIV - 16 : -50; // past the bridge the creek is the knob's left lane
        if (ds > 260 && ds < 8760 && lat < cR && lat > bank) {
          const e = Math.min(cR - lat, lat - bank), n = vnoise(ds * 0.02, lat * 0.05, 71);
          if (e < 6) { cs[0] = 226; cs[1] = 236; cs[2] = 248; return; }
          const c = n > 0.62 ? HD.tqL : n < 0.3 ? 0x7ccfd6 : 0x9adfe2;
          cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255;
          if (Math.abs(Math.sin(ds * 0.021 + lat * 0.08 + 2 * Math.sin(lat * 0.03))) < 0.03) { cs[0] = 240; cs[1] = 252; cs[2] = 252; }
          return;
        }
        // the street: trodden snow, warm, a wheel rut pair
        if (ds > 300 && ds < 7700 && lat > HD_CK_DIV + 18 && Math.abs(Math.abs(lat - 60 - 10 * Math.sin(ds * 0.004)) - 10) < 1.5) { cs[0] *= 0.93; cs[1] *= 0.93; cs[2] *= 0.95; }
        if (ds > 7700) hdRockShow(ds, lat, cs, on, hw, 0.8, 64);
      },
    };
    return { room, ev };
  },
});
