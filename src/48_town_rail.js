// ==== 48_town_rail.js ====
// Railway and Salmon River (town piece `rail`, rule 'commit'; idea board: project files city/ideas_coast.png, tile 4).
// Our own version: a narrow cut through dark spruce with a single-track railway running down it, beside the run and
// across it, then a frozen salmon river in a ravine that you must commit to crossing one of two ways.
//
// As the player meets it:
//   * The door: the cut necks in (w230) between tree walls; the main line comes out of the trees on the right and
//     runs down beside the run. Its two steel rails are two long, low, curving grind lines (h 4, gauge 14): ride
//     either rail, hop from one to the other.
//   * The halt: the cut opens (w300) round a small station on the right: shelter and lamps off the piste, a low
//     platform beside the track (ridden over, its lemon edge along the track).
//   * The level crossing: a branch line crosses the run at grade with a live train on it (Pxing, 38_props_over.js),
//     signals and our raised barrier booms at both edges. The main line's rails break for the diamond.
//   * The crossover: the main line swings across the run from right to left on a long diagonal grind.
//   * The siding: snowed-in wagons stand on a siding in the middle of the run (solid: hazard-banded underframes,
//     invisible pegs). A timber loading ramp climbs onto the first boxcar: its lemon roof walk is a rail at h 22, and
//     the roof walks and the ore wagons' rims make a broken rail line you hop car to car. The main line passes on the
//     left (a 40-wide lane), the right is open with sleeper stacks; the water tower's spout swings over the main line.
//   * The commit: the main line climbs onto a timber trestle (rails rise to h 26) while the cut runs on to a frozen
//     river in a ravine (Y95:70, skewed down to the left). Either line up on the trestle rails at its foot and grind
//     across the river on the truss span (bents below it are solid: miss the rail and the left side is a forest of
//     posts), or take one of two red-chevroned K2 kickers in the middle/right and jump it (~100 gap). Nothing else
//     crosses. Fish wheels and salmon racks stand on the banks.
//   * The run-out: the trestle comes down, the rails curve back out into the trees on the left; a last grind; out.
// Play rule in the engine: the river is a Y canyon across the full width (the water look is being added elsewhere:
// for now it reads as a rock ravine); the trestle is an R rail with heights 4..26..4, the kickers K2. The track and
// trestle are drawn by this file's models laid along the same curve the rails are sampled from (tnRailLat); the
// rails carry mat 'track' in the script, which cliffPrep turns into bar:false metal (the models draw the steel).
// Models (new): tn_rail_track (ballasted track, 12 long), tn_rail_deck (open trestle deck), tn_rail_bent<h> (timber
// bents 6..24 tall), tn_rail_truss (deck truss span over the river), tn_rail_box_<a|b|c> (boxcars with a lemon roof
// walk), tn_rail_ore (ore hopper heaped with ore), tn_rail_ramp (loading ramp), tn_rail_stop (buffer stop),
// tn_rail_tower (water tower with its spout), tn_rail_boom (crossing barrier, raised, lit), tn_rail_halt (station
// shelter), tn_rail_platform, tn_rail_sem (semaphore signal), tn_rail_rack (salmon drying rack), tn_rail_wheel
// (fish wheel), tn_rail_sleepers (sleeper stack), tn_rail_spruce<0..2> (tall dark spruce), tn_rail_peg<r> (colliders).
// Surprising: the boxcars and bents are solid through invisible pegs (col radius only does circles), pushed onto
// C.F.botSolid in cliffPrep as 48_town_hulls.js does.

const TN_RAIL_TIMB = [0x7a5432, 0x6c4a2c, 0x86603a], TN_RAIL_TIMBD = 0x4a3220, TN_RAIL_STEEL = 0x56627a, TN_RAIL_HEAD = 0xcfe6ee;
const TN_RAIL_BALLAST = [0x6e6a72, 0x5e5a64, 0x7c7882];
const TN_RAIL_SPRUCE = [0x14302e, 0x1c3e3a, 0x26504a];
const TN_RAIL_GAUGE = 7; // each rail sits this far either side of the track's centre line
const tnRailPick = (a, n, s) => a[(hashf(n, s, 13) * a.length) | 0];
const tnRailHaz = (a, b) => ((a + b) >> 1) & 1 ? TN.tang : TN.ink;

// ---------- track ----------
// ballasted track, x along the track: ballast shoulders, timber sleepers, two steel rails (head pale cyan: rideable),
// snow lying between the sleepers. 12 x 30 x 4; rails at y 7-8 and 21-22 (centre 15, so +-7), rail top at z 4
function tnRailTrack(bridge) {
  const v = new Vox(12, 30, 4);
  for (let x = 0; x < 12; x++) for (let y = bridge ? 4 : 1; y < (bridge ? 26 : 29); y++) {
    const sl = (x % 4) < 2, edge = y < 3 || y > 26;
    if (bridge) {
      // open deck: sleepers on two stringers, guard timbers at the ends of the sleepers
      if (sl) v.set(x, y, 1, tnRailPick(TN_RAIL_TIMB, (x >> 2) * 7 + 3, 5));
      if (y === 4 || y === 25) v.box(x, y, 1, x + 1, y + 1, 3, TN_RAIL_TIMBD);
      if (y >= 6 && y <= 9 || y >= 20 && y <= 23) v.set(x, y, 0, TN_RAIL_TIMBD);
      if (sl && hashf(x >> 1, y >> 1, 4) < 0.35) v.set(x, y, 2, TN.snow, 3);
      continue;
    }
    v.set(x, y, 0, edge && hashf(x, y, 2) < 0.5 ? TN.snowB : tnRailPick(TN_RAIL_BALLAST, (x >> 1) + (y >> 1) * 5, 3));
    if (sl && y > 3 && y < 26) v.set(x, y, 1, (y === 4 || y === 25) ? TN_RAIL_TIMBD : tnRailPick(TN_RAIL_TIMB, (x >> 2) * 7 + 1, 6));
    else if (!sl && hashf(x >> 1, y >> 1, 9) < 0.55) v.set(x, y, 1, hashf(x, y, 8) < 0.3 ? TN.snowB : TN.snow, 3);
  }
  for (const y of [7, 21]) { v.box(0, y, 2, 12, y + 2, 3, TN_RAIL_STEEL); v.box(0, y, 3, 12, y + 2, 4, TN_RAIL_HEAD); }
  return v;
}
def('tn_rail_track', { N: 48, col: 0, outline: false, shadow: false }, () => tnRailTrack(false));
def('tn_rail_deck', { N: 48, col: 0, outline: 'soft' }, () => tnRailTrack(true));
// a timber trestle bent under the track, h tall: battered outer posts, two inner posts, X bracing, a cap beam, and
// concrete footings with the hazard band (the bents are solid). 6 x 30 x h; y across the track
function tnRailBent(h) {
  const v = new Vox(6, 30, h), g = (x, y, z) => z % 6 === 0 ? TN_RAIL_TIMB[2] : hashf(y >> 1, z >> 2, 4) < 0.2 ? TN_RAIL_TIMBD : TN_RAIL_TIMB[0];
  const py = (sd, z) => sd < 0 ? Math.round(lerp(1, 6, z / h)) : Math.round(lerp(27, 22, z / h));
  for (let z = 0; z < h - 1; z++) for (const sd of [-1, 1]) v.box(2, py(sd, z), z, 4, py(sd, z) + 2, z + 1, g);
  for (const y of [10, 18]) v.box(2, y, 0, 4, y + 2, h - 1, g);
  for (let z0 = 3; z0 + 4 < h - 1; z0 += 9) {
    const z1 = Math.min(h - 2, z0 + 9);
    v.line(2, py(-1, z0), z0, 2, py(1, z1), z1, TN_RAIL_TIMBD); v.line(3, py(1, z0), z0, 3, py(-1, z1), z1, TN_RAIL_TIMBD);
    v.box(2, py(-1, z1), z1, 4, py(1, z1) + 2, z1 + 1, TN_RAIL_TIMB[1]);
  }
  v.box(0, 2, h - 2, 6, 28, h, (x, y, z) => z === h - 1 ? TN_RAIL_TIMB[2] : TN_RAIL_TIMBD);
  for (const y of [0, 9, 17, 26]) v.box(1, y, 0, 5, y + 4, 3, (x, yy, z) => tnRailHaz(yy, z + x));
  for (let y = 2; y < 28; y++) if (hashf(y, 3, h) < 0.6) v.set(1 + (y & 1) * 3, y, h, TN.snow, 3);
  return v;
}
for (let h = 6; h <= 24; h += 2) def('tn_rail_bent' + h, { N: 48, col: 0, outline: 'soft' }, () => tnRailBent(h));
// deck truss over the river: two riveted steel trusses under an open deck with the track on it, lemon marker lamps
// at the panel points, snow along the top chords. Nothing may stand in a canyon (45_world.js drops any model whose
// anchor is in a hole), so the span comes as two halves, each anchored on its own lip: the model is 112 long and the
// truss fills only its +x half (x 56..111), reaching out 56 over the ravine; the other half is placed turned round.
// 112 x 30 x 18 (rail top at z 18)
def('tn_rail_truss', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(112, 30, 18), T = [0x3e4858, 0x4a5466, 0x56627a], X0 = 56, L = 56;
  for (const y of [3, 25]) {
    v.box(X0, y, 0, X0 + L, y + 2, 2, T[0]); v.box(X0, y, 11, X0 + L, y + 2, 13, T[1]);  // chords
    for (let p = 0; p < L; p += 14) {
      const x = X0 + p;
      v.box(x, y, 2, x + 2, y + 2, 11, T[2]);                                              // verticals
      v.line(x + 2, y, 2, x + 12, y, 10, T[0]); v.line(x + 2, y + 1, 2, x + 12, y + 1, 10, T[1]); // diagonals
      v.box(x, y + (y < 10 ? -1 : 2), 8, x + 2, y + (y < 10 ? 0 : 3), 10, TN.lemon, 2);     // marker lamps
      v.line(x, 4, 1, x, 25, 12, T[0]);                                                     // sway bracing
    }
    for (let x = X0; x < X0 + L; x += 3) v.set(x, y, 12, 0x2a3442);                       // rivets
  }
  v.box(X0, 3, 13, X0 + L, 27, 14, TN_RAIL_TIMBD);
  const d = tnRailTrack(true);
  for (let i = 0; i < d.f.length; i++) if (d.f[i]) { const x = i % 12, y = ((i / 12) | 0) % 30, z = (i / 360) | 0; for (let o = 0; o + 12 <= L; o += 12) v.set(X0 + x + o, y, z + 14, d.c[i], d.f[i]); if (x < L % 12) v.set(X0 + 48 + x, y, z + 14, d.c[i], d.f[i]); }
  for (let x = X0; x < X0 + L; x++) for (const y of [3, 4, 25, 26]) if (hashf(x, y, 31) < 0.5) v.set(x, y, 13, TN.snow, 3);
  return v;
});

