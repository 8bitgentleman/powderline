// ==== 48_town_floe.js ====
// Town set piece: Floe River and Bridge (town piece `floe`, rule: commit, night). Idea from tile 13 of project files
// city/ideas_capital.png (a line that crosses a wide frozen river beside a road bridge); ours is our own old
// stone-and-iron bridge over a river broken into floes, built from nothing in the reference.
// As the player meets it (downhill is up the screen):
//   0-540     the near embankment: a promenade in fan-laid setts under ornate lamps, the bridge head on the left
//             (two lamp pylons). A curved quay-railing rail on the right runs off the embankment's lip.
//   540       THE CHOICE, and the commit: the river side (right two thirds) is the embankment wall, a drop (D) onto
//             the ice; the left third is the bridge approach, a gentle ramp. From here a solid balustrade (stone
//             newels and iron railing bays) runs down the bridge's inner edge: once you are on the floes or on the
//             deck you stay there, unless you ollie onto the inner parapet rail and transfer off its far side.
//   540-2540  the river. RISKY / FAST (right): floe to floe over six open-water leads (X ...:w, the engine's water
//             look) 64 to 100 long, some with an ice neck. Down the middle a braid of fast sheet ice (t:ice), drifted
//             powder by the far edge (t:pow, wind lips). Floe-edge kickers with painted red chevrons, a coal barge
//             frozen in (its hatch covers are a box rail that kicks up over the bow, over the third lead), a tug
//             across the river, pressure ridges (solid) with a wind lip in their lee, a curved timber ice boom rail
//             whose raised end throws you over the fifth lead. The bridge's piers stand out into the river from the
//             deck's edge (solid cutwaters with ice collars and lamps).
//             SAFE / SLOW (left): the bridge deck, ~95 wide, dry all the way: setts with snow ruts drag (a lane with a
//             negative boost). Its two parapets are long grind rails (iron railings, curved with the bridge's bow),
//             90 apart for transfers, with rail items: gaps at the pier refuges, bars at the lamp brackets, tokens.
//   2440-2552 the last lead (~100 long, the reference's big jump over a hole) lies against the far embankment wall:
//             a solid granite wall across the river side with one gap, the slipway (an ice neck crosses the lead to
//             it). The K2 before it throws you over the water AND the wall onto the far quay: the finale.
//   2552-3200 the far embankment: the setts promenade again, the bridge lands, crowd under the lamps.
// In the engine: leads are X crevasses (fall in = bail) drawn as water by the room's water option; the deck never
// gets a lead (spans start just right of the inner balustrade). Balustrade bays, pier noses, the quay wall, ridges and
// the tug are solid objs (circle colliders chained so there is no gap) and are pushed onto C.F.botSolid (kit). The
// barge is OB_NOCOL with an R along its hatch covers. Lamps light the snow via LIGHT_SRC.
// Models (all new, tn_floe_*): balus (balustrade bay: stone newel, cast-iron railing, hazard plinth, lemon top rail),
//   lamp (ornate three-lantern lamp standard on a pedestal), pier (bridge pier cutwater with ice collar, flood gauge),
//   barge (coal barge frozen in, tarpaulined hatches, stern cabin), tug (river tug, tall funnel, fender tyres),
//   ridge (pressure ridge of tilted ice blocks), quay (granite embankment wall bay with coping and mooring ring),
//   steps (embankment stair down to the ice), buoy (channel buoy frozen in, blinking), boom (ice-boom float, look only), slab (loose floe slab, off-piste).
// Surprising: the bridge bows out a little (TN_FLOE_IE), so every rail, balustrade bay and lead span reads the same
// function; rail lats are sampled from it, which makes the parapet rails gentle curves.

const TN_FLOE_HW = 200, TN_FLOE_LEN = 3300;
const TN_FLOE_LIP = 540, TN_FLOE_B0 = 250, TN_FLOE_B1 = 2780, TN_FLOE_QUAY = 2620, TN_FLOE_QD = 12;
// the bridge deck's inner (river side) edge at ds: it bows out a little toward the middle of the river
const TN_FLOE_IE = (ds) => -72 + 12 * Math.sin(Math.PI * clamp((ds - TN_FLOE_B0) / (TN_FLOE_B1 - TN_FLOE_B0), 0, 1));
const TN_FLOE_OE = (ds) => TN_FLOE_IE(ds) - 96; // its outer edge
const TN_FLOE_PIERS = [760, 1180, 1600, 2020, 2440];
// the leads: [ds, w, spans [[lat0, lat1]]]; lat0 'IE' starts just right of the inner balustrade
const TN_FLOE_LEADS = [
  [880, 60, [['IE', 28], [64, 400]]],      // the first pair: an ice neck at 28..64, a little floe, then water right across
  [996, 56, [['IE', 400]]],
  [1520, 70, [['IE', -24], [16, 400]]],    // the second pair: a neck by the bridge; the barge's bow throws you over both
  [1640, 60, [['IE', 400]]],
  [2500, 120, [['IE', 100], [140, 400]]],  // the big one against the quay wall, the slipway neck at 100..140
];
const TN_FLOE_SLIP = [100, 140];
// kickers on the floe edges (painted chevrons lead into them): [ds, lat, token]
const TN_FLOE_KICKS = [[820, 20, 'K1'], [1450, -40, 'K1'], [2436, 20, 'K1']];

