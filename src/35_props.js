// ==== 35_props.js ====
// Setpiece props: big built scenery that gives a stretch of run a theme and something to read
// from above. Only the footprint and the z slices show in a sprite stack, so tall props carry a
// colour band per few slices and a silhouette that reads from straight overhead.
//
// PROPS[key] = {
//   name, what, role: [...tags], size: [x, y, z] of the main piece, token,
//   pieces(o)  -> [{ m: model, ds, dl, rot, col, sort }] placed relative to the anchor:
//                 ds along the run, dl sideways (+ = right, like lat), rot added to the run heading.
//                 col: circle radius for collisions (0 = none). sort: 'low' (rider draws over it,
//                 like kickers and rails), 'up' (ordinary upright scenery)
//                 optional fx: { kind, dx, dz } a particle emitter dx ahead along the piece's heading,
//                 dz up (W.emit, stepEmitters in 60_render)
//   rails(o)   -> [{ ds, len, lats, hs, mat, bar }] rail splines for bakeRail: start ds from the
//                 anchor, lats relative to the anchor lat, hs bar-top heights spread evenly along.
//                 bar: false when the prop's own model already draws the bar
//   opts       default options for pieces / rails
// }
// Model x runs along the run when rot = 0, y across it, z up. Models are built through def() so
// getModel() caches them; nothing here places anything on a course.

// colour by height: bands = [[zTopExclusive, colour], ...], last entry covers the rest
function prBand(z, bands) { for (const b of bands) if (z < b[0]) return b[1]; return bands[bands.length - 1][1]; }
// horizontal cylinder along x, radius r(t) with t = 0..1 along it
function prLogX(v, x0, x1, cy, cz, r, c) {
  for (let x = x0; x < x1; x++) {
    const rr = typeof r === 'function' ? r((x - x0) / Math.max(1, x1 - x0 - 1)) : r;
    for (let z = Math.floor(cz - rr); z <= Math.ceil(cz + rr); z++)
      for (let y = Math.floor(cy - rr); y <= Math.ceil(cy + rr); y++) {
        const dy = y + 0.5 - cy, dz = z + 0.5 - cz;
        if (dy * dy + dz * dz <= rr * rr) v.set(x, y, z, c);
      }
  }
  return v;
}
const PR_STEEL = 0x3a4250, PR_STEEL2 = 0x5a6474, PR_WOOD = 0x9a6a3c, PR_WOOD2 = 0xb58450, PR_WOODD = 0x6a4a2c;
const PR_CONC = 0xaab2bc, PR_CONC2 = 0x8e96a0, PR_ICE = 0x9fdcf0;

// ----- Sparkline pylon: lattice power mast, crossarm across the run, cable seats on the tips -----
// Cables run along the run at dl = +-16, bar top 20 at the tower. 11 x 35 x 31.
function vPylon() {
  const v = new Vox(11, 35, 31), cx = 5, cy = 17;
  const leg = z => z < 11 ? (z % 4 === 0 ? PR_STEEL2 : PR_STEEL) : ((z >> 1) % 2 ? 0xff7a1a : 0xf4f8fc);
  const lp = (z, sx, sy) => { const h = lerp(4.5, 1.5, Math.min(1, z / 17)); return [Math.round(cx + sx * h), Math.round(cy + sy * h)]; };
  const L = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let z = 0; z < 18; z++) for (const [sx, sy] of L) { const [x, y] = lp(z, sx, sy); v.set(x, y, z, leg(z)); }
  // rings every 6 and X bracing on each face between them
  for (let z = 0; z < 18; z += 6) for (let k = 0; k < 4; k++) {
    const a = L[k], b = L[(k + 1) % 4], z1 = Math.min(17, z + 6);
    const [ax, ay] = lp(z, a[0], a[1]), [bx, by] = lp(z, b[0], b[1]), [ax1, ay1] = lp(z1, a[0], a[1]), [bx1, by1] = lp(z1, b[0], b[1]);
    v.line(ax, ay, z, bx, by, z, PR_STEEL2); v.line(ax, ay, z, bx1, by1, z1, PR_STEEL); v.line(bx, by, z, ax1, ay1, z1, PR_STEEL);
  }
  // crossarm, cable seats, peak and beacon
  v.box(cx - 1, 1, 17, cx + 2, 34, 19, (x, y, z) => z === 18 && y % 4 === 0 ? PR_STEEL2 : PR_STEEL);
  v.box(cx - 1, 0, 19, cx + 2, 3, 20, 0xffd23f); v.box(cx - 1, 32, 19, cx + 2, 35, 20, 0xffd23f);
  v.cyl(cx + 0.5, cy + 0.5, 19, 28, t => lerp(1.6, 0.7, t), (x, y, z) => (z >> 1) % 2 ? 0xff7a1a : 0xf4f8fc);
  v.box(cx, cy, 28, cx + 1, cy + 1, 31, 0xff3d7f, 2);
  return v.snow(0.4, 3);
}
def('prop_pylon', { N: 32, col: [5, 5], outline: 'soft' }, () => vPylon());

