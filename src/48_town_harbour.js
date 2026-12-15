// ==== 48_town_harbour.js ====
// Town set piece: the Frozen Harbour (idea board city/ideas_coast.png tile 6, with capital tile 13). Our own version:
// the run crosses the broken sea ice of a small fishing harbour. Open-water leads cut across it; the floes between
// them are stepping stones.
//
// Play rule: route. Two lines the whole length of the room:
//  - the ice line (fast, risky): floe to floe over five leads, 64 to 110 long. Small kickers sit on the floe edges
//    (red chevrons), a narrow ice neck bridges two of the leads, two trawlers frozen in bow-up are grind boxes along
//    their gunwales that throw you off the raised bow over the next lead, a skiff has a timber gangplank kicker over it.
//  - the quay line (safe, slow): a curved timber quay along the left side, never cut by water. Its snow-on-planks drags
//    (a lane with a negative boost), bollards and crab pots crowd it, a jetty swings out half way with the harbour
//    light on its head, and a timber fender rail runs along its edge for the riders who stay dry.
// In the engine: each lead is an X crevasse (fall in = bail; the X stops at the quay's edge, so the quay is dry), and
// the open water is drawn by flat voxel tiles laid over the slot (tn_harbour_water*, placed by an objs function once
// the course is built, so they follow each lead's jagged edges via crackAt). The quay's planks, its edge beam and the
// sea ice are the room's paint hook. The bow-up boats are R rails (heights rising to the bow) beside NOCOL hull
// models, each with a small collider round its wheelhouse.
// Models: tn_harbour_trawler_a / _b (frozen-in fishing boats, rail on opposite gunwales), tn_harbour_skiff (heeled
// skiff, solid), tn_harbour_light (harbour beacon), tn_harbour_bollard, tn_harbour_pots (crab pot stack),
// tn_harbour_piles (quay fender piles), tn_harbour_slab (upturned pressure-ice slab), tn_harbour_shed (fish shed),
// tn_harbour_water0..3 (open water with brash ice, one tile each).
// Surprising: the crevasse paint still shows in the jagged margin round the water tiles; it reads as the dark
// drop to the water. An engine 'water' look for X/Y (crackPaint, 60_render.js) would make the tiles unnecessary.

const TN_HARBOUR_HW = 190;
// the quay's inner edge (a negative lat) at ds: it wanders, and swings out into a jetty half way down
function tnHarbourQuay(ds) {
  let e = -(100 + 10 * Math.sin(ds * 0.0031 + 0.7) + 5 * Math.sin(ds * 0.011));
  const J0 = 1090, J1 = 1250; // the jetty
  if (ds > J0 - 60 && ds < J1 + 60) {
    const u = ds < J0 ? smooth((ds - J0 + 60) / 60) : ds > J1 ? 1 - smooth((ds - J1) / 60) : 1;
    e = lerp(e, -22, u);
  }
  return e;
}
// the leads: [ds, w, [lat0, lat1] spans]. Where a lead meets the quay its span starts just past the quay edge
const TN_HARBOUR_LEADS = [
  [380, 64, [[0, 112], [146, 700]]],       // first lead, an ice neck at 112..146
  [720, 80, [[0, -46], [-14, 700]]],       // a neck close in to the quay
  [1330, 96, [[0, 700]]],                  // past the jetty: water right across
  [1520, 70, [[-58, 700]]],                // the stepping-stone floe joins the quay on its inside
  [2000, 110, [[0, 700]]],                 // the big one
];
function tnHarbourLeadTokens() {
  const ev = [];
  for (const [ds, w, spans] of TN_HARBOUR_LEADS) {
    const q = Math.ceil(Math.max(tnHarbourQuay(ds - 12), tnHarbourQuay(ds + w / 2), tnHarbourQuay(ds + w + 12))) + 4;
    ev.push([ds, spans.map(([a, b]) => `X${w}@${a === 0 ? q : Math.max(a, q)},${b}`).join(' ')]);
  }
  return ev;
}