// ---------- the wagons ----------
// the underframe both wagon kinds stand on: bogies with ink wheels, a hazard band along the sole bar (solid)
function tnRailFrame(v, L, W) {
  for (const bx of [5, L - 15]) { v.box(bx, 2, 0, bx + 10, W - 2, 3, 0x2a2436); for (const wx of [bx + 1, bx + 6]) for (const y of [1, W - 2]) v.box(wx, y, 0, wx + 3, y + 1, 3, 0x3a3442); }
  v.box(1, 1, 3, L - 1, W - 1, 5, (x, y, z) => y === 1 || y === W - 2 || x === 1 || x === L - 2 ? tnRailHaz(x + y, z) : 0x3a3442);
  for (const x of [0, L - 1]) { v.box(x, (W >> 1) - 1, 3, x + 1, (W >> 1) + 1, 5, 0x2a2436); v.set(x, W >> 1, 5, 0x8d8a98); } // couplers
}
// a boxcar: vertical planked sides in its colourway, a sliding door with its track, ladders and a brake wheel at the
// ends, our salmon mark on the side, a snowy roof and the lemon roof walk along its middle (the rail, top at z 22).
// 56 x 20 x 23
const TN_RAIL_CW = {
  a: [0x9a3a2e, 0x8a3228, 0xa84638], b: [0x2f6e6a, 0x286260, 0x3a7c76], c: [0xb88a36, 0xa67a2e, 0xc69a46],
};
function tnRailBoxcar(k) {
  const L = 56, W = 20, v = new Vox(L, W, 23), cw = TN_RAIL_CW[k], S = k.charCodeAt(0);
  tnRailFrame(v, L, W);
  const door = (x) => x >= 22 && x < 34;
  v.box(1, 1, 5, L - 1, W - 1, 19, (x, y, z) => {
    const side = y === 1 || y === W - 2, end = x === 1 || x === L - 2;
    if (!side && !end) return cw[1];
    if (z === 5 || z === 18) return 0x3a2a2a;
    const u = side ? x : y;
    if (side && door(x)) return x === 22 || x === 33 || z === 6 ? 0x3a2a2a : (x - 22) % 4 === 0 ? cw[0] : cw[2];
    if (u % 3 === 0) return shadeCol(cw[0], 0.8);
    if (vnoise(u * 0.25, z * 0.3, S) > 0.72) return TN.rust[(u + z) % 3];
    return tnRailPick(cw, (u / 3 | 0) * 5 + (z >> 3), S);
  });
  for (const y of [0, W - 1]) {
    v.box(21, y, 17, 35, y + 1, 18, 0x8d8a98); v.box(21, y, 5, 35, y + 1, 6, 0x8d8a98);   // door track
    v.box(29, y, 10, 30, y + 1, 13, 0xc8c2d2);                                            // handle
    // our mark: a leaping salmon in cream, nose to the right, on the left panel
    for (const [dx, dz] of [[0, 0], [1, 0], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 0], [8, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [3, -1], [4, -1], [5, -1], [-1, 1], [-1, -1], [-2, 2], [-2, -2], [6, 2], [4, 2]]) v.set(8 + dx, y, 12 + dz, 0xf4ecd8);
    v.set(15, y, 12, 0x2a2436);
    for (let x = 40; x < 52; x++) v.set(x, y, 8, x % 2 ? 0xf4ecd8 : cw[2]);                // reporting line
  }
  // the ends: ladder, brake wheel, a lamp bracket; both ends detailed (the camera looks down the run)
  for (const x of [0, L - 1]) {
    for (let z = 6; z < 19; z += 2) v.box(x, 3, z, x + 1, 7, z + 1, 0xc8c2d2);
    v.box(x, 3, 6, x + 1, 4, 19, 0xc8c2d2); v.box(x, 6, 6, x + 1, 7, 19, 0xc8c2d2);
    v.box(x, 13, 14, x + 1, 17, 18, (xx, y, z) => (y === 13 || y === 16 || z === 14 || z === 17) ? 0x3a3442 : null); v.set(x, 15, 16, 0x3a3442);
  }
  // roof: arched a little, snow drifted on it, the roof walk planks lemon along the centre (y 8..11)
  for (let x = 1; x < L - 1; x++) for (let y = 1; y < W - 1; y++) {
    const walk = y >= 8 && y <= 11, rz = 19 + (Math.abs(y - 9.5) < 6 ? 1 : 0);
    v.set(x, y, rz - (rz > 19 ? 1 : 0), 0x4a4652);
    if (walk) { v.set(x, y, 20, 0x4a3220); v.set(x, y, 21, (x % 4 === 0) ? 0xd8b040 : TN.lemon); continue; }
    // the roof sheets in the car's colour, seams every 6; snow lying in drifts on them, so the colour still shows
    const n = vnoise(x * 0.12, y * 0.3, S + 3);
    if (n > 0.52) { v.set(x, y, rz, y === 1 || y === W - 2 ? TN.snowB : TN.snow, 3); if (n > 0.68 && y > 2 && y < W - 3) v.set(x, y, rz + 1, TN.snow, 3); }
    else v.set(x, y, rz, x % 6 === 0 ? shadeCol(cw[1], 0.7) : y === 1 || y === W - 2 ? shadeCol(cw[0], 0.85) : cw[(x / 6 | 0) % 3]);
  }
  for (let x = 2; x < L - 2; x += 18) for (const y of [7, 12]) v.box(x, y, 20, x + 1, y + 1, 22, 0xd8b040); // walk brackets
  // icicles under the eaves
  for (let x = 2; x < L - 2; x += 3) for (const y of [1, W - 2]) if (hashf(x, y, S) < 0.5) v.set(x, y === 1 ? 0 : W - 1, 18, TN.ice);
  return v;
}
for (const k of ['a', 'b', 'c']) def('tn_rail_box_' + k, { N: 48, col: 0 }, () => tnRailBoxcar(k));
// an ore hopper: sloped riveted sides, heaped dark ore with rust specks and a snow crust, the lemon top rim (a rail,
// top at z 16). 36 x 20 x 19
def('tn_rail_ore', { N: 48, col: 0 }, () => {
  const L = 36, W = 20, v = new Vox(L, W, 19), cw = [0x4a5466, 0x3e4858, 0x56627a];
  tnRailFrame(v, L, W);
  for (let z = 5; z < 15; z++) {
    const i = Math.max(0, Math.round((10 - (z - 5)) * 0.3));
    for (let x = 1 + i; x < L - 1 - i; x++) for (let y = 1; y < W - 1; y++) {
      const e = x === 1 + i || x === L - 2 - i || y === 1 || y === W - 2;
      if (!e) continue;
      const u = (y === 1 || y === W - 2) ? x : y;
      v.set(x, y, z, z === 5 ? 0x3a2a2a : u % 6 === 0 ? 0x2a3442 : vnoise(u * 0.2, z * 0.3, 41) > 0.62 ? TN.rust[(u + z) % 3] : tnRailPick(cw, (u / 6 | 0) + z * 0, 4));
    }
  }
  for (let x = 1; x < L - 1; x++) for (let y = 1; y < W - 1; y++) if (x === 1 || x === L - 2 || y === 1 || y === W - 2) v.set(x, y, 15, TN.lemon);
  v.ell(L / 2, W / 2, 13, L / 2 - 4, W / 2 - 3, 5, (x, y, z) => hashf(x >> 1, y >> 1, z) < 0.22 ? 0xa85a32 : hashf(x, y, z + 3) < 0.5 ? 0x34303c : 0x2a2632);
  v.paint((x, y, z, c, top) => top && z >= 15 && c !== TN.lemon && hashf(x >> 1, y >> 1, 7) < 0.55 ? TN.snow : null);
  for (const x of [0, L - 1]) { for (let z = 6; z < 15; z += 2) v.box(x, 4, z, x + 1, 7, z + 1, 0xc8c2d2); }
  return v;
});
// a timber loading ramp up to the first boxcar's roof: plank deck rising from the snow to z 22 over 60, braced legs,
// lemon strip down its middle (the rail), hazard band on its legs. 60 x 14 x 22
def('tn_rail_ramp', { N: 48, col: 0, outline: 'soft' }, () => {
  const L = 60, v = new Vox(L, 14, 22), zt = (x) => Math.round(2 + 19 * Math.pow(x / (L - 1), 1.15));
  for (let x = 0; x < L; x++) {
    const z = zt(x);
    for (let y = 1; y < 13; y++) {
      v.set(x, y, z, y === 1 || y === 12 ? TN_RAIL_TIMBD : y >= 6 && y <= 7 ? TN.lemon : x % 3 === 0 ? TN_RAIL_TIMB[1] : tnRailPick(TN_RAIL_TIMB, (x / 3 | 0) * 3 + y, 9));
      if (y !== 6 && y !== 7 && hashf(x >> 1, y >> 1, 2) < 0.25) v.set(x, y, z + 1, TN.snow, 3);
    }
    if (x % 12 === 6 && z > 4) for (const y of [2, 11]) { v.box(x, y, 0, x + 2, y + 1, z, (xx, yy, zz) => zz < 3 ? tnRailHaz(xx, zz) : TN_RAIL_TIMBD); }
    if (x % 12 === 6 && z > 6) v.line(x, 2, 1, x, 11, z - 1, TN_RAIL_TIMB[1]);
  }
  // a drift banked against its foot
  for (let x = 0; x < 10; x++) for (let y = 0; y < 14; y++) for (let z = 0; z < Math.min(zt(x), 4 - (x >> 2)); z++) v.set(x, y, z, TN.snow, 3);
  return v;
});
// buffer stop at the siding's end: timber baulks on rail, red and cream board, a lamp. 8 x 22 x 12
def('tn_rail_stop', { N: 48, col: 0 }, () => {
  const v = new Vox(8, 22, 12);
  v.box(0, 2, 0, 8, 20, 3, (x, y, z) => tnRailHaz(x + y, z));
  for (const y of [4, 16]) v.line(0, y, 3, 6, y, 9, TN_RAIL_STEEL), v.line(0, y + 1, 3, 6, y + 1, 9, TN_RAIL_STEEL);
  v.box(6, 3, 6, 8, 19, 10, (x, y) => ((y >> 2) & 1) ? 0xe83a3a : 0xf4ecd8);
  v.box(6, 10, 10, 8, 12, 12, 0xff5040, 2);
  for (let y = 3; y < 19; y++) v.set(6 + (y & 1), y, 10, TN.snow, 3);
  return v;
});
// a stack of sleepers, criss-crossed, tarred dark: a solid island in the yard. 30 x 24 x 12
def('tn_rail_sleepers', { N: 48, col: 12 }, () => {
  const v = new Vox(30, 24, 13);
  v.box(1, 1, 0, 29, 23, 2, (x, y, z) => x === 1 || x === 28 || y === 1 || y === 22 ? tnRailHaz(x + y, z) : TN_RAIL_TIMBD);
  for (let l = 0; l < 5; l++) {
    const along = l & 1, z = 2 + l * 2;
    for (let k = 0; k < 5; k++) {
      const c = tnRailPick([0x4a3a30, 0x3e3028, 0x56443a], l * 5 + k, 3);
      if (along) v.box(2, 2 + k * 4, z, 28, 5 + k * 4, z + 2, (x) => x === 2 || x === 27 ? 0x6c5440 : c);
      else v.box(3 + k * 5, 2, z, 7 + k * 5, 22, z + 2, (x, y) => y === 2 || y === 21 ? 0x6c5440 : c);
    }
  }
  return v.snow(0.6, 14);
});