// ----- Larchrun flume: wooden water trough on trestles; ice in the trough, grind the lip -----
// One piece is 48 long, its lip (bar top) rising from h0 to h1. 48 x 9 x (h+3).
function vFlume(h0, h1) {
  const len = 48, v = new Vox(len, 9, Math.max(h0, h1) + 2);
  const plank = (x, y, z) => (z % 2 ? PR_WOOD : PR_WOOD2);
  for (let x = 0; x < len; x++) {
    const h = Math.round(lerp(h0, h1, (x + 0.5) / len)), f = Math.max(0, h - 3);
    v.box(x, 0, f, x + 1, 9, f + 1, PR_WOODD);                      // floor
    v.box(x, 0, f, x + 1, 1, h + 1, plank); v.box(x, 8, f, x + 1, 9, h + 1, plank); // walls up to the lip
    v.set(x, 0, h, PR_WOOD2); v.set(x, 8, h, PR_WOOD2);
    if (h - 2 > f) v.box(x, 1, f + 1, x + 1, 8, f + 2, (xx, y) => (xx + y * 3) % 11 === 0 ? 0xf4f8fc : PR_ICE);
    if (x % 12 === 6 && f > 0) { // trestle bent: two legs and a cross brace
      v.box(x, 0, 0, x + 1, 1, f, PR_WOODD); v.box(x, 8, 0, x + 1, 9, f, PR_WOODD);
      v.line(x, 0, 0, x, 8, f - 1, PR_WOODD);
    }
  }
  return v.snow(0.35, 5);
}
def('prop_flume_ramp', { N: 32, outline: 'soft' }, () => vFlume(3, 11));
def('prop_flume', { N: 32, outline: 'soft' }, () => vFlume(11, 11));

// ----- Snowgun main: low snowmaking pipe on saddles, ice-cyan collars, ride-on -----
// 60 x 5 x 5, bar top 4
function vSnowpipe() {
  const v = new Vox(60, 5, 5);
  for (let x = 0; x < 60; x += 15) v.box(x + 6, 0, 0, x + 9, 5, 2, PR_STEEL);
  prLogX(v, 0, 60, 2.5, 3, 1.6, (x, y, z) => x % 10 < 2 ? 0x4fd8ff : z === 4 ? 0xf4f8fc : 0xd2dbe6);
  v.box(0, 1, 0, 2, 4, 5, 0xffd23f); // hydrant cap at the uphill end
  return v;
}
def('prop_snowpipe', { N: 32, outline: 'soft' }, () => vSnowpipe());
// the fan gun at the end of the main: tangerine barrel on a short braced tower, lemon work light. 12 x 9 x 13
function vSnowgun() {
  const v = new Vox(12, 9, 13);
  v.box(1, 1, 0, 8, 8, 1, PR_STEEL2);
  v.box(3, 3, 1, 6, 6, 7, (x, y, z) => z % 3 === 0 ? 0xffd23f : PR_STEEL);   // stubby tower
  v.line(1, 1, 1, 4, 4, 6, PR_STEEL); v.line(7, 7, 1, 5, 5, 6, PR_STEEL);     // braces
  prLogX(v, 2, 12, 4.5, 8.5, t => lerp(3.4, 2.4, t), (x, y, z) => x < 4 ? 0x1b1b20 : x === 11 ? 0x2a2a34 : (z > 10 ? 0xff8a2c : 0xff7a1a));
  v.box(4, 4, 12, 5, 5, 13, 0xffe14d, 2);
  return v;
}
def('prop_snowgun', { N: 32, col: 4, outline: 'soft' }, () => vSnowgun());
// feed hose from the end of the main across to the gun's base: an elbow, then a cyan-collared run
// along y. 4 x 12 x 4 (y runs from the pipe at 0 to the gun at 11)
function vSnowhose() {
  const v = new Vox(4, 12, 4);
  v.box(0, 0, 0, 4, 3, 4, 0xffd23f);                                        // elbow cap on the pipe end
  for (let y = 2; y < 12; y++) v.box(1, y, 0, 3, y + 1, 2, y % 4 === 0 ? 0x4fd8ff : 0x1b1b20);
  v.box(0, 10, 0, 4, 12, 3, PR_STEEL2);                                     // coupling at the gun
  return v;
}
def('prop_snowhose', { N: 32, outline: 'soft' }, () => vSnowhose());

