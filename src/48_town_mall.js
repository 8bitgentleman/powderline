// ==== 48_town_mall.js ====
// Frozen Mall (town piece `mall`, rule: surface). Idea from tile 16 of project files city/ideas_capital.png (a long
// open ceremonial boulevard with a reflecting pool and a jump at the end); ours is an invented winter capital's
// promenade, built from nothing in the reference: no real monument, no obelisk, no memorial. As the player meets it
// (downhill is up the screen):
//   0-280      the forecourt: coursed setts round our own star medallion, two lantern standards and a pair of ice
//              sculptures at the head of the pool.
//   280-2400   THE MALL, three lines side by side:
//              middle  the frozen reflecting pool: bare polished ice (a t..:ice braid lane plus a room `lanes` boost),
//                      kerbed in granite, the lantern tower's reflection down its middle. The fastest line by far, and
//                      nothing on it to trick off; three ice sculptures stand in it to weave round on low grip.
//              rows    either side a row of bare lime trees strung with lights, lamp standards between them: solid,
//                      with gaps every 40 to cross through. They make the choice a choice.
//              sides   the promenades: a packed path with the jibs (statue plinth ledges to grind, curving clipped
//                      hedges as rails with a bar to hop, tokens and a gap, small kickers) and an outer lawn of powder
//                      (slow) with benches to grind. Slower snow, all the points.
//   2400-2770  the climb: the pool ends at a big ice sculpture, the grade eases and two long rollers lift the run up
//              to the palace terrace, paved in big flags, under the gateway.
//   2770       the Lantern Gate: a triple archway of our own design, a lit octagonal lantern tower over the middle arch.
//              Its four piers are solid (hazard bands); ride through any of the three arches or round the outside.
//   2796-2960  the grand steps: a K3 (red run-in chevrons) on the middle lane at the top of the steps, the steps a
//              roll-over drop (D) across the whole width. The pool line meets it head on: the fast line flies furthest.
//   2960-4000  the landing plaza, kept clear for a course-speed landing.
// Play rule in the engine: braid lanes (t<len>:<surf>@lat0,lat1) give the pool its ice and the lawns their powder;
// room `lanes` adds a small boost on the pool; the tree rows, lamps, statues, sculptures and gate piers go on
// C.F.botSolid through the room's cliffPrep hook (kit tnBotSolids/tnObjSolids). Everything is on a straight run, so
// scriptSeq's distances are real.
// Models (all new, tn_mall_*):
//   tn_mall_lamp      ceremonial lamp standard: stone base with hazard foot, fluted iron column, gold collar, a
//                     pennant, a crossarm with three lit globes under snow caps. 12 x 12 x 42
//   tn_mall_tree      bare lime strung with warm bulbs along its boughs, snow on the boughs, in a stone ring. 30 x 30 x 46
//   tn_mall_plinth    a long granite statue ledge to grind: ashlar body, polished coping with lemon angle irons. 72 x 14 x 6
//   tn_mall_statue0..2  abstract statues on a stepped pedestal (hazard foot, lemon plaque): an upright verdigris ring
//                     with a star in it, a twisting stack of bronze blocks, a rising ribbon. 20 x 20 x ~46
//   tn_mall_ice0..1   ice sculptures: a cluster of faceted ice spires on a banded plinth, a cyan glow inside
//   tn_mall_kerb      the pool's granite kerb with its cyan seam (look only). 24 x 6 x 3
//   tn_mall_hedge     a clipped box hedge with a thick snow cap and fairy lights, chained under the hedge rails
//   tn_mall_bench     a park bench, iron ends, snow on the slats (under a short wood rail)
//   tn_mall_gate      the Lantern Gate's middle: a wide arch on rusticated piers, a frieze of our stars, and the
//                     octagonal lantern tower with a verdigris dome. 140 x 32 x 120 (look only: OB_NOCOL|OB_OVER)
//   tn_mall_wing      a side arch of the gate with a balustrade and urns. 90 x 24 x 54 (look only)
//   tn_mall_pier      a pier foot: the solid bit under each pier (hazard band)
//   tn_mall_balus     a stone balustrade along the run's edge
//   tn_mall_hall      a civic hall seen past the balustrade: a colonnade, lit windows, a verdigris roof under snow
// Surprises: model colliders are circles, so the gate's collision is its pier feet only (the arches are drawn over the
// rider). LIGHT_SRC gains the lamp, the trees, the ice, the gate and the hall.

const TN_MALL_GRAN = [0xc8c4d4, 0xbab6c8, 0xd4d0de], TN_MALL_GRAND = 0x8e8aa0, TN_MALL_JOINT = 0x9c97ae;
const TN_MALL_IRON = 0x2e2a3e, TN_MALL_IRONL = 0x4a4660, TN_MALL_GOLD = 0xc89a3c;
const TN_MALL_VERD = [0x4a9a8a, 0x3e8a7c, 0x58a898], TN_MALL_BRONZE = [0x8a5a3a, 0x7a4e32, 0x9a6a44];
const TN_MALL_ICE = [0xd8f2fa, 0xbfe6f2, 0x9ad4ea];
const TN_MALL_BULB = [0xffd27a, 0xffe9a0, 0xffb060];

// a thick snow cap over x0..x1, y0..y1 from z: blue-shaded rim, a little lumpy in the middle
function tnMallCap(v, x0, y0, x1, y1, z, th = 2) {
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) {
    const e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y), t = e === 0 ? th - 1 : th + (e > 2 && hashf(x >> 2, y >> 2, 71) < 0.3 ? 1 : 0);
    for (let k = 0; k < Math.max(1, t); k++) v.set(x, y, z + k, e === 0 ? (k === 0 ? 0xbdcfe8 : 0xdde8f6) : k === t - 1 ? 0xf7faff : 0xdde8f6, 3);
  }
}
// the hazard foot band on built solids: tangerine + ink checks
function tnMallBand(v, z1) {
  return v.paint((x, y, z, c, top, side) => side && !top && z < z1 ? ((((x + y + z) >> 1) & 1) ? TN.tang : TN.ink) : null);
}
// ashlar: blocks bl long, 3 tall, staggered; a tone per block, joints in mortar
function tnMallAshlar(u, z, seed, bl = 8) {
  const row = Math.floor(z / 3), k = u + (row & 1) * (bl >> 1);
  if (z % 3 === 2) return TN_MALL_JOINT;
  if (((k % bl) + bl) % bl === 0) return TN_MALL_JOINT;
  return mtPick(TN_MALL_GRAN, Math.floor(k / bl) * 7 + row * 31, seed);
}

