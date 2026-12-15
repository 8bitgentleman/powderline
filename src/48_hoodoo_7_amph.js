// ==== 48_hoodoo_7_amph.js ====
// The Rock Amphitheatre (Hoodoo room `amph`, rule `finish` + `levels`): the run drops into a natural bowl of red rock with
// stone seating cut in tiers down to a stage, and the finish line is on the stage floor. As the player meets it (len 5600):
//   0..800      the bowl's mouth: bluffs close in on both sides and the run widens to 420.
//   800..3500   the tiers: nine steps of stone seating down the middle (lat -120..120), each a small drop (D13) with a
//               lip of rim stone. Pop every step for a chain of airs (each one a trick). Outside them the seating is
//               ramped (the ride-around of each partial drop) and the bowl's walls are banked: carve the outer berm
//               round the tiers instead, no air, faster if you hold the wall.
//   3500..5600  the stage floor: two big banked turns (right, a kicker, left) carve down into it, twin rails, a last
//               kicker, crowds and stands, the finish line; the stage stands past the corral.
// Play rule (levels): a staircase of small drops against a banked wall: combo the steps or carve the berm.
// Models (hd_amph_*): seats (a length of stone seating tiers for the bowl's sides), stage (timber stage between two red
// rock towers with a truss of lights and banners in the course's colours), totem? no: a stone marker post (the tiers' ends).
const HD_AMPH_T0 = 900, HD_AMPH_STEP = 290, HD_AMPH_N = 9, HD_AMPH_HALF = 120;

// seats: three tiers of cut stone stepping up away from the run (+y), snow on each tread, 64 long
def('hd_amph_seats', { N: 48, col: [33, 18], outline: 'soft' }, () => {
  const v = new Vox(66, 40, 22);
  for (let t = 0; t < 4; t++) for (let x = 0; x < 66; x++) for (let y = t * 10; y < 40; y++) for (let z = t * 5; z < t * 5 + 5; z++) {
    const blk = Math.floor((x + (t & 1) * 6) / 12), edge = (x + (t & 1) * 6) % 12 === 0;
    v.set(x, y, z, edge ? HD.deep[1] : z === t * 5 + 4 && y < t * 10 + 2 ? mtPick(HD.rim, blk, 5) : mtPick(HD.pale.concat(HD.red), blk + t * 7, 5));
  }
  v.paint((x, y, z, c, top) => top && !(y % 10 < 2) ? (hashf(x >> 1, y, 3) < 0.85 ? HD.snow : HD.snowB) : null);
  return v;
});
// stage: a timber deck between two red rock towers, a lighting truss across them, banners in lemon, cyan and rose. Faces
// -y (up the run, toward the riders coming down). 120 x 50 x 64
def('hd_amph_stage', { N: 32, col: [60, 25], outline: 'soft', night: true }, () => {
  const v = new Vox(124, 52, 66), cx = 62;
  // the towers: rock pillars with snow ledges
  for (const tx of [12, 112]) for (let z = 0; z < 60; z++) { const r = 11 - z * 0.06 + (z % 10 < 4 ? 1 : 0); v.cyl(tx, 26, z, z + 1, r, (x, y) => hdStrata(z, x + y, 41)); if (z % 10 === 4) v.cyl(tx, 26, z, z + 1, r + 0.4, (x, y) => Math.hypot(x + 0.5 - tx, y + 0.5 - 26) > r - 1 ? HD.snow : null, 3); }
  for (const tx of [12, 112]) v.cyl(tx, 26, 60, 63, (t) => 9 - t * 4, HD.snow, 3);
  // the deck: timber on a stone plinth, steps at the front
  v.box(24, 12, 0, 100, 48, 6, (x, y, z) => z < 3 ? mtPick(HD.red, x >> 3, 4) : MT.beam);
  v.box(24, 12, 6, 100, 48, 7, (x, y) => mtPick(MT.deck, x >> 1, 6));
  for (let k = 0; k < 3; k++) v.box(44, 12 - (k + 1) * 3, 0, 80, 12 - k * 3, 6 - (k + 1) * 2, MT.beam);
  // back wall of timber with a big sun disc in lemon and tangerine (our own sign, no words)
  v.box(26, 44, 7, 98, 48, 40, (x, y, z) => (x % 8 === 0 ? MT.beam : mtPick(MT.log, x >> 3, 7)));
  for (let x = 26; x < 98; x++) for (let z = 7; z < 40; z++) { const d = Math.hypot(x + 0.5 - cx, z - 24); if (d < 12) v.set(x, 43, z, d < 8 ? MT.lemon : MT.tang, 2); else if (d < 16 && Math.abs(Math.sin(Math.atan2(z - 24, x + 0.5 - cx) * 8)) > 0.7) v.set(x, 43, z, MT.lemon); }
  // the truss across the towers, lamps hanging under it, banners down from it
  for (let x = 16; x < 108; x++) for (const z of [48, 52]) { v.set(x, 26, z, HD.ink); v.set(x, 30, z, HD.ink); if ((x & 3) === 0) { v.line(x, 26, 48, x + 2, 30, 52, 0x56627a); } }
  for (let x = 30; x < 96; x += 11) { v.set(x, 26, 47, MT.glow, 2); v.set(x, 27, 46, MT.glow, 2); }
  [MT.lemon, HD.tq[0], MT.rose, MT.lemon, HD.tq[0], MT.rose].forEach((c, k) => { const x = 30 + k * 12; for (let z = 30; z < 47; z++) for (let w = 0; w < 5; w++) if (z > 32 || Math.abs(w - 2) <= z - 30) v.set(x + w, 28, z, z === 46 ? HD.ink : c); });
  // a little snow on the deck's front corners and the truss
  for (let x = 16; x < 108; x += 2) v.set(x, 28, 53, HD.snow, 3);
  return v;
});