// ----- Ranch rail: split-rail fence, two rails, grind the top one. 48 x 3 x 7, bar top 5 -----
function vFence() {
  const v = new Vox(48, 3, 7);
  for (let x = 0; x < 48; x += 16) v.box(x + 1, 0, 0, x + 3, 3, 7, (xx, y, z) => z === 6 ? 0xf4f8fc : PR_WOODD);
  v.box(0, 1, 2, 48, 2, 3, PR_WOOD); v.box(0, 1, 5, 48, 2, 6, (x) => x % 7 === 0 ? PR_WOOD : PR_WOOD2);
  return v.snow(0.5, 9);
}
def('prop_fence', { N: 32, outline: 'soft' }, () => vFence());

// ----- Deadfall: a fallen trunk with its root plate up, bar top 5 along it. 72 x 15 x 13 -----
function vDeadfall(len = 72) {
  const v = new Vox(len, 15, 13), e = len - 1;
  const bark = speck([[0x5a3c27, 5], [PR_WOODD, 3], [0x3e2a1c, 2]], 21);
  // root plate standing up at the uphill end: earth and rock in a disc across the run
  for (let x = 0; x < 4; x++) for (let z = 0; z < 13; z++) for (let y = 0; y < 15; y++) {
    const dy = y + 0.5 - 7.5, dz = z + 0.5 - 6.2, d = Math.hypot(dy, dz);
    if (d <= 6.4 - x * 0.4 + hashf(y, z, 4) * 1.2) v.set(x, y, z, hashf(x + y, z, 8) < 0.2 ? 0x808690 : d > 5 ? PR_WOODD : 0x4a3628);
  }
  prLogX(v, 3, e, 7.5, 3, t => lerp(3.1, 2.2, t), bark);
  v.box(e, 6, 1, len, 9, 5, 0xd9b27c); // pale cut end
  // snapped-off branch stubs every ~17 along the trunk, alternating sides
  for (let x = 22, k = 0; x < e - 12; x += 17, k++) { const up = k & 1; v.line(x, 7 + (up ? -1 : 1), 4, x + 3 + (k % 3), up ? 2 : 12, 6 + (k % 2), 0x5a3c27); }
  return v.snow(0.7, 12);
}
def('prop_deadfall', { N: 32, col: 0, outline: 'soft' }, () => vDeadfall());
def('prop_longlog', { N: 48, col: 0, outline: 'soft' }, () => vDeadfall(136)); // Mill Row's long trunks and jams (47_logyard.js)

// ----- Hollowmill: plank sawmill shed, red tin roof along the run, banded smokestack. 56 x 36 x 33 -----
function vSawmill(night) {
  const v = new Vox(56, 36, 33);
  const wall = (x, y, z) => z < 2 ? 0x3e2a1c : (z % 3 === 0 ? PR_WOODD : PR_WOOD);
  v.box(0, 2, 0, 56, 34, 12, wall);
  v.cut(2, 4, 0, 54, 32, 12);
  // windows along the long walls (lit at night), a wide log door at the uphill end
  for (let x = 6; x < 52; x += 10) for (const y of [2, 33]) v.box(x, y, 6, x + 4, y + 1, 9, night ? 0xffe14d : 0x2a2a34, night ? 2 : 1);
  v.cut(0, 12, 0, 2, 24, 9);
  v.box(0, 1, 12, 56, 35, 13, 0xffd23f); // eave trim
  // gable roof, ridge along x: red sheet with darker seams, snow cap on the ridge
  for (let z = 13; z < 30; z++) {
    const k = z - 13, y0 = k, y1 = 36 - k; if (y1 - y0 < 2) break;
    // solid, so the eave trim below never shows through between the slopes
    v.box(0, y0, z, 56, y1, z + 1, (x, y) => x === 0 || x === 55 ? PR_WOOD : x % 6 === 0 ? 0x7a2420 : 0xa8342c);
  }
  v.box(0, 16, 29, 56, 20, 31, 0xf4f8fc);
  // smokestack on the downhill corner, tangerine and dark bands
  v.cyl(48, 8, 13, 33, 2.4, (x, y, z) => (z >> 2) % 2 ? 0xff7a1a : 0x1b1b20);
  return v.snow(0.25, 14);
}
def('prop_sawmill', { N: 48, col: [28, 17], outline: 'soft', night: true }, n => vSawmill(n));
// stacked logs with pale cut ends toward the run. 30 x 14 x 9
function vLogpile() {
  const v = new Vox(30, 14, 9);
  const rows = [[2.5, 2], [5.5, 2], [8.5, 2], [11.5, 2], [4, 4.6], [7, 4.6], [10, 4.6], [5.5, 7.2], [8.5, 7.2]];
  for (const [y, z] of rows) prLogX(v, 0, 30, y, z, 1.6, (x) => x === 0 || x === 29 ? 0xd9b27c : x % 5 === 0 ? 0x5a3c27 : PR_WOODD);
  return v.snow(0.6, 16);
}
def('prop_logpile', { N: 32, col: 9, outline: 'soft' }, () => vLogpile());