// ---------- models ----------
const TN_HARBOUR_C = {
  hullA: [0xd8465e, 0xc63e54, 0xe25a70], hullB: [0x2fa6b4, 0x2894a2, 0x3cb8c4], trim: 0xfff1dc, rust: [0xa85a32, 0x8c4a2a],
  deck: [0xb98a5e, 0xae7f54, 0xc2956a], deckD: 0x5e3a24, beam: 0x4a2d1e, pile: [0x7d5233, 0x6e4a2e, 0x8a5d3a],
  iron: [0x2a2436, 0x3a3448, 0x4a4458], snow: 0xf7faff, snowB: 0xdde8f6, snowD: 0xbdcfe8,
  ice: [0xbfe6f2, 0xa8d8ea, 0xd2eef8], iceD: 0x8cc8e0, sea: [0x1c3e58, 0x22486a, 0x2a5a78], seaL: 0x4a86a8,
  glow: 0xffd27a, glowD: 0xf2a94e, glass: 0x3c5878, tang: 0xff8a3c, lemon: 0xffd84a, cyan: 0x3cc4cc, ink: 0x2a2436, cream: 0xfff1dc,
};
const tnHarbourPick = (a, n, seed) => a[(hashf(n, seed, 3) * a.length) | 0];
// a snow cap on everything facing up above z0 (thick, a blue rim where it rolls off)
function tnHarbourSnow(v, z0, seed, bare = 0.12) {
  v.paint((x, y, z, c, top, side) => {
    if (!top || z < z0) return null;
    const h = hashf(x >> 1, y >> 1, seed);
    if (h < bare) return null; // bare patches
    return side ? TN_HARBOUR_C.snowB : h < 0.25 ? TN_HARBOUR_C.snowB : TN_HARBOUR_C.snow;
  });
  // flag the snow flat so slopes don't streak
  for (let z = 0; z < v.sz; z++) for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) {
    const i = v.i(x, y, z); if (v.f[i] === 1 && (v.c[i] === TN_HARBOUR_C.snow || v.c[i] === TN_HARBOUR_C.snowB)) v.f[i] = 3;
  }
  return v;
}
// mirror a model across y (the boat whose rail is on the other gunwale)
function tnHarbourMirror(v) {
  const m = new Vox(v.sx, v.sy, v.sz);
  for (let z = 0; z < v.sz; z++) for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) { const f = v.get(x, y, z); if (f) m.set(x, v.sy - 1 - y, z, v.col(x, y, z), f); }
  return m;
}
// ice rubble packed round anything frozen in: chunks of floe pushed up against it, snow on top
function tnHarbourCollar(v, inside, seed) {
  for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) {
    if (inside(x, y)) continue;
    let near = 99;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (inside(x + dx, y + dy)) near = Math.min(near, Math.hypot(dx, dy));
    if (near > 4) continue;
    const h = Math.round((4.6 - near) * (0.6 + hashf(x >> 1, y >> 1, seed) * 0.7));
    for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? (hashf(x >> 1, y >> 1, seed + 1) < 0.55 ? TN_HARBOUR_C.snow : TN_HARBOUR_C.snowB) : tnHarbourPick(TN_HARBOUR_C.ice, (x >> 1) + (y >> 1) * 7 + z, seed), z === h - 1 ? 3 : 1);
  }
}

