// ==== 30_models.js ====
// Powderline models: the rider, park features and course furniture. Everything is a Vox,
// 1 voxel = 1 world unit; x runs along the direction of travel.

// ----- rider -----
// Kiko Lumen: the hero. Signature traits are chosen to read from above in a sprite stack:
// an oversized tangerine beanie with a lemon pom (the top slices, never hidden) and a colour-block
// backpack sticking out along -y (gives width and shows facing). The board is two-tone: the base
// (z0, emissive) and top sheet (z1) contrast so the belly shows when a flip inverts the stack.
// The board lies along x (nose at +x); the rider stands sideways on it facing +y.
const RIDER_LOOKS = {
  player: { beanie: 0xff7a1a, cuff: 0x1a1626, pom: 0xffe14d, jacket: 0x6b3df0, hem: 0xffe14d, pack: 0xff7a1a, flap: 0x1a1626,
    pants: 0x5a6b8c, boot: 0x1a1626, mitt: 0xffe14d, goggle: 0x3df2ff, skin: 0xc98a5e, base: 0xffe14d, logo: 0x1a1626, top: 0x6b3df0, stripe: 0xff7a1a },
  ghost: { beanie: 0xb8d8f0, cuff: 0x5a7090, pom: 0xeaf6ff, jacket: 0x8aa8c8, hem: 0xdcecf8, pack: 0xb8d8f0, flap: 0x5a7090,
    pants: 0x6a88aa, boot: 0x4a6080, mitt: 0xeaf6ff, goggle: 0x9ae6ff, skin: 0xc8d8e8, base: 0x3a5070, logo: 0x8aa8c8, top: 0xbfe6ff, stripe: 0x8aa8c8 },
};
const POSES = ['ride', 'tuck', 'carveL', 'carveR', 'crouch', 'air', 'grab0', 'grab1', 'grab2', 'grab3', 'grab4', 'grind', 'bail'];

