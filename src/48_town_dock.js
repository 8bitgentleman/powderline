// ==== 48_town_dock.js ====
// Floatplane Dock Drop (town piece `dock`, rule `commit`). Our own take on an ice-coast idea (board tile 5,
// city/ideas_coast.png): the run's one huge air, off the end of a timber seaplane dock onto the harbour ice.
// As the player meets it (ds from the room's door, downhill = up the screen; len 3150):
//   0..150     the shore: trodden snow, the fuel shed on the left, round fuel tanks on the right, drums and a lamp.
//   150..900   the dock: a plank deck (painted, a tone per plank, snow drifted in blocks), timber kerbs and bollards down
//              both edges, open water beside it, drum stacks to weave, a curved timber fuel-line rail, a small timber
//              kicker, a curved lemon hose rail. It narrows from 300 to a 200 neck (480..720), more tanks on the shore.
//              From 650 a line of bollards at lat 26 splits the neck: left the deck, right the slipway (grey slush).
//   800        BIG AIR: a timber kicker (K2w@-35: a K3w threw a boosted rider ~2000) at the dock end; at 900 the deck stops (D40@-112,10: a cliff
//              across the deck only) with a row of pilings under its edge. Five floatplanes are moored on the harbour ice
//              (1080..1620) under the flight path, wings across the run: they are solid, so land short and you land on
//              one. The pro bot flies ~950 units from a standing start (lip 865, down at ~1800) and ~1700 boosted in the Ice Coast run
//              (down at ~2520), the run's biggest air by far. The ice under both landings is kept clear.
//   right      the ride-around: the slipway (lat > 30) rolls down the partial drop's gentle ramp through slush that
//              drags (a room lane, boost -0.32, ds 650..1250). No air, no pop: slower.
//   1250..3150 the release: flat-ish harbour ice (t:ice, g0.14 then 0.3), clear to 2640, then two more moored planes, fishing shacks to
//              weave, a small kicker and an ice heap, shacks and anglers along both edges.
// Play rule (commit): one decision at the neck. Deck = full speed into the biggest air on the run, clear the planes
// or crash on them; slipway = safe and slow. Strip the art and it still rides that way (K3w + D + solid planes, a
// slush lane, a bollard line).
// Models (all new, tn_dock_*): plane_y / plane_t (floatplane, two colourways), tank (round fuel tank with a spiral
// ladder and a rim rail), shed (timber fuel shed with pump), shack_r / shack_c / shack_v (fishing shacks),
// bollard, drums, pile (dock piling, look only), kerb (dock edge timber).
// Under the dock end a strip of open water (X120...:w, the engine's water look) between the pilings: the big air
// starts over the sea, and a rider who rolls off the deck too slow drops in (a bail, back on the deck).
// Surprising: the pilings at the dock end stand on the lower ice just past the drop and are OB_NOCOL (look only);
// a plane's collision is a circle round its fuselage (col 13), its wings are look only. room.lanes paints its pat
// for the whole room (47_rooms.js ignores ds there), so the slush lane has no pat and paint() draws the slipway.

const TN_DOCK = {
  y: { body: [0xffd84a, 0xf2c83a, 0xffe06a], trim: 0x2a2436, belly: 0xfff1dc, tip: 0xff8a3c },
  t: { body: [0xff8a3c, 0xf07a30, 0xff9a52], trim: 0x2a2436, belly: 0xfff1dc, tip: 0xffd84a },
  plank: [0xb98a5e, 0xae7f54, 0xc2956a], plankD: 0x5e3a24, beam: 0x4a2d1e,
  tank: [0xfbf6ea, 0xf1eadb, 0xe6dece],
};