// ---------- the station, the crossing, the signals ----------
// the water tower: four braced legs on hazard footings, a hooped timber tank, a conical snowy roof with a finial, a
// ladder, and the spout arm swung out over the main line (toward +y) on a counterweight. 40 x 88 x 64; the tower
// stands at y 20, the spout's tip at y 84
def('tn_rail_tower', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(40, 88, 64), cx = 20, cy = 20, R = 15;
  for (const [x, y] of [[6, 6], [32, 6], [6, 32], [32, 32]]) {
    v.box(x - 1, y - 1, 0, x + 3, y + 3, 4, (xx, yy, z) => tnRailHaz(xx + yy, z));
    v.box(x, y, 4, x + 2, y + 2, 30, (xx, yy, z) => z % 8 === 0 ? TN_RAIL_TIMBD : TN_RAIL_TIMB[0]);
  }
  for (const z0 of [5, 17]) {
    for (const [a, b] of [[[7, 7], [33, 7]], [[7, 33], [33, 33]], [[7, 7], [7, 33]], [[33, 7], [33, 33]]]) {
      v.line(a[0], a[1], z0, b[0], b[1], z0 + 12, TN_RAIL_TIMBD); v.line(b[0], b[1], z0, a[0], a[1], z0 + 12, TN_RAIL_TIMBD);
    }
  }
  v.box(4, 4, 29, 36, 36, 31, TN_RAIL_TIMBD);
  // tank: staves in three tones, picked per stave, iron hoops every 5
  for (let z = 31; z < 51; z++) for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy);
    if (r > R) continue;
    if (r > R - 1.2) { const st = Math.floor((Math.atan2(dy, dx) + Math.PI) / TAU * 48); v.set(x, y, z, (z - 31) % 5 === 2 ? 0x3a3442 : tnRailPick([0x8a5a36, 0x7a4e2e, 0x986842], st, 17)); }
    else if (z === 31) v.set(x, y, z, TN_RAIL_TIMBD);
  }
  // roof: a shallow cone of shingles under thick snow, the eave rim shaded, icicles; finial and a lamp
  for (let z = 51; z < 62; z++) { const rr = (R + 2) * (1 - (z - 51) / 11); for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (r <= rr) v.set(x, y, z, r > rr - 1.3 ? (z === 51 ? TN.snowB : TN.snow) : (z - 51) % 3 === 0 ? 0x4a3a44 : TN.snow, r > rr - 1.3 ? 3 : 1); } }
  for (let a = 0; a < TAU; a += 0.35) { const x = Math.round(cx + Math.cos(a) * (R + 1.5)), y = Math.round(cy + Math.sin(a) * (R + 1.5)); if (hashf(x, y, 4) < 0.6) v.set(x, y, 50, TN.ice); }
  v.box(19, 19, 62, 21, 21, 64, TN.ink);
  // ladder up the side facing the run, the level gauge board
  for (let z = 4; z < 50; z += 2) v.box(cx - 2, cy + R + 1, z, cx + 2, cy + R + 2, z + 1, 0xc8c2d2);
  v.box(cx - 2, cy + R + 1, 4, cx - 1, cy + R + 2, 51, 0xc8c2d2); v.box(cx + 1, cy + R + 1, 4, cx + 2, cy + R + 2, 51, 0xc8c2d2);
  v.box(cx + 6, cy + R, 34, cx + 9, cy + R + 1, 48, 0xf4ecd8); v.box(cx + 7, cy + R, 38, cx + 8, cy + R + 1, 44, TN.ink);
  // the spout: a hinged arm out over the track, its hose hanging, a counterweight on a chain at the pivot
  const sz = 36;
  v.box(cx - 2, cy + R - 1, sz, cx + 2, 86, sz + 3, (x, y, z) => z === sz + 2 ? TN.snow : (y >> 2) & 1 ? 0x3e4858 : 0x56627a, 1);
  v.box(cx - 3, 84, sz - 6, cx + 3, 88, sz + 1, 0x3e4858); v.box(cx - 2, 85, sz - 9, cx + 2, 87, sz - 6, TN.ice);
  v.box(cx - 1, cy + R + 2, 24, cx + 1, cy + R + 4, sz, 0x2a2436); v.box(cx - 3, cy + R + 1, 20, cx + 3, cy + R + 5, 24, TN.ink);
  v.box(cx + 5, cy + R + 1, 28, cx + 7, cy + R + 2, 30, TN.glow, 2);
  return v;
});
// a crossing barrier, raised: a hazard-banded post with its motor box, the boom swung up (red and cream bands, lamps
// along it), two flashing lamps on a bar and a bell. 16 x 12 x 50; the boom rises toward +y
def('tn_rail_boom', { N: 48, col: 3 }, () => {
  const v = new Vox(16, 12, 50);
  v.box(2, 2, 0, 10, 10, 3, (x, y, z) => tnRailHaz(x + y, z));
  v.box(3, 3, 3, 9, 9, 12, (x, y, z) => z === 11 ? TN.snow : z % 4 === 0 ? 0x3a3442 : 0xf4ecd8);
  v.box(5, 5, 12, 7, 7, 36, (x, y, z) => (z >> 2) & 1 ? 0xf4ecd8 : TN.ink);
  // boom: from the pivot (z 10) up at ~75 degrees, 40 long
  for (let t = 0; t < 40; t++) {
    const y = Math.round(9 + t * 0.06), z = Math.round(10 + t * 0.98), c = ((t / 5) | 0) & 1 ? 0xe83a3a : 0xf4ecd8;
    v.box(10, y, z, 13, y + 2, z + 1, c);
    if (t % 12 === 6) v.set(13, y, z, 0xff5040, 2);
  }
  v.box(9, 6, 7, 15, 11, 11, TN.ink); // the counterweight
  v.box(0, 5, 28, 12, 7, 29, TN.ink);
  for (const x of [0, 10]) v.box(x, 4, 26, x + 2, 8, 31, (xx, y, z) => (y === 4 || y === 7 || z === 26 || z === 30) ? TN.ink : 0xff4030, 2);
  v.box(5, 5, 36, 7, 7, 38, TN.lemon);
  return v;
});
// a semaphore home signal: a lattice mast on a hazard foot, the red arm with its cream band lowered (line clear), a
// lit lamp, a ladder and a snowy cap. 10 x 18 x 48
def('tn_rail_sem', { N: 48, col: 2 }, () => {
  const v = new Vox(10, 18, 48);
  v.box(2, 2, 0, 8, 8, 3, (x, y, z) => tnRailHaz(x + y, z));
  for (const [x, y] of [[3, 3], [6, 3], [3, 6], [6, 6]]) v.box(x, y, 3, x + 1, y + 1, 42, 0x3e4858);
  for (let z = 4; z < 42; z += 4) { v.line(3, 3, z, 6, 3, z + 4, 0x56627a); v.line(3, 6, z + 4, 6, 6, z, 0x56627a); }
  v.box(2, 2, 42, 8, 8, 44, TN.ink); v.box(2, 2, 44, 8, 8, 45, TN.snow, 3); v.box(4, 4, 45, 6, 6, 47, TN.ink);
  for (let t = 0; t < 12; t++) { const y = 8 + t, z = 38 - Math.round(t * 0.45); v.box(4, y, z, 6, y + 1, z + 3, t > 8 && t < 11 ? 0xf4ecd8 : 0xd83030); }
  v.box(3, 7, 33, 7, 9, 37, TN.ink); v.box(3, 8, 34, 4, 9, 36, 0x50e080, 2);
  for (let z = 4; z < 40; z += 2) v.box(7, 2, z, 9, 3, z + 1, 0xc8c2d2);
  return v;
});
// the station halt's shelter: a timber waiting shed open toward +y (the track), bench, a lit lamp and clock under the
// eave, a cream name board, a gabled roof under thick snow with icicles. 44 x 26 x 32
def('tn_rail_halt', { N: 48, col: 0 }, () => {
  const v = new Vox(44, 26, 32), WZ = 18;
  v.box(0, 0, 0, 44, 26, 2, (x, y) => y > 22 ? TN.snowB : TN_RAIL_BALLAST[(x >> 2) % 3]);
  // walls: back (y 2) and both ends, boards in three tones by board, a dark plinth
  const wall = (u, z, s) => z < 4 ? 0x5a4652 : u % 4 === 0 ? 0x6a3a2c : tnRailPick([0x9a4a3a, 0x8a3f32, 0xa85646], (u >> 2) + z * 0, s);
  for (let x = 2; x < 42; x++) for (let z = 2; z < WZ; z++) v.set(x, 2, z, (z > 8 && z < 14 && x % 12 > 3 && x % 12 < 9) ? (x < 24 ? TN.glow : 0x3c5878) : wall(x, z, 3), (z > 8 && z < 14 && x % 12 > 3 && x % 12 < 9 && x < 24) ? 2 : 1);
  for (const x of [2, 41]) for (let y = 2; y < 20; y++) for (let z = 2; z < WZ; z++) v.set(x, y, z, (y > 8 && y < 14 && z > 8 && z < 14) ? 0x3c5878 : wall(y, z, 5));
  for (const x of [12, 22, 32]) v.box(x, 19, 2, x + 2, 21, WZ, 0xf4ecd8); // posts at the open front
  v.box(6, 4, 2, 38, 8, 7, (x, y, z) => z === 6 ? TN_RAIL_TIMB[2] : z < 6 && y === 7 ? TN_RAIL_TIMBD : -1); // bench
  for (let x = 8; x < 36; x += 8) v.box(x, 4, 7, x + 2, 6, 9, 0x2a5a78); // bags and parcels
  // roof: gable along x, overhanging the front
  for (let y = 0; y < 26; y++) {
    const rz = Math.round(WZ + 9 - Math.abs(y - 11) * 0.7);
    for (let x = 0; x < 44; x++) {
      v.set(x, y, rz, 0x3a4a5a); v.set(x, y, rz + 1, y === 0 || y === 25 || x === 0 || x === 43 ? TN.snowB : TN.snow, 3);
      if (y > 2 && y < 23 && x > 0 && x < 43) v.set(x, y, rz + 2, TN.snow, 3);
      if ((y === 0 || y === 25) && x % 3 === 1 && hashf(x, y, 7) < 0.7) v.set(x, y, rz - 1, TN.ice);
    }
    for (const x of [0, 43]) for (let z = WZ; z < rz; z++) v.set(x, y, z, 0x6a3a2c);
  }
  // the name board (cream, lettering in ink blocks, our own), lamp and clock under the front eave
  v.box(14, 22, 19, 30, 23, 23, (x, y, z) => x === 14 || x === 29 || z === 19 || z === 22 ? TN.ink : (z === 21 && x % 3 !== 0 && x > 15 && x < 28) ? TN.ink : 0xf4ecd8);
  v.box(6, 21, 16, 8, 23, 18, TN.glow, 2); v.box(36, 21, 16, 38, 23, 18, TN.glow, 2);
  v.box(21, 20, 14, 24, 21, 17, 0xf4ecd8); v.set(22, 21, 15, TN.ink);
  return v;
});
// a platform length: concrete with a paved top, a lemon safety strip along the track edge (+y), a lamp post at one
// end. Ridden over (3 high). 60 x 28 x 3
def('tn_rail_platform', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(60, 28, 30);
  v.box(0, 0, 0, 60, 28, 3, (x, y, z) => {
    if (z < 2) return y === 0 || y === 27 ? 0x6e6a7a : TN.concrete[(x >> 3) % 3];
    if (y >= 25) return TN.lemon;
    if (hashf(x >> 1, y >> 1, 4) < 0.45) return TN.snow;
    return (x % 6 === 0 || y % 6 === 0) ? 0x7f7c8c : TN.stone[((x / 6 | 0) + (y / 6 | 0)) % 3];
  });
  v.box(4, 4, 3, 6, 6, 26, (x, y, z) => (z >> 2) & 1 ? 0x3e4858 : 0x2a2436);
  v.box(4, 4, 25, 12, 6, 26, 0x2a2436); v.box(9, 4, 23, 12, 6, 25, TN.glow, 2); v.box(4, 4, 26, 12, 6, 27, TN.snow, 3);
  return v;
});