function vRider(look, pose) {
  const L = RIDER_LOOKS[look];
  const v = new Vox(25, 17, 25);
  // board: emissive base with logo bars, violet top sheet with a stripe, turned-up tips, bindings
  v.box(1, 5, 0, 24, 12, 1, (x) => (x === 8 || x === 16 ? L.logo : L.base), 2);
  v.box(1, 5, 1, 24, 12, 2, (x) => (x === 12 ? L.stripe : L.top));
  v.box(0, 6, 1, 1, 11, 3, L.top); v.box(24, 6, 1, 25, 11, 3, L.top);
  v.box(6, 6, 2, 9, 11, 3, L.boot); v.box(15, 6, 2, 18, 11, 3, L.boot);
  const mitt = (x, y, z) => v.box(x - 1, y - 1, z - 1, x + 1, y + 1, z + 1, L.mitt);
  if (pose === 'bail') {
    // sprawled across the board, pack up, beanie knocked off beside the rider
    v.box(14, 3, 2, 20, 14, 4, L.pants);
    v.box(7, 2, 2, 14, 15, 5, L.jacket);
    v.box(8, 2, 5, 13, 5, 6, L.pack);
    v.box(4, 7, 2, 7, 11, 4, L.skin); v.box(4, 10, 3, 7, 11, 4, L.goggle, 2);
    mitt(6, 1, 3); mitt(20, 15, 3);
    v.ell(3.5, 14.5, 1.5, 2, 2, 1.4, L.beanie); v.set(3, 15, 3, L.pom); v.set(4, 15, 3, L.pom);
    return v;
  }
  const grab = pose.startsWith('grab');
  const low = grab ? 4 : { tuck: 3, crouch: 2, grind: 1, carveL: 1, carveR: 1 }[pose] || 0;
  const lean = pose === 'carveL' ? -1 : pose === 'carveR' ? 1 : 0;
  const hip = 10 - low, kz = Math.max(4, 7 - Math.ceil(low / 2) + (pose === 'grab4' ? 2 : 0));
  // legs: an A-frame from the boots in to the knees, then up to the hips
  for (let y = 7; y < 10; y++) {
    v.line(7, y, 3, 9, y, kz, L.pants); v.line(16, y, 3, 14, y, kz, L.pants);
    v.line(9, y, kz, 11, y, hip, L.pants); v.line(14, y, kz, 13, y, hip, L.pants);
  }
  v.box(6, 7, 3, 9, 10, 4, L.boot); v.box(15, 7, 3, 18, 10, 4, L.boot);
  // torso (5 deep), hem, backpack sticking out behind (-y), one strap
  const ty = 6 + lean, sh = hip + 4;
  v.box(9, ty, hip, 16, ty + 6, hip + 6, L.jacket);
  v.box(9, ty, hip, 16, ty + 6, hip + 1, L.hem);
  v.box(10, ty - 3, hip + 1, 15, ty, hip + 7, (x, y, z) => (z >= hip + 5 ? L.flap : L.pack));
  v.set(12, ty, hip + 3, L.flap); v.set(12, ty, hip + 4, L.flap);
  // beanie (cuff ring at its bottom), then face and glowing goggles, then the pom
  const cy = 9 + lean, bz = hip + 9.2;
  for (let z = hip + 8; z <= hip + 11; z++) for (let y = cy - 4; y <= cy + 4; y++) for (let x = 8; x <= 17; x++) {
    const dx = (x + 0.5 - 12.5) / 3.3, dy = (y + 0.5 - cy) / 3.3, dz = (z + 0.5 - bz) / 2.4;
    if (dx * dx + dy * dy + dz * dz <= 1) v.set(x, y, z, z === hip + 8 ? L.cuff : L.beanie);
  }
  v.box(11, ty + 2, hip + 6, 15, ty + 6, hip + 8, L.skin);
  v.box(11, ty + 5, hip + 7, 15, ty + 6, hip + 8, L.goggle, 2);
  const pom = { air: [0, 0, 1], tuck: [0, -1, -1], carveL: [0, 2, 0], carveR: [0, -2, 0], grind: [0, -2, 0] }[pose] || [0, 0, 0];
  v.ell(12.5 + pom[0], cy + pom[1], hip + 12.6 + pom[2], 1.8, 1.8, 1.5, L.pom);
  // arms: from the shoulders to a pair of hand positions, lemon mitts at the ends
  const S0 = [9, cy, sh], S1 = [15, cy, sh];
  let H0, H1;
  if (pose === 'tuck') { H0 = [8, 12, 7]; H1 = [17, 12, 7]; }
  else if (pose === 'carveL') { H0 = [8, 2, 3]; H1 = [17, 14, 16]; }
  else if (pose === 'carveR') { H0 = [8, 14, 3]; H1 = [17, 3, 16]; }
  else if (pose === 'crouch') { H0 = [8, 3, 10]; H1 = [16, 3, 10]; }
  else if (pose === 'air') { H0 = [2, 10, 16]; H1 = [22, 10, 16]; }
  else if (pose === 'grind') { H0 = [1, 9, 14]; H1 = [23, 9, 14]; }
  else if (grab) {
    const g = +pose[4];
    H0 = [[12, 12, 3], [21, 9, 3], [3, 9, 3], [12, 5, 3], [9, 12, 3]][g];
    H1 = g === 4 ? [15, 12, 3] : [16, 15, 19];
  } else { H0 = [5, 13, 12]; H1 = [19, 13, 12]; }
  for (const [S, H] of [[S0, H0], [S1, H1]]) {
    for (const dz of [0, -1]) v.line(S[0], S[1], S[2] + dz, H[0], H[1], H[2] + dz, L.jacket);
    mitt(H[0], H[1], H[2]);
  }
  return v;
}
const _riders = {};
function riderModel(look, pose) {
  const k = look + ':' + pose;
  if (!_riders[k]) { const m = vRider(look, pose).toModel({}); m.name = k; _riders[k] = m; }
  return _riders[k];
}