// ---------- floatplane: high wing, two floats, a radial cowl, a two-blade prop. 50 long (x, nose at +x), 66 span
function vTnDockPlane(k) {
  const P = TN_DOCK[k], W = 50, S = 66, v = new Vox(W, S, 28), c = S / 2;
  const body = (x) => mtPick(P.body, (x / 5) | 0, k === 'y' ? 3 : 4);
  // floats: two long pontoons, cream with an ink keel line, upturned at the nose, struts up to the fuselage
  for (const fy of [c - 12, c + 8]) {
    for (let x = 4; x < 46; x++) {
      const up = x > 40 ? x - 40 : 0, z0 = up >> 1;
      v.box(x, fy, z0, x + 1, fy + 4, 4 + (x > 8 && x < 40 ? 0 : -1) + (up > 3 ? 1 : 0), (a, b, z) => z === z0 ? P.trim : z === 3 ? P.tip : P.belly);
    }
    v.box(6, fy, 4, 8, fy + 4, 5, MT.snow, 3); // a little snow on the float tails
    for (const x of [16, 30]) { v.line(x, fy + 1, 4, x, fy < c ? c - 3 : c + 2, 9, P.trim); v.line(x + 1, fy + 1, 4, x + 1, fy < c ? c - 3 : c + 2, 9, P.trim); }
  }
  // fuselage: tapered toward the tail, a trim stripe along the side, a belly
  for (let x = 4; x < 44; x++) {
    const t = clamp((x - 4) / 16, 0, 1), hwid = Math.round(1.5 + t * 2.5), zb = Math.round(9 + (1 - t) * 5), zt = Math.round(14 + t * 4);
    for (let y = c - hwid; y < c + hwid; y++) for (let z = zb; z < zt; z++) {
      const edgeY = y === c - hwid || y === c + hwid - 1;
      let col = z === zb ? P.belly : z === zb + 1 && t > 0.5 ? P.trim : body(x);
      if (edgeY && z === zt - 2 && x < 26) col = P.trim;
      v.set(x, y, z, col);
    }
  }
  // cabin glass on both sides and the windscreen, a door outline
  for (let x = 28; x < 37; x++) for (const y of [c - 4, c + 3]) for (let z = 14; z < 17; z++) v.set(x, y, z, x === 32 ? P.trim : x > 34 ? 0x6f93b4 : MT.glass);
  for (let y = c - 3; y < c + 3; y++) { v.set(37, y, 17, MT.glass); v.set(38, y, 16, 0x6f93b4); }
  for (let z = 10; z < 16; z++) { v.set(25, c - 4, z, P.trim); v.set(25, c + 3, z, P.trim); }
  // radial engine cowl, ink ring, spinner, two-blade prop standing across
  v.box(40, c - 4, 9, 45, c + 4, 18, (x, y, z) => x === 44 ? (Math.abs(y + 0.5 - c) < 2 && Math.abs(z - 13.5) < 2 ? MT.cream : MT.ink) : x === 43 ? P.tip : 0x3e4858);
  v.set(45, c - 1, 13, P.tip); v.set(45, c, 13, P.tip); v.set(45, c - 1, 14, P.tip); v.set(45, c, 14, P.tip);
  for (let y = c - 9; y < c + 9; y++) if (Math.abs(y + 0.5 - c) > 1) v.set(46, y, 13 + ((y > c) ? 1 : 0), Math.abs(y + 0.5 - c) > 7 ? P.tip : 0x3a3a48);
  // the high wing across the top, struts down to the floats' line, coloured tips, a snow cap that slid off at the ends
  for (let x = 25; x < 36; x++) for (let y = 0; y < S; y++) {
    const tip = y < 4 || y >= S - 4, lead = x === 35;
    v.set(x, y, 18, tip ? P.tip : lead ? P.belly : body(x + ((y / 11) | 0) * 3));
    if (!tip && Math.abs(y + 0.5 - c) > 6 && x > 26 && x < 34 && hashf(x >> 2, y >> 3, 71) < 0.4) v.set(x, y, 19, (y & 3) === 0 ? MT.snowB : MT.snow, 3);
  }
  for (const y of [c - 18, c + 17]) { v.line(30, y, 18, 30, y < c ? c - 4 : c + 3, 10, P.trim); }
  for (let y = c - 6; y < c + 6; y++) v.set(30, y, 18, P.trim); // the wing root
  // tail: fin with a stripe, stabiliser across
  for (let x = 3; x < 11; x++) for (let z = 17; z < 17 + Math.min(9, x - 1); z++) v.set(x, c - 1, z, z > 22 ? P.tip : z === 20 ? P.trim : body(x)), v.set(x, c, z, z > 22 ? P.tip : body(x));
  v.box(3, c - 12, 16, 9, c + 12, 17, (x, y) => Math.abs(y + 0.5 - c) > 10 ? P.tip : body(x));
  v.box(4, c - 11, 17, 8, c + 11, 18, (x, y) => Math.abs(y + 0.5 - c) > 2 && (x + y) % 3 ? MT.snow : null, 3);
  // a mooring line to an ice screw at the nose, and a nav light at each tip
  v.line(46, c + 9, 2, 49, c + 13, 0, 0xc8b090); v.set(49, c + 13, 0, MT.ink);
  v.set(30, 0, 18, MT.rose, 2); v.set(30, S - 1, 18, 0x4fd890, 2);
  return v;
}
def('tn_dock_plane_y', { N: 48, col: 13, outline: 'soft' }, () => vTnDockPlane('y'));
def('tn_dock_plane_t', { N: 48, col: 13, outline: 'soft' }, () => vTnDockPlane('t'));