// ---------- the river ----------
// a salmon drying rack: two A-frames of poles, three cross bars hung with split salmon (red flesh, silver skin), a
// snow line along the top bar, a fish box on the snow under it. 44 x 14 x 26
def('tn_rail_rack', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(44, 14, 26), pole = (x, y, z) => hashf(x, y, z >> 2) < 0.3 ? 0x5a3e2a : 0x7a5838;
  for (const x of [2, 41]) { v.line(x, 1, 0, x, 7, 25, pole); v.line(x, 13, 0, x, 7, 25, pole); v.box(x - 1, 0, 0, x + 2, 2, 2, TN.ink); v.box(x - 1, 12, 0, x + 2, 14, 2, TN.ink); }
  for (const [y, z] of [[7, 24], [4, 14], [10, 14]]) {
    v.box(1, y, z, 43, y + 1, z + 1, pole);
    for (let x = 4; x < 40; x += 3) {
      if (hashf(x, y, 3) < 0.15) continue;
      const len = 7 + ((hashf(x, y, 5) * 3) | 0);
      for (let k = 1; k <= len; k++) v.set(x, y, z - k, k === len ? 0x4a5466 : (k & 1) && k < len - 1 ? 0xe8604a : k < 3 ? 0x8a3a2e : 0xd8503a);
      v.set(x + 1, y, z - 2, 0xc8d4dc); v.set(x + 1, y, z - 5, 0xc8d4dc);
    }
  }
  for (let x = 1; x < 43; x++) if (hashf(x, 1, 8) < 0.8) v.set(x, 7, 25, TN.snow, 3);
  v.box(16, 4, 0, 28, 10, 4, (x, y, z) => z === 3 ? 0xe8604a : 0x2f6e6a); v.box(16, 4, 4, 28, 10, 5, TN.snow, 3);
  return v;
});
// a fish wheel: a log raft at the river's edge, a timber frame carrying an axle, two big mesh scoop baskets and two
// paddles on it, the chute and fish box on the raft. Turned so the wheel reaches out over the river (+x). 44 x 30 x 32
def('tn_rail_wheel', { N: 48, col: 0, outline: 'soft' }, () => {
  const v = new Vox(44, 30, 32), ax = 26, az = 18;
  for (let y = 0; y < 30; y += 3) v.box(0, y, 0, 18, y + 3, 3, (x, yy, z) => x === 0 || x === 17 ? 0x4a3220 : tnRailPick(TN_RAIL_TIMB, y * 3 + z, 11)); // the raft logs
  for (let x = 0; x < 18; x++) for (let y = 0; y < 30; y++) if (hashf(x >> 1, y >> 1, 3) < 0.4) v.set(x, y, 3, TN.snow, 3);
  for (const y of [1, 28]) { v.line(4, y, 3, ax, y, az, TN_RAIL_TIMBD); v.line(15, y, 3, ax, y, az, TN_RAIL_TIMBD); v.box(ax - 1, y, az - 1, ax + 1, y + 1, az + 1, TN_RAIL_TIMBD); }
  v.box(ax, 1, az, ax + 1, 29, az + 1, 0x3a3442); // axle
  // the wheel: four arms in the x-z plane at y 6..24: two baskets (mesh) and two paddles (planks)
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + 0.5, ca = Math.cos(a), sa = Math.sin(a);
    for (let r = 2; r < 16; r++) for (const y of [6, 23]) v.set(Math.round(ax + ca * r), y, Math.round(az + sa * r), TN_RAIL_TIMB[0]);
    for (let r = 9; r < 16; r++) for (let y = 6; y < 24; y++) {
      const x = Math.round(ax + ca * r), z = Math.round(az + sa * r);
      if (k & 1) v.set(x, y, z, (y & 1) ? TN_RAIL_TIMB[2] : TN_RAIL_TIMB[1]);
      else if ((y + r) % 3 === 0 || y === 6 || y === 23 || r === 15) v.set(x, y, z, 0x8d8a98);
    }
  }
  v.paint((x, y, z, c, top) => top && z > 20 && hashf(x, y, 9) < 0.4 ? TN.snow : null);
  v.box(6, 10, 3, 16, 20, 8, (x, y, z) => z === 7 && x > 6 && x < 15 && y > 10 && y < 19 ? 0xe8604a : 0x2f6e6a); // fish box
  v.line(16, 15, 8, 22, 15, 14, 0x8d8a98); v.line(16, 16, 8, 22, 16, 14, 0x8d8a98); // chute
  v.box(2, 26, 3, 4, 28, 14, TN_RAIL_TIMBD); v.box(1, 25, 14, 5, 29, 16, TN.ink); v.box(2, 26, 12, 4, 28, 14, TN.glow, 2); // lantern post
  return v;
});
// a snowplough locomotive, stopped: a dark teal hood unit with a lemon waist stripe, a cab with lit windows at the
// rear, the big wedge plough at the front (+x) in our hazard stripes, headlight lit, snow thrown up on the plough.
// 64 x 20 x 28
def('tn_rail_loco', { N: 48, col: 0 }, () => {
  const L = 64, W = 20, v = new Vox(L, W, 28), body = [0x2a5a6a, 0x24505e, 0x326878];
  tnRailFrame(v, L - 10, W);
  // the hood: long, with louvres; the cab at the rear (x 4..20), taller, windows lit
  v.box(18, 3, 5, L - 12, W - 3, 18, (x, y, z) => z === 11 ? TN.lemon : z === 17 ? 0x1e3e4a : (y === 3 || y === W - 4) && z > 12 && z < 16 && (x % 6) < 3 ? 0x1e3e4a : tnRailPick(body, (x >> 3) + z * 0, 21));
  v.box(3, 1, 5, 19, W - 1, 24, (x, y, z) => {
    if (z === 11) return TN.lemon;
    const side = y === 1 || y === W - 2, end = x === 3 || x === 18;
    if ((side || end) && z > 15 && z < 21 && ((side ? x : y) % 5) > 0) return (z < 19 ? TN.glow : 0xf2a94e);
    return tnRailPick(body, (y >> 2) + z, 22);
  });
  for (let i = 0; i < v.c.length; i++) if (v.f[i] && (v.c[i] === TN.glow || v.c[i] === 0xf2a94e)) v.f[i] = 2;
  for (let x = 2; x < 20; x++) for (let y = 0; y < W; y++) { v.set(x, y, 24, y === 0 || y === W - 1 ? TN.snowB : TN.snow, 3); if (y > 1 && y < W - 2 && hashf(x >> 1, y >> 1, 5) < 0.6) v.set(x, y, 25, TN.snow, 3); }
  for (let x = 18; x < L - 12; x++) for (let y = 3; y < W - 3; y++) if (hashf(x >> 1, y >> 1, 6) < 0.7) v.set(x, y, 18, TN.snow, 3);
  v.box(30, 8, 18, 34, 12, 22, TN.ink); // exhaust stack
  // the wedge plough: rising from the rail to the hood top, stripes of tangerine and ink, a drift on it
  for (let x = L - 12; x < L; x++) {
    const u = (x - (L - 12)) / 11, hw = (W / 2) * (1 - u * 0.15), zt = Math.round(18 - u * 14);
    for (let y = 0; y < W; y++) { const dy = Math.abs(y + 0.5 - W / 2); if (dy > hw) continue; const zz = Math.round(zt * (0.4 + 0.6 * dy / hw)); for (let z = 0; z < zz; z++) v.set(x, y, z, ((x + z + (dy | 0)) >> 1) & 1 ? TN.tang : TN.ink); if (hashf(x, y, 8) < 0.5) v.set(x, y, zz, TN.snow, 3); }
  }
  v.box(L - 13, 8, 15, L - 11, 12, 17, 0xfff2b0, 2); // headlight
  return v;
});
// a flatcar loaded with a timber load under chains, snowed over. 48 x 20 x 16
def('tn_rail_flat', { N: 48, col: 0 }, () => {
  const L = 48, W = 20, v = new Vox(L, W, 17);
  tnRailFrame(v, L, W);
  v.box(1, 1, 5, L - 1, W - 1, 6, TN_RAIL_TIMBD);
  for (let k = 0; k < 9; k++) {
    const y = 2 + (k % 4) * 4, z = 6 + ((k / 4) | 0) * 4, c = tnRailPick([0x9a6238, 0x8c5730, 0xa66c40], k, 5);
    if (y + 4 > W - 1) continue;
    v.box(3, y, z, L - 3, y + 4, z + 4, (x, yy, zz) => x === 3 || x === L - 4 ? 0xd8b080 : (yy === y || zz === z) ? shadeCol(c, 0.85) : c);
  }
  for (const x of [12, 34]) v.box(x, 1, 5, x + 1, W - 1, 15, (x2, y, z) => y === 1 || y === W - 2 || z === 14 ? 0x56627a : -1);
  return v.snow(0.75, 51);
});
// a telegraph pole beside the line: a tarred pole on a hazard foot, two cross arms with white insulators, snow on
// the arms. 14 x 6 x 40
def('tn_rail_pole', { N: 16, col: 2 }, () => {
  const v = new Vox(14, 6, 40);
  v.box(5, 1, 0, 9, 5, 3, (x, y, z) => tnRailHaz(x + y, z));
  v.box(6, 2, 3, 8, 4, 38, (x, y, z) => hashf(0, 0, z >> 2) < 0.3 ? 0x3a2a20 : 0x4a3424);
  for (const z of [31, 35]) { v.box(0, 2, z, 14, 4, z + 1, 0x5a3e2a); for (const x of [0, 3, 10, 13]) v.set(x, 2, z + 1, 0xf4ecd8); for (let x = 0; x < 14; x++) if (hashf(x, z, 3) < 0.6) v.set(x, 3, z + 1, TN.snow, 3); }
  v.set(6, 2, 38, TN.snow, 3); v.set(7, 3, 38, TN.snow, 3);
  return v;
});
// tall dark spruce, the forest walls of the cut: narrow, many tiers, dark blue-green, a little snow
for (let i = 0; i < 3; i++) def('tn_rail_spruce' + i, { N: 16, col: 3, grain: 0.05 }, () => vConifer({ r: 7 + i, h: 46 + i * 7, th: 4, tiers: 8 + i, c: TN_RAIL_SPRUCE, seed: 310 + i, snow: 0.42, trunk: 0x3a2a20 }));
// invisible colliders
for (const r of [8, 10, 12, 14]) def('tn_rail_peg' + r, { N: 1, col: r, outline: false, shadow: false }, () => new Vox(1, 1, 1));
LIGHT_SRC.tn_rail_boom = { c: '#ff5040', dz: 28, sz: 0.6, a: 0.6 };
LIGHT_SRC.tn_rail_halt = { c: '#ffd27a', dz: 17, sz: 0.8, a: 0.6 };
LIGHT_SRC.tn_rail_platform = { c: '#ffd27a', dz: 24, sz: 0.45, a: 0.5 };
LIGHT_SRC.tn_rail_loco = { c: '#fff2b0', dz: 16, sz: 0.6, a: 0.5 };
LIGHT_SRC.tn_rail_wheel = { c: '#ffd27a', dz: 13, sz: 0.7, a: 0.6 };

