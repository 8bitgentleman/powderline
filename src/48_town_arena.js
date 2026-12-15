// ==== 48_town_arena.js ====
// Town set piece: the Fenced Event Arena (idea board city/ideas_coast.png tile 2). Our own version: a winter festival
// race arena built on a shelf of the mountain, second room of the Ice Coast. A fenced bowl ringed with violet steel crowd
// barriers, grandstands packed with fans, a commentary tower, a big screen; behind the stands, the paddock.
//
// Play rule: route. The room is one long left-hand bend, and a spine of grandstands splits it in two:
//  - the arena line (right, wide, on the OUTSIDE of the bend): a kicker sequence down the middle (K1 step-up, K2 table,
//    K2, then the big K3 with its red run-in arrows), a curved gold box in the middle and a banked stadium wall (Q) on the
//    right under the big screen. Airs and trick boost, but the long way round.
//  - the paddock line (left, ~95 wide, on the INSIDE of the bend): in through a gap in the fence at the room's top,
//    then the ploughed service road behind the stands. It is shorter (inside of a 40 degree bend, ~140 less to ride),
//    its packed road runs fast (a lane with boost), but it is tight: broadcast vans, gas-bottle cages and pop-up team
//    tents parked half in the road to weave, and three curved gold rails (a crowd-barrier line, a flatbed trailer, the
//    cable ramp) to chain. It rejoins through the open end of the spine before the exit gate.
// In the engine: the spine is room objs (mt_stand_a/b back to back with the tower), solid by their colliders; the bots
// get it (and the paddock's solids) on C.F.botSolid, as 48_town_apron.js does. The bend is written in real ds and cut
// into 2 degree pieces (tnArenaEv), so events inside it land where they are written (snapped to a piece end, < 23 off).
// Models (new): tn_arena_archleg (gate pylon: truss, speakers, floods, ballast), tn_arena_archbeam (gate truss with our
// festival banner, hung overhead), tn_arena_barrier_a / _b (violet crowd barrier, two board graphics), tn_arena_tower
// (commentary tower: scaffold, lit booth with two callers, speakers, flag), tn_arena_van_a / _b (broadcast van with dish,
// team van with board rack), tn_arena_gas (gas-bottle cage), tn_arena_trailer (low flatbed under a paddock rail).
// Reused: mt_stand_a/b, mt_roofstand_a/b, mt_bigscreen, mt_board_*, mt_flag_*, mt_popup_*, mt_tent_*, fans, floodmast.
// Surprising: (1) the spine is not an `i` island (an `i:s` spine is one 156-long model); it is laid by hand, so its solids
// go on C.F.botSolid. (2) Kit len is the script length: the real room is TN_ARENA_REAL long (the bend's length on top).

const TN_ARENA_HW = 210, TN_ARENA_REAL = 3600;
const TN_ARENA_SP = { lat: -96, hw: 20, s0: 480, s1: 2960 }; // the grandstand spine
const TN_ARENA_TURN = { d0: 820, n: 30, deg: 2, r: 1100 }; // l60:1100 in 2 degree pieces
TN_ARENA_TURN.cl = TN_ARENA_TURN.deg * Math.PI / 180 * TN_ARENA_TURN.r;
TN_ARENA_TURN.L = TN_ARENA_TURN.cl * TN_ARENA_TURN.n;
const TN_ARENA_LEN = Math.round(TN_ARENA_REAL - TN_ARENA_TURN.L);
const TN_ARENA_GATES = [230, 3190]; // entrance and exit arches
// an event's real ds once laid: inside the bend it snaps to the nearest piece end
function tnArenaSnap(d) {
  const T = TN_ARENA_TURN;
  if (d <= T.d0 || d >= T.d0 + T.L) return d;
  return T.d0 + Math.round((d - T.d0) / T.cl) * T.cl;
}
// events in real ds -> the kit's scriptSeq (which counts a turn as no length): the bend is laid piece by piece, and
// an event inside it goes between the pieces
function tnArenaEv(list) {
  const T = TN_ARENA_TURN, out = [];
  const items = list.map(([d, t]) => ({ d: tnArenaSnap(d), t, o: 0 }));
  for (let k = 0; k < T.n; k++) items.push({ d: T.d0 + k * T.cl, t: `l${T.deg}:${T.r}`, o: 1 });
  items.sort((a, b) => a.d - b.d || a.o - b.o);
  let done = 0; // bend pieces laid so far
  for (const it of items) {
    const virt = it.d - done * T.cl;
    out.push([Math.max(0, Math.round(virt)), it.t]);
    if (it.o) done++;
  }
  // scriptSeq sorts by ds (stable): keep every bend piece and the events between them at one ds, in order
  return out;
}

