// ==== 48_town_hulls.js ====
// Hull Graveyard (town set piece, rule 'jib'; idea board: project files city/ideas_capital.png, tile 15). A breaker's
// yard on the frozen shore: you come in through the gate of a yard walled on its landward side, and the basin inside
// opens to the sea on the other. Old ships wait in the ice to be cut up, and they are three lines down the room:
//   high (left, lat -265..-100): a chain of eight hulls thrown down the yard nose to tail, each at its own yaw (0 to 22.5
//     degrees either way, up to 30 off the last), staggered across the left of the yard, two heeled well over. Grind a
//     lemon-capped gunwale, fly off the bow onto the next one's stern gunwale, and so on to the bottom gate without
//     touching the ice (ds 250-2850): TN_HULLS_CHS lays them, each stern on the flights off the last bow. Tokens and
//     cutters' stays (bars) on most of them, late on the rail.
//     Hidden in it, the hold (ds ~940-1280): the bulk carrier's deck is broken open; the hatch coaming down its middle
//     (a rail from its stern, or a transfer off either gunwale) bends down into the hold and leaves you on its floor.
//     Ride the hold and swing right out through the gash torn in its side; miss it and the bow closes in.
//   middle: a hull cut open lengthwise lying on its keel, its sides a half-pipe (H in a span: blue frames for rungs,
//     torch-cut lips, ds 400-1260); then a capsized hull along the lead's edge, its red bottom a quarter-pipe (Q in a
//     span) up to the keel to air off (ds 1440-2160). Both lie a little askew, leaning opposite ways (q.sk), plating cut
//     off them lying on the ice; below them the sunk container box and a mast lying down the line. Loose wrecks (cut
//     sections: two bows, a midbody, a stern with gunwales to grind) lie at all angles between the lines.
//   low (right, lat 100-180): the icebreaker that cut the lead lies frozen in at its head; the lead is black ice (fast),
//     with open water both sides (X..:w) and twice across it (ollie it), two masts lying in it to grind (ds 280-3060).
//     At ds 860 a sunken cargo ship's derrick off its seaward edge swings its last load across the lead (Matt's pick,
//     2026-12-16): low in the lead's middle, high at its edges; ride an edge under it, time it, or ollie it.
//
// Play rule: the hulls are solid (invisible peg colliders down each keel, or round the hold's walls), their gunwales are
// rails (the bar drawn by the hull model, not the engine). The pipes are terrain (40_course.js pipeZ, PIPE_LOOKS here).
//
// Models (all new, one voxel = one unit):
//   tn_hulls_<v>_<0|1|2>  hull sections (stern, middle, bow) of the hull variants <v> (TN_HULLS_V): cargo ships,
//                         icebreakers, a trawler and the bulk carrier with the open hold, in three rust colourways (oxide
//                         red, ochre, flaking teal). Each section is a third of the hull, built from one hull function
//   tn_hulls_rib, tn_hulls_bulb, tn_hulls_screw   frame stubs along the cut-open hull's lips; the capsized hull's bow
//                         bulb and its rudder and propeller (both solid)
//   tn_hulls_mastfoot, tn_hulls_floe   the foot of a mast lying in the lead (its boom the rail), brash on the lead's edges
//   tn_hulls_wall, tn_hulls_gatepost, tn_hulls_gateleaf, tn_hulls_girder   the yard wall (concrete panels, mesh and
//                         wire), the gates and their sign girders
//   tn_hulls_box_<r|b|v>, tn_hulls_boxjib, tn_hulls_plates, tn_hulls_scrap, tn_hulls_lamp, tn_hulls_bollard, tn_hulls_sheet,
//   tn_hulls_chain        the yard's scrap
//   tn_hulls_peg<r>       invisible colliders (radius r)
//   tn_hulls_derrick      (a PROP, token Ptnhullsderrick@<mast lat>) the wreck's derrick: tn_hulls_dkdeck (the foredeck
//                         in the ice), _dkmast (king post), _dkboom, _dkload0..12 (crate in a cargo net at 13 swing
//                         angles). Its swing shares the crane loads' pendulum and hit (48_town_crane.js, L.G); its
//                         bots move to a safe lane (line.botLat, 51_bots.js)
// Surprising: the room's cliffPrep hook marks the gunwale rails (mat 'hull' in the script) bar:false, the hold's coaming
// (mat 'coam') noBot (a player's line: bots never plan or mount it; one that falls in is steered out through the gash by
// botPath), and pushes the hulls and the water's edges to C.F.botSolid far-first (railed hulls with ride, so a bot heading
// for a gunwale is not pushed off it). The gunwale rails end a little into the bow's taper: one that followed the bow round
// threw riders across onto the next hull's far side, or into the hold. The room is 540 wide (the chain needs the left 165). Hull rotations are kept to multiples of 7.5
// degrees so the 48 baked angles of the three sections line up without seams. Ice Coast rides it straight (no sway).

// ---------- the hulls ----------
const TN_HULLS_T = {
  // L long, B beam; xb where the bow starts to narrow (fraction of L), pw: bow taper power (big = blunt spoon bow)
  cargo: { L: 288, B: 56, xb: 0.74, pw: 1.7, tr: 0.82, fc: 0.9 },
  ice: { L: 222, B: 62, xb: 0.7, pw: 2.6, tr: 0.7, fc: 0 },
  trawl: { L: 144, B: 42, xb: 0.62, pw: 1.8, tr: 0.62, fc: 0.8 },
  bulk: { L: 348, B: 76, xb: 0.8, pw: 1.8, tr: 0.86, fc: 0 }, // the bulk carrier with the open hold
};
const TN_HULLS_CW = {
  a: { hull: [0x8a3a2e, 0x7a3228, 0x9a4436], band: 0x2a2436, deck: [0x6a4a3c, 0x5e4236, 0x765446], house: [0xe8e0cc, 0xd8d0bc, 0xf0e8d8], trim: 0x2a2436 },
  b: { hull: [0xae863a, 0x9c7632, 0xbc9446], band: 0x3a3442, deck: [0x5e5048, 0x54473f, 0x6a5a50], house: [0xd8d4c4, 0xc8c4b4, 0xe4e0d0], trim: 0x8a3a2e },
  c: { hull: [0x3f7a78, 0x366c6a, 0x4a8886], band: 0xe4dece, deck: [0x5a4a44, 0x4e403b, 0x665650], house: [0xe0dccc, 0xd0ccbc, 0xece8d8], trim: 0x2a2436 },
};
// a hull variant: type, colourway, deck height at the stern (z0) and at the bow (z1), heel (deck z per unit of y),
// sh the sheer's lift over the last third (default 7). The chain's hulls lie nearly level (sh 1): off a steep bow the
// flight carried a fast rider clean over the next hull. hold: [x0, x1] of an open hold (no deck, floor on the ice),
// gash: [x0, x1, side] a hole torn in the side down to the ice
const TN_HULLS_V = {
  ch1: { t: 'cargo', cw: 'a', z0: 3, z1: 12, sh: 1, heel: 0, seed: 1 },
  ch2: { t: 'ice', cw: 'b', z0: 4, z1: 12, sh: 1, heel: 0, seed: 3 },
  hold: { t: 'bulk', cw: 'c', z0: 4, z1: 13, sh: 1, heel: 0, seed: 7, hold: [100, 322], gash: [206, 318, 1] },
  ch4: { t: 'cargo', cw: 'c', z0: 3, z1: 12, sh: 1, heel: 0.09, seed: 2 }, // (heeled over: settled on its side in the ice)
  ch5: { t: 'ice', cw: 'a', z0: 4, z1: 12, sh: 1, heel: 0, seed: 4 },
  ch6: { t: 'cargo', cw: 'b', z0: 3, z1: 12, sh: 1, heel: -0.09, seed: 8 },
  ch7: { t: 'trawl', cw: 'c', z0: 4, z1: 11, sh: 1, heel: 0, seed: 5 },
  ch8: { t: 'trawl', cw: 'a', z0: 4, z1: 11, sh: 1, heel: 0.06, seed: 9 },
  brk: { t: 'ice', cw: 'a', z0: 3, z1: 24, heel: 0.05, seed: 6 }, // the icebreaker frozen in at the head of its lead
};
const TN_HULLS_PAD = 7, TN_HULLS_BUL = 2; // ice collar beside the hull; bulwark above the deck
// half-beam at x (0 stern .. L bow)
function tnHullsHB(T, x) {
  const L = T.L, h = T.B / 2;
  if (x < 0 || x > L) return 0;
  if (x < 18) return h * (T.tr + (1 - T.tr) * Math.sqrt(1 - (1 - x / 18) * (1 - x / 18)));
  const xb = T.xb * L;
  if (x < xb) return h;
  const u = (x - xb) / (L - xb);
  return Math.max(0, h * (1 - Math.pow(u, T.pw)));
}
// deck top at hull x, y (the pitch, the sheer rising to the bow, a raised forecastle, the heel)
function tnHullsDeck(V, x, y) {
  const T = TN_HULLS_T[V.t], L = T.L, u = x / L;
  let z = V.z0 + (V.z1 - V.z0) * u + (V.sh != null ? V.sh : 7) * Math.pow(Math.max(0, (u - 0.7) / 0.3), 2);
  if (T.fc && u > T.fc) z += 4;
  return Math.max(1, Math.round(z + V.heel * y));
}
// the gunwale cap (the rail) on one side: hull-local x, y and the rail's top z
function tnHullsGun(V, side, x) {
  const T = TN_HULLS_T[V.t], y = side * (tnHullsHB(T, x) - 1);
  return { x, y, z: tnHullsDeck(V, x, y) + TN_HULLS_BUL + 1 };
}
// where a gunwale rail ends: a little into the bow's taper, so it leaves you heading straight down the run (one that
// followed the bow round threw riders across onto the next hull's far gunwale, or into the hold)
// (the gashed side's ends where the gash begins: its whole side is torn away there, gunwale and all)
const tnHullsRailEnd = (V, side) => { const T = TN_HULLS_T[V.t]; return V.gash && side === V.gash[2] ? V.gash[0] - 8 : Math.round(T.xb * T.L + 10); };
const tnHullsPick = (a, n, s) => a[(hashf(n, s, 11) * a.length) | 0];

