// ==== 48_town_apron.js ====
// Airport Apron (town piece `apron`, rule: jib). Idea from the winter capital board (tile 10: parked airliners on a
// snowy apron); every model, livery and layout here is Powderline's own. Dusk, apron floods and blue taxi-edge lights.
// The run crosses a frozen apron. Four of our own airliners stand nose-uphill on their stands; they are islands you ride
// round, and their crescent wings lie low in the drifts: each wing's leading edge is a curved gold grind that carries
// you out to the wingtip and leaves you riding straight down the run. Between the jets: baggage-cart trains (curved
// walls of solid carts to weave or jump, and two parked along the run you grind on top of), de-icing trucks with their
// booms up, a control tower standing on the apron, and a long curved jet bridge on legs that is the high line: climb the
// passenger stairs at the left edge, grind the bridge roof 30 up and over the apron, and drop off its end beside jet 2.
// Painted on the snow: holding bars at the door, the lemon taxi line weaving between the stands, lead-in lines and stop
// bars to each nose, stand numbers, and tangerine hatching round the de-icing pads (solid trucks).
//
// Layout as you meet it (ds from the door; the room has three gentle bends between the stands):
//   0-480    holding bars; the control tower (right of the line); cart train A curls across the left with a K2 to jump it; de-icer 1
//   560-790  jet 1 left of centre: grind either wing; de-icer 2 sprays it from the right lane
//   840-1135 the jet bridge climbs from the left edge and curves over the apron to stand 2; a grind train under it
//   1110-1330 jet 2 right of centre, its cab bridge reaching across the run overhead
//   1500-1710 jet 3 just left of centre, lined up so the bridge drops you onto its right wing line; de-icer 3 left, cart train C weaves the right
//   1830-1960 a grind train curving out along the right lane
//   2050-2210 jet 4 left of centre, in from the edge so jet 3's left wing runs out past it on its left; de-icer 4
//   2080-2150 a loose stair truck in the middle lane: ride up the treads and launch off the top
//   2330-2600 K2 in the middle over the last cart train, floods and the apron's end
//
// Models (all new): tn_apron_nose, _fus, _fusd, _tail (fuselage in 20-long pieces, each its own solid circle so the hull
// is solid end to end), _wing_r, _wing_l (one crescent wing each, a low non-solid deck), _engine (over-wing nacelle,
// solid), _tug, _cart, _dolly, _deicer, _tower, _bridge, _bridgeleg, _cab, _stairs, _taxilt.
// Surprising bits: (1) room objs have no bot hints, so the objs builder also appends this room's solids to
// C.F.botSolid (51_bots.js), building that list the way botInput would first if nobody has yet. A room option for bot
// solids would be the clean way. (2) The kit's scriptSeq does not count a turn's own length, so the events are written
// in real ds and converted (tnApronEv). (3) LIGHT_SRC (47_rooms.js) gets entries for this file's lamps.

const TN_APRON_HW = 210;
// the four stands: nose ds, fuselage lat
const TN_APRON_JETS = [[560, -70], [1110, 95], [1500, -50], [2050, -95]]; // jet 4: down from jet 3 and in from the edge, so jet 3's left wing tip (lat -141) runs out past it on its left
// bends, real ds: [ds, token, length]
const TN_APRON_TURNS = [[450, 'l8:700'], [1360, 'l10:700'], [1726, 'r7:600']].map(([d, t]) => { const m = t.match(/(\d+):(\d+)/); return [d, t, +m[1] * Math.PI / 180 * +m[2]]; });
const TN_APRON_REAL = 2600;
// the wing's leading edge past the strake: y (span out from the fuselage side) at 7 points spread over its 136 of length
const TN_APRON_LE = [0, 1, 2, 3, 4, 5, 6].map(k => { const u = k / 6; return Math.round(30 + 50 * u * u * (3 - 2 * u)); });
const TN_APRON_WL = 136; // its length along the run
// the jet bridge: starts at ds 840 on the left edge, ends over the apron beside stand 2's nose
const TN_APRON_BR = { s: 840, len: 296, lats: [-190, -186, -165, -126, -82, -42, -14, -2, 0], hs: [3, 12, 22, 28, 30, 30, 30, 30, 30] };

// ---------- models ----------
const TN_APRON_C = {
  white: [0xf2f4fa, 0xeaedf6, 0xf6f8fc], violet: [0x7a5ad8, 0x6c4cc8], cheat: 0xff8a3c, cheat2: 0xffd84a,
  win: 0x2a2436, glow: 0xffd27a, glowD: 0xf2a94e, wingTop: [0xe2e8f2, 0xd8dfeb, 0xe9edf5], wingLine: 0xb4bed0, slat: 0x8e98ae,
  flap: 0xc6cede, under: 0x7d879c, steel: [0x4a5466, 0x3e4858, 0x56627a], ink: 0x2a2436, snow: 0xf7faff, snowB: 0xdde8f6, snowD: 0xbdcfe8,
};
const tnApronPick = (a, n, seed) => a[(hashf(n, seed, 3) * a.length) | 0];

