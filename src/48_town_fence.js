// ==== 48_town_fence.js ====
// Fence-line Switchbacks (town piece `fence`, rule: route): the first room of Ice Coast. Our own version of a coast
// course's opening mountain drop (idea board: project files city/ideas_coast.png, tile 1): ideas only, no layout,
// landmark or name from the reference.
// As the player meets it: a start terrace high on an open alpine face (a timber start hut with a flag mast, a timing
// shack on skids, a helipad with a heli, a parked snowcat, officials waving flags), the sea and its pack ice far below
// past both edges. Then four doglegs, left, right, left, right, each 64-76 degrees, so the run zigzags down the face.
// Every dogleg is marked out by timber race fences, and every one offers the same three ways round:
//   berm   the main line: a banked berm (b..l / b..r) round the outside of the corner
//   rail   the fence on the outside of the berm is a low curved wood rail on lemon-capped posts: grind it round the
//          corner, high on the bank. Its exit points at the next corner's cut
//   cut    the inside of the corner is fenced off (orange netting and slat panels on hazard posts): jump the fence,
//          off the wind lip in the lee of the corner rock or with an ollie anywhere along it, and cut the corner on
//          the short inside line. It is shorter by a third, but it is deep, slow powder with rocks in it
// Play rule in the engine: the turns are real berms (b<bank><l|r><deg>:<r>); the fence posts are solid room objs (their
// collision circles close the fence; a rider in the air passes over anything, so any jump clears it); the outer fences
// are R...:wood rails following the berm with panels drawn under them (low) and posts at their lat; the inside powder is
// a room lane with a negative boost (drag) and its own paint; the inner fence's long side and the cut's rocks go onto
// C.F.botSolid (as 48_town_apron.js does) so bots keep to the side they are on. The clean bot follows the wind lips into
// the cuts; the pro bot plans for the fence rails, so the two bots test both lines.
// Models (all new): tn_fence_net / tn_fence_slat (race fence panels: orange netting, snow-fence slats), tn_fence_low
// (the low panel under a grind rail), tn_fence_post / tn_fence_postl / tn_fence_postf (hazard posts: plain, lemon cap
// under a rail, a pennant on top), tn_fence_hut (start hut with a flag mast, the start door and ramp), tn_fence_shack
// (timing shack on skids with its clock board and aerial), tn_fence_turn_l/_r (dogleg arrow boards), tn_fence_mark_t/_c
// (course marker flags), tn_fence_ref0/1 (race officials). Reused: prop_heli, mt_helipad, prop_snowcat, snowrock*.
// Surprising: the turns are written in real distance and tnFenceD shifts every event past them (scriptSeq doesn't count
// a turn's length); the rail token sits in the same entry as its turn, before it, so it starts at the turn's start.
// Fence pieces are spaced in world distance (a fence on the outside of a bend is longer than its s span).