// ---------- lamp standard ----------
function vTnMallLamp() {
  const v = new Vox(12, 12, 42), c = 6;
  v.box(3, 3, 0, 9, 9, 5, (x, y, z) => z === 4 ? 0xe0dcea : tnMallAshlar(x + y, z, 3, 4));
  tnMallCap(v, 3, 3, 9, 9, 5, 1);
  v.cyl(c, c, 5, 31, t => 1.7 - t * 0.5, (x, y) => ((Math.atan2(y + 0.5 - c, x + 0.5 - c) * 3) | 0) & 1 ? TN_MALL_IRON : TN_MALL_IRONL);
  v.cyl(c, c, 6, 8, 2.4, TN_MALL_IRON); v.cyl(c, c, 13, 14, 2.2, TN_MALL_GOLD);
  // pennant hung off a bracket, our stripes, facing up the run
  v.box(c, c + 1, 25, c + 1, c + 6, 26, TN_MALL_IRON);
  for (let y = c + 2; y < c + 6; y++) for (let z = 15; z < 25; z++) { if (z < 18 && Math.abs(y + 0.5 - (c + 4)) < (18 - z) * 0.7) continue; v.set(c, y, z, z > 21 ? TN.violet : z > 19 ? TN.lemon : TN.violet); }
  // crossarm with scrolls, three globes
  v.box(1, c - 1, 30, 11, c + 1, 31, TN_MALL_IRON); v.set(2, c, 29, TN_MALL_IRON); v.set(9, c - 1, 29, TN_MALL_IRON);
  for (const [gx, gz, r] of [[1.5, 27.5, 1.8], [10.5, 27.5, 1.8], [c, 34, 2.3]]) {
    v.ell(gx, c, gz, r, r, r + 0.4, (x, y, z) => z >= gz + r - 1 ? 0xfff1dc : MT.glow, 2);
    v.box(Math.round(gx - 1), c - 1, Math.round(gz + r) + (gx === c ? 0 : -0), Math.round(gx + 1), c + 1, Math.round(gz + r) + 1, TN_MALL_IRON);
    v.box(Math.round(gx - 1), c - 1, Math.round(gz + r) + 1, Math.round(gx + 1), c + 1, Math.round(gz + r) + 2, TN.snow, 3);
  }
  v.box(c - 1, c - 1, 31, c + 1, c + 1, 32, TN_MALL_IRON);
  v.box(c, c, 38, c + 1, c + 1, 41, TN.lemon, 2);
  return tnMallBand(v, 2);
}

// ---------- light-strung lime ----------
function vTnMallTree(seed) {
  const v = new Vox(30, 30, 46), c = 15, r = mulberry32(seed), bark = [0x4a3c3a, 0x5a4a44, 0x3e3234], tips = [];
  // the stone ring and its iron grate
  v.cyl(c, c, 0, 2, 6, (x, y) => { const d = Math.hypot(x + 0.5 - c, y + 0.5 - c); return d > 4.8 ? mtPick(TN_MALL_GRAN, (Math.atan2(y - c, x - c) * 3) | 0, 5) : (x + y) & 1 ? TN_MALL_IRON : TN_MALL_IRONL; });
  tnMallCap(v, c - 6, c - 6, c - 3, c + 6, 2, 1);
  v.cyl(c, c, 0, 16, t => 2.4 - t * 0.9, (x, y, z) => bark[(z >> 2) % 3]);
  const lit = [];
  const bough = (x0, y0, z0, an, el, len, d) => {
    const x1 = x0 + Math.cos(an) * Math.cos(el) * len, y1 = y0 + Math.sin(an) * Math.cos(el) * len, z1 = Math.min(44, z0 + Math.sin(el) * len);
    v.line(x0, y0, z0, x1, y1, z1, bark[d % 3]);
    if (d < 2) { v.line(x0 + 0.6, y0, z0, x1 + 0.6, y1, z1, bark[(d + 1) % 3]); }
    // bulbs along it: one every 3, a little under the bough
    const n = Math.floor(len / 2);
    for (let k = 1; k <= n; k++) { const t = k / (n + 0.5); lit.push([lerp(x0, x1, t), lerp(y0, y1, t), lerp(z0, z1, t) - 1]); }
    if (d >= 3) { tips.push([x1, y1, z1]); return; }
    const kids = d === 0 ? 5 : 2 + (r() < 0.6 ? 1 : 0);
    for (let k = 0; k < kids; k++) bough(x1, y1, z1, an + (r() - 0.5) * 1.6 + (d === 0 ? k / kids * TAU : 0), 0.5 + r() * 0.6, len * (0.72 + r() * 0.15), d + 1);
  };
  bough(c, c, 15, r() * TAU, 1.35, 8, 0);
  // snow along the upper side of every bough
  v.paint((x, y, z, col, top) => top && bark.includes(col) && z > 14 && hashf(x, y, z + seed) < 0.7 ? (hashf(x + 3, y, z) < 0.3 ? TN.snowB : TN.snow) : null);
  lit.forEach(([x, y, z], k) => { if (!v.get(x | 0, y | 0, z | 0)) v.set(x, y, z, TN_MALL_BULB[k % 3], 2); if (k % 3 === 0 && !v.get(x | 0, y | 0, (z | 0) + 1)) v.set(x, y, z + 1, TN_MALL_BULB[1], 2); });
  return v;
}

// ---------- statue plinth ledge (grind its edge) ----------
function vTnMallPlinth() {
  const L = 72, v = new Vox(L, 14, 7);
  for (let z = 0; z < 4; z++) for (let y = 1; y < 13; y++) for (let x = 0; x < L; x++) {
    if ((x < 1 || x > L - 2) && z > 2) continue;
    v.set(x, y, z, z === 0 ? TN_MALL_GRAND : tnMallAshlar(y === 1 || y === 12 ? x : y, z + 1, 9, 12));
  }
  // polished coping, a darker under-lip, lemon angle irons along both grind edges
  for (let x = 0; x < L; x++) for (let y = 0; y < 14; y++) {
    const edge = y === 0 || y === 13;
    v.set(x, y, 4, edge ? TN.lemon : (Math.floor(x / 12) & 1 ? 0xe4e0ee : 0xd8d4e4));
    if (edge) v.set(x, y, 3, TN_MALL_IRON);
  }
  // bronze plaques on both x ends; snow drifted at the ends of the coping and against the foot
  for (const x of [0, L - 1]) { v.box(x, 4, 1, x + 1, 10, 3, 0x9a6a44); v.set(x, 6, 2, 0xffd84a, 2); v.set(x, 8, 2, 0xffd84a, 2); }
  for (let x = 0; x < L; x++) for (let y = 1; y < 13; y++) { const e = Math.min(x, L - 1 - x); if (e < 5 - (hashf(y, 1, 3) * 3 | 0)) v.set(x, y, 5, e === 0 ? TN.snowB : TN.snow, 3); }
  for (let x = 2; x < L - 2; x++) if (hashf(x >> 2, 0, 5) < 0.6) { v.set(x, 0, 0, TN.snow, 3); v.set(x, 13, 0, TN.snow, 3); }
  return v;
}