// ---------- models ----------
const TN_ARENA_C = {
  vio: [0x7a5ad8, 0x6a4cc4, 0x8a6ae4], vioD: 0x4a3a8a, vioL: 0xa890f0, steel: [0x4a5466, 0x3e4858, 0x56627a],
  ink: 0x2a2436, tang: 0xff8a3c, lemon: 0xffd84a, cyan: 0x3cc4cc, rose: 0xe8507a, cream: 0xfff1dc, snow: 0xf7faff,
  snowB: 0xdde8f6, glow: 0xffd27a, glass: 0x3c5878, tyre: 0x22202a, chrome: 0xc8ccd8, mesh: 0x8d889c,
};
const tnArenaPick = (a, n, seed) => a[(hashf(n, seed, 5) * a.length) | 0];
const tnArenaHaz = (x, y, z) => (((x + y + z) >> 1) & 1) ? TN_ARENA_C.tang : TN_ARENA_C.ink;
// our festival mark: a six-armed snowflake, as a test on (u, v) in -1..1
function tnArenaFlake(u, v) {
  const r = Math.hypot(u, v); if (r > 1) return false;
  if (r < 0.22) return true;
  const a = Math.atan2(v, u), k = Math.round(a / (Math.PI / 3)) * (Math.PI / 3), da = a - k;
  const along = r * Math.cos(da), across = Math.abs(r * Math.sin(da));
  if (across < 0.12) return true;
  // the little barbs on each arm
  const b = Math.abs(along - 0.6);
  return b < 0.3 && Math.abs(across - (0.3 - b) * 0.9) < 0.1;
}
// snow lying on every top above z0, a blue rim on the edges, flat-flagged
function tnArenaSnow(v, z0, seed, bare = 0.15) {
  const tops = [];
  for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) {
    let z = v.sz - 1; while (z >= 0 && !v.get(x, y, z)) z--;
    if (z < z0 || z + 1 >= v.sz) continue;
    const c = v.col(x, y, z);
    if (c === TN_ARENA_C.glow || c === TN_ARENA_C.lemon) continue; // lamps stay clear
    if (hashf(x >> 1, y >> 1, seed) < bare) continue;
    tops.push([x, y, z + 1]);
  }
  for (const [x, y, z] of tops) {
    const rim = !v.get(x - 1, y, z - 1) || !v.get(x + 1, y, z - 1) || !v.get(x, y - 1, z - 1) || !v.get(x, y + 1, z - 1);
    v.set(x, y, z, rim ? TN_ARENA_C.snowB : TN_ARENA_C.snow, 3);
  }
  return v;
}

// Crowd barrier: a violet steel section 24 long on splayed feet (the hazard band at its foot), a board on its face with
// our graphic, a capped top tube with snow on it. Both faces carry the board, so it reads from either side. 24 x 6 x 12
function tnArenaBarrier(k) {
  const C = TN_ARENA_C, v = new Vox(24, 6, 13), cy = 3;
  // feet: flat plates across, banded
  for (const x of [1, 21]) v.box(x, 0, 0, x + 2, 6, 2, tnArenaHaz);
  v.box(0, cy - 1, 0, 24, cy + 1, 2, tnArenaHaz); // the hazard sill
  // frame: posts, top and bottom tubes
  for (const x of [0, 23]) v.box(x, cy - 1, 2, x + 1, cy + 1, 11, C.vioD);
  v.box(0, cy - 1, 2, 24, cy + 1, 3, C.vio[1]);
  v.box(0, cy - 1, 10, 24, cy + 1, 11, (x) => tnArenaPick(C.vio, x >> 3, 3));
  // the board: one voxel proud on each face. a: violet with a lemon snowflake and a cream edge; b: cream and rose
  // stripes with a cyan peak and a lemon sun
  for (let x = 1; x < 23; x++) for (let z = 3; z < 10; z++) {
    const u = (x - 11.5) / 3.6, w = (z - 6.5) / 3.6;
    let c;
    if (k === 0) {
      c = z === 3 || z === 9 ? C.cream : (((x - 1) % 11) > 2 && ((x - 1) % 11) < 9 && tnArenaFlake((((x - 1) % 11) - 5.5) / 3.2, w * 1.05)) ? C.lemon : C.vio[(x / 11) | 0];
    } else {
      const pk = 9 - Math.abs(x - 8) * 0.9;
      if (z <= pk && x > 2 && x < 15) c = z > pk - 1.5 ? C.cream : C.cyan;
      else if (Math.hypot(x - 18, z - 7) < 2.2) c = C.lemon;
      else c = ((z + (x >> 2)) & 1) ? C.rose : C.cream;
      if (z === 3) c = C.ink;
    }
    v.set(x, cy - 2, z, c); v.set(x, cy + 1, z, c);
    v.set(x, cy - 1, z, C.vioD); v.set(x, cy, z, C.vioD);
  }
  // the top rail: a wide violet cap (what the camera sees from above), snow lying on it in patches
  v.box(0, cy - 2, 11, 24, cy + 2, 12, (x, y) => y === cy - 2 || y === cy + 1 ? C.vioD : tnArenaPick(C.vio, x >> 2, 3 + k));
  for (let x = 0; x < 24; x++) if (hashf(x >> 2, k, 7) < 0.35) v.set(x, cy - 1 + (x & 1), 12, C.snow, 3);
  return v;
}
for (const k of [0, 1]) def('tn_arena_barrier_' + 'ab'[k], { N: 32, col: [12, 2.5] }, () => tnArenaBarrier(k));

