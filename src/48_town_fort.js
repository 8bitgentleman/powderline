// ==== 48_town_fort.js ====
// Star Fort Start (town piece `fort`, rule: commit). Idea from tile 9 of project files city/ideas_capital.png (a run that
// starts in a big building's courtyard and launches straight into a long jump); ours is our own generic star fort, built
// from nothing in the reference: low thick stone ramparts with pointed bastions, a frozen moat, a vaulted gate.
// As the player meets it (downhill is up the screen):
//   0-880     the parade ground, under lanterns at night: a stone-paved avenue down the middle, the ramparts' inner
//             slopes as quarter-pipe walls both sides (painted as masonry), the flagstaff with its cannon ring in the
//             middle (ride round it, a curved gold rail hugs its left), cannon batteries and powder kegs, a keep with a
//             bell tower on each side, crowd on the walls.
//   880-1000  THE CHOICE, both lines visible from the flagstaff: the MEGA kicker (K4) in the middle is a timber ramp
//             built up against the curtain wall; it throws you over the wall, the frozen moat and its far bank. Left,
//             the vaulted gate tunnel: ride under the arch, down the ramp and over the moat bridge (slower, safe).
//             The curtain wall itself is solid all the way across (segments chained so there is no gap), so once you
//             are on the kicker's lane there is no way out but up: that is the commit.
//   1000-1180 the moat: a pit across the whole run (Y) with a bridge gap at the gate lane, drawn as an ice-choked lead
//             (the room's water option: dark water packed with floes, 60_render.js waterPaint), not a rock canyon.
//   1180-2000 the glacis: down past the two corner bastions (cannons, sentry boxes on their points), a redan (a V of
//             rampart pointing uphill) splits the run with a curved rail along each arm, palisade rails at the
//             edges, out through the outer gate pillars into the link.
// It works as a course's first room: the start sits in the courtyard and the run-in to the K4 is ~800 units.
// Models (all new, tn_fort_*):
//   tn_fort_wall      curtain wall segment 24 x 18 x 16: battered ashlar, cordon moulding, parapet with an embrasure,
//                     snow on the walk and the parapet, hazard band at its foot. Chained across the run as a solid wall
//   tn_fort_bastion   a pointed bastion 88 x 72 x 20: arrowhead plan, battered faces, parapet, a domed sentry box on its
//                     point, two cannons on the terreplein, a lantern
//   tn_fort_gate      the gatehouse 86 x 28 x 36: two towers and a vaulted tunnel, pediment with our own star badge,
//                     a little belfry, lit lamps either side of the arch (look only: OB_NOCOL|OB_OVER, rider passes under)
//   tn_fort_pier      a gate tower's foot: the solid bit either side of the tunnel mouth (bollard with hazard band)
//   tn_fort_cannon    a cannon on its wheeled carriage with snow on the barrel
//   tn_fort_keep      a stone keep/chapel with a bell tower, snowy roofs, lit windows, a door with a lamp
//   tn_fort_mast      the flagstaff on a stepped plinth, a long pennant in our colours, lamps at its corners
//   tn_fort_kegs      a stack of powder kegs (small solid)
// Surprises: model colliders are circles (0.7 x the larger half-size), so the wall is chained every 20 units to have no
// gap. The moat is the engine's water look for holes (room water, floes 0.9).

const TN_FORT_STONE = [0xb9b3c4, 0xa8a2b6, 0xc4bed0], TN_FORT_DARK = 0x8a8499, TN_FORT_MORT = 0x968fa6;
const TN_FORT_WOOD = [0x8c5a34, 0x7e4f2c, 0x9a663c], TN_FORT_IRON = 0x2f2c3c, TN_FORT_IRONL = 0x4a4660;
// ashlar: blocks 6 long and 3 tall in staggered courses; a tone per block, joints in mortar
function tnFortAshlar(u, z, seed) {
  const row = Math.floor(z / 3), k = u + (row & 1) * 3;
  if (z % 3 === 2 && hashf(Math.floor(k / 6), row, seed + 1) < 0.7) return TN_FORT_MORT;
  if (((k % 6) + 6) % 6 === 0) return TN_FORT_MORT;
  return mtPick(TN_FORT_STONE, Math.floor(k / 6) * 7 + row * 31, seed);
}
// the hazard foot band on built solids (visual language: tangerine + ink checks)
function tnFortBand(v, z1) {
  return v.paint((x, y, z, c, top, side) => side && !top && z < z1 ? ((((x + y + z) >> 1) & 1) ? TN.tang : TN.ink) : null);
}
function tnFortSnowCap(v, x, y, z, rim) { v.set(x, y, z, rim ? TN.snowB : TN.snow, 3); }

