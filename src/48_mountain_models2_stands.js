// ==== 48_mountain_models2_stands.js ====
// The small mountain's spectator stands, full of people. Style and palette (MT) are 48_mountain_models.js's:
//   mt_stand_<a|b>       open steel stand, four rows. 60 x 28 x 47, the footprint of prop_bleachers
//   mt_roofstand_<a|b>   timber stand, five rows, the back ones under a striped awning. 60 x 32 x 48, the footprint of pl_roofstand
// What makes the crowd read as people from this camera:
//   - The stand faces -y (the run) and is seen from an x end, so every fan is seen side on, his row running away up
//     the screen. Fans stand far enough apart along the row that the next one's hat, face and jacket all show.
//   - A fan is three deep as well as three wide (vPerson is two), so he is not a sliver from the side.
//   - The rows themselves are dark and plain: the only bright things on them are people.
//   - Flags and signs lie across the stand (in y and z), so they face the camera and not the run.
const MT_STAND = {
  steel: 0x5d5a70, steelD: 0x3d3a4e, tread: 0x4b4759, riser: 0x34303f,
  coat: [0xe8507a, 0x3cc4cc, 0xffd84a, 0xf4f0e8, 0xff8a3c, 0x7a5ad8, 0x4c8ae0, 0x58b878, 0xd23a4a],
  // no orange or brown hats: at this size they run into the faces
  hat: [0xfff1dc, 0xe8507a, 0xffd84a, 0x3cc4cc, 0x2f6fb0, 0xf7faff, 0x9a7af0],
  skin: [0xf2c09a, 0xe0a678, 0xb87a50, 0x8a5a3c], legs: [0x2b3350, 0x2a2436, 0x3a4560],
};

// one fan on a tread at z, facing -y: three voxels along the row from x, four deep from y. up: 0 arms down, 1 one arm
// up, 2 both. tall: on his feet, else sitting. Returns the height of his raised hand, for something to hold
function vMtFan(v, x, y, z, n, up, tall) {
  const S = MT_STAND, coat = S.coat[(n * 5 + (n >> 3)) % S.coat.length], skin = mtPick(S.skin, n, 21), leg = mtPick(S.legs, n, 22);
  let hat = mtPick(S.hat, n, 23); if (hat === coat) hat = coat === S.hat[0] ? S.hat[1] : S.hat[0];
  const b = z + (tall ? 3 : 1);
  if (tall) v.box(x, y + 1, z, x + 3, y + 4, b, leg); else v.box(x, y, z, x + 3, y + 4, b + 1, leg);
  v.box(x, y + 1, b, x + 3, y + 5, b + 4, (a, j, k) => k === b ? shadeCol(coat, 0.72) : coat);
  if (hashf(n, 4, 24) < 0.4) v.box(x, y + 1, b + 3, x + 3, y + 5, b + 4, hat); // scarf, to match the hat
  v.box(x, y + 1, b + 4, x + 3, y + 4, b + 7, skin); v.box(x, y + 3, b + 5, x + 3, y + 4, b + 7, shadeCol(hat, 0.55)); // face, back of the head
  v.box(x, y + 1, b + 7, x + 3, y + 4, b + 8, hat);
  if (hashf(n, 5, 25) < 0.4) v.set(x + 1, y + 2, b + 8, hat === MT.cream ? MT.rose : MT.cream); // bobble
  const arm = (ax) => { v.set(ax, y + 1, b + 3, coat); v.box(ax, y, b + 3, ax + 1, y + 1, b + 7, coat); v.box(ax, y, b + 7, ax + 1, y + 1, b + 9, skin); };
  if (up > 0) arm(x); if (up > 1) arm(x + 2);
  return b + 8;
}
// a flag on a stick, and a placard, both across the stand so the camera sees their faces
function vMtFanFlag(v, x, y, z, c, c2) {
  v.box(x, y, z - 4, x + 1, y + 1, z + 7, MT.cream);
  v.box(x, y + 1, z + 2, x + 1, y + 7, z + 7, (a, b, k) => k === z + 4 ? c2 : c, 3);
}
function vMtFanSign(v, x, y, z, c) { // a chevron on a pale card
  v.box(x, y + 2, z - 3, x + 1, y + 3, z, MT.deck[0]);
  v.box(x, y - 1, z, x + 1, y + 6, z + 6, (a, b, k) => { const u = Math.abs(b - y - 2), h = k - z; return h >= 4 - u && h <= 5 - u && u < 4 ? c : MT.cream; }, 3);
}