// ---------- palette and helpers ----------
const TN_FLOE_C = {
  gran: [0xb4aec2, 0xa49eb4, 0xc2bcd0], granD: 0x857f98, mort: 0x938ca6, cope: [0xd6d0e0, 0xccc6d8],
  iron: 0x2a2436, ironL: 0x3e3a52, ironG: 0x2e4450, gold: 0xffd84a, lemon: 0xffd84a, tang: 0xff8a3c, ink: 0x2a2436,
  snow: 0xf7faff, snowB: 0xdde8f6, snowD: 0xbdcfe8, ice: [0xbfe6f2, 0xa8d8ea, 0xd2eef8], iceD: 0x8cc8e0, iceK: 0x6aa8c8,
  glow: 0xffd27a, glowW: 0xfff0b0, glass: 0x3c5878, cream: 0xfff1dc, cyan: 0x3cc4cc, rose: 0xe8507a,
  hull: [0x2f6a7a, 0x285e6e, 0x367888], hullT: [0xd8465e, 0xc63e54, 0xe25a70], rust: [0xa85a32, 0x8c4a2a], wood: [0x8c5a34, 0x7e4f2c, 0x9a663c], beam: 0x4a2d1e,
  tarp: [0x3cc4cc, 0x34b4bc, 0x46d0d6], coal: 0x2e2a38,
};
const tnFloePick = (a, n, seed) => a[(hashf(n, seed, 5) * a.length) | 0];
// granite ashlar: blocks 6 long, 3 tall, staggered courses, a tone per block, mortar joints
function tnFloeAshlar(u, z, seed) {
  const row = Math.floor(z / 3), k = u + (row & 1) * 3;
  if (z % 3 === 2 || ((k % 6) + 6) % 6 === 0) return TN_FLOE_C.mort;
  return tnFloePick(TN_FLOE_C.gran, Math.floor(k / 6) * 7 + row * 31, seed);
}
const tnFloeBand = (x, y, z) => (((x + y + z) >> 1) & 1) ? TN_FLOE_C.tang : TN_FLOE_C.ink;
// thick snow on every upward face above z0, a blue rim where it rolls off an edge, flagged flat
function tnFloeSnow(v, z0, seed, bare = 0.1) {
  v.paint((x, y, z, c, top, side) => {
    if (!top || z < z0 || c === TN_FLOE_C.glow || c === TN_FLOE_C.glowW) return null;
    const h = hashf(x >> 1, y >> 1, seed);
    if (h < bare) return null;
    return side ? TN_FLOE_C.snowB : h < 0.22 ? TN_FLOE_C.snowB : TN_FLOE_C.snow;
  });
  for (let i = 0; i < v.f.length; i++) if (v.f[i] === 1 && (v.c[i] === TN_FLOE_C.snow || v.c[i] === TN_FLOE_C.snowB)) v.f[i] = 3;
  return v;
}
// ice rubble packed round anything frozen in: pans shoved up against it, snow on their tops
function tnFloeCollar(v, inside, seed, reach = 4) {
  for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) {
    if (inside(x, y)) continue;
    let near = 99;
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (inside(x + dx, y + dy)) near = Math.min(near, Math.hypot(dx, dy));
    if (near > reach) continue;
    const h = Math.round((reach + 0.6 - near) * (0.6 + hashf(x >> 1, y >> 1, seed) * 0.8));
    for (let z = 0; z < h; z++) {
      const cap = z === h - 1 && hashf(x >> 1, y >> 1, seed + 1) < 0.6;
      v.set(x, y, z, cap ? TN_FLOE_C.snow : (z + (x >> 1)) % 4 === 0 ? TN_FLOE_C.iceD : tnFloePick(TN_FLOE_C.ice, (x >> 1) + (y >> 1) * 7 + z, seed), cap ? 3 : 1);
    }
  }
}

// ---------- models ----------
// A balustrade bay, 14 along the bridge, 6 across, 9 tall: a granite plinth with the hazard band at its foot, a stone
// newel post at the uphill end with a snow cap, a cast-iron railing panel (bars, a scroll in each, a lemon top rail:
// the parapet rail rides on it). Chained every 14: the bridge's parapet, solid.
def('tn_floe_balus', { N: 32, col: 7 }, () => {
  const C = TN_FLOE_C, v = new Vox(14, 6, 10);
  v.box(0, 0, 0, 14, 6, 3, (x, y, z) => z < 2 ? tnFloeBand(x, y, z) : tnFloeAshlar(x + y * 3, z + 1, 7));
  v.box(0, 0, 3, 14, 6, 4, (x, y) => tnFloePick(C.cope, x >> 2, 3)); // plinth coping
  // the newel: dressed stone, a moulded cap, snow on it
  v.box(0, 0, 4, 4, 6, 8, (x, y, z) => z === 6 ? C.granD : tnFloeAshlar(y + x * 2, z, 9));
  v.box(0, 0, 8, 4, 6, 9, C.cope[0]); v.box(0, 1, 9, 4, 5, 10, C.snow, 3);
  // the railing: bars every other voxel, a mid rail, a scroll between the rails, the lemon top rail
  for (let x = 4; x < 14; x++) for (const y of [2, 3]) {
    if (x % 2 === 0) for (let z = 4; z < 8; z++) v.set(x, y, z, C.iron);
    v.set(x, y, 5, C.ironL);
    if (x % 4 === 1 && y === 2) { v.set(x, y, 6, C.ironG); v.set(x + 1, y, 7, C.ironG); }
    v.set(x, y, 8, C.lemon);
  }
  // snow lying on the plinth either side of the bars
  for (let x = 4; x < 14; x++) for (const y of [0, 1, 4, 5]) if (hashf(x >> 1, y, 4) < 0.75) v.set(x, y, 4, hashf(x, y, 5) < 0.3 ? C.snowB : C.snow, 3);
  return v;
});

// The ornate lamp standard: a stone pedestal (hazard band at its foot), a fluted cast-iron column with a flared base and
// a lemon collar, a scrolled crosspiece carrying two lanterns and a taller crown lantern, snow on every cap. 11 x 11 x 38
def('tn_floe_lamp', { N: 24, col: 3.5, outline: 'soft', night: true }, (n) => {
  const C = TN_FLOE_C, v = new Vox(11, 11, 38), c = 5.5, lit = n ? C.glowW : C.glow;
  v.box(1, 1, 0, 10, 10, 6, (x, y, z) => z < 2 ? tnFloeBand(x, y, z) : z === 5 ? C.cope[0] : tnFloeAshlar(x + y, z, 13));
  v.box(1, 1, 6, 10, 10, 7, C.snow, 3);
  v.cyl(c, c, 6, 10, (t) => 3 - t * 1.4, (x, y, z) => z === 9 ? C.lemon : C.ironG);
  v.cyl(c, c, 10, 26, 1.5, (x, y, z) => (x + y) % 2 ? C.ironG : C.iron); // fluting
  v.cyl(c, c, 18, 19, 2, C.lemon);
  // the crosspiece with scrolls, lanterns hung from each end
  v.line(1, 5, 26, 9, 5, 26, C.iron); v.set(2, 5, 25, C.iron); v.set(8, 5, 25, C.iron); v.set(3, 5, 27, C.ironG); v.set(7, 5, 27, C.ironG);
  for (const x of [0, 9]) {
    v.box(x, 4, 21, x + 2, 7, 25, (xx, y, z) => z === 21 || z === 24 ? C.iron : lit, 2);
    v.box(x, 4, 25, x + 2, 7, 26, C.iron); v.set(x, 5, 26, C.snow, 3);
  }
  // the crown lantern
  v.cyl(c, c, 26, 28, 1.5, C.iron);
  v.box(4, 4, 28, 7, 7, 33, (x, y, z) => z === 28 ? C.iron : (x + y + z) % 5 === 0 ? C.iron : lit, 2);
  v.cyl(c, c, 33, 35, (t) => 2.4 - t * 1.2, C.iron);
  v.cyl(c, c, 35, 36, 1.2, C.snow, 3);
  v.set(5, 5, 36, C.lemon, 2); v.set(5, 5, 37, C.lemon, 2);
  // the base flare shows lit iron leaves at night
  for (const k of [0, 1, 2, 3]) { const a = k * TAU / 4 + 0.4; v.set(Math.round(c - 0.5 + 2.6 * Math.cos(a)), Math.round(c - 0.5 + 2.6 * Math.sin(a)), 7, C.lemon); }
  return v;
});