// ---------- the line ----------
// the main line's centre: lat at ds, a smooth curve (cubic Hermite) through control points
const TN_RAIL_MAIN = [[-200, 300], [0, 210], [150, 130], [320, 84], [520, 74], [760, 84], [960, 86], [1150, 76], [1260, 60],
  [1420, 18], [1600, -50], [1780, -90], [1900, -97], [2450, -97], [3050, -97], [3250, -104], [3420, -128], [3560, -190], [3700, -290], [3900, -420]];
const TN_RAIL_SIDING = [[1880, -95], [1950, -70], [2020, -42], [2060, -34], [2420, -34]];
function tnRailCurve(P, ds) {
  if (ds <= P[0][0]) return P[0][1];
  let j = 0; while (j < P.length - 2 && P[j + 1][0] < ds) j++;
  const [d0, l0] = P[j], [d1, l1] = P[j + 1], h = d1 - d0, u = clamp((ds - d0) / h, 0, 1);
  const m = (k) => k <= 0 ? (P[1][1] - P[0][1]) / (P[1][0] - P[0][0]) : k >= P.length - 1 ? (P[k][1] - P[k - 1][1]) / (P[k][0] - P[k - 1][0]) : (P[k + 1][1] - P[k - 1][1]) / (P[k + 1][0] - P[k - 1][0]);
  const m0 = m(j) * h, m1 = m(j + 1) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * l0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * l1 + (u3 - u2) * m1;
}
const tnRailLat = (ds) => tnRailCurve(TN_RAIL_MAIN, ds);
// the main line's rail-top height above the snow: 4 on the ground, up onto the trestle and over the river at 26
const TN_RAIL_TR = [2470, 2690, 2990, 3170]; // climb from, at the top, start down, down
function tnRailH(ds) {
  const [a, b, c, d] = TN_RAIL_TR, ss = (u) => u * u * (3 - 2 * u);
  if (ds <= a || ds >= d) return 4;
  if (ds < b) return 4 + 22 * ss((ds - a) / (b - a));
  if (ds <= c) return 26;
  return 4 + 22 * ss((d - ds) / (d - c));
}
// the river: a ravine across the whole run, its upper edge at ds TN_RAIL_RIV + skew*lat
const TN_RAIL_RIV = 2800, TN_RAIL_RW = 95, TN_RAIL_SK = -0.2;