// The gate pylon: a square violet truss tower on a banded ballast block, a speaker stack facing the run, two floodlights
// and a pennant on top. The gate beam hangs between a pair of them. 20 x 20 x 66
def('tn_arena_archleg', { N: 32, col: 7, outline: 'soft' }, () => {
  const C = TN_ARENA_C, v = new Vox(20, 20, 66), x0 = 4, x1 = 16, y0 = 4, y1 = 16, H = 56;
  v.box(1, 1, 0, 19, 19, 5, tnArenaHaz); // ballast
  v.box(2, 2, 5, 18, 18, 6, C.snow, 3);
  // chords at the corners, lacing on all four faces
  for (const [x, y] of [[x0, y0], [x1 - 2, y0], [x0, y1 - 2], [x1 - 2, y1 - 2]]) v.box(x, y, 5, x + 2, y + 2, H, C.vio[0]);
  for (let z = 6; z < H; z += 10) {
    v.box(x0, y0, z, x1, y0 + 1, z + 1, C.vioD); v.box(x0, y1 - 1, z, x1, y1, z + 1, C.vioD);
    v.box(x0, y0, z, x0 + 1, y1, z + 1, C.vioD); v.box(x1 - 1, y0, z, x1, y1, z + 1, C.vioD);
    v.line(x0, y0, z, x1 - 1, y0, z + 9, C.vio[2]); v.line(x0, y1 - 1, z, x1 - 1, y1 - 1, z + 9, C.vio[2]);
    v.line(x0, y0, z + 9, x0, y1 - 1, z, C.vio[2]); v.line(x1 - 1, y0, z + 9, x1 - 1, y1 - 1, z, C.vio[2]);
  }
  // speakers hung on the two x faces (up and down the run): ink boxes with grey cones
  for (const x of [x0 - 3, x1]) for (const z of [24, 32]) {
    v.box(x, y0 + 1, z, x + 3, y1 - 1, z + 7, C.ink);
    for (const y of [y0 + 3, y1 - 5]) { const xf = x === x0 - 3 ? x : x + 2; v.box(xf, y, z + 2, xf + 1, y + 3, z + 5, C.mesh); v.set(xf, y + 1, z + 3, C.steel[0]); }
  }
  // head: a deck with two floods and a mast
  v.box(2, 2, H, 18, 18, H + 2, C.ink);
  v.box(2, 2, H + 2, 18, 18, H + 3, (x, y) => x === 2 || x === 17 || y === 2 || y === 17 ? C.snowB : C.snow, 3);
  for (const x of [3, 14]) { v.box(x, 7, H - 3, x + 3, 13, H, C.steel[1]); v.box(x === 3 ? x : x + 2, 8, H - 3, (x === 3 ? x : x + 2) + 1, 12, H - 1, C.glow, 2); }
  v.box(9, 9, H + 3, 11, 11, 66, C.ink);
  for (let k = 0; k < 6; k++) v.box(9, 11 + k, 64 - (k >> 1), 10, 12 + k, 66 - (k >> 2), k < 2 ? C.lemon : C.rose, 3);
  return v;
});

// The gate beam: a 48-long box truss hung across the run (laid PL_X, 46 up), a banner under it on both faces: violet,
// our snowflake mark in lemon and a cream-and-rose chequer band. The top carries a lemon stripe and snow. 48 x 14 x 20
def('tn_arena_archbeam', { N: 48, col: 0 }, () => {
  const C = TN_ARENA_C, v = new Vox(48, 14, 20), BZ = 10;
  // the truss: four chords, lacing on the faces
  for (const y of [1, 11]) for (const z of [BZ, BZ + 8]) v.box(0, y, z, 48, y + 2, z + 2, C.vio[0]);
  for (let x = 0; x < 48; x += 8) for (const y of [1, 12]) { v.line(x, y, BZ + 2, x + 7, y, BZ + 8, C.vio[2]); v.box(x, y, BZ + 2, x + 1, y + 1, BZ + 8, C.vioD); }
  v.box(0, 3, BZ + 9, 48, 11, BZ + 10, (x) => (x >> 3) & 1 ? C.lemon : C.vioD);
  // the banner on both faces, hung from the bottom chord
  for (let x = 0; x < 48; x++) for (let z = 0; z < BZ; z++) {
    const xm = x % 24, u = (xm - 11.5) / 5.4, w = (z - 4.5) / 5.4;
    let c;
    if (z === 0) c = ((x >> 2) & 1) ? C.rose : C.cream; // the chequer hem
    else if (z === BZ - 1) c = C.ink;
    else if (xm > 5 && xm < 18) c = tnArenaFlake(u, w) ? C.lemon : C.vio[1];
    else c = ((xm < 6 ? xm : 23 - xm) + z) % 4 < 2 ? C.cyan : C.vio[0];
    v.set(x, 0, z, c); v.set(x, 13, z, c);
  }
  for (let x = 0; x < 48; x++) for (let y = 3; y < 11; y++) if (hashf(x >> 1, y >> 1, 9) < 0.7) v.set(x, y, BZ + 10, (y === 3 || y === 10) ? C.snowB : C.snow, 3);
  return v;
});