// A fishing boat frozen in bow-up: stern sunk in the ice, the bow shoved up by the pack. Its starboard gunwale (high y)
// is the ride: the course lays an R along it, rising with the deck. 88 long, 30 wide. Wheelhouse amidships, to port.
const TN_HARBOUR_BOAT = { L: 88, off: 12, hs: '5,7,9,11,13,15' };
function tnHarbourTrawler(o) {
  const C = TN_HARBOUR_C, L = TN_HARBOUR_BOAT.L, Wd = 30, v = new Vox(L, Wd, 46), cy = 15, hull = o.hull;
  const deckZ = (x) => 1 + Math.round(11 * x / (L - 1)); // the deck rises toward the bow (high x)
  const half = (x) => x > L - 32 ? 13.5 * Math.pow(Math.max(0, (L - 1 - x) / 31), 0.6) : x < 3 ? 12.5 : 13.5; // pointed bow, square transom
  const inHull = (x, y) => x >= 1 && x < L - 1 && Math.abs(y + 0.5 - cy) <= half(x);
  for (let x = 1; x < L - 1; x++) for (let y = 0; y < Wd; y++) {
    const hh = half(x), d = Math.abs(y + 0.5 - cy);
    if (d > hh) continue;
    const dz = deckZ(x), edge = d > hh - 2.4;
    if (!edge) { // the deck: planks along the boat, a dark seam every third, a dark hull floor under it
      v.set(x, y, dz, y % 3 === 0 ? C.deckD : tnHarbourPick(C.deck, y * 13 + ((x + y * 7) / 11 | 0), 4));
      v.set(x, y, 0, C.beam);
      continue;
    }
    for (let z = 0; z <= dz + 2; z++) {
      // the hull side: planks of the hull colour, a cream sheer stripe, the black boot top at the ice, rust weeping
      let c = tnHarbourPick(hull, ((z / 2) | 0) + 5, o.seed);
      if (z === dz + 2) c = hull[0]; // the bulwark cap: the boat's outline from above
      else if (z === dz && d > hh - 1) c = C.trim;
      else if (z <= 1) c = C.ink;
      if (z > 1 && z < dz && x % 15 === 7 && d > hh - 1) c = tnHarbourPick(C.rust, z, x);
      v.set(x, y, z, c);
    }
  }
  // the bow: a stem post, the boat's number on a lemon panel on each flank
  for (let z = 2; z <= deckZ(L - 2) + 4; z++) v.set(L - 2, cy, z, C.beam);
  for (const y of [cy - 13, cy + 12]) for (let x = L - 34; x < L - 26; x++) for (let z = deckZ(x) - 5; z < deckZ(x) - 1; z++) if (z > 1) v.set(x, y, z, (x + z) % 3 ? C.lemon : C.ink);
  // the stern: a dark rubbing strake round the transom
  for (let y = cy - 12; y < cy + 12; y++) v.set(0, y, 2, C.beam);
  // the wheelhouse: amidships, to port (low y), so the starboard gunwale stays clear for the rail
  const wx0 = 34, wx1 = 52, wy0 = cy - 11, wy1 = cy + 2, wz = deckZ(43) + 1, WH = 12;
  for (let x = wx0; x < wx1; x++) for (let y = wy0; y < wy1; y++) for (let z = wz; z < wz + WH; z++) {
    const wallX = x === wx0 || x === wx1 - 1, wallY = y === wy0 || y === wy1 - 1;
    if (!wallX && !wallY) continue;
    let c = o.house, f = 1;
    if (z === wz) c = C.beam;
    else if (z >= wz + 5 && z <= wz + 8) { // windows all round, the bow end lit warm
      const u = wallX ? y - wy0 : x - wx0;
      if (u % 4 !== 0) { c = x === wx1 - 1 || hashf(u, z, 31) < 0.3 ? C.glow : C.glass; f = c === C.glow ? 2 : 1; }
      else c = C.cream;
    }
    v.set(x, y, z, c, f);
  }
  // roof: the house colour with a hull-coloured rim, a drift of snow on it
  v.box(wx0 - 1, wy0 - 1, wz + WH, wx1 + 1, wy1 + 1, wz + WH + 1, C.beam);
  v.box(wx0 - 1, wy0 - 1, wz + WH + 1, wx1 + 1, wy1 + 1, wz + WH + 2, (x, y) => x === wx0 - 1 || x === wx1 || y === wy0 - 1 || y === wy1 ? hull[1] : o.house);
  v.box(wx0 + 1, wy0 + 1, wz + WH + 2, wx1 - 4, wy1 - 1, wz + WH + 4, C.snow, 3);
  // a short mast behind it with a lemon masthead light, a radar bar
  const mx = wx0 - 3, my = wy0 + 5;
  v.box(mx, my, wz, mx + 2, my + 2, wz + WH + 12, C.iron[2]);
  v.box(mx - 3, my, wz + WH + 9, mx + 5, my + 2, wz + WH + 10, C.ink);
  v.set(mx, my, wz + WH + 12, C.lemon, 2); v.set(mx + 1, my, wz + WH + 12, C.lemon, 2);
  // the fish hold's hatch forward of the wheelhouse: a lemon coaming round a dark cover
  for (let x = wx1 + 4; x < wx1 + 16; x++) for (let y = cy - 7; y < cy + 4; y++) v.set(x, y, deckZ(x) + 1, x === wx1 + 4 || x === wx1 + 15 || y === cy - 7 || y === cy + 3 ? C.lemon : (x + y) % 5 ? C.ink : 0x3a3448);
  // gear: a net heap on the foredeck with lemon and tangerine floats, crab pots stacked aft of the wheelhouse
  for (let x = L - 20; x < L - 9; x++) for (let y = cy - 6; y < cy + 4; y++) {
    if (Math.abs(y + 0.5 - cy) > half(x) - 3) continue;
    const h = 2 + (hashf(x >> 1, y >> 1, 77) * 2 | 0);
    for (let z = 1; z <= h; z++) v.set(x, y, deckZ(x) + z, z === h && hashf(x, y, 78) < 0.2 ? (x & 1 ? C.tang : C.lemon) : o.net);
  }
  for (const [px, py] of [[wx0 - 10, cy - 10], [wx0 - 10, cy - 4], [wx0 - 17, cy - 10]]) {
    const z0 = deckZ(px) + 1;
    for (let x = px; x < px + 6; x++) for (let y = py; y < py + 5; y++) for (let z = z0; z < z0 + 4; z++)
      if (x === px || x === px + 5 || y === py || y === py + 4 || z === z0 + 3) v.set(x, y, z, (x + y + z) & 1 ? C.ink : C.iron[2]);
  }
  tnHarbourCollar(v, inHull, o.seed);
  // snow drifted into the sunk stern
  for (let x = 2; x < 18; x++) for (let y = 0; y < Wd; y++) if (inHull(x, y) && Math.abs(y + 0.5 - cy) < half(x) - 2.4) { const h = Math.max(0, Math.round(3 - x * 0.18 + hashf(x >> 1, y >> 1, 5))); for (let z = deckZ(x) + 1; z <= deckZ(x) + h; z++) v.set(x, y, z, TN_HARBOUR_C.snow, 3); }
  return v;
}
def('tn_harbour_trawler_a', { N: 64, col: 5, outline: 'soft' }, () => tnHarbourTrawler({ hull: TN_HARBOUR_C.hullA, house: 0xfff1dc, net: 0x3a6a7a, seed: 11 }));
def('tn_harbour_trawler_b', { N: 64, col: 5, outline: 'soft' }, () => tnHarbourMirror(tnHarbourTrawler({ hull: TN_HARBOUR_C.hullB, house: 0xe8507a, net: 0x7a5ad8, seed: 23 })));

// A skiff frozen in heeled over, half full of snow: a solid lump to jump. Tangerine-and-ink boot top (solid).
def('tn_harbour_skiff', { N: 48, col: 9, outline: 'soft' }, () => {
  const L = 30, Wd = 16, v = new Vox(L, Wd, 14), cy = 8;
  const half = (x) => x > L - 9 ? 6 * Math.sqrt(Math.max(0, (L - 1 - x) / 8)) : 6;
  const inHull = (x, y) => x >= 1 && x < L - 1 && Math.abs(y + 0.5 - cy) <= half(x);
  for (let x = 1; x < L - 1; x++) for (let y = 0; y < Wd; y++) {
    const d = y + 0.5 - cy, hh = half(x);
    if (Math.abs(d) > hh) continue;
    const heel = Math.round(-d * 0.45); // rolled toward low y: that side sits in the ice, the other gunwale rides high
    const top = 6 + heel, edge = Math.abs(d) > hh - 1.4;
    for (let z = 0; z <= top; z++) {
      if (!edge) { if (z < top - 2) v.set(x, y, z, TN_HARBOUR_C.snow, 3); continue; } // full of snow
      let c = z === top ? TN_HARBOUR_C.beam : z === top - 1 ? TN_HARBOUR_C.cream : tnHarbourPick(TN_HARBOUR_C.hullB.map(c => c ^ 0x301000), z >> 1, 5);
      if (z <= 2) c = ((x + y + z) >> 1) & 1 ? TN_HARBOUR_C.tang : TN_HARBOUR_C.ink; // the hazard boot top
      v.set(x, y, z, c);
    }
  }
  // thwarts and an oar left across them
  for (const x of [9, 17]) for (let y = cy - 5; y < cy + 6; y++) v.set(x, y, 6 + Math.round(-(y + 0.5 - cy) * 0.45) - 1, TN_HARBOUR_C.deckD);
  v.line(4, cy - 6, 8, 25, cy + 5, 10, TN_HARBOUR_C.pile[2]);
  v.box(23, cy + 4, 9, 27, cy + 7, 11, TN_HARBOUR_C.pile[0]);
  // a lemon buoy hung off the high gunwale
  v.box(13, Wd - 2, 6, 16, Wd, 9, TN_HARBOUR_C.lemon);
  tnHarbourCollar(v, inHull, 41);
  return tnHarbourSnow(v, 7, 42, 0.55);
});