// one third of a hull. part 0 stern (with the drift and the collar round the transom), 1 middle, 2 bow
function tnHullsSection(vk, part) {
  const V = TN_HULLS_V[vk], T = TN_HULLS_T[V.t], CW = TN_HULLS_CW[V.cw], L = T.L, B = T.B, S = V.seed * 17;
  const x0 = Math.round(part * L / 3), x1 = Math.round((part + 1) * L / 3);
  const pa = part === 0 ? 16 : 0, pb = part === 2 ? 8 : 0; // the stern drift and the bow's ice
  const SX = x1 - x0 + pa + pb, SY = B + TN_HULLS_PAD * 2, top = Math.max(tnHullsDeck(V, x1, B / 2), tnHullsDeck(V, x1, -B / 2));
  const v = new Vox(SX, SY, top + 40);
  const X = (x) => x - x0 + pa, Y = (y) => Math.floor(y + SY / 2);
  const rust = TN.rust, ice = [TN.ice, 0xd4eef6, TN.iceD], snowC = (x, y, z) => hashf(x >> 1, y >> 1, z + 5) < 0.3 ? TN.snowB : TN.snow;
  // hull plating: strakes 5 high, plates 14 long; rust in blocky patches and streaks under the scuppers
  const plate = (hx, z, face) => {
    const st = Math.floor(z / 5), pl = Math.floor((hx + st * 7) / 14);
    if (z % 5 === 0 || (hx + st * 7) % 14 === 0) return 0x3a2a2a;
    const rs = vnoise(hx * 0.09 + face * 9, z * 0.22, S) + (z < 4 ? 0.25 : 0);
    if (rs > 0.68) return tnHullsPick(rust, pl * 3 + st, S + 1);
    const sc = ((hx % 18) + 18) % 18;
    if ((sc === 9 || sc === 10) && hashf(Math.floor(hx / 18), face, S) < 0.6 && z > 4 + hashf(Math.floor(hx / 18), 3, S) * 8) return sc === 9 ? rust[2] : rust[0];
    return tnHullsPick(CW.hull, pl * 5 + st * 13 + face, S);
  };
  // an open hold: the deck is gone between HO[0] and HO[1] but for a ragged strip along each side; the floor is on the ice
  const HO = V.hold, GA = V.gash;
  const open = (hx, yc, hb) => HO && GA && Math.sign(yc) === GA[2] && hx >= GA[0] + 3 && hx < GA[1] - 3 && Math.abs(yc) < hb - 2 ? true : HO && hx >= HO[0] + Math.floor(hashf(Math.floor(yc / 4), 9, S) * 7) && hx < HO[1] - Math.floor(hashf(Math.floor(yc / 4), 8, S) * 5) && Math.abs(yc) < hb - 5 - Math.floor(hashf(hx >> 2, yc > 0 ? 1 : 2, S) * 5);
  // the gash: how high the hole torn in that side reaches at hx (0 none): full height in its middle, ragged at its ends
  const gash = (hx, side, dz) => !GA || side !== GA[2] || hx < GA[0] || hx >= GA[1] ? 0 : Math.round((dz + TN_HULLS_BUL + 2) * Math.min(1, Math.min(hx - GA[0], GA[1] - 1 - hx) / 7) - hashf(hx >> 1, 5, S) * 3);
  for (let hx = x0 - pa; hx < x1 + pb; hx++) {
    const hb = tnHullsHB(T, hx + 0.5);
    for (let iy = -SY / 2; iy < SY / 2; iy++) {
      const yc = iy + 0.5, ay = Math.abs(yc), vx = X(hx), vy = Y(yc);
      if (hb > 0 && ay <= hb) {
        const dz = tnHullsDeck(V, hx + 0.5, yc), shell = ay > hb - 2 || hx < 1 || tnHullsHB(T, hx + 1.5) < ay + 0.5;
        if (shell) {
          const zt = dz + TN_HULLS_BUL, side = Math.sign(yc), railSide = !V.bare, gh = gash(hx, side, dz);
          for (let z = 0; z <= zt; z++) {
            if (z < gh) continue; // torn open down to the ice
            let c = plate(hx + (hx < 1 ? Math.round(yc) : 0), z, side + 2);
            if (gh > 0 && z < gh + 2) { v.set(vx, vy, z, hashf(hx, z, S + 9) < 0.5 ? TN.tang : rust[2]); continue; } // its torn edge, fresh rust
            if (z >= zt - 1) c = z === zt ? (railSide && hx <= tnHullsRailEnd(V, side) + 2 ? TN.lemon : CW.band) : CW.band;
            else if (z >= zt - 3 && V.cw === 'c') c = CW.band; // the white sheer stripe
            else if (z < 3) c = ((hx + z + (iy >> 1)) >> 1) & 1 ? TN.tang : TN.ink; // the cutting line: hazard band
            v.set(vx, vy, z, c);
          }
          // draft marks at both ends, white ticks
          if ((hx === 6 || hx === L - Math.round((1 - T.xb) * L) + 4) && ay > hb - 1) for (let z = 4; z < dz - 2; z += 3) v.set(vx, vy, z, 0xf4f0e6);
        } else if (open(hx, yc, hb)) {
          // the hold: the tank top on the ice, steel plates with dark seams and the keelson down its middle, snow blown
          // in; the frames standing inside the shell
          const seam = hx % 16 === 0 || ((iy % 12) + 12) % 12 === 0, n = vnoise(hx * 0.08, yc * 0.15, S + 11);
          // (in the shade of the walls along both sides: a deep box, not a deck)
          const sh = Math.abs(yc) > hb - 9 - hashf(hx >> 2, 3, S) * 3, gs = GA && Math.sign(yc) === GA[2] && hx >= GA[0] && hx < GA[1];
          v.set(vx, vy, 0, Math.abs(yc) < 1.5 ? 0x56627a : seam ? 0x20242e : sh && !gs ? 0x262a36 : TN.steel[((hx >> 4) + (iy >> 3)) & 1 ? 1 : 0]);
          if (n > 0.8 && !sh && hashf(hx >> 1, iy >> 1, S + 12) < 0.7) v.set(vx, vy, 1, n > 0.84 ? TN.snow : TN.snowB, 3);
          if (hx % 24 < 2 && Math.abs(yc) > hb - 8) for (let z = 1; z < dz - 1; z++) v.set(vx, vy, z, z % 4 ? TN.steel[2] : TN.steel[0]);
        } else {
          // deck plates under snow; the snow lies in drifts, blocky, with the rust showing through
          const n = vnoise(hx * 0.07, yc * 0.12, S + 7);
          v.set(vx, vy, dz - 1, CW.deck[2]);
          if (n > 0.5) { v.set(vx, vy, dz, snowC(hx, iy, 1), 3); if (n > 0.7) v.set(vx, vy, dz + 1, snowC(hx, iy, 2), 3); }
          else v.set(vx, vy, dz - 1, ((hx >> 2) + (iy >> 2)) & 1 ? tnHullsPick(CW.deck, (hx >> 3) + iy, S) : n < 0.22 ? rust[1] : CW.deck[0]);
        }
      } else {
        // outside the hull: the ice collar (cracked, blue) close in, a snow drift banked against the sunk stern
        const d = hb > 0 ? ay - hb : hx < 0 ? -hx + Math.max(0, ay - tnHullsHB(T, 0.5)) : hx - L + Math.max(0, ay);
        if (hx < 0 && part === 0) {
          // the drift: a tongue of snow up to the transom, narrowing and falling away behind it, lumpy at its edges
          const u = -hx / 16, wy = tnHullsHB(T, 0.5) * (1 - u * u * 0.8) + (hashf(hx >> 1, iy > 0 ? 1 : 2, S) - 0.5) * 4;
          const hz = ay < wy ? Math.round((tnHullsDeck(V, 0, yc) + TN_HULLS_BUL + 1) * Math.pow(1 - u, 1.4) * (1 - Math.pow(ay / wy, 4) * 0.7)) : 0;
          for (let z = 0; z < hz; z++) v.set(vx, vy, z, z === hz - 1 ? snowC(hx, iy, 3) : ay > wy - 2 ? TN.snowB : 0xe8eef8, 3);
          if (hz > 0) continue;
        }
        if (d < 3.5 && (d < 2.5 || hashf(hx >> 1, iy >> 1, S + 3) < 0.5)) {
          const crack = (hx * 3 + iy * 5) % 23 === 0 || (hx - iy * 2) % 31 === 0;
          v.set(vx, vy, 0, crack ? 0x5a88a8 : tnHullsPick(ice, (hx >> 2) + (iy >> 2) * 7, S), 3);
          if (d < 1.6 && hashf(hx, iy, S + 4) < 0.5) v.set(vx, vy, 1, TN.snow, 3);
        }
      }
    }
  }
  const deckAt = (hx, y) => tnHullsDeck(V, hx, y);
  // a box on the deck (hatch, house), its top following the deck's pitch at its stern end
  const onDeck = (hx0, hx1, y0, y1, h, col, f) => { const b = deckAt(hx0, 0); for (let hx = Math.max(hx0, x0 - pa); hx < Math.min(hx1, x1 + pb); hx++) for (let y = y0; y < y1; y++) for (let z = deckAt(hx, y); z < b + h; z++) { const c = typeof col === 'function' ? col(hx, y, z - b, hx === hx0 || hx === hx1 - 1 || y === y0 || y === y1 - 1) : col; if (c != null) v.set(X(hx), Y(y + 0.5), z, c, f); } return b + h; };
  const snowCap = (hx0, hx1, y0, y1, z) => { for (let hx = Math.max(hx0, x0 - pa); hx < Math.min(hx1, x1 + pb); hx++) for (let y = y0; y < y1; y++) { const rim = hx === hx0 || hx === hx1 - 1 || y === y0 || y === y1 - 1; v.set(X(hx), Y(y + 0.5), z, rim ? TN.snowB : snowC(hx, y, 4), 3); if (!rim && hashf(hx >> 1, y >> 1, S) < 0.4) v.set(X(hx), Y(y + 0.5), z + 1, TN.snow, 3); } };
  // windows: a row every storey, dark glass, a few still lit (the watchman's lamp)
  const house = (hx0, hx1, y0, y1, storeys, seed) => {
    const top = onDeck(hx0, hx1, y0, y1, storeys * 9 + 1, (hx, y, h, edge) => {
      const s = Math.floor(h / 9), r = h % 9, onX = hx === hx0 || hx === hx1 - 1, u = onX ? y : hx;
      if (r === 0 || h >= storeys * 9) return CW.trim;
      if (!edge) return CW.house[0];
      if (r >= 3 && r <= 6 && ((u % 6) + 6) % 6 >= 2) return hashf(Math.floor(u / 6), s, seed) < 0.18 ? (r < 5 ? TN.glow : 0xf2a94e) : 0x34465e;
      const rs = vnoise(u * 0.2, h * 0.3, seed) > 0.66;
      return rs ? rust[(u + h) % 3] : tnHullsPick(CW.house, Math.floor(u / 4) + s, seed);
    });
    snowCap(hx0 - 1, hx1 + 1, y0 - 1, y1 + 1, top);
    return top;
  };
  const glowFix = () => { for (let i = 0; i < v.c.length; i++) if (v.f[i] && (v.c[i] === TN.glow || v.c[i] === 0xf2a94e)) v.f[i] = 2; };
  const cylOnDeck = (hx, y, r, h, col) => { const b = deckAt(hx, y); v.cyl(X(hx), Y(y) + 0.5, b, b + h, r, col); return b + h; };
  const mast = (hx, y, h, lamp) => { const b = deckAt(hx, y); v.box(X(hx), Y(y), b, X(hx) + 2, Y(y) + 2, b + h, (x, yy, z) => (z >> 2) & 1 ? 0xc8c2d2 : 0x8d8a98); v.box(X(hx) - 4, Y(y), b + h - 8, X(hx) + 6, Y(y) + 2, b + h - 7, 0x8d8a98); if (lamp) v.box(X(hx), Y(y), b + h, X(hx) + 2, Y(y) + 2, b + h + 2, TN.glow, 2); };
  const bollard = (hx, y) => { const b = deckAt(hx, y); v.box(X(hx), Y(y), b, X(hx) + 2, Y(y) + 2, b + 3, TN.ink); v.set(X(hx), Y(y), b + 3, TN.snow, 3); };
  const H = B / 2;
  if (V.t === 'cargo') {
    if (part === 0) {
      house(10, 44, -H + 8, H - 8, 3, S + 21);
      // funnel: dark with our tangerine band and a lemon pin stripe, rust at its foot
      const fz = deckAt(14, 0) + 28;
      v.box(X(16), Y(-5), fz, X(26), Y(5), fz + 12, (x, y, z) => z - fz > 7 && z - fz < 10 ? (z - fz === 8 ? TN.lemon : TN.tang) : z - fz < 2 ? rust[1] : CW.trim);
      snowCap(16, 26, -5, 5, fz + 12);
      mast(40, -1, 14, true);
      for (const y of [-H + 4, H - 6]) { bollard(4, y); bollard(52, y); }
      // the stern gantry (a mooring winch) and the rudder post showing through the ice
      onDeck(48, 58, -10, 10, 3, (hx, y, h) => h === 2 ? 0x56627a : 0x3e4858);
    } else if (part === 1) {
      // hatch covers, snow on them, a stowed deck crane between
      for (const [a, b] of [[x0 + 4, x0 + 40], [x0 + 52, x1 - 2]]) { const t = onDeck(a, b, -H + 7, H - 7, 4, (hx, y, h, e) => e ? 0x3e4858 : (hx >> 3) & 1 ? 0x4a5466 : 0x56627a); snowCap(a, b, -H + 7, H - 7, t); }
      const cz = cylOnDeck(x0 + 46, -1, 3, 18, (x, y, z) => (z >> 1) % 4 === 0 ? TN.ink : 0xd8b040);
      v.line(X(x0 + 46), Y(-1), cz, X(x0 + 92), Y(-1), cz - 8, 0xd8b040); v.line(X(x0 + 46), Y(0), cz, X(x0 + 92), Y(0), cz - 8, 0xb89030);
    } else {
      // forecastle: windlasses, anchor chain to the hawse pipes, the foremast with its lamp
      for (const y of [-8, 6]) { onDeck(x1 - 50, x1 - 42, y, y + 4, 4, 0x3e4858); v.line(X(x1 - 44), Y(y + 2), deckAt(x1 - 44, y) + 1, X(x1 - 26), Y(y * 1.8), deckAt(x1 - 26, y) + 1, 0x2a2436); }
      mast(x1 - 58, -1, 22, true);
      bollard(x1 - 34, -10); bollard(x1 - 34, 8);
    }
  } else if (V.t === 'ice') {
    if (part === 0) {
      // the towing notch and an A-frame over the stern; a helideck painted on the deck
      for (const y of [-12, 10]) { const b = deckAt(6, y); v.line(X(6), Y(y), b, X(10), Y(y), b + 18, TN.tang); v.line(X(7), Y(y), b, X(11), Y(y), b + 18, TN.tang); }
      v.box(X(9), Y(-12), deckAt(9, 0) + 17, X(12), Y(12), deckAt(9, 0) + 19, TN.tang);
      for (let hx = 26; hx < 64; hx++) for (let y = -16; y < 16; y++) { const r = Math.hypot(hx - 45, y + 0.5); if (r > 13 && r < 15.5 || (Math.abs(y + 0.5) < 1 && Math.abs(hx - 45) < 7) || (Math.abs(hx - 45) < 1 && Math.abs(y + 0.5) < 7)) v.set(X(hx), Y(y + 0.5), deckAt(hx, y) - 1, 0xf4f0e6); }
    } else if (part === 1) {
      // the big superstructure, set forward, with a bridge on top and a mast
      const t = house(x0 + 6, x1 - 4, -H + 9, H - 9, 3, S + 31);
      onDeck(x1 - 26, x1 - 6, -H + 7, H - 7, 34, (hx, y, h, e) => h > 28 && h < 33 && e && ((hx + y) % 5) ? 0x34465e : h >= 33 ? CW.trim : CW.house[1]);
      snowCap(x1 - 27, x1 - 5, -H + 6, H - 6, deckAt(x1 - 26, 0) + 34);
      mast(x0 + 30, -1, 24, true);
      glowFix(); void t;
    } else {
      // the ice knife and the spoon bow's reinforced belt, a capstan
      bollard(x0 + 20, -12); bollard(x0 + 20, 10);
      cylOnDeck(x0 + 34, -1, 3, 4, 0x3e4858);
    }
  } else if (V.t === 'bulk') {
    if (part === 0) {
      // the house is already cut away: its stump (torn walls a storey high) to one side, bollards; the middle of the deck
      // is clear for the coaming rail that dives into the hold
      onDeck(10, 52, -H + 6, -12, 6, (hx, y, h, e) => !e ? (h < 1 ? CW.deck[1] : null) : h > 3 + hashf(hx >> 1, y, S) * 3 ? null : hashf(hx, y + h, S) < 0.3 ? rust[h % 3] : CW.house[1]);
      for (const y of [-H + 4, H - 6]) { bollard(6, y); bollard(70, y); }
      mast(60, H - 12, 16, true);
    } else if (part === 2) {
      // the beams left across the hold, the forecastle's windlass and foremast
      for (const bx of [HO[0] + 62, HO[0] + 128]) if (bx >= x0 && bx < x1 + pb) { const b = deckAt(bx, 0); v.box(X(bx), Y(-H + 3), b - 2, X(bx) + 3, Y(H - 3), b, TN.steel[0]); for (let y = -H + 3; y < H - 3; y += 2) if (hashf(bx, y, S) < 0.6) v.set(X(bx) + 1, Y(y), b, TN.snow, 3); }
      onDeck(x1 - 18, x1 - 10, -6, 6, 4, 0x3e4858);
      mast(x1 - 24, -1, 20, true);
    } else {
      const bx = HO[0] + 62; const b = deckAt(bx, 0);
      if (bx < x1) v.box(X(bx), Y(-H + 3), b - 2, X(bx) + 3, Y(H - 3), b, TN.steel[0]);
    }
  } else {
    if (part === 0) {
      // the stern ramp and gallows, a net drum wound with teal net
      const b = deckAt(6, 0);
      for (let hx = 0; hx < 14; hx++) for (let y = -6; y < 6; y++) v.set(X(hx), Y(y + 0.5), Math.max(0, Math.round(b - (14 - hx) * 0.5)), (hx >> 1) & 1 ? 0x56627a : 0x3e4858);
      for (const y of [-H + 3, H - 5]) { const g = deckAt(10, y); v.box(X(10), Y(y), g, X(12), Y(y) + 2, g + 14, TN.tang); }
      v.box(X(10), Y(-H + 3), deckAt(10, 0) + 13, X(12), Y(H - 3), deckAt(10, 0) + 15, TN.tang);
      const dz = deckAt(26, 0);
      for (let hx = 20; hx < 32; hx++) for (let y = -9; y < 9; y++) for (let z = dz; z < dz + 9; z++) { const r = Math.hypot(hx - 25.5, z - dz - 4.5); if (r < 5) v.set(X(hx), Y(y + 0.5), z, Math.abs(y + 0.5) > 7.5 ? 0x3e4858 : ((hx + z + y) & 1 ? 0x2f8c84 : 0x3cc4a0)); }
    } else if (part === 1) {
      const t = onDeck(x0 + 8, x0 + 26, -8, 8, 3, 0x4a5466); snowCap(x0 + 8, x0 + 26, -8, 8, t);
      mast(x0 + 36, -1, 18, false);
    } else {
      house(x0 + 2, x0 + 22, -H + 6, H - 6, 2, S + 41);
      mast(x0 + 12, -1, 30, true);
    }
  }
  glowFix();
  return v;
}
for (const vk in TN_HULLS_V) for (let p = 0; p < 3; p++) def(`tn_hulls_${vk}_${p}`, { N: 48, col: 0 }, () => tnHullsSection(vk, p));
// invisible colliders down a hull's keel line
for (const r of [6, 8, 12, 16, 20, 24, 28]) def('tn_hulls_peg' + r, { N: 1, col: r, outline: false }, () => new Vox(1, 1, 1));