// A bridge pier's cutwater standing out into the river from under the deck: a battered granite pier, pointed into
// the stream, a pedestal on its top (the lamp stands on it), an iron flood gauge on its nose in ink and lemon, a
// collar of shoved-up ice and icicles under the deck edge. The deck's edge is at y 0; the nose points +y. 24 x 34 x 14
def('tn_floe_pier', { N: 48, col: 12, outline: 'soft' }, () => {
  const C = TN_FLOE_C, L = 24, D = 34, v = new Vox(L, D, 15), cx = L / 2;
  const half = (y, z) => { const b = (11 - z * 0.25); return y < 18 ? b : b * Math.max(0, (D - 2 - y) / (D - 20)); };
  const inside = (x, y) => y >= 0 && y < D - 1 && Math.abs(x + 0.5 - cx) <= half(y, 0);
  for (let z = 0; z < 12; z++) for (let y = 0; y < D; y++) for (let x = 0; x < L; x++) {
    const d = Math.abs(x + 0.5 - cx), h = half(y, z);
    if (d > h) continue;
    let c = tnFloeAshlar(y + (x > cx ? 50 : 0), z, 17);
    if (z === 9 && d > h - 1.2) c = C.cope[1]; // a string course
    if (z === 2 || z === 3) c = (d > h - 1.2) ? tnFloeBand(x, y, z) : c; // the hazard band above the ice
    v.set(x, y, z, c);
  }
  // the top: coping, a pedestal block at the refuge, snow
  for (let y = 0; y < D; y++) for (let x = 0; x < L; x++) { const d = Math.abs(x + 0.5 - cx), h = half(y, 11); if (d <= h) v.set(x, y, 12, d > h - 1.3 ? C.cope[0] : C.snow, d > h - 1.3 ? 1 : 3); }
  v.box(cx - 4, 14, 12, cx + 4, 22, 14, (x, y, z) => z === 13 ? C.snow : C.cope[1], 1);
  // the flood gauge down the nose: ink and lemon marks, a cyan band where last spring's flood reached
  for (let z = 4; z < 12; z++) { v.set(cx - 1, D - 3 - Math.round(z * 0.25), z, z % 2 ? C.lemon : C.ink); if (z === 8) v.set(cx, D - 3 - 2, z, C.cyan); }
  // icicles under the coping on the uphill face (the camera's side)
  for (let y = 1; y < 18; y += 3) if (hashf(y, 2, 9) < 0.7) for (let z = 9 - (hashf(y, 3, 9) * 3 | 0); z < 11; z++) v.set(0, y, z, 0xdff4ff, 3);
  tnFloeCollar(v, inside, 21, 5);
  return v;
});

// A coal barge frozen in: a long low hull in teal with a cream sheer stripe and an ink boot top, the hold under
// tarpaulined hatch covers in cyan with lemon coamings (the rideable top: the course lays a box rail along them), a
// little stern cabin to port with a lit window and a stovepipe, a raised forecastle at the bow, bollards, an anchor
// chain, coal spilled on the ice, a drift banked up over the stern so you can ride straight on. 124 x 36 x 18
const TN_FLOE_BARGE = { L: 124, W: 36, hatchZ: 8 };
def('tn_floe_barge', { N: 64, col: 0, outline: 'soft', night: true }, (n) => {
  const C = TN_FLOE_C, { L, W } = TN_FLOE_BARGE, v = new Vox(L, W, 18), cy = W / 2;
  const half = (x) => x > L - 18 ? 15 * Math.sqrt(Math.max(0, (L - 1 - x) / 17)) : x < 4 ? 13 + x * 0.5 : 15; // a rounded bow, a square stern
  const inHull = (x, y) => x >= 1 && x < L - 1 && Math.abs(y + 0.5 - cy) <= half(x);
  const DZ = 5;
  for (let x = 1; x < L - 1; x++) for (let y = 0; y < W; y++) {
    const hh = half(x), d = Math.abs(y + 0.5 - cy);
    if (d > hh) continue;
    if (d < hh - 2) { v.set(x, y, DZ, (y + x * 0) % 4 === 0 ? C.beam : tnFloePick(C.wood, (y >> 2) * 7 + (x / 13 | 0), 3)); v.set(x, y, 0, C.beam); continue; }
    for (let z = 0; z <= DZ + 1; z++) {
      let c = tnFloePick(C.hull, (z >> 1) + (x / 20 | 0), 4);
      if (z === DZ + 1) c = C.hull[1];
      else if (z === DZ) c = C.cream;
      else if (z <= 1) c = C.ink;
      if (z > 1 && z < DZ && x % 19 === 9) c = tnFloePick(C.rust, z, x); // rust weeping from the rivet seams
      v.set(x, y, z, c);
    }
  }
  // the hatches: four covers in a row, cyan tarps on a lemon-edged coaming, ropes across in ink
  for (let k = 0; k < 4; k++) {
    const x0 = 18 + k * 22, x1 = x0 + 20;
    for (let x = x0; x < x1; x++) for (let y = cy - 8; y < cy + 8; y++) {
      const edge = x === x0 || x === x1 - 1 || y === cy - 8 || y === cy + 7;
      for (let z = DZ + 1; z < TN_FLOE_BARGE.hatchZ; z++) v.set(x, y, z, edge ? C.ink : C.beam);
      v.set(x, y, TN_FLOE_BARGE.hatchZ, edge ? C.lemon : (x - x0) % 6 === 3 ? C.ink : tnFloePick(C.tarp, (y >> 2) + k * 5, 6));
      if (!edge && hashf(x >> 1, y >> 1, k + 40) < 0.45) v.set(x, y, TN_FLOE_BARGE.hatchZ + 1, hashf(x, y, 3) < 0.3 ? C.snowB : C.snow, 3);
    }
  }
  // the stern cabin to port (low y): plank walls, a lit window facing up the run, a stovepipe, a snow roof
  const ax0 = 3, ax1 = 15, ay0 = 3, ay1 = 12;
  for (let x = ax0; x < ax1; x++) for (let y = ay0; y < ay1; y++) for (let z = DZ + 1; z < DZ + 9; z++) {
    if (!(x === ax0 || x === ax1 - 1 || y === ay0 || y === ay1 - 1)) continue;
    let c = (y + x) % 3 === 0 ? C.beam : tnFloePick([0xe8507a, 0xd8466e, 0xf05e86], (x + y) >> 2, 2), f = 1;
    if (x === ax0 && y > ay0 + 2 && y < ay1 - 3 && z > DZ + 3 && z < DZ + 7) { c = n ? C.glowW : C.glow; f = 2; }
    if (y === ay1 - 1 && x > ax0 + 4 && x < ax0 + 8 && z < DZ + 7) c = C.cream; // its door
    v.set(x, y, z, c, f);
  }
  v.box(ax0 - 1, ay0 - 1, DZ + 9, ax1 + 1, ay1 + 1, DZ + 10, C.beam);
  v.box(ax0 - 1, ay0 - 1, DZ + 10, ax1 + 1, ay1 + 1, DZ + 12, C.snow, 3);
  v.box(ax1 - 4, ay0 + 2, DZ + 10, ax1 - 2, ay0 + 4, 18, C.iron); v.set(ax1 - 3, ay0 + 3, 17, C.lemon, 2);
  // the forecastle: a raised bow deck, a windlass in ink, the anchor chain over the side
  for (let x = L - 14; x < L - 1; x++) for (let y = 0; y < W; y++) if (inHull(x, y) && Math.abs(y + 0.5 - cy) < half(x) - 1) { v.set(x, y, DZ + 1, C.beam); v.set(x, y, DZ + 2, tnFloePick(C.wood, y >> 2, 8)); }
  v.box(L - 12, cy - 4, DZ + 3, L - 9, cy + 4, DZ + 5, C.ink);
  for (let k = 0; k < 9; k++) v.set(L - 8 + (k >> 2), W - 3 + Math.min(2, k >> 2), DZ + 2 - (k >> 1), k & 1 ? C.ironL : C.iron);
  // bollards at the four corners, a lemon life ring on the cabin
  for (const [x, y] of [[6, 2], [6, W - 3], [L - 20, 3], [L - 20, W - 4]]) { v.box(x, y, DZ + 1, x + 2, y + 1, DZ + 4, C.iron); v.set(x, y, DZ + 4, C.snow, 3); }
  v.box(ax1 - 1, ay0 + 4, DZ + 3, ax1, ay0 + 7, DZ + 6, C.lemon); v.set(ax1 - 1, ay0 + 5, DZ + 4, C.rose); v.set(ax1 - 1, ay0 + 5, DZ + 4, C.lemon);
  tnFloeCollar(v, inHull, 33, 4);
  // the drift over the stern on the centreline: rides you up onto the hatch covers
  for (let x = 0; x < 18; x++) for (let y = cy - 7; y < cy + 7; y++) {
    const h = Math.min(TN_FLOE_BARGE.hatchZ, Math.round(1 + x * 0.42 + hashf(x >> 1, y >> 1, 3) * 0.8));
    if (x < 1 && h > 2) continue;
    for (let z = 0; z <= h; z++) if (!v.get(x, y, z) || z === h) v.set(x, y, z, z === h ? (hashf(x, y, 8) < 0.25 ? C.snowB : C.snow) : C.snowD, 3);
  }
  return tnFloeSnow(v, DZ + 1, 37, 0.35);
});