// ---------- models ----------
const TN_FENCE_WOOD = [0x8a6a52, 0x7c5e48, 0x9a785e]; // weathered snow-fence boards
const tnFencePick = (a, n, s) => a[(hashf(n, s, 13) * a.length) | 0];
// a low drift along the foot of a fence piece, x0..x1, lumpy, blue-rimmed
function tnFenceDrift(v, x0, x1, y0, y1, seed) {
  for (let x = x0; x < x1; x++) {
    const h = hashf(x >> 2, seed, 3) < 0.45 ? 2 : 1;
    for (let y = y0; y < y1; y++) {
      const e = y === y0 || y === y1 - 1;
      v.set(x, y, 0, e ? 0xbdcfe8 : 0xdde8f6, 3);
      if (h > 1 && !e) v.set(x, y, 1, hashf(x, y, seed) < 0.15 ? 0xeef4ff : 0xf7faff, 3);
    }
  }
}
// Race netting: orange diamond mesh on a top cord and a foot cord, slung between posts (posts are their own pieces).
// 12 along the run, the mesh two deep so it reads from above. low: the shorter panel under a grind rail
function vTnFenceNet(seed, top) {
  const L = 12, v = new Vox(L, 6, top + 2);
  tnFenceDrift(v, 0, L, 0, 6, seed);
  for (let x = 0; x < L; x++) for (let z = 1; z <= top; z++) {
    const sag = x > 2 && x < 9 ? 1 : 0; // the cord sags between posts
    if (z > top - sag) continue;
    const mesh = (x + z) % 3 === 0 || (x - z + 40) % 3 === 0, cord = z === top - sag || z === 1;
    if (cord) { v.set(x, 2, z, TN.ink); v.set(x, 3, z, z === 1 ? TN.ink : 0xff9a50); }
    else if (mesh) { const c = (x + z) % 8 === 0 ? 0xe86a28 : TN.tang; v.set(x, 2, z, c); v.set(x, 3, z, shadeCol(c, 1.08)); }
  }
  // snow caught on the top cord and in the mesh, a sponsor-free plain tag of our own: a lemon strip with ink ticks
  for (let x = 0; x < L; x++) { const sag = x > 2 && x < 9 ? 1 : 0; if (hashf(x >> 1, seed, 9) < 0.6) v.set(x, 2 + (x & 1), top - sag + 1, TN.snow, 3); }
  for (let x = 4; x < 8; x++) for (let z = 3; z < 5; z++) { v.set(x, 2, z, x === 5 && z === 3 ? TN.ink : TN.lemon); v.set(x, 3, z, TN.lemon); }
  return v;
}
// Snow fence: split boards wired between posts, every board its own tone and height, snow on the board tips
function vTnFenceSlat(seed) {
  const L = 12, v = new Vox(L, 6, 11);
  tnFenceDrift(v, 0, L, 0, 6, seed);
  for (let x = 0; x < L; x += 2) {
    const t = 7 + (hashf(x, seed, 5) < 0.4 ? 1 : 0) + (hashf(x, seed, 6) < 0.15 ? 1 : 0), c = tnFencePick(TN_FENCE_WOOD, x, seed);
    for (let z = 1; z <= t; z++) { v.set(x, 2, z, c); v.set(x, 3, z, shadeCol(c, 0.88)); }
    v.set(x, 2, t + 1, TN.snow, 3); if (hashf(x, seed, 8) < 0.5) v.set(x, 3, t + 1, 0xdde8f6, 3);
  }
  for (let x = 1; x < L; x += 2) for (const z of [2, 6]) { v.set(x, 2, z, TN.ink); v.set(x, 3, z + (x % 4 === 1 ? 0 : 1) - 1, 0x4a4458); }
  return v;
}
// Posts: timber, a dark foot (not solid: the panels between them are what you hit). cap: 'snow', 'lemon' (a grind rail rests
// on it: rideable), 'flag' (a tall pole with a pennant)
function vTnFencePost(cap, seed) {
  const H = cap === 'lemon' ? 6 : 10, v = new Vox(4, 4, cap === 'flag' ? 22 : H + 2);
  v.ell(2, 2, 0, 2.2, 2.2, 1.6, TN.snow, 3);
  for (let z = 0; z < H; z++) v.box(1, 1, z, 3, 3, z + 1, z < 2 ? 0x4a3a32 : z === H - 1 ? 0x6a4a38 : tnFencePick(TN_FENCE_WOOD, z >> 2, seed));
  if (cap === 'lemon') v.box(0, 0, H, 4, 4, H + 1, (x, y) => (x + y) % 3 ? TN.lemon : 0xf0c030);
  else v.box(1, 1, H, 3, 3, H + 1, TN.snow, 3);
  if (cap === 'flag') {
    v.box(1, 1, H + 1, 2, 2, 21, (x, y, z) => z % 4 < 2 ? TN.ink : 0xfff1dc);
    const c = seed % 2 ? TN.rose : TN.cyan;
    for (let z = 14; z < 21; z++) { const w = Math.round((21 - z) * 0.55 + 0.5); for (let k = 0; k < w; k++) v.set(1, 2 + k, z, k === w - 1 ? shadeCol(c, 0.85) : c); }
  }
  return v;
}