// rows of people: o = { n rows, dep tread depth, y0 first row, rise, gap along a row, aisle x, seed }
function vMtCrowd(v, o) {
  for (let r = 0; r < o.n; r++) {
    const y = o.y0 + r * o.dep, z = (r + 1) * o.rise;
    for (let k = 0, x = 3 + (r % 2) * 4; x < v.sx - 4; k++, x += o.gap) {
      const n = o.seed + r * 17 + k * 5, q = hashf(n, r, 31), px = x + ((hashf(n, r, 32) * 3) | 0) - 1;
      if (Math.abs(px + 1 - o.aisle) < 3 || q < 0.04) continue;
      const up = q > 0.82 ? 2 : q > 0.58 ? 1 : 0, hand = vMtFan(v, px, y, z, n, up, hashf(n, r, 33) < 0.4);
      const c = mtPick([MT.rose, MT.cyan, MT.tang, MT.violet], n, 34);
      if (up === 1 && hashf(n, r, 35) < 0.3) vMtFanFlag(v, px + 3, y, hand, c, MT.cream);
      else if (up === 2 && hashf(n, r, 36) < 0.45) vMtFanSign(v, px + 1, y, hand + 1, c);
    }
  }
}

// the rows, the frame under them seen at both ends, and the barrier in front. o as above, plus post and brace colours
// and the two banner colours
function vMtTiers(v, o) {
  const W = v.sx, D = v.sy, top = (y) => (clamp(Math.floor((y - o.y0) / o.dep), 0, o.n - 1) + 1) * o.rise;
  v.box(1, 1, 0, W - 1, D, 2, MT.under);
  for (let y = o.y0; y < D; y++) {
    const h = top(y), nose = (y - o.y0) % o.dep === 0;
    v.box(1, y, 0, W - 1, y + 1, h, (x, b, z) => {
      const step = Math.abs(x - o.aisle) < 2;
      if (z < h - 1) return x < 3 || x > W - 4 ? MT.under : MT_STAND.riser;
      return step ? (nose ? MT.snowB : 0x8d889c) : nose ? MT_STAND.steel : MT_STAND.tread;
    });
    // each end: posts, braces and a stepped beam over a dark inside, then a handrail one step up
    for (const x of [0, W - 1]) {
      const u = (y - o.y0) % 8;
      for (let z = 0; z < h; z++) {
        const c = z >= h - 2 ? o.post : u < 1 ? o.post : (Math.abs(u - 1 - (z % 7)) < 1 || Math.abs(7 - u - (z % 7)) < 1) ? o.brace : null;
        if (c) v.set(x, y, z, c);
      }
      const rail = Math.round((y - o.y0) * o.rise / o.dep) + o.rise + 5;
      if (u === 0) v.box(x, y, h, x + 1, y + 1, rail, o.post);
      v.set(x, y, rail, o.rail);
    }
  }
  // a banner hung across each end, over the braces: stripes in the two colours with a pale hem
  for (const x of [0, W - 1]) for (let y = o.y0 + o.dep; y < D - 1; y++) {
    const u = y - o.y0 - o.dep, hem = y === o.y0 + o.dep || y === D - 2;
    v.box(x, y, 2, x + 1, y + 1, 8, (a, b, z) => hem || z === 7 ? MT.cream : ((u + z) >> 2) % 2 ? o.c2 : o.c);
  }
  // barrier along the front and round the corners: banner panels, a snowy top
  const panel = (u) => ((u / 7) | 0) % 2 ? o.c2 : o.c;
  v.box(0, 0, 0, W, 1, 7, (x, y, z) => z === 6 ? MT.snow : z === 0 ? MT.ink : z === 5 ? MT.cream : panel(x));
  for (const x of [0, W - 1]) v.box(x, 0, 0, x + 1, o.y0 + 1, 7, (a, b, z) => z === 6 ? MT.snow : z === 5 ? MT.cream : o.c);
}