// A river tug frozen in across the stream: a stout rose hull with a black rubbing strake and tyre fenders all round,
// a tall cream wheelhouse lit at night, a funnel in lemon with an ink band and our cyan wave, a towing hook aft.
// 56 x 24 x 36, solid
def('tn_floe_tug', { N: 64, col: 11, outline: 'soft', night: true }, (n) => {
  const C = TN_FLOE_C, L = 56, W = 24, v = new Vox(L, W, 36), cy = W / 2;
  const half = (x) => x > L - 16 ? 10.5 * Math.pow(Math.max(0, (L - 1 - x) / 15), 0.55) : x < 6 ? 8 + x * 0.42 : 10.5;
  const inHull = (x, y) => x >= 1 && x < L - 1 && Math.abs(y + 0.5 - cy) <= half(x);
  const dz = (x) => 6 + Math.round(Math.max(0, x - 36) * 0.12);
  for (let x = 1; x < L - 1; x++) for (let y = 0; y < W; y++) {
    const hh = half(x), d = Math.abs(y + 0.5 - cy);
    if (d > hh) continue;
    if (d < hh - 1.6) { v.set(x, y, dz(x), (x % 3) ? 0x5a4a5a : 0x4a3e4c); continue; }
    for (let z = 0; z <= dz(x) + 1; z++) {
      let c = tnFloePick(C.hullT, (z >> 1) + 3, 7);
      if (z === 3) c = C.ink; // the rubbing strake
      else if (z <= 1) c = C.ink;
      else if (z === dz(x) + 1) c = C.cream;
      v.set(x, y, z, c);
    }
    if (d > hh - 1 && x % 6 === 2) { v.set(x, y, 4, C.ink); v.set(x, y, 5, C.ironL); } // tyre fenders
  }
  // the wheelhouse: two decks, windows all round, the upper one lit
  const wx0 = 24, wx1 = 40, wy0 = cy - 6, wy1 = cy + 6;
  for (let x = wx0; x < wx1; x++) for (let y = wy0; y < wy1; y++) for (let z = 7; z < 25; z++) {
    const wX = x === wx0 || x === wx1 - 1, wY = y === wy0 || y === wy1 - 1;
    const top = z >= 16 && x >= wx0 + 4;
    if (z >= 16 && x < wx0 + 4) continue;
    if (!wX && !wY && !(top && x === wx0 + 4)) continue;
    let c = C.cream, f = 1;
    if (z === 15 || z === 24) c = C.beam;
    else if (z >= 18 && z <= 21) { const u = wX ? y : x; if (u % 3) { c = n || hashf(u, z, 3) < 0.6 ? C.glow : C.glass; f = c === C.glow ? 2 : 1; } }
    else if (z >= 10 && z <= 12 && (wX ? y : x) % 4 === 1) { c = C.glass; }
    v.set(x, y, z, c, f);
  }
  v.box(wx0 + 3, wy0 - 1, 25, wx1 + 1, wy1 + 1, 26, C.ink);
  v.box(wx0 + 4, wy0, 26, wx1, wy1, 27, C.snow, 3);
  v.box(wx0, wy0 - 1, 16, wx0 + 4, wy1 + 1, 17, C.snow, 3);
  // the funnel behind it: lemon, an ink band, our cyan wave on the band
  v.cyl(18, cy, 7, 33, 3.2, (x, y, z) => z >= 28 && z < 31 ? ((z === 29 && (x + y) % 3 === 0) ? C.cyan : C.ink) : z >= 31 ? C.ink : C.lemon);
  v.cyl(18, cy, 33, 34, 2.2, C.coal);
  // a towing hook and bitts aft, a mast and lights forward of the house
  v.box(6, cy - 1, 7, 9, cy + 1, 11, C.iron); v.box(6, cy - 1, 11, 11, cy + 1, 12, C.iron);
  v.box(44, cy, dz(44), 45, cy + 1, 31, C.ironL); v.set(44, cy, 31, C.rose, 2); v.set(44, cy, 29, C.glowW, 2);
  // lifebelts on the house
  for (const y of [wy0 - 1, wy1]) { v.box(30, y, 10, 33, y + 1, 13, C.tang); v.set(31, y, 11, C.cream); }
  tnFloeCollar(v, inHull, 51, 4);
  return tnFloeSnow(v, 8, 53, 0.2);
});