function vTnFortWall() {
  const W = 24, D = 18, H = 16, v = new Vox(W, D, H + 2);
  const yOut = (z) => D - Math.floor(z / 4); // battered outer face (+y, the moat side)
  for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
    if (y >= yOut(z)) continue;
    if (z >= 12 && y < 9) continue; // the wall walk, open on top
    if (z >= 13 && y >= 9 && ((x + 2) % 12) < 4) continue; // embrasures, two a segment
    let c = tnFortAshlar(y >= yOut(z) - 1 ? x : x + y * 0, z, 3 + (y > 9 ? 1 : 0));
    if (z === 9 && y >= yOut(z) - 2) c = 0xd8d2e2; // the cordon: a pale round moulding round the outer face
    if (z === 8 && y === yOut(z) - 1) c = TN_FORT_DARK;
    v.set(x, y, z, c);
  }
  // snow: thick on the walk and the parapet top, a blue rim at the edges, drifted into the embrasure
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < 9; y++) { tnFortSnowCap(v, x, y, 12, y === 0 || y === 8); if (y > 1 && y < 7 && hashf(x >> 2, y, 5) < 0.5) tnFortSnowCap(v, x, y, 13, false); }
    for (let y = 9; y < yOut(15); y++) {
      if (((x + 2) % 12) < 4) { v.set(x, y, 12, TN_FORT_DARK); tnFortSnowCap(v, x, y, 13, true); continue; }
      tnFortSnowCap(v, x, y, 16, y === 9 || y === yOut(15) - 1);
      if (y > 9 && y < yOut(15) - 1 && hashf(x >> 1, y, 9) < 0.6) tnFortSnowCap(v, x, y, 17, true);
    }
  }
  // icicles under the cordon
  for (let x = 1; x < W; x += 3) { const n = 1 + ((hashf(x, 2, 4) * 3) | 0); for (let k = 0; k < n; k++) v.set(x, yOut(8), 8 - k, TN.ice, 1); }
  // a little iron lamp bracket on the inner face, lit
  v.box(4, 0, 8, 6, 1, 10, TN_FORT_IRON); v.box(4, 0, 10, 6, 1, 12, MT.glow, 2);
  return tnFortBand(v, 3);
}

function vTnFortBastion() {
  const W = 88, D = 72, H = 18, cx = 44, v = new Vox(W, D, H + 18);
  // plan: a flank block (y < 16) and the arrowhead pointing +y; battered by 1 per 4 up
  const half = (y, z) => (y < 22 ? cx : cx - (y - 22) * 0.9) - Math.floor(z / 4);
  const inside = (x, y, z) => y < D - Math.floor(z / 4) * 0 && Math.abs(x + 0.5 - cx) < half(y, z) && y < D - 1;
  for (let z = 0; z < H; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y, z)) continue;
    const edge = !inside(x - 1, y, z) || !inside(x + 1, y, z) || !inside(x, y + 1, z) || y === 0;
    if (z >= 14 && !(edge || !inside(x - 2, y, z) || !inside(x + 2, y, z) || !inside(x, y + 2, z) || y < 2)) continue; // terreplein inside the parapet
    let c = tnFortAshlar(x + y, z, 11);
    if (z === 10 && edge) c = 0xd8d2e2;
    // the point is quoined: long and short blocks in a darker stone up the arris
    if (y > D - 10 && Math.abs(x + 0.5 - cx) < 3) c = (Math.floor(z / 3) & 1) ? TN_FORT_DARK : 0xcac4d6;
    v.set(x, y, z, c);
  }
  // snow: the terreplein floor at 14, the parapet top
  for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y, H - 1)) { if (inside(x, y, 13)) tnFortSnowCap(v, x, y, 14, !inside(x, y, 14)); continue; }
    if (!v.get(x, y, H - 1)) { tnFortSnowCap(v, x, y, 14, false); continue; }
    tnFortSnowCap(v, x, y, H, !inside(x - 1, y, H - 1) || !inside(x + 1, y, H - 1) || !inside(x, y + 1, H - 1));
    if (hashf(x >> 1, y >> 1, 21) < 0.45 && inside(x - 1, y, H - 1) && inside(x + 1, y, H - 1)) tnFortSnowCap(v, x, y, H + 1, true);
  }
  // sentry box on the point: round, domed, a lit slit, snow on the dome
  const sy = D - 7;
  v.cyl(cx, sy, H, H + 11, 4.2, (x, y, z) => z === H + 6 ? 0xd8d2e2 : mtPick(TN_FORT_STONE, z, 4));
  v.ell(cx, sy, H + 11, 4.6, 4.6, 3.6, (x, y, z) => z >= H + 12 ? TN.snow : TN.snowB, 3);
  v.box(cx - 1, sy + 3, H + 5, cx + 1, sy + 5, H + 9, MT.glow, 2);
  v.box(cx - 1, sy - 5, H, cx + 1, sy - 3, H + 6, TN.ink);
  // two cannons on the terreplein, looking out of the faces
  mtStamp(v, vTnFortCannon(), 18, 30, 14, 0); mtStamp(v, vTnFortCannon(), 58, 30, 14, 0);
  // a lantern on a post at the gorge (the open back)
  v.box(cx - 1, 6, 14, cx + 1, 8, 24, TN_FORT_IRON); v.box(cx - 2, 5, 24, cx + 2, 9, 28, MT.glow, 2); v.box(cx - 2, 5, 28, cx + 2, 9, 29, TN.snow, 3);
  return tnFortBand(v, 3);
}