hoodooRoom({
  id: 'amph', name: 'Rock Amphitheatre', rule: 'levels', len: 5600, w: 420,
  what: 'A bowl of red rock with stone seating cut in tiers down to a stage: pop every step of the staircase for a chain of airs, or carve the banked wall round them. The finish line is on the stage floor.',
  build() {
    const objs = [], o = (m, ds, lat, rot, ex) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, ex));
    // seating along the bowl's sides above the banked wall, two rows deep
    for (let d = 700; d < 4200; d += 64) for (const sd of [-1, 1]) for (const k of [0, 1]) o('hd_amph_seats', d + k * 32, sd * (250 + k * 44), sd > 0 ? Math.PI : 0, { fl: OB_NOCOL });
    // a marker stone at each end of every tier, so the steps read from far up the run
    for (let k = 0; k < HD_AMPH_N; k++) for (const sd of [-1, 1]) o('hd_boulder2', HD_AMPH_T0 + k * HD_AMPH_STEP - 20, sd * (HD_AMPH_HALF + 14));
    // the stage past the corral (backdrop), hoodoos framing the mouth
    o('hd_amph_stage', 5600 + 300 + 900, 0, 0);
    o('hd_hoodoo3', 300, -190); o('hd_hoodoo1', 420, 200); o('hd_hoodoo0', 640, -230);
    const ev = [[0, 'w420 g0.32 t:pack'], [300, 'J1@-120'], [500, 'K1@60']];
    // the tiers: partial drops in the middle, a lip of stone at each
    for (let k = 0; k < HD_AMPH_N; k++) ev.push([HD_AMPH_T0 + k * HD_AMPH_STEP, `D13@-${HD_AMPH_HALF},${HD_AMPH_HALF}`]);
    ev.push([HD_AMPH_T0 - 100, `Q${HD_AMPH_N * HD_AMPH_STEP + 200}l:28 Q${HD_AMPH_N * HD_AMPH_STEP + 200}r:28`]);
    // the finale: a big air between the stands, twin curved rails, a last kicker at the line
    // then two big banked turns carve down into the arena (reference idea 4, Matt 2026-12-15): right, a kicker on the
    // straight between, left, then the twin rails and a last kicker at the line
    ev.push([3640, 'b27r28:700'], [4020, 'K2@0'], [4140, 'b27l28:700'], [4520, 'R420@-70,-56,-64,-80^3,10,10,4'], [4521, 'R420@70,56,64,80^3,10,10,4'], [5000, 'K1@0']);
    ev.push([HD_AMPH_T0 + HD_AMPH_N * HD_AMPH_STEP + 120, 'g0.16'], [4000, 'x Pstand@-235:-1 Pstand@235'], [4500, 'x'], [4800, 'g0.1']);
    const tierAt = (ds) => { const u = (ds - HD_AMPH_T0) / HD_AMPH_STEP, k = Math.round(u); return k >= 0 && k < HD_AMPH_N ? ds - (HD_AMPH_T0 + k * HD_AMPH_STEP) : null; };
    const room = {
      col: '#fbf6f4', tint: 0.2, pat: 'cord', clear: true, objs, threshold: 'hd_hoodoo2',
      edge: [{ m: ['hd_bluff1', 'hd_bluff0', 'hd_bluff2'], d0: 150, rows: 2, gap: 64, rowGap: 50, skip: 0.05 }],
      rows: [{ m: ['parkflag', 'parkflag2'], step: 60, lats: ['L', 'R'], d: 6, ds0: 3700 }],
      paint(ds, lat, cs, on, hw) {
        hdNoon(cs, ds, lat);
        // each tier: a lip of rim stone and a band of red seating below it, snow in its treads
        const t = tierAt(ds);
        if (t != null && Math.abs(lat) < HD_AMPH_HALF + 2) {
          if (t > -4 && t <= 0) { const c = HD.rim[(Math.floor(lat / 12) & 1)]; cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return; }
          // below the lip: four rows of stone seats, each a dark riser, a red seat in blocks, a line of snow on its tread
          if (t > 0 && t < 64) {
            const row = Math.floor(t / 16), u = t - row * 16, blk = Math.floor((lat + 200 + row * 7) / 14);
            const c = u < 3 ? HD.deep[1] : u > 13 ? HD.snowB : (lat + 200 + row * 7) % 14 < 1.5 ? HD.deep[0] : mtPick(HD.red, blk + row * 5, 9);
            cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return;
          }
        }
        hdRockShow(ds, lat, cs, on, hw, ds < 900 ? 0.8 : 0.5, 67);
      },
    };
    return { room, ev };
  },
});