// A length of fuselage. R(x) the radius, cz(x) the axis height, cy the axis across. Livery: violet belly, tangerine and
// lemon cheatline, white crown with a row of windows (some lit); snow lies along the crown and the drift banks the belly
function tnApronFuse(v, x0, x1, cy, R, cz, o) {
  o = o || {};
  for (let x = x0; x < x1; x++) {
    const r = R(x), c = cz(x);
    for (let z = 0; z < v.sz; z++) for (let y = 0; y < v.sy; y++) {
      const dy = y + 0.5 - cy, dz = z + 0.5 - c;
      if (dy * dy + dz * dz > r * r || z < 2) continue;
      const side = Math.abs(dy) > r - 2.2;
      let col = tnApronPick(TN_APRON_C.white, (x >> 2) + 7, 5), f = 1;
      if (dz < -r * 0.35) col = tnApronPick(TN_APRON_C.violet, x >> 3, 6);
      else if (dz < -r * 0.2) col = TN_APRON_C.cheat;
      else if (dz < -r * 0.1) col = TN_APRON_C.cheat2;
      else if (o.win !== false && side && dz > r * 0.12 && dz < r * 0.36 && r > 8) {
        const p = ((x - x0) % 3 + 3) % 3;
        if (p === 1) { const lit = hashf(x, y > cy ? 1 : 2, 31) < 0.55; col = lit ? TN_APRON_C.glow : TN_APRON_C.win; f = lit ? 2 : 1; }
      }
      if (o.door && side && Math.abs(x - o.door) < 4 && dz > -r * 0.5 && dz < r * 0.5) {
        col = Math.abs(x - o.door) === 3 || Math.abs(dz) > r * 0.45 ? 0xfff1dc : 0xc8d0e4; f = 1;
        if (Math.abs(x - o.door) < 1 && Math.abs(dz) < 1) { col = TN_APRON_C.glowD; f = 2; }
      }
      v.set(x, y, z, col, f);
    }
    // snow along the crown, thicker toward the middle of the hull, and the drift against the belly
    const top = Math.floor(c + r - 0.5);
    if (o.crown !== false && r > 8) for (const s of [-1, 1]) { const y = Math.floor(cy + s * 3.5); for (let z = top; z > 0 && v.get(x, y, z); z--) if (!v.get(x, y, z + 1)) { v.set(x, y, z, s < 0 ? 0xff8a3c : 0xffd84a); break; } }
    for (let y = Math.ceil(cy - r * 0.4); y < cy + r * 0.4; y++) if (hashf(x >> 2, y, 41) < 0.35) v.set(x, y, top + 1, hashf(x, y, 42) < 0.3 ? TN_APRON_C.snowB : TN_APRON_C.snow, 3);
    for (let y = Math.floor(cy - r - 2); y < cy + r + 2; y++) {
      const e = Math.abs(y + 0.5 - cy) - (r - 2), h = e < 0 ? 3 : Math.max(0, 3 - Math.round(e * 0.9));
      for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? (hashf(x, y, 44) < 0.25 ? TN_APRON_C.snowB : TN_APRON_C.snow) : TN_APRON_C.snowD, 3);
    }
  }
  return v;
}
// nose: rounded, drooping, the flight deck's windscreen dark with a cyan glint
def('tn_apron_nose', { N: 48, col: 12, outline: 'soft' }, () => {
  const v = new Vox(20, 24, 26), R = (x) => Math.max(3, 11 * Math.sqrt(Math.max(0, 1 - Math.pow((19.5 - x) / 21, 2)))), cz = (x) => 13 - (1 - x / 19) * 4;
  tnApronFuse(v, 0, 20, 12, R, cz, { win: false });
  for (let x = 9; x < 15; x++) for (let y = 4; y < 20; y++) for (let z = 13; z < 20; z++) {
    if (!v.get(x, y, z) || v.get(x - 1, y, z) && v.get(x, y, z + 1) && Math.abs(y + 0.5 - 12) < R(x) - 2) continue;
    const dz = z + 0.5 - cz(x); if (dz < 1.5 || dz > 4.5) continue;
    v.set(x, y, z, (y === 11 || y === 12) ? 0xf2f4fa : (x === 10 && dz < 3) ? 0x9fe6f0 : TN_APRON_C.win);
  }
  v.box(0, 11, 9, 2, 13, 11, 0x4fd8ff, 2); // the nose light
  return v;
});
def('tn_apron_fus', { N: 48, col: 12, outline: false }, () => tnApronFuse(new Vox(20, 24, 26), 0, 20, 12, () => 11, () => 13));
def('tn_apron_fusd', { N: 48, col: 12, outline: false }, () => tnApronFuse(new Vox(20, 24, 26), 0, 20, 12, () => 11, () => 13, { door: 9 }));
// tail: the hull sweeps up and thins to the exhaust; a tall swept fin in our violet with the Powderline mark (a lemon sun
// over a tangerine peak), cyan cap; swept tailplanes with violet tips. 34 x 72 x 60
def('tn_apron_tail', { N: 48, col: 12, outline: 'soft' }, () => {
  const v = new Vox(34, 72, 60), cy = 36, R = (x) => lerp(11, 3.5, Math.pow(x / 33, 1.3)), cz = (x) => 13 + Math.pow(x / 33, 1.5) * 7;
  tnApronFuse(v, 0, 34, cy, R, cz, { win: false });
  for (let x = 30; x < 34; x++) v.set(x, cy, Math.round(cz(x)), x === 33 ? TN_APRON_C.ink : 0x8e98ae); // the exhaust
  // fin: LE from x 4 at the root (z 22) back to x 24 at the top (z 58); TE from 31 to 33
  for (let z = 21; z < 59; z++) {
    const t = (z - 21) / 37, le = Math.round(4 + 20 * t), te = Math.round(31 + 2 * t);
    for (let x = le; x <= te && x < 34; x++) for (let y = cy - 1; y <= cy; y++) {
      const u = x - le, w = te - le; let col = tnApronPick(TN_APRON_C.violet, z >> 2, 7);
      if (z > 55) col = 0x3cc4cc;
      else if (u < 1) col = 0x9a84e8; // the leading edge catches the light
      // the mark: a lemon sun and a tangerine peak under it, both faces
      const mx = x - (le + w * 0.55), mz = z - 38;
      if (mx * mx + (mz - 6) * (mz - 6) < 14) col = 0xffd84a;
      if (mz <= 2 && mz >= -6 && Math.abs(mx) <= (mz + 6) * 0.9) col = mz > -1 && Math.abs(mx) < (mz + 6) * 0.4 ? 0xfff1dc : 0xff8a3c;
      v.set(x, y, z, col);
    }
  }
  // tailplanes at z 22-23, swept back, violet tips, snow on them
  for (let d = 0; d < 34; d++) for (const s of [-1, 1]) {
    const le = Math.round(18 + d * 0.32), ch = Math.round(13 - d * 0.22), y = cy + s * (3 + d) + (s < 0 ? -1 : 0);
    for (let x = le; x < le + ch && x < 34; x++) {
      v.set(x, y, 22, d > 28 ? 0x6c4cc8 : tnApronPick(TN_APRON_C.wingTop, (d >> 2) + 3, 8));
      if (hashf(x, y, 51) < 0.45) v.set(x, y, 23, TN_APRON_C.snow, 3);
    }
  }
  return v;
});
// A wing: a low crescent deck lying in the drifts. Root (y = 0, or 81 on the left) against the fuselage side; the leading
// edge runs out 30 along a 45 degree strake, then follows TN_APRON_LE out to the tip, raked so it ends running straight
// down the run. Panels in three tones, a dark slat strip on the edge, flaps and their hinge line, a cyan winglet with a
// coloured tip light (cyan on the right, rose on the left), snow lying on it. 184 x 82 x 15
function tnApronWingLE(x) { return x < 30 ? x : splineAt(TN_APRON_LE, (x - 30) / TN_APRON_WL); }
function tnApronWing(left) {
  const v = new Vox(184, 82, 15), xLE = [];
  for (let y = 0; y <= 80; y++) { let x = 0; while (x < 166 && tnApronWingLE(x) < y) x++; xLE.push(x); }
  for (let y = 0; y <= 80; y++) {
    const ch = Math.round(46 - 30 * y / 80), x0 = xLE[y], x1 = x0 + ch, yy = left ? 81 - y : y;
    for (let x = x0; x < x1 && x < 184; x++) {
      const u = x - x0, pan = (x >> 3) + 31 * ((y / 10) | 0);
      for (let z = 1; z < 4; z++) v.set(x, yy, z, TN_APRON_C.under);
      let col = tnApronPick(TN_APRON_C.wingTop, pan, 9);
      if (u < 2) col = TN_APRON_C.slat;
      else if (u >= ch - 7) col = u === ch - 7 ? TN_APRON_C.wingLine : TN_APRON_C.flap;
      else if (y % 10 === 0) col = TN_APRON_C.wingLine;
      v.set(x, yy, 4, col);
      // snow: patches on the panels, a drift line along the flaps' hinge
      if (u > 2 && hashf(x >> 1, y >> 1, left ? 61 : 62) < (u >= ch - 9 && u <= ch - 6 ? 0.8 : 0.22)) v.set(x, yy, 5, hashf(x, y, 63) < 0.25 ? TN_APRON_C.snowB : TN_APRON_C.snow, 3);
    }
    // a drift under the root and the trailing edge, so the wing sits in the snow
    if (y < 6) for (let x = x0; x < x1; x++) v.set(x, yy, 0, TN_APRON_C.snowD, 3);
  }
  // winglet at the tip: rises from the last 4 of span, cyan with a lemon edge and the tip light
  for (let y = 77; y <= 80; y++) {
    const x0 = xLE[y], yy = left ? 81 - y : y;
    for (let z = 5; z < 15; z++) {
      const back = Math.round((z - 5) * 0.8), a = x0 + 2 + back, b = x0 + 14;
      for (let x = a; x < b; x++) v.set(x, yy, z, x === a ? 0xffd84a : z > 12 ? 0x2e9ca6 : 0x3cc4cc);
    }
  }
  const ty = left ? 1 : 80; v.box(xLE[80], ty, 4, xLE[80] + 2, ty + 1, 6, left ? 0xe8507a : 0x4fd8ff, 2);
  return v;
}
def('tn_apron_wing_r', { N: 32, outline: 'soft', shadow: false }, () => tnApronWing(false));
def('tn_apron_wing_l', { N: 32, outline: 'soft', shadow: false }, () => tnApronWing(true));
// over-wing engine: white nacelle with a violet lip and a lemon ring, dark fan face, steel exhaust cone, a pylon down to
// the wing top (z 4). Solid. 30 x 14 x 16
def('tn_apron_engine', { N: 32, col: 8, outline: 'soft' }, () => {
  const v = new Vox(30, 14, 16), cy = 7, cz = 10;
  for (let x = 1; x < 28; x++) {
    const r = x < 3 ? 5.6 : x > 22 ? lerp(5.2, 3, (x - 22) / 5) : 5.6 - (x - 3) * 0.02;
    for (let z = 4; z < 16; z++) for (let y = 0; y < 14; y++) {
      const dy = y + 0.5 - cy, dz = z + 0.5 - cz, d = Math.hypot(dy, dz);
      if (d > r) continue;
      let col = tnApronPick(TN_APRON_C.white, x >> 2, 11);
      if (x < 3) col = d < r - 1.2 ? TN_APRON_C.ink : 0x6c4cc8;
      else if (x === 3 && d < r - 1.2) col = 0x56627a;
      else if (x === 6 || x === 7) col = 0xffd84a;
      else if (x > 22) col = d < 1.6 ? TN_APRON_C.ink : 0x8e98ae;
      else if (dz < -2.5) col = 0xd8dfeb;
      v.set(x, y, z, col);
    }
  }
  v.box(9, 6, 2, 21, 8, 6, 0xb4bed0); // pylon
  v.box(9, 6, 2, 21, 8, 3, 0x7d879c);
  for (let x = 6; x < 22; x++) if (hashf(x, 2, 71) < 0.7) v.set(x, 6 + (x & 1), 16 - 1, TN_APRON_C.snow, 3);
  return v;
});