function vTnFortCannon() {
  // barrel along +y (the muzzle), wheels on both x sides, the trail behind on the ground
  const v = new Vox(12, 22, 11);
  for (let y = 0; y < 9; y++) v.box(4, y, 0, 8, y + 1, 2 + (y >> 2), mtPick(TN_FORT_WOOD, y >> 2, 5)); // trail
  v.box(3, 8, 1, 9, 15, 5, (x, y, z) => mtPick(TN_FORT_WOOD, x + z, 7)); // cheeks
  for (const x of [1, 10]) for (let y = 7; y < 16; y++) for (let z = 0; z < 9; z++) { // spoked wheels
    const d = Math.hypot(y + 0.5 - 11.5, z + 0.5 - 4.5);
    if (d < 4.6) v.set(x, y, z, d > 3.6 ? TN_FORT_IRON : (Math.abs(y + 0.5 - 11.5) < 0.8 || Math.abs(z + 0.5 - 4.5) < 0.8) ? TN_FORT_WOOD[0] : d < 1.2 ? TN_FORT_IRONL : null);
  }
  v.box(2, 11, 4, 10, 12, 5, TN_FORT_IRON); // axle
  for (let y = 6; y < 22; y++) { const r = y < 9 ? 2.6 : y > 19 ? 2 : 2.4 - (y - 9) * 0.04; v.ell(6, y + 0.5, 7, r, 0.6, r, (x, yy, z) => z >= 8 ? TN_FORT_IRONL : TN_FORT_IRON); }
  v.box(5, 21, 6, 7, 22, 8, 0x14121c); // the bore
  v.box(4, 9, 10, 8, 19, 11, TN.snow, 3); v.box(5, 12, 10, 7, 16, 11, TN.snowB, 3); // snow along the barrel
  return v;
}