// ---------- statues on pedestals ----------
function vTnMallPedestal(v) {
  v.box(0, 0, 0, 20, 20, 3, (x, y, z) => tnMallAshlar(x + y, z, 13, 6));
  v.box(2, 2, 3, 18, 18, 6, (x, y, z) => tnMallAshlar(x + y, z + 1, 14, 6));
  v.box(4, 4, 6, 16, 16, 17, (x, y, z) => z === 6 ? 0xe0dcea : TN_MALL_GRAND - ((x + y + z) % 5 === 0 ? 0x080808 : 0));
  v.box(3, 3, 17, 17, 17, 19, (x, y, z) => z === 18 ? 0xe4e0ee : 0xd0ccdc);
  // a plaque on every face, lemon letters (dots) on bronze
  for (let z = 9; z < 13; z++) for (let u = 7; u < 13; u++) {
    const cc = z === 9 || z === 12 || u === 7 || u === 12 ? 0x9a6a44 : ((u + z) & 1 ? TN.lemon : 0x7a4e32);
    v.set(u, 3, z, cc); v.set(u, 16, z, cc); v.set(3, u, z, cc); v.set(16, u, z, cc);
  }
  // snow on the step treads
  for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) {
    const e1 = Math.min(x, 19 - x, y, 19 - y);
    if (e1 < 2) v.set(x, y, 3, e1 === 0 ? TN.snowB : TN.snow, 3);
    else if (e1 < 4) v.set(x, y, 6, e1 === 2 ? TN.snowB : TN.snow, 3);
  }
  tnMallBand(v, 2);
}
function vTnMallStatue(k) {
  const v = new Vox(20, 20, 48), c = 10;
  vTnMallPedestal(v);
  if (k === 0) { // an upright ring facing up the run, a lemon star hung in it
    const R = 9, Z = 30;
    for (let x = 7; x < 13; x++) for (let y = 0; y < 20; y++) for (let z = 18; z < 42; z++) {
      const d = Math.hypot(y + 0.5 - c, z + 0.5 - Z), t = Math.hypot(d - R, (x + 0.5 - c) * 1.1);
      if (t < 2.4) v.set(x, y, z, z > Z + R - 1 ? TN_MALL_VERD[2] : mtPick(TN_MALL_VERD, (Math.atan2(z - Z, y - c) * 4) | 0, 3));
    }
    for (let y = 0; y < 20; y++) for (let z = 22; z < 39; z++) {
      const dy = y + 0.5 - c, dz = z + 0.5 - Z, an = Math.atan2(dz, dy), rr = Math.hypot(dy, dz), st = 2.4 + 2.6 * Math.pow(Math.abs(Math.cos(an * 2.5 - Math.PI / 4)), 2);
      if (rr < st && rr < 5.2) { v.set(c - 1, y, z, TN.lemon); v.set(c, y, z, TN.lemon); }
    }
    for (let y = 0; y < 20; y++) for (let x = 7; x < 13; x++) for (let z = 47; z > 18; z--) if (v.get(x, y, z)) { if (z > Z + 2) v.set(x, y, z + 1, TN.snow, 3); break; }
  } else if (k === 1) { // a twisting stack of bronze blocks
    for (let b = 0; b < 6; b++) {
      const a = b * 0.32, z0 = 19 + b * 4, h = 8 - b * 0.4;
      for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) {
        const dx = x + 0.5 - c, dy = y + 0.5 - c, u = dx * Math.cos(a) + dy * Math.sin(a), w = -dx * Math.sin(a) + dy * Math.cos(a);
        if (Math.abs(u) < h / 2 + 0.3 && Math.abs(w) < h / 2 + 0.3) for (let z = z0; z < z0 + 4; z++) v.set(x, y, z, z === z0 + 3 ? TN_MALL_BRONZE[2] : TN_MALL_BRONZE[b & 1]);
      }
    }
    for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) for (let z = 46; z > 18; z--) if (v.get(x, y, z)) { if (hashf(x, y, z) < 0.7) v.set(x, y, z + 1, hashf(x, y, 2) < 0.3 ? TN.snowB : TN.snow, 3); break; }
    v.box(c - 1, c - 1, 43, c + 1, c + 1, 45, TN.lemon, 2);
  } else { // a rising ribbon: a band that sweeps up and leans out over the pedestal
    for (let t = 0; t <= 1; t += 0.004) {
      const z = 19 + t * 26, y = c + Math.sin(t * 5.2) * 6, x = c + Math.cos(t * 5.2) * 3;
      for (let w = -3; w <= 3; w++) v.set(x + w * 0.45 * Math.sin(t * 5.2), y + w * 0.2, z + w * 0.5, Math.abs(w) === 3 ? TN_MALL_VERD[2] : mtPick(TN_MALL_VERD, (t * 9) | 0, 7));
    }
    for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) for (let z = 46; z > 18; z--) if (v.get(x, y, z)) { if (hashf(x, y, z + 3) < 0.6) v.set(x, y, z + 1, TN.snow, 3); break; }
  }
  return v;
}

// ---------- ice sculptures ----------
function vTnMallIce(seed) {
  const v = new Vox(24, 24, 38), c = 12, r = mulberry32(seed);
  v.box(3, 3, 0, 21, 21, 3, (x, y, z) => tnMallAshlar(x + y, z, 17, 6));
  tnMallBand(v, 2);
  tnMallCap(v, 3, 3, 21, 21, 3, 1);
  // spires: faceted hexagonal-ish prisms, leaning out from the middle, tallest in the middle
  const sp = [[c, c, 0, 0, 34, 4.4]];
  for (let k = 0; k < 6; k++) { const an = k / 6 * TAU + r() * 0.5, d = 3.5 + r() * 2.5; sp.push([c + Math.cos(an) * d, c + Math.sin(an) * d, Math.cos(an) * 0.18, Math.sin(an) * 0.18, 12 + r() * 14, 2.2 + r() * 1.4]); }
  for (const [x0, y0, lx, ly, H, R] of sp) for (let z = 4; z < 4 + H; z++) {
    const t = (z - 4) / H, rr = t < 0.7 ? R : R * (1 - (t - 0.7) / 0.3), cx = x0 + lx * (z - 4), cy = y0 + ly * (z - 4);
    for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr); x <= cx + rr; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (Math.abs(dx) + Math.abs(dy) * 0.6 > rr * 1.1 || Math.abs(dy) > rr) continue;
      const face = (dx > 0 ? 1 : 0) + (dy > 0 ? 2 : 0), edge = Math.abs(Math.abs(dx) + Math.abs(dy) * 0.6 - rr * 1.1) < 0.7;
      v.set(x, y, z, edge ? 0xf2fcff : TN_MALL_ICE[face % 3]);
    }
  }
  // the cyan glow inside the middle spire
  v.cyl(c, c, 6, 24, 1.2, 0x7ae8ff, 2);
  v.paint((x, y, z, col, top) => top && z > 8 && hashf(x, y, z + seed) < 0.25 ? TN.snow : null);
  return v;
}