function vMtStand(c, c2, seed, aisle) {
  const v = new Vox(60, 28, 47), o = { n: 4, dep: 6, y0: 2, rise: 5, gap: 10, aisle, seed, c, c2, post: MT_STAND.steel, brace: 0x77748c, rail: 0x8d889c };
  vMtTiers(v, o); vMtCrowd(v, o);
  // back rail with pennant cloth, a flag mast at each corner
  v.box(0, 27, 16, 60, 28, 27, (x, y, z) => z === 26 ? MT.snow : x % 10 === 0 ? MT.ink : z < 19 ? MT_STAND.steelD : ((x / 10) | 0) % 2 ? c2 : c);
  for (const x of [0, 59]) { v.box(x, 27, 0, x + 1, 28, 47, MT.ink); for (let k = 0; k < 7; k++) v.box(x, 26 - k, 40 + (k >> 1), x + 1, 27 - k, 47 - (k >> 1), k < 2 ? MT.cream : c, 3); }
  return v;
}
def('mt_stand_a', { N: 48, col: [30, 14], outline: 'soft' }, () => vMtStand(MT.tang, MT.violet, 3, 37));
def('mt_stand_b', { N: 48, col: [30, 14], outline: 'soft' }, () => vMtStand(MT.cyan, MT.rose, 120, 20));

function vMtRoofstand(c, c2, seed, aisle) {
  const W = 60, D = 32, v = new Vox(W, D, 48), o = { n: 5, dep: 6, y0: 1, rise: 5, gap: 10, aisle, seed, c, c2, post: MT.log[2], brace: MT.log[1], rail: MT.deck[2] };
  vMtTiers(v, o); vMtCrowd(v, o);
  const RY = 19, roof = (y) => 42 - Math.round((y - RY) * 0.35); // the awning's front edge, and its slope down to the back
  v.box(0, D - 1, 0, W, D, 37, (x, y, z) => x % 12 < 2 ? MT.beam : z % 3 === 0 ? MT.logD : mtPick(MT.log, (z / 3) | 0, seed));
  for (const x of [0, W - 2]) {
    v.box(x, D - 2, 0, x + 2, D, 38, MT.beam); v.box(x, 22, 20, x + 2, 24, 41, MT.beam);
    v.line(x, D - 2, 30, x, RY + 1, 40, MT.log[2]); v.line(x + 1, D - 2, 30, x + 1, RY + 1, 40, MT.log[2]);
  }
  for (let y = RY; y < D; y++) {
    const z = roof(y);
    v.box(0, y, z - 1, W, y + 1, z + 1, (x) => x === 0 || x === W - 1 ? MT.beam : ((x / 10) | 0) % 2 ? MT.cream : c, 3);
    for (let x = 0; x < W; x++) if (y > 25.5 + Math.sin(x / 6 + seed) * 1.5 + Math.sin(x / 2.3) * 0.7) { v.set(x, y, z + 1, MT.snowB, 3); v.set(x, y, z + 2, y > 26 ? MT.snow : MT.snowB, 3); }
    // a drift or two on the snow, and pennants along the ridge of it
    if (y > 26 && y < 31) for (let x = 2; x < W - 2; x++) if (hashf(x >> 3, seed, 37) < 0.45) v.set(x, y, z + 3, 0xffffff, 3);
  }
  for (let x = 0; x < W; x++) { v.box(x, RY, 38, x + 1, RY + 1, 42, c2); if (x % 5 === 2) v.box(x, RY - 1, 38, x + 1, RY, 40, MT.glow, 2); }
  for (let x = 4, k = 0; x < W; x += 17, k++) { v.box(x, D - 2, 38, x + 1, D - 1, 48, MT.ink); v.box(x, D - 7, 44, x + 1, D - 2, 48, k % 2 ? c2 : c, 3); }
  return v;
}
def('mt_roofstand_a', { N: 48, col: [30, 16], outline: 'soft' }, () => vMtRoofstand(MT.rose, MT.lemon, 44, 24));
def('mt_roofstand_b', { N: 48, col: [30, 16], outline: 'soft' }, () => vMtRoofstand(MT.cyan, MT.tang, 203, 40));