// The harbour light: a round tower in cream and tangerine bands on a stone plinth, a gallery, a lantern that glows
def('tn_harbour_light', { N: 48, col: 8, outline: 'soft', night: true }, (n) => {
  const v = new Vox(22, 22, 58), c = 11;
  // plinth: dressed stone, the hazard band at its foot
  v.box(2, 2, 0, 20, 20, 7, (x, y, z) => z < 2 ? (((x + y + z) >> 1) & 1 ? TN_HARBOUR_C.tang : TN_HARBOUR_C.ink) : ((x >> 2) + (y >> 2) + (z >> 1)) & 1 ? 0xb9b3c4 : 0xa8a2b6);
  v.box(2, 2, 7, 20, 20, 9, TN_HARBOUR_C.snow, 3);
  // the tower, tapering, banded
  v.cyl(c, c, 7, 42, (t) => 6.2 - t * 1.6, (x, y, z) => (((z - 7) / 6) | 0) % 2 ? TN_HARBOUR_C.tang : TN_HARBOUR_C.cream);
  // a door and two slit windows facing the run
  v.box(16, 10, 9, 18, 12, 15, TN_HARBOUR_C.beam);
  for (const z of [22, 32]) v.box(15, 10, z, 17, 12, z + 3, TN_HARBOUR_C.glow, 2);
  // the gallery: a dark deck and a rail round it
  v.cyl(c, c, 42, 44, 7.5, TN_HARBOUR_C.ink);
  v.cyl(c, c, 44, 45, 7.5, TN_HARBOUR_C.snow, 3);
  for (let a = 0; a < 24; a++) { const x = Math.round(c - 0.5 + 7 * Math.cos(a / 24 * TAU)), y = Math.round(c - 0.5 + 7 * Math.sin(a / 24 * TAU)); v.box(x, y, 45, x + 1, y + 1, 48, a % 3 ? TN_HARBOUR_C.iron[1] : TN_HARBOUR_C.ink); }
  // the lantern: glazing that glows, a dark dome with snow on it
  v.cyl(c, c, 45, 52, 4, (x, y, z) => (x + y) % 4 === 0 ? TN_HARBOUR_C.ink : n ? 0xfff0b0 : TN_HARBOUR_C.glow, 2);
  v.cyl(c, c, 52, 55, (t) => 4.5 - t * 3, TN_HARBOUR_C.ink);
  v.cyl(c, c, 54, 56, 1.6, TN_HARBOUR_C.snow, 3);
  v.box(c - 1, c - 1, 56, c, c, 58, TN_HARBOUR_C.lemon, 2);
  return v;
});

// A bollard on the quay: a squat iron post with a cap, a frozen mooring rope draped over it, snow on top
def('tn_harbour_bollard', { N: 24, col: 2.5 }, () => {
  const v = new Vox(9, 9, 9);
  v.box(1, 1, 0, 8, 8, 1, TN_HARBOUR_C.beam);
  v.cyl(4.5, 4.5, 1, 5, 2.4, TN_HARBOUR_C.iron[0]);
  v.cyl(4.5, 4.5, 5, 7, 3.4, TN_HARBOUR_C.iron[1]);
  v.cyl(4.5, 4.5, 7, 8, 2.8, TN_HARBOUR_C.snow, 3);
  // the rope: lemon, looped round the neck and off over the edge
  for (let a = 0; a < 16; a++) v.set(Math.round(4 + 2.9 * Math.cos(a / 16 * TAU)), Math.round(4 + 2.9 * Math.sin(a / 16 * TAU)), 4, TN_HARBOUR_C.lemon);
  v.line(7, 4, 4, 8, 4, 1, TN_HARBOUR_C.lemon);
  return v;
});