// ---------- pool kerb, hedge, bench ----------
function vTnMallKerb() {
  const v = new Vox(24, 6, 3);
  for (let x = 0; x < 24; x++) for (let y = 0; y < 6; y++) {
    v.set(x, y, 0, TN_MALL_GRAND);
    v.set(x, y, 1, x % 8 === 0 ? TN_MALL_JOINT : mtPick(TN_MALL_GRAN, x >> 3, 21));
    v.set(x, y, 2, y === 5 ? TN.cyan : y === 0 ? 0xd0ccdc : (hashf(x >> 1, y, 4) < 0.35 ? TN.snow : 0xe4e0ee), y === 5 ? 1 : 3);
  }
  return v;
}
function vTnMallHedge() {
  const v = new Vox(12, 10, 10), G = [0x2f5a48, 0x2a5040, 0x386a54];
  for (let z = 0; z < 7; z++) for (let y = 1; y < 9; y++) for (let x = 0; x < 12; x++) v.set(x, y, z, z === 0 ? 0x22402f : G[(hashf(x / 3 | 0, (y + z) / 3 | 0, 3) * 3) | 0]);
  for (let x = 0; x < 12; x++) for (let y = 1; y < 9; y++) if (hashf(x >> 1, y >> 1, 13) < (y === 1 || y === 8 ? 0.3 : 0.75)) v.set(x, y, 7, y === 1 || y === 8 ? TN.snowB : TN.snow, 3);
  for (const y of [1, 8]) for (let x = 1; x < 12; x += 4) v.set(x, y, 4 + (x & 2 ? 1 : 0), TN_MALL_BULB[(x >> 2) % 3], 2);
  return v;
}
function vTnMallBench() {
  const v = new Vox(16, 8, 8), W = [0x9a6238, 0x8c5730, 0xa66c40];
  for (const x of [1, 14]) { v.box(x, 1, 0, x + 1, 7, 1, TN_MALL_IRON); v.box(x, 2, 1, x + 1, 3, 4, TN_MALL_IRON); v.box(x, 6, 1, x + 1, 7, 8, TN_MALL_IRON); }
  for (let y = 1; y < 6; y += 2) v.box(0, y, 3, 16, y + 1, 4, W[y % 3]);
  for (const z of [5, 7]) v.box(0, 6, z, 16, 7, z + 1, W[z % 3]);
  for (let x = 1; x < 15; x++) for (let y = 1; y < 6; y++) if (hashf(x >> 1, y, 8) < 0.7) v.set(x, y, 4, TN.snow, 3);
  v.box(1, 6, 8, 15, 7, 9, TN.snow, 3);
  return v;
}