// A pressure ridge where two floes ground together: blocks of river ice shoved up and tilted, layered, snow on their
// backs, a blue-black crack at its foot. 18 x 24 x 11, solid
def('tn_floe_ridge', { N: 32, col: 9, outline: 'soft' }, () => {
  const C = TN_FLOE_C, v = new Vox(18, 24, 12), rnd = mulberry32(611);
  for (let k = 0; k < 9; k++) {
    const bx = 2 + rnd() * 12, by = 2 + rnd() * 20, w = 4 + rnd() * 5, d = 3 + rnd() * 4, h = 4 + rnd() * 7, tx = (rnd() - 0.5) * 0.9, ty = (rnd() - 0.5) * 0.6;
    for (let x = Math.floor(bx - w / 2); x < bx + w / 2; x++) for (let y = Math.floor(by - d / 2); y < by + d / 2; y++) {
      const top = Math.round(h + (x - bx) * tx + (y - by) * ty);
      for (let z = 0; z < Math.min(11, top); z++) v.set(x, y, z, z === top - 1 ? (rnd() < 0.7 ? C.snow : C.snowB) : (z + k) % 3 === 0 ? C.iceD : tnFloePick(C.ice, z + k * 3, 7), z === top - 1 ? 3 : 1);
    }
  }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 18; x++) if (!v.get(x, y, 0) && hashf(x >> 1, y >> 1, 9) < 0.35) v.set(x, y, 0, C.iceK, 3);
  return v;
});

// A granite embankment wall bay: battered face to the river (-x, the camera's side), a dark tide line of ice at its
// foot with the hazard band, an iron mooring ring on its face, a moulded coping with snow, an iron railing post.
// 12 deep, 16 along the bank, 12 tall; chained every 14 across the run: solid
def('tn_floe_quay', { N: 32, col: 8 }, () => {
  const C = TN_FLOE_C, v = new Vox(12, 16, 13);
  for (let z = 0; z < 10; z++) for (let y = 0; y < 16; y++) for (let x = Math.floor((9 - z) * 0.3); x < 12; x++) {
    let c = tnFloeAshlar(y, z, 27);
    if (z < 2) c = tnFloeBand(x, y, z);
    else if (z === 2 && x < 3) c = C.iceD;
    v.set(x, y, z, c);
  }
  v.box(0, 0, 10, 12, 16, 11, (x, y) => x < 2 ? C.cope[0] : C.cope[1]); // the coping overhangs a little
  v.box(0, 0, 11, 12, 16, 12, (x, y) => x === 0 ? C.snowB : C.snow, 3);
  // the mooring ring
  for (const [y, z] of [[7, 5], [8, 5], [6, 6], [9, 6], [6, 7], [9, 7], [7, 8], [8, 8]]) v.set(0, y, z, C.iron);
  v.set(1, 7, 8, C.ironL); v.set(1, 8, 8, C.ironL);
  // icicles off the coping
  for (let y = 1; y < 16; y += 2) if (hashf(y, 1, 27) < 0.55) for (let z = 8 + (hashf(y, 2, 27) * 2 | 0); z < 10; z++) v.set(0, y, z, 0xdff4ff, 3);
  // a railing post on the coping
  v.box(8, 7, 12, 9, 9, 13, C.iron);
  return v;
});

// Embankment steps down to the ice: a granite flight along the wall face, its landing, an iron handrail with a
// lemon top, snow in the treads. The flight climbs +y. 10 x 30 x 12
def('tn_floe_steps', { N: 32, col: 7 }, () => {
  const C = TN_FLOE_C, v = new Vox(10, 30, 13);
  for (let y = 0; y < 30; y++) {
    const top = Math.min(10, 1 + (y >> 1) * 0.7 | 0);
    for (let z = 0; z <= top; z++) for (let x = 2; x < 10; x++) {
      const tread = z === top;
      v.set(x, y, z, tread ? (y % 2 === 0 ? C.cope[0] : hashf(x, y, 4) < 0.6 ? C.snow : C.snowB) : z < 2 ? tnFloeBand(x, y, z) : tnFloeAshlar(y, z, 31), tread && y % 2 ? 3 : 1);
    }
  }
  for (let y = 0; y < 30; y++) { const top = Math.min(10, 1 + (y >> 1) * 0.7 | 0); v.set(1, y, top + 4, C.lemon); if (y % 5 === 0) for (let z = top; z < top + 4; z++) v.set(1, y, z, C.iron); }
  return v;
});

// An ice-boom float: a squared timber log chained to the next, iron straps, snow on its back (the boom's look; the
// rail token is the ride). 16 x 7 x 6, look only
def('tn_floe_boom', { N: 24 }, () => {
  const C = TN_FLOE_C, v = new Vox(16, 7, 7);
  v.box(1, 1, 0, 15, 6, 4, (x, y, z) => x % 5 === 2 ? C.iron : tnFloePick(C.wood, (z + y) >> 1, x >> 2));
  for (let x = 1; x < 15; x++) for (let y = 1; y < 6; y++) if (hashf(x >> 1, y, 3) < 0.7) v.set(x, y, 4, C.snow, 3);
  v.box(15, 3, 2, 16, 4, 3, C.iron); v.box(0, 3, 2, 1, 4, 3, C.iron);
  tnFloeCollar(v, (x, y) => x >= 1 && x < 15 && y >= 1 && y < 6, 7, 2);
  return v;
});

// A loose floe slab out on the river: a flat pan of river ice, a thick snow cover with a blue rim, its edge broken.
// Off-piste dressing. 30 x 26 x 4
def('tn_floe_slab', { N: 32 }, () => {
  const C = TN_FLOE_C, v = new Vox(30, 26, 5), rnd = mulberry32(77);
  const r0 = 11 + rnd() * 2, ph = rnd() * 6;
  for (let x = 0; x < 30; x++) for (let y = 0; y < 26; y++) {
    const a = Math.atan2(y - 13, x - 15), rr = Math.hypot((x - 15) / 1.15, y - 13), lim = r0 + 1.6 * Math.sin(a * 3 + ph) + 1.2 * Math.sin(a * 7);
    if (rr > lim) continue;
    const h = rr > lim - 1.5 ? 2 : 3;
    for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? (rr > lim - 2.5 ? C.snowB : C.snow) : z === 0 ? C.iceD : tnFloePick(C.ice, x + y, 2), z === h - 1 ? 3 : 1);
  }
  return v;
});

// A channel buoy frozen in at a lean: a can buoy in tangerine and ink bands (built, solid), a lemon top mark, a little
// lamp that blinks, rust at its waterline, the ice heaved up round it. 12 x 12 x 20
def('tn_floe_buoy', { N: 24, col: 5, outline: 'soft', night: true }, (n) => {
  const C = TN_FLOE_C, v = new Vox(12, 12, 20), lean = 0.18;
  for (let z = 0; z < 14; z++) {
    const cx = 6 + z * lean, r = z < 10 ? 3.4 : 3.4 - (z - 9) * 0.6;
    v.cyl(cx, 6, z, z + 1, r, (x, y) => z < 2 ? tnFloePick(C.rust, x + y, 3) : ((z >> 1) & 1) ? C.tang : C.ink);
  }
  v.cyl(6 + 14 * lean, 6, 14, 17, 1, C.iron);
  v.box(7, 4, 17, 10, 8, 18, C.lemon); v.box(8, 5, 18, 9, 7, 20, C.lemon);
  v.set(8, 6, 16, n ? C.glowW : C.glow, 2);
  tnFloeCollar(v, (x, y) => Math.hypot(x + 0.5 - 6, y + 0.5 - 6) < 3.6, 91, 2);
  return tnFloeSnow(v, 13, 93, 0.3);
});