// The start hut: a log hut on a stone foot, its gable roof deep in snow with icicles. Its downhill end (+x) is the start
// door, onto a short timber ramp with a lemon and ink start wand; a big lit window on each long side, skis and boards
// leaning on the wall, and a tall flag mast at the back corner flying our own switchback flag (violet, a lemon zigzag).
// 40 x 30 x 50
function vTnFenceHut() {
  const W = 40, D = 30, v = new Vox(W, D, 50), hx0 = 6, hx1 = 30, hy0 = 6, hy1 = 24, cy = 15, WZ = 15;
  const roofZ = (y) => WZ + (10 - Math.abs(y + 0.5 - cy)) * 0.9; // underside of the roof
  // ground: a trodden snow apron with a blue rim
  v.ell(19, 15, 0, 20, 14.5, 1.5, (x, y) => hashf(x >> 1, y >> 1, 4) < 0.12 ? 0xdde8f6 : 0xeef4ff, 3);
  // walls: stone foot, logs by course (darker every third), corner posts
  const logs = (u, z, s) => z < 3 ? mtPick(MT.stone, (u >> 1) + z * 31, s) : z % 3 === 0 ? MT.logD : mtPick(MT.log, ((z / 3) | 0) + 9 * ((u / 9) | 0), s);
  for (let z = 0; z < WZ; z++) {
    for (let x = hx0; x < hx1; x++) for (const [y, n] of [[hy0, 1], [hy1 - 1, 2]]) {
      let c = logs(x - hx0, z, n), f = 1; const p = x - hx0;
      if (p < 2 || p > hx1 - hx0 - 3) c = MT.beam;
      else if (p >= 7 && p <= 16 && z >= 6 && z <= 12) { // a wide window, framed, a cross bar
        if (p === 7 || p === 16 || z === 6 || z === 12) c = MT.cream; else if (p === 11 || z === 9) c = MT.beam; else { c = z > 9 ? MT.glowD : MT.glow; f = 2; }
      }
      v.set(x, y, z, c, f);
    }
    for (let y = hy0; y < hy1; y++) for (const [x, n] of [[hx0, 3], [hx1 - 1, 4]]) {
      let c = logs(y - hy0, z, n), f = 1; const p = y - hy0;
      if (p < 1 || p > hy1 - hy0 - 2) c = MT.beam;
      else if (x === hx1 - 1 && p >= 6 && p <= 11 && z >= 3 && z <= 13) { // the start door: rose, lit glass up top
        if (p === 6 || p === 11 || z === 13) c = MT.cream; else if (z > 8) { c = MT.glow; f = 2; } else c = MT.rose;
      } else if (x === hx0 && p >= 6 && p <= 11 && z >= 7 && z <= 11) { if (p === 6 || p === 11 || z === 7 || z === 11) c = MT.cream; else { c = MT.glowD; f = 2; } }
      v.set(x, y, z, c, f);
    }
  }
  v.box(hx0 + 1, hy0 + 1, 0, hx1 - 1, hy1 - 1, WZ, MT.under); // the inside, so the roof's underside isn't hollow
  // gables: boards up to the ridge, a round vent
  for (const x of [hx0, hx1 - 1]) for (let y = hy0; y < hy1; y++) for (let z = WZ; z < roofZ(y) + 1; z++) v.set(x, y, z, Math.hypot(y + 0.5 - cy, z - WZ - 4.5) < 1.6 ? MT.ink : mtPick(MT.deck, y >> 1, x));
  // roof: dark fascia, a thick snow cap shaded at the rim, icicles at both eaves
  for (let x = hx0 - 2; x < hx1 + 2; x++) for (let y = hy0 - 3; y < hy1 + 3; y++) {
    const z0 = Math.floor(roofZ(y)), rim = y === hy0 - 3 || y === hy1 + 2 || x === hx0 - 2 || x === hx1 + 1;
    v.set(x, y, z0, MT.beam);
    for (let k = 1; k <= 3; k++) v.set(x, y, z0 + k, rim ? (k === 1 ? MT.snowD : MT.snowB) : k === 3 ? (hashf(x >> 1, y >> 1, 6) < 0.12 ? 0xeef4ff : MT.snow) : MT.snowB, 3);
    if ((y === hy0 - 3 || y === hy1 + 2) && hashf(x, y, 7) < 0.4) for (let k = 1; k <= 1 + ((hashf(x, y, 8) * 3) | 0); k++) v.set(x, y, z0 - k, k > 1 ? 0xd8f0fa : TN.ice);
  }
  // a stove pipe through the roof
  v.box(10, 9, WZ + 4, 12, 11, WZ + 14, MT.ink); v.box(9, 8, WZ + 14, 13, 12, WZ + 15, MT.ink); v.box(10, 9, WZ + 15, 12, 11, WZ + 16, MT.snow, 3);
  // the start ramp out of the door: boards sloping down to the snow, a lemon and ink wand across its end on two posts
  for (let x = hx1; x < hx1 + 9; x++) { const z = Math.max(0, 3 - ((x - hx1) / 3 | 0)); for (let y = 11; y < 19; y++) { v.box(x, y, 0, x + 1, y + 1, z, MT.logD); v.set(x, y, z, y === 11 || y === 18 ? MT.beam : mtPick(MT.deck, x, 2)); } }
  for (const y of [10, 19]) v.box(hx1 + 7, y, 0, hx1 + 8, y + 1, 6, (x, yy, z) => z < 2 ? TN.tang : TN.ink);
  for (let y = 10; y < 20; y++) v.set(hx1 + 7, y, 5, ((y >> 1) % 2) ? TN.lemon : TN.ink);
  // skis and boards leaning on the uphill long wall
  for (const [x, c] of [[9, TN.rose], [12, TN.cyan], [15, TN.lemon], [18, TN.violet], [24, TN.tang]]) for (let z = 0; z < 11; z++) { v.set(x, hy0 - 1 - (z < 3 ? 1 : 0), z, z > 8 ? shadeCol(c, 0.8) : c); v.set(x + 1, hy0 - 1 - (z < 3 ? 1 : 0), z, shadeCol(c, 0.9)); }
  // the flag mast at the back corner, guyed, our switchback flag at the top
  const MX = 3, MY = 26;
  v.box(MX - 1, MY - 1, 0, MX + 2, MY + 2, 2, TN.ink);
  for (let z = 0; z < 49; z++) v.box(MX, MY, z, MX + 1, MY + 1, z + 1, z < 4 ? TN.tang : z % 6 === 0 ? 0xa8a2b6 : 0xd6d2e0);
  v.set(MX, MY, 49, TN.lemon, 2);
  v.line(MX, MY, 30, MX + 10, MY - 6, 0, 0x6b687a); v.line(MX, MY, 30, MX + 3, MY + 3, 0, 0x6b687a);
  // the flag flies across the run (along -y), so its face is the side the camera sees
  for (let u = 0; u < 16; u++) for (let z = 0; z < 10; z++) {
    const x = MX + Math.round(Math.sin(u * 0.55) * 1.2 * u / 15), zz = 47 - z - Math.round(u * 0.12);
    const zig = Math.abs(z - 4.5 - (Math.abs(((u + 2) % 6) - 3) - 1.5) * 1.6) < 1.1; // a lemon zigzag along the fly
    const f = Math.cos(u * 0.55);
    const c = u === 15 || z === 0 || z === 9 ? 0xfff1dc : zig ? TN.lemon : TN.violet;
    v.set(x, MY - 1 - u, zz, shadeCol(c, f > 0.5 ? 1.12 : f < -0.5 ? 0.85 : 1), 3);
    v.set(x + 1, MY - 1 - u, zz, shadeCol(c, 0.8), 3);
  }
  return v;
}