// ---------- the Lantern Gate ----------
// built across x (the run's width), its faces at y = 0 and y = D - 1; placed turned a quarter so x runs along lat
function vTnMallGate() {
  const W = 140, D = 32, v = new Vox(W, D, 122), P = 20, cx = W / 2, SP = 36, AT = 50, EZ = 52, AZ = 62, TZ = 70;
  const archTop = (x) => { const u = (x + 0.5 - cx) / (cx - P); return u * u >= 1 ? 0 : SP + Math.sqrt(1 - u * u) * (AT - SP); };
  for (let z = 0; z < TZ; z++) for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
    const open = x >= P && x < W - P && z < archTop(x);
    const face = y === 0 || y === D - 1;
    if (open) { if (face || y === 1 || y === D - 2) continue; if (z < archTop(x) - 1 && x > P && x < W - P - 1) continue; v.set(x, y, z, (Math.floor(y / 4) & 1) ? 0x6e6880 : 0x7b748e); continue; }
    if (!face && !(x === 0 || x === W - 1) && z < EZ && !(x >= P - 2 && x < P) && !(x >= W - P && x < W - P + 2) && (x < P || x >= W - P)) { v.set(x, y, z, TN_MALL_GRAND); continue; }
    let c = z < 20 ? ((Math.floor(z / 4) & 1) ? 0xa8a2b6 : 0xb9b3c4) : tnMallAshlar(face ? x : y, z, 31, 10); // rusticated below, ashlar above
    if (z < 20 && z % 4 === 3) c = TN_MALL_JOINT;
    // voussoirs round the arch, a keystone with our star
    if (face && x >= P - 3 && x < W - P + 3) { const at = archTop(clamp(x, P, W - P - 1)); if (z >= at && z < at + 3 && z >= SP - 2) c = (Math.floor(x / 4) & 1) ? 0xe4e0ee : 0xd0ccdc; }
    if (face && Math.abs(x + 0.5 - cx) < 3.5 && z >= AT && z < AT + 5) c = 0xf0ecf6;
    if (z === EZ || z === EZ + 1) c = 0xe4e0ee; // entablature
    if (z >= EZ + 2 && z < AZ && face) { const u = ((x % 12) + 12) % 12, vz = z - EZ - 2; c = u > 2 && u < 9 && vz > 1 && vz < 7 ? ((u + vz) % 3 === 0 ? TN.lemon : TN.violet) : 0xc8c4d4; } // the frieze: our star tiles
    if (z === AZ) c = 0xe4e0ee;
    // pilasters on the piers, a lit niche lamp in each
    if (face && (x < P || x >= W - P)) { const px = x < P ? x : x - (W - P); if (px === 2 || px === 3 || px === 16 || px === 17) c = z % 8 === 0 ? 0xe4e0ee : 0xd4d0de; if (px >= 8 && px < 12 && z >= 24 && z < 34) c = z > 30 ? MT.glowD : MT.glow; }
    v.set(x, y, z, c, c === MT.glow || c === MT.glowD ? 2 : 1);
  }
  // snow on the gate's top, a hazard band at the pier feet
  tnMallCap(v, 0, 0, W, D, TZ, 2);
  tnMallBand(v, 3);
  // finials on the pier tops: our six-armed snow star in lemon on a little drum
  for (const px of [P / 2, W - P / 2]) {
    v.cyl(px, D / 2, TZ + 2, TZ + 6, 4, (x, y, z) => tnMallAshlar(x + y, z, 33, 4));
    for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI; v.line(px - Math.cos(an) * 5, D / 2, TZ + 12 - Math.sin(an) * 5, px + Math.cos(an) * 5, D / 2, TZ + 12 + Math.sin(an) * 5, TN.lemon); v.line(px - Math.cos(an) * 5, D / 2 + 1, TZ + 12 - Math.sin(an) * 5, px + Math.cos(an) * 5, D / 2 + 1, TZ + 12 + Math.sin(an) * 5, TN.lemon); }
    v.box(px - 1, D / 2 - 1, TZ + 6, px + 1, D / 2 + 1, TZ + 11, TN_MALL_GOLD);
  }
  // the lantern tower: a square base, an octagonal lantern room lit on every face, a verdigris dome, a lemon finial
  const tcy = D / 2;
  v.box(cx - 18, 4, TZ + 2, cx + 18, D - 4, TZ + 10, (x, y, z) => z === TZ + 9 ? 0xe4e0ee : tnMallAshlar(x + y, z, 35, 6));
  tnMallCap(v, cx - 18, 4, cx + 18, D - 4, TZ + 10, 1);
  const oct = (x, y, R) => { const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - tcy); return Math.max(dx, dy, (dx + dy) * 0.72) < R; };
  for (let z = TZ + 10; z < TZ + 32; z++) for (let y = 0; y < D; y++) for (let x = Math.floor(cx - 14); x < cx + 14; x++) {
    if (!oct(x, y, 12.5) || oct(x, y, 11.2)) continue;
    const an = Math.atan2(y + 0.5 - tcy, x + 0.5 - cx), seg = ((an + Math.PI) / TAU * 16 + 0.5 | 0) & 1;
    const win = z > TZ + 12 && z < TZ + 29 && seg === 0;
    v.set(x, y, z, z === TZ + 10 || z === TZ + 31 ? 0xe4e0ee : win ? (z > TZ + 25 ? MT.glowD : z === TZ + 20 ? 0xfff1dc : MT.glow) : 0xd0ccdc, win ? 2 : 1);
  }
  v.cyl(cx, tcy, TZ + 11, TZ + 31, 10.5, MT.glowD, 2); // the lamp room's light inside (seen through the windows)
  for (let z = TZ + 32; z < TZ + 46; z++) { const t = (z - TZ - 32) / 14, R = 13 * Math.sqrt(Math.max(0, 1 - t * t)) + 0.3; for (let y = 0; y < D; y++) for (let x = Math.floor(cx - 14); x < cx + 14; x++) if (oct(x, y, R)) {
    const an = Math.atan2(y + 0.5 - tcy, x + 0.5 - cx), rib = (((an + Math.PI) / TAU * 8 + 0.5) % 1) < 0.14;
    v.set(x, y, z, rib ? 0xc8c4d4 : mtPick(TN_MALL_VERD, z >> 1, 11)); } }
  // snow caught on the dome's lower slope, the finial
  v.paint((x, y, z, c, top) => top && z > TZ + 33 && z < TZ + 42 && TN_MALL_VERD.includes(c) && hashf(x >> 1, y >> 1, z) < 0.55 ? TN.snow : null);
  v.box(cx - 1, tcy - 1, TZ + 46, cx + 1, tcy + 1, TZ + 50, TN_MALL_GOLD); v.box(cx - 1, tcy - 1, TZ + 50, cx + 1, tcy + 1, TZ + 52, TN.lemon, 2);
  return v;
}
// a side arch of the gate: x 0 is the end against the gate's pier, the outer pier at x 66..86
function vTnMallWing() {
  const W = 90, D = 24, v = new Vox(W, D, 56), O = 66, SP = 22, AT = 32, EZ = 36, BZ = 38;
  const archTop = (x) => { const u = (x + 0.5 - O / 2) / (O / 2); return u * u >= 1 ? 0 : SP + Math.sqrt(1 - u * u) * (AT - SP); };
  for (let z = 0; z < BZ; z++) for (let y = 2; y < D - 2; y++) for (let x = 0; x < W; x++) {
    const face = y === 2 || y === D - 3;
    if (x < O && z < archTop(x)) { if (face) continue; if (z < archTop(x) - 1) continue; v.set(x, y, z, 0x7b748e); continue; }
    if (x >= O + 20 && z > 24) continue;
    let c = z < 16 ? ((Math.floor(z / 4) & 1) ? 0xa8a2b6 : 0xb9b3c4) : tnMallAshlar(face ? x : y, z, 41, 10);
    if (z < 16 && z % 4 === 3) c = TN_MALL_JOINT;
    if (face && x < O + 2) { const at = archTop(clamp(x, 0, O - 1)); if (z >= at && z < at + 3 && z >= SP - 2) c = (Math.floor(x / 4) & 1) ? 0xe4e0ee : 0xd0ccdc; }
    if (z === EZ || z === EZ + 1) c = 0xe4e0ee;
    if (face && x >= O + 8 && x < O + 12 && z >= 18 && z < 26) c = z > 23 ? MT.glowD : MT.glow;
    v.set(x, y, z, c, c === MT.glow || c === MT.glowD ? 2 : 1);
  }
  // a balustrade along the top with urns at its ends and middle
  for (let x = 0; x < O + 20; x++) for (const y of [2, D - 3]) {
    if (x % 4 !== 1) for (let z = BZ; z < BZ + 4; z++) v.set(x, y, z, z === BZ ? 0xd0ccdc : 0xe4e0ee);
    v.set(x, y, BZ + 4, 0xe4e0ee); v.set(x, y, BZ + 5, TN.snow, 3);
  }
  tnMallCap(v, 0, 3, O + 20, D - 3, BZ, 1);
  for (const ux of [4, O / 2, O + 10]) { v.cyl(ux, D / 2, BZ + 1, BZ + 4, 2, 0xd0ccdc); v.ell(ux, D / 2, BZ + 7, 3.4, 3.4, 3, (x, y, z) => mtPick(TN_MALL_VERD, z, 5)); v.ell(ux, D / 2, BZ + 9.5, 2.8, 2.8, 1.4, TN.snow, 3); }
  tnMallCap(v, O + 20, 2, W, D - 2, 25, 2);
  tnMallBand(v, 3);
  return v;
}
function vTnMallPier() {
  const v = new Vox(22, 22, 11);
  v.box(0, 0, 0, 22, 22, 8, (x, y, z) => ((Math.floor(z / 4) & 1) ? 0xa8a2b6 : 0xb9b3c4) - (z % 4 === 3 ? 0x161616 : 0));
  v.box(0, 0, 8, 22, 22, 9, 0xe4e0ee);
  tnMallCap(v, 0, 0, 22, 22, 9, 2);
  return tnMallBand(v, 3);
}