// ---------- the cut-open hull and the capsized hull (their walls are terrain: H and Q in a span, PIPE_LOOKS) ----------
// a frame end left standing above the cut-open hull's lip where the torches went through: a rib stub, rusting, the
// torch-cut top blackened, a cap of snow. 4 x 4 x 12
def('tn_hulls_rib', { N: 16, col: 0, outline: false }, () => {
  const v = new Vox(4, 4, 12);
  v.box(1, 1, 0, 3, 3, 10, (x, y, z) => z > 8 ? 0x3a2a2a : hashf(x, z, 4) < 0.35 ? TN.rust[z % 3] : TN_HULLS_CW.c.hull[(z >> 2) % 3]);
  v.box(0, 1, 0, 4, 3, 2, TN.steel[1]);
  v.box(1, 1, 10, 3, 3, 11, TN.snow, 3);
  return v;
});
// the capsized hull's stern: the rudder and a four-bladed propeller standing up out of the ice at the end of its keel,
// the hazard band round their foot (solid). 30 x 26 x 40
def('tn_hulls_screw', { N: 48, col: 10 }, () => {
  const v = new Vox(30, 28, 42), rust = TN.rust, bronze = [0xc8983c, 0xb8883c, 0xd8a84c];
  v.box(4, 8, 0, 26, 20, 3, (x, y, z) => ((x + y + z) >> 1) & 1 ? TN.tang : TN.ink);
  // the stern post and the rudder blade behind it, hull red going to rust
  v.box(13, 12, 3, 17, 16, 36, (x, y, z) => hashf(x, z >> 1, 3) < 0.3 ? rust[z % 3] : TN_HULLS_CW.a.hull[(z >> 3) % 3]);
  v.box(17, 13, 6, 28, 15, 34, (x, y, z) => x === 27 || z === 6 || z === 33 ? 0x3a2a2a : vnoise(x * 0.3, z * 0.2, 7) > 0.6 ? rust[(x + z) % 3] : TN_HULLS_CW.a.hull[(x >> 2) % 3]);
  // the shaft boss and four blades, bronze, turned a little so they read from above
  v.cyl(8, 14, 18, 26, 3.5, bronze[1]);
  for (let k = 0; k < 4; k++) {
    const a = k * TAU / 4 + 0.4;
    for (let t = 3; t < 12; t++) { const w = 3 - Math.abs(t - 7) * 0.35; for (let o = -w; o <= w; o++) v.set(9 + Math.cos(a) * t, 14 + Math.sin(a) * t * 0.4 + o * 0.3, 22 + Math.sin(a) * t, t > 10 ? bronze[2] : bronze[(t + k) % 3]); }
  }
  v.box(12, 11, 36, 18, 17, 37, TN.snow, 3); v.box(17, 13, 34, 28, 15, 35, TN.snow, 3);
  return v;
});
// the capsized hull's bow: the bulb and the stem rising out of the ice where the keel starts, an anchor still in its
// hawse pipe, the draft marks upside down. Solid. 34 x 30 x 30
def('tn_hulls_bulb', { N: 48, col: 13 }, () => {
  const v = new Vox(34, 30, 32), C = TN_HULLS_CW.a;
  v.ell(17, 15, 0, 15, 12, 14, (x, y, z) => z < 2 ? (((x + y + z) >> 1) & 1 ? TN.tang : TN.ink) : vnoise(x * 0.2, z * 0.2 + y * 0.1, 5) > 0.62 ? TN.rust[(x + z) % 3] : C.hull[((x >> 3) + (z >> 2)) % 3]);
  v.box(15, 13, 8, 19, 17, 30, (x, y, z) => z % 6 === 0 ? 0xf4f0e6 : C.hull[(z >> 2) % 3]);
  v.box(10, 5, 10, 16, 8, 16, TN.ink); v.line(13, 6, 10, 13, 4, 2, TN.steel[0]);
  for (let x = 2; x < 32; x++) for (let y = 3; y < 27; y++) { let t = 31; while (t > 0 && !v.get(x, y, t)) t--; if (t > 2 && hashf(x >> 1, y >> 1, 6) < 0.7) v.set(x, y, t + 1, TN.snow, 3); }
  return v;
});
// a mast lying in the lead, the lemon-capped boom its rail (drawn by the engine); a steel stump with a lamp at its foot
def('tn_hulls_mastfoot', { N: 48, col: 6 }, () => {
  const v = new Vox(12, 12, 16);
  v.box(1, 1, 0, 11, 11, 3, (x, y, z) => ((x + y + z) >> 1) & 1 ? TN.tang : TN.ink);
  v.box(3, 3, 3, 9, 9, 12, (x, y, z) => (z >> 1) & 1 ? TN.steel[2] : TN.steel[0]);
  v.box(4, 4, 12, 8, 8, 14, TN.glow, 2); v.box(3, 3, 14, 9, 9, 15, TN.snow, 3);
  return v;
});
// ice floes and brash heaped along the lead's edges (low, ridden over)
def('tn_hulls_floe', { N: 16, col: 0, outline: false }, () => {
  const v = new Vox(20, 14, 4), rnd = mulberry32(5);
  for (let k = 0; k < 5; k++) { const x = 3 + rnd() * 14, y = 3 + rnd() * 8, rx = 2 + rnd() * 4, ry = 2 + rnd() * 3, h = 1 + (rnd() * 3 | 0); v.box(x - rx, y - ry, 0, x + rx, y + ry, h, (xx, yy, z) => z === h - 1 ? (hashf(xx, yy, k) < 0.5 ? TN.snow : TN.ice) : TN.iceD, 3); }
  return v;
});
LIGHT_SRC.tn_hulls_mastfoot = { c: '#ffd27a', dz: 13, sz: 0.7, a: 0.6 };