// Crab pots stacked on the quay: wire cages on dark frames, floats in our colours, a coil of line, snow on the top ones
def('tn_harbour_pots', { N: 32, col: 6, outline: 'soft' }, () => {
  const v = new Vox(18, 14, 16);
  const pot = (x0, y0, z0, k) => {
    for (let x = x0; x < x0 + 7; x++) for (let y = y0; y < y0 + 6; y++) for (let z = z0; z < z0 + 5; z++) {
      const fx = x === x0 || x === x0 + 6, fy = y === y0 || y === y0 + 5, fz = z === z0 || z === z0 + 4;
      if ((fx && fy) || (fx && fz) || (fy && fz)) v.set(x, y, z, TN_HARBOUR_C.ink);
      else if (fx || fy || fz) { if ((x + y + z) & 1) v.set(x, y, z, k ? 0xa85a32 : 0x8a3f32); }
    }
  };
  pot(0, 0, 0, 0); pot(8, 0, 0, 1); pot(0, 7, 0, 1); pot(9, 7, 0, 0); pot(1, 1, 5, 1); pot(8, 4, 5, 0); pot(4, 3, 10, 1);
  tnHarbourSnow(v, 12, 61, 0.4);
  // floats: lemon, tangerine, cyan, tied on
  for (const [x, y, z, c] of [[15, 1, 1, TN_HARBOUR_C.lemon], [16, 9, 1, TN_HARBOUR_C.tang], [0, 12, 5, TN_HARBOUR_C.cyan]]) v.box(x, y, z, x + 2, y + 3, z + 3, c);
  return v;
});

// Fender piles along the quay's edge: three timber piles in a row, iron bands, snow caps (low: ridden past, not into)
def('tn_harbour_piles', { N: 32 }, () => {
  const v = new Vox(5, 20, 8);
  for (const y of [1, 8, 15]) {
    v.cyl(2.5, y + 2, 0, 6, 2.1, (x, yy, z) => z === 3 ? TN_HARBOUR_C.ink : tnHarbourPick(TN_HARBOUR_C.pile, z >> 1, y));
    v.cyl(2.5, y + 2, 6, 7, 2.1, TN_HARBOUR_C.snow, 3);
  }
  v.box(0, 1, 2, 1, 19, 3, TN_HARBOUR_C.beam); // a wale along their faces
  return v;
});

// An upturned slab of sea ice: pushed up where floes ground together, tilted, layered, snow on its back
def('tn_harbour_slab', { N: 48, col: 7, outline: 'soft' }, () => {
  const v = new Vox(20, 14, 13);
  for (let x = 0; x < 20; x++) for (let y = 0; y < 14; y++) {
    const u = x / 19, w = 1 - Math.abs(y - 6.5) / 7;
    const h = Math.round((2 + 10 * u) * Math.sqrt(Math.max(0, w)) * (0.85 + hashf(x >> 2, y >> 2, 3) * 0.3));
    if (h < 1) continue;
    for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 && x < 17 ? TN_HARBOUR_C.snow : ((z + (x >> 2)) % 4 === 0 ? TN_HARBOUR_C.iceD : tnHarbourPick(TN_HARBOUR_C.ice, z + (y >> 2), 7)), z === h - 1 && x < 17 ? 3 : 1);
  }
  // a smaller slab leaning on it
  for (let x = 2; x < 10; x++) for (let y = 9; y < 14; y++) { const h = Math.round(1 + (x - 2) * 0.8); for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? TN_HARBOUR_C.snowB : TN_HARBOUR_C.ice[2], z === h - 1 ? 3 : 1); }
  return v;
});

// A fish shed on the quay's land side: rose planks, a big door on the quay end, lit window, snow roof, icicles
def('tn_harbour_shed', { N: 48, col: [24, 16], outline: 'soft', night: true }, (n) => {
  const L = 44, Wd = 30, v = new Vox(L, Wd, 36), WZ = 15, cy = Wd / 2;
  v.box(0, 0, 0, L, Wd, 1, TN_HARBOUR_C.beam);
  for (let x = 1; x < L - 1; x++) for (let y = 1; y < Wd - 1; y++) {
    const roof = WZ + Math.round((cy - Math.abs(y + 0.5 - cy)) * 0.9);
    const wallX = x === 1 || x === L - 2, wallY = y === 1 || y === Wd - 2;
    if (!wallX && !wallY) continue;
    for (let z = 1; z < (wallX ? roof : WZ); z++) {
      // vertical boards, a dark gap every fourth, darker toward the foot where the snow wets them
      let c = (wallX ? y : x) % 4 === 0 ? 0x8a3f32 : tnHarbourPick([0xb4485c, 0xa84256, 0xc0546a], ((wallX ? y : x) >> 2) * 3 + (wallX ? 1 : 2), 9);
      let f = 1;
      if (z < 3) c = 0x7d3a40;
      // the doors on both ends (the camera sees both x ends): big, timber, braced; a lit window over them
      const u = y + 0.5 - cy;
      if (wallX && Math.abs(u) < 7 && z < 12) c = z === 11 || Math.abs(u) > 6 ? TN_HARBOUR_C.cream : (Math.abs(Math.abs(u) * 1.6 - z) < 1 ? TN_HARBOUR_C.beam : tnHarbourPick(TN_HARBOUR_C.deck, (y >> 1), 3));
      else if (wallX && Math.abs(u) < 3 && z >= 15 && z < 20) { c = n || hashf(x, 1, 2) < 0.7 ? TN_HARBOUR_C.glow : TN_HARBOUR_C.glass; f = c === TN_HARBOUR_C.glow ? 2 : 1; }
      else if (wallY && x % 12 > 4 && x % 12 < 9 && z >= 6 && z < 11) { c = (x % 12 === 6) || z === 8 ? TN_HARBOUR_C.cream : TN_HARBOUR_C.glow; f = c === TN_HARBOUR_C.glow ? 2 : 1; }
      v.set(x, y, z, c, f);
    }
  }
  // the roof: dark fascia, thick snow, a blue rim; icicles at the eaves
  for (let x = 0; x < L; x++) for (let y = 0; y < Wd; y++) {
    const roof = WZ + Math.round((cy - Math.abs(y + 0.5 - cy)) * 0.9);
    v.set(x, y, roof, TN_HARBOUR_C.beam);
    v.set(x, y, roof + 1, TN_HARBOUR_C.snow, 3); v.set(x, y, roof + 2, y === 0 || y === Wd - 1 || x === 0 || x === L - 1 ? TN_HARBOUR_C.snowB : TN_HARBOUR_C.snow, 3);
    if ((y === 0 || y === Wd - 1) && hashf(x, y, 5) < 0.4) v.set(x, y, roof - 1, 0xdff4ff, 3);
  }
  // a stovepipe with a lemon cap, a float hung by the door, a sign board of our own (a crab in lemon on ink)
  v.box(30, 8, WZ + 6, 32, 10, 34, TN_HARBOUR_C.iron[0]); v.box(29, 7, 33, 33, 11, 34, TN_HARBOUR_C.lemon);
  for (const x of [0, L - 1]) { v.box(x, 4, 4, x + 1, 7, 7, TN_HARBOUR_C.lemon); v.box(x, cy - 4, 12, x + 1, cy + 4, 15, TN_HARBOUR_C.ink); v.box(x, cy - 2, 13, x + 1, cy + 2, 14, TN_HARBOUR_C.lemon, 2); }
  return v;
});