// The commentary tower: a violet scaffold three storeys up, a stair climbing its back, a glazed booth on top with two
// callers at a desk (headsets, mics, a lit monitor) looking out over the bowl, speakers under the deck, a lemon ON AIR
// lamp, a deep snow roof and a pennant. Front faces -y. 30 x 32 x 76
def('tn_arena_tower', { N: 48, col: [15, 15], outline: 'soft' }, () => {
  const C = TN_ARENA_C, v = new Vox(30, 32, 76), x0 = 3, x1 = 27, y0 = 3, y1 = 27, DZ = 42, BH = 15;
  // ballast feet and the hazard band
  for (const [x, y] of [[1, 1], [23, 1], [1, 23], [23, 23]]) v.box(x, y, 0, x + 6, y + 6, 4, tnArenaHaz);
  // the scaffold: posts at the corners and mid-sides, ledgers every 10, diagonal braces on each face
  for (const [x, y] of [[x0, y0], [x1 - 2, y0], [x0, y1 - 2], [x1 - 2, y1 - 2], [14, y0], [14, y1 - 2]]) v.box(x, y, 4, x + 2, y + 2, DZ, C.vio[0]);
  for (let z = 10; z < DZ; z += 10) {
    v.box(x0, y0, z, x1, y0 + 1, z + 1, C.vioD); v.box(x0, y1 - 1, z, x1, y1, z + 1, C.vioD);
    v.box(x0, y0, z, x0 + 1, y1, z + 1, C.vioD); v.box(x1 - 1, y0, z, x1, y1, z + 1, C.vioD);
    v.line(x0, y0, z - 9, x1 - 1, y0, z, C.vio[2]); v.line(x0, y0, z - 9, x0, y1 - 1, z, C.vio[2]); v.line(x1 - 1, y1 - 1, z - 9, x1 - 1, y0, z, C.vio[2]);
  }
  // a stair zigzagging up the back face (+y), outside the scaffold
  for (let z = 4; z < DZ; z++) {
    const leg = ((z - 4) / 12) | 0, t = (z - 4) % 12, x = leg & 1 ? x1 - 3 - t * 2 : x0 + 1 + t * 2;
    v.box(x, y1, z, x + 2, y1 + 4, z + 1, C.steel[(z & 1)]);
  }
  v.box(x0, y1 + 4, 4, x1, y1 + 5, DZ, (x, y, z) => (z % 6 === 0 || x === x0 || x === x1 - 1) ? C.lemon : -1); // stair rail
  // the deck, overhanging, speakers under its front
  v.box(0, 0, DZ, 30, 30, DZ + 2, C.ink);
  for (const x of [3, 21]) { v.box(x, 0, DZ - 7, x + 6, 4, DZ, C.ink); v.box(x + 1, 0, DZ - 6, x + 5, 1, DZ - 1, C.mesh); v.set(x + 3, 0, DZ - 4, C.steel[0]); }
  // the booth: glass all round, the front wide open to the run (-y), posts, a sill in violet
  const bz = DZ + 2;
  for (let x = 1; x < 29; x++) for (let y = 1; y < 29; y++) for (let z = bz; z < bz + BH; z++) {
    const wx = x === 1 || x === 28, wy = y === 1 || y === 28;
    if (!wx && !wy) continue;
    const u = wx ? y : x;
    let c = C.vio[1], f = 1;
    if (z < bz + 4) c = z === bz + 3 ? C.cream : C.vio[(u >> 3) % 3];
    else if (z > bz + BH - 3) c = C.vioD;
    else if (u % 7 === 0) c = C.ink;
    else { c = y === 1 ? (hashf(u, z, 4) < 0.5 ? C.glass : 0x5a7898) : C.glow; f = c === C.glow ? 2 : 1; }
    v.set(x, y, z, c, f);
  }
  // inside: the desk along the front, two callers, mics and a monitor
  v.box(4, 3, bz, 26, 7, bz + 5, C.steel[1]); v.box(4, 3, bz + 5, 26, 7, bz + 6, C.cream);
  for (const [px, hat] of [[8, C.rose], [17, C.cyan]]) { const p = vPerson(px, 0, { hat }); mtStamp(v, p, px, 8, bz, 0); v.box(px - 1, 9, bz + 9, px + 6, 10, bz + 10, C.lemon); v.box(px + 1, 6, bz + 6, px + 2, 7, bz + 9, C.ink); }
  v.box(12, 4, bz + 6, 16, 6, bz + 10, C.ink); v.box(12, 4, bz + 7, 16, 5, bz + 9, C.cyan, 2);
  // the roof: overhang, dark fascia, deep snow, icicles at the front eave; ON AIR lamp and a pennant mast
  const rz = bz + BH;
  v.box(0, 0, rz, 30, 30, rz + 1, C.vioD);
  v.box(0, 0, rz + 1, 30, 30, rz + 3, (x, y, z) => (x === 0 || x === 29 || y === 0 || y === 29) && z === rz + 2 ? C.snowB : C.snow, 3);
  for (let x = 1; x < 29; x++) if (hashf(x, 3, 8) < 0.35) v.set(x, 0, rz - 1, 0xdff4ff, 3);
  v.box(24, 3, rz + 3, 28, 6, rz + 6, C.ink); v.box(24, 3, rz + 4, 28, 4, rz + 6, C.lemon, 2);
  v.box(5, 14, rz + 3, 6, 15, 76, C.ink);
  for (let k = 0; k < 8; k++) v.box(5, 15 + k, 74 - (k >> 1), 6, 16 + k, 76 - (k >> 2), k < 2 ? C.cream : C.vio[0], 3);
  // a dish on the roof's back corner: our broadcaster's link
  v.box(21, 22, rz + 3, 23, 24, rz + 7, C.steel[0]);
  v.ell(22, 23, rz + 10, 4, 1, 4, C.cream); v.set(22, 22, rz + 10, C.ink);
  return v;
});
LIGHT_SRC.tn_arena_tower = { c: '#ffd27a', dz: 50, sz: 1.2, a: 0.6 };
LIGHT_SRC.tn_arena_archleg = { c: '#fff0c0', dz: 54, sz: 1.0, a: 0.55 };

