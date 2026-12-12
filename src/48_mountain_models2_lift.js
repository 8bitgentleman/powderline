// ==== 48_mountain_models2_lift.js ====
// The small mountain's real models, second batch: the coaster rails' trestle, the lift and the run's edge fence.
// Style, palette (MT) and helpers (mtPick, mtStamp) come from 48_mountain_models.js; read its banner first.
//   mt_frame_<a|b>      trestle under the twin coaster rails, one every 30 along the line. 18 x 22 x 8, no collision
//   mt_gondola_<a|b>    gondola cabin hanging in the air, its cable along x at z 39. 26 x 20 x 40, no collision
//   mt_pylon            lift pylon, arm along y, cables along x at y +-14.5 and z 45. 20 x 36 x 48, solid foot
//   mt_fence            low post and rail fence along x, set every 32. 32 x 5 x 10, no collision
// What shaped them:
//   - The renderer draws scenery over rails, whatever the height. So the frame has nothing in the two strips the rails
//     ride in: its beams stop either side of them, which reads as passing underneath.
//   - The cabin's underside is empty up to z 13: the baked shadow falls clear of it, and that is what makes it hang.
//     On a cable drawn by the engine, hang it 39 below the cable.

// ---------- trestle frame ----------
// The rails are 13 apart and 3 wide, centred on the frame: voxels 3-5 and 16-18 across. The strip left clear is one
// wider each side, because on a bend the rail (drawn 10 to 15 higher) slides sideways over the frame.
// c: legs, c2: crossbar. Reads from above as two A-shaped sides outside the rails and a beam between, over low ties.
// The ties are dark (an X of rods under the lamp read as a little person): the bright part of the line has to be the rails.
function vMtFrame(c, c2, seed, lampY) {
  const L = 18, W = 22, v = new Vox(L, W, 9), cD = shadeCol(c, 0.62), c2D = shadeCol(c2, 0.72);
  for (const x of [1, L - 3]) v.box(x, 7, 1, x + 2, 15, 2, (a, b) => b === 7 || b === 14 ? MT.ink : cD);
  for (const y of [7, 14]) v.box(3, y, 1, L - 3, y + 1, 2, cD);
  for (const y0 of [0, 20]) {
    const out = y0 ? 21 : 0;
    // feet: a stone pad under each end of the A, snow heaped against its outside
    for (const x of [0, L - 4]) {
      v.box(x, y0, 0, x + 4, y0 + 2, 1, MT.snowB, 3);
      v.box(x + 1, y0, 0, x + 3, y0 + 2, 2, mtPick(MT.stone, x + y0, seed));
    }
    v.box(3, out, 2, L - 3, out + 1, 3, cD);                                   // tie along the bottom
    for (let k = 0; k < 7; k++) for (const x of [1 + k, L - 3 - k]) v.box(x, out, 1 + k, x + 2, out + 1, 2 + k, c);
    v.box(7, y0, 0, 11, y0 + 2, 7, (x, y, z) => z < 1 ? MT.ink : x === 7 || x === 10 ? c : cD); // post, with a channel
    v.box(7, y0, 6, 11, y0 + 2, 8, c2);                                        // cap plate and its bolts
    for (const x of [7, 10]) v.set(x, out, 7, MT.cream);
  }
  // beam under the rails: only its middle is built, see above
  v.box(7, 7, 4, 11, 15, 6, (x, y, z) => z === 4 ? c2D : c2);
  v.box(7, 7, 6, 8, 15, 7, c2D); v.box(10, 7, 6, 11, 15, 7, shadeCol(c2, 1.1));  // an I-beam: flanges up, a channel between
  v.set(9, 21 - lampY, 6, MT.cream); v.set(9, 11, 6, MT.cream);
  v.box(8, lampY, 6, 10, lampY + 2, 8, MT.glow, 2);                                       // lamp
  return v;
}
def('mt_frame_a', { N: 64, col: 0, outline: 'soft' }, () => vMtFrame(MT.violet, MT.rose, 3, 12));
def('mt_frame_b', { N: 64, col: 0, outline: 'soft' }, () => vMtFrame(MT.rose, MT.violet, 5, 8));