// baggage tug: low rose body with the hazard band at its foot, open cab with a driver, amber beacon on the roof bar. 20 x 12 x 13
def('tn_apron_tug', { N: 32, col: 7, outline: 'soft' }, () => {
  const v = new Vox(20, 12, 13);
  for (const x of [3, 15]) for (const y of [0, 10]) v.box(x, y, 0, x + 3, y + 2, 3, TN_APRON_C.ink); // wheels
  v.box(1, 1, 2, 19, 11, 6, (x, y, z) => z === 5 ? 0xf27a9a : 0xe8507a);
  v.box(0, 2, 2, 1, 10, 4, 0x56627a); // tow bar end
  v.box(12, 1, 6, 19, 11, 8, 0xe8507a); // engine hood
  v.box(13, 2, 8, 18, 10, 9, 0xf27a9a);
  v.box(3, 3, 6, 8, 9, 9, 0x3e4858); // seat
  mtStamp(v, vPerson(4, 0, { hat: 0xffd84a, shirt: 0xff8a3c }), 5, 4, 3, 0);
  for (const [x, y] of [[2, 1], [2, 10], [10, 1], [10, 10]]) v.box(x, y, 6, x + 1, y + 1, 12, 0x3e4858); // cab posts
  v.box(2, 1, 12, 11, 11, 13, (x, y) => hashf(x, y, 81) < 0.6 ? TN_APRON_C.snow : 0x3e4858, 1);
  v.box(6, 5, 12, 8, 7, 13, 0xffb030, 2);
  return prHazard(v, 3);
});
// baggage cart: ink chassis and wheels, steel frame, a load of bags in our colours, posts and a violet tarp roof with
// snow on it (the roof is a grind deck when the train is parked along the run: its rail sits at 10). 16 x 10 x 10
const TN_APRON_BAGS = [0xff8a3c, 0x3cc4cc, 0xe8507a, 0x7a5ad8, 0xffd84a, 0x4a5466, 0xfff1dc, 0x2e9ca6];
def('tn_apron_cart', { N: 32, col: 7, outline: 'soft' }, () => {
  const v = new Vox(16, 10, 10);
  for (const x of [2, 12]) for (const y of [0, 8]) v.box(x, y, 0, x + 2, y + 2, 2, TN_APRON_C.ink);
  v.box(0, 1, 2, 16, 9, 3, 0x3e4858);
  v.box(15, 4, 1, 16, 6, 3, 0x56627a); // hitch
  // bags: boxes of 2-4 in stacks, each its own colour
  let k = 0;
  for (let x = 1; x < 15; x += 4) for (let y = 1; y < 9; y += 4) {
    const h = 2 + ((hashf(x, y, 91) * 3) | 0), c = TN_APRON_BAGS[(k++ * 3 + x) % TN_APRON_BAGS.length];
    v.box(x, y, 3, x + 3, y + 3, 3 + h, (xx, yy, zz) => zz === 2 + h && hashf(xx, yy, 92) < 0.2 ? TN_APRON_C.ink : c);
  }
  for (const x of [0, 15]) for (const y of [1, 8]) v.box(x, y, 3, x + 1, y + 1, 9, 0x56627a);
  v.box(0, 1, 9, 16, 9, 10, (x, y) => hashf(x >> 1, y >> 1, 93) < 0.55 ? (hashf(x, y, 94) < 0.3 ? TN_APRON_C.snowB : TN_APRON_C.snow) : (x % 4 === 0 ? 0x6c4cc8 : 0x7a5ad8));
  return prHazard(v, 2);
});
// container dolly at the head of a parked train: a low flatbed with a lemon deck, the ramp you ride onto. 16 x 10 x 4
def('tn_apron_dolly', { N: 32, outline: 'soft', shadow: false }, () => {
  const v = new Vox(16, 10, 4);
  for (const x of [2, 12]) for (const y of [0, 8]) v.box(x, y, 0, x + 2, y + 2, 2, TN_APRON_C.ink);
  for (let x = 0; x < 16; x++) { const h = Math.min(3, 1 + (x >> 2)); v.box(x, 1, 0, x + 1, 9, h, 0x3e4858); v.box(x, 1, h, x + 1, 9, h + 1, (xx, y) => y === 1 || y === 8 ? 0x2a2436 : 0xffd84a); }
  return v;
});
// de-icing truck: ink wheels, a long glycol tank in cyan with a rose stripe, the cab at the downhill end (+x), a turret
// and a boom climbing back over the tank to the operator's lit basket at 38 with its spray nozzle. Solid. 40 x 18 x 44
def('tn_apron_deicer', { N: 48, col: 10, outline: 'soft' }, () => {
  const v = new Vox(40, 18, 44);
  for (const x of [5, 15, 31]) for (const y of [1, 14]) v.box(x, y, 0, x + 4, y + 3, 4, TN_APRON_C.ink);
  v.box(2, 2, 3, 39, 16, 5, 0x3e4858); // chassis
  for (let x = 3; x < 28; x++) for (let z = 5; z < 15; z++) for (let y = 2; y < 16; y++) {
    const dy = y + 0.5 - 9, dz = z + 0.5 - 10; if (dy * dy / 49 + dz * dz / 25 > 1) continue;
    v.set(x, y, z, Math.abs(dz + 0.5) < 1 ? 0xe8507a : x % 8 === 0 ? 0x2e9ca6 : dz > 2 ? 0x5ad4dc : 0x3cc4cc);
  }
  v.box(29, 2, 5, 39, 16, 15, (x, y, z) => (x === 38 || y === 2 || y === 15) && z > 9 && z < 14 ? (x === 38 ? 0x3c5878 : 0x3c5878) : z === 14 ? 0xf2f4fa : 0xff8a3c);
  v.box(37, 4, 6, 39, 6, 8, 0xffd27a, 2); v.box(37, 12, 6, 39, 14, 8, 0xffd27a, 2); // headlamps
  v.box(32, 7, 15, 36, 11, 16, 0xffb030, 2); // beacon bar
  v.cyl(12, 9, 15, 19, 3, 0x4a5466); // turret
  v.line(12, 9, 18, 32, 9, 36, 0xd8dfeb); v.line(12, 8, 18, 32, 8, 36, 0xb4bed0); v.line(13, 10, 18, 33, 10, 36, 0xb4bed0); // boom
  v.line(18, 9, 20, 20, 9, 26, 0x56627a); // ram
  v.box(30, 5, 35, 38, 13, 42, (x, y, z) => z === 41 ? TN_APRON_C.snow : (x === 37 || y === 5 || y === 12) && z > 36 && z < 40 ? 0xffd27a : 0xff8a3c);
  v.box(31, 6, 37, 37, 12, 40, 0xffd27a, 2);
  v.box(38, 8, 37, 40, 10, 38, 0x2a2436); // nozzle
  for (let x = 4; x < 27; x++) for (let y = 5; y < 13; y++) if (hashf(x, y, 101) < 0.5) v.set(x, y, 15, TN_APRON_C.snow, 3);
  return prHazard(v, 3);
});
// control tower: a concrete base block with lit windows, a banded shaft with a lit stair slot, an octagonal cab of dark
// glass with warm consoles inside, a snow-capped roof, the radar mast and its red beacon. Solid. 30 x 30 x 100
def('tn_apron_tower', { N: 32, col: 15, outline: 'soft' }, () => {
  const v = new Vox(30, 30, 100), c = 15, oct = (x, y, r) => { const dx = Math.abs(x + 0.5 - c), dy = Math.abs(y + 0.5 - c); return dx <= r && dy <= r && dx + dy <= r * 1.42; };
  const conc = (x, y, z) => mtPick(TN.concrete, ((z / 3) | 0) + x * 0 + 5, 13);
  for (let z = 0; z < 12; z++) for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {
    if (!oct(x, y, 14)) continue;
    const edge = !oct(x - 1, y, 14) || !oct(x + 1, y, 14) || !oct(x, y - 1, 14) || !oct(x, y + 1, 14);
    let col = conc(x, y, z), f = 1;
    if (edge && z >= 4 && z <= 8 && ((x + y) % 6) < 3) { col = hashf(x, y, 111) < 0.6 ? TN_APRON_C.glow : 0x3c5878; f = col === TN_APRON_C.glow ? 2 : 1; }
    if (z === 11) col = edge ? 0xdde8f6 : TN_APRON_C.snow;
    v.set(x, y, z, col, z === 11 ? 3 : f);
  }
  for (let z = 12; z < 72; z++) for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {
    const r = z > 64 ? lerp(6.5, 11, (z - 64) / 8) : 6.5; if (!oct(x, y, r)) continue;
    let col = z % 13 === 0 ? 0x6b687a : conc(x, y, z), f = 1;
    if (Math.abs(x + 0.5 - c) < 1.2 && y < c && z % 4 !== 0 && z < 64) { col = TN_APRON_C.glow; f = 2; }
    v.set(x, y, z, col, f);
  }
  // cab: floor slab, glass with mullions, consoles, roof with a thick cap
  for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {
    if (oct(x, y, 13)) { v.set(x, y, 72, 0x3e4858); v.set(x, y, 73, 0x3e4858); }
    if (!oct(x, y, 12.5)) continue;
    const edge = !oct(x - 1, y, 12.5) || !oct(x + 1, y, 12.5) || !oct(x, y - 1, 12.5) || !oct(x, y + 1, 12.5);
    for (let z = 74; z < 82; z++) {
      if (edge) v.set(x, y, z, (x + y) % 5 === 0 ? 0x2a2436 : z > 79 ? 0x4e6c90 : 0x3c5878);
      else if (z === 75 && oct(x, y, 10.5) && !oct(x, y, 8.5)) v.set(x, y, z, hashf(x, y, 113) < 0.6 ? TN_APRON_C.glow : 0x9fe6f0, 2);
    }
    if (oct(x, y, 13.5)) for (let z = 82; z < 85; z++) v.set(x, y, z, z === 82 ? 0x2a2436 : z === 84 ? (hashf(x, y, 114) < 0.2 ? TN_APRON_C.snowB : TN_APRON_C.snow) : 0xdde8f6, z === 82 ? 1 : 3);
  }
  for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) if (oct(x, y, 15) && !oct(x, y, 14)) for (let z = 82; z < 84; z++) v.set(x, y, z, 0xdde8f6, 3);
  v.box(14, 14, 85, 16, 16, 97, 0x4a5466);
  v.box(9, 14, 93, 21, 16, 94, 0x56627a); // radar bar
  v.box(14, 14, 97, 16, 16, 99, 0xff4030, 2);
  return prHazard(v, 3);
});
// jet bridge: one tunnel segment 20 long, body z 20-29, ribbed panels, a strip of lit windows each side, snow on the
// roof (its grind rail sits at 30). Non-solid; its legs are. 20 x 14 x 31
def('tn_apron_bridge', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(20, 14, 31);
  for (let x = 0; x < 20; x++) for (let y = 1; y < 13; y++) for (let z = 20; z < 30; z++) {
    const side = y === 1 || y === 12, rib = x % 4 === 0;
    let col = z === 20 ? 0x3e4858 : rib ? 0x8e96a0 : mtPick(TN.concrete, (x >> 2) + z * 0, 17), f = 1;
    if (side && z >= 24 && z <= 26 && !rib) { const lit = hashf(x >> 2, y, 121) < 0.7; col = lit ? TN_APRON_C.glow : 0x3c5878; f = lit ? 2 : 1; }
    if (side && z === 22) col = 0x7a5ad8;
    if (z === 29) col = y === 1 || y === 12 ? 0x2a2436 : hashf(x, y, 122) < 0.75 ? TN_APRON_C.snow : 0xdde8f6;
    v.set(x, y, z, col, z === 29 && y > 1 && y < 12 ? 3 : f);
  }
  return v;
});
// its leg: two steel columns, a cross beam under the tunnel, a wheeled bogie with the hazard band. Solid. 12 x 16 x 21
def('tn_apron_bridgeleg', { N: 32, col: 5, outline: 'soft' }, () => {
  const v = new Vox(12, 16, 21);
  v.box(1, 2, 0, 11, 14, 3, (x, y, z) => z === 2 ? 0x56627a : 0x3e4858);
  for (const x of [1, 8]) for (const y of [0, 13]) v.box(x, y, 0, x + 3, y + 3, 2, TN_APRON_C.ink);
  for (const y of [3, 11]) v.box(5, y, 3, 7, y + 2, 20, (x, yy, z) => z % 5 === 0 ? 0x4a5466 : 0x56627a);
  v.box(4, 2, 18, 8, 14, 20, 0x3e4858);
  return prHazard(v, 3);
});
// the cab at the bridge's end, turned across the run, with the dark accordion hood that meets the door. 16 x 20 x 31
def('tn_apron_cab', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(16, 20, 31);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 20; y++) for (let z = 19; z < 30; z++) {
    let col = z === 19 ? 0x3e4858 : mtPick(TN.concrete, (x >> 2) + 3, 18), f = 1;
    if (y >= 16) col = (y + z) % 2 ? 0x2a2436 : 0x3e4858; // the hood
    else if ((x === 0 || x === 15) && z >= 23 && z <= 26) { col = TN_APRON_C.glow; f = 2; }
    if (z === 29 && y < 16) col = hashf(x, y, 131) < 0.7 ? TN_APRON_C.snow : 0xdde8f6;
    v.set(x, y, z, col, z === 29 && y < 16 ? 3 : f);
  }
  return v;
});
// passenger stairs on a truck: the climb to the bridge's roof line. Treads with lemon nosings (the rideable top) rise
// from 3 to 22 over its 72; handrails; a small rose truck under the low end. Non-solid. 72 x 14 x 24
def('tn_apron_stairs', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(72, 14, 24);
  for (let x = 0; x < 72; x++) {
    const h = Math.round(lerp(3, 21, x / 71));
    v.box(x, 3, Math.max(0, h - 2), x + 1, 11, h, 0x56627a);
    v.box(x, 3, h, x + 1, 11, h + 1, x % 4 === 0 ? 0xffd84a : 0x8e98ae);
    for (const y of [2, 11]) v.set(x, y, h + 2, 0xd8dfeb);
    if (x % 12 === 6) for (const y of [2, 11]) v.box(x, y, 0, x + 1, y + 1, h + 2, 0x4a5466);
  }
  v.box(0, 2, 0, 18, 12, 4, (x, y, z) => z === 3 ? 0xf27a9a : 0xe8507a);
  for (const x of [2, 13]) for (const y of [1, 11]) v.box(x, y, 0, x + 3, y + 2, 2, TN_APRON_C.ink);
  return v;
});
// blue taxi-edge light: a short ink post with a blue lens. Not solid. 3 x 3 x 5
def('tn_apron_taxilt', { N: 8, outline: 'soft', shadow: false }, () => { const v = new Vox(3, 3, 5); v.box(1, 1, 0, 2, 2, 3, 0x2a2436); v.box(0, 0, 3, 3, 3, 5, (x, y, z) => x === 1 && y === 1 ? 0x9cc0ff : 0x3a6cff, 2); return v; });
LIGHT_SRC.tn_apron_taxilt = { c: '#3a6cff', dz: 4, sz: 0.32, a: 0.95 };
LIGHT_SRC.tn_apron_tower = { c: '#ffd27a', dz: 78, sz: 1.5, a: 0.75 };
LIGHT_SRC.tn_apron_deicer = { c: '#ffb050', dz: 38, sz: 0.9, a: 0.7 };
LIGHT_SRC.tn_apron_tug = { c: '#ffb030', dz: 12, sz: 0.45, a: 0.7, blink: 1 };