// ----- Meltwater tank: water tower on braced legs, pink-banded tank, violet cone. 26 x 26 x 41 -----
function vWaterTank() {
  const v = new Vox(26, 26, 41), c = 13;
  for (const [x, y] of [[4, 4], [21, 4], [21, 21], [4, 21]]) v.box(x, y, 0, x + 2, y + 2, 20, (xx, yy, z) => z % 5 === 0 ? PR_STEEL2 : PR_STEEL);
  for (const z of [6, 13]) { v.line(5, 5, z, 22, 5, z, PR_STEEL2); v.line(22, 5, z, 22, 22, z, PR_STEEL2); v.line(22, 22, z, 5, 22, z, PR_STEEL2); v.line(5, 22, z, 5, 5, z, PR_STEEL2); }
  v.cyl(c, c, 20, 34, 11.5, (x, y, z) => z === 20 ? PR_STEEL : z >= 26 && z < 29 ? 0xff3d7f : (Math.round(Math.atan2(y - c, x - c) * 6) % 2 ? 0xd2dbe6 : 0xbcc6d2));
  v.cyl(c, c, 34, 40, t => lerp(12, 1.5, t), (x, y, z) => z === 34 ? 0x4a2fa8 : 0x6b3df0);
  v.box(c - 1, c - 1, 40, c + 1, c + 1, 41, 0xffd23f, 2);
  return v.snow(0.35, 18);
}
def('prop_watertank', { N: 32, col: 12, outline: 'soft' }, () => vWaterTank());

// ----- Coldwater weir: a forced gate. Concrete crest blocks with the reservoir frozen behind them
// and the overflow frozen down their downhill face; the only way through is the iced spillway.
// wall block 20 x 10 x 16 (x across the run when placed, y = 0 the downhill face), pool 20 x 28 x 1,
// apron 16 x 48 x 2
function vWeirWall() {
  const v = new Vox(20, 10, 16);
  v.box(0, 2, 0, 20, 10, 13, (x, y, z) => z % 4 === 0 ? PR_CONC2 : PR_CONC);
  // the overflow, frozen mid-fall: an ice sheet over the crest and down the face, bulging at the foot
  for (let x = 0; x < 20; x++) {
    const streak = hashf(x, 0, 31) < 0.35;
    for (let z = 0; z < 14; z++) {
      const t = z < 3 ? 2 : 1;                                       // thicker at the foot
      v.box(x, 2 - t, z, x + 1, 2, z + 1, streak ? PR_WHITE : (z + x) % 5 === 0 ? 0xc8ecf8 : PR_ICE);
    }
    if (hashf(x, 1, 33) < 0.5) v.set(x, 0, 0, PR_WHITE);           // foam frozen at the base
  }
  v.box(0, 1, 13, 20, 10, 14, (x, y) => y < 4 ? 0xc8ecf8 : PR_ICE);  // crest under a skin of ice
  v.box(0, 6, 14, 20, 10, 15, (x) => ((x >> 1) & 1) ? 0xff7a1a : 0x1b1b20); // hazard lip, uphill edge
  for (let x = 1; x < 20; x += 6) v.box(x, 8, 15, x + 1, 9, 16, 0xffd23f);  // railing posts
  return v;
}
def('prop_weirwall', { N: 32, col: 10, outline: 'soft' }, () => vWeirWall());
// the reservoir held back behind a block: flat ice with wind ripples and a snow rim. 20 x 28 x 1
function vWeirPool() {
  const v = new Vox(20, 28, 1);
  v.box(0, 0, 0, 20, 28, 1, (x, y) => y > 25 ? 0xdfeaf6 : ((x * 2 + y * 3) % 13 === 0 ? 0xc8ecf8 : hashf(x >> 2, y >> 1, 5) < 0.3 ? 0x7ec4e0 : PR_ICE), 3);
  return v;
}
def('prop_weirpool', { N: 16, col: 0, outline: false, shadow: false }, () => vWeirPool());
// the spillway: ice with lemon chevrons pointing downhill (+x), concrete sills each side
function vWeirApron() {
  const v = new Vox(16, 48, 2);
  v.box(0, 0, 0, 16, 48, 1, (x, y) => {
    if (y < 2 || y > 45) return PR_CONC2;
    const k = (x + 64 - Math.abs(y + 0.5 - 24) / 2) % 8;
    return Math.abs(y + 0.5 - 24) < 14 && k < 2 ? 0xffd23f : (x + y) % 9 === 0 ? 0xf4f8fc : PR_ICE;
  }, 3);
  v.box(0, 0, 1, 16, 2, 2, PR_CONC); v.box(0, 46, 1, 16, 48, 2, PR_CONC);
  return v;
}
def('prop_weirapron', { N: 16, col: 0, outline: false, shadow: false }, () => vWeirApron());