// ---------- gondola cabin ----------
// A lit box with big windows on all four sides (it turns with its cable, so any side can face the camera), people at
// the glass, skis in a rack at each x end, snow on the roof and an arm up to the cable.
function vMtGondola(c, c2, seed) {
  const W = 26, D = 20, v = new Vox(W, D, 40), Z0 = 13, ZW = Z0 + 6, ZR = Z0 + 15, cD = shadeCol(c, 0.68), cL = shadeCol(c, 1.12);
  const inset = (z) => z === Z0 ? 3 : z === Z0 + 1 ? 2 : z > ZR - 2 ? 2 : 1;
  // somebody at the glass: h up from the sill, u across from the middle of the pane
  const face = (h, u, k) => {
    if (hashf(k, seed, 4) < 0.22) return null;
    const hat = [MT.rose, MT.cyan, MT.lemon, MT.violet, MT.tang][(hashf(k, seed, 5) * 5) | 0], up = hashf(k, seed, 6) < 0.35 ? 1 : 0;
    const coat = [0x2f7fd0, MT.tang, MT.violet, 0x3fa66b][(hashf(k, seed, 7) * 4) | 0], z = h - up;
    if (z < 2) return u > -2 && u < 2 ? coat : null;
    if (z < 4) return u > -2 && u < 2 ? 0xe8b88c : null;
    return z === 4 && u > -2 && u < 2 ? hat : null;
  };
  for (let z = Z0; z < ZR; z++) {
    const i = inset(z), h = z - Z0;
    for (let x = i; x < W - i; x++) for (let y = i; y < D - i; y++) {
      const ex = Math.min(x - i, W - 1 - i - x), ey = Math.min(y - i, D - 1 - i - y);
      if (ex + ey < 2) continue;                       // corners taken off
      if (ex > 2 && ey > 2) { v.set(x, y, z, MT.under); continue; }
      const onX = ex < ey, u = onX ? y - 10 : x - 13, span = onX ? D / 2 - i : W / 2 - i;
      let col = h < 2 ? MT.ink : h === 2 ? cD : h === 4 ? c2 : c, f = 1;
      if (z >= ZW && z < ZR - 1) {                     // window band: panes 6 wide between posts
        const n = onX ? 5 : 7, p = ((u + 70) % n), k = Math.floor((u + 70) / n) + (onX ? 20 : 0) + (x > 13 ? 7 : 0) + (y > 10 ? 3 : 0);
        if (ex + ey < 4 || p === 0 || Math.abs(u + 0.5) > span - 1) col = cL;
        else { const q = face(z - ZW, p - ((n + 1) >> 1), k); col = q != null ? q : z > ZR - 4 ? MT.glow : MT.glowD; f = q != null ? 3 : 2; }
      } else if (z === ZR - 1) col = cD;
      v.set(x, y, z, col, f);
    }
  }
  // doors on both long sides: a cream frame and a step
  for (const y of [1, D - 2]) { for (const x of [9, 16]) v.box(x, y, Z0 + 2, x + 1, y + 1, ZR - 1, MT.cream); v.box(10, y === 1 ? 0 : D - 2, Z0 + 1, 16, y === 1 ? 2 : D, Z0 + 2, MT.stone[0]); }
  // skis and boards stood in a rack on the x ends
  [[4, MT.lemon], [6, MT.rose], [8, MT.cream], [12, MT.violet], [14, MT.tang]].forEach(([y, k], j) => {
    for (const x of [0, W - 1]) v.box(x, y, Z0 + 3, x + 1, y + 1, Z0 + 10 + (j % 2), (a, b, z) => z === Z0 + 6 ? MT.ink : k === c ? MT.cream : k);
  });
  // roof: a rim in the cabin's colour, a deep snow cap rounding over it
  v.box(1, 1, ZR, W - 1, D - 1, ZR + 2, (x, y, z) => Math.min(x - 1, W - 2 - x) + Math.min(y - 1, D - 2 - y) < 2 ? -1 : z === ZR ? cD : c);
  for (let k = 0; k < 4; k++) {
    const i = [2, 2, 3, 5][k];
    v.box(i, i, ZR + 2 + k, W - i, D - i, ZR + 3 + k, (x, y) => Math.min(x - i, W - 1 - i - x) + Math.min(y - i, D - 1 - i - y) < 2 + (k > 1 ? 1 : 0) ? -1 : k === 0 ? MT.snowD : k === 1 ? MT.snowB : MT.snow, 3);
  }
  // hanger: a shoe through the snow, an arm, and the grip with its two wheels on the cable
  v.box(9, 8, ZR + 3, 17, 12, ZR + 7, (x, y, z) => z === ZR + 6 ? MT.stone[2] : MT.ink);
  v.box(12, 9, ZR + 6, 14, 11, 38, MT.stone[0]);
  v.box(8, 9, 37, 18, 11, 39, MT.ink);
  for (const x of [8, 15]) v.box(x, 8, 37, x + 3, 12, 40, (a, b, z) => a === x + 1 && z === 38 ? MT.cream : c);
  return v;
}
def('mt_gondola_a', { N: 48, col: 0, outline: 'soft' }, () => vMtGondola(MT.rose, MT.cream, 3));
def('mt_gondola_b', { N: 48, col: 0, outline: 'soft' }, () => vMtGondola(MT.cyan, MT.cream, 8));