// ---------- round fuel tank: steel rings in three tones, a lemon fuel band, a spiral ladder with a rail, a domed snow
// roof with a rim rail, a pipe stub and a valve wheel at its foot. 42 x 42 x 34
def('tn_dock_tank', { N: 48, col: 19, outline: 'soft' }, () => {
  const v = new Vox(42, 42, 34), cx = 21, cy = 21, R = 16.5, H = 26;
  for (let z = 0; z < H; z++) {
    const ring = (z / 6) | 0;
    v.cyl(cx, cy, z, z + 1, R, (x, y) => {
      const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx), seg = ((a + Math.PI) / TAU * 12) | 0;
      if (z === 0 || z % 6 === 5) return 0xcfc6b4;                           // seams
      if (z >= 12 && z < 18) return z === 12 || z === 17 ? MT.tang : seg % 4 === 0 && z > 13 && z < 16 ? MT.ink : MT.lemon; // the fuel band
      return mtPick(TN_DOCK.tank, seg + ring * 13, 6);
    });
  }
  // the roof: a shallow dome under a thick snow cap with a shaded rim
  for (let k = 0; k < 4; k++) v.cyl(cx, cy, H + k, H + k + 1, R - k * 3.2, k === 0 ? 0xb8bfcc : 0xd6dce6);
  for (let k = 0; k < 4; k++) v.cyl(cx, cy, H + k + 1, H + k + 2, R - 1.5 - k * 3.2, (x, y) => k === 0 && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > R - 3 ? MT.snowB : MT.snow, 3);
  // rim rail on the roof edge
  for (let a = 0; a < TAU; a += 0.06) { const x = cx + Math.cos(a) * (R + 0.4), y = cy + Math.sin(a) * (R + 0.4); v.set(x, y, H + 3, MT.tang); if (((a / 0.06) | 0) % 6 === 0) { v.set(x, y, H + 1, MT.ink); v.set(x, y, H + 2, MT.ink); } }
  // spiral ladder: treads stepping round a third of the tank, a hand rail outside, from the foot (front left) to the roof
  for (let k = 0; k <= 60; k++) {
    const t = k / 60, a = Math.PI * 0.75 + t * Math.PI * 0.9, z = Math.round(t * (H - 1));
    for (const rr of [R + 0.6, R + 1.6, R + 2.4]) v.set(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, z, z % 2 ? 0x5a6474 : 0x3e4858);
    v.set(cx + Math.cos(a) * (R + 3.2), cy + Math.sin(a) * (R + 3.2), z + 5, MT.tang);
    if (k % 6 === 0) for (let h = 1; h < 5; h++) v.set(cx + Math.cos(a) * (R + 3.2), cy + Math.sin(a) * (R + 3.2), z + h, MT.ink);
  }
  // a stencil on the run side: a big ink drop on cream
  for (let z = 4; z < 12; z++) for (let y = cy - 3; y < cy + 3; y++) { const d = Math.hypot(y + 0.5 - cy, (z - 7) * 0.9) < 2.8 || (z > 8 && Math.abs(y + 0.5 - cy) < (12 - z) * 0.9); if (d) { const x = Math.round(cx + Math.sqrt(Math.max(0, R * R - (y + 0.5 - cy) ** 2)) - 0.5); v.set(x, y, z, MT.ink); v.set(2 * cx - x - 1, y, z, MT.ink); } }
  // pipe stub and valve wheel at the back foot, a work lamp
  v.box(cx - 1, 0, 2, cx + 1, 6, 4, 0x56627a); v.box(cx - 3, 1, 1, cx + 3, 2, 6, (x, y, z) => (x + z) % 2 ? MT.rose : MT.ink);
  v.set(cx + 10, cy + 12, 22, MT.glow, 2);
  return prHazard(v, 3);
});

