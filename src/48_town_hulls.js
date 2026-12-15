// ==== 48_town_hulls.js ====
// Hull Graveyard (town set piece, rule 'jib'; idea board: project files city/ideas_capital.png, tile 15). A breaker's
// yard: you come in through the gate of a walled yard, and the basin inside is frozen solid round old ship hulls that
// were left there to be cut up. They lie pitched (stern sunk in the ice, bow lifted), turned a little off the fall line,
// and they are the jib field: ride up the snow drift onto a sunk stern and grind the lemon-capped gunwale all the way
// up the sheer to the bow, transfer from one bow onto the next hull's stern, or take the ice lanes between them.
// Halfway down a small trawler lies across the run (jump it off the red-chevroned kicker, or go round its bow), and
// the yard's gantry crane spans the run with a cut plate hanging off its hook. A sunk container is a box to jib.
//
// Play rule: the hulls are solid walls you cannot ride through (invisible peg colliders down each hull's keel line,
// bots told of them as botSolids); their gunwales are rails (bar drawn by the hull model, not by the engine) that
// rise from z 4 at the sunk stern to about 30 at the bow, so the line through the yard is grind, fly, grind.
//
// Models (all new, one voxel = one unit):
//   tn_hulls_<v>_<0|1|2>  hull sections (stern, middle, bow) of six hull variants <v>: a cargo ship, an icebreaker and a
//                         trawler, each in two of three rust colourways (oxide red, ochre, flaking teal). Each section is
//                         a third of the hull, built from one hull function so they meet; superstructure on the sections
//   tn_hulls_gleg, tn_hulls_girder, tn_hulls_trolley, tn_hulls_hook   the gantry crane: legs on rail bogies, the girder
//                         (chained in 48-unit lengths so it stays inside the bake limits), the cab, the hook and its plate
//   tn_hulls_wall, tn_hulls_gatepost, tn_hulls_gateleaf   the yard wall (concrete panels, mesh and wire), the gate
//   tn_hulls_box_<r|b|v>, tn_hulls_boxjib, tn_hulls_plates, tn_hulls_scrap, tn_hulls_lamp, tn_hulls_bollard
//   tn_hulls_peg<r>       invisible colliders (radius r) laid down each hull
// Surprising: the room's cliffPrep hook (run once the course is built) marks its hull rails (mat 'hull' in the script) bar:false and adds the
// hull pegs to C.F.botSolid (seeding it the way 51_bots.js does when it is still empty). Hull rotations are kept to
// multiples of 7.5 degrees so the 48 baked angles of the three sections line up without seams on a straight run.