// ground of the two terrain hulls (40_course.js pipeZ: u 0 floor .. 1 lip, 1..2 the outer face)
const tnHullsRGB = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
// the cut-open hull: inside its shell red oxide primer in strakes and plates, the frames across it painted blue as a
// half-pipe's rungs, snow lying in the bilge; a bright torch-cut edge at the lips; outside, its teal hull with rust
// running down it and an ice collar at the waterline
PIPE_LOOKS.hull = (q, s, lat, u, out) => {
  const ds = s - q.s, qc = q.lat + (q.sk ? q.sk * (s - (q.s + q.s1) / 2) : 0), side = lat < qc ? -1 : 1, n = vnoise(ds * 0.11, lat * 0.13, 41);
  let c;
  if (u > 1) {
    const o = u - 1, rs = vnoise(ds * 0.25, o * 3, 42) > 0.6 && ((ds | 0) % 13 < 3);
    c = o > 0.82 ? (hashf(Math.round(ds / 2), Math.round(lat), 43) < 0.5 ? [191, 230, 242] : [140, 200, 224]) : rs ? tnHullsRGB(TN.rust[(ds | 0) % 3]) : o < 0.12 ? [42, 36, 54] : tnHullsRGB(TN_HULLS_CW.c.hull[(Math.floor(ds / 14) + Math.floor(o * 4)) % 3]);
    const k = side < 0 ? 0.78 : 0.95; c = c.map(x => x * k);
  } else if (u > 0.94) c = hashf(Math.round(ds / 3), side, 44) < 0.25 ? [58, 42, 42] : [216, 212, 226];
  else {
    const rung = ((ds % 36) + 36) % 36 < 4, strake = Math.floor(u * 6), seam = ((ds % 14) + 14) % 14 < 1 || (u * 6) % 1 < 0.08;
    if (u < 0.02) c = (Math.abs(lat - qc) < 2) ? tnHullsRGB(TN.ink) : tnHullsRGB(TN.steel[(Math.floor(ds / 16) & 1) ? 0 : 1]); // the keel's tank top
    else if (rung) c = ((ds % 36) + 36) % 36 < 1 ? [40, 70, 150] : [74, 128, 222];
    else c = seam ? [70, 40, 36] : tnHullsRGB(TN_HULLS_CW.a.hull[(Math.floor(ds / 14) + strake) % 3]);
    if (!rung && vnoise(ds * 0.15, u * 4 + side, 45) > 0.66) c = tnHullsRGB(TN.rust[(strake + (ds | 0)) % 3]);
    // the walls lit from the left: the right wall faces the light
    const k = side > 0 ? 1.06 : 0.84 - u * 0.1; c = c.map(x => Math.min(255, x * k));
    if (u < 0.3 && n > 0.72 && hashf(Math.round(ds / 2), Math.round(lat / 2), 46) < 0.6) c = n > 0.76 ? [244, 248, 255] : [221, 232, 246]; // snow blown into the bilge
  }
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
};
// the capsized hull: its bottom up, old red antifouling gone to oxide, weld seams, blue streaks up it to the keel (a
// quarter-pipe's), the bilge keel a dark stripe along it, the black boot-topping at the foot; the keel a steel bar
// along the lip; beyond it the deck side falls away in shadow
PIPE_LOOKS.keel = (q, s, lat, u, out) => {
  const ds = s - q.s, n = vnoise(ds * 0.05, lat * 0.07, 51);
  let c;
  if (u > 1) c = [52, 44, 62].map(x => x * (1 - (u - 1) * 0.2));
  else if (u > 0.93) c = hashf(Math.round(ds / 4), 1, 52) < 0.3 ? [30, 36, 50] : tnHullsRGB(TN.steel[(Math.floor(ds / 10) & 1) ? 1 : 2]);
  else {
    const streak = ((ds % 40) + 40) % 40 < 3, seam = ((ds % 18) + 18) % 18 < 1 || (u * 7) % 1 < 0.07;
    if (u < 0.12) c = [36, 32, 44];
    else if (Math.abs(u - 0.56) < 0.035) c = tnHullsRGB(TN.steel[0]);
    else if (streak) c = [74, 128, 222];
    else c = seam ? [74, 34, 32] : [[150, 58, 46], [136, 50, 40], [164, 68, 54]][(Math.floor(ds / 18) + Math.floor(u * 7)) % 3];
    if (!streak && vnoise(ds * 0.12, u * 5, 53) > 0.64) c = tnHullsRGB(TN.rust[Math.floor(u * 7) % 3]);
    if (u < 0.3 && n > 0.62) c = n > 0.7 ? [244, 248, 255] : [221, 232, 246]; // drifted snow at its foot
    c = c.map(x => Math.min(255, x * (0.86 + u * 0.22)));
  }
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
};

// ---------- the yard ----------
// the gates' sign girder: a box truss 48 long, chained across the run; lemon with ink bracing, snow along its top
def('tn_hulls_girder', { N: 48, col: 0 }, () => {
  const v = new Vox(48, 12, 12);
  for (const y of [0, 10]) for (const z of [0, 9]) v.box(0, y, z, 48, y + 2, z + 2, 0xd8b040);
  for (let x = 0; x < 48; x += 8) for (const y of [0, 10]) { v.line(x, y, 2, x + 8, y, 9, TN.ink); v.box(x, y, 2, x + 1, y + 2, 9, 0xb89030); }
  v.box(0, 2, 10, 48, 10, 11, 0x4a5466);
  for (let x = 0; x < 48; x++) for (let y = 0; y < 12; y++) if (hashf(x >> 1, y, 3) < 0.7) v.set(x, y, 11, y === 0 || y === 11 ? TN.snowB : TN.snow, 3);
  return v;
});
// a length of yard wall: concrete panels on a hazard-banded footing, mesh and barbed wire on top. 48 x 6 x 22
def('tn_hulls_wall', { N: 48, col: 0 }, () => {
  const v = new Vox(48, 6, 24);
  v.box(0, 0, 0, 48, 6, 3, (x, y, z) => ((x + z) >> 1) & 1 ? TN.tang : TN.ink);
  v.box(0, 1, 3, 48, 5, 16, (x, y, z) => x % 12 === 0 ? 0x6e6a7a : z % 6 === 0 ? 0x7f7c8c : vnoise(x * 0.15, z * 0.3, 8) > 0.7 ? 0x9a6a52 : tnHullsPick(TN.concrete, (x / 12 | 0) * 3 + (z / 6 | 0), 2));
  for (let x = 0; x < 48; x += 12) v.box(x, 0, 3, x + 2, 6, 23, 0x56627a);
  for (let x = 0; x < 48; x++) for (let z = 16; z < 22; z++) if ((x + z) % 3 === 0) v.set(x, 3, z, 0x8d8a98);
  for (let x = 0; x < 48; x++) v.set(x, 3 + ((x >> 1) & 1), 22, 0x56627a);
  for (let x = 0; x < 48; x++) for (let y = 1; y < 5; y++) if (hashf(x, y, 9) < 0.75) v.set(x, y, 16, y === 1 || y === 4 ? TN.snowB : TN.snow, 3);
  return v;
});
// a gate post: tall, with a hooded work lamp and a red beacon on top. 10 x 10 x 34
def('tn_hulls_gatepost', { N: 48, col: 6 }, () => {
  const v = new Vox(10, 10, 36);
  v.box(1, 1, 0, 9, 9, 30, (x, y, z) => z < 4 ? (((x + y + z) >> 1) & 1 ? TN.tang : TN.ink) : z % 8 === 0 ? 0x6e6a7a : tnHullsPick(TN.concrete, z >> 3, 4));
  v.box(0, 0, 30, 10, 10, 32, TN.ink); v.box(0, 0, 32, 10, 10, 33, TN.snow, 3);
  v.box(4, 4, 33, 6, 6, 35, 0xff4030, 2);
  v.box(9, 3, 22, 10, 7, 25, TN.glow, 2);
  return v;
});
// a sliding gate leaf, pushed open along the wall: lemon frame, mesh, a chevron board. 44 x 4 x 20
def('tn_hulls_gateleaf', { N: 48, col: 0 }, () => {
  const v = new Vox(44, 4, 22);
  v.box(0, 1, 0, 44, 3, 20, (x, y, z) => x < 2 || x > 41 || z < 2 || z > 17 ? 0xd8b040 : (x + z) % 4 === 0 || (x - z + 40) % 4 === 0 ? 0x8d8a98 : null);
  for (let x = 10; x < 34; x++) for (let z = 7; z < 13; z++) v.set(x, 0, z, ((x - Math.abs(z - 10) * 2) >> 2) & 1 ? 0xe83a3a : 0xf4f0e6);
  for (const x of [4, 38]) v.box(x, 0, 0, x + 3, 4, 2, TN.ink);
  for (let x = 0; x < 44; x++) v.set(x, 1, 20, TN.snow, 3);
  return v;
});
// shipping containers lying where the crane dropped them: solid, rusting, hazard base. 40 x 16 x 16
for (const [k, base] of [['r', [0x9a3a32, 0x8a322a, 0xaa463c]], ['b', [0x3a5478, 0x324a6a, 0x445e84]], ['v', [0x6a4a8a, 0x5e407c, 0x765698]]]) {
  def('tn_hulls_box_' + k, { N: 48, col: 10 }, () => {
    const v = new Vox(40, 16, 18);
    v.box(0, 0, 0, 40, 16, 16, (x, y, z) => {
      if (z < 2) return ((x + y + z) >> 1) & 1 ? TN.tang : TN.ink;
      if (x === 0 || x === 39 || z === 15 || y === 0 && x % 39 === 0) return 0x3a2a2a;
      if (vnoise(x * 0.2, z * 0.3 + y, 5 + k.charCodeAt(0)) > 0.7) return TN.rust[(x + z) % 3];
      return x % 2 ? base[0] : base[(x >> 3) % 2 + 1];
    });
    // the door end: bars and handles
    for (const y of [4, 11]) v.box(0, y, 2, 1, y + 1, 15, 0xc8c2d2);
    for (let x = 0; x < 40; x++) for (let y = 0; y < 16; y++) { const n = hashf(x >> 1, y >> 1, 7); if (n < 0.8) v.set(x, y, 16, x === 0 || x === 39 || y === 0 || y === 15 ? TN.snowB : TN.snow, 3); if (n < 0.3) v.set(x, y, 17, TN.snow, 3); }
    return v;
  });
}
// a container sunk in the ice to its roof: the jib box. Lemon edges along its top (rideable), 52 x 18 x 6
def('tn_hulls_boxjib', { N: 48, col: 0 }, () => {
  const v = new Vox(52, 20, 7), base = [0x3a5478, 0x324a6a, 0x445e84];
  for (let x = 0; x < 52; x++) for (let y = 0; y < 20; y++) { const d = Math.min(x, 51 - x, y, 19 - y); if (d < 2 && hashf(x, y, 4) < 0.8) v.set(x, y, 0, d < 1 ? TN.ice : TN.iceD, 3); }
  v.box(2, 2, 0, 50, 18, 5, (x, y, z) => x === 2 || x === 49 || y === 2 || y === 17 ? (z === 4 ? TN.lemon : 0x2a3448) : vnoise(x * 0.2, y * 0.2, 6) > 0.7 ? TN.rust[x % 3] : base[(x >> 1) % 3]);
  for (let x = 4; x < 48; x++) for (let y = 4; y < 16; y++) if (hashf(x >> 2, y >> 1, 3) < 0.35) v.set(x, y, 5, TN.snow, 3);
  return v;
});
// a stack of cut hull plates, rusting, with a chalk cutting line. 30 x 20 x 10
def('tn_hulls_plates', { N: 48, col: 9 }, () => {
  const v = new Vox(32, 22, 12), rnd = mulberry32(12);
  for (let k = 0; k < 5; k++) {
    const ox = (rnd() * 4) | 0, oy = (rnd() * 4) | 0, z = k * 2, c = TN_HULLS_CW[['a', 'b', 'c', 'a', 'b'][k]].hull;
    v.box(ox, oy, z, ox + 26, oy + 16, z + 2, (x, y, zz) => zz < 1 && k === 0 ? (((x + y) >> 1) & 1 ? TN.tang : TN.ink) : vnoise(x * 0.2, y * 0.2, k) > 0.55 ? TN.rust[(x + y) % 3] : c[(x >> 3) % 3]);
  }
  for (let x = 3; x < 27; x++) v.set(x, 10, 10, 0xf4f0e6);
  for (let x = 0; x < 32; x++) for (let y = 0; y < 22; y++) if (v.get(x, y, 9) && hashf(x >> 1, y >> 1, 2) < 0.5) v.set(x, y, 10, TN.snow, 3);
  return v;
});
// a heap of scrap: bent frames, pipe, a propeller blade, snow in the gaps. 34 x 30 x 16
def('tn_hulls_scrap', { N: 48, col: 13 }, () => {
  const v = new Vox(34, 30, 18), rnd = mulberry32(31);
  v.ell(17, 15, 0, 15, 13, 8, (x, y, z) => hashf(x >> 1, y >> 1, z) < 0.5 ? TN.rust[(x + y + z) % 3] : TN.steel[(x >> 2) % 3]);
  for (let k = 0; k < 9; k++) { const a = rnd() * TAU, r = 4 + rnd() * 9, z = 3 + rnd() * 7; v.line(17 + Math.cos(a) * r, 15 + Math.sin(a) * r, z, 17 + Math.cos(a + 1.5) * r, 15 + Math.sin(a + 1.5) * r, z + 4 + rnd() * 6, k % 3 ? 0x56627a : TN.rust[1]); }
  v.ell(17, 15, 9, 3, 3, 2, 0xb8883c); for (let k = 0; k < 3; k++) { const a = k * TAU / 3; v.line(17, 15, 10, 17 + Math.cos(a) * 9, 15 + Math.sin(a) * 9, 13, 0xc8983c); v.line(17, 15, 11, 17 + Math.cos(a) * 9, 15 + Math.sin(a) * 9, 14, 0xb8883c); }
  return v.snow(0.5, 3);
});
// a yard lamp: a lattice pole with a sodium head
def('tn_hulls_lamp', { N: 16, col: 2 }, () => {
  const v = new Vox(12, 8, 40);
  v.box(0, 0, 0, 6, 6, 3, (x, y, z) => ((x + y + z) >> 1) & 1 ? TN.tang : TN.ink);
  v.box(2, 2, 3, 4, 4, 36, (x, y, z) => (z >> 2) & 1 ? 0x56627a : 0x3e4858);
  v.box(2, 1, 35, 12, 7, 37, 0x2a2436); v.box(6, 2, 34, 11, 6, 35, 0xffb060, 2);
  v.box(2, 1, 37, 12, 7, 38, TN.snow, 3);
  return v;
});
// a cut plate lying flat on the ice, its torch-cut edge blackened. 24 x 14 x 2
def('tn_hulls_sheet', { N: 48, col: 0 }, () => {
  const v = new Vox(26, 16, 2), c = [0x6a4a3c, 0x5e4236, 0x765446];
  for (let x = 1; x < 25; x++) for (let y = 1; y < 15; y++) { const e = x === 1 || x === 24 || y === 1 || y === 14 || (x + y * 2) % 29 === 0; if (x > 20 && y > 10 && x - 20 + y - 10 > 5) continue; v.set(x, y, 0, e ? 0x3a2a2a : vnoise(x * 0.2, y * 0.25, 3) > 0.5 ? TN.rust[(x >> 2) % 3] : c[(y >> 2) % 3]); if (hashf(x >> 1, y >> 1, 5) < 0.3) v.set(x, y, 1, TN.snow, 3); }
  return v;
});
// a length of anchor chain lying in the snow. 30 x 6 x 2
def('tn_hulls_chain', { N: 48, col: 0 }, () => {
  const v = new Vox(32, 8, 3);
  for (let x = 1; x < 31; x++) { const y = Math.round(4 + Math.sin(x * 0.25) * 2); if (x % 4 < 3) v.set(x, y, 0, x % 8 < 4 ? 0x3e4858 : 0x56627a); v.set(x, y, (x % 8 < 4) ? 1 : 0, TN.rust[x % 3]); }
  return v;
});
def('tn_hulls_bollard', { N: 16, col: 3 }, () => { const v = new Vox(8, 8, 8); v.cyl(4, 4, 0, 6, 2.5, TN.ink); v.cyl(4, 4, 6, 7, 3.5, TN.ink); v.cyl(4, 4, 7, 8, 3, TN.snow, 3); return v; });
LIGHT_SRC.tn_hulls_lamp = { c: '#ffb060', dz: 34, sz: 1.3, a: 0.85 };
LIGHT_SRC.tn_hulls_gatepost = { c: '#ffd27a', dz: 22, sz: 0.9, a: 0.7 };