// ---------- the fuel shed: vertical boards (a tone per board), a gable roof along x with a thick snow cap and rim, a
// lit window each end, a sliding door with a lemon FUEL board over it, a pump and a coiled hose on the run side. 38 x 28 x 26
def('tn_dock_shed', { N: 48, col: [16, 11], outline: 'soft', night: true }, (n) => {
  const v = new Vox(38, 28, 26), x0 = 3, x1 = 35, y0 = 6, y1 = 26, cy = 16, WZ = 12;
  const roofZ = (y) => WZ + (11 - Math.abs(y + 0.5 - cy)) * 0.75;
  const board = (u, z, s) => z < 1 ? MT.stone[1] : u % 4 === 0 ? TN_DOCK.plankD : mtPick([0x7a3a2c, 0x6e3428, 0x86402e], (u >> 2) + s * 7, 9);
  for (let x = x0; x < x1; x++) for (let z = 0; z < WZ; z++) { v.set(x, y0, z, board(x, z, 1)); v.set(x, y1 - 1, z, board(x, z, 2)); }
  for (const [x, s] of [[x0, 3], [x1 - 1, 4]]) for (let y = y0; y < y1; y++) for (let z = 0; z < roofZ(y) + 1; z++) {
    let c = board(y, z, s), f = 1;
    if (Math.abs(y + 0.5 - cy) < 3.5 && z > 5 && z < 11) { const e = Math.abs(y + 0.5 - cy) > 2.5 || z === 6 || z === 10; c = e ? MT.cream : y === cy ? TN_DOCK.beam : MT.glow; f = e || c === TN_DOCK.beam ? 1 : 2; }
    v.set(x, y, z, c, f);
  }
  v.box(x0 + 1, y0 + 1, 0, x1 - 1, y1 - 1, WZ, TN_DOCK.beam);
  // sliding door on the run side (y0) and its track, the FUEL board over it: lemon with ink letters as blocks
  v.box(12, y0, 0, 24, y0 + 1, 10, (x, y, z) => x === 12 || x === 23 || z === 9 ? MT.cream : (x + z) % 5 === 0 ? TN_DOCK.beam : 0x5a6a7a);
  v.box(9, y0 - 1, 10, 27, y0, 11, MT.ink);
  v.box(11, y0 - 1, 11, 25, y0, 15, (x, y, z) => z === 11 || z === 14 || x === 11 || x === 24 ? MT.ink : [0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1][x - 12] && z !== 12 + (x & 1) ? MT.ink : MT.lemon);
  // roof
  for (let x = x0 - 3; x < x1 + 3; x++) for (let y = y0 - 3; y < y1 + 2 && y < 28; y++) {
    const z = Math.floor(roofZ(y)), end = Math.min(x - (x0 - 3), x1 + 2 - x), eave = Math.min(y - (y0 - 3), Math.min(y1 + 1, 27) - y);
    v.box(x, y, z, x + 1, y + 1, z + 1, end === 0 || eave === 0 ? TN_DOCK.beam : 0x3a3a48);
    const lump = hashf((x / 6) | 0, (y / 5) | 0, 24) > 0.7 ? 1 : 0, th = end === 0 || eave === 0 ? 1 : 2 + lump;
    for (let k = 0; k < th; k++) v.set(x, y, z + 1 + k, k < th - 1 ? MT.snowB : eave < 2 || end < 2 ? MT.snowB : MT.snow, 3);
    if (eave === 0 && y < cy && hashf(x, y, 25) > 0.6) v.set(x, y, z - 1, 0xd6ecff);
  }
  // stovepipe
  v.box(28, 20, roofZ(20) | 0, 30, 22, 25, MT.ink); v.set(28, 20, 25, 0x5a6474);
  // the pump: a tangerine cabinet with a cream face and a lit dial, a hose coiled on a hook, a drum
  v.box(28, 0, 0, 33, 4, 10, (x, y, z) => z === 9 ? MT.ink : y === 0 && z > 4 && z < 8 && x > 28 && x < 32 ? (z === 6 ? MT.glow : MT.cream) : MT.tang, 1);
  v.set(30, 0, 6, MT.glow, 2);
  for (let a = 0; a < TAU; a += 0.4) v.set(34.5 + Math.cos(a) * 1.5, 2, 5 + Math.sin(a) * 1.5, MT.ink);
  v.cyl(6, 2.5, 0, 6, 2.2, (x, y, z) => z % 3 === 2 ? MT.ink : MT.rose); v.set(6, 2, 6, MT.snow, 3);
  return prHazard(v, 2);
});