// An ice-fishing shack out on a floe: a little plank hut on timber skids, its door to the run, a stovepipe smoking,
// a fishing hole beside it with a stool. Built, so it is solid: the tangerine-and-ink band round its skirt
for (const [k, wall] of [[0, [0xffd84a, 0xf2c83a, 0xffe06a]], [1, [0xe8507a, 0xd8466e, 0xf05e86]]]) def('tn_harbour_shack' + k, { N: 48, col: 7, outline: 'soft' }, () => {
  const C = TN_HARBOUR_C, v = new Vox(20, 18, 20), x0 = 3, x1 = 15, y0 = 3, y1 = 13, WZ = 11;
  for (const y of [y0, y1 - 1]) v.box(x0 - 2, y, 0, x1 + 2, y + 1, 1, C.beam); // skids
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = 1; z < WZ + 4; z++) {
    const wx = x === x0 || x === x1 - 1, wy = y === y0 || y === y1 - 1;
    if (!wx && !wy) continue;
    const roof = WZ + Math.round(((y1 - y0) / 2 - Math.abs(y + 0.5 - (y0 + y1) / 2)) * 0.7);
    if (z >= roof) continue;
    let c = (wx ? y : x) % 3 === 0 ? C.beam : tnHarbourPick(wall, ((wx ? y : x) / 3 | 0) + (wx ? 0 : 5), k + 3), f = 1;
    if (z < 3) c = ((x + y + z) >> 1) & 1 ? C.tang : C.ink;
    else if (x === x1 - 1 && Math.abs(y + 0.5 - (y0 + y1) / 2) < 2.5 && z < 10) c = z === 9 || Math.abs(y + 0.5 - (y0 + y1) / 2) > 2 ? C.cream : C.beam; // the door, downhill end
    else if (x === x0 && Math.abs(y + 0.5 - (y0 + y1) / 2) < 2 && z >= 6 && z < 9) { c = C.glow; f = 2; }
    v.set(x, y, z, c, f);
  }
  for (let x = x0 - 1; x < x1 + 1; x++) for (let y = y0 - 1; y < y1 + 1; y++) {
    const roof = WZ + Math.round(((y1 - y0) / 2 - Math.abs(y + 0.5 - (y0 + y1) / 2)) * 0.7);
    v.set(x, y, roof, C.beam); v.set(x, y, roof + 1, hashf(x >> 1, y >> 1, k) < 0.2 ? C.snowB : C.snow, 3);
  }
  v.box(5, 5, WZ + 2, 7, 7, 19, C.iron[0]); v.box(4, 4, 18, 8, 8, 19, C.ink);
  // the fishing hole: dark water in a ring of slush, a stool and a rod beside it
  v.cyl(17, 4, 0, 1, 2, C.sea[0], 3); v.set(17, 4, 0, C.seaL, 3);
  v.box(16, 8, 0, 18, 10, 2, C.pile[0]); v.line(18, 9, 2, 19, 4, 6, C.ink);
  return v;
});

// Open water: flat dark sea with ripple bands, slush and floating brash ice. Four tiles 13 square, laid edge to edge over
// the leads, always the same way round: the ripple bands repeat every tile, so they run on unbroken from one to the next
const TN_HARBOUR_TILE = 8;
for (let k = 0; k < 4; k++) def('tn_harbour_water' + k, { N: 64, outline: false, shadow: false }, () => {
  const S = TN_HARBOUR_TILE, v = new Vox(S + 2, S + 2, 4), w = TAU / S;
  for (let x = 0; x < S + 2; x++) for (let y = 0; y < S + 2; y++) {
    // swell across the lead (bands along the run), a slower cross ripple
    const b = Math.sin(x * w + Math.sin(y * w) * 1.2) + 0.3 * Math.sin(y * w * 2 + k);
    v.set(x, y, 0, b > 1.2 ? TN_HARBOUR_C.seaL : b > 0.35 ? TN_HARBOUR_C.sea[2] : b > -0.7 ? TN_HARBOUR_C.sea[1] : TN_HARBOUR_C.sea[0], 3);
  }
  // brash: one or two chunks afloat on some tiles, a flat pan of new ice on the last
  const rnd = mulberry32(900 + k), n = [0, 1, 1, 1][k];
  for (let j = 0; j < n; j++) {
    const pan = k === 3, cx = 2 + rnd() * (S - 4), cy = 2 + rnd() * (S - 4), r = pan ? 3.4 : 0.9 + rnd() * 1.1, h = pan ? 1 : 1 + (rnd() < 0.4 ? 1 : 0);
    for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.2);
      if (d > r * (0.8 + 0.3 * hashf(x, y, k))) continue;
      for (let z = 0; z <= h; z++) v.set(x, y, z, z === h ? (d > r - 1 ? TN_HARBOUR_C.ice[0] : TN_HARBOUR_C.snow) : TN_HARBOUR_C.iceD, z === h ? 3 : 1);
    }
  }
  return v;
});

