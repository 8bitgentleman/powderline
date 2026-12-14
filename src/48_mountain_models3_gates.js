// ==== 48_mountain_models3_gates.js ====
// Pocket Peak's start and finish gates (docs/courses/mountain/, phase 5, first models). Each gate is a steel truss over the
// whole width of the run, built from pieces so it fits any width (mtGate in 48_mountain_run.js lays them):
//   mt_tower          a lattice leg on a hazard-banded footing, speaker stack on its face. 14 x 14 x 50
//   mt_tower_f        the finish leg: the same, with lit screens stacked up its face. 14 x 14 x 50
//   mt_truss          one length of the beam. Lies at MTG_Z, so riders and jumps pass under. 24 x 8 x 10
//   mt_start_sign     the beam's middle at the start: START board on top, two of our banners and the start lights under it. 96 x 8 x 54
//   mt_fin_sign       the beam's middle at the finish: FINISH board on top between checker flags, a clock under it. 144 x 8 x 56
//   mt_wand           a start wand, swung open: a post and its bar lying downhill. 6 x 14 x 12
//   mt_spot           a light tower beside the finish: scaffold, platform, a spotlight and a camera. 16 x 16 x 52
// x runs across the run and y along it (+y uphill, the face riders see coming), so they are laid with rot PL_X. Both faces
// of the boards carry their pictures, the back one mirrored, so they read from either side.
const MTG_Z = 40; // the underside of the beam above the snow
const MTG = { steel: [0x3d3650, 0x46405c, 0x363046], steelL: 0x5a5274, foot: 0x8d8aa0 };
// one face of the truss: chords top and bottom, a post every 12, a diagonal between, both faces and the top and bottom
function mtgTruss(v, x0, x1, z0) {
  const c = (x, z) => mtPick(MTG.steel, (x >> 2) + z, 11);
  for (let x = x0; x < x1; x++) for (const y of [0, 1, 6, 7]) for (const z of [0, 1, 8, 9]) if ((y < 2) === (y < 2) && (z < 2 || z > 7)) v.set(x, y, z0 + z, (y === 0 || y === 7) && (z === 0 || z === 9) ? MTG.steelL : c(x, z));
  for (let x = x0; x < x1; x++) {
    const p = (x - x0) % 12;
    for (let z = 2; z < 8; z++) {
      const diag = Math.abs((p < 6 ? p : 12 - p) - (z - 1)) < 0.8;
      for (const y of [0, 7]) if (p < 1 || diag) v.set(x, y, z0 + z, c(x, z));
      if (p < 1) for (let y = 1; y < 7; y++) if (z === 2 || z === 7) v.set(x, y, z0 + z, c(x, z));
    }
    if (p < 1 || Math.abs(p - 6) < 0.6) for (let y = 2; y < 6; y++) for (const z of [0, 9]) v.set(x, y, z0 + z, c(x, z));
  }
}
// a 5 x 7 face for the board, and a 3 x 5 one for the clock
const MTG_BIG = { F: '11111 10000 10000 11110 10000 10000 10000', I: '11111 00100 00100 00100 00100 00100 11111',
  N: '10001 11001 10101 10011 10001 10001 10001', T: '11111 00100 00100 00100 00100 00100 00100', A: '01110 10001 10001 11111 10001 10001 10001',
  R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', H: '10001 10001 10001 11111 10001 10001 10001' };
const MTG_SMALL = { 0: '111 101 101 101 111', 1: '010 110 010 010 111', 2: '111 001 111 100 111', 3: '111 001 111 001 111', 4: '101 101 111 001 001',
  5: '111 100 111 001 111', 6: '111 100 111 101 111', 7: '111 001 001 001 001', 8: '111 101 111 101 111', 9: '111 101 111 001 111', ':': '0 1 0 1 0', '.': '0 0 0 0 1' };
// text onto both faces of a board: x0 the left edge, zt the top row, k the pixel size; on the back face it is mirrored
function mtgText(v, font, txt, x0, zt, k, y0, y1, col) {
  let x = x0;
  for (const ch of txt) {
    const rows = font[ch].split(' ');
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
      v.set(x + i * k + a, y1, zt - j * k - b, col, 2); v.set(v.sx - 1 - (x + i * k + a), y0, zt - j * k - b, col, 2);
    } });
    x += (rows[0].length + 1) * k;
  }
}
const mtgTextW = (font, txt, k) => [...txt].reduce((w, ch) => w + (font[ch].split(' ')[0].length + 1) * k, -k);