// Paddock vans, nose down the run (+x). a: the broadcast van, cream with a violet band, a dish and a mast on the roof.
// b: the team van, rose with a cream stripe, boards in a rack on the roof. Hazard chevrons on the rear doors. 42 x 20 x 30
function tnArenaVan(k) {
  const C = TN_ARENA_C, L = 42, W = 20, v = new Vox(L, W, 30), y0 = 2, y1 = 18, top = 17;
  const body = k ? [0xe8507a, 0xd8466e, 0xf05e86] : [0x6a4cc4, 0x5e42b4, 0x7a5ad8], band = k ? C.cream : C.cream;
  // wheels: dark tyres with a chrome hub, poking out of the arches
  for (const x of [6, 31]) for (const y of [y0 - 1, y1 - 2]) { v.box(x, y, 0, x + 6, y + 3, 5, C.tyre); v.box(x + 2, y === y0 - 1 ? y : y + 2, 1, x + 4, (y === y0 - 1 ? y : y + 2) + 1, 4, C.chrome); }
  for (let x = 0; x < L; x++) for (let y = y0; y < y1; y++) {
    const nose = x > L - 9, h = nose ? top - Math.round((x - (L - 9)) * 1.1) : top; // the cab nose slopes down to the bonnet
    for (let z = 3; z < h; z++) {
      const side = y === y0 || y === y1 - 1, end = x === 0 || x === L - 1;
      if (!side && !end && z < h - 1) continue;
      let c = tnArenaPick(body, ((x / 10) | 0) + z * 0, 3 + k), f = 1;
      if (z === 3) c = C.ink;
      else if (side && z >= 8 && z <= 9) c = band; // livery band
      else if (side && x > L - 16 && x < L - 10 && z >= 11 && z < h - 1) c = C.glass; // cab side window
      else if (nose && z >= h - 4 && z < h - 1 && !side) c = C.glass; // windscreen
      else if (x === L - 1 && z >= 4 && z < 6 && (y < y0 + 3 || y > y1 - 4)) { c = C.glow; f = 2; } // headlamps
      else if (x === 0 && z >= 4 && z < 13) c = (Math.abs(y - 10) < 1) ? C.ink : (z < 7 ? tnArenaHaz(0, y, z) : tnArenaPick(body, 1, 5)); // rear doors, banded foot
      else if (x === 0 && z >= 13 && z < 15 && (y < y0 + 2 || y > y1 - 3)) { c = C.rose; f = 2; } // tail lamps
      v.set(x, y, z, c, f);
    }
  }
  // the roof: snow on the flat back, the gear on top
  if (k === 0) {
    v.box(10, 6, top, 14, 10, top + 3, C.steel[0]); v.ell(12, 8, top + 8, 5, 1.2, 5, C.cream); v.box(12, 7, top + 7, 13, 8, top + 9, C.ink); // dish
    v.box(28, 9, top, 30, 11, 30, C.steel[1]); v.box(27, 8, 29, 31, 12, 30, C.lemon, 2); // mast
    v.box(18, 4, top, 25, 16, top + 1, C.ink); v.box(19, 5, top + 1, 24, 15, top + 2, C.vio[2]); // a cable tray
  } else {
    for (const y of [4, 15]) v.box(6, y, top, 32, y + 1, top + 2, C.ink); // the rack
    for (let j = 0; j < 4; j++) v.box(7, 5 + j * 3 - (j > 1 ? 0 : 0), top + 2 + (j & 1), 31, 7 + j * 3, top + 3 + (j & 1), [C.cyan, C.lemon, C.vio[0], C.cream][j]);
  }
  tnArenaSnow(v, top - 1, 11 + k, 0.62);
  return v;
}
for (const k of [0, 1]) def('tn_arena_van_' + 'ab'[k], { N: 48, col: [21, 9], outline: 'soft' }, () => tnArenaVan(k));

// A gas-bottle cage: ink mesh on a banded skid, tangerine and lemon bottles with grey caps and a cyan warning plate,
// snow on its lid. Built and solid. 16 x 10 x 16
def('tn_arena_gas', { N: 24, col: 7, outline: 'soft' }, () => {
  const C = TN_ARENA_C, v = new Vox(16, 10, 16);
  v.box(0, 0, 0, 16, 10, 2, tnArenaHaz);
  for (let j = 0; j < 6; j++) { const x = 2 + (j % 3) * 4, y = j < 3 ? 2 : 6, c = j % 2 ? C.lemon : C.tang; v.cyl(x + 1, y + 1, 2, 12, 1.6, c); v.box(x, y, 12, x + 2, y + 2, 14, C.mesh); }
  for (let x = 0; x < 16; x++) for (let y = 0; y < 10; y++) for (let z = 2; z < 14; z++) {
    const fx = x === 0 || x === 15, fy = y === 0 || y === 9;
    if (!fx && !fy) continue;
    if ((fx && fy) || z === 2 || z === 13 || (x + z) % 3 === 0) v.set(x, y, z, C.ink);
  }
  v.box(0, 0, 14, 16, 10, 15, C.ink); v.box(0, 0, 15, 16, 10, 16, C.snow, 3);
  v.box(5, 0, 6, 11, 1, 10, C.cyan); v.box(7, 0, 7, 9, 1, 9, C.ink);
  return v;
});

// A low flatbed trailer under a paddock rail: a timber deck on a steel chassis, cable reels lashed on it, a lemon edge
// strip, a hitch at its uphill end. Drawn low (non-solid): the rail over it is the ride. 64 x 18 x 8
def('tn_arena_trailer', { N: 48, col: 0 }, () => {
  const C = TN_ARENA_C, v = new Vox(64, 18, 8);
  for (const x of [20, 28, 40]) for (const y of [0, 15]) v.box(x, y, 0, x + 5, y + 3, 4, C.tyre);
  v.box(2, 2, 2, 62, 16, 3, C.steel[1]);
  v.box(2, 1, 3, 62, 17, 4, (x, y) => y === 1 || y === 16 ? C.lemon : x % 9 === 0 ? 0x5e3a24 : tnArenaPick([0xb98a5e, 0xae7f54, 0xc2956a], x / 9 | 0, 2));
  v.box(0, 8, 2, 3, 10, 3, C.ink);
  for (const x of [8, 48]) { v.cyl(x + 3, 4, 4, 8, 3, (a, b, z) => z === 7 ? C.vio[0] : C.ink); v.cyl(x + 3, 13, 4, 8, 3, (a, b, z) => z === 7 ? C.cyan : C.ink); }
  return v;
});

// A pennant line strung across the bowl: a dark rope with triangle flags in our colours hanging from it, laid PL_X and
// hung overhead (OB_OVER), so the bowl's floor carries colour where the stands are off screen. 24 x 3 x 9
def('tn_arena_pennant', { N: 32, col: 0, shadow: false }, () => {
  const C = TN_ARENA_C, v = new Vox(24, 3, 9), cols = [C.vio[0], C.lemon, C.cyan, C.rose, C.cream, C.tang];
  v.box(0, 1, 8, 24, 2, 9, C.ink);
  for (let f = 0; f < 4; f++) for (let x = 0; x < 5; x++) {
    const h = 5 - Math.abs(x - 2) * 2; if (h < 1) continue;
    for (let z = 8 - h; z < 8; z++) v.box(f * 6 + x, 0, z, f * 6 + x + 1, 3, z + 1, cols[f]);
  }
  return v;
});