function vTnFortGate() {
  const W = 86, D = 28, H = 34, v = new Vox(W, D, H + 8), T = 20, gx0 = T, gx1 = W - T, AH = 18;
  const archTop = (x) => { const u = (x + 0.5 - W / 2) / ((gx1 - gx0) / 2); return u * u >= 1 ? 0 : 12 + Math.sqrt(1 - u * u) * (AH - 12); };
  for (let z = 0; z < 26; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
    const tunnel = x >= gx0 && x < gx1 && z < archTop(x);
    if (tunnel) { if (y === 0 || y === D - 1) continue; if (z < archTop(x) - 1 && x > gx0 && x < gx1 - 1) continue; v.set(x, y, z, (Math.floor(y / 4) & 1) ? 0x6e6880 : 0x7b748e); continue; } // the vault's ribs
    let c = tnFortAshlar(y === 0 || y === D - 1 ? x : y, z, 31);
    // the arch ring: voussoirs in pale stone, a keystone
    if ((y === 0 || y === D - 1) && x >= gx0 - 3 && x < gx1 + 3 && z >= archTop(Math.min(Math.max(x, gx0), gx1 - 1)) && z < archTop(Math.min(Math.max(x, gx0), gx1 - 1)) + 3 && z >= 10) c = (Math.floor(x / 3) & 1) ? 0xd8d2e2 : 0xc8c2d4;
    if ((y === 0 || y === D - 1) && Math.abs(x + 0.5 - W / 2) < 2.5 && z >= AH && z < AH + 4) c = 0xe8e2f0;
    if (z === 22) c = 0xd8d2e2; // cornice
    v.set(x, y, z, c);
  }
  // the towers rise above, with a parapet each, and a pediment over the arch with the badge: a lemon star on violet
  for (const tx of [0, W - T]) {
    for (let z = 26; z < H; z++) for (let y = 1; y < D - 1; y++) for (let x = tx + 1; x < tx + T - 1; x++) {
      const e = x === tx + 1 || x === tx + T - 2 || y === 1 || y === D - 2;
      if (!e && z > 26) continue;
      if (e && z >= H - 3 && ((x + y) % 4 < 2)) continue; // crenels
      v.set(x, y, z, tnFortAshlar(x + y, z, 33));
    }
    for (let y = 2; y < D - 2; y++) for (let x = tx + 2; x < tx + T - 2; x++) tnFortSnowCap(v, x, y, 27, false);
    for (let y = 1; y < D - 1; y++) for (let x = tx + 1; x < tx + T - 1; x++) if (v.get(x, y, H - 1) && !v.get(x, y, H)) tnFortSnowCap(v, x, y, H, true);
    // lamp each side of the arch on both faces
    for (const y of [-1, D]) { const lx = tx === 0 ? gx0 - 4 : gx1 + 3; v.box(lx, Math.max(0, y), 12, lx + 1, Math.min(D, y + 1), 16, MT.glow, 2); }
    // a slit window on each face, lit
    for (const y of [0, D - 1]) v.box(tx + 9, y, 15, tx + 11, y + 1, 20, MT.glowD, 2);
  }
  for (let y = 0; y < D; y++) for (let x = T; x < W - T; x++) {
    // the roof, seen from above: our badge, a lemon star on a violet disc in a pale ring, swept out of the snow
    const dx = x + 0.5 - W / 2, dy = y + 0.5 - D / 2, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), st = 4 + 4.5 * Math.pow(Math.abs(Math.cos(a * 2.5)), 3);
    if (r < st && r < 10) v.set(x, y, 26, TN.lemon, 3); else if (r < 10.5) v.set(x, y, 26, TN.violet, 3); else if (r < 12) v.set(x, y, 26, 0xd8d2e2, 3);
    else tnFortSnowCap(v, x, y, 26, y === 0 || y === D - 1);
  }
  // pediment (triangle) on both faces, the badge in it
  for (const y of [0, 1, D - 2, D - 1]) for (let x = T + 2; x < W - T - 2; x++) {
    const hz = 26 + Math.floor((Math.min(x - T - 2, W - T - 3 - x)) * 0.45);
    for (let z = 26; z <= hz; z++) {
      const dx = x + 0.5 - W / 2, dz = z - 30.5, ang = Math.atan2(dz, dx), r = Math.hypot(dx, dz), star = 2.2 + 1.6 * Math.abs(Math.cos(ang * 2.5));
      const face = y === 0 || y === D - 1;
      v.set(x, y, z, face && r < star ? TN.lemon : face && r < 4.6 ? TN.violet : z === hz ? 0xd8d2e2 : tnFortAshlar(x, z, 35));
    }
    if (y === 0 || y === D - 1) for (let x = T + 2; x < W - T - 2; x++) { const hz = 26 + Math.floor((Math.min(x - T - 2, W - T - 3 - x)) * 0.45); tnFortSnowCap(v, x, y + (y ? -1 : 1), hz + 1, true); }
  }
  // belfry on the ridge: posts, a bell, a little snowy roof
  const bx = W / 2 - 3, by = D / 2 - 3;
  for (const [px, py] of [[0, 0], [5, 0], [0, 5], [5, 5]]) v.box(bx + px, by + py, 27, bx + px + 1, by + py + 1, 35, TN_FORT_WOOD[1]);
  v.ell(W / 2, D / 2, 31, 1.8, 1.8, 2, 0xc89a3c);
  v.box(bx - 1, by - 1, 35, bx + 7, by + 7, 37, TN.snow, 3); v.box(bx, by, 37, bx + 6, by + 6, 38, TN.snowB, 3);
  return tnFortBand(v, 3);
}

function vTnFortPier() {
  const v = new Vox(12, 12, 10);
  v.box(1, 1, 0, 11, 11, 7, (x, y, z) => tnFortAshlar(x + y, z, 41));
  v.box(0, 0, 7, 12, 12, 9, 0xd8d2e2);
  v.box(1, 1, 9, 11, 11, 10, TN.snow, 3);
  return tnFortBand(v, 3);
}