// ----- Chairline tower: lift mast with crossarm, sheave trains and one empty chair. 9 x 31 x 40 -----
function vLiftTower() {
  const v = new Vox(9, 31, 40), cx = 4.5, cy = 15.5;
  v.box(1, 12, 0, 8, 19, 2, PR_CONC);
  v.cyl(cx, cy, 2, 36, 1.8, (x, y, z) => (z & 7) < 2 ? 0xffd23f : (z & 7) === 4 ? PR_STEEL2 : PR_STEEL);
  v.box(3, 1, 36, 6, 30, 38, PR_STEEL);
  v.box(2, 0, 34, 7, 4, 36, 0x1b1b20); v.box(2, 27, 34, 7, 31, 36, 0x1b1b20);
  v.box(4, 1, 38, 5, 2, 40, 0x4fd8ff, 2); v.box(4, 29, 38, 5, 30, 40, 0x4fd8ff, 2);
  // chair hanging off the right-hand line
  v.line(4, 28, 33, 4, 28, 26, PR_STEEL);
  v.box(1, 25, 23, 8, 31, 25, 0x6b3df0); v.box(7, 25, 25, 8, 31, 29, 0x6b3df0);
  return v.snow(0.3, 22);
}
def('prop_lifttower', { N: 32, col: 3, outline: 'soft' }, () => vLiftTower());

// ----- Groomer: snowcat with dark tracks, tangerine body, white cab roof and lemon beacon. 32 x 20 x 15 -----
function vSnowcat() {
  const v = new Vox(32, 20, 15);
  for (const y0 of [0, 15]) v.box(4, y0, 0, 28, y0 + 5, 5, (x, y, z) => z === 4 && x % 3 === 0 ? 0x4a4a55 : 0x1b1b20);
  v.box(6, 3, 4, 26, 17, 10, (x, y, z) => z === 9 ? 0xff8a2c : 0xff7a1a);
  v.box(12, 4, 10, 23, 16, 14, (x, y, z) => (y === 4 || y === 15 || x === 22) && z < 13 ? 0x2a3a50 : 0xff7a1a);
  v.box(12, 4, 14, 23, 16, 15, 0xf4f8fc);
  v.box(17, 9, 14, 19, 11, 15, 0xffe14d, 2);
  v.box(0, 1, 0, 3, 19, 6, (x, y, z) => z === 5 ? 0xf4f8fc : 0xd2dbe6); // blade
  v.box(3, 8, 2, 6, 12, 4, PR_STEEL);
  v.box(28, 2, 1, 32, 18, 4, PR_STEEL);                                // tiller
  return v;
}
def('prop_snowcat', { N: 48, col: [16, 10], outline: 'soft' }, () => vSnowcat());