// The timing shack: a cyan plank cabin on skids with a window band (a timekeeper inside, lit), a lemon-on-ink clock board
// on the roof facing up the run, an aerial with a rose lamp, a stove pipe, a cable reel. 26 x 18 x 30
function vTnFenceShack() {
  const W = 26, D = 18, v = new Vox(W, D, 30), x0 = 4, x1 = 22, y0 = 3, y1 = 15, RZ = 14;
  const CY = [0x3cc4cc, 0x34b0b8, 0x48d0d8];
  // skids, turned up at both ends
  for (const y of [y0 + 1, y1 - 2]) { v.box(x0 - 1, y, 0, x1 + 1, y + 1, 1, MT.ink); v.set(x0 - 2, y, 1, MT.ink); v.set(x1 + 1, y, 1, MT.ink); for (let x = x0; x < x1; x += 5) v.set(x, y, 1, 0x4a4458); }
  // cabin: planks along x, one tone per plank, cream trim at the corners, the window band all round
  for (let z = 2; z < RZ; z++) for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) {
    const edge = x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1; if (!edge) { v.set(x, y, z, MT.under); continue; }
    const corner = (x === x0 || x === x1 - 1) && (y === y0 || y === y1 - 1);
    const u = x === x0 || x === x1 - 1 ? y : x;
    let c = corner ? MT.cream : z === 2 ? TN.ink : tnFencePick(CY, (z >> 1) * 7 + ((u / 6) | 0), 3), f = 1;
    if (!corner && z >= 7 && z <= 11) { // the window band: glass, lit inside, a mullion every 4
      if (z === 7 || z === 11) c = MT.cream; else if (u % 4 === 0) c = MT.cream; else { c = z > 9 ? MT.glowD : MT.glow; f = 2; }
    }
    if (x === x1 - 1 && y >= 8 && y <= 10 && z >= 3 && z <= 10) { c = y === 9 && z < 8 ? 0x2a6a70 : MT.cream; f = 1; } // the door, downhill
    v.set(x, y, z, c, f);
  }
  // the timekeeper's head and shoulders in the uphill window
  v.box(x0, 8, 8, x0 + 1, 11, 10, 0x4a3a5a); v.box(x0, 9, 10, x0 + 1, 11, 11, 0xe0b090);
  // roof: flat, overhanging, deep snow with a shaded rim
  for (let x = x0 - 1; x < x1 + 1; x++) for (let y = y0 - 1; y < y1 + 1; y++) {
    const rim = x === x0 - 1 || x === x1 || y === y0 - 1 || y === y1;
    v.set(x, y, RZ, MT.beam); v.set(x, y, RZ + 1, rim ? MT.snowD : MT.snowB, 3); if (!rim) v.set(x, y, RZ + 2, hashf(x >> 1, y >> 1, 3) < 0.1 ? 0xeef4ff : MT.snow, 3);
  }
  // the clock board on the roof, facing up the run (-x): ink, lemon segment digits, a tangerine rim; legs behind
  const BX = x1 - 4, BZ = RZ + 3;
  v.box(BX, y0 + 1, BZ, BX + 2, y1 - 1, BZ + 8, (x, y, z) => z === BZ || z === BZ + 7 || y === y0 + 1 || y === y1 - 2 ? TN.tang : TN.ink);
  const dig = ['111101101101111', '010110010010111', '111001111100111', '111001111001111']; // 3x5 digits: 0 1 2 3 (reads "03:21")
  const show = [0, 3, -1, 2, 1];
  let yy = y0 + 2;
  for (const d of show) {
    if (d < 0) { v.set(BX, yy, BZ + 2, TN.lemon, 2); v.set(BX, yy, BZ + 4, TN.lemon, 2); yy += 1; continue; }
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (dig[d][r * 3 + c] === '1') v.set(BX, yy + c, BZ + 5 - r, TN.lemon, 2);
    yy += 2;
    if (yy > y1 - 3) break;
  }
  v.box(BX + 2, y0 + 3, RZ + 2, BX + 3, y0 + 4, BZ + 6, MT.ink); v.box(BX + 2, y1 - 4, RZ + 2, BX + 3, y1 - 3, BZ + 6, MT.ink); // legs behind it
  // aerial with a rose lamp, a stove pipe
  v.box(x0 + 2, y1 - 3, RZ + 2, x0 + 3, y1 - 2, 29, (x, y, z) => z % 5 === 0 ? 0xa8a2b6 : MT.ink); v.set(x0 + 2, y1 - 3, 29, TN.rose, 2);
  v.box(x0 + 4, y0 + 2, RZ + 2, x0 + 6, y0 + 4, RZ + 7, MT.ink); v.box(x0 + 4, y0 + 2, RZ + 7, x0 + 6, y0 + 4, RZ + 8, MT.snow, 3);
  // a cable reel and a snowed-in crate beside the door
  v.cyl(x1 + 2, y0 + 1.5, 0, 4, 2.2, (x, y, z) => z === 0 || z === 3 ? TN.tang : MT.ink); v.cyl(x1 + 2, y0 + 1.5, 4, 5, 1.6, MT.snow, 3);
  v.box(x1 + 1, y1 - 4, 0, x1 + 4, y1, 3, (x, y, z) => mtPick(MT.deck, x + y, 4)); v.box(x1 + 1, y1 - 4, 3, x1 + 4, y1, 4, MT.snow, 3);
  return v;
}