// ---------- the derrick: a wreck's cargo boom still swinging its last load across the lead ----------
// A cargo ship sunk off the lead's seaward edge: only its foredeck shows above the ice, a king post standing on it and
// its derrick boom topped out over the lead. The last load (a crate in a cargo net) hangs on the fall and swings across
// the lead on its own beat, a pendulum like the crane loads (48_town_crane.js; this file sorts first, but the shared
// tnCraneLoadAt and tnCraneCollide only run at world build, by when every file is loaded).
// PROPS.tn_hulls_derrick, token Ptnhullsderrick@<mast lat>: the boom points toward -lat, its head TL off the mast.
// The swing: low in the middle of the lead (a wall: SMACKED), high at its edges (ride under standing), so you ride an
// edge, wait for it, or ollie it. Its span is the lead's width (TL from the mast +- LC sin TH), never the middle line.
// JZ the boom head's sheave, LC the fall from it to the hook, DROP hook to the load's bottom, LH the load's height, TH the
// swing's half angle, TL the head's lat off the mast; FOOT the boom's heel, TOP the king post's top, DECK the wreck's deck.
// A short fall swung wide: the load's bottom is 12 in the middle (a wall even tucked: SMACKED) and rises fast off it, so
// tucked you pass under it within ~22 of the lead's edges, standing within ~5; at the ends of its swing it is 27 up.
// An ollie clears the middle (needs ~22). Its middle crosses the lead's every 1.7 s.
const TN_HULLS_DK = { JZ: 56, LC: 30, DROP: 14, LH: 10, TH: 1.05, NF: 13, TL: -66, FOOT: 20, TOP: 74, DECK: 12, per: 3.4, ph: 0.4 };
const TN_HULLS_DKC = { steel: [0xae863a, 0x9c7632, 0xbc9446], timb: [0xc8a06a, 0xb88f5a, 0xd4ae78], timbD: 0x8a6438, rope: 0x2a2436, net: 0x3a3442, iron: 0x4a5466 };
const tnHullsHaz = (u, z) => (((u + z) >> 1) & 1) ? TN.tang : TN.ink;
// the wreck's foredeck in the ice: plating (the oxide colourway), a raised deck at DECK with its bulwark, a hatch, a
// pair of bitts and the winch house at the king post's foot; brash heaped round it. The mast stands at its x 22, y 12.
// 44 x 40 x DECK + 8
def('tn_hulls_dkdeck', { N: 48, col: 0 }, () => {
  const D = TN_HULLS_DK.DECK, v = new Vox(44, 40, D + 9), C = TN_HULLS_CW.a, rust = TN.rust;
  // the hull's bow third, its stem toward +x, set a little askew in the ice
  const hb = (x) => x < 26 ? 16 : Math.max(0, 16 * (1 - Math.pow((x - 26) / 16, 1.6)));
  for (let x = 2; x < 42; x++) for (let y = 2; y < 38; y++) {
    const yc = y + 0.5 - 20, h = hb(x + 0.5);
    if (Math.abs(yc) > h) {
      if (Math.abs(yc) < h + 3 && hashf(x >> 1, y >> 1, 21) < 0.7) v.box(x, y, 0, x + 1, y + 1, 1 + ((hashf(x, y, 22) * 2) | 0), (xx, yy, z) => z ? TN.snow : TN.iceD, 3);
      continue;
    }
    const shell = Math.abs(yc) > h - 2 || x < 3, zt = D + (shell ? 2 : 0);
    for (let z = 0; z <= zt; z++) {
      let c = vnoise(x * 0.12, z * 0.25 + y * 0.05, 23) > 0.62 ? rust[(x + z) % 3] : C.hull[((x >> 3) + (z >> 2)) % 3];
      if (z < 3) c = tnHullsHaz(x + y, z); // the waterline cut: solid
      else if (shell && z >= zt - 1) c = C.band;
      else if (!shell && z === D) c = hashf(x >> 1, y >> 1, 24) < 0.18 ? TN.snow : vnoise(x * 0.2, y * 0.2, 24) > 0.6 ? rust[(x + y) % 3] : C.deck[(x >> 2) % 3];
      v.set(x, y, z, c, !shell && z === D && c === TN.snow ? 3 : 0);
    }
  }
  // the hatch (ink coaming, its cover half gone), the bitts, the winch house round the king post
  v.box(8, 13, D + 1, 18, 27, D + 3, (x, y, z) => x === 8 || x === 17 || y === 13 || y === 26 ? TN.ink : z === D + 2 && hashf(x, y, 25) < 0.5 ? TN.snow : 0x1c1a24);
  for (const [x, y] of [[32, 16], [32, 23]]) { v.cyl(x, y, D + 1, D + 4, 1.6, TN.ink); v.set(x, y, D + 4, TN.snow, 3); }
  v.box(18, 6, D + 1, 27, 11, D + 6, (x, y, z) => z === D + 5 ? TN.snow : x === 18 && z === D + 3 ? TN.glow : TN_HULLS_CW.b.hull[(x + z) % 3]);
  return v;
});
// the king post: a steel column in the ochre colourway with white bands, a crosstree with a lamp at its top and the
// topping lift's block; a gooseneck where the boom's heel pins on. 10 x 10 x (TOP - DECK + 4)
def('tn_hulls_dkmast', { N: 32, col: 0, outline: 'soft' }, () => {
  const T = TN_HULLS_DK, K = TN_HULLS_DKC, H = T.TOP - T.DECK, v = new Vox(10, 16, H + 4);
  v.box(3, 6, 0, 7, 10, H, (x, y, z) => z % 14 === 7 ? 0xf4f0e6 : vnoise(x * 0.5 + y * 0.3, z * 0.15, 26) > 0.6 ? TN.rust[z % 3] : K.steel[(x + y + (z >> 2)) % 3]);
  v.box(2, 5, T.FOOT - T.DECK - 2, 8, 11, T.FOOT - T.DECK, TN.ink); // the gooseneck
  v.box(4, 1, H - 4, 6, 15, H - 2, TN.ink); // the crosstree
  for (const y of [1, 14]) v.set(5, y, H - 5, TN.glow, 2);
  v.box(3, 6, H, 7, 10, H + 2, 0xff3a3a, 2); v.box(3, 6, H + 2, 7, 10, H + 3, TN.snow, 3);
  return v;
});
// the boom, heel at x 0 on the mast, head at x LEN over the lead: a tapered steel tube with ink bands, the topping
// lift from the mast's top to its head, the head block. Hung at FOOT - 2. LEN + 4 x 8 x (TOP - FOOT + 6)
def('tn_hulls_dkboom', { N: 48, outline: 'soft' }, () => {
  const T = TN_HULLS_DK, K = TN_HULLS_DKC, LEN = -T.TL, hb = T.FOOT - 2, v = new Vox(LEN + 4, 8, T.TOP - hb + 6);
  const zh = T.JZ - hb; // the head's sheave, where the fall comes down
  for (let x = 0; x <= LEN; x++) {
    const z = Math.round(2 + (zh + 2 - 2) * x / LEN), w = x < LEN * 0.6 ? 2 : 1;
    for (let dy = -w; dy < w; dy++) for (let dz = -w; dz < w; dz++) v.set(x, 4 + dy, z + dz, x % 12 < 2 ? TN.ink : vnoise(x * 0.2, dy, 27) > 0.62 ? TN.rust[x % 3] : K.steel[(x >> 2) % 3]);
    if (hashf(x >> 1, 1, 28) < 0.5) v.set(x, 4, z + w, TN.snow, 3);
  }
  // the head: the block with the fall's sheave and a hazard-striped cheek, the topping lift up to the mast
  v.box(LEN - 2, 2, zh - 1, LEN + 3, 6, zh + 4, (x, y, z) => tnHullsHaz(x + y, z));
  const zt = T.TOP - hb - 2;
  for (let i = 0; i <= 90; i++) { const t = i / 90; v.set(Math.round(lerp(1, LEN - 1, t)), 4, Math.round(lerp(zt, zh + 3, t)), K.rope); }
  return v;
});
// the load at swing angle th: a timber crate in a cargo net (ink cords), iron corners, the hazard band round its foot
// (it is solid), four net legs up to the hook and the fall up to the boom's head, leaning LC sin th across y. Model z 0
// is the load's bottom. 28 x (22 + |off|) x (DROP + rise + 2)
const TN_HULLS_DKFR = [];
function vTnHullsDkLoad(th) {
  const T = TN_HULLS_DK, K = TN_HULLS_DKC, off = Math.round(T.LC * Math.sin(th)), rise = Math.round(T.LC * Math.cos(th));
  const Y = 22 + Math.abs(off), yl = off >= 0 ? 11 + off : 11, yt = yl - off, v = new Vox(28, Y, T.DROP + rise + 2);
  const x0 = 3, x1 = 25, y0 = yl - 9, y1 = yl + 9, H = T.LH - 1;
  v.box(x0, y0, 0, x1, y1, H, (x, y, z) => {
    const ex = x === x0 || x === x1 - 1, ey = y === y0 || y === y1 - 1, top = z === H - 1;
    if (z < 2) return tnHullsHaz(x + y, z);
    if ((ex || top) && (y - z) % 5 === 0 || (ey || top) && (x + z) % 5 === 0 || top && (x + y) % 5 === 0) return K.net; // the net
    if ((ex || ey) && (z === 2 || z === H - 1) || ex && ey) return K.iron;
    return z % 3 === 0 ? K.timbD : K.timb[(x + (z >> 1)) % 3];
  });
  for (let x = x0 + 2; x < x1 - 2; x++) for (let y = y0 + 2; y < y1 - 2; y++) if (hashf(x >> 1, y >> 1, 29) < 0.4) v.set(x, y, H, TN.snow, 3);
  const hz = T.DROP - 4;
  for (const [x, y] of [[x0, y0], [x1 - 1, y0], [x0, y1 - 1], [x1 - 1, y1 - 1]]) v.line(x, y, H, 14, yl, hz, K.net);
  v.box(12, yl - 2, hz, 17, yl + 2, hz + 4, (x, y, z) => tnHullsHaz(x + y, z));
  const n = Math.max(Math.abs(off), rise) * 2;
  for (let i = 0; i <= n; i++) { const t = i / n, y = Math.round(lerp(yl, yt, t)), z = Math.round(lerp(hz + 4, hz + 4 + rise, t)); v.set(14, y, z, K.rope); v.set(15, y, z, i % 9 < 1 ? TN.lemon : K.rope); }
  return { v, yl, Y };
}
for (let k = 0; k < TN_HULLS_DK.NF; k++) {
  const th = -TN_HULLS_DK.TH + 2 * TN_HULLS_DK.TH * k / (TN_HULLS_DK.NF - 1);
  TN_HULLS_DKFR.push({ th, yl: null, Y: null });
  def('tn_hulls_dkload' + k, { N: 32, outline: 'soft' }, () => { const r = vTnHullsDkLoad(th); TN_HULLS_DKFR[k].yl = r.yl; TN_HULLS_DKFR[k].Y = r.Y; return r.v; });
}
function tnHullsDkFrame(k) {
  const F = TN_HULLS_DKFR[k];
  if (F.yl == null) { const off = Math.round(TN_HULLS_DK.LC * Math.sin(F.th)); F.Y = 22 + Math.abs(off); F.yl = off >= 0 ? 11 + off : 11; }
  return F;
}
function tnHullsDkCars(L, t, out) {
  const T = TN_HULLS_DK, q = tnCraneLoadAt(L, t), k = clamp(Math.round((q.th + T.TH) / (2 * T.TH) * (T.NF - 1)), 0, T.NF - 1), F = tnHullsDkFrame(k);
  out.push({ ds: 0, dl: q.dl - (F.yl - F.Y / 2), z: q.zb, k, rot: 0 }); // (a car is drawn centred on its box)
  return out;
}
// bots: they ride tucked, and the black ice is too fast to stop on, so a bot in the lead coming up on the derrick moves
// out to a lane the load can't reach low (33 off the middle, the mast's side unless already over the other) till it is past (51_bots.js
// calls a line's botLat after the room's own path and the solids)
function tnHullsDkBotLat(L, r, lat, sp) {
  const d = L.s - r.s, m = L.lat + L.tl;
  if (d < -22 || d > 300 + sp * 1.2 || r.rail || Math.abs(r.lat - m) > 40 || Math.abs(lat - m) > 40) return lat;
  // (the mast's side unless already well over the other: back from there it would cross the mast foot lying in the lead
  // at ds 1384; over-aim while still in the low zone, on black ice a bot drifts across slowly)
  const sd = r.lat < m - 12 ? -1 : 1;
  return m + sd * (Math.abs(r.lat - m) < 26 ? 46 : 33);
}
function tnHullsDkSpec() {
  const T = TN_HULLS_DK, amp = T.LC * Math.sin(T.TH) + 16;
  return { kind: 'tnhullsderrick', anchors: [{ ds: -20, z: 0 }, { ds: 20, z: 0 }], car: 'tn_hulls_dkload', nCar: T.NF, hang: 0, G: T, tl: T.TL, per: T.per, ph: T.ph,
    why: 'derrick-load', span: [-40, 40], clear: [-30, 30, T.TL - amp, 30], carsAt: tnHullsDkCars, collide: tnCraneCollide, botLat: tnHullsDkBotLat };
}
Object.assign(PROPS, {
  tn_hulls_derrick: {
    name: 'Wreck derrick', what: 'a sunken cargo ship\'s king post and boom beside the lead, still swinging its last load (a crate in a cargo net) across it: low in the middle of the swing (a wall), high at its edges',
    role: ['landmark', 'overhead', 'timing'], size: [44, 40, TN_HULLS_DK.TOP + 4], token: 'Ptnhullsderrick[@lat]', opts: {},
    pieces() {
      const T = TN_HULLS_DK;
      return [
        { m: getModel('tn_hulls_dkdeck'), ds: 2, dl: 8, rot: 0, col: 0, sort: 'up' }, // (the mast at its x 22, y 12)
        { m: getModel('tn_hulls_dkmast'), ds: 0, dl: 0, rot: 0, col: 0, sort: 'up', hang: T.DECK },
        { m: getModel('tn_hulls_dkboom'), ds: 0, dl: T.TL / 2 - 2, rot: -Math.PI / 2, col: 0, sort: 'up', hang: T.FOOT - 2 },
      ];
    },
    botSolids() { return [{ ds: 0, dl: 6, r: 18 }]; },
    line() { return tnHullsDkSpec(); },
  },
});
Object.assign(PROP_TOK, { tnhullsderrick: ['tn_hulls_derrick'] });