// ---------- layout ----------
// events in real ds -> the kit's scriptSeq, which doesn't count a turn's own length
function tnApronEv(list) {
  for (const [d] of list) for (const [t0, , L] of TN_APRON_TURNS) if (d > t0 && d < t0 + L) throw new Error('apron: an event at ' + d + ' falls inside a bend');
  const all = list.concat(TN_APRON_TURNS.map(([d, t]) => [d, t])).sort((a, b) => a[0] - b[0]);
  return all.map(([d, t]) => [Math.round(d - TN_APRON_TURNS.filter(q => q[0] < d).reduce((a, q) => a + q[2], 0)), t]);
}
// a wing rail: from its strake end out along the raked leading edge, gold (curved), bar top 5 on the deck
function tnApronWingRail(n0, lat, side) {
  return `R${TN_APRON_WL}@${TN_APRON_LE.map(y => Math.round(lat + side * (11 + y))).join(',')}^5:gold`;
}
// paint: the lemon taxi line weaving between stands, its lead-ins to each nose, stop bars, stand numbers, the double edge
// line, holding bars past the door, tangerine hatching round each de-icing pad, and the plough's faint stripes
const TN_APRON_TAXI = [-20, 40, 110, 130, 120, 0, -70, -30, 60, 75, -40, 70, 100, 40, 0];
const TN_APRON_PADS = [[400, 60], [640, 150], [1520, -170], [2250, 165]];
const TN_APRON_DIGITS = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'] };
function tnApronPaint(ds, lat, cs) {
  const set = (c, k) => { cs[0] += (c[0] - cs[0]) * k; cs[1] += (c[1] - cs[1]) * k; cs[2] += (c[2] - cs[2]) * k; };
  const LEM = [250, 206, 70], TAN = [255, 138, 60], INK = [42, 36, 54];
  if (((lat + 1000) % 28) < 3) { cs[0] *= 0.965; cs[1] *= 0.97; cs[2] *= 0.985; }
  const al = Math.abs(lat);
  // the double edge line
  if (Math.abs(al - (TN_APRON_HW - 14)) < 1 || Math.abs(al - (TN_APRON_HW - 19)) < 1) { set(LEM, 0.8); return; }
  // holding bars: two solid, two dashed, across the run past the door (the blend into the room would hide them at its start)
  if (ds > 236 && ds < 260) { const q = ds - 236; if ((q < 2 || (q > 5 && q < 7)) || ((q > 11 && q < 13 || q > 16 && q < 18) && ((lat + 1000) % 14) < 8)) { set(LEM, 0.85); return; } }
  // de-icing pads: a tangerine-and-ink hatched ring round each truck, glycol slush (rose) inside it
  for (const [pd, pl] of TN_APRON_PADS) {
    const dx = (ds - pd) / 34, dy = (lat - pl) / 30, e = Math.max(Math.abs(dx), Math.abs(dy));
    if (e > 1.15) continue;
    if (e > 0.95) { set((Math.floor((ds + lat) / 5) & 1) ? TAN : INK, 0.75); return; }
    if (vnoise(ds * 0.05, lat * 0.05, 141) > 0.55) set([236, 150, 170], 0.35);
    return;
  }
  // stands: lead-in, stop bar, number
  for (let k = 0; k < TN_APRON_JETS.length; k++) {
    const [n0, fl] = TN_APRON_JETS[k];
    if (ds > n0 - 300 && ds < n0) {
      const u = clamp((ds - (n0 - 300)) / 240, 0, 1), from = splineAt(TN_APRON_TAXI, (n0 - 300) / TN_APRON_REAL), l = lerp(from, fl, u * u * (3 - 2 * u));
      if (Math.abs(lat - l) < 1.4) { set(LEM, 0.85); return; }
    }
    if (ds > n0 - 16 && ds < n0 - 12 && Math.abs(lat - fl) < 16) { set(LEM, 0.9); return; }
    const bx = lat - (fl - 14), by = ds - (n0 - 66);
    if (bx >= 0 && bx < 28 && by >= 0 && by < 40) {
      const g = TN_APRON_DIGITS[k + 1], cx = Math.floor((bx - 3.5) / 7), cy = 4 - Math.floor((by - 4) / 6.4);
      set(cx >= 0 && cx < 3 && cy >= 0 && cy < 5 && bx >= 3.5 && by >= 4 && g[cy][cx] === '1' ? LEM : INK, 0.85); return;
    }
  }
  // the taxi centreline: lemon, with a dark border
  const tl = splineAt(TN_APRON_TAXI, ds / TN_APRON_REAL), d = Math.abs(lat - tl);
  if (d < 1.6) set(LEM, 0.85); else if (d < 2.6) set(INK, 0.25);
}