// ---------- the edge: balustrade and the civic halls past it ----------
function vTnMallBalus() {
  const v = new Vox(24, 6, 11);
  v.box(0, 0, 0, 24, 6, 2, (x, y, z) => tnMallAshlar(x, z, 51, 8));
  for (let x = 0; x < 24; x++) {
    const post = x < 3;
    if (post) v.box(x, 0, 2, x + 1, 6, 9, 0xd0ccdc);
    else if (x % 3 === 1) for (let z = 2; z < 8; z++) { const w = z === 4 || z === 5 ? 1 : 0; v.box(x, 2 - w, z, x + 1, 4 + w, z + 1, 0xe4e0ee); }
    v.box(x, 0, 8, x + 1, 6, 9, 0xe4e0ee);
  }
  tnMallCap(v, 0, 0, 24, 6, 9, 2);
  return tnMallBand(v, 2);
}
// a civic hall: the colonnade faces -y (place it so y = 0 looks at the run), a verdigris roof, lit windows. 84 x 44 x 52
function vTnMallHall(seed) {
  const W = 84, D = 44, v = new Vox(W, D, 54), BZ = 6, CZ = 34;
  v.box(0, 0, 0, W, 14, BZ, (x, y, z) => tnMallAshlar(x + y, z, seed, 8)); // the steps up to the colonnade
  for (let k = 0; k < 3; k++) for (let x = 0; x < W; x++) v.set(x, k * 3, k * 2 + 1, TN.snow, 3);
  // the hall block
  for (let z = BZ; z < CZ; z++) for (let y = 12; y < D; y++) for (let x = 2; x < W - 2; x++) {
    const e = x === 2 || x === W - 3 || y === 12 || y === D - 1; if (!e) continue;
    let c = tnMallAshlar(y === 12 || y === D - 1 ? x : y, z, seed + 1, 10), f = 1;
    const u = y === 12 || y === D - 1 ? x : y, p = u % 12;
    if (z > BZ + 4 && z < CZ - 6 && p > 3 && p < 9) { c = z > CZ - 10 ? MT.glowD : hashf(u / 12 | 0, z > 20 ? 1 : 0, seed) < 0.7 ? MT.glow : 0x3c5878; f = c === 0x3c5878 ? 1 : 2; if (z === BZ + 13 || p === 6) { c = 0xe4e0ee; f = 1; } }
    v.set(x, y, z, c, f);
  }
  v.box(3, 13, BZ, W - 3, D - 1, CZ, TN.ink);
  // the colonnade: round columns on the steps' top, an entablature
  for (let x = 6; x < W - 4; x += 9) v.cyl(x, 6, BZ, CZ, 2.2, (xx, yy, z) => z === BZ || z === CZ - 1 ? 0xe4e0ee : ((xx + yy) & 1 ? 0xd8d4e4 : 0xc8c4d4));
  v.box(0, 2, CZ, W, D, CZ + 4, (x, y, z) => z === CZ ? 0xd0ccdc : 0xe4e0ee);
  // the roof: verdigris hip under a thick snow cap, a pediment over the colonnade
  for (let z = CZ + 4; z < CZ + 16; z++) { const i = (z - CZ - 4) * 1.6; for (let y = Math.ceil(2 + i); y < D - i; y++) for (let x = Math.ceil(i); x < W - i; x++) v.set(x, y, z, mtPick(TN_MALL_VERD, z, seed)); }
  v.paint((x, y, z, c, top) => top && z >= CZ + 4 && hashf(x >> 2, y >> 1, seed) < 0.8 ? (hashf(x, y, z) < 0.25 ? TN.snowB : TN.snow) : null);
  for (let x = 20; x < W - 20; x++) { const hz = CZ + 4 + Math.floor(Math.min(x - 20, W - 21 - x) * 0.4); for (let z = CZ + 4; z <= hz; z++) v.set(x, 2, z, z === hz ? 0xe4e0ee : (Math.hypot(x + 0.5 - W / 2, z - CZ - 8) < 3 ? TN.lemon : 0xd0ccdc)); v.set(x, 3, hz + 1, TN.snow, 3); }
  // a flagpole on the ridge, our pennant
  v.box(W / 2, D / 2, CZ + 16, W / 2 + 1, D / 2 + 1, CZ + 18, TN_MALL_IRON);
  return v;
}

def('tn_mall_lamp', { N: 16, col: 2, outline: 'soft' }, () => vTnMallLamp());
def('tn_mall_tree', { N: 24, col: 3.5 }, () => vTnMallTree(31));
def('tn_mall_tree1', { N: 24, col: 3.5 }, () => vTnMallTree(57));
def('tn_mall_plinth', { N: 32, col: 0, outline: 'soft' }, () => vTnMallPlinth());
for (let k = 0; k < 3; k++) def('tn_mall_statue' + k, { N: 24, col: 9, outline: 'soft' }, () => vTnMallStatue(k));
def('tn_mall_ice0', { N: 24, col: 9, outline: 'soft' }, () => vTnMallIce(11));
def('tn_mall_ice1', { N: 24, col: 9, outline: 'soft' }, () => vTnMallIce(29));
def('tn_mall_kerb', { N: 16, col: 0 }, () => vTnMallKerb());
def('tn_mall_hedge', { N: 16, col: 0 }, () => vTnMallHedge());
def('tn_mall_bench', { N: 16, col: 0 }, () => vTnMallBench());
def('tn_mall_gate', { N: 48, col: 0, outline: 'soft' }, () => vTnMallGate());
def('tn_mall_wing', { N: 48, col: 0, outline: 'soft' }, () => vTnMallWing());
def('tn_mall_pier', { N: 24, col: 11, outline: 'soft' }, () => vTnMallPier());
def('tn_mall_balus', { N: 24, col: [12, 3], outline: 'soft' }, () => vTnMallBalus());
def('tn_mall_hall0', { N: 48, col: [40, 22], outline: 'soft' }, () => vTnMallHall(61));
def('tn_mall_hall1', { N: 48, col: [40, 22], outline: 'soft' }, () => vTnMallHall(67));

Object.assign(LIGHT_SRC, {
  tn_mall_lamp: { c: '#ffd890', dz: 32, sz: 0.9, a: 0.7 },
  tn_mall_tree: { c: '#ffc070', dz: 24, sz: 0.7, a: 0.3 }, tn_mall_tree1: { c: '#ffc070', dz: 24, sz: 0.7, a: 0.3 },
  tn_mall_ice0: { c: '#70e0ff', dz: 14, sz: 0.9, a: 0.6 }, tn_mall_ice1: { c: '#70e0ff', dz: 14, sz: 0.9, a: 0.6 },
  tn_mall_gate: { c: '#ffd27a', dz: 90, sz: 3.2, a: 0.9 },
  tn_mall_wing: { c: '#ffc070', dz: 22, sz: 1, a: 0.5 },
  tn_mall_hall0: { c: '#ffd27a', dz: 20, sz: 1.6, a: 0.45 }, tn_mall_hall1: { c: '#ffd27a', dz: 20, sz: 1.6, a: 0.45 },
});

// ---------- the room ----------
const TN_MALL = {
  LEN: 4000, HW: 220,
  P0: 280, P1: 2400, PL: 62,      // the pool: ds span, half-width
  ROW: 86,                        // the tree rows' lat
  LAWN: 158,                      // the lawns (powder) from here out
  CROSS: [1180, 1660],            // the cross walk: the rows open between pool and promenades
  GATE: 2770, STEP: 2860, KICK: 2796, // the Lantern Gate, the steps' drop, the K3 at their top
};