// ----- Ridgefin: a thin leaning slab of banded rock, long axis along the run. 30 x 12 x 30 -----
function vRidgefin(seed) {
  const v = new Vox(30, 12, 30), grit = speck([[0, 6], [1, 2], [2, 1]], seed);
  const strata = [[4, 0x6a7078], [9, 0x808690], [11, 0x8c7f78], [17, 0x9aa0aa], [20, 0x808690], [24, 0x6a7078], [99, 0x9aa0aa]];
  for (let z = 0; z < 30; z++) {
    const t = z / 29, ly = 14 * (1 - Math.pow(t, 1.6)) + 1.5, lx = 4.6 * (1 - t * 0.75) + 0.6;
    const cx = 15 + z * 0.12, cy = 6 + z * 0.08;
    for (let y = 0; y < 12; y++) for (let x = 0; x < 30; x++) {
      const dx = (x + 0.5 - cx) / ly, dy = (y + 0.5 - cy) / lx, w = hashf(x, z, seed) * 0.18;
      if (dx * dx + dy * dy <= 1 - w) v.set(x, y, z, (xx, yy, zz) => shadeCol(prBand(zz, strata), 1 - grit(xx, yy, zz) * 0.06));
    }
  }
  return v.snow(0.65, seed + 1);
}
def('prop_ridgefin', { N: 32, col: 11, outline: 'soft' }, () => vRidgefin(31));
def('prop_ridgefin2', { N: 32, col: 11, outline: 'soft' }, () => vRidgefin(57));

// ----- Bleacher block: stepped grandstand, seat rows in four colours, a crowd dotted over them -----
// rows rise away from the run (y up = back). 60 x 28 x 24
function vBleachers() {
  const v = new Vox(60, 28, 24), seats = [0xff3d7f, 0x4fd8ff, 0xffd23f, 0x6b3df0];
  const crowd = speck([[0x1b1b20, 3], [0xf4f8fc, 2], [0xff7a1a, 2], [0x4fd8ff, 1], [0xff3d7f, 1]], 41);
  for (let r = 0; r < 7; r++) {
    const y0 = r * 4, zt = r * 3 + 3;
    v.box(0, y0, 0, 60, y0 + 4, zt, (x, y, z) => z === zt - 1 && y < y0 + 2 && x > 1 && x < 58 ? seats[r % 4] : PR_CONC2);
    for (let x = 2; x < 58; x++) if (hashf(x, r, 43) < 0.4) v.set(x, y0 + 1, zt, crowd);
  }
  v.box(0, 27, 0, 60, 28, 24, (x, y, z) => z >= 22 ? 0xffd23f : z >= 18 ? 0xff3d7f : 0x2a2a34);
  // end walls stepped one row above the seats, so the stand reads as tiers and not a box
  for (const x of [0, 59]) for (let y = 0; y < 27; y++) v.box(x, y, 0, x + 1, y + 1, ((y >> 2) * 3) + 5, 0x2a2a34);
  return v;
}
def('prop_bleachers', { N: 48, col: [30, 14], outline: 'soft' }, () => vBleachers());