// ---------- the piece ----------
townPiece({
  id: 'harbour', name: 'Frozen Harbour', rule: 'route', tod: 'day', len: 2400, w: 2 * TN_HARBOUR_HW,
  what: 'Hop floe to floe over open-water leads (kickers on the floe edges, frozen trawlers to grind and launch off), or stay dry on the curved timber quay: safe, but its snowy planks drag.',
  build() {
    const HW = TN_HARBOUR_HW, Q = tnHarbourQuay, B = TN_HARBOUR_BOAT;
    const objs = [], rnd = mulberry32(4471);
    const o = (m, ds, lat, rot, x) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, x));
    // the boats: [ds of the bow end, lat of the middle, model]. The course's R lies along the riding gunwale
    // [ds of the middle, lat of the middle, model, yaw, which gunwale]: frozen in a little askew
    const boats = [[560, 56, 'a', 0.08, 1], [1840, -6, 'b', -0.1, -1]];
    // a point on the boat: dx along it from the middle, dy across (+ starboard) -> [ds, lat]
    const onBoat = ([ds, lat, , a], dx, dy) => [ds + dx * Math.cos(a) - dy * Math.sin(a), lat + dx * Math.sin(a) + dy * Math.cos(a)];
    for (const b of boats) o('tn_harbour_trawler_' + b[2], b[0], b[1], b[3], { fl: OB_NOCOL });
    const boatRail = (b) => { const p0 = onBoat(b, -B.L / 2 + 6, b[4] * B.off), p1 = onBoat(b, B.L / 2 - 4, b[4] * B.off); return [Math.round(p0[0]), `R${Math.round(p1[0] - p0[0])}@${Math.round(p0[1])},${Math.round(p1[1])}^${B.hs}:gold`]; };
    // the quay's edge: fender piles all along it, bollards on the cap between the rail stretches
    for (let d = 10; d < 2390; d += 96) o('tn_harbour_piles', d, Q(d) + 1, 0, { low: true });
    const railAt = (d) => (d > 110 && d < 700) || (d > 1520 && d < 1980);
    for (let d = 40; d < 2380; d += 64) if (!railAt(d) && !(d > 1060 && d < 1280)) o('tn_harbour_bollard', d, Q(d) - 5, 0);
    // the land side of the quay: crab pots, fishermen, lanterns, sheds beyond the edge
    for (let d = 60; d < 2380; d += 150 + rnd() * 70) { o('tn_harbour_pots', d, Q(d) - 62 - rnd() * 20, rnd() * TAU); if (rnd() < 0.6) o('fan' + ((rnd() * 6) | 0), d + 18, Q(d) - 52 - rnd() * 18, rnd() * TAU); }
    for (let d = 120; d < 2380; d += 260) o('lanternpost', d, -HW - 12, 0);
    for (const d of [180, 520, 860, 1400, 1760, 2140]) { o('tn_harbour_shed', d, -HW - 44 - rnd() * 10, Math.PI / 2 * (rnd() < 0.5 ? 1 : -1) + Math.PI / 2); o('fan' + ((rnd() * 6) | 0), d + 30, -HW - 14, rnd() * TAU); }
    // the jetty head: the harbour light, crab pots, people watching the jumps
    o('tn_harbour_light', 1170, -44, 0);
    o('tn_harbour_pots', 1150, -84, 0.4); o('tn_harbour_bollard', 1110, -32, 0); o('tn_harbour_bollard', 1235, -30, 0);
    for (let k = 0; k < 4; k++) o('fan' + k, 1120 + k * 30, -60 - (k & 1) * 10, 0.5 + k);
    // skiffs frozen in on the floes: one to jump with its gangplank kicker, the rest out on the ice
    o('tn_harbour_skiff', 960, 40, 0.2);
    o('tn_harbour_skiff', 230, 150, -0.6); o('tn_harbour_skiff', 1660, 140, 2.6);
    // ice-fishing shacks out on the floes, off the main hops
    for (const [d, l, r, k] of [[470, 150, 0.1, 0], [1000, 130, -0.2, 1], [1630, 90, 0.3, 0], [2150, 150, 0, 1], [2300, -40, 0.15, 0]]) o('tn_harbour_shack' + k, d, l, r);
    // upturned slabs where the floes press together: off the line, mostly at the run's right edge and out on the sea ice
    for (const [d, l, r] of [[300, 176, 0.3], [520, 186, 2], [870, 176, 1], [1100, 182, 4], [1450, 176, 0.5], [1800, 186, 3], [2250, 172, 1.4], [1600, 30, 0.4], [2250, 70, 2.2]]) o('tn_harbour_slab', d, l, r);
    for (let d = 40; d < 2400; d += 70 + rnd() * 50) { const l = HW + 40 + rnd() * 200; o(rnd() < 0.7 ? 'tn_harbour_slab' : 'tn_harbour_skiff', d, l, rnd() * TAU); }
    // the open water, laid once the course is built so it follows each lead's jagged edges
    const water = (C, room) => {
      const out = [], R = mulberry32(77), S = TN_HARBOUR_TILE;
      for (const c of C.F.crack) {
        if (c.s < room.s0 || c.s > room.s0 + 2400) continue;
        for (let s = c.s - 12; s < c.s + c.w + 12; s += S) for (let lat = Math.max(c.l0, -HW - 30); lat < Math.min(c.l1, HW + 120); lat += S) {
          let inside = true;
          for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) if (!crackAt(C, s + a + S / 2, lat + b + S / 2)) { inside = false; break; }
          if (!inside) continue;
          const q = R(), m = q < 0.72 ? 0 : q < 0.86 ? 1 : q < 0.95 ? 2 : 3;
          out.push({ m: 'tn_harbour_water' + m, ds: s + S / 2 - room.s0, lat: lat + S / 2, rot: 0, low: true });
        }
      }
      return out;
    };
    const room = {
      col: '#dcecf8', tint: 0.45, pat: 'ice', offTint: 0.35, amb: '#c8d8f0', clear: true,
      // the quay drags: snow on planks (a lane of the room's own, no paint of its own)
      lanes: [{ l0: -1000, l1: -112, boost: -0.06 }],
      objs: (C, r) => objs.concat(water(C, r)),
      paint(ds, lat, cs) {
        const e = Q(ds);
        if (lat < e && lat > -HW - 16) {
          // the quay: weathered planks laid along the run, butt joints staggered, snow drifted in streaks along them
          const L = lat + 2000, pl = Math.floor(L / 4), joint = ((ds + pl * 37) % 58) < 1.4;
          const snow = vnoise(ds * 0.012, lat * 0.11, 41) > 0.52 + Math.min(0.1, (e - lat) * 0.0015);
          const wood = tnHarbourPick([[138, 112, 92], [126, 100, 82], [150, 124, 102]], pl, 6);
          if (e - lat < 3.2) { cs[0] = 74; cs[1] = 52; cs[2] = 40; if (Math.floor(ds / 3) % 9 === 0) { cs[0] = cs[1] = cs[2] = 40; } return; } // the cap beam, bolted
          if (lat < -HW - 12) { cs[0] = 74; cs[1] = 52; cs[2] = 40; return; } // its landward kerb
          if (L % 4 < 0.7 || joint) { if (snow) { cs[0] *= 0.9; cs[1] *= 0.92; cs[2] *= 0.97; } else { cs[0] = 84; cs[1] = 62; cs[2] = 50; } return; }
          if (!snow) { cs[0] = wood[0]; cs[1] = wood[1]; cs[2] = wood[2]; }
          return;
        }
        if (lat < e) return; // the harbour street behind the quay: plain snow
        // just off the quay: its shadow on the ice, as if it stands a step above
        if (lat - e < 5) { const k = 0.72 + (lat - e) * 0.05; cs[0] *= k; cs[1] *= k; cs[2] *= Math.min(1, k + 0.12); return; }
        // the sea ice: long wind drifts of snow on the floes, darker young ice in old refrozen cracks
        const dr = vnoise(ds * 0.006, lat * 0.035, 43);
        if (dr > 0.64) { const t = Math.min(0.55, (dr - 0.64) * 4); cs[0] += (248 - cs[0]) * t; cs[1] += (251 - cs[1]) * t; cs[2] += (255 - cs[2]) * t; }
        const rc = Math.abs(Math.sin(ds * 0.009 + lat * 0.021 + 2 * Math.sin(lat * 0.013)));
        if (rc < 0.035) { cs[0] = cs[0] * 0.7 + 30; cs[1] = cs[1] * 0.75 + 40; cs[2] = cs[2] * 0.8 + 50; }
        // far out past the run: the harbour opens to the sea, open water between the pans
        if (lat > HW + 150 && vnoise(ds * 0.008, lat * 0.01, 47) > 0.55) { const b = Math.sin(ds * 0.2 + lat * 0.05) > 0.8; cs[0] = b ? 74 : 34; cs[1] = b ? 134 : 74; cs[2] = b ? 168 : 110; }
      },
    };
    // the lines through it
    const ev = [
      [0, `w${2 * HW} t:pack g0.3`],
      // the dry line: a fender rail along the quay edge, curving with it (rideable, gold); a second after the jetty
      [120, `R560@${[0, 1, 2, 3, 4, 5].map(k => Math.round(Q(120 + k * 112) - 6)).join(',')}:gold`],
      [1530, `R440@${[0, 1, 2, 3, 4].map(k => Math.round(Q(1530 + k * 110) - 6)).join(',')}:gold`],
      // the ice line: floe-edge kickers before the leads, a gangplank over the skiff, the boats' gunwale rails
      [318, 'K1@40'],
      boatRail(boats[0]), boatRail(boats[1]),
      [655, 'K1@-30'],
      [890, 'K1w@40'],
      [1240, 'K2@90'],
      [1452, 'K1@20'],
      [1918, 'K2@80'],
      ...tnHarbourLeadTokens(),
    ];
    ev.sort((a, b) => a[0] - b[0]);
    return { room, ev };
  },
});