// ---------- lift pylon ----------
// Solid, so it wears a crash pad in the hazard colours. Seen from above it is mostly arm and wheels: those get the detail.
function vMtPylon() {
  const W = 20, D = 36, v = new Vox(W, D, 48), cx = 10, cy = 18;
  v.cyl(cx, cy, 0, 3, t => 7.6 - t * 2.4, (x, y, z) => z ? MT.snow : MT.snowB, 3);
  v.box(5, 13, 0, 15, 23, 4, (x, y) => mtPick(MT.stone, (x >> 1) + (y >> 1) * 5, 2));
  for (const x of [6, 13]) for (const y of [14, 21]) v.set(x, y, 4, MT.ink);
  // mast: plates bolted every 7, a ladder up the back
  v.cyl(cx, cy, 4, 41, t => 3.3 - t * 1.1, (x, y, z) => z % 7 === 0 ? MT.stone[1] : MT.stone[2]);
  v.cyl(cx, cy, 4, 14, 4.6, (x, y, z) => ((Math.abs(x - 9.5) > Math.abs(y - 17.5) ? y + 1 : x) + z) % 6 < 3 ? MT.tang : MT.ink);
  v.cyl(cx, cy, 14, 15, 4.6, MT.snow, 3);
  for (let z = 13; z < 40; z++) { v.set(14, 16, z, MT.ink); v.set(14, 19, z, MT.ink); if (z % 3 === 0) v.box(14, 16, z, 15, 20, z + 1, MT.cream); }
  // struts out to the arm, then the arm: two beams with rungs between them and snow lying on top
  for (const s of [-1, 1]) for (const x of [8, 11]) v.line(x, cy + s * 2 - (s > 0 ? 1 : 0), 30, x, cy + s * 11 - (s > 0 ? 1 : 0), 39, MT.violet);
  v.box(7, 1, 39, 13, D - 1, 41, (x, y, z) => x === 7 || x === 12 ? MT.violet : y % 5 < 2 ? shadeCol(MT.violet, 0.75) : -1);
  v.box(7, 5, 41, 13, D - 5, 42, (x, y) => hashf(y >> 2, x > 9 ? 1 : 0, 7) < 0.6 && (x < 9 || x > 10) ? MT.snow : -1, 3);
  // wheel trains under the cables: a long beam, four wheels, a plank to stand on outside with its rail
  for (const y0 of [2, D - 5]) {
    v.box(1, y0, 41, W - 1, y0 + 3, 43, (x, y, z) => z === 41 ? MT.ink : MT.stone[1]);
    for (let k = 0; k < 4; k++) v.box(1 + k * 5, y0, 42, 4 + k * 5, y0 + 3, 45, (x, y, z) => x === 2 + k * 5 && z === 44 ? MT.cream : y === y0 + 1 && z === 44 ? MT.stone[2] : MT.rose);
    const o = y0 < 9 ? 0 : D - 1;
    v.box(2, o, 40, W - 2, o + 1, 41, MT.deck[0]); for (let x = 2; x < W - 2; x += 5) v.set(x, o, 41, MT.ink);
  }
  // head: a cap with snow, a lamp over it and one under each side of the arm
  v.box(6, 15, 40, 14, 21, 44, (x, y, z) => z > 42 ? MT.rose : MT.violet);
  v.box(6, 15, 44, 14, 21, 45, MT.snow, 3); v.box(9, 17, 45, 11, 19, 47, MT.ink); v.box(9, 17, 46, 11, 19, 48, MT.glow, 2);
  for (const y of [9, 26]) v.box(6, y, 38, 8, y + 2, 40, MT.glow, 2);
  return v;
}
def('mt_pylon', { N: 48, col: 6, outline: 'soft' }, () => vMtPylon());

// ---------- edge fence ----------
// Seen mostly from above and end on, so the rails lie side by side rather than one above the other, and the snow on
// them leaves a strip of wood showing. Split rails, so each bay sits a little off the next.
function vMtFence() {
  const W = 32, v = new Vox(W, 5, 10);
  for (let x = 0; x < W; x++) { const h = hashf(x >> 2, 3, 8); v.box(x, h < 0.5 ? 1 : 0, 0, x + 1, h < 0.3 ? 4 : 5, 1, MT.snowB, 3); }
  for (let b = 0; b < 4; b++) {
    const x0 = b * 8, j = b % 2, tone = mtPick(MT.log, b, 4);
    v.box(x0, 1 - j, 2, x0 + 8, 2 - j, 4, MT.log[1]);                                          // low rail, on the run side
    v.box(x0, 1, 5 + j, x0 + 8, 4, 7 + j, (x, y, z) => y === 1 ? shadeCol(tone, 1.15) : tone); // top rail
    v.box(x0 + 3, 2, 7 + j, x0 + 8, 4, 8 + j, (x, y) => y === 2 && hashf(x >> 1, b, 9) < 0.5 ? -1 : MT.snow, 3);
  }
  for (let b = 0; b < 4; b++) {
    const x0 = b * 8, h = 9 - (hashf(b, 2, 6) < 0.4 ? 1 : 0);
    v.box(x0, 1, 0, x0 + 3, 4, h, (x, y, z) => z === h - 1 ? MT.log[2] : z % 4 === 3 ? MT.beam : MT.logD);
    v.box(x0 + 1, 2, h, x0 + 3, 4, h + 1, MT.snow, 3);
  }
  v.box(17, 0, 5, 18, 1, 7, MT.glow, 2); v.set(17, 0, 7, MT.ink); // one lantern to a length
  return v;
}
def('mt_fence', { N: 48, col: 0, outline: 'soft' }, () => vMtFence());