// ---------- fishing shack: a small board hut on runners, painted, a snow roof, a stovepipe, a lit window, an ice hole
// with a stool and rod at the run-side end. 20 x 16 x 20; three colourways
function vTnDockShack(c3, seed) {
  const v = new Vox(20, 16, 20), x0 = 2, x1 = 16, y0 = 2, y1 = 14, cy = 8, WZ = 10;
  const roofZ = (y) => WZ + (7 - Math.abs(y + 0.5 - cy)) * 0.7;
  v.box(x0 - 1, y0, 0, x1 + 1, y0 + 1, 1, TN_DOCK.beam); v.box(x0 - 1, y1 - 1, 0, x1 + 1, y1, 1, TN_DOCK.beam);
  const board = (u, z) => z < 2 ? MT.ink : u % 3 === 0 ? c3[2] : mtPick(c3, u + seed, seed);
  for (let x = x0; x < x1; x++) for (let z = 1; z < WZ; z++) { v.set(x, y0, z, board(x, z)); v.set(x, y1 - 1, z, board(x + 1, z)); }
  for (const x of [x0, x1 - 1]) for (let y = y0; y < y1; y++) for (let z = 1; z < roofZ(y) + 1; z++) {
    let c = board(y, z), f = 1;
    if (x === x1 - 1 && Math.abs(y + 0.5 - cy) < 2.5 && z > 4 && z < 8) { c = Math.abs(y + 0.5 - cy) > 1.5 || z === 5 ? MT.cream : MT.glow; f = c === MT.glow ? 2 : 1; }
    if (x === x0 && Math.abs(y + 0.5 - cy) < 2 && z < 8) c = z === 7 || Math.abs(y + 0.5 - cy) > 1 ? MT.cream : TN_DOCK.beam;
    v.set(x, y, z, c, f);
  }
  v.box(x0 + 1, y0 + 1, 1, x1 - 1, y1 - 1, WZ, TN_DOCK.beam);
  for (let x = x0 - 2; x < x1 + 2; x++) for (let y = y0 - 2; y < y1 + 2; y++) {
    const z = Math.floor(roofZ(y)), edge = x === x0 - 2 || x === x1 + 1 || y === y0 - 2 || y === y1 + 1;
    v.set(x, y, z, edge ? MT.ink : 0x3a3a48); v.set(x, y, z + 1, edge ? MT.snowB : MT.snow, 3);
    if (!edge && hashf(x >> 1, y >> 1, seed) > 0.6) v.set(x, y, z + 2, MT.snow, 3);
  }
  v.box(5, 10, (roofZ(10) | 0) + 1, 7, 12, 19, MT.ink); v.set(5, 10, 19, 0x7a7a88);
  // the hole: dark water in a ring of slush, a stool, a short rod over it
  v.cyl(18.5, 4.5, 0, 1, 1.6, 0x1c3e58); v.set(18, 7, 0, MT.snowB); v.set(19, 2, 0, MT.snowB);
  v.box(17, 9, 0, 19, 11, 3, (x, y, z) => z === 2 ? c3[0] : TN_DOCK.beam);
  v.line(18, 10, 3, 19, 5, 6, MT.ink);
  return v.snow(0.15, seed);
}
def('tn_dock_shack_r', { N: 32, col: 8, outline: 'soft', night: true }, () => vTnDockShack([0xe8507a, 0xd8446c, 0xc23a60], 1));
def('tn_dock_shack_c', { N: 32, col: 8, outline: 'soft', night: true }, () => vTnDockShack([0x3cc4cc, 0x32b0ba, 0x2a9aa6], 2));
def('tn_dock_shack_v', { N: 32, col: 8, outline: 'soft', night: true }, () => vTnDockShack([0x7a5ad8, 0x6c4ec4, 0x5e44ae], 3));