Object.assign(LIGHT_SRC, {
  tn_floe_lamp: { c: '#ffc878', dz: 30, sz: 1.05, a: 0.85 },
  tn_floe_tug: { c: '#ffd08a', dz: 20, sz: 0.7, a: 0.6, night: 1 },
  tn_floe_barge: { c: '#ffb070', dz: 10, sz: 0.5, a: 0.5, night: 1 },
  tn_floe_buoy: { c: '#ffd070', dz: 16, sz: 0.4, a: 0.6, blink: 1 },
});

// ---------- the ground ----------
// floe cells: a jittered grid, the nearest and second nearest point; the edge between two cells is a crack
function tnFloeCell(ds, lat) {
  const GX = 50, GY = 42, gx = Math.floor(ds / GX), gy = Math.floor((lat + 2000) / GY);
  let d1 = 1e9, d2 = 1e9, id = 0;
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gy - 1; j <= gy + 1; j++) {
    const px = (i + 0.15 + hashf(i, j, 71) * 0.7) * GX, py = (j + 0.15 + hashf(i, j, 72) * 0.7) * GY - 2000;
    const d = Math.hypot(ds - px, (lat - py) * 1.1);
    if (d < d1) { d2 = d1; d1 = d; id = i * 977 + j; } else if (d < d2) d2 = d;
  }
  return { e: d2 - d1, id };
}
const tnFloeMix = (cs, c, t) => { for (let q = 0; q < 3; q++) cs[q] += (c[q] - cs[q]) * t; };

function tnFloePaint(ds, lat, cs) {
  const IE = TN_FLOE_IE(ds), OE = TN_FLOE_OE(ds), bridge = ds > TN_FLOE_B0 - 10 && ds < TN_FLOE_B1 + 10;
  const river = ds > TN_FLOE_LIP && ds < TN_FLOE_QUAY;
  // the near and far promenades: granite setts laid in fans (segmental arcs), snow lying in drifts across them
  if (!river && !(bridge && lat > OE - 4 && lat < IE + 4)) {
    if (Math.abs(lat) > TN_FLOE_HW + 140) return;
    // the embankment lip: a coping band of dressed stone where the river side drops off, and the far quay's top
    if (ds > TN_FLOE_LIP - 14 && ds <= TN_FLOE_LIP && lat > IE) { tnFloeMix(cs, ds > TN_FLOE_LIP - 4 ? [112, 106, 132] : [204, 198, 218], 0.85); return; }
    const sn = vnoise(ds * 0.013, lat * 0.02, 11);
    if (sn > 0.66) return;
    const cx = Math.floor((lat + 2000) / 36), lx = (lat + 2000) - cx * 36 - 18;
    const v = ds + (lx * lx) / 44 + (cx & 1) * 9, row = Math.floor(v / 4.5);
    const joint = v % 4.5 < 0.8 || ((lat + 2000 + row * 2.3) % 5.5) < 0.8;
    const t = hashf(Math.floor((lat + 2000 + row * 2.3) / 5.5), row, 3) * 16;
    const c = joint ? [118, 112, 136] : [166 + t, 160 + t, 182 + t];
    tnFloeMix(cs, c, (sn > 0.56 ? (0.66 - sn) / 0.1 : 1) * 0.8);
    // a kerb line where the bridge's roadway leaves the promenade
    return;
  }
  // the bridge deck: setts across the road, two rutted wheel tracks of packed snow, a slab footway by each parapet
  if (bridge && lat > OE - 4 && lat < IE + 4) {
    if (lat < OE + 2 || lat > IE - 2) { tnFloeMix(cs, [96, 92, 116], 0.7); return; } // under the balustrades
    const fw = lat < OE + 14 || lat > IE - 14;
    if (fw) { // the footways: big slabs, a kerb
      const k = lat < OE + 14 ? lat - OE - 14 : IE - 14 - lat;
      if (k > -1.6) { tnFloeMix(cs, [150, 144, 168], 0.8); return; }
      if (vnoise(ds * 0.03, lat * 0.1, 5) > 0.55) return;
      const j = ds % 12 < 0.9 || Math.abs(k + 6) < 0.5;
      tnFloeMix(cs, j ? [124, 118, 140] : [182, 176, 196], 0.7); return;
    }
    const m = (OE + IE) / 2, rut = Math.min(Math.abs(lat - m - 18), Math.abs(lat - m + 18));
    // the tramway: two pairs of grooved rails let into the setts, polished where the plough scrapes them
    for (const tr of [m - 18, m + 18]) for (const g of [tr - 4, tr + 4]) { const d = Math.abs(lat - g); if (d < 1.1) { tnFloeMix(cs, (ds | 0) % 9 < 3 ? [210, 220, 236] : [70, 74, 96], 0.85); return; } }
    if (rut < 6) { if (rut < 1.2 || rut > 4.8) { cs[0] *= 0.9; cs[1] *= 0.93; cs[2] *= 0.97; } return; } // the ruts: packed snow
    if (vnoise(ds * 0.02, lat * 0.06, 6) > 0.62) return;
    const row = Math.floor(ds / 4), u = lat + (row & 1) * 2.5;
    const joint = ds % 4 < 0.8 || ((u + 2000) % 5) < 0.8, t = hashf(Math.floor((u + 2000) / 5), row, 9) * 18;
    tnFloeMix(cs, joint ? [96, 90, 112] : [140 + t, 132 + t, 150 + t], 0.75);
    return;
  }
  // the river: floes with cracks between them, snow on the floes, the bridge's shadow along its edge
  const rim = Math.min(ds - TN_FLOE_LIP, TN_FLOE_QUAY - ds);
  const { e, id } = tnFloeCell(ds, lat), off = lat > TN_FLOE_HW + 4 || lat < -TN_FLOE_HW - 4;
  if (off && hashf(id, 3, 41) < 0.32 && rim > 30) { // out past the run: open water between the pans
    const b = hashf(Math.floor(ds / 3), Math.floor(lat / 3), 5) < 0.05;
    tnFloeMix(cs, e < 3 ? [190, 214, 232] : b ? [74, 120, 150] : [30, 60, 92], 1); return;
  }
  // each floe has its own character: snow-covered with wind drifts, wind-polished grey-blue ice with white streaks,
  // or young ice refrozen in an old lead (darker, with white bubbles), always clearly lighter than the open water
  const kind = hashf(id, 1, 7), dr = vnoise(ds * 0.009, lat * 0.035, 43);
  if (kind < 0.45) { tnFloeMix(cs, [250, 252, 255], 0.7); if (dr > 0.6) tnFloeMix(cs, [255, 255, 255], 0.4); else if (dr < 0.3) tnFloeMix(cs, [200, 218, 238], 0.3); }
  else if (kind < 0.82) {
    tnFloeMix(cs, [150, 192, 222], 0.7);
    if (Math.sin(ds * 0.05 + lat * 0.18 + 3 * vnoise(ds * 0.01, lat * 0.01, 3)) > 0.86) tnFloeMix(cs, [236, 246, 255], 0.5); // streaks
  } else {
    tnFloeMix(cs, [100, 146, 186], 0.72);
    if (hashf(Math.floor(ds / 2), Math.floor(lat / 2), id) < 0.05) tnFloeMix(cs, [226, 240, 250], 0.8); // bubbles
  }
  if (e < 1.3) tnFloeMix(cs, [52, 86, 124], 0.8); else if (e < 2.8) tnFloeMix(cs, [246, 250, 255], 0.55); // the crack, its rafted rim
  else if (e < 4.2 && kind >= 0.45) tnFloeMix(cs, [206, 228, 242], 0.3);
  if (rim < 24) tnFloeMix(cs, [150, 190, 214], (1 - rim / 24) * 0.4); // the tide crack along the embankment
  if (lat > IE && lat < IE + 9 && bridge) { const k = 0.66 + (lat - IE) * 0.035; cs[0] *= k; cs[1] *= k; cs[2] *= Math.min(1, k + 0.12); } // the bridge's shadow
  if (lat < OE && lat > OE - 9 && bridge) { const k = 0.66 + (OE - lat) * 0.035; cs[0] *= k; cs[1] *= k; cs[2] *= Math.min(1, k + 0.12); }
  // red chevrons into the floe-edge kickers (air), pointing down the run
  for (const [kd, kl] of TN_FLOE_KICKS) {
    const d = kd - ds, a = Math.abs(lat - kl);
    if (d < 18 || d > 110 || a > 15) continue;
    const u = (d - a * 0.8) % 22;
    if (u > 0 && u < 5) tnFloeMix(cs, [226, 58, 60], 0.85);
  }
}