// ----- park features -----
// Kicker sizes. L,W,H in world units; pop scales take-off speed into vertical speed.
const KICK = [
  null,
  { L: 30, W: 38, H: 7, pop: 0.34, name: 'kicker' },
  { L: 42, W: 52, H: 12, pop: 0.46, name: 'kicker' },
  { L: 62, W: 76, H: 20, pop: 0.6, name: 'big air' },
  { L: 92, W: 96, H: 32, pop: 0.7, name: 'mega air' },
];
const kickProfile = (u, k) => u <= 0 ? 0 : u >= k.L ? 0 : k.H * Math.pow(u / k.L, 1.35);
const kickSlope = (u, k) => u <= 0 || u >= k.L ? 0 : 1.35 * k.H / k.L * Math.pow(u / k.L, 0.35);
const SNOW_T = (x, y, z) => hashf(x, y, z + 11) < 0.18 ? 0xdde8f4 : 0xf6faff;
// a timber kicker (K<n>w): the same shape, so it rides the same, but steeper off the lip: it pops harder
const KICK_WOOD_POP = 0.1, _kickWood = {};
function kickWood(size) { return _kickWood[size] || (_kickWood[size] = Object.assign({}, KICK[size], { pop: KICK[size].pop + KICK_WOOD_POP, name: 'timber kicker' })); }
const KW_PLANK = [0xb98a5e, 0xa97a4e, 0xc49668], KW_DARK = 0x5e3a24, KW_POST = 0x7d5233;
function vKicker(size, wood) {
  const k = KICK[size], v = new Vox(k.L + 2, k.W, k.H + 6);
  for (let x = 0; x < k.L; x++) {
    const h = Math.max(1, Math.round(kickProfile(x + 1, k)));
    for (let y = 0; y < k.W; y++) {
      const edge = y < 2 || y >= k.W - 2;
      if (!wood) { v.box(x, y, 0, x + 1, y + 1, h, edge ? 0xc9d8ea : SNOW_T); continue; }
      // timber: a deck of planks across the ramp (a dark gap every fourth), two deep, on an open frame
      const gap = x % 4 === 3, pl = KW_PLANK[(hashf(x >> 2, 0, 13) * 3) | 0];
      v.box(x, y, Math.max(0, h - 2), x + 1, y + 1, h, edge || gap ? KW_DARK : pl);
      // the frame under it: posts every 8 along each side and down the middle, a brace between each two
      if (h > 3 && (y === 1 || y === k.W - 2 || y === k.W >> 1)) {
        if (x % 8 === 4) v.box(x, y, 0, x + 1, y + 1, h - 2, KW_POST);
        else { const z = Math.round((x % 8) / 8 * (h - 3)); if (z < h - 2) v.set(x, y, z, KW_DARK); }
      }
      if (h > 3 && x % 8 === 4 && y > 1 && y < k.W - 2 && y % 6 === 0) v.set(x, y, 0, KW_DARK); // sill along the snow
    }
  }
  if (wood) for (let y = 2; y < k.W - 2; y++) if (hashf(y >> 2, 5, 19) < 0.55) v.set(k.L - 2, y, Math.round(kickProfile(k.L - 1, k)), 0xf6faff, 3); // snow caught on the lip
  // the lip: a blue line so you can read where it ends; big airs get a hot stripe
  const lipC = size === 3 ? 0xff3d7f : 0x4fd8ff;
  for (let y = 2; y < k.W - 2; y++) v.set(k.L - 1, y, Math.round(kickProfile(k.L, k)) - 1 || k.H - 1, lipC, 2);
  for (let y = 2; y < k.W - 2; y++) v.set(k.L - 1, y, k.H - 1, lipC, 2);
  cueKicker(v, k, size, wood); // red chevrons on the ramp (58_cues)
  // marker sticks at the lip corners
  for (const y of [0, k.W - 1]) v.box(k.L - 1, y, k.H - 1, k.L, y + 1, k.H + 5, (x, yy, z) => z > k.H + 2 ? 0xff3d7f : 0x1b1b20);
  return v;
}
function vRail(len, mat) {
  const v = new Vox(len, 3, 11);
  const bar = mat === 'wood' ? 0x9a6a3c : 0xd2dbe6, post = mat === 'wood' ? 0x6a4a2c : 0x3a4250;
  for (let x = 1; x < len - 1; x += 18) v.box(x, 1, 0, x + 2, 2, 8, post);
  v.box(len - 3, 1, 0, len - 1, 2, 8, post);
  v.box(0, 0, 8, len, 3, 10, (x, y, z) => z === 9 && y === 1 ? (mat === 'wood' ? 0xb58450 : 0xf4f8fc) : bar);
  return v;
}
const RAIL_H = 9;
const _rails = {};
function railModel(len, mat) {
  const k = len + ':' + mat;
  if (!_rails[k]) { const m = vRail(len, mat).toModel({}); m.name = 'rail' + k; m.Nang = 64; _rails[k] = m; }
  return _rails[k];
}
const _kickers = {};
function kickerModel(size, wood) {
  const key = wood ? size + 'w' : size;
  if (!_kickers[key]) { const m = vKicker(size, wood).toModel({ grain: 0.03 }); m.name = 'kick' + key; m.Nang = 64; m.outline = 'soft'; _kickers[key] = m; }
  return _kickers[key];
}