townPiece({
  id: 'rail', name: 'Railway and Salmon River', rule: 'commit', len: 3800, w: 320, tod: 'day',
  what: 'Grind the twin rails of a single-track railway down a dark forest cut, past a halt, a live level crossing and snowed-in wagons, then commit: grind the trestle over the frozen salmon river or hit a kicker and jump it.',
  build() {
    const objs = [], ev = [], solids = [];
    const put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
    const peg = (ds, lat, r, bot) => { put('tn_rail_peg' + r, ds, lat, 0); if (bot !== false) solids.push({ ds, lat, r: r + 2 }); };

    // ---- the track, laid along its curve every 12 of arc; on the trestle as an open deck on bents, over the river
    // as truss spans. lat fn, ds range, height fn
    const lay = (latF, d0, d1, hF) => {
      let d = d0, lastBent = -99;
      while (d < d1) {
        const l = latF(d), sl = (latF(d + 1) - latF(d - 1)) / 2, cs = 1 / Math.hypot(1, sl), step = 12 * cs;
        const dm = d + step / 2, lm = latF(dm), rot = Math.atan(sl), h = hF ? hF(dm) : 4;
        const riv = TN_RAIL_RIV + TN_RAIL_SK * lm, over = dm > riv - 8 && dm < riv + TN_RAIL_RW + 8;
        if (over) { /* the truss spans are laid separately */ }
        else if (h > 5) {
          put('tn_rail_deck', dm, lm, rot, { fl: OB_NOCOL, oz0: Math.round(h - 4) });
          if (dm - lastBent >= 24 && h >= 9) {
            const bh = clamp(Math.round((h - 4) / 2) * 2, 6, 24);
            put('tn_rail_bent' + bh, dm, lm, rot, { fl: OB_NOCOL }); lastBent = dm;
            // the bent's posts are solid for anyone on the snow under the trestle (the rail rider is far above them)
            peg(dm, lm - 9, 8); peg(dm, lm + 9, 8);
          }
        } else put('tn_rail_track', dm, lm, rot, { low: true });
        void l; d += step;
      }
    };
    lay(tnRailLat, -200, 3900, tnRailH);
    // the truss over the river: two half spans, each anchored on its lip and reaching to the middle (hung h - 18)
    { const l = tnRailLat(TN_RAIL_RIV), r0 = TN_RAIL_RIV + TN_RAIL_SK * l - 8, r1 = r0 + TN_RAIL_RW + 16, mid = (r0 + r1) / 2;
      put('tn_rail_truss', r0 - (56 - (mid - r0)), l, 0, { fl: OB_NOCOL, oz0: 26 - 18 });
      put('tn_rail_truss', r1 + (56 - (r1 - mid)), l, Math.PI, { fl: OB_NOCOL, oz0: 26 - 18 });
      // heavy bents on the lips either side
      for (const d of [r0 - 4, r1 + 4]) put('tn_rail_bent24', d, tnRailLat(d), 0, { fl: OB_NOCOL }); }
    // the siding, branching off left of the run's middle
    lay((d) => tnRailCurve(TN_RAIL_SIDING, d), 1880, 2340, null);

    // ---- the rails: two per stretch, +-7 off the track's centre, lats sampled from the same curve
    // items: [left rail, right rail] rail items (R ~ suffix): the two rails of a stretch carry different ones, so a
    // rider hops across the gauge to pick a line (bars to hop on one, tokens on the other); never gaps, the track model
    // draws the steel unbroken
    const rails = (d0, d1, hF, items) => {
      const len = d1 - d0, n = Math.max(3, Math.round(len / 60) + 1);
      for (const sd of [-1, 1]) {
        const lats = [], hs = [], it = items && items[sd < 0 ? 0 : 1];
        for (let j = 0; j < n; j++) { const d = d0 + len * j / (n - 1); lats.push(Math.round(tnRailLat(d) + sd * TN_RAIL_GAUGE)); hs.push(Math.round(hF ? hF(d) : 4)); }
        ev.push([d0, `R${len}@${lats.join(',')}^${hs.join(',')}:track` + (it ? '~' + it : '')]);
      }
    };
    rails(300, 1212, null, ['tok220,tok260,tok760,tok800,run110:2', 'tok520,tok560,run110:2']); // down the right side, past the halt: flatcars roll down the line (48_movers.js), hop them
    rails(1288, 1852, null, ['bar260', 'tok240,tok280']);                         // across the run after the crossing
    rails(1876, 2440, null, ['tok260,tok300', 'bar300']);                         // down the left, past the siding
    rails(2460, 3180, tnRailH, ['bar120,tok360,tok400,tok440', 'tok160,tok200,bar560']); // up the trestle, over the river (tokens over the water), down again
    rails(3200, 3440, null);       // the last grind, curving out into the trees

    // ---- the door: signal at the cut's head, the line coming out of the trees on the right
    put('tn_rail_sem', 280, tnRailLat(280) + 24, 0);
    // ---- the halt (right): platform beside the track, shelter and lamps off the piste
    for (const d of [770, 830, 890, 950]) put('tn_rail_platform', d, tnRailLat(d) + 7 + 10 + 14, 0, { low: true });
    put('tn_rail_halt', 860, 186, Math.PI);
    put('tn_rail_sleepers', 700, 190, 0.2);
    // ---- the loop (left, opposite the halt): a stopped plough engine and a timber flat on a dead-end spur, solid
    put('tn_rail_flat', 640, -62, 0, { fl: OB_NOCOL }); for (let x = 622; x <= 658; x += 12) peg(x, -62, 10);
    put('tn_rail_loco', 700, -62, 0, { fl: OB_NOCOL }); for (let x = 674; x <= 728; x += 12) peg(x, -62, 10);
    put('tn_rail_stop', 736, -62, 0, { fl: OB_NOCOL });
    lay(() => -62, 540, 736, null);
    put('tn_rail_sleepers', 560, -95, 1.3); solids.push({ ds: 560, lat: -95, r: 16 });
    // ---- telegraph poles along the line, on the outside of the track, every 80 (solid)
    for (let d = 160; d < 3700; d += 80) {
      if (d > 2440 && d < 3200) continue; // the trestle and the river: none
      if (d > 1210 && d < 1800) continue; // the crossing and the crossover: the line is in the middle of the run
      if (d > 740 && d < 980) continue; // the platform's own lamps
      const l = tnRailLat(d), sd = d < 1300 ? 1 : -1, pl = l + sd * 24;
      put('tn_rail_pole', d, pl, Math.atan((tnRailLat(d + 1) - tnRailLat(d - 1)) / 2));
      if (Math.abs(pl) < 150) solids.push({ ds: d, lat: pl, r: 5 });
    }
    // ---- the level crossing: a branch line across the run with a live train, our booms raised at its edges
    ev.push([1250, 'Pxing']);
    put('tn_rail_boom', 1226, -152, 0); put('tn_rail_boom', 1274, 152, Math.PI);
    put('tn_rail_sem', 1150, tnRailLat(1150) + 24, 0);
    // ---- the siding: a loading ramp up onto a string of snowed-in wagons, a buffer stop against the last one
    const SL = -34, cars = [['tn_rail_box_a', 2088, 56], ['tn_rail_box_b', 2150, 56], ['tn_rail_ore', 2204, 36], ['tn_rail_ore', 2246, 36], ['tn_rail_box_c', 2300, 56]];
    put('tn_rail_ramp', 2028, SL, 0, { fl: OB_NOCOL });
    ev.push([1998, `R58@${SL}^3,8,14,21:track`]);
    for (const [m, d, L] of cars) {
      put(m, d, SL, 0, { fl: OB_NOCOL });
      for (let x = d - L / 2 + 6; x <= d + L / 2 - 6; x += 12) peg(x, SL, 10);
      const box = L > 40, h = box ? 22 : 16;
      ev.push([Math.round(d - L / 2 + 2), `R${L - 4}@${SL}^${h},${h}:track`]);
    }
    put('tn_rail_stop', 2333, SL, 0, { fl: OB_NOCOL });
    // the yard on the right: sleeper stacks (solid), a small timber kicker between them
    for (const [d, l, r] of [[2060, 70, 0.1], [2250, 104, -0.3], [2380, 40, 0.6]]) { put('tn_rail_sleepers', d, l, r); solids.push({ ds: d, lat: l, r: 16 }); }
    ev.push([2140, 'K1w@60']);
    // the water tower on the left, its spout over the main line
    put('tn_rail_tower', 2220, -138, Math.PI / 2 * 0 + 0, { fl: OB_NOCOL | OB_OVER }); peg(2220, -170, 14, false);
    put('tn_rail_sem', 2440, tnRailLat(2440) - 24, 0);

    // ---- the commit: the ravine, two kickers, the trestle (laid above)
    ev.push([TN_RAIL_RIV, `Y${TN_RAIL_RW}:70/${TN_RAIL_SK}`]);
    ev.push([2722, 'K2@14'], [2706, 'K2@98']);
    // the banks: fish wheels reaching over the river's edge, salmon racks, fish boxes
    put('tn_rail_wheel', 2740 + 10, 168, -Math.PI / 2 + 0.2);
    put('tn_rail_wheel', 2930, -176, Math.PI / 2 + 0.2);
    for (const [d, l, r] of [[2700, 190, 0.1], [2660, -175, -0.15], [2960, 186, 0.05], [3030, -190, 0.2], [3090, 200, -0.1], [3180, 186, 0.1]]) put('tn_rail_rack', d, l, Math.PI / 2 + r);
    put('tn_rail_rack', 3260, 112, 0.15); solids.push({ ds: 3260, lat: 112, r: 22 }); peg(3260, 100, 8, false); peg(3260, 124, 8, false);
    put('tn_rail_sem', 3200, tnRailLat(3200) + 26, Math.PI);
    put('tn_rail_sem', 3470, tnRailLat(3470) + 26, Math.PI);

    ev.push([0, 'w320'], [90, 'w230'], [600, 'w300'], [1040, 'w240'], [1680, 'w270'], [2600, 'w280'], [3300, 'w300'], [3560, 'w320']);
    // the forest walls: dark spruce rows close to the piste, kept off the halt, the water tower and the fish wheels
    const forest = ['tn_rail_spruce0', 'tn_rail_spruce1', 'tn_rail_spruce2', 'tn_rail_spruce1', 'snowspruce2'];
    const edge = [];
    for (const [sd, spans] of [[-1, [[0, 2150], [2300, 2620], [3000, 3800]]], [1, [[0, 760], [990, 2620], [3000, 3800]]]])
      for (const [a, b] of spans) edge.push({ m: forest, d0: 8, rows: 4, rowGap: 15, gap: 14, skip: 0.12, jit: 8, sides: [sd], ds0: a, ds1: b });
    // the river's banks are open, a few spruce back from the lip
    edge.push({ m: forest, d0: 40, rows: 2, rowGap: 20, gap: 26, skip: 0.4, ds0: 2620, ds1: 3000 });
    const room = {
      col: '#dfe6f0', tint: 0.35, pat: 'cord', offTint: 0.55, amb: '#8a90b8', clear: true, objs, edge,
      paint(ds, lat, cs) {
        // the forest floor beside the cut in deep shade, a soot-grey band along the main line where the ploughs throw
        // the ballast dust, darker on the trestle's shadow side
        const hw = 160;
        void hw;
        const dl = Math.abs(lat - tnRailLat(ds));
        if (dl < 24 && dl > 14 && tnRailH(ds) < 6) { const k = 0.93 + 0.04 * hashf(Math.floor(ds / 3), Math.floor(lat / 3), 6); cs[0] *= k; cs[1] *= k; cs[2] *= k + 0.02; }
        if (tnRailH(ds) > 8 && lat > tnRailLat(ds) + 10 && lat < tnRailLat(ds) + 10 + tnRailH(ds) * 0.8) { cs[0] *= 0.86; cs[1] *= 0.88; cs[2] *= 0.94; }
      },
      cliffPrep(C, s0) {
        for (const q of C.F.rail) if (q.mat === 'track') { q.bar = false; q.mat = 'metal'; } // the track models draw the steel
        if (!C.F.botSolid) { // as 51_bots.js seeds it, so props elsewhere on the course keep theirs
          C.F.botSolid = [];
          for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
          for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); }
        }
        for (const q of solids) C.F.botSolid.push({ s: s0 + q.ds, lat: q.lat, r: q.r });
      },
    };
    return { room, ev: ev.map(([d, t]) => [Math.round(d / STEP) * STEP, t]) };
  },
});