// ---------- the legs ----------
function vMtTower(fin) {
  const S = 14, H = MTG_Z + 10, v = new Vox(S, S, H);
  // concrete footing
  v.box(0, 0, 0, S, S, 4, (x, y, z) => z === 3 ? 0xc9c6d6 : MTG.foot);
  // four corner posts, rings every 8 with a cross on each face
  const c = (z, n) => mtPick(MTG.steel, (z >> 3) + n, 12);
  for (let z = 4; z < H; z++) {
    for (const [x, y] of [[2, 2], [10, 2], [2, 10], [10, 10]]) v.box(x, y, z, x + 2, y + 2, z + 1, c(z, x + y));
    const p = (z - 4) % 8, ring = p === 0;
    for (let u = 2; u < 12; u++) {
      const d = Math.abs(u - 2 - p * 9 / 8) < 0.7 || Math.abs(11 - u - p * 9 / 8) < 0.7;
      if (ring || d) { v.set(u, 2, z, c(z, 1)); v.set(u, 11, z, c(z, 2)); v.set(2, u, z, c(z, 3)); v.set(11, u, z, c(z, 4)); }
    }
  }
  // a cap plate where the beam sits
  v.box(1, 1, H - 2, S - 1, S - 1, H, MTG.steelL);
  if (!fin) {
    // a speaker stack on the uphill face, a lemon cable up the post
    v.box(3, 12, 4, 11, 14, 22, 0x1b1b22); for (const z of [8, 16]) v.cyl(7, 13.5, z - 2, z + 2, 2.4, 0x55555e, 3);
    v.box(4, 13, 20, 10, 14, 21, 0xf4f8fc);
    for (let z = 4; z < H - 2; z++) v.set(12, 13, z, MT.lemon);
  } else {
    // lit screens stacked up the uphill face: cyan, rose, lemon, each framed in ink
    [[6, 0x3cc4cc, 0x9ef0f4], [18, 0xe8507a, 0xffa0bc], [30, 0xffd84a, 0xfff0a8]].forEach(([z0, a, b], n) => {
      v.box(1, 12, z0, 13, 14, z0 + 10, (x, y, z) => x === 1 || x === 12 || z === z0 || z === z0 + 9 ? MT.ink : ((x + z + n) >> 1) & 1 ? a : b, 2);
    });
  }
  return prHazard(v, 4);
}
def('mt_tower', { N: 24, col: 6, outline: 'soft' }, () => vMtTower(false));
def('mt_tower_f', { N: 24, col: 6, outline: 'soft' }, () => vMtTower(true));

// ---------- the beam ----------
def('mt_truss', { N: 32, col: 0 }, () => { const v = new Vox(24, 8, 10); mtgTruss(v, 0, 24, 0); return v; });