// one parked jet: hull pieces (solid), wings (low decks), engines (solid); its bot solids
function tnApronJet(objs, bots, n0, L) {
  objs.push({ m: 'tn_apron_nose', ds: n0 + 10, lat: L });
  for (let k = 0; k < 6; k++) objs.push({ m: k === 0 || k === 4 ? 'tn_apron_fusd' : 'tn_apron_fus', ds: n0 + 30 + k * 20, lat: L });
  objs.push({ m: 'tn_apron_tail', ds: n0 + 157, lat: L });
  objs.push({ m: 'tn_apron_wing_r', ds: n0 + 122, lat: L + 52, low: true }, { m: 'tn_apron_wing_l', ds: n0 + 122, lat: L - 51, low: true });
  for (const sd of [-1, 1]) objs.push({ m: 'tn_apron_engine', ds: n0 + 74, lat: L + sd * 26 });
  // for the bots the hull is wider by the engines (one wide solid, not three: a bot takes the last word on its line from
  // the last solid it checks, 51_bots.js, and a row of three side by side pulls it into the middle one)
  for (let d = 10; d <= 160; d += 20) bots.push([n0 + d, L, 20]);
}
// a train of carts behind a tug along a curve: pts [[ds, lat], ...] head first
function tnApronTrain(objs, bots, pts, n, solidBots) {
  const at = (t) => [splineAt(pts.map(p => p[0]), t), splineAt(pts.map(p => p[1]), t)];
  let len = 0; const N = 60, cum = [0];
  for (let k = 1; k <= N; k++) { const a = at((k - 1) / N), b = at(k / N); len += Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(len); }
  const tAt = (d) => { let k = 1; while (k < N && cum[k] < d) k++; return (k - 1 + (d - cum[k - 1]) / Math.max(1e-6, cum[k] - cum[k - 1])) / N; };
  for (let j = 0; j <= n; j++) {
    const d = j === 0 ? 10 : 10 + 19 + (j - 1) * 18; if (d > len) break;
    const t = tAt(d), p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01));
    const rot = Math.atan2(o[1] - q[1], o[0] - q[0]); // pointing back up the curve toward the head
    objs.push({ m: j === 0 ? 'tn_apron_tug' : 'tn_apron_cart', ds: p[0], lat: p[1], rot: rot + Math.PI });
    if (solidBots) bots.push([p[0], p[1], 8]);
  }
}