// ----- furniture -----
function vGatePole(col, alt) {
  const v = new Vox(3, 12, 26);
  v.box(1, 1, 0, 2, 2, 26, 0x1b1b20);
  v.box(0, 1, 14, 3, 12, 25, (x, y, z) => ((y + z) >> 2) & 1 ? col : alt, 3);
  return v;
}
def('gate_hot', { N: 32, col: 1.5, shadow: true }, () => vGatePole(0xff3d7f, 0xf4f8fc));
def('gate_ice', { N: 32, col: 1.5 }, () => vGatePole(0x4fd8ff, 0x0f1420));
def('gate_fin', { N: 32, col: 1.5 }, () => vGatePole(0x0f1420, 0xf4f8fc));
def('netfence', { N: 48, col: [9, 1], knock: true }, () => { const v = new Vox(18, 1, 7); v.box(0, 0, 0, 18, 1, 7, (x, y, z) => (x === 0 || x === 17) ? 0x1b1b20 : ((x + z) & 1 ? 0xff8a2c : -1)); return v; });
def('pad', { N: 32, col: 4, knock: true }, () => { const v = new Vox(8, 8, 9); v.cyl(4, 4, 0, 9, 3.6, (x, y, z) => z > 6 ? 0xffd23f : 0xff3d7f); return v; });
// rail items (R token ~ suffix, 50_sim stepGrind): rail_bar, a bar across a rail on two posts, the hazard band along its
// beam (solid: hop it); rail_tok, a gold diamond token hung at hop height (take it with a hop). A course swaps its own
// in with def.railItems { bar, tok, tokName }.
def('rail_bar', { N: 48, shadow: true }, () => {
  const v = new Vox(5, 46, 30), HZ = (y) => ((y >> 2) & 1) ? 0xff8a2c : 0x1b1b20;
  for (const y of [1, 2, 43, 44]) for (let z = 0; z < 28; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, HZ(z));
  v.box(0, 0, 28, 5, 46, 30, 0xf4f8fc);
  for (let y = 3; y < 43; y++) for (let z = 20; z < 27; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, HZ(y));
  return v;
});
def('rail_tok', { N: 48, shadow: true }, () => {
  const v = new Vox(13, 13, 5);
  for (let x = 0; x < 13; x++) for (let y = 0; y < 13; y++) {
    const d = Math.abs(x - 6) + Math.abs(y - 6);
    if (d > 6) continue;
    for (let z = 0; z < 5; z++) if (d <= 6 - Math.abs(z - 2)) v.set(x, y, z, d >= 5 - Math.abs(z - 2) ? 0xb8862a : d < 2 && z === 4 ? 0xfff4c0 : 0xffd23f);
  }
  return v;
});
def('speaker', { N: 48, col: [4, 4] }, () => { const v = new Vox(8, 8, 18); v.box(1, 1, 0, 7, 7, 12, 0x1b1b20); v.cyl(4, 1, 3, 5, 2, 0x55555c, 3); v.cyl(4, 1, 8, 10, 1.5, 0x55555c, 3); v.box(0, 0, 12, 8, 8, 13, 0xf4f8fc); v.box(3, 3, 13, 5, 5, 18, 0x3a3a42); return v; });
def('lodge', { N: 96, col: [16, 11], night: true }, (n) => vHouse({ w: 32, d: 22, wallH: 10, roof: 'gable', wall: 0x6b4a30, trim: 0xf2efe6, band: 1, roofC: 0x3a3a42, door: 0xf2efe6, chimney: 1, seed: 31, snow: 0.95 }, n));
for (let i = 0; i < 6; i++) def('fan' + i, { N: 16, col: 2 }, () => vPerson(i + 2, i & 1, { hat: [0xff3d7f, 0x4fd8ff, 0xffd23f, 0xf4f8fc][i % 4] }));
for (let i = 0; i < 6; i++) def('fanup' + i, { N: 16, col: 2 }, () => vPerson(i + 2, 1, { hat: [0xff3d7f, 0x4fd8ff, 0xffd23f, 0xf4f8fc][i % 4] }));