// the start: our banners either side of the start lights (red, amber, green)
def('mt_start_sign', { N: 32, col: 0, outline: 'soft' }, () => {
  const W = 96, v = new Vox(W, 8, 54), BZ = 22, TZ = BZ + 10;
  mtgTruss(v, 0, W, BZ);
  // START board on the beam, like the finish's: ink, a cream border, cyan letters and a row of bulbs
  const b0 = 14, b1 = 82;
  v.box(b0, 2, TZ, b1, 6, TZ + 20, (x, y, z) => x === b0 || x === b1 - 1 || z === TZ || z === TZ + 19 ? MT.cream : MT.ink);
  for (let x = b0 + 2; x < b1 - 1; x += 4) { v.set(x, 1, TZ + 18, MT.glow, 2); v.set(x, 6, TZ + 18, MT.glow, 2); }
  for (let x = b0; x < b1; x++) v.set(x, 3, TZ + 20, MT.cream);
  const tw = mtgTextW(MTG_BIG, 'START', 2);
  mtgText(v, MTG_BIG, 'START', ((b0 + b1 - tw) / 2) | 0, TZ + 16, 2, 1, 6, MT.cyan);
  // two banners hung on the beam's uphill face, 36 wide, a frame of ink
  const banner = (x0, art) => {
    for (let x = x0; x < x0 + 36; x++) for (let z = 6; z < BZ; z++) {
      const u = x - x0, h = z - 6, e = u === 0 || u === 35 || h === 0 || h === BZ - 7;
      const c = e ? MT.ink : art(u, h);
      v.set(x, 5, z, c); v.set(x, 4, z, c);
    }
    for (const u of [3, 32]) v.box(x0 + u, 4, BZ - 1, x0 + u + 1, 6, BZ, MT.cream); // rings
  };
  // left: a violet sky over our three-chute peak, lemon sun
  banner(4, (u, h) => {
    const pk = 13 - Math.abs(u - 17) * 0.9, sun = Math.hypot(u - 26, h - 11) < 3.2;
    return h <= pk && h > pk - 2 ? MT.snow : h <= pk ? (Math.abs(u - 13) < 1 || Math.abs(u - 21) < 1 ? MT.snowD : MT.cyan) : sun ? MT.lemon : MT.violet;
  });
  // right: rose with tangerine and lemon bolts running up it
  banner(56, (u, h) => { const s = (u + h * 1.2) % 12; return s < 2 ? MT.lemon : s < 4 ? MT.tang : s > 10 ? MT.cream : MT.rose; });
  // the light box: three lamps on an ink face, hung on two bars
  v.box(42, 3, 8, 54, 7, 18, MT.ink); v.box(44, 4, 18, 45, 6, BZ, MTG.steelL); v.box(51, 4, 18, 52, 6, BZ, MTG.steelL);
  [[45, 0xff3d3d], [48, 0xffb030], [51, 0x5cf07a]].forEach(([x, c]) => { v.box(x - 1, 2, 10, x + 2, 3, 16, MT.ink); v.box(x - 1, 2, 11, x + 2, 3, 15, c, 2); v.box(x - 1, 7, 11, x + 2, 8, 15, c, 2); });
  return v;
});

// the finish: a lit FINISH board standing on the beam between two checker flags, the race clock hung under it
// clock: the digits are not baked in; 65_clock.js draws the live run time on both faces of the clock box (front +y,
// back -y mirrored), as M:SS.CC in MTG_SMALL at 2 px, centred on the beam like the old painted 0:52.61
def('mt_fin_sign', { N: 32, col: 0, outline: 'soft', clock: { fmt: 'cs', font: 'small', k: 2, zt: 18, faces: [
  { axis: 'x', at: 6, n: [0, 1], start: 49, dir: 1 }, { axis: 'x', at: 1, n: [0, -1], start: 144 - 1 - 49, dir: -1 }] } }, () => {
  const W = 144, v = new Vox(W, 8, 56), BZ = 22, TZ = BZ + 10;
  mtgTruss(v, 0, W, BZ);
  // FINISH board: ink with a cream border and a row of bulbs along the top
  const b0 = 32, b1 = 112;
  v.box(b0, 2, TZ, b1, 6, TZ + 20, (x, y, z) => x === b0 || x === b1 - 1 || z === TZ || z === TZ + 19 ? MT.cream : MT.ink);
  for (let x = b0 + 2; x < b1 - 1; x += 4) { v.set(x, 1, TZ + 18, MT.glow, 2); v.set(x, 6, TZ + 18, MT.glow, 2); }
  for (let x = b0; x < b1; x++) v.set(x, 3, TZ + 20, MT.cream); // the board's top edge, so it reads from above
  const tw = mtgTextW(MTG_BIG, 'FINISH', 2);
  mtgText(v, MTG_BIG, 'FINISH', ((b0 + b1 - tw) / 2) | 0, TZ + 16, 2, 1, 6, MT.lemon);
  // two checker flags, leaning out, ink and white like the game's finish line, a rose rail top and bottom
  for (const [x0, o] of [[2, -1], [114, 1]]) for (let x = x0; x < x0 + 28; x++) for (let z = TZ; z < TZ + 18; z++) {
    const u = x - x0, h = z - TZ, xx = x + o * (h >> 2);
    const c = h === 0 || h === 17 ? MT.rose : ((u >> 2) + (h >> 2)) & 1 ? MT.ink : 0xf4f8fc;
    v.set(xx, 4, z, c); v.set(xx, 3, z, c);
  }
  // the clock under the beam: an ink box; its digits are the live run time, drawn every frame (65_clock.js)
  v.box(52, 2, 6, 92, 6, BZ, (x, y, z) => x === 52 || x === 91 || z === 6 || z === BZ - 1 ? MTG.steelL : MT.ink);
  return v;
});