// ---------- dock furniture
// a cast bollard: an ink post with a hazard band, a lemon cap. 6 x 6 x 8
def('tn_dock_bollard', { N: 16, col: 3, outline: 'soft' }, () => {
  const v = new Vox(6, 6, 8);
  v.cyl(3, 3, 0, 6, 2.2, (x, y, z) => z < 3 ? (((x + y + z) >> 1) & 1 ? MT.tang : MT.ink) : 0x3e4858);
  v.cyl(3, 3, 6, 7, 2.9, MT.ink); v.cyl(3, 3, 7, 8, 2.4, MT.snow, 3);
  return v;
});
// three fuel drums on a pallet, mixed colours, snow on the lids. 14 x 12 x 10
def('tn_dock_drums', { N: 32, col: 6, outline: 'soft' }, () => {
  const v = new Vox(14, 12, 10);
  v.box(0, 0, 0, 14, 12, 1, (x) => x % 4 === 0 ? TN_DOCK.beam : TN_DOCK.plank[1]);
  [[3.5, 3.5, MT.tang], [9.5, 3.5, 0x4a5466], [6.5, 8.5, MT.rose]].forEach(([x, y, c], k) => {
    v.cyl(x, y, 1, 9, 2.9, (a, b, z) => z % 3 === 0 ? MT.ink : c);
    v.cyl(x, y, 9, 10, 2.6, (a, b) => hashf(a, b, k) < 0.7 ? MT.snow : MT.snowB, 3);
  });
  return prHazard(v, 2);
});
// a dock piling: a squared post 46 tall, darker and iced toward its foot (look only). 6 x 6 x 48
def('tn_dock_pile', { N: 16, outline: 'soft' }, () => {
  const v = new Vox(6, 6, 48);
  v.box(1, 1, 0, 5, 5, 46, (x, y, z) => z < 6 ? (hashf(x, y, z) < 0.5 ? 0xd6ecff : 0xbfe6f2) : z % 11 === 0 ? TN_DOCK.beam : x === 1 ? TN_DOCK.plank[2] : TN_DOCK.plankD);
  v.box(0, 0, 44, 6, 6, 46, TN_DOCK.beam); v.box(0, 0, 46, 6, 6, 48, MT.snow, 3);
  return v;
});
// a timber kerb on the dock edge: a 24-long squared beam on blocks, snow on top. 24 x 4 x 5
def('tn_dock_kerb', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(24, 4, 5);
  for (const x of [2, 20]) v.box(x, 0, 0, x + 2, 4, 2, TN_DOCK.beam);
  v.box(0, 0, 2, 24, 4, 4, (x, y, z) => z === 2 ? TN_DOCK.plankD : mtPick(TN_DOCK.plank, x >> 3, 12));
  v.box(0, 0, 4, 24, 4, 5, (x, y) => hashf(x, y, 13) < 0.75 ? MT.snow : MT.snowB, 3);
  return v;
});