// ---------- the room ----------
const TN_HULLS_STEP = Math.PI / 24; // 7.5 degrees: one of the 48 baked angles
// the three lines across the basin (lat): the ships' chain on the left, the cut-open hull and the capsized hull in the
// middle, the icebreaker's lead (black ice between open water) on the right
const TN_HULLS_HW = 270, TN_HULLS_CHAIN = -165, TN_HULLS_LEAD = [100, 180], TN_HULLS_LAY = []; // (LAY: the chain's hulls, for probes)
// the chain, from the top: [variant, yaw in degrees (multiples of 7.5: the baked angles), the gap from the last bow's
// tip to its stern, its rails' items late on them [fraction of the length, kind: 'tt' two tokens port and a bar
// starboard, 'tb' / 'bt' a token and a bar, 't-' / '-t' one token]], and last the first stern's lat. Each turns up to 30
// degrees off the last (a flight meets the next gunwale at that); the gaps stay under ~100, as off the trawler's or a
// cargo ship's bow a slow rider (~250 on the rail) comes down on the ice ~170 on
const TN_HULLS_CHS = [['ch1', 15, 0, [0.42, 'tt']], ['ch2', 0, 80, [0.66, 't-']], ['hold', -15, 95], ['ch4', 15, 70, [0.64, 'tb']], ['ch5', -15, 80, [0.66, '-t']],
  ['ch6', 15, 100, [0.62, 'bt']], ['ch8', -15, 95, [0.6, 't-']], ['ch7', -22.5, 100], -232];