// ----- registry -----
const prM = (name, night) => getModel(name, night);
const prSide = o => (o && o.side) || 1;
const PROPS = {
  pylonline: {
    name: 'Sparkline', what: 'three lattice pylons with two cables strung down the run at dl -16 and +16, anchored to the snow at both ends',
    role: ['grindable', 'landmark', 'air'], size: [11, 35, 31], token: 'Ppylon[@lat][:spans]',
    opts: { spans: 2 },
    pieces(o) {
      const n = ((o && o.spans) || 2) + 1, out = [];
      for (let k = 0; k < n; k++) out.push({ m: prM('prop_pylon'), ds: 80 + k * 160, dl: 0, rot: 0, col: 6, sort: 'up' });
      return out;
    },
    // anchor stake at z 2 (ride-on), up to the seat at 20, sag to 10 mid-span, down to a stake
    rails(o) {
      const spans = (o && o.spans) || 2, hs = [2];
      for (let k = 0; k < spans; k++) hs.push(20, 10);
      hs.push(20, 2);
      const len = 160 * (spans + 1);
      return [-16, 16].map(l => ({ ds: 0, len, lats: [l], hs, mat: 'metal', bar: true }));
    },
  },
  flume: {
    name: 'Larchrun flume', what: 'a wooden water trough on trestles, iced inside, rising from the snow to lip height 11',
    role: ['grindable', 'landmark'], size: [48, 9, 13], token: 'Pflume[@lat][:pieces]',
    opts: { n: 3 },
    pieces(o) {
      const n = (o && o.n) || 3, out = [{ m: prM('prop_flume_ramp'), ds: 24, dl: 0, rot: 0, col: 0, sort: 'low' }];
      for (let k = 1; k < n; k++) out.push({ m: prM('prop_flume'), ds: 24 + 48 * k, dl: 0, rot: 0, col: 0, sort: 'low' });
      return out;
    },
    rails(o) {
      const n = (o && o.n) || 3, hs = [3];
      for (let k = 0; k < n; k++) hs.push(11);
      return [{ ds: 0, len: 48 * n, lats: [4], hs, mat: 'wood', bar: false }];
    },
  },
  snowpipe: {
    name: 'Snowgun main', what: 'a low snowmaking pipe on saddles with a fan gun at the downhill end',
    role: ['grindable'], size: [60, 5, 5], token: 'Ppipe[@lat][:pieces]',
    opts: { n: 2 },
    pieces(o) {
      const n = (o && o.n) || 2, out = [];
      for (let k = 0; k < n; k++) out.push({ m: prM('prop_snowpipe'), ds: 30 + 60 * k, dl: 0, rot: 0, col: 0, sort: 'low' });
      out.push({ m: prM('prop_snowhose'), ds: 60 * n + 2, dl: 5, rot: 0, col: 0, sort: 'low' });
      // fx: the gun blows a snow plume from the barrel tip (6 ahead of the piece, 9 up), see stepEmitters
      out.push({ m: prM('prop_snowgun'), ds: 60 * n + 8, dl: 10, rot: 0, col: 4, sort: 'up', fx: { kind: 'snow', dx: 6, dz: 9 } });
      return out;
    },
    rails(o) { const n = (o && o.n) || 2; return [{ ds: 0, len: 60 * n, lats: [0], hs: [4, 4], mat: 'metal', bar: false }]; },
  },
  fence: {
    name: 'Ranch rail', what: 'split-rail fence along the run, grind the top rail',
    role: ['grindable', 'landmark'], size: [48, 3, 7], token: 'Pfence[@lat][:pieces]',
    opts: { n: 3 },
    pieces(o) {
      const n = (o && o.n) || 3, out = [];
      for (let k = 0; k < n; k++) out.push({ m: prM('prop_fence'), ds: 24 + 48 * k, dl: 0, rot: 0, col: 0, sort: 'low' });
      return out;
    },
    rails(o) { const n = (o && o.n) || 3; return [{ ds: 0, len: 48 * n, lats: [0], hs: [5, 5], mat: 'wood', bar: false }]; },
  },
  deadfall: {
    name: 'Deadfall', what: 'a fallen trunk lying down the run, root plate uphill, ride the top',
    role: ['grindable', 'obstacle'], size: [72, 15, 13], token: 'Plog[@lat]',
    pieces() { return [{ m: prM('prop_deadfall'), ds: 36, dl: 0, rot: 0, col: 0, sort: 'low' }, ]; },
    rails() { return [{ ds: 6, len: 64, lats: [0], hs: [5, 5], mat: 'wood', bar: false }]; },
  },
  sawmill: {
    name: 'Hollowmill', what: 'plank sawmill shed beside the run with log piles and a log conveyor sloping down along its inner wall',
    role: ['landmark', 'grindable'], size: [56, 36, 33], token: 'Pmill[@lat][:side]',
    opts: { side: 1 },
    pieces(o) {
      const sd = prSide(o);
      return [
        { m: prM('prop_sawmill', o && o.night), ds: 28, dl: sd * 28, rot: 0, col: 20, sort: 'up' },
        { m: prM('prop_logpile'), ds: -20, dl: sd * 30, rot: 0, col: 9, sort: 'up' },
        { m: prM('prop_logpile'), ds: 82, dl: sd * 30, rot: 0.15 * sd, col: 9, sort: 'up' },
      ];
    },
    // the conveyor starts at loft height 13 beside the shed's inner wall and reaches the snow 120
    // later: a long down-rail, boarded from a kicker before it
    rails() { return [{ ds: 20, len: 120, lats: [0, 0], hs: [13, 9, 5, 2], mat: 'wood', bar: true }]; },
  },
  watertank: {
    name: 'Meltwater tank', what: 'a water tower on braced legs, pink band and violet cone; a marker you see two screens ahead',
    role: ['landmark'], size: [26, 26, 41], token: 'Ptank[@lat]',
    pieces() { return [{ m: prM('prop_watertank'), ds: 0, dl: 0, rot: 0, col: 12, sort: 'up' }]; },
  },
  weir: {
    name: 'Coldwater weir', what: 'a weir across the run, reservoir frozen behind it and the overflow frozen down its face; one iced spillway gap marked by chevrons is the only way through',
    role: ['shortcut-gate', 'obstacle', 'landmark'], size: [20, 10, 16], token: 'Pweir[@gapLat][:span]',
    opts: { span: 240, gap: 48 },
    // span: total wall width centred on the run (lat 0); the anchor lat is where the gap goes, and
    // pieces() needs it as o.lat to know where the wall ends
    pieces(o) {
      const span = (o && o.span) || 240, gap = 48, gl = (o && o.lat) || 0, out = [];
      // blocks walk outward from each side of the gap until they pass the span's edge
      // the first block sits 4 back from the apron edge so its collision circle (10 + the rider's 4)
      // stops at the edge and never narrows the spillway
      for (const sd of [-1, 1]) for (let d = gap / 2 + 14; ; d += 20) {
        const l = gl + sd * d;
        if (Math.abs(l) - 10 >= span / 2) break;
        out.push({ m: prM('prop_weirwall'), ds: 0, dl: sd * d, rot: Math.PI / 2, col: 10, sort: 'up' });
        out.push({ m: prM('prop_weirpool'), ds: -19, dl: sd * d, rot: Math.PI / 2, col: 0, sort: 'low' });
      }
      out.push({ m: prM('prop_weirapron'), ds: 4, dl: 0, rot: 0, col: 0, sort: 'low' });
      // chevron boards uphill of the wall blocks either side of the gap, pointing into it; no collision
      // of their own (the wall behind is solid), so they never narrow the gap (36_props_more)
      out.push({ m: prM('prop_chev_r'), ds: -16, dl: -(gap / 2 + 16), rot: 0, col: 0, sort: 'up' });
      out.push({ m: prM('prop_chev_l'), ds: -16, dl: gap / 2 + 16, rot: 0, col: 0, sort: 'up' });
      return out;
    },
  },
  lifttower: {
    name: 'Chairline tower', what: 'a lift mast with crossarm, sheaves and one empty chair; space them 220 apart for a lift line',
    role: ['landmark'], size: [9, 31, 40], token: 'Plift[@lat][:count]',
    opts: { n: 1 },
    pieces(o) {
      const n = (o && o.n) || 1, out = [];
      for (let k = 0; k < n; k++) out.push({ m: prM('prop_lifttower'), ds: 220 * k, dl: 0, rot: 0, col: 3, sort: 'up' });
      return out;
    },
  },
  snowcat: {
    name: 'Groomer', what: 'a parked snowcat with its blade down, a solid obstacle to steer round',
    role: ['obstacle'], size: [32, 20, 15], token: 'Pcat[@lat][:deg]',
    pieces(o) { return [{ m: prM('prop_snowcat'), ds: 0, dl: 0, rot: ((o && o.deg) || 0) * Math.PI / 180, col: 12, sort: 'up' }]; },
  },
  ridgefin: {
    name: 'Ridgefin gate', what: 'two thin leaning slabs of banded rock with a gap between them',
    role: ['obstacle', 'landmark', 'shortcut-gate'], size: [30, 12, 30], token: 'Pfin[@lat][:gap]',
    opts: { gap: 70 },
    pieces(o) {
      const g = ((o && o.gap) || 70) / 2 + 6;
      return [
        { m: prM('prop_ridgefin'), ds: 0, dl: -g, rot: -0.08, col: 11, sort: 'up' },
        { m: prM('prop_ridgefin2'), ds: 12, dl: g, rot: 0.1, col: 11, sort: 'up' },
      ];
    },
  },
  bleachers: {
    name: 'Bleacher block', what: 'a stepped grandstand facing the run, four seat colours, crowd dotted over it',
    role: ['landmark'], size: [60, 28, 24], token: 'Pstand[@lat][:side]',
    opts: { side: 1 },
    // rows rise away from the run: on the right side the back is +dl, so no turn; on the left, half a turn
    pieces(o) { const sd = prSide(o); return [{ m: prM('prop_bleachers'), ds: 0, dl: 0, rot: sd > 0 ? 0 : Math.PI, col: 22, sort: 'up' }]; },
  },
};