// a start wand swung open: post, hinge, the bar lying downhill (-y), striped lemon and ink
def('mt_wand', { N: 24, col: 0 }, () => {
  const v = new Vox(6, 14, 12);
  v.box(1, 10, 0, 5, 14, 2, MTG.foot); v.box(2, 11, 2, 4, 13, 12, (x, y, z) => z > 9 ? MT.cyan : MTG.steelL);
  for (let y = 0; y < 11; y++) v.box(2, y, 4, 4, y + 1, 6, (y >> 1) & 1 ? MT.ink : MT.lemon);
  return v;
});

// a light tower beside the finish: a scaffold with a hazard-banded foot, a platform, a spotlight aimed at the line
// and a camera on a tripod
def('mt_spot', { N: 24, col: 6, outline: 'soft' }, () => {
  const S = 16, PZ = 40, v = new Vox(S, S, PZ + 12);
  v.box(1, 1, 0, S - 1, S - 1, 3, MTG.foot);
  const c = (z, n) => mtPick(MTG.steel, (z >> 3) + n, 13);
  for (let z = 3; z < PZ; z++) {
    for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) v.set(x, y, z, c(z, x + y));
    const p = (z - 3) % 10;
    for (let u = 2; u < 14; u++) if (p === 0 || Math.abs(u - 2 - p * 1.1) < 0.6) { v.set(u, 2, z, c(z, 1)); v.set(u, 13, z, c(z, 2)); v.set(2, u, z, c(z, 3)); v.set(13, u, z, c(z, 4)); }
  }
  // platform with a rail
  v.box(0, 0, PZ, S, S, PZ + 2, (x, y, z) => z === PZ + 1 ? mtPick(MT.deck, x >> 1, 6) : MT.logD);
  for (let u = 0; u < S; u += 3) for (const [x, y] of [[u, 0], [u, S - 1], [0, u], [S - 1, u]]) v.box(x, y, PZ + 2, x + 1, y + 1, PZ + 6, MTG.steelL);
  // spotlight: a drum on a yoke, the lens lit, aimed uphill (+y)
  v.box(3, 6, PZ + 2, 9, 8, PZ + 4, MTG.steelL); v.box(3, 6, PZ + 4, 9, 12, PZ + 10, 0x26222e);
  v.box(4, 12, PZ + 5, 8, 13, PZ + 9, 0xfff6d8, 2); v.box(3, 12, PZ + 4, 9, 13, PZ + 5, 0x26222e);
  // camera on a tripod, and its operator in a tangerine jacket
  v.box(12, 9, PZ + 2, 13, 10, PZ + 7, MT.ink); v.box(11, 8, PZ + 7, 14, 13, PZ + 10, 0x26222e); v.box(12, 13, PZ + 8, 13, 14, PZ + 9, 0x6f93b4, 2);
  v.box(11, 4, PZ + 2, 14, 7, PZ + 8, MT.tang); v.box(11, 4, PZ + 8, 14, 7, PZ + 11, 0xf0c8a0); v.box(11, 4, PZ + 10, 14, 7, PZ + 12, MT.ink);
  return prHazard(v, 3);
});
// the spotlight throws a pool on the snow in front of it (47_rooms.js LIGHT_SRC), at dusk as well as at night
LIGHT_SRC.mt_spot = { c: '#fff2d0', dz: 48, sz: 1.3, a: 0.7 };