// (sk: the span drifts across the run, lat per unit of ds about its middle: the two hulls lie a little askew, leaning
// opposite ways; pipeSpan in 40_course.js. Their lats are at the middle)
const TN_HULLS_PIPE = { ds: 400, len: 860, l0: -80, l1: 30, h: 30, sk: 0.03 }, TN_HULLS_CAP = { ds: 1440, len: 720, l0: -20, l1: 40, h: 34, sk: -0.03 };
const tnHullsSk = (q, d) => q.sk * (d - q.ds - q.len / 2);
townPiece({
  id: 'hulls', name: 'Hull Graveyard', rule: 'jib', len: 3400, w: TN_HULLS_HW * 2, tod: 'dusk',
  what: 'A breaker\'s yard frozen into the sea, three lines through the wrecks: grind the chain of hulls bow to stern without touching the ice (and drop through one\'s broken deck into its hold), ride a hull cut open lengthwise as a half-pipe and a capsized one as a quarter-pipe, or run the icebreaker\'s black-ice lead between open water.',
  build() {
    const objs = [], ev = [], solids = [];
    const HW = TN_HULLS_HW;
    const put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
    // a hull: variant, where its middle lies (ds, lat), its turn off the fall line in 7.5 degree steps.
    // o.rails: both gunwales are rails (with o.items(sd, len) their items); o.base turns it (pi: bow uphill);
    // o.parts [p0, p1]: only those sections (a cut piece); o.deco: scenery only (no colliders); o.yaw: its turn in radians
    const hull = (vk, dsC, latC, k, o = {}) => {
      const V = TN_HULLS_V[vk], T = TN_HULLS_T[V.t], L = T.L, yaw = o.yaw != null ? o.yaw : (o.base || 0) + k * TN_HULLS_STEP, cs = Math.cos(yaw), sn = Math.sin(yaw);
      const rl = {};
      const pa0 = o.parts ? o.parts[0] : 0, pa1 = o.parts ? o.parts[1] : 2, hx0 = pa0 * L / 3, hx1 = (pa1 + 1) * L / 3, xm = (hx0 + hx1) / 2;
      const P = (x, y) => [dsC + (x - xm) * cs - y * sn, latC + (x - xm) * sn + y * cs];
      for (let p = pa0; p <= pa1; p++) {
        const x0 = Math.round(p * L / 3), x1 = Math.round((p + 1) * L / 3), pa = p === 0 ? 16 : 0, pb = p === 2 ? 8 : 0;
        const [d, l] = P((x0 - pa + x1 + pb) / 2, 0);
        put(`tn_hulls_${vk}_${p}`, d, l, yaw, { fl: OB_NOCOL });
      }
      const out = { bow: P(L, 0), stern: P(0, 0), P, yaw, V, T, xm, dsC, latC, rl,
        // hull-local x, y of a point on the ice
        loc: (d, l) => [xm + (d - dsC) * cs + (l - latC) * sn, -(d - dsC) * sn + (l - latC) * cs] };
      if (o.deco) return out;
      const peg = (x, y, r, bot) => { const [d, l] = P(x, y); put('tn_hulls_peg' + r, d, l, 0); if (bot) solids.push([d, l, r, bot === 'ride']); };
      if (V.hold) {
        // the hold's walls: small pegs down the inside of each side (none in the gash) and across the transom, clear of
        // the three rails' starts; the bots are told of the whole hull (they never drop in)
        for (let x = 22; x < L - 8; x += 8) for (const sd of [-1, 1]) {
          if (V.gash && sd === V.gash[2] && x > V.gash[0] + 2 && x < V.gash[1] - 2) continue;
          peg(x, sd * Math.max(0, tnHullsHB(T, x) - 3), 6, false);
        }
        for (const y of [-20, -12, 12, 20]) peg(8, y, 6, false); // (the coaming's start between them)
        // and the bulkhead closing the hold's bow end
        for (let y = -tnHullsHB(T, V.hold[1]) + 3; y < tnHullsHB(T, V.hold[1]) - 2; y += 8) peg(V.hold[1] + 3, y, 6, false);
      }
      // pegs down the keel line, sized to the beam there; none over the first metres of a railed stern
      for (let x = hx0 + (o.rails && !pa0 ? 22 : 8); x < Math.min(L - 6, hx1 - 4); x += 18) {
        const hb = tnHullsHB(T, x), r = [8, 12, 16, 20, 24, 28].reduce((a, b) => Math.abs(b - (hb - 3)) < Math.abs(a - (hb - 3)) ? b : a);
        // a railed stern stays open to the rail's start: a peg whose ring reached back over it wiped out riders lining up
        // for the gunwale (Ice Coast run, peg24 at x 22 covered x -6..50)
        if (o.rails && !pa0 && x - r < 8) continue;
        // (the hold: only its decked stern is solid to the bots; one that falls into the hold is steered out, botPath)
        if (V.hold) { if (x > 40 && x < V.hold[0]) { const [d, l] = P(x, 0); solids.push([d, l, r, true]); } continue; }
        // the bots: a railed hull's stern stays open to them too, so the line onto the gunwale does; one heading for
        // a rail pays its hull no heed (ride)
        peg(x, 0, r, !o.rails || (x > 60 && 'ride'));
      }
      if (o.rails) for (const sd of [-1, 1]) {
        // the rails: each gunwale from the stern drift to just short of the bow, resampled evenly along the run
        const n = 9, xs = hx0 + 2, xe = Math.min(tnHullsRailEnd(V, sd), hx1 - 3), pts = [];
        for (let j = 0; j < n; j++) { const g = tnHullsGun(V, sd, xs + (xe - xs) * j / (n - 1)), [d, l] = P(g.x, g.y); pts.push([d, l, g.z]); }
        const d0 = pts[0][0], d1 = pts[n - 1][0], len = Math.round(d1 - d0), lats = [], hs = [];
        for (let j = 0; j < 7; j++) {
          const d = d0 + (d1 - d0) * j / 6; let q = 0; while (q < n - 2 && pts[q + 1][0] < d) q++;
          const u = clamp((d - pts[q][0]) / (pts[q + 1][0] - pts[q][0] || 1), 0, 1);
          lats.push(Math.round(lerp(pts[q][1], pts[q + 1][1], u))); hs.push(Math.max(1, Math.round(lerp(pts[q][2], pts[q + 1][2], u))));
        }
        if (!pa0) hs[0] = Math.min(hs[0], 4);
        rl[sd] = { pts, d0, d1, len, lats, hs, a: Math.atan2(pts[n - 1][1] - pts[n - 2][1], pts[n - 1][0] - pts[n - 2][0]) };
        const it = o.items ? o.items(sd, len) : '';
        ev.push([Math.round(d0), `R${len}@${lats.join(',')}^${hs.join(',')}:hull${it ? '~' + it : ''}`]);
      }
      return out;
    };
    // ---- the yard: the gates, its wall down the landward side; seaward the basin opens onto the sea ----
    for (const sd of [-1, 1]) {
      put('tn_hulls_gatepost', 60, sd * (HW + 8), 0);
      put('tn_hulls_gateleaf', 20, sd * (HW + 18), 0);
      put('tn_hulls_lamp', 120, sd * (HW + 14), sd < 0 ? Math.PI : 0);
      put('tn_hulls_gatepost', 3360, sd * (HW + 8), 0); put('tn_hulls_gateleaf', 3330, sd * (HW + 18), 0);
    }
    for (const d0 of [60, 3360]) for (let l = -HW - 8; l < HW + 8; l += 48) put('tn_hulls_girder', d0, l + 24, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 32 });
    for (let d = 90; d < 3340; d += 48) put('tn_hulls_wall', d, -(HW + 30), Math.PI);
    for (const [a, b] of [[90, 290], [3090, 3340]]) for (let d = a; d < b; d += 48) put('tn_hulls_wall', d, HW + 30, 0);
    const rnd = mulberry32(151);
    for (let d = 160; d < 3320; d += 70 + rnd() * 50) {
      const q = rnd(), out = -(HW + 58 + rnd() * 30);
      if (q < 0.45) { const b = 'tn_hulls_box_' + 'rbv'[(rnd() * 3) | 0]; put(b, d, out, (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.2); if (rnd() < 0.4) put('tn_hulls_box_' + 'rbv'[(rnd() * 3) | 0], d, out, 0, { oz0: 16 }); }
      else if (q < 0.7) put('tn_hulls_plates', d, out, rnd() * TAU);
      else put('tn_hulls_scrap', d, out, rnd() * TAU);
    }
    for (let d = 330; d < 3300; d += 260) put('tn_hulls_lamp', d, -(HW + 34), Math.PI); // on the wall, clear of riders flown off the chain
    ev.push([0, `w${HW * 2}`]);

    // ---- the high line: a chain of hulls thrown down the yard's landward side at all angles, nose to tail but each
    // turned its own way (up to 30 degrees off the last) and staggered across the left of the yard. Grind a gunwale, fly
    // off the bow onto the next one's stern gunwale, and so on to the bottom gate without touching the ice. Each stern
    // lies on the flights off the last bow (o.stern past its tip, 70-100), lined up with them, so they come down on its
    // gunwales' first metres at any speed from ~250 to the pro's 550: a flight meets the next gunwale at up to 30 degrees
    // and tryMount takes it while it is still within reach (16 + 0.02 x speed) of it. The flights are straight: a bow
    // aimed at the wall is not bent back by throwAssist, as the rail it comes down on is on the course (flightCatches).
    // One thing on most rails (items, 50_sim), late on it, so the riders that land on it are settled first ----
    const DEG = Math.PI / 180, chain = [];
    // flights: [ds0, lat0, ds1, lat1] from a rail end to the next stern, painted with red chevrons
    const flights = [];
    // where the next hull lies: its stern o.stern past the last bow's tip, on the line of the flights off it
    const lay = (vk, yaw, o) => {
      const L = TN_HULLS_T[TN_HULLS_V[vk].t].L, h = chain[chain.length - 1];
      const ends = [-1, 1].map(sd => { const R = h.rl[sd], e = R.pts[R.pts.length - 1]; return [e[0], e[1], R.a]; });
      const am = (ends[0][2] + ends[1][2]) / 2, md = (ends[0][0] + ends[1][0]) / 2, ml = (ends[0][1] + ends[1][1]) / 2;
      const G = h.T.L - h.loc(md, ml)[0] + o.stern; // (the rail ends are L - x short of the bow's tip)
      return [md + Math.cos(am) * G + L / 2 * Math.cos(yaw), ml + Math.sin(am) * G + L / 2 * Math.sin(yaw)];
    };
    const link = (vk, yaw, items, o) => {
      const [dsC, latC] = o.at || lay(vk, yaw, o);
      const g = hull(vk, dsC, latC, 0, { yaw, rails: true, items }), h = chain[chain.length - 1];
      if (h) for (const sd of [-1, 1]) { const e = h.rl[sd].pts[8], f = g.rl[sd].pts[0]; flights.push([e[0], e[1], f[0], f[1]]); }
      chain.push(g);
      return g;
    };
    // items late on a rail, past the flights' landings: f the fraction of its length
    const late = (f, k) => (sd, len) => k === 'tt' ? (sd < 0 ? `tok${Math.round(len * f)},tok${Math.round(len * f) + 36}` : `bar${Math.round(len * (f - 0.08))}`)
      : k === 'bt' ? (sd < 0 ? `bar${Math.round(len * f)}` : `tok${Math.round(len * f)}`) : k === 'tb' ? (sd < 0 ? `tok${Math.round(len * f)}` : `bar${Math.round(len * f)}`)
      : k === 't-' ? (sd < 0 ? `tok${Math.round(len * f)}` : '') : k === '-t' ? (sd > 0 ? `tok${Math.round(len * f)}` : '') : '';
    const TNH_CH = TN_HULLS_CHAIN;
    // (TNHCH: a probe's layout to try, as TN_HULLS_CHS)
    const CHS = typeof process !== 'undefined' && process.env.TNHCH ? JSON.parse(process.env.TNHCH) : TN_HULLS_CHS;
    let holdH = null;
    CHS.forEach((c, k) => {
      if (!Array.isArray(c)) return;
      const [vk, yd, sg, it] = c, yaw = yd * DEG, V = TN_HULLS_V[vk], L = TN_HULLS_T[V.t].L;
      const g = link(vk, yaw, it ? late(it[0], it[1]) : () => '', k ? { stern: sg } : { at: [250 + L / 2 * Math.cos(yaw), CHS[CHS.length - 1] + L / 2 * Math.sin(yaw)] });
      if (V.hold) holdH = g;
    });
    TN_HULLS_LAY.length = 0; for (const g of chain) TN_HULLS_LAY.push(g);
    // ---- hidden in it: the hold. The bulk carrier's deck is broken open from x 100: a hatch coaming down its middle (a
    // rail, from its stern drift or a transfer off either gunwale) bends down into the hold and leaves you on its floor,
    // between the walls of the hull; ride the hold and swing right out through the gash torn in its side, onto the ice
    // by the middle line. Miss the gash and the bow closes in ----
    { const cp = [0, 1, 2, 3, 4, 5].map(j => holdH.P(8 + 124 * j / 5, [0, 0, 0, 1, 4, 10][j])), c0 = cp[0][0], c1 = cp[5][0];
      ev.push([c0, `R${Math.round(c1 - c0)}@${cp.map(p => Math.round(p[1])).join(',')}^4,9,11,10,6,2:coam~tok56`]); }
    const holdS = holdH.stern[0];
    // what the gash spilled onto the ice: plates and chain fanned out from it, the way out
    for (const [x, dl, m, rot] of [[236, 52, 'tn_hulls_sheet', 0.5], [268, 62, 'tn_hulls_chain', 1.1], [300, 50, 'tn_hulls_sheet', 2.2], [250, 74, 'tn_hulls_floe', 0]]) { const [d, l] = holdH.P(x, dl); put(m, d, l, rot + holdH.yaw, { low: true, fl: OB_NOCOL }); }

    // ---- the middle line: a hull cut open lengthwise lies on its keel, its sides a half-pipe (blue frames for rungs,
    // the torch-cut edges its lips); then a capsized hull along the lead's edge, its bottom a quarter-pipe to ride up
    // and air off the keel ----
    const PI0 = TN_HULLS_PIPE, CQ = TN_HULLS_CAP;
    ev.push([PI0.ds, `H${PI0.len}@${PI0.l0},${PI0.l1}^${PI0.h}:hull`]);
    // (frame stubs on the lips, in from the bow's taper as pipeSpan narrows it: ta 50, tb 230 in cliffPrep)
    for (let d = PI0.ds + 70; d < PI0.ds + PI0.len - 40; d += 36) {
      const k = Math.sqrt(Math.min(1, (PI0.ds + PI0.len - d - 2) / 230)), m = (PI0.l0 + PI0.l1) / 2 + tnHullsSk(PI0, d), hw = (PI0.l1 - PI0.l0) / 2 * k;
      for (const sd of [-1, 1]) if (hashf(d, sd, 3) < 0.7) put('tn_hulls_rib', d + 2, m + sd * (hw + 2), 0, { fl: OB_NOCOL });
    }
    ev.push([CQ.ds, `Q${CQ.len}r@${CQ.l0},${CQ.l1}^${CQ.h}:keel`]);
    { const lb = CQ.l1 - 4 + tnHullsSk(CQ, CQ.ds - 20), ls = CQ.l1 - 6 + tnHullsSk(CQ, CQ.ds + CQ.len + 18), a = Math.atan(CQ.sk);
      put('tn_hulls_bulb', CQ.ds - 20, lb, Math.PI / 2 + a); solids.push([CQ.ds - 20, lb, 14]);
      put('tn_hulls_screw', CQ.ds + CQ.len + 18, ls, -Math.PI / 2 + a); solids.push([CQ.ds + CQ.len + 18, ls, 10]); }
    // below them: the sunk container to jib, a mast lying down the line, a last kick out of the yard
    put('tn_hulls_boxjib', 2300, -50, 0, { fl: OB_NOCOL });
    ev.push([2276, 'R50@-50^6:hull']);
    put('tn_hulls_mastfoot', 2480, -72, 0); solids.push([2480, -72, 8]);
    ev.push([2496, 'R340@-70,-52,-40,-50^3,6,7,3:metal~tok170']);
    // the cut-open hull's plating: sheets the torches cut off it lying askew on the ice along its lips (flat), a stack of
    // them at its head (solid). Not on its left at the chain's ice hull (ds 600-830 lies close)
    { const r3 = mulberry32(203);
      for (let d = PI0.ds + 40; d < PI0.ds + PI0.len - 20; d += 50 + r3() * 40) for (const sd of [-1, 1]) {
        if (sd < 0 && d > 560 && d < 1000 || r3() < 0.35) continue;
        const k = Math.sqrt(clamp((PI0.ds + PI0.len - d) / 230, 0, 1)), l = (PI0.l0 + PI0.l1) / 2 + tnHullsSk(PI0, d) + sd * ((PI0.l1 - PI0.l0) / 2 * k + 20 + r3() * 8);
        put(r3() < 0.8 ? 'tn_hulls_sheet' : 'tn_hulls_chain', d, l, r3() * TAU, { low: true, fl: OB_NOCOL });
      }
      put('tn_hulls_plates', 372, 44, 0.6); solids.push([372, 44, 10]); put('tn_hulls_scrap', 1300, -118, 1.3); solids.push([1300, -118, 12]); }

    // ---- loose wrecks between the lines: sections the torches have already freed, thrown down at all angles (solid,
    // the stern a short jib) ----
    hull('ch8', 1330, 36, 4, { parts: [2, 2] }); // a trawler's bow between the two terrain hulls
    hull('ch7', 2400, 30, -4, { parts: [0, 0], rails: true }); // a trawler's stern, its gunwales to grind (off them away from the lead's water)
    hull('ch8', 2980, 22, -6, { parts: [1, 1] }); // a trawler's midbody turned across (clear of the middle line's -50)

    // ---- the low line: the lead the icebreaker cut on its way in, refrozen as black ice (fast), with open water still
    // either side of it; it lies frozen in at the head of its lead. Two floes across it to jump off (red kickers), two
    // masts lying in it to grind ----
    const [la, lb] = TN_HULLS_LEAD;
    hull('brk', 236, 236, 0, { base: Math.PI });
    ev.push([280, `t2780:ice@${la},${lb}`], [300, `X2760@${lb + 6},${HW + 140}:w`]);
    // (beside the capsized hull the water keeps clear of its fallen side)
    for (const [d, w, l0] of [[320, 600, la - 34], [1000, 420, la - 34], [1500, 560, la - 26], [2180, 520, la - 34], [2760, 300, la - 34]]) {
      ev.push([d, `X${w}@${l0},${la - 4}:w`]);
      for (let k = d + 20; k < d + w - 10; k += 40) solids.push([k, (l0 + la - 4) / 2, 12]); // the bots keep out of the water
    }
    for (let k = 320; k < 3050; k += 40) solids.push([k, lb + 26, 12]);
    // (no kickers before them: a K1 at the lead's speed flew riders 1000 down it; an ollie clears them)
    ev.push([1180, `X40@${la - 34},${HW + 140}:w`], [2130, `X44@${la - 34},${HW + 140}:w`]);
    // the wreck's derrick off the lead's seaward edge, its load swinging across the lead (timing: an edge, wait, or ollie)
    const DK = TN_HULLS_DK, dkS = 860, dkW = DK.LC * Math.sin(DK.TH) + 12, lm = (la + lb) / 2;
    ev.push([dkS, `Ptnhullsderrick@${lm - DK.TL}`]);
    put('tn_hulls_mastfoot', 1384, 128, 0); solids.push([1384, 128, 8]);
    ev.push([1400, `R380@130,150,160,148^3,5,5,3:metal~tok150,tok186`]);
    put('tn_hulls_mastfoot', 2384, 162, 0); solids.push([2384, 162, 8]);
    ev.push([2400, `R340@160,145,128,138^3,5,5,3:metal~bar240`]);
    { const r2 = mulberry32(91); for (let d = 330; d < 3020; d += 40 + r2() * 50) put('tn_hulls_floe', d, (r2() < 0.5 ? la - 2 : lb + 4) + (r2() - 0.5) * 6, r2() * TAU, { low: true, fl: OB_NOCOL }); }
    // out at sea: wrecks the yard never got to
    hull('ch5', 1000, 330, 2, { deco: true, parts: [2, 2] });
    hull('ch1', 2050, 320, -1, { deco: true, parts: [0, 1] });

    // loose plates and chain on the ice of the middle line (flat, ridden over)
    { const r2 = mulberry32(77);
      for (let k = 0; k < 30; k++) {
        const d = 220 + r2() * 3000, l = -120 + r2() * 190;
        if (solids.some(q => Math.hypot(q[0] - d, q[1] - l) < q[2] + 22) || (d > PI0.ds - 20 && d < CQ.ds + CQ.len + 20)) continue;
        put(r2() < 0.7 ? 'tn_hulls_sheet' : 'tn_hulls_chain', d, l, r2() * TAU, { low: true });
      } }
    for (const [d, l] of [[250, -(HW - 4)], [250, HW - 4], [3200, -(HW - 4)], [3200, HW - 4]]) put('tn_hulls_bollard', d, l, 0);
    const room = {
      col: '#d4e2ee', tint: 0.4, pat: 'ice', offTint: 0.35, amb: '#9a86b4', clear: true, objs,
      paint(ds, lat, cs) {
        if (lat < -(HW + 22)) { cs[0] *= 0.92; cs[1] *= 0.92; cs[2] *= 0.95; } // outside the wall the yard is in shadow
        // the chain's flights: red chevrons sprayed on the ice under each one, pointing on to where it comes down
        for (const [d0, l0, d1, l1] of flights) if (ds > d0 && ds < d1 - 10) {
          const f = (ds - d0) / (d1 - d0), lf = l0 + (l1 - l0) * f, k = (l1 - l0) / (d1 - d0), q = Math.sqrt(1 + k * k);
          const u = ((((ds - d0) * q) % 34) + 34) % 34 - 17, v = Math.abs(lat - lf) / q;
          if (v < 7 && u + v * 0.8 >= 0 && u + v * 0.8 < 3) { cs[0] = 232; cs[1] = 58; cs[2] = 58; }
        }
        // the lead: black ice, dark blue-grey with white cracks and bubbles frozen in it
        if (ds > 300 && ds < 3060 && lat > la - 2 && lat < lb + 4) {
          const n = vnoise(ds * 0.02, lat * 0.05, 61), cr = (Math.abs(((ds + lat * 3) % 53) - 26) < 0.7 || Math.abs(((ds * 0.7 - lat * 2) % 71) - 35) < 0.6) && n > 0.4;
          const k = cr ? [210, 232, 246] : hashf(Math.round(ds / 2), Math.round(lat / 2), 62) > 0.985 ? [180, 210, 230] : n > 0.6 ? [70, 96, 124] : [56, 78, 104];
          for (let c = 0; c < 3; c++) cs[c] = k[c];
          // under the derrick's swing: a hatched tangerine band across the lead (as under the crane loads)
          const dd = Math.abs(ds - dkS);
          if (dd < 24 && Math.abs(lat - lm) < dkW) {
            const rim = dd > 19 || Math.abs(lat - lm) > dkW - 4, hatch = ((Math.floor((ds + lat) / 5)) & 1) === 0;
            const c = rim ? (hatch ? [255, 122, 26] : [27, 27, 32]) : [255, 160, 90], a = rim ? 0.9 : 0.22;
            for (let j = 0; j < 3; j++) cs[j] += (c[j] - cs[j]) * a;
          }
        }
      },
      // the clean bot rides the middle line (the pipe's floor, then beside the capsized hull); the others choose
      botPath(ds, look, r, skill) {
        // down in the hold (fallen in off the chain): out through the gash
        if (!r.air && !r.rail && ds > holdS + 60 && ds < holdS + 360) {
          const [x, y] = holdH.loc(ds, r.lat);
          if (x > 90 && x < 330 && Math.abs(y) < 34) return holdH.P(x + look, x > 170 ? 60 : 14)[1];
        }
        if (skill !== 'clean' || ds < 150 || ds > 3100) return null;
        const d = ds + look;
        return d < CQ.ds - 60 ? (PI0.l0 + PI0.l1) / 2 + tnHullsSk(PI0, Math.min(d, PI0.ds + PI0.len)) : d < CQ.ds + CQ.len + 40 ? (CQ.l0 + tnHullsSk(CQ, clamp(d, CQ.ds, CQ.ds + CQ.len)) - 116) / 2 - 8 : -50;
      },
      cliffPrep(C, s0) {
        // the cut-open hull's stern rounds in a little and its bow comes to a point; the capsized one's both ends
        for (const q of C.F.mound) if (q.pipe && q.s >= s0 && q.s < s0 + 3400) Object.assign(q, q.look === 'hull' ? { ta: 50, tb: 230, sk: TN_HULLS_PIPE.sk } : { ta: 150, tb: 110, sk: TN_HULLS_CAP.sk });
        for (const q of C.F.rail) {
          if (q.mat === 'hull') { q.bar = false; q.mat = 'metal'; } // the hull model draws the gunwale
          else if (q.mat === 'coam') { q.mat = 'metal'; q.noBot = true; } // the hold's coaming: a player's line, not the bots'
        }
        tnBotSolids(C, []); // (seeds the list)
        for (const [d, l, r, ride] of solids.slice().sort((a, b) => b[0] - a[0])) C.F.botSolid.push(Object.assign({ s: s0 + d, lat: l, r }, ride ? { ride: true } : null));
      },
    };
    // every distance a multiple of the course STEP, so the script's straights don't drift from the room's ds
    return { room, ev: ev.map(([d, t]) => [Math.round(d / STEP) * STEP, t]) };
  },
});