// ---------- the hulls ----------
const TN_HULLS_T = {
  // L long, B beam; xb where the bow starts to narrow (fraction of L), pw: bow taper power (big = blunt spoon bow)
  cargo: { L: 288, B: 56, xb: 0.74, pw: 1.7, tr: 0.82, fc: 0.9 },
  ice: { L: 222, B: 62, xb: 0.7, pw: 2.6, tr: 0.7, fc: 0 },
  trawl: { L: 144, B: 42, xb: 0.62, pw: 1.8, tr: 0.62, fc: 0.8 },
};
const TN_HULLS_CW = {
  a: { hull: [0x8a3a2e, 0x7a3228, 0x9a4436], band: 0x2a2436, deck: [0x6a4a3c, 0x5e4236, 0x765446], house: [0xe8e0cc, 0xd8d0bc, 0xf0e8d8], trim: 0x2a2436 },
  b: { hull: [0xae863a, 0x9c7632, 0xbc9446], band: 0x3a3442, deck: [0x5e5048, 0x54473f, 0x6a5a50], house: [0xd8d4c4, 0xc8c4b4, 0xe4e0d0], trim: 0x8a3a2e },
  c: { hull: [0x3f7a78, 0x366c6a, 0x4a8886], band: 0xe4dece, deck: [0x5a4a44, 0x4e403b, 0x665650], house: [0xe0dccc, 0xd0ccbc, 0xece8d8], trim: 0x2a2436 },
};
// a hull variant: type, colourway, deck height at the stern (z0) and at the bow (z1), heel (deck z per unit of y)
const TN_HULLS_V = {
  cargoA: { t: 'cargo', cw: 'a', z0: 3, z1: 30, heel: 0, seed: 1 },
  cargoC: { t: 'cargo', cw: 'c', z0: 4, z1: 22, heel: 0.06, seed: 2 },
  iceB: { t: 'ice', cw: 'b', z0: 4, z1: 28, heel: -0.05, seed: 3 },
  iceA: { t: 'ice', cw: 'a', z0: 3, z1: 24, heel: 0, seed: 4 },
  trawlC: { t: 'trawl', cw: 'c', z0: 4, z1: 18, heel: 0, seed: 5 },
  trawlB: { t: 'trawl', cw: 'b', z0: 9, z1: 13, heel: 0.08, seed: 6, bare: true }, // lying across the run: nearly level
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
  let z = V.z0 + (V.z1 - V.z0) * u + 7 * Math.pow(Math.max(0, (u - 0.7) / 0.3), 2);
  if (T.fc && u > T.fc) z += 4;
  return Math.max(1, Math.round(z + V.heel * y));
}
// the gunwale cap (the rail) on one side: hull-local x, y and the rail's top z
function tnHullsGun(V, side, x) {
  const T = TN_HULLS_T[V.t], y = side * (tnHullsHB(T, x) - 1);
  return { x, y, z: tnHullsDeck(V, x, y) + TN_HULLS_BUL + 1 };
}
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
  for (let hx = x0 - pa; hx < x1 + pb; hx++) {
    const hb = tnHullsHB(T, hx + 0.5);
    for (let iy = -SY / 2; iy < SY / 2; iy++) {
      const yc = iy + 0.5, ay = Math.abs(yc), vx = X(hx), vy = Y(yc);
      if (hb > 0 && ay <= hb) {
        const dz = tnHullsDeck(V, hx + 0.5, yc), shell = ay > hb - 2 || hx < 1 || tnHullsHB(T, hx + 1.5) < ay + 0.5;
        if (shell) {
          const zt = dz + TN_HULLS_BUL, side = Math.sign(yc), railSide = !V.bare;
          for (let z = 0; z <= zt; z++) {
            let c = plate(hx + (hx < 1 ? Math.round(yc) : 0), z, side + 2);
            if (z >= zt - 1) c = z === zt ? (railSide ? TN.lemon : CW.band) : CW.band;
            else if (z >= zt - 3 && V.cw === 'c') c = CW.band; // the white sheer stripe
            else if (z < 3) c = ((hx + z + (iy >> 1)) >> 1) & 1 ? TN.tang : TN.ink; // the cutting line: hazard band
            v.set(vx, vy, z, c);
          }
          // draft marks at both ends, white ticks
          if ((hx === 6 || hx === L - Math.round((1 - T.xb) * L) + 4) && ay > hb - 1) for (let z = 4; z < dz - 2; z += 3) v.set(vx, vy, z, 0xf4f0e6);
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
  const onDeck = (hx0, hx1, y0, y1, h, col, f) => { const b = deckAt(hx0, 0); for (let hx = Math.max(hx0, x0 - pa); hx < Math.min(hx1, x1 + pb); hx++) for (let y = y0; y < y1; y++) for (let z = deckAt(hx, y); z < b + h; z++) v.set(X(hx), Y(y + 0.5), z, typeof col === 'function' ? col(hx, y, z - b, hx === hx0 || hx === hx1 - 1 || y === y0 || y === y1 - 1) : col, f); return b + h; };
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
for (const r of [8, 12, 16, 20, 24, 28]) def('tn_hulls_peg' + r, { N: 1, col: r, outline: false }, () => new Vox(1, 1, 1));

// ---------- the gantry crane ----------
// a leg: a lattice tower on a rail bogie, the hazard band at its foot; 18 x 14 x 64
def('tn_hulls_gleg', { N: 48, col: 9 }, () => {
  const v = new Vox(18, 16, 66);
  v.box(0, 2, 0, 18, 14, 4, (x, y, z) => z < 3 && (y === 2 || y === 13 || x === 0 || x === 17) ? (((x + y + z) >> 1) & 1 ? TN.tang : TN.ink) : 0x3e4858);
  for (const wx of [2, 13]) v.box(wx, 5, 4, wx + 3, 11, 6, 0x2a2436); // the wheels
  for (const [x, y] of [[3, 4], [13, 4], [3, 10], [13, 10]]) v.box(x, y, 4, x + 2, y + 2, 64, 0xd8b040);
  for (let z = 6; z < 62; z += 8) {
    v.line(3, 4, z, 13, 4, z + 8, 0xb89030); v.line(3, 11, z, 13, 11, z + 8, 0xb89030);
    v.line(3, 4, z + 8, 3, 11, z, 0xb89030); v.line(14, 4, z, 14, 11, z + 8, 0xb89030);
    v.box(3, 4, z, 15, 12, z + 1, 0xd8b040);
  }
  v.box(1, 2, 62, 17, 14, 66, TN.ink); v.box(1, 2, 65, 17, 14, 66, TN.snow, 3);
  v.box(15, 7, 30, 17, 9, 32, TN.glow, 2);
  return v;
});
// the girder: a box truss 48 long, chained across the run; lemon with ink bracing, snow along its top
def('tn_hulls_girder', { N: 48, col: 0 }, () => {
  const v = new Vox(48, 12, 12);
  for (const y of [0, 10]) for (const z of [0, 9]) v.box(0, y, z, 48, y + 2, z + 2, 0xd8b040);
  for (let x = 0; x < 48; x += 8) for (const y of [0, 10]) { v.line(x, y, 2, x + 8, y, 9, TN.ink); v.box(x, y, 2, x + 1, y + 2, 9, 0xb89030); }
  v.box(0, 2, 10, 48, 10, 11, 0x4a5466);
  for (let x = 0; x < 48; x++) for (let y = 0; y < 12; y++) if (hashf(x >> 1, y, 3) < 0.7) v.set(x, y, 11, y === 0 || y === 11 ? TN.snowB : TN.snow, 3);
  return v;
});
// the trolley and cab hung under the girder: lit windows, our hazard stripes on its ends
def('tn_hulls_trolley', { N: 48, col: 0 }, () => {
  const v = new Vox(22, 18, 16);
  v.box(0, 0, 8, 22, 18, 16, (x, y, z) => z === 15 ? TN.snow : (x === 0 || x === 21) && z < 11 ? (((y + z) >> 1) & 1 ? TN.tang : TN.ink) : 0x56627a);
  v.box(4, 2, 0, 14, 16, 8, (x, y, z) => (y === 2 || y === 15) && z > 2 && z < 7 && x > 5 && x < 13 ? TN.glow : TN.lemon);
  for (let i = 0; i < v.c.length; i++) if (v.f[i] && v.c[i] === TN.glow) v.f[i] = 2;
  return v;
});
// the hook, its chains and a cut hull plate hanging from it (hung by oz0: only riders in the air reach it)
def('tn_hulls_hook', { N: 48, col: 16 }, () => {
  const v = new Vox(40, 8, 40), rust = TN.rust;
  for (let z = 26; z < 40; z++) v.set(20, 4, z, (z & 1) ? 0x56627a : 0x3e4858);
  v.box(18, 3, 22, 23, 6, 26, TN.tang);
  v.line(20, 4, 22, 3, 4, 14, 0x3e4858); v.line(20, 4, 22, 37, 4, 14, 0x3e4858);
  v.box(1, 2, 0, 39, 6, 14, (x, y, z) => vnoise(x * 0.2, z * 0.25, 4) > 0.55 ? rust[(x + z) % 3] : (x === 1 || x === 38 || z === 0) ? 0x3a2a2a : TN_HULLS_CW.a.hull[(x >> 3) % 3]);
  for (let x = 1; x < 39; x++) v.set(x, 2 + (x % 4 ? 0 : 1), 14, TN.snow, 3);
  return v;
});

// ---------- the yard ----------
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
LIGHT_SRC.tn_hulls_trolley = { c: '#ffd27a', dz: 50, sz: 1.2, a: 0.6 };

// ---------- the room ----------
const TN_HULLS_STEP = Math.PI / 24; // 7.5 degrees: one of the 48 baked angles
townPiece({
  id: 'hulls', name: 'Hull Graveyard', rule: 'jib', len: 2600, w: 400, tod: 'dusk',
  what: 'A breaker\'s yard: old ship hulls frozen into the basin are the jib field. Ride up a sunk stern and grind the gunwale to the bow, transfer hull to hull, or thread the ice lanes between them.',
  build() {
    const objs = [], ev = [], solids = [];
    const HW = 200;
    const put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
    // a hull: variant, where its middle lies (ds, lat), its turn off the fall line in 7.5 degree steps, the gunwale
    // that carries the rail (+1 right, -1 left, 0 none)
    const hull = (vk, dsC, latC, k, side, o = {}) => {
      const V = TN_HULLS_V[vk], T = TN_HULLS_T[V.t], L = T.L, yaw = (o.base || 0) + k * TN_HULLS_STEP, cs = Math.cos(yaw), sn = Math.sin(yaw);
      // (a cut section alone: ds, lat is the middle of the sections placed)
      const pa0 = o.parts ? o.parts[0] : 0, pa1 = o.parts ? o.parts[1] : 2, hx0 = pa0 * L / 3, hx1 = (pa1 + 1) * L / 3, xm = (hx0 + hx1) / 2;
      const P = (x, y) => [dsC + (x - xm) * cs - y * sn, latC + (x - xm) * sn + y * cs];
      for (let p = pa0; p <= pa1; p++) {
        const x0 = Math.round(p * L / 3), x1 = Math.round((p + 1) * L / 3), pa = p === 0 ? 16 : 0, pb = p === 2 ? 8 : 0;
        const [d, l] = P((x0 - pa + x1 + pb) / 2, 0);
        put(`tn_hulls_${vk}_${p}`, d, l, yaw, { fl: OB_NOCOL });
      }
      // pegs down the keel line, sized to the beam there; none over the first metres of a railed stern
      for (let x = hx0 + (side && !pa0 ? 22 : 8); x < Math.min(L - 6, hx1 - 4); x += 18) {
        const hb = tnHullsHB(T, x), r = [8, 12, 16, 20, 24, 28].reduce((a, b) => Math.abs(b - (hb - 3)) < Math.abs(a - (hb - 3)) ? b : a);
        // a railed stern stays open to the rail's start: a peg whose ring reached back over it wiped out riders lining up
        // for the gunwale (Ice Coast run, peg24 at x 22 covered x -6..50)
        if (side && !pa0 && x - r < 8) continue;
        const [d, l] = P(x, 0); put('tn_hulls_peg' + r, d, l, 0);
        // the bots: a railed hull's pegs are told to them shifted off the rail side, so the line onto the gunwale stays open
        solids.push({ ds: d, lat: l, r: side ? 0 : r });
      }
      if (side) for (const sd of [-1, 1]) {
        // the rails: each gunwale from the stern drift to just short of the bow, resampled evenly along the run
        const n = 9, xs = hx0 + 2, xe = Math.min(L - 16, hx1 - 3), pts = [];
        for (let j = 0; j < n; j++) { const g = tnHullsGun(V, sd, xs + (xe - xs) * j / (n - 1)), [d, l] = P(g.x, g.y); pts.push([d, l, g.z]); }
        const d0 = pts[0][0], d1 = pts[n - 1][0], len = Math.round(d1 - d0), lats = [], hs = [];
        for (let j = 0; j < 7; j++) {
          const d = d0 + (d1 - d0) * j / 6; let q = 0; while (q < n - 2 && pts[q + 1][0] < d) q++;
          const u = clamp((d - pts[q][0]) / (pts[q + 1][0] - pts[q][0] || 1), 0, 1);
          lats.push(Math.round(lerp(pts[q][1], pts[q + 1][1], u))); hs.push(Math.max(1, Math.round(lerp(pts[q][2], pts[q + 1][2], u))));
        }
        if (!pa0) hs[0] = Math.min(hs[0], 4);
        // things on a whole hull's gunwales (50_sim rail items): one carries two tokens half way up, the other a
        // cutter's stay across it low down to hop, so the deck between them is a transfer (hop + steer) to pick a side.
        // Both sit early: a hop carries ~280 along the rail, and one still in the air at the bow throws you ~10 higher
        // off it, far enough to clear the next hull and come down on the cut bow beyond (a stay at 0.72 did)
        // (o.land: a hull flown onto off the bow before it: riders come down 70-110 up its short gunwale, so the flight is
        // its event and the gunwale stays clear; a stay there knocked them off, a token hop carried them off the bow)
        const it = o.parts || o.land || len < 180 ? '' : sd < 0 ? `~tok${Math.round(len * 0.42)},tok${Math.round(len * 0.42) + 36}` : `~bar${Math.round(len * 0.3)}`;
        ev.push([Math.round(d0), `R${len}@${lats.join(',')}^${hs.join(',')}:hull${it}`]);
      }
      return { bow: P(L, 0), stern: P(0, 0) };
    };
    // the gate: posts at the piste edges, the leaves pushed open along the wall, a sign girder over the run
    for (const sd of [-1, 1]) {
      put('tn_hulls_gatepost', 60, sd * (HW + 8), 0);
      put('tn_hulls_gateleaf', 20, sd * (HW + 18), 0);
      put('tn_hulls_lamp', 120, sd * (HW + 14), sd < 0 ? Math.PI : 0);
    }
    for (let l = -HW - 8; l < HW + 8; l += 48) put('tn_hulls_girder', 60, l + 24, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 32 });
    // the yard wall down both sides, behind it stacked containers, plate stacks and scrap
    for (const sd of [-1, 1]) for (let d = 90; d < 2560; d += 48) put('tn_hulls_wall', d, sd * (HW + 30), sd < 0 ? Math.PI : 0);
    const rnd = mulberry32(151);
    for (const sd of [-1, 1]) for (let d = 160; d < 2560; d += 70 + rnd() * 50) {
      const q = rnd(), out = HW + 58 + rnd() * 30;
      if (Math.abs(d - 1500) < 40) continue; // the crane's legs
      if (q < 0.45) { const b = 'tn_hulls_box_' + 'rbv'[(rnd() * 3) | 0]; put(b, d, sd * out, (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.2); if (rnd() < 0.4) put('tn_hulls_box_' + 'rbv'[(rnd() * 3) | 0], d, sd * out, 0, { oz0: 16 }); }
      else if (q < 0.7) put('tn_hulls_plates', d, sd * out, rnd() * TAU);
      else put('tn_hulls_scrap', d, sd * out, rnd() * TAU);
    }
    // yard lamps along the inside of the wall, every 260
    for (let d = 330; d < 2500; d += 260) for (const sd of [-1, 1]) put('tn_hulls_lamp', d + (sd > 0 ? 130 : 0), sd * (HW + 14), sd < 0 ? Math.PI : 0);
    // ---- the hulls ----
    // 1. the big cargo ship on the left, bow swung in: its rail is the first line, into hull 3's stern
    hull('cargoA', 420, -70, 1, 1);
    // 2. a trawler on the right, bow out: a short grind, then the lane
    hull('trawlC', 470, 125, -1, -1);
    // 3. the icebreaker in the middle-left: hull 1's bow flies onto its stern rail; the right lane goes by its starboard
    hull('iceB', 800, -70, -1, 1, { land: true });
    // 4. a cargo ship on the right
    hull('cargoC', 1090, 110, -1, -1);
    // 5. the trawler lying across the run: a wall from lat -60 to the right. The kicker jumps it, the left lane goes round
    hull('trawlB', 1330, 50, 0, 0, { base: Math.PI / 2 });
    ev.push([1200, 'K2@40'], [1200, 'K1@120']);
    // the gantry crane over the run; its hook hangs a cut plate over the landing of the trawler jump: duck the plate
    for (const sd of [-1, 1]) put('tn_hulls_gleg', 1500, sd * (HW + 16), Math.PI / 2);
    for (let l = -HW - 24; l < HW + 24; l += 48) put('tn_hulls_girder', 1500, l + 24, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 58 });
    put('tn_hulls_trolley', 1500, -50, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 44 });
    put('tn_hulls_hook', 1500, -50, Math.PI / 2, { fl: OB_HANG, oz0: 20 });
    // 6. the second icebreaker on the right, then 7. the last cargo ship on the left: a long double line to the gate
    hull('iceA', 1740, 95, 1, -1);
    hull('cargoA', 2180, -70, -1, 1);
    hull('trawlC', 2160, 150, 0, 1);
    // cut sections the torches have already freed: a sunk stern to grind, a bow and a midbody standing alone
    hull('iceA', 1100, -112, 0, 1, { parts: [0, 0] }); // (square to the run: turned 15 deg its rail's end threw a fast rider across the run into hull 6)
    hull('trawlC', 700, 140, 0, 1, { parts: [2, 2] });
    hull('cargoA', 1720, -180, 2, 1, { parts: [2, 2] }); // (at -148 it stood where riders flown off hull 3's bow come down)
    hull('cargoC', 1960, 150, 1, 1, { parts: [1, 1] });
    hull('trawlC', 2430, -40, -1, 1, { parts: [0, 1] });
    hull('iceB', 1900, -150, 0, 1, { parts: [1, 1] });
    // loose plates and chain lying on the ice all over the basin (flat, ridden over)
    { const r2 = mulberry32(77);
      for (let k = 0; k < 34; k++) {
        const d = 220 + r2() * 2300, l = (r2() * 2 - 1) * (HW - 16);
        if (solids.some(q => Math.hypot(q.ds - d, q.lat - l) < q.r + 22)) continue;
        put(r2() < 0.7 ? 'tn_hulls_sheet' : 'tn_hulls_chain', d, l, r2() * TAU, { low: true });
      } }
    // the sunk container box in the middle lane, boxes and plates on the ice beside the lanes
    put('tn_hulls_boxjib', 1980, 30, 0, { fl: OB_NOCOL });
    ev.push([1956, 'R50@30^6:hull']);
    for (const [m, d, l, r] of [['tn_hulls_box_r', 640, 150, 0.15], ['tn_hulls_plates', 990, -150, 0.4], ['tn_hulls_box_b', 1590, -150, -0.1], ['tn_hulls_scrap', 1560, 160, 0], ['tn_hulls_plates', 2440, 120, 1.2], ['tn_hulls_box_v', 2470, -150, 0.05]]) {
      put(m, d, l, r); solids.push({ ds: d, lat: l, r: 14 });
    }
    for (const [d, l] of [[250, -178], [250, 178], [1420, 175], [2400, -182]]) put('tn_hulls_bollard', d, l, 0);
    // the way out: the lower gate, open
    for (const sd of [-1, 1]) { put('tn_hulls_gatepost', 2560, sd * (HW + 8), 0); put('tn_hulls_gateleaf', 2530, sd * (HW + 18), 0); }
    for (let l = -HW - 8; l < HW + 8; l += 48) put('tn_hulls_girder', 2560, l + 24, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 32 });
    ev.push([0, `w${HW * 2}`], [330, 't:ice'], [2450, 't:pack']);
    const room = {
      col: '#c8dcec', tint: 0.45, pat: 'ice', offTint: 0.35, amb: '#9a86b4', clear: true, objs,
      // outside the wall the yard is in shadow
      paint(ds, lat, cs) {
        if (Math.abs(lat) > HW + 22) { cs[0] *= 0.92; cs[1] *= 0.92; cs[2] *= 0.95; }
      },
      cliffPrep(C, s0) {
        for (const q of C.F.rail) if (q.mat === 'hull') { q.bar = false; q.mat = 'metal'; } // the hull model draws the gunwale
        if (!C.F.botSolid) { // as 51_bots.js seeds it, so props elsewhere on the course keep theirs
          C.F.botSolid = [];
          for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
          for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); }
        }
        for (const q of solids) C.F.botSolid.push({ s: s0 + q.ds, lat: q.lat, r: q.r });
      },
    };
    // every distance a multiple of the course STEP, so the script's straights don't drift from the room's ds
    return { room, ev: ev.map(([d, t]) => [Math.round(d / STEP) * STEP, t]) };
  },
});