// ---------- layout ----------
const TN_ARENA_KICK = [[620, 'K1@-10'], [1100, 'K2@0'], [1840, 'K2@-6'], [2350, 'K3@4']];
// the paddock's curved gold rails: [ds, len, lats, heights]
const TN_ARENA_RAILS = [
  [760, 220, [-186, -180, -164, -150, -146, -152], '3,8,8,8,8,4'],   // along a barrier line
  [1500, 200, [-150, -156, -164, -172, -176], '3,8,8,8,3'],          // the flatbed trailer
  [2380, 260, [-182, -170, -150, -140, -138, -146], '4,9,13,13,9,4'], // the cable ramp: up and over
];
// paint: the paddock's ploughed road with tyre ruts, the spine's trodden footprint, our snowflake in the bowl, chequer
// bands at the two gates, the gap in the fence marked in lemon
const TN_ARENA_FLAKES = [[860, 90, 56], [1480, 70, 80], [2110, 30, 56], [2780, 60, 72]];
function tnArenaPaint(ds, lat, cs) {
  const set = (c, k) => { cs[0] += (c[0] - cs[0]) * k; cs[1] += (c[1] - cs[1]) * k; cs[2] += (c[2] - cs[2]) * k; };
  const SP = TN_ARENA_SP, VIO = [150, 126, 228], CRM = [255, 241, 220], LEM = [255, 216, 74], INK = [42, 36, 54];
  // gates: violet and cream chequer across the run
  for (const g of TN_ARENA_GATES) if (ds > g - 6 && ds < g + 6) { set(((Math.floor(ds / 6) + Math.floor((lat + 600) / 6)) & 1) ? VIO : CRM, 0.7); return; }
  // the spine's footprint: trodden, darker
  if (ds > SP.s0 - 20 && ds < SP.s1 + 20 && Math.abs(lat - SP.lat) < SP.hw + 4) { set([196, 196, 214], 0.5); return; }
  // the paddock road
  if (lat < SP.lat - SP.hw && ds > SP.s0 - 90 && ds < SP.s1 + 40) {
    set([204, 210, 224], 0.45);
    for (const c of [-182, -168, -150, -136]) if (Math.abs(lat - c - 2 * Math.sin(ds * 0.01)) < 2.2) { set([170, 176, 196], 0.55); break; }
    if (vnoise(ds * 0.03, lat * 0.08, 61) > 0.68) set([230, 234, 244], 0.5); // slush clumps
    if (Math.abs(lat - (SP.lat - SP.hw - 3)) < 1.2 && (Math.floor(ds / 10) & 1)) set(LEM, 0.7); // the road's kerb line
    return;
  }
  // the gap in the fence: lemon hatching on the snow where the paddock opens
  if (ds > 430 && ds < 474 && lat > -186 && lat < SP.lat - SP.hw) { if (((Math.floor(ds / 4) + Math.floor(lat / 4)) & 1)) set(LEM, 0.35); return; }
  // the bowl: our snowflake painted big, the start-box lines either side of the kicker lane
  for (const [fd, fl, fr] of TN_ARENA_FLAKES) {
    const fu = (ds - fd) / fr, fv = (lat - fl) / fr;
    if (Math.abs(fu) < 1 && Math.abs(fv) < 1 && tnArenaFlake(fu, fv)) { set(VIO, 0.45); return; }
  }
  if (ds > 300 && ds < 3000 && lat > -40 && lat < 40 && Math.abs(Math.abs(lat) - 38) < 1.2 && (Math.floor(ds / 12) & 1)) set(INK, 0.25);
}