function tnApronBuild() {
  const HW = TN_APRON_HW, ev = [[0, 'g0.3']];
  const objs = [], bots = [];
  // stands
  for (const [n0, L] of TN_APRON_JETS) {
    tnApronJet(objs, bots, n0, L);
    ev.push([n0 + 60, tnApronWingRail(n0, L, 1) + (L - 102 > -TN_APRON_HW ? " " + tnApronWingRail(n0, L, -1) : "")]);
  }
  // zone A: tower, train A across the left (jump it off the K2), de-icer 1
  objs.push({ m: 'tn_apron_tower', ds: 190, lat: 105, rot: 0.4 }); bots.push([190, 105, 18]);
  tnApronTrain(objs, bots, [[300, -30], [318, -80], [338, -130], [372, -175]], 5, true);
  ev.push([235, 'K2@-110']);
  // the carts the K2 throws you over are no obstacle to a bot lined up on it (else their bands cover the kicker and the
  // bot, kept off them, rides into the train beside it)
  for (let k = bots.length - 1; k >= 0; k--) if (bots[k][0] > 290 && bots[k][0] < 390 && Math.abs(bots[k][1] + 110) < 50) bots.splice(k, 1);
  // the de-icers: each sprays toward the run's middle (boom over its +x end, turned across)
  for (const [pd, pl] of TN_APRON_PADS) { objs.push({ m: 'tn_apron_deicer', ds: pd, lat: pl, rot: pl > 0 ? -Math.PI / 2 - 0.5 : Math.PI / 2 + 0.5 }); bots.push([pd, pl, 12]); }
  // zone C: the jet bridge. Stairs up its first stretch, tunnel segments along the rest, legs, the cab across to jet 2
  const B = TN_APRON_BR, bLat = (s) => splineAt(B.lats, (s - B.s) / B.len), bAng = (s) => Math.atan2(bLat(s + 4) - bLat(s - 4), 8);
  { const s0 = B.s, s1 = B.s + 72, a = Math.atan2(bLat(s1) - bLat(s0), 72); objs.push({ m: 'tn_apron_stairs', ds: (s0 + s1) / 2 + 2, lat: (bLat(s0) + bLat(s1)) / 2, rot: a, fl: OB_NOCOL }); }
  for (let s = B.s + 82; s < B.s + B.len - 4; s += 19) objs.push({ m: 'tn_apron_bridge', ds: s, lat: bLat(s), rot: bAng(s), fl: OB_NOCOL });
  for (const u of [0.3, 0.58, 0.8, 0.97]) { const s = B.s + u * B.len; objs.push({ m: 'tn_apron_bridgeleg', ds: s, lat: bLat(s), rot: bAng(s) }); bots.push([s, bLat(s), 12]); }
  { const [n0, L] = TN_APRON_JETS[1], se = B.s + B.len + 4;
    objs.push({ m: 'tn_apron_cab', ds: se, lat: 8, rot: 0, fl: OB_NOCOL });
    for (let l = 25; l < L - 18; l += 19) objs.push({ m: 'tn_apron_bridge', ds: se, lat: l, rot: Math.PI / 2, fl: OB_NOCOL });
    // its leg stands out by the jet's door, clear of the line into jet 2's left wing (that rail starts at lat 54, 30 below)
    objs.push({ m: 'tn_apron_bridgeleg', ds: se, lat: 72, rot: Math.PI / 2 }); bots.push([se, 72, 4, true]);
    void n0; }
  ev.push([B.s, `R${B.len}@${B.lats.join(',')}^${B.hs.join(',')}`]);
  // grind trains parked along the run: dolly at the head, carts behind, a rail over their roofs. Under the bridge (left)
  // and curving out in the lane before jet 4
  for (const [d0, lats] of [[1000, [-150, -156, -164, -168]], [1830, [55, 70, 100, 118]]]) {
    const len = 130;
    objs.push({ m: 'tn_apron_dolly', ds: d0 + 6, lat: lats[0], low: true });
    for (let k = 0; k < 6; k++) { const s = d0 + 24 + k * 18, l = splineAt(lats, (s - d0) / len); objs.push({ m: 'tn_apron_cart', ds: s, lat: l, rot: Math.atan2(splineAt(lats, (s + 4 - d0) / len) - splineAt(lats, (s - 4 - d0) / len), 8) }); }
    objs.push({ m: 'tn_apron_tug', ds: d0 + 24 + 6 * 18 + 2, lat: lats[lats.length - 1], rot: 0 });
    ev.push([d0, `R${len}@${lats.join(',')}^3,10,10,10,10,10`]);
  }
  // zone D/E: cart train C weaving the right lane past jet 3, and the last train across the middle with a K2 to clear it
  tnApronTrain(objs, bots, [[1600, 200], [1625, 160], [1650, 130], [1680, 110]], 5, true);
  // a stair truck parked loose in the middle lane: ride up its treads and launch off the top step at 22
  objs.push({ m: 'tn_apron_stairs', ds: 2116, lat: 30, fl: OB_NOCOL });
  ev.push([2080, 'R72@30^3,12,22'], [2330, 'K2@40']);
  tnApronTrain(objs, bots, [[2440, -20], [2452, 20], [2456, 60], [2448, 110]], 5, true);
  // edges: blue taxi lights just inside the edge, floods out past it, plough banks
  for (let d = 20; d < TN_APRON_REAL; d += 44) for (const sd of [-1, 1]) objs.push({ m: 'tn_apron_taxilt', ds: d + (sd > 0 ? 22 : 0), lat: sd * (HW - 6), fl: OB_NOCOL });
  for (let d = 120; d < TN_APRON_REAL; d += 330) for (const sd of [-1, 1]) objs.push({ m: 'floodmast', ds: d + (sd > 0 ? 160 : 0), lat: sd * (HW + 26) });
  const rnd = mulberry32(73);
  for (let d = 0; d < TN_APRON_REAL; d += 9) for (const sd of [-1, 1]) {
    objs.push({ m: 'snowdrift', ds: d + rnd() * 3, lat: sd * (HW + 12 + rnd() * 3), rot: (rnd() - 0.5) * 0.3, low: true });
    objs.push({ m: 'snowdrift', ds: d + 4 + rnd() * 3, lat: sd * (HW + 21 + rnd() * 4), rot: (rnd() - 0.5) * 0.3, low: true });
  }
  // the room's objs: the bot solids are appended to C.F.botSolid on the way (see the header)
  const room = {
    col: '#d4d8ee', tint: 0.35, pat: null, amb: '#6c6aa8', clear: true, paint: tnApronPaint,
    edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine'], d0: 60, rows: 2, gap: 22, skip: 0.35 }],
    objs: (C, R) => {
      if (!C.F.botSolid) { // as botInput builds it (51_bots.js)
        C.F.botSolid = [];
        for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
        for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); }
      }
      if (!C.F.botSolid.tnApron) { C.F.botSolid.tnApron = true; for (const [d, l, r, ride] of bots.sort((a, b) => b[0] - a[0])) C.F.botSolid.push({ s: R.s0 + d, lat: l, r, ride }); }
      return objs;
    },
  };
  return { room, ev: tnApronEv(ev) };
}

townPiece({
  id: 'apron', name: 'Airport Apron', rule: 'jib', tod: 'dusk', w: 420,
  len: Math.round(TN_APRON_REAL - TN_APRON_TURNS.reduce((a, q) => a + q[2], 0)),
  what: 'Cross a frozen airport apron between parked airliners: grind their low crescent wings out to the tips, ride the long curved jet bridge 30 up, grind the parked baggage trains, and weave or jump the cart trains and de-icers.',
  build: tnApronBuild,
});