function vTnFortKeep() {
  const W = 40, D = 34, v = new Vox(W, D, 62), WZ = 22;
  // nave/keep block with a pitched roof (ridge along x), bell tower at the +x end (both ends get detail)
  for (let z = 0; z < WZ; z++) for (let y = 4; y < D - 4; y++) for (let x = 2; x < 28; x++) {
    const e = x === 2 || x === 27 || y === 4 || y === D - 5; if (!e) continue;
    let c = tnFortAshlar(x + y, z, 51), f = 1;
    const u = y === 4 || y === D - 5 ? x : y, p = ((u - 4) % 8 + 8) % 8;
    if (z >= 8 && z < 16 && p >= 3 && p < 6 && u > 5 && u < (y === 4 || y === D - 5 ? 26 : D - 6)) { c = z >= 13 || p === 4 ? MT.glowD : MT.glow; f = 2; if (z === 8 || z === 15) { c = 0xd8d2e2; f = 1; } }
    if (x === 2 && Math.abs(y + 0.5 - D / 2) < 3 && z < 11) { c = z === 10 || Math.abs(y + 0.5 - D / 2) > 2 ? 0xd8d2e2 : TN.rose; f = 1; } // door at the -x end
    v.set(x, y, z, c, f);
  }
  v.box(3, 5, 1, 27, D - 5, WZ, TN.ink); // inside (dark, unseen)
  const cy = D / 2;
  for (let x = 0; x < 30; x++) for (let y = 1; y < D - 1; y++) {
    const rz = WZ + Math.floor((cy - Math.abs(y + 0.5 - cy)) * 0.8);
    for (let z = WZ; z < rz; z++) v.set(x, y, z, x === 0 || x === 29 ? tnFortAshlar(y, z, 53) : 0x5a4a62);
    tnFortSnowCap(v, x, y, rz, y < 2 || y > D - 3 || x === 0 || x === 29); tnFortSnowCap(v, x, y, rz + 1, hashf(x >> 2, y >> 1, 3) < 0.3);
    if ((y === 1 || y === D - 2) && x % 3 === 1) v.set(x, y, WZ - 1 - ((hashf(x, y, 8) * 3) | 0), TN.ice);
  }
  // round gable window at -x, lit
  v.ell(0, cy, WZ + 6, 1, 3, 3, MT.glow, 2);
  // bell tower: square, open belfry, pyramid cap of snow
  const tx0 = 28, tx1 = 40, ty0 = cy - 6, ty1 = cy + 6;
  for (let z = 0; z < 46; z++) for (let y = ty0; y < ty1; y++) for (let x = tx0; x < tx1; x++) {
    const e = x === tx0 || x === tx1 - 1 || y === ty0 || y === ty1 - 1; if (!e) continue;
    if (z >= 36 && z < 43 && !((x === tx0 || x === tx1 - 1) && (y === ty0 || y === ty1 - 1)) && !(x === tx0 + 1 || x === tx1 - 2 || y === ty0 + 1 || y === ty1 - 2)) continue; // open belfry
    let c = z === 35 || z === 43 ? 0xd8d2e2 : tnFortAshlar(x + y, z, 55), f = 1;
    if (z >= 24 && z < 30 && (x === tx1 - 1) && Math.abs(y + 0.5 - cy) < 2) { c = MT.glow; f = 2; }
    if (z >= 26 && z < 32 && (y === ty0 || y === ty1 - 1) && Math.abs(x + 0.5 - (tx0 + tx1) / 2) < 2) { c = 0xfff1dc; f = 2; } // clock face, lit
    v.set(x, y, z, c, f);
  }
  v.ell((tx0 + tx1) / 2, cy, 39, 2.2, 2.2, 2.6, 0xc89a3c);
  for (let z = 44; z < 58; z++) { const r = (58 - z) * 0.48; for (let y = ty0 - 1; y < ty1 + 1; y++) for (let x = tx0 - 1; x < tx1 + 1; x++) if (Math.abs(x + 0.5 - (tx0 + tx1) / 2) < r && Math.abs(y + 0.5 - cy) < r) v.set(x, y, z, Math.abs(x + 0.5 - (tx0 + tx1) / 2) > r - 1.2 || Math.abs(y + 0.5 - cy) > r - 1.2 ? TN.snowB : TN.snow, 3); }
  v.box((tx0 + tx1) / 2 - 0.5, cy - 0.5, 58, (tx0 + tx1) / 2 + 0.5, cy + 0.5, 62, TN.lemon);
  return tnFortBand(v, 3);
}

function vTnFortMast() {
  const v = new Vox(30, 17, 62), cx = 7, cy = 8;
  for (let k = 0; k < 3; k++) v.box(1 + k * 2, 2 + k * 2, k * 3, 14 - k * 2, 15 - k * 2, k * 3 + 3, (x, y, z) => tnFortAshlar(x + y * 2, z + k, 61));
  for (let k = 0; k < 3; k++) for (let y = 2 + k * 2; y < 15 - k * 2; y++) for (let x = 1 + k * 2; x < 14 - k * 2; x++) if (!v.get(x, y, k * 3 + 3)) tnFortSnowCap(v, x, y, k * 3 + 3, k === 2 ? false : x === 1 + k * 2 || x === 13 - k * 2 || y === 2 + k * 2 || y === 14 - k * 2);
  v.box(cx - 1, cy - 1, 9, cx + 1, cy + 1, 60, TN_FORT_IRONL); v.box(cx - 1, cy - 1, 60, cx + 1, cy + 1, 62, TN.lemon, 2);
  // the pennant: long, swallow-tailed, our stripes (violet, lemon, rose) across its width, streaming off the mast toward +x
  // and drooping a little, so from above you see its face, not its edge
  for (let x = cx + 1; x < 30; x++) for (let y = 1; y < 16; y++) {
    const u = x - cx - 1, half = 7 - u * 0.15, w = y + 0.5 - cy - Math.round(Math.sin(u * 0.4) * 1.5);
    if (Math.abs(w) > half) continue;
    if (u > 15 && Math.abs(w) < (u - 15) * 0.8) continue; // swallow tail
    const band = w < -2 ? TN.violet : w < 2 ? TN.lemon : TN.rose, z = 56 - Math.floor(u / 6) + ((u >> 2) & 1);
    v.set(x, y, z, u === 0 ? TN_FORT_IRONL : band);
  }
  // lamps on the plinth's corners
  for (const [x, y] of [[1, 2], [13, 2], [1, 14], [13, 14]]) { v.box(x, y, 3, x + 1, y + 1, 8, TN_FORT_IRON); v.box(x, y, 8, x + 1, y + 1, 10, MT.glow, 2); }
  return tnFortBand(v, 2);
}