// A dogleg board on two hazard posts: lemon, three ink chevrons pointing round the corner, both faces painted, a snow
// cap. dir -1 points to the model's -y (left), +1 to +y. 6 x 24 x 18
function vTnFenceTurn(dir) {
  const v = new Vox(6, 24, 18), BZ = 7, BH = 9;
  for (const y of [3, 19]) for (let z = 0; z < BZ + BH; z++) v.box(2, y, z, 4, y + 2, z + 1, z < 4 ? ((z >> 1) % 2 ? TN.ink : TN.tang) : 0x6a4a38);
  for (let y = 1; y < 23; y++) for (let z = BZ; z < BZ + BH; z++) {
    const u = dir > 0 ? y : 23 - y, h = Math.abs(z - BZ - (BH - 1) / 2), rim = y === 1 || y === 22 || z === BZ || z === BZ + BH - 1;
    const chev = ((u - h * 0.9 + 40) % 7) < 2.6; // '>' shapes along the board
    const c = rim ? TN.ink : chev ? TN.ink : TN.lemon;
    for (const x of [1, 4]) v.set(x, y, z, c); for (const x of [2, 3]) v.set(x, y, z, 0x6a4a38);
  }
  for (let y = 1; y < 23; y++) v.box(1, y, BZ + BH, 5, y + 1, BZ + BH + 1 + (hashf(y >> 1, dir, 2) < 0.5 ? 1 : 0), MT.snow, 3);
  v.ell(3, 12, 0, 3, 12, 1.5, MT.snowB, 3);
  return v;
}

// A course marker flag: a banded pole in a heap of snow, a flag that hangs in two tones. 8 x 6 x 18
function vTnFenceMark(c) {
  const v = new Vox(8, 6, 18);
  v.ell(2, 3, 0, 2.5, 2.5, 1.6, MT.snow, 3);
  for (let z = 0; z < 17; z++) v.set(2, 3, z, z % 4 < 2 ? TN.ink : 0xfff1dc);
  v.set(2, 3, 17, c);
  for (let x = 3; x < 8; x++) for (let z = 10; z < 16; z++) { const y = 3 + (x > 5 ? 1 : 0); if (z < 10 + (x - 3) * 0.4) continue; v.set(x, y, z, (x + z) % 3 === 0 ? shadeCol(c, 0.85) : c, 3); }
  return v;
}
// A race official: tangerine jacket, a cream bib, a snow heap round the boots; one waves a lemon flag, one has a radio
function vTnFenceRef(k) {
  const p = vPerson(k ? 4 : 1, !k, { shirt: TN.tang, flag: k ? null : TN.lemon }), v = new Vox(7, 6, 13);
  mtStamp(v, p, 1, 1, 0, 0);
  for (let x = 2; x < 5; x++) v.set(x, 1, 5, 0xfff1dc); // the bib
  if (k) { v.set(4, 0, 8, TN.ink); v.set(4, 0, 9, TN.ink); v.set(4, 0, 10, TN.rose, 2); } // the radio at his ear
  v.ell(3.5, 3, 0, 3, 2.6, 1.2, MT.snowB, 3);
  return v;
}

def('tn_fence_net', { N: 48, col: [6, 1], knock: true, outline: 'soft' }, () => vTnFenceNet(3, 8));
def('tn_fence_low', { N: 48, col: [6, 1], knock: true, outline: 'soft' }, () => vTnFenceNet(5, 5));
def('tn_fence_slat', { N: 48, col: [6, 1], knock: true, outline: 'soft' }, () => vTnFenceSlat(7));
def('tn_fence_post', { N: 24, col: 0, outline: 'soft' }, () => vTnFencePost('snow', 1));
def('tn_fence_postl', { N: 24, col: 0, outline: 'soft' }, () => vTnFencePost('lemon', 2));
def('tn_fence_postf', { N: 24, col: 0, outline: 'soft' }, () => vTnFencePost('flag', 3));
def('tn_fence_postg', { N: 24, col: 0, outline: 'soft' }, () => vTnFencePost('flag', 4));
def('tn_fence_hut', { N: 48, col: [20, 14], outline: 'soft' }, () => vTnFenceHut());
def('tn_fence_shack', { N: 48, col: [12, 9], outline: 'soft' }, () => vTnFenceShack());
def('tn_fence_turn_l', { N: 32, col: 0, outline: 'soft' }, () => vTnFenceTurn(-1));
def('tn_fence_turn_r', { N: 32, col: 0, outline: 'soft' }, () => vTnFenceTurn(1));
def('tn_fence_mark_t', { N: 24, col: 0, outline: 'soft' }, () => vTnFenceMark(TN.tang));
def('tn_fence_mark_c', { N: 24, col: 0, outline: 'soft' }, () => vTnFenceMark(TN.cyan));
def('tn_fence_ref0', { N: 24, col: 0, outline: 'soft' }, () => vTnFenceRef(0));
def('tn_fence_ref1', { N: 24, col: 0, outline: 'soft' }, () => vTnFenceRef(1));

Object.assign(LIGHT_SRC, {
  tn_fence_hut: { c: '#ffc070', dz: 10, sz: 0.9, a: 0.6 },
  tn_fence_shack: { c: '#ffd27a', dz: 9, sz: 0.7, a: 0.55 },
});