// ---------- the room
const TN_DOCK_LEN = 3150, TN_DOCK_LIP = 900, TN_DOCK_SPLIT = 26;
townPiece({
  id: 'dock', name: 'Floatplane Dock Drop', rule: 'commit', tod: 'day', len: TN_DOCK_LEN, w: 300,
  what: 'Down a timber seaplane dock into a neck: the deck ends in a timber mega kicker over open water and moored floatplanes (clear them or land on one); the slipway on the right rolls round through slush, safe and slow.',
  build() {
    const hw = (d) => d < 480 ? 150 : d < 720 ? lerp(150, 100, (d - 480) / 240) : d < 960 ? 100 : d < 1200 ? lerp(100, 160, (d - 960) / 240) : 160;
    const objs = [], o = (m, ds, lat, rot, ex) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, ex));
    const rnd = mulberry32(5150);
    // the shore at the door: fuel shed on the left, tanks on the right, drums and a lamp
    o('tn_dock_shed', 60, -hw(60) - 34, Math.PI);
    o('tn_dock_tank', 40, hw(40) + 34, 0); o('tn_dock_tank', 105, hw(105) + 74, 0.4); o('tn_dock_tank', 160, hw(160) + 30, 1.1);
    o('tn_dock_drums', 120, -hw(120) - 12, 0.3); o('lamppost', 150, -hw(150) - 6, 0);
    // more tanks on the shore beside the neck, with a pump drum between
    o('tn_dock_tank', 690, hw(690) + 36, 0.7); o('tn_dock_tank', 790, hw(790) + 62, 2.1); o('tn_dock_drums', 742, hw(742) + 16, 1.2);
    // the dock's edges: timber kerbs and bollards from the shore to the end, piling tops showing beside the deck
    for (let d = 170; d < TN_DOCK_LIP - 10; d += 26) for (const sd of [-1, 1]) {
      if (sd > 0 && d > 640) continue; // the right edge of the neck is the slipway's
      o('tn_dock_kerb', d, sd * (hw(d) + 4), 0);
      if (((d - 170) / 26) % 3 === 0) o('tn_dock_bollard', d + 12, sd * (hw(d) + 10), 0);
    }
    // the line between deck and slipway: bollards every 30, from the neck to the dock end
    for (let d = 650; d < TN_DOCK_LIP - 6; d += 30) o('tn_dock_bollard', d, TN_DOCK_SPLIT, 0);
    // the slipway's right edge: a low kerb and the shore
    for (let d = 650; d < 1200; d += 26) o('tn_dock_kerb', d, hw(d) + 4, 0);
    // drum stacks to weave on the deck
    for (const [d, l] of [[290, 70], [350, -90], [560, -40], [620, 60]]) o('tn_dock_drums', d, l, rnd() * TAU);
    // the dock end: pilings in a row on the ice under the lip, look only (they stand on the low ground)
    for (let l = -100; l <= TN_DOCK_SPLIT; l += 13) o('tn_dock_pile', TN_DOCK_LIP + 6, l, 0, { fl: OB_NOCOL, low: true });
    // under the flight path: floatplanes moored on the ice, noses into the wind, wings across the run. Solid
    o('tn_dock_plane_y', 1080, -58, 0.15); o('tn_dock_plane_t', 1210, 4, -0.1); o('tn_dock_plane_y', 1340, -104, 0.35); o('tn_dock_plane_t', 1480, -36, 0.2); o('tn_dock_plane_y', 1620, 60, -0.3);
    // beside the run: the harbour's other boats and shacks, the tanks on the shore side
    o('tn_dock_plane_t', 1010, -hw(1010) - 50, 1.4); o('tn_dock_tank', 1040, hw(1040) + 60, 0.2); o('tn_dock_shed', 1150, hw(1150) + 34, 0);
    // the release: open ice, two more planes moored in it and fishing shacks to weave
    // (after the landing: a boosted rider off the K2w flies ~1700, to ds ~2550, the pro lands ~2520: the ice is clear in the run to 2640)
    o('tn_dock_plane_t', 2720, 96, -0.4); o('tn_dock_plane_y', 2990, 40, 0.3);
    for (const [d, l, m] of [[2650, -90, 'r'], [2690, 100, 'c'], [2900, -120, 'v'], [2870, 120, 'r'], [3080, -100, 'c'], [3120, 110, 'v']]) o('tn_dock_shack_' + m, d, l, rnd() * TAU);
    for (const [d, l] of [[1890, -hw(1890) - 22], [2210, hw(2210) + 20], [2440, -hw(2440) - 26], [2800, hw(2800) + 24]]) o('fan' + ((rnd() * 6) | 0), d, l, rnd() * TAU); // anglers by the edge
    for (const sd of [-1, 1]) for (let d = 1250; d < TN_DOCK_LEN; d += 90) o('tn_dock_shack_' + 'rcv'[(d / 90 + (sd > 0 ? 1 : 0)) % 3 | 0], d + rnd() * 30, sd * (hw(d) + 30 + rnd() * 50), rnd() * TAU);
    // the far shore beyond the shacks: snow rock and spruce
    for (const sd of [-1, 1]) for (let d = 1200; d < TN_DOCK_LEN + 200; d += 34) o(rnd() < 0.5 ? 'snowrock' + ((rnd() * 3) | 0) : 'snowspruce' + ((rnd() * 3) | 0), d, sd * (hw(d) + 140 + rnd() * 60), rnd() * 4);
    const ev = [
      [0, 'w300 g0.28 t:pack'],
      [200, 'R320@-108,-112,-96,-70,-60^b:wood'],        // the fuel line along the left of the deck, curving in
      [400, 'K1w@40'],
      [470, 'R260@96,90,64,40,44^b:gold'],               // a curved lemon hose rail on the right
      [480, 'w200'],
            [800, 'K2w@-35'],
      [840, 'Pdraw@64'],                                   // a bascule span on the slipway (48_movers.js): the safe line waits for it or rides it as a ramp
      [TN_DOCK_LIP, 'D40@-112,' + (TN_DOCK_SPLIT - 16)],
      [TN_DOCK_LIP + 4, `X120@-150,${TN_DOCK_SPLIT - 14}:w`], // open water under the dock end: roll off short and you are in
      [TN_DOCK_LIP + 20, 't:ice'],
      [950, 'w320 g0.14'],
      [1700, 'g0.3'],
      [2790, 'K1@-60'],
      [3030, 'U36@70^7'],
    ];
    const room = {
      col: '#dbe8f4', tint: 0.4, pat: 'ice', offTint: 0.4, clear: true, objs,
      lanes: [{ l0: TN_DOCK_SPLIT + 4, l1: 400, boost: -0.32, ds0: 650, ds1: 1250 }],
      // bots don't see room objs: the planes, shacks and drum stacks out in the run go on C.F.botSolid (kit tnBotSolids)
      cliffPrep(C, s0) { tnBotSolids(C, objs.filter(q => (/plane|shack|drums/.test(q.m) || q.m === 'tn_dock_bollard' && q.lat === TN_DOCK_SPLIT) && !q.fl && Math.abs(q.lat) < hw(q.ds) + 8).map(q => [s0 + q.ds, q.lat, /plane/.test(q.m) ? 16 : /bollard/.test(q.m) ? 4 : 10])
        // the split's line drawn on up the deck, so a bot picks deck or slipway before the first bollard, not at it
        .concat([540, 575, 610].map(d => [s0 + d, TN_DOCK_SPLIT, 4]))); },
      paint(ds, lat, cs) {
        // the shore before the dock: trodden snow, warm
        if (ds < 150) { // the shore: trodden snow, churned grey where the fuel trucks turn
          if (ds < 140 || Math.abs(lat) > 160) { const n = vnoise(ds * 0.04, lat * 0.04, 29); cs[0] = 226 + n * 20; cs[1] = 230 + n * 18; cs[2] = 238 + n * 14; }
          return;
        }
        const deck = ds < TN_DOCK_LIP && (ds < 640 ? Math.abs(lat) < hw(ds) + 12 : lat > -hw(ds) - 12 && lat < TN_DOCK_SPLIT);
        if (deck) {
          // planks across the run, a tone per plank, dark gaps, snow drifted along the edges and in patches
          const b = Math.floor(ds / 6), u = ds - b * 6, c = mtPick(TN_DOCK.plank, b, 21), edge = Math.abs(lat) > hw(ds) - 6;
          const q = Math.floor((lat + 600) / 8), sn = vnoise(b * 0.12, q * 0.35, 23) > 0.7 || edge && hashf(b, q, 24) < 0.5;
          if (u < 1) { cs[0] = 94; cs[1] = 58; cs[2] = 36; return; }
          if (sn) { cs[0] = 236; cs[1] = 242; cs[2] = 250; return; }
          cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255;
          if (Math.abs(lat) % 48 < 1.5) { cs[0] *= 0.7; cs[1] *= 0.7; cs[2] *= 0.7; } // the stringers' nail lines
          return;
        }
        // the slipway: grey slush, churned, that drags (the room lane)
        if (ds > 640 && ds < 1250 && lat > TN_DOCK_SPLIT + 4 && lat < hw(ds) + 2) {
          const n = vnoise(ds * 0.05, lat * 0.08, 27), h = hashf(Math.floor(ds / 3), Math.floor(lat / 3), 28);
          cs[0] = 196 + n * 30; cs[1] = 204 + n * 28; cs[2] = 214 + n * 24; if (h < 0.08) { cs[0] -= 40; cs[1] -= 34; cs[2] -= 24; }
          // two trailer ruts down the middle of the slipway, wandering a little
          const rl = (TN_DOCK_SPLIT + hw(ds)) / 2 + 6 * Math.sin(ds * 0.011);
          if (Math.abs(Math.abs(lat - rl) - 9) < 2.2) { cs[0] *= 0.78; cs[1] *= 0.8; cs[2] *= 0.86; }
          return;
        }
        // beside the dock and out on the harbour: grey-blue ice with dark water near the dock
        if (ds < TN_DOCK_LIP + 60 && (lat < 0 || ds < 640) && Math.abs(lat) > hw(ds) + 12 && Math.abs(lat) < hw(ds) + 40) { cs[0] = 42; cs[1] = 80; cs[2] = 110; }
      },
    };
    return { room, ev };
  },
});