// ---------- the piece ----------
townPiece({
  id: 'floe', name: 'Floe River and Bridge', rule: 'commit', tod: 'night', len: TN_FLOE_LEN, w: 2 * TN_FLOE_HW,
  what: 'Off the embankment you commit: drop onto the river and hop floe to floe over open leads (fast sheet ice, floe-edge kickers, a frozen barge to grind, the big jump over the last lead and the quay wall), or take the stone bridge: a dry, slow deck between two long parapet rails.',
  build() {
    const HW = TN_FLOE_HW, IE = TN_FLOE_IE, OE = TN_FLOE_OE;
    const objs = [], rnd = mulberry32(5813);
    const o = (m, ds, lat, rot, x) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, x));
    const X = Math.PI / 2;
    // ---- the bridge: balustrade bays down both edges (solid), lamp pylons at its heads, lamps along the outer parapet
    const pierGap = (d) => TN_FLOE_PIERS.some(p => Math.abs(d - p) < 10);
    for (let d = TN_FLOE_B0 + 20; d < TN_FLOE_B1 - 10; d += 14) {
      o('tn_floe_balus', d, IE(d) + 2, 0);
      o('tn_floe_balus', d, OE(d) - 2, Math.PI);
    }
    for (const d of [TN_FLOE_B0, TN_FLOE_B1]) { o('tn_floe_lamp', d, OE(d) - 6, 0); o('tn_floe_lamp', d, IE(d) + 8, 0); }
    for (let d = TN_FLOE_B0 + 190; d < TN_FLOE_B1 - 60; d += 195) o('tn_floe_lamp', d, OE(d) - 10, 0);
    // the piers: a cutwater out into the river from the inner edge (its lamp on the refuge), and the downstream one
    for (const d of TN_FLOE_PIERS) {
      o('tn_floe_pier', d, IE(d) + 1 + 17, 0);
      o('tn_floe_lamp', d, IE(d) + 22, 0);
      o('tn_floe_pier', d, OE(d) - 1 - 17, Math.PI);
    }
    // ---- the near embankment: lamps on the lip, the quay railing, the promenade dressing
    for (const l of [-60, 70, 186]) o('tn_floe_lamp', TN_FLOE_LIP - 18, l, 0);
    // ---- the barge and the tug, frozen in
    o('tn_floe_barge', 1392, 70, 0, { fl: OB_NOCOL });
    o('tn_floe_tug', 1290, 168, X + 0.12);
    // ---- the ice boom: floats along the rail's line
    const BOOM = { s: 2010, len: 190, lats: [150, 130, 100, 70] };
    for (let u = 8; u < BOOM.len; u += 17) { const t = u / BOOM.len, l = splineAt(BOOM.lats, t), l2 = splineAt(BOOM.lats, Math.min(1, t + 0.02)); o('tn_floe_boom', BOOM.s + u, l, Math.atan2(l2 - l, BOOM.len * 0.02), { low: true }); }
    // ---- pressure ridges (solid), wind lips in their lee
    for (const [d, l, r] of [[1820, -48, 0.2], [1824, -26, -0.3], [1914, 178, 0.5], [1918, 156, -0.4], [1180, -60, -0.2], [2330, 150, 0.3]]) o('tn_floe_ridge', d, l, r);
    // ---- channel buoys frozen in on the floes: a slalom of solids between the leads (none on the tug's line: a buoy just
    // left of it, or 40 past it, shut the gap beside the tug and fed riders into its hull)
    for (const [d, l] of [[1140, 160], [1230, -16], [1330, 196], [2250, -34], [2350, 90], [760, 140]]) o('tn_floe_buoy', d, l, rnd() * TAU);
    // ---- the far embankment: the quay wall across the river side, the slipway gap, steps, lamps on the coping
    const QX = TN_FLOE_QUAY + TN_FLOE_QD / 2;
    for (let l = IE(QX) + 8; l <= HW + 70; l += 14) if (l < TN_FLOE_SLIP[0] - 6 || l > TN_FLOE_SLIP[1] + 6) o('tn_floe_quay', QX, l, 0);
    for (let l = OE(QX) - 8; l >= -HW - 70; l -= 14) o('tn_floe_quay', QX, l, 0); // and downstream of the bridge
    for (const l of [TN_FLOE_SLIP[0] - 8, TN_FLOE_SLIP[1] + 8]) o('tn_round_bollard', QX + 10, l, 0);
    o('tn_floe_steps', TN_FLOE_QUAY - 6, 196, 0);
    for (const l of [-40, 60, 180]) o('tn_floe_lamp', QX + 10, l, 0);
    // ---- promenades: lamps along both edges, trees, kiosks, crowd; apartment blocks behind
    for (const [d0, d1] of [[30, TN_FLOE_LIP - 40], [TN_FLOE_QUAY + 40, TN_FLOE_LEN - 20]]) {
      for (let d = d0; d < d1; d += 120) for (const sd of [-1, 1]) if (!(sd < 0 && d > TN_FLOE_B0 - 30 && d < TN_FLOE_B1 + 30)) o('tn_floe_lamp', d, sd * (HW - 4), 0);
      for (let d = d0 + 40; d < d1; d += 120) o('tn_round_ctree', d, HW + 22, 0);
      for (let d = d0; d < d1; d += 11) if (rnd() < 0.4) o('fan' + ((rnd() * 6) | 0), d, (rnd() < 0.5 ? -1 : 1) * (HW + 8 + rnd() * 14), rnd() * TAU);
      for (let d = d0; d < d1; d += 25) for (const sd of [-1, 1]) o('tn_round_apt' + ((hashf(d, sd, 61) * 6) | 0), d, sd * (HW + 70), sd < 0 ? Math.PI : 0);
    }
    o('tn_round_kiosk', 160, 120, 0.3); o('tn_round_kiosk', 2900, 110, -0.4);
    // crowd on the bridge's far head and on the far quay watching the big jump
    for (let l = -60; l < 200; l += 12) if (rnd() < 0.5) o('fan' + ((rnd() * 6) | 0), QX + 24 + rnd() * 12, l + rnd() * 6, Math.PI + (rnd() - 0.5));
    // ---- the river beyond the run: slabs and ridges out on the ice, both sides of the bridge
    for (let d = TN_FLOE_LIP + 40; d < TN_FLOE_QUAY - 30; d += 60 + rnd() * 50) {
      o(rnd() < 0.7 ? 'tn_floe_slab' : 'tn_floe_ridge', d, HW + 30 + rnd() * 220, rnd() * TAU);
      o(rnd() < 0.7 ? 'tn_floe_slab' : 'tn_floe_ridge', d + 30, OE(d) - 50 - rnd() * 200, rnd() * TAU);
    }
    // slabs on the floe line itself are low (look only), a few out in the run
    for (const [d, l] of [[700, 140], [1110, -40], [1700, 110], [2140, -40], [2300, 60]]) o('tn_floe_slab', d, l, rnd() * TAU, { low: true });

    // ---- the lines through it
    const nearest = (ds) => Math.ceil(Math.max(IE(ds - 12), IE(ds + 50), IE(ds + 112))) + 4;
    // the water runs on under the bridge: each lead goes on downstream of it too (off the deck, beyond the outer balustrade)
    const outer = (ds) => Math.floor(Math.min(OE(ds - 12), OE(ds + 50), OE(ds + 112))) - 4;
    const leads = TN_FLOE_LEADS.map(([ds, w, spans]) => [ds, spans.map(([a, b]) => `X${w}@${a === 'IE' ? nearest(ds) : a},${b}`).join(' ') + ` X${w}@-500,${outer(ds)}`]);
    // a parapet rail: lats sampled from the bridge's edge every ~240, heights a ride-on start then the coping
    const parapet = (s0, s1, f, tail, items) => {
      const n = Math.round((s1 - s0) / 240), lats = [], hs = [];
      for (let k = 0; k <= n; k++) { const d = s0 + (s1 - s0) * k / n; lats.push(Math.round(f(d))); hs.push(k === 0 ? 3 : 9); }
      if (tail) lats[lats.length - 1] = tail;
      return [s0, `R${s1 - s0}@${lats.join(',')}^${hs.join(',')}~${items.join(',')}`];
    };
    // inner: gaps at the pier refuges, tokens and bars between; outer: bars at the lamp brackets, tokens
    const R0 = 300, R1 = 2740, R0o = 320, R1o = 2720;
    // (a hop lasts 0.5 s, ~250 at a course's pace, and the gaps are 420 apart: a bar 200 past a gap came down on the hop's
    // landing. Each bar now stands 70 past its gap's start (110 asked for 340 or more), so the hop over the gap carries you over the bar too: gap, bar, one hop)
    const inItems = [...TN_FLOE_PIERS.map(p => `gap${p - R0 - 20}:40`), 'tok660', 'tok1480', 'tok2330', 'bar930', 'bar1770', 'bar2190'];
    // (outer: a bar just past each token, so the hop that takes the token clears the bar; 210 past it, the hop's landing met it)
    const outItems = []; for (let u = 380; u < R1o - R0o - 100; u += 420) outItems.push('tok' + u, 'bar' + (u + 40));
    const ev = [
      [0, `w${2 * HW} t:pack g0.3`],
      // the quay railing on the near embankment: curves out of the right edge and off the lip
      [250, 'R270@160,150,124,96,80^3,8,9,9,10:gold'],
      // the bridge: the deck drags (room lane), the parapets are the rails
      parapet(R0, R1, (d) => IE(d) - 3, null, inItems),
      parapet(R0o, R1o, (d) => OE(d) + 6, Math.round(OE(R1o) + 26), outItems),
      // the embankment: the river side drops onto the ice, the bridge side ramps down
      [TN_FLOE_LIP, `D16@${Math.round(IE(TN_FLOE_LIP)) + 4},400`],
      // the floes: sheet ice down the middle (fast), wind-drifted powder by the far edge (slow)
      [TN_FLOE_LIP + 40, `t${TN_FLOE_QUAY - TN_FLOE_LIP - 60}:ice@-56,118`], [TN_FLOE_LIP + 40, `t${TN_FLOE_QUAY - TN_FLOE_LIP - 60}:pow@150,260`],
      ...TN_FLOE_KICKS.map(([d, l, k]) => [d, `${k}@${l}`]),
      // the barge's hatch covers: on over the drift at the stern, kick up over the bow, over the third lead
      [1338, 'R112@70,70,70,71^5,8,8,8,13:gold'],
      // the ice boom: a curved timber rail across the landing floe of the second kicker, easing back toward the middle
      [BOOM.s, `R${BOOM.len}@${BOOM.lats.join(',')}^2,5,5,4:wood`],
      // wind lips in the lee of the ridges
      [1856, 'J1@-38'], [1950, 'J1@166'],
      ...leads,
    ];
    ev.sort((a, b) => a[0] - b[0]);
    const room = {
      col: '#dfe6f6', tint: 0.4, pat: 'cord', offTint: 0.35, amb: '#4a5090', clear: true,
      light: ['#ffc878', '#ffb868'], lightStep: 240, lightA: 0.35, lightLats: [-0.98, 0.98],
      // the deck drags: setts under rutted snow (a lane of the room's own; its look is the paint)
      lanes: [{ l0: -1000, l1: -64, boost: -0.05, ds0: TN_FLOE_B0 + 60, ds1: TN_FLOE_B1 }],
      objs,
      cliffPrep(C, s0) { tnBotSolids(C, tnObjSolids(objs, s0, HW).sort((a, b) => b[0] - a[0])); },
      // the leads are open water: black river water with brash in it
      water: { col: '#14324e', floes: 0.6 },
      paint: tnFloePaint,
    };
    return { room, ev };
  },
});