function vTnFortKegs() {
  const v = new Vox(14, 10, 10);
  for (const [x, y, z] of [[1, 1, 0], [7, 1, 0], [4, 1, 5]]) for (let k = 0; k < 8; k++) {
    for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { const d = Math.hypot(a + 0.5 - 3, b + 0.5 - 2.5) * (k === 0 || k === 7 ? 1 : 0.9); if (d < 2.9) v.set(x + a, y + k, z + b, k === 1 || k === 6 ? TN_FORT_IRON : d > 2.3 ? TN_FORT_WOOD[k % 3] : TN_FORT_WOOD[1]); }
  }
  v.box(5, 1, 9, 9, 9, 10, TN.snow, 3);
  return v;
}

def('tn_fort_wall', { N: 48, col: [12, 8], outline: 'soft' }, () => vTnFortWall());
def('tn_fort_bastion', { N: 48, col: [32, 26], outline: 'soft' }, () => vTnFortBastion());
def('tn_fort_gate', { N: 48, col: 0, outline: 'soft' }, () => vTnFortGate());
def('tn_fort_pier', { N: 24, col: 6, outline: 'soft' }, () => vTnFortPier());
def('tn_fort_cannon', { N: 24, col: 6, outline: 'soft' }, () => vTnFortCannon());
def('tn_fort_keep', { N: 48, col: [20, 15], outline: 'soft' }, () => vTnFortKeep());
def('tn_fort_mast', { N: 32, col: 7, outline: 'soft' }, () => vTnFortMast());
def('tn_fort_kegs', { N: 24, col: 5, outline: 'soft' }, () => vTnFortKegs());