// ---------- layout ----------
const TN_FENCE_HW = 150, TN_FENCE_REAL = 3640;
// the doglegs: at (real ds), degrees, radius, dir (-1 left, +1 right), bank; len as walked (whole STEPs)
const TN_FENCE_BENDS = [[380, 64, 400, -1, 24], [1170, 76, 370, 1, 27], [2010, 76, 370, -1, 27], [2850, 64, 400, 1, 24]].map(([at, deg, r, dir, bank]) => {
  const len = Math.max(1, Math.round(deg * Math.PI / 180 * r / STEP)) * STEP;
  return { at, deg, r, dir, bank, len, end: at + len, tok: `b${bank}${dir < 0 ? 'l' : 'r'}${deg}:${r}` };
});
const TN_FENCE_LEN = TN_FENCE_REAL - TN_FENCE_BENDS.reduce((a, b) => a + b.len, 0);
// real distance -> script distance (scriptSeq doesn't count a turn's length)
const tnFenceD = (d) => Math.round(d - TN_FENCE_BENDS.reduce((a, b) => a + (d >= b.end ? b.len : d > b.at ? d - b.at : 0), 0));
const tnFenceBend = (d) => TN_FENCE_BENDS.find(b => d >= b.at && d < b.end) || null;
// how much longer the ground is at lat than on the centre line (the outside of a bend is longer)
const tnFenceScale = (d, lat) => { const b = tnFenceBend(d); return b ? 1 - b.dir * lat / b.r : 1; };
// the inner fence of a bend (lat as a positive distance toward the inside): a diagonal from the run's edge down to
// IN_L, then along IN_L round the corner, open at the bottom so the cut rejoins
const TN_FENCE_IN = { d0: 230, d1: 30, l0: 166, l: 32, open: 170 };
const tnFenceInLat = (b, d) => d < b.at + TN_FENCE_IN.d1 ? TN_FENCE_IN.l0 - (TN_FENCE_IN.l0 - TN_FENCE_IN.l) * (d - (b.at - TN_FENCE_IN.d0)) / (TN_FENCE_IN.d0 + TN_FENCE_IN.d1) : TN_FENCE_IN.l;
// the outer fence's grind rail (lat toward the outside, along the bend): lats and heights spread along it
const TN_FENCE_RAIL = { lats: [96, 114, 122, 124, 120, 112], hs: [3, 6, 7, 7, 6, 4], d0: 0, cut: 24 };
const tnFenceRailLen = (b) => b.len - TN_FENCE_RAIL.cut;

// a fence along lat(d) from d0 to d1: posts every 12 units of ground (world, not s), a panel between each pair
function tnFenceLine(objs, d0, d1, latF, panel, post, solidOut) {
  let d = d0, acc = 0, pd = d0, pl = latF(d0), k = 0;
  const put = (pd2, pl2, d2, l2) => {
    const sc = tnFenceScale((pd2 + d2) / 2, (pl2 + l2) / 2), rot = Math.atan2(l2 - pl2, (d2 - pd2) * sc);
    objs.push({ m: typeof panel === 'function' ? panel(k) : panel, ds: (pd2 + d2) / 2, lat: (pl2 + l2) / 2, rot });
  };
  objs.push({ m: typeof post === 'function' ? post(k) : post, ds: d0, lat: pl });
  if (solidOut) solidOut.push([d0, pl]);
  while (d < d1) {
    const l0 = latF(d); d += 0.5; const l1 = latF(d);
    acc += Math.hypot(0.5 * tnFenceScale(d, l1), l1 - l0);
    if (acc >= 12 || d >= d1) {
      put(pd, pl, d, l1); k++;
      objs.push({ m: typeof post === 'function' ? post(k) : post, ds: d, lat: l1 });
      if (solidOut) solidOut.push([d, l1]);
      pd = d; pl = l1; acc = 0;
    }
  }
}