function tnArenaBuild() {
  const HW = TN_ARENA_HW, SP = TN_ARENA_SP, objs = [], bots = [], rnd = mulberry32(5101);
  const o = (m, ds, lat, rot, x) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, x));
  const ev = [[0, 'g0.3'], [330, 'o7']];
  for (const k of TN_ARENA_KICK) ev.push(k);
  // the arena: a curved gold box across the bowl, the banked stadium wall on the right under the big screen
  ev.push([1440, 'R240@40,64,92,104,96,70^b:gold'], [1700, 'Q560r:34']);
  // the paddock: chevron boards at the spine's nose, the rails
  ev.push([440, 'Pchev@-110:-1 Pchev@-82:1']);
  for (const [d, len, lats, hs] of TN_ARENA_RAILS) ev.push([d, `R${len}@${lats.join(',')}^${hs}:gold`]);

  // ---- the gates: pylons and a hung truss across the run ----
  for (const g of TN_ARENA_GATES) {
    for (const sd of [-1, 1]) { o('tn_arena_archleg', g, sd * (HW + 16)); bots.push([g, sd * (HW + 16), 10]); }
    for (let l = -HW - 8; l < HW + 8; l += 48) o('tn_arena_archbeam', g, l + 24, PL_X, { fl: OB_NOCOL | OB_OVER, oz0: 36 });
    for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) o('fan' + ((rnd() * 6) | 0), g + 14 + rnd() * 30, sd * (HW + 30 + rnd() * 30), rnd() * TAU);
  }

  // ---- the grandstand spine: stands back to back down its middle, barriers along both faces ----
  const SPECIAL = [[1290, 'tower', 34], [2100, 'tower2', 34]];
  let d = SP.s0 + 30, k = 0;
  while (d < SP.s1 - 30) {
    const sp = SPECIAL.find(q => Math.abs(q[0] - d) < 34);
    if (sp) {
      o('tn_arena_tower', sp[0], SP.lat - 2, PL_L);
      for (let j = 0; j < 6; j++) o('fanup' + j, sp[0] - 20 + j * 8, SP.lat + 14 + (j & 1) * 3, rnd() * TAU);
      d = sp[0] + 18 + 33; continue;
    }
    // stands face the arena (+lat). Every fourth, a roofed stand for a change of skyline
    const m = k % 4 === 3 ? 'mt_roofstand_' + 'ab'[(k >> 2) & 1] : 'mt_stand_' + 'ab'[k & 1];
    o(m, d, SP.lat, PL_L);
    k++; d += 64;
  }
  for (let s = SP.s0; s <= SP.s1; s += 24) bots.push([s, SP.lat, 18]);
  // and its barrier faces: a pro cutting the bend's inside at full speed shaved the arena face (Ice Coast run)
  for (let s = SP.s0; s <= SP.s1; s += 48) bots.push([s, SP.lat + SP.hw - 2, 8], [s, SP.lat - SP.hw + 2, 8]);
  // barrier sections down both faces, the nose and the tail closed off
  for (let s = SP.s0 - 6; s < SP.s1 + 6; s += 24) {
    o('tn_arena_barrier_' + 'ab'[((s / 24) | 0) & 1], s, SP.lat + SP.hw - 2, 0);
    o('tn_arena_barrier_' + 'ab'[(((s / 24) | 0) + 1) & 1], s, SP.lat - SP.hw + 2, Math.PI);
  }
  for (const [s, rot] of [[SP.s0 - 20, PL_X], [SP.s1 + 18, PL_X]]) for (const l of [SP.lat - 10, SP.lat + 10]) o('tn_arena_barrier_a', s, l, rot);
  // fans at the arena-side rail and in the spine's gaps
  for (let s = SP.s0 + 20; s < SP.s1 - 20; s += 18 + rnd() * 20) if (!SPECIAL.some(q => Math.abs(q[0] - s) < 30)) o('fan' + ((rnd() * 6) | 0), s, SP.lat + SP.hw - 6 - rnd() * 3, rnd() * TAU, { fl: OB_NOCOL });
  // the big screen over the stadium wall, flags on the spine
  o('mt_bigscreen', 1990, HW + 52, -0.9); o('floodmast', 1760, HW + 34); o('floodmast', 2250, HW + 34);
  for (let s = SP.s0 + 60, j = 0; s < SP.s1; s += 260, j++) o('mt_flag_' + 'cmor'[j % 4], s, SP.lat - SP.hw - 3, PL_X);

  // pennant lines across the bowl, spine to fence, sagging in the middle
  for (const s of [560, 900, 1260, 1620, 2010, 2600, 2960]) {
    const a = SP.lat + SP.hw, b = HW + 6, mid = (a + b) / 2, half = (b - a) / 2;
    for (let l = a + 12, j = 0; l < b; l += 24, j++) o('tn_arena_pennant', s + Math.sin(j) * 0.5, l, PL_X, { fl: OB_NOCOL | OB_OVER, oz0: Math.round(44 - 14 * (1 - ((l - mid) / half) ** 2)) });
  }
  // ---- the fence: right edge barriers with stands behind them; the paddock mouth closed but for the gap ----
  for (let s = 250; s < 3170; s += 24) o('tn_arena_barrier_' + 'ab'[((s / 24) | 0) & 1], s, HW + 6, 0);
  for (let s = 260; s < SP.s0 - 20; s += 24) o('tn_arena_barrier_' + 'ab'[((s / 24) | 0) & 1], s, -HW - 6, Math.PI);
  // across the paddock mouth: from the left edge to the gap at -150..-118
  for (let l = -HW - 4; l < -190; l += 24) { o('tn_arena_barrier_b', 452, l + 12, PL_X); bots.push([452, l + 12, 13]); }
  o('mt_board_a', 445, -HW + 10, -2.2); bots.push([445, -HW + 10, 14]);
  // right side: a wall of stands, boards and flags behind the fence
  const right = [];
  for (let s = 300; s < 3120; s += 66) right.push(s);
  right.forEach((s, j) => {
    if (s > 1830 && s < 2160) return; // the big screen stands here
    const q = j % 5, m = q === 2 ? 'mt_roofstand_' + 'ab'[(j >> 1) & 1] : q === 4 ? 'mt_board_' + 'abc'[j % 3] : 'mt_stand_' + 'ab'[j & 1];
    o(m, s, HW + (m.startsWith('mt_board') ? 30 : 26), m.startsWith('mt_board') ? -0.8 : 0);
    if (rnd() < 0.8) for (let f = 0; f < 3; f++) o('fan' + ((rnd() * 6) | 0), s - 20 + rnd() * 40, HW + 13 + rnd() * 3, rnd() * TAU, { fl: OB_NOCOL });
  });
  for (let s = 340, j = 0; s < 3100; s += 300, j++) o('mt_flag_' + 'mroc'[j % 4], s, HW + 9, PL_X);

  // ---- the paddock: vans, gas cages, tents along the service road; the left verge packed with more ----
  // in the road (solid, the weave): [ds, lat, model, rot]
  const road = [
    [560, -186, 'tn_arena_gas', 0.1], [660, -134, 'tn_arena_van_a', 0.08], [1040, -132, 'tn_arena_gas', 1.6],
    [1160, -194, 'tn_arena_van_b', -0.1], [1330, -140, 'mt_popup_c', 0], [1780, -190, 'tn_arena_gas', 0.4],
    [1900, -136, 'tn_arena_van_b', 0.06], [2080, -196, 'tn_arena_van_a', -0.06], [2230, -134, 'tn_arena_gas', 2.2],
    [2720, -192, 'mt_popup_o', 0], [2830, -138, 'tn_arena_van_a', 0.1],
  ];
  for (const [s, l, m, r] of road) { o(m, s, l, r); bots.push([s, l, m.includes('van') ? 14 : 9]); if (m.includes('van')) { bots.push([s - 14, l, 10], [s + 14, l, 10]); } }
  // the first rail rides along a barrier line: the barriers stand on its outside
  { const [d0, len, lats] = TN_ARENA_RAILS[0];
    for (let u = 0.08; u < 0.9; u += 0.11) { const sA = d0 + u * len, l = splineAt(lats, u) - 12, a = Math.atan2(splineAt(lats, u + 0.02) - splineAt(lats, u - 0.02), len * 0.04); o('tn_arena_barrier_' + 'ab'[(u * 9 | 0) & 1], sA, l, a); bots.push([sA, l, 8]); } }
  // crew about the paddock: by the vans, at the tents
  for (const [s, l] of road) for (let f = 0; f < 2; f++) o('fan' + ((rnd() * 6) | 0), s + (rnd() - 0.5) * 40, l + (l < -160 ? -1 : 1) * (14 + rnd() * 6), rnd() * TAU, { fl: OB_NOCOL });
  // the flatbed under the second rail
  { const [d0, len, lats] = TN_ARENA_RAILS[1], s0 = tnArenaSnap(d0); o('tn_arena_trailer', s0 + len / 2, splineAt(lats, 0.5), Math.atan2(lats[lats.length - 1] - lats[0], len), { low: true }); }
  // the verge past the left edge: vans nose to tail, team tents, gas, crew
  const tents = ['mt_tent_r', 'mt_tent_o', 'mt_tent_b', 'mt_tent_y', 'mt_popup_c', 'mt_popup_o'];
  for (let s = 480, j = 0; s < 3050; j++) {
    const q = j % 3;
    if (q === 0) { o('tn_arena_van_' + 'ab'[(j >> 1) & 1], s + 20, -HW - 24, (rnd() - 0.5) * 0.2); s += 50; }
    else if (q === 1) { o(tents[(j * 5) % tents.length], s + 14, -HW - 26, PL_L); s += 34; }
    else { o(rnd() < 0.5 ? 'tn_arena_gas' : 'floodmast', s + 8, -HW - 16, rnd() * 0.4); s += 24; }
    if (rnd() < 0.7) o('fan' + ((rnd() * 6) | 0), s - 10, -HW - 8 - rnd() * 8, rnd() * TAU, { fl: OB_NOCOL });
    for (const out of [72, 100]) if (rnd() < 0.7) o(out > 90 ? 'snowspruce' + ((rnd() * 3) | 0) : 'tn_arena_van_' + 'ab'[j & 1], s - 10, -HW - out, rnd() < 0.5 ? 0 : Math.PI);
  }

  // ---- above and below the bowl: approach and exit ----
  for (let s = 40; s < 230; s += 24) for (const sd of [-1, 1]) o('tn_arena_barrier_' + 'ab'[((s / 24) | 0) & 1], s, sd * (HW + 6), sd < 0 ? Math.PI : 0);
  for (let s = 3200; s < TN_ARENA_REAL - 60; s += 24) for (const sd of [-1, 1]) o('tn_arena_barrier_' + 'ab'[((s / 24) | 0) & 1], s, sd * (HW + 6), sd < 0 ? Math.PI : 0);
  for (const sd of [-1, 1]) { o('mt_stand_' + (sd < 0 ? 'a' : 'b'), 120, sd * (HW + 26), sd < 0 ? PL_L : PL_R); o('mt_roofstand_' + (sd < 0 ? 'b' : 'a'), 3300, sd * (HW + 26), sd < 0 ? PL_L : PL_R); o('mt_stand_' + (sd < 0 ? 'b' : 'a'), 3370, sd * (HW + 26), sd < 0 ? PL_L : PL_R); }
  for (const s of [180, 3250, 3420]) for (const sd of [-1, 1]) for (let f = 0; f < 4; f++) o('fan' + ((rnd() * 6) | 0), s + rnd() * 40, sd * (HW + 13 + rnd() * 3), rnd() * TAU, { fl: OB_NOCOL });

  const room = {
    col: '#e4e0f6', tint: 0.3, pat: 'cord', offTint: 0.3, amb: '#e8e0ff', clear: true, paint: tnArenaPaint,
    // the paddock's packed service road runs fast
    lanes: [{ l0: -1000, l1: SP.lat - SP.hw, boost: 0.05, ds0: SP.s0 - 40, ds1: SP.s1 }],
    edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine', 'snowrock1'], d0: 130, rows: 3, gap: 24, skip: 0.3 }],
    objs: (C, R) => {
      if (!C.F.botSolid) { // as botInput builds it (51_bots.js)
        C.F.botSolid = [];
        for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
        for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); }
      }
      if (!C.F.botSolid.tnArena) { C.F.botSolid.tnArena = true; for (const [s, l, r] of bots) C.F.botSolid.push({ s: R.s0 + s, lat: l, r }); }
      return objs;
    },
  };
  return { room, ev: tnArenaEv(ev) };
}

townPiece({
  id: 'arena', name: 'Fenced Event Arena', rule: 'route', tod: 'day', len: TN_ARENA_LEN, w: 2 * TN_ARENA_HW,
  what: 'A festival race bowl in a long left bend, split by a spine of grandstands: hit the kicker line and the stadium wall down the middle, or slip through the gap in the fence onto the paddock road behind the stands, shorter and faster but tight among vans, gas cages and rails.',
  build: tnArenaBuild,
});