// ---------- the room ----------
const TN_FORT = {
  HW: 190,          // courtyard half-width
  WALL: 960,        // the curtain wall's line (ds)
  GATE: -140,       // the gate lane's lat
  GW: 24,           // half its opening
  MOAT0: 1010, MOAT: 150, // the moat pit: start ds and length
  LEN: 2200,
};
townPiece({
  id: 'fort', name: 'Star Fort Start', rule: 'commit', tod: 'night', len: TN_FORT.LEN, w: 380,
  what: 'Start in a star fort\'s parade ground and choose before the wall: the mega kicker launches you over the rampart and the frozen moat, or the gate tunnel and the moat bridge take you round, slower. The wall is solid, so the kicker lane is a commitment.',
  build() {
    const F = TN_FORT, rows = [], rnd = mulberry32(919);
    const put = (m, ds, lat, rot, o) => rows.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
    const X = Math.PI / 2;
    // ---- the curtain wall across the run, a gap at the gate lane. Segments are 24 long; chained every 20 so their
    // circle colliders (r 8.4 + rider 4) overlap: no way through but the gate or the air
    const g0 = F.GATE - F.GW - 20, g1 = F.GATE + F.GW + 20; // the gatehouse spans these (its towers)
    for (let l = -F.HW - 60; l <= F.HW + 60; l += 20) if (l < g0 - 6 || l > g1 + 6) put('tn_fort_wall', F.WALL, l, X);
    put('tn_fort_gate', F.WALL, F.GATE, X, { fl: OB_NOCOL | OB_OVER });
    for (const sd of [-1, 1]) put('tn_fort_pier', F.WALL - 8, F.GATE + sd * (F.GW + 8), 0);
    for (const sd of [-1, 1]) put('tn_fort_pier', F.WALL + 12, F.GATE + sd * (F.GW + 8), 0);
    // bastions at the corners, pointing down the run, standing out past the moat
    put('tn_fort_bastion', F.WALL + 10, -F.HW - 36, -X); put('tn_fort_bastion', F.WALL + 30, F.HW + 8, -X);
    // ---- the parade ground
    // flagstaff and its cannon ring in the middle
    put('tn_fort_mast', 400, 0, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; put('tn_fort_cannon', 400 + Math.cos(a) * 22, Math.sin(a) * 22, a - X); }
    // the ramparts' inner slopes (the Q walls) carry the walk on top: cannons in a battery along each, lamps, crowd
    for (const sd of [-1, 1]) {
      for (let d = 160; d < 840; d += 70) put('tn_fort_cannon', d, sd * (F.HW + 14), sd < 0 ? -X : X);
      for (let d = 195; d < 840; d += 140) put('lanternpost', d, sd * (F.HW + 6), 0);
      for (let d = 130; d < 860; d += 9) if (rnd() < 0.45) put('fan' + ((rnd() * 6) | 0), d, sd * (F.HW + 24 + rnd() * 10), rnd() * TAU);
      for (let d = 150; d < 860; d += 24) put('tn_fort_wall', d, sd * (F.HW + 44), sd < 0 ? Math.PI : 0); // the rampart's parapet, outer
      put('tn_fort_keep', 105, sd * 128, sd < 0 ? Math.PI : 0); // the chapel and the keep flank the start
      put('mt_flag_' + (sd < 0 ? 'c' : 'm'), 120, sd * (F.HW - 6), X); put('mt_flag_' + (sd < 0 ? 'o' : 'r'), 860, sd * (F.HW - 6), X);
    }
    // the right corner of the curtain, past the launch decks: a keep and its powder store
    put('tn_fort_keep', 905, 158, X); put('tn_fort_kegs', 880, 122, 0.4); put('tn_fort_kegs', 885, -206, 1.2);
    // kegs and a lantern line along the avenue
    for (const [d, l] of [[250, -70], [560, 75], [620, -85], [740, 90]]) put('tn_fort_kegs', d, l, rnd() * TAU);
    for (let d = 140; d < 860; d += 120) { put('lanternpost', d, -48, 0); put('lanternpost', d + 60, 48, 0); }
    // the gate lane: a lantern either side of its approach, crowd at the tunnel
    for (let d = 760; d < 940; d += 45) { put('lanternpost', d, F.GATE - 40, 0); put('lanternpost', d, F.GATE + 40, 0); }
    // ---- the moat: the bridge lane's posts, the far bank's crowd and lamps
    for (let d = F.MOAT0 + 4; d < F.MOAT0 + F.MOAT; d += 22) for (const sd of [-1, 1]) put('tn_fort_pier', d, F.GATE + sd * (F.GW + 6), 0, { fl: OB_NOCOL });
    // ---- the glacis: the redan (a V of rampart pointing uphill) in the middle, palisade rails, outer gate
    // the outer works: two ravelins (pointed outworks) squeeze the glacis into a neck; walls run back from them to the edge
    const RD = 1720;
    for (const sd of [-1, 1]) {
      put('tn_fort_bastion', RD, sd * 158, -X);
      for (let k = 1; k < 4; k++) put('tn_fort_wall', RD - 30 - k * 4, sd * (150 + k * 20), X);
    }
    for (const sd of [-1, 1]) {
      for (let d = 1250; d < 2150; d += 110) put('lanternpost', d, sd < 0 ? -182 : 162, 0);
      for (let d = 1300; d < 2100; d += 11) if (rnd() < 0.35) put('fan' + ((rnd() * 6) | 0), d, sd * (165 + rnd() * 20), rnd() * TAU);
      put('tn_fort_pier', 2140, sd * 136, 0); put('tn_fort_pier', 2156, sd * 136, 0);
      for (let d = 1260; d < 2160; d += 40) put(rnd() < 0.5 ? 'snowspruce' + ((rnd() * 3) | 0) : 'snowpine', d + rnd() * 20, sd * (210 + rnd() * 60), rnd() * 4);
    }
    const ev = [
      [0, `w${F.HW * 2} g0.18 t:pack`], [1350, 'g0.3'],
      // ramparts' inner slopes: quarter-pipe walls both sides of the parade ground
      [140, 'Q700l:34 Q700r:34'],
      // round the flagstaff: a gold rail hugs its left, a little kicker to its right
      [300, 'R200@-30,-52,-58,-46,-24^b:gold'], [330, 'K1@70'],
      // two curving rails toward the choice, one each side of the avenue (the left one lets you off in the gate lane,
      // inside its lantern rows: it ended on the inner row's line and threw riders into the lanterns)
      [520, 'R220@-60,-84,-108,-126^2,6,8,4:gold'], [560, 'R200@100,92,78,70^2,6,8,4:gold'],
      // the choice: the mega kicker against the wall; the gate lane on the left
      [850, 'K3w@-4 K3w@70'],
      // the moat: a pit across the run with the bridge gap at the gate lane
      [F.WALL - 16, `Pportcs@${F.GATE}`], // a portcullis at the gate tunnel's mouth (48_movers.js): the safe line is timed too
      [F.MOAT0, `Y${F.MOAT}:30@-600,${F.GATE - F.GW} Y${F.MOAT}:30@${F.GATE + F.GW},600`],
      [F.MOAT0 + F.MOAT + 40, 'w300'],
      // the glacis: a curved rail along each arm of the redan, a kicker in the lee of the left arm
      [1240, 'R260@-20,-46,-70,-64^2,6,8,3:wood'], [1250, 'R240@60,84,96,80^2,6,8,3:wood'], [1450, 'K1@-90'], [1470, 'R200@100,90,84,96^b:gold'],
      [RD - 160, 'w220'], [RD - 60, 'R240@-50,-30,10,40,46^2,7,9,9,3:gold'], [RD + 200, 'K1@-30'],
      [1380, 'o8'], [RD + 240, 'o10'], [RD + 160, 'w300'], [2000, 'w260'],
    ];
    // ---- ground: the paved avenue down the middle, stone setts in the snow; masonry on the rampart slopes
    const paint = (ds, lat, cs) => {
      const al = Math.abs(lat);
      if (ds > 60 && ds < F.WALL - 10 && al < 34) {
        const u = Math.floor((lat + 1000) / 5), row = Math.floor(ds / 4), k = u + (row & 1) * 0.5;
        const sn = vnoise(ds * 0.02, lat * 0.04, 7); if (sn > 0.74) return;
        const joint = ds % 4 < 0.9 || ((lat + 1000 + (row & 1) * 2.5) % 5) < 0.9;
        const t = hashf(Math.floor(k), row, 3) * 18;
        const c = joint ? [120, 114, 136] : [168 + t, 160 + t, 182 + t], e = sn > 0.64 ? (0.74 - sn) / 0.1 : 1;
        for (let j = 0; j < 3; j++) cs[j] += (c[j] - cs[j]) * e * 0.85;
        return;
      }
      if (ds > 140 && ds < 840 && al > F.HW * 0.55) { // the Q walls: ashlar
        const e = clamp((al - F.HW * 0.55) / 14, 0, 1) * clamp(Math.min(ds - 140, 840 - ds) / 40, 0, 1);
        const row = Math.floor(al / 4), k = ds + (row & 1) * 4, j = al % 4 < 0.8 || (k % 8) < 0.9;
        const t = hashf(Math.floor(k / 8), row, 5) * 16, sn = vnoise(ds * 0.02, al * 0.05, 9) > 0.72;
        if (sn) return;
        const c = j ? [128, 122, 146] : [170 + t, 164 + t, 186 + t];
        for (let q = 0; q < 3; q++) cs[q] += (c[q] - cs[q]) * e * 0.8;
        return;
      }
      if (ds > F.MOAT0 + F.MOAT + 20) { // the glacis: groomed in broad diagonal swathes, the traverses' crests kerbed in stone
        const sw = Math.floor((ds + lat * 0.6) / 26) & 1, f = sw ? 0.95 : 1.02;
        for (let q = 0; q < 3; q++) cs[q] *= f;
        for (const t of [1380, 1960]) { const d = Math.abs(ds - t - 6); if (d < 3) { const c = d < 1.5 ? [150, 144, 166] : [196, 190, 210]; for (let q = 0; q < 3; q++) cs[q] += (c[q] - cs[q]) * 0.7; } }
        return;
      }
    };
    // the bots' solids (room.botSolids, 51_bots.js) from the choice on: the gate lane's lanterns, kegs, piers, bastions.
    // Not the parade ground (its rail and kicker are the lines round the flagstaff; hints there broke the clean line)
    // nor the curtain wall: it spans the run, the kicker or the gate is the way through it. Far first,
    // so the nearest solid has the last word
    const hwF = (d) => d < 1190 ? F.HW : d < 1560 ? 150 : d < 1880 ? 110 : 150;
    const botSolids = tnObjSolids(rows, 0, hwF, 6, q => q.m !== 'tn_fort_wall' && q.ds > 700).map(([ds, lat, r]) => ({ ds, lat, r }));
    botSolids.push({ ds: 400, lat: 0, r: 30, back: true }); // the ring of cannons in the courtyard: for a bot put back above it after a crash
    botSolids.sort((a, b) => b.ds - a.ds);
    return {
      ev,
      room: {
        col: '#e6e2f2', tint: 0.4, pat: 'cord', amb: '#4a4c8a', clear: true,
        light: ['#ffc070', '#ffb060'], lightStep: 150, lightA: 0.5, lightLats: [-0.95, -0.3, 0.3, 0.95],
        edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine', 'snowrock1'], d0: 60, rows: 2, gap: 26, skip: 0.4, ds0: 1200 }],
        objs: rows, paint, botSolids,
        water: { col: '#1a3a56', floes: 0.9 }, // the moat: black water choked with ice pans
      },
    };
  },
});