// ground paint: the cut's deep powder (pillowy, pocked by old tracks), a drift and shadow along the inner fence, a
// faint dyed race line round each berm, and past both edges the face falling away to the sea and its pack ice
function tnFencePaint(d, lat, cs) {
  let r = cs[0], g = cs[1], b = cs[2];
  const al = Math.abs(lat), HW = TN_FENCE_HW;
  // the cuts
  for (const B of TN_FENCE_BENDS) {
    if (d < B.at - TN_FENCE_IN.d0 || d > B.end + 30) continue;
    const inl = lat * B.dir, fl = tnFenceInLat(B, Math.min(d, B.end - TN_FENCE_IN.open)); // inside lat, positive
    if (inl > fl + 2 && inl < HW + 4 && d < B.end - 10) {
      const p = 0.96 + 0.07 * Math.sin(d * 0.045 + lat * 0.06) * Math.sin(lat * 0.03 - d * 0.01), h = hashf(Math.floor(d / 2), Math.floor((lat + 1000) / 2), 31);
      r = Math.min(255, r * p + 6); g = Math.min(255, g * p + 6); b = Math.min(255, b * p + 4);
      if (h < 0.01) { r *= 0.86; g *= 0.88; b *= 0.96; } // pocks
      const tr = Math.abs(Math.sin(d * 0.004 + B.at) * 40 + 100 - inl); if (tr < 1.4) { r *= 0.9; g *= 0.92; b *= 0.98; } // one old track
    }
    // drift and shadow on the cut's side of the inner fence
    if (inl > fl && inl < fl + 6 && d > B.at - TN_FENCE_IN.d0 && d < B.end - TN_FENCE_IN.open) { const k = 1 - (inl - fl) / 6; r *= 1 - 0.1 * k; g *= 1 - 0.08 * k; b *= 1 - 0.02 * k; }
    // the race line round the berm: short blue dashes, outside of the middle
    if (d > B.at + 20 && d < B.end - 20 && Math.abs(-lat * B.dir - 40) < 1.6 && Math.floor(d / 16) % 2 === 0) { r = 110; g = 160; b = 240; }
  }
  // past the edges: the open face, a cornice lip, a shadowed fall of snow and rock ribs, then the sea far below with its
  // pack ice (the face drops away: nothing between the lip and the water but haze)
  if (al > HW + 60) {
    const e = al - HW - 60 + 10 * vnoise(d * 0.01, 3, 50), n2 = vnoise(d * 0.05, lat * 0.05, 52);
    if (e < 3) { r = 252; g = 254; b = 255; } // the cornice lip, crisp
    else if (e < 46) { // the fall: blue-shadowed snow in long gullies, rock ribs running down and away
      const u = (e - 3) / 43, rib = Math.abs(Math.sin(d * 0.045 + n2 * 3)) > 0.86 && hashf(Math.floor(d / 4), Math.floor(e / 4), 56) < 0.8;
      const c = rib ? [104 - u * 20, 98 - u * 20, 124 - u * 16] : [218 - u * 70, 228 - u * 62, 244 - u * 40];
      r = c[0]; g = c[1]; b = c[2];
    } else { // the sea, far down: dark water, plates of pack ice with a lighter rim, haze toward the horizon
      const ice = vnoise(d * 0.012 + 7, lat * 0.012, 53) + 0.25 * vnoise(d * 0.05, lat * 0.05, 54), dist = Math.min(1, (e - 46) / 160);
      let c = ice > 0.8 ? [214, 230, 242] : ice > 0.76 ? [160, 194, 216] : ice > 0.62 && hashf(Math.floor(d / 6), Math.floor(lat / 6), 55) < 0.2 ? [180, 208, 228] : e < 54 ? [30, 64, 90] : [42, 90, 120];
      c = c.map((q, i) => q * (1 - 0.3 * dist) + [120, 150, 178][i] * 0.3 * dist);
      [r, g, b] = c;
    }
  } else if (al > HW + 4) { // the open face beside the run: wind ripples
    const w = Math.sin(d * 0.09 + 3 * Math.sin(lat * 0.03) + lat * 0.02); if (w > 0.88) { r *= 0.95; g *= 0.96; } else if (w > 0.8) { r = Math.min(255, r * 1.02); g = Math.min(255, g * 1.02); b = Math.min(255, b * 1.02); }
  }
  cs[0] = r; cs[1] = g; cs[2] = b;
}