function tnMallBuild() {
  const T = TN_MALL, objs = [], rnd = mulberry32(4401), X = Math.PI / 2;
  const O = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const ev = [[0, `w${T.HW * 2} g0.28 t:pack`]];
  const plen = T.P1 - T.P0;
  ev.push([T.P0, `t${plen}:ice@${-T.PL},${T.PL} t${plen}:pow@-240,${-T.LAWN} t${plen}:pow@${T.LAWN},240`]);
  // ---- the pool: kerbs, ice sculptures in it
  for (let d = T.P0; d < T.P1; d += 24) for (const sd of [-1, 1]) O('tn_mall_kerb', d + 12, sd * (T.PL + 3), sd > 0 ? 0 : Math.PI, { fl: OB_NOCOL, low: true });
  for (const sd of [-1, 1]) for (let l = -T.PL + 12; l < T.PL; l += 24) { O('tn_mall_kerb', T.P0 - 3, l, X, { fl: OB_NOCOL, low: true }); O('tn_mall_kerb', T.P1 + 3, l, X, { fl: OB_NOCOL, low: true }); void sd; }
  for (const [d, l, k] of [[T.P0 + 60, 0, 0], [1150, 0, 1], [1880, 0, 0], [T.P1 - 40, 0, 1]]) O('tn_mall_ice' + k, d, l, rnd() * TAU);
  // ---- the rows: lights strung in bare limes, lamp standards between, gaps of ~40 to cross through; the cross walk
  // (CROSS) leaves each row open for a stretch, the easy way between pool and promenade, with a lamp at each corner
  for (const sd of [-1, 1]) for (let d = T.P0 + 30 + (sd > 0 ? 20 : 0), k = 0; d < T.P1 - 20; d += 40, k++) {
    if (d > T.CROSS[0] && d < T.CROSS[1]) continue;
    if (k % 2) O('tn_mall_lamp', d, sd * T.ROW, sd > 0 ? Math.PI : 0); else O('tn_mall_tree' + (k % 4 ? '1' : ''), d, sd * T.ROW, rnd() * TAU);
  }
  // ---- the promenades: jibs on the packed path, benches on the lawn. [ds, side, kind, lats]
  const plinth = (d, l) => { ev.push([d, `R72@${l}^5,5`]); O('tn_mall_plinth', d + 36, l, 0, { fl: OB_NOCOL, low: true }); const sl = Math.sign(l) * (Math.abs(l) + 26); O('tn_mall_statue' + ((Math.abs(d) / 7 | 0) % 3), d + 36, sl, l < 0 ? -X : X); };
  const hedge = (d, len, lats, items) => {
    ev.push([d, `R${len}@${lats.join(',')}^9,9:gold~${items}`]);
    for (let u = 6; u < len - 4; u += 10) { const l = splineAt(lats, u / len), sl = (splineAt(lats, (u + 4) / len) - splineAt(lats, (u - 4) / len)) / 8; O('tn_mall_hedge', d + u, l, Math.atan(sl), { fl: OB_NOCOL, low: true }); }
  };
  const bench = (d, l) => { ev.push([d, `R40@${l}^4,4:wood`]); O('tn_mall_bench', d + 20, l, 0, { fl: OB_NOCOL, low: true }); };
  // left
  plinth(420, -124); ev.push([660, 'K1@-128']); hedge(880, 440, [-112, -132, -148, -136, -114], 'bar140,tok250,gap320:44');
  plinth(1420, -136); ev.push([1640, 'K1@-124']); hedge(1860, 420, [-146, -126, -110, -124, -146], 'tok120,bar240,tok360'); plinth(2300, -126);
  bench(760, -190); bench(1300, -186); bench(2180, -190);
  // right
  hedge(500, 400, [114, 134, 148, 136, 116], 'tok100,bar220,gap300:40'); plinth(1060, 130); ev.push([1280, 'K1@126']);
  hedge(1480, 460, [110, 138, 150, 126, 108], 'bar130,tok250,gap340:44'); plinth(2060, 134); ev.push([2300, 'K1@128']);
  bench(980, 188); bench(1760, 190); bench(2330, 186);
  // lamp standards along the lawns' outer edge
  for (const sd of [-1, 1]) for (let d = 120 + (sd > 0 ? 60 : 0); d < T.GATE - 60; d += 120) O('tn_mall_lamp', d, sd * (T.HW - 8), sd > 0 ? Math.PI : 0);
  // ---- the forecourt: lamps flanking the medallion, a pair of sculptures before the pool
  for (const sd of [-1, 1]) { O('tn_mall_lamp', 150, sd * 70, 0); O('tn_mall_ice' + (sd > 0 ? 1 : 0), 220, sd * 120, sd); O('tn_mall_statue1', 120, sd * 160, sd > 0 ? X : -X); }
  // ---- the climb and the terrace: the grade eases, two long rollers, lamps and statues at the terrace's corners
  ev.push([T.P1, 'g0.22'], [T.P1 + 80, 'o14'], [T.P1 + 230, 'o20'], [T.GATE - 90, 'g0.14']);
  for (const sd of [-1, 1]) { O('tn_mall_statue0', T.GATE - 70, sd * 196, sd > 0 ? X : -X); O('tn_mall_lamp', T.P1 + 60, sd * 120, 0); O('tn_mall_lamp', T.P1 + 220, sd * 120, 0); O('tn_mall_lamp', T.GATE - 70, sd * 120, 0); }
  // ---- the Lantern Gate: the middle arch over the kicker lane, a side arch each side, solid pier feet
  O('tn_mall_gate', T.GATE, 0, X, { fl: OB_NOCOL | OB_OVER });
  // roll-down shutters in the two side arches (48_movers.js), on their own beats, on the uphill face (the gate's roof
  // hides what stands under it). Not the middle arch: the pool line is ice, where nobody can brake to wait for one
  ev.push([T.GATE - 12, 'Pshutm@-103:18'], [T.GATE - 12, 'Pshutm@103:36']);
  O('tn_mall_wing', T.GATE, 115, X, { fl: OB_NOCOL | OB_OVER }); O('tn_mall_wing', T.GATE, -115, -X, { fl: OB_NOCOL | OB_OVER });
  for (const l of [-146, -60, 60, 146]) for (const dd of [-9, 9]) O('tn_mall_pier', T.GATE + dd, l, 0, { fl: 0 });
  // ---- the grand steps: K3 at the top on the middle lane, the steps a roll-over drop across the run
  ev.push([T.KICK, 'K3@0'], [T.STEP, 'D12:90'], [T.STEP + 100, 'g0.32']);
  for (const sd of [-1, 1]) for (const l of [70, 150, 212]) O('tn_mall_lamp', T.STEP - 6, sd * l, 0);
  // the landing plaza: lamps at the edge only, a pair of sculptures at the far end
  // the run narrows past the steps (w280), so the plaza's lamp rows and its edge show in a phone's view
  ev.push([T.STEP + 200, 'w280']);
  for (const sd of [-1, 1]) {
    for (let d = T.STEP + 140, k = 0; d < T.LEN - 40; d += 70, k++) O(k % 2 ? 'tn_mall_tree' + (k % 4 === 1 ? '1' : '') : 'tn_mall_lamp', d + (sd > 0 ? 35 : 0), sd * (d < T.STEP + 300 ? 150 : 108), sd > 0 ? Math.PI : 0);
    O('tn_mall_ice' + (sd > 0 ? 0 : 1), T.LEN - 120, sd * 80, sd);
  }
  // ---- the edge: balustrade, civic halls past it, bare trees between
  for (const sd of [-1, 1]) {
    for (let d = 12; d < T.LEN; d += 24) if (Math.abs(d - T.GATE) > 30) O('tn_mall_balus', d, sd * (T.HW + 12), sd > 0 ? 0 : Math.PI);
    for (let d = 60 + (sd > 0 ? 50 : 0), k = 0; d < T.LEN; d += 110, k++) O('tn_mall_hall' + (k & 1), d, sd * (T.HW + 64), sd > 0 ? 0 : Math.PI);
    for (let d = 30; d < T.LEN; d += 55) O('tn_mall_tree' + (rnd() < 0.5 ? '1' : ''), d + rnd() * 20, sd * (T.HW + 28 + rnd() * 6), rnd() * TAU);
  }
  // ---- ground
  const paint = (ds, lat, cs) => {
    const al = Math.abs(lat), n = vnoise(ds * 0.03, lat * 0.03, 431);
    const mix = (c, e) => { for (let j = 0; j < 3; j++) cs[j] += (c[j] - cs[j]) * e; };
    // the pool: polished dark-blue ice, the lantern's reflection down its middle, skate scratches, glints
    if (ds > T.P0 - 2 && ds < T.P1 + 2 && al < T.PL) {
      mix([118, 158, 204], 0.7);
      const refl = Math.exp(-lat * lat / 90) * (0.5 + 0.5 * vnoise(ds * 0.05, 0, 433));
      if (refl > 0.3) mix([236, 204, 140], Math.min(0.4, (refl - 0.3) * 0.8));
      for (const sd of [-1, 1]) { const q = Math.abs(lat - sd * (T.PL - 10)); if (q < 3 && Math.floor((ds + sd * 20) / 40) % 2 === 0 && (ds % 40) < 16) mix([226, 196, 140], 0.3 * (1 - q / 3)); } // the lamps' reflections
      if (Math.abs(Math.sin(ds * 0.018 + lat * 0.06 + 2 * Math.sin(lat * 0.04)) * Math.sin(ds * 0.007 - lat * 0.05)) < 0.006) mix([236, 244, 255], 0.5);
      if (hashf(Math.floor(ds / 3), Math.floor(lat / 3), 77) < 0.01) mix([255, 255, 255], 0.9);
      return;
    }
    // the kerb strip and the tree rows: granite flags with round grates
    if (ds > T.P0 - 2 && ds < T.P1 + 2 && al >= T.PL && al < T.ROW + 14) {
      const row = Math.floor(ds / 12), u = Math.floor((al - T.PL) / 12), j = ds % 12 < 0.9 || (al - T.PL) % 12 < 0.9;
      if (n < 0.62 || al < T.PL + 6) mix(j ? [150, 144, 166] : [196 + hashf(row, u, 3) * 16, 190 + hashf(row, u, 3) * 16, 210 + hashf(row, u, 3) * 14], 0.6);
      return;
    }
    // the promenade paths: herringbone setts showing through the pack, a lemon-edged border
    if (ds > T.P0 - 40 && ds < T.P1 + 40 && al >= T.ROW + 14 && al < T.LAWN) {
      const e = Math.min(al - T.ROW - 14, T.LAWN - al);
      if (e < 2) { mix([150, 144, 166], 0.55); return; }
      const a = Math.floor((ds + lat) / 6), b = Math.floor((ds - lat) / 6), k = (a + b) & 1;
      if (n > 0.5) mix(k ? [206, 198, 214] : [190, 182, 202], (n - 0.5) * 3 > 0.6 ? 0.6 : (n - 0.5) * 3);
      return;
    }
    // the lawns: brighter powder with wind ripples
    if (ds > T.P0 && ds < T.P1 && al >= T.LAWN) { if (Math.sin(ds * 0.09 + lat * 0.05) > 0.85) mix([214, 224, 246], 0.4); else mix([252, 253, 255], 0.25); return; }
    // the forecourt: coursed setts round our star medallion
    if (ds < T.P0) {
      const dm = ds - 150, rr = Math.hypot(dm, lat), an = Math.atan2(lat, dm), st = 26 + 16 * Math.pow(Math.abs(Math.cos(an * 4)), 4);
      if (rr < st && rr < 44) { mix(rr < 10 ? [255, 216, 74] : Math.floor(an * 8 / TAU + 8.5) & 1 ? [255, 216, 74] : [122, 90, 216], 0.75); return; }
      if (rr < 48) { mix(rr < 46 ? [228, 224, 238] : [130, 124, 150], 0.7); return; }
      const row = Math.floor(ds / 4), u = (lat + 1000) / 7 + (row & 1) * 0.5, j = ds % 4 < 0.8 || (u % 1) < 0.12;
      if (n > 0.45) mix(j ? [150, 144, 166] : [200, 194, 212], 0.65);
      return;
    }
    // the terrace: big flags in a grid, a border of dark granite
    if (ds > T.GATE - 100 && ds < T.STEP) {
      const j = (ds % 16) < 1.2 || ((lat + 1000) % 16) < 1.2;
      mix(j ? [148, 142, 164] : [208 + hashf(Math.floor(ds / 16), Math.floor((lat + 1000) / 16), 5) * 14, 204, 222], n > 0.7 ? 0.25 : 0.6);
      return;
    }
    // the grand steps: pale treads and shadowed risers across the whole width
    if (ds >= T.STEP && ds < T.STEP + 96) { const u = (ds - T.STEP) % 8; mix(u < 1.6 ? [120, 116, 150] : u < 2.6 ? [170, 166, 190] : [232, 230, 242], 0.7); return; }
    // the landing plaza: swept snow in broad bands
    if (ds > T.STEP + 96) {
      // swept snow in broad bands, a granite border along the lamp rows, and a landing medallion: rings of blue ice and
      // violet setts round our star, laid where a course-speed landing comes down
      const dm = ds - T.STEP - 620, rr = Math.hypot(dm, lat * 1.4), an = Math.atan2(lat, dm), st = 18 + 12 * Math.pow(Math.abs(Math.cos(an * 4)), 4);
      if (rr < st) { mix(rr < 6 ? [255, 216, 74] : [240, 226, 170], 0.7); return; }
      if (rr < 100 && Math.floor(rr / 10) % 3 === 0) { mix(Math.floor(rr / 10) % 2 ? [122, 90, 216] : [150, 200, 236], (Math.floor(an * rr / 5) + Math.floor(rr / 5)) & 1 ? 0.45 : 0.3); return; }
      if (ds > T.STEP + 120 && Math.abs(al - (ds < T.STEP + 300 ? 150 : 108)) < 10 && n < 0.65) { mix([196, 190, 212], 0.55); return; }
      const sw = Math.floor((ds + lat * 0.4) / 30) & 1; if (sw) for (let j = 0; j < 3; j++) cs[j] *= 0.97;
    }
  };
  const room = {
    col: '#e4e4f4', tint: 0.3, pat: 'cord', amb: '#3e4084', clear: true, objs, paint,
    light: ['#ffc070', '#ffd890'], lightStep: 260, lightA: 0.28, lightLats: [-0.42, 0, 0.42],
    lanes: [{ l0: -T.PL, l1: T.PL, boost: 0.07, ds0: T.P0, ds1: T.P1 }],
    // the solids in the run go on C.F.botSolid (kit tnBotSolids)
    cliffPrep(C, s0) { tnBotSolids(C, tnObjSolids(objs, s0, T.HW).sort((a, b) => b[0] - a[0])); },
  };
  return { room, ev };
}

townPiece({
  id: 'mall', name: 'Frozen Mall', rule: 'surface', tod: 'night', len: TN_MALL.LEN, w: TN_MALL.HW * 2,
  what: 'A ceremonial promenade down a winter capital: the frozen reflecting pool down the middle is the fast line with nothing to trick on; the tree-lined promenades either side carry plinth ledges, hedge rails and kickers on slower snow. It all ends in the Lantern Gate and a big air off the grand steps.',
  build: tnMallBuild,
});