function tnFenceBuild() {
  const HW = TN_FENCE_HW, objs = [], bots = [], O = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const ev = [[0, 'g0.3 t:pack'], [70, 'h']];
  // ---- the start terrace ----
  O('tn_fence_hut', 40, -122, 0); bots.push([40, -122, 24]);
  O('tn_fence_shack', 50, 124, 0); bots.push([50, 124, 16]);
  O('mt_helipad', 150, HW + 62, 0); O('prop_heli', 152, HW + 62, 0.6);
  O('prop_snowcat', 190, -(HW + 26), -0.4);
  O('tn_fence_ref0', 86, -92, 0); O('tn_fence_ref1', 78, 98, Math.PI); O('tn_fence_ref1', 12, -94, 0.4);
  O('tn_fence_ref0', 24, 100, 0.2); O('tn_fence_ref1', 120, HW + 8, 2.5);
  // ---- course markers along the edges, out of the bends' fences ----
  for (let d = 30; d < TN_FENCE_REAL - 20; d += 48) for (const sd of [-1, 1]) {
    const B = TN_FENCE_BENDS.find(b => d > b.at - TN_FENCE_IN.d0 - 10 && d < b.end + 10);
    if (B && sd === -B.dir) continue; // the outer fence is the marker there
    O(sd < 0 ? 'tn_fence_mark_t' : 'tn_fence_mark_c', d + (sd > 0 ? 24 : 0), sd * (HW - 12), 0);
  }
  // ---- the doglegs ----
  const RS = mulberry32(37);
  TN_FENCE_BENDS.forEach((B, bi) => {
    const inS = B.dir, outS = -B.dir, RL = tnFenceRailLen(B), R = TN_FENCE_RAIL;
    // the turn, and its outer fence rail starting with it (rail token first: it is placed before the turn walks)
    // two tokens hung over the rail at the apex: hop for them round the corner (50_sim rail items)
    ev.push([B.at, `R${RL}@${R.lats.map(l => outS * l).join(',')}^${R.hs.join(',')}:wood~tok${Math.round(RL * 0.42)},tok${Math.round(RL * 0.42) + 40} ${B.tok}`]);
    // the outer fence under the rail: low netting on lemon-capped posts, from a little way in (the rail's mount stays open)
    const railLat = (d) => outS * splineAt(R.lats, (d - B.at) / RL);
    tnFenceLine(objs, B.at + 34, B.at + RL - 6, railLat, 'tn_fence_low', 'tn_fence_postl', null);
    // the berm's lip beyond the rail: a few slat panels and the dogleg board at the apex
    O(outS > 0 ? 'tn_fence_turn_l' : 'tn_fence_turn_r', B.at + B.len * 0.5, outS * (HW + 10), 0);
    O('tn_fence_ref0', B.at + B.len * 0.5 + 30, outS * (HW + 14), 0); O('tn_fence_ref1', B.at + B.len * 0.5 - 34, outS * (HW + 12), 0);
    // the inner fence: netting and slat panels alternating in runs of three, pennant posts at the corner
    const inner = [];
    tnFenceLine(objs, B.at - TN_FENCE_IN.d0, B.end - TN_FENCE_IN.open, (d) => inS * tnFenceInLat(B, d),
      (k) => k % 5 === 2 || k % 5 === 3 ? 'tn_fence_slat' : 'tn_fence_net', (k) => k % 4 === 0 ? (k % 8 ? 'tn_fence_postg' : 'tn_fence_postf') : 'tn_fence_post', inner);
    // bots: the fence's long side round the corner only (the diagonal is jumped or glanced along)
    for (const [d, l] of inner) if (d > B.at + TN_FENCE_IN.d1 && ((d / 12) | 0) % 2 === 0) bots.push([d, l, 8]);
    // the corner rock and the wind lip in its lee, just above the diagonal: the way into the cut
    const lipD = B.at - 228, lipL = 112;
    ev.push([B.at - 272, `T14@${inS * 132}^16`], [lipD, `J1@${inS * lipL}`]);
    // rocks in the cut, and the cut's powder (a slow lane)
    for (const [u, l0] of [[0.4, 134], [0.72, 84]]) { const d = B.at + B.len * u, l = inS * (l0 + RS() * 10); O('snowrock2', d, l, RS() * 6); bots.push([d, l, 10]); }
    O('snowrock1', B.at + B.len * 0.52, inS * 128, 1); O('snowrock0', B.at + B.len * 0.2, inS * 70, 2); bots.push([B.at + B.len * 0.52, inS * 128, 6], [B.at + B.len * 0.2, inS * 70, 5]);
    void bi;
  });
  // ---- the straights: snow-fence wings slanting in from the edges (knock them flat or weave between), rocks ----
  // (on the side the last bend turned to, clear of the next corner's fence)
  const wings = [];
  TN_FENCE_BENDS.forEach((B, k) => { const N = TN_FENCE_BENDS[k + 1]; wings.push([B.end + 50, B.dir], [B.end + 170, N ? -N.dir : -B.dir]); });
  for (const [d0, sd] of wings)
    tnFenceLine(objs, d0, d0 + 64, (d) => sd * (HW + 4 - (d - d0) * 0.9), 'tn_fence_slat', (k) => k ? 'tn_fence_post' : 'tn_fence_postf', null);
  // ---- the straights between: rocks on the face, a wind lip off the last one ----
  ev.push([tnFenceAfter(0) + 100, 'T20@-48^24'], [tnFenceAfter(1) + 110, 'T18@20^22'], [tnFenceAfter(2) + 100, 'T20@-16^26'],
    [TN_FENCE_BENDS[3].end + 70, 'T24@-40^28'], [TN_FENCE_BENDS[3].end + 120, 'J2@-10']);
  // the lanes: the cuts' powder drags
  const lanes = TN_FENCE_BENDS.map(B => B.dir < 0
    ? { l0: -400, l1: -(TN_FENCE_IN.l + 3), boost: -0.3, ds0: B.at + TN_FENCE_IN.d1, ds1: B.end - TN_FENCE_IN.open }
    : { l0: TN_FENCE_IN.l + 3, l1: 400, boost: -0.3, ds0: B.at + TN_FENCE_IN.d1, ds1: B.end - TN_FENCE_IN.open });
  const room = {
    col: '#eef3fb', tint: 0.3, pat: 'cord', offTint: 0.25, clear: true, paint: tnFencePaint, lanes,
    edge: [{ m: ['snowrock1', 'snowrock2', 'snowrock2', 'mt_crag0'], d0: 44, rows: 1, gap: 70, skip: 0.7 }],
    objs: (C, Rm) => {
      if (!C.F.botSolid) { // as botInput builds it (51_bots.js)
        C.F.botSolid = [];
        for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
        for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); }
      }
      if (!C.F.botSolid.tnFence) { C.F.botSolid.tnFence = true; for (const [d, l, r] of bots) C.F.botSolid.push({ s: Rm.s0 + d, lat: l, r }); }
      return objs;
    },
  };
  return { room, ev: ev.map(([d, t]) => [tnFenceD(d), t]) };
}
// the start of the straight after bend k
function tnFenceAfter(k) { return TN_FENCE_BENDS[k].end; }

townPiece({
  id: 'fence', name: 'Fence-line Switchbacks', rule: 'route', len: TN_FENCE_LEN, w: 300, tod: 'day',
  what: 'Zigzag down an open face high above the sea through four fenced doglegs: carve the berm, grind the fence rail round the outside, or jump the inner fence and cut the corner through deep powder and rocks.',
  build: tnFenceBuild,
});
