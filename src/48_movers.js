// ==== 48_movers.js ====
// Movers that change how you ride them (docs/movers_survey.md, Matt 2026-12-16: "beat gates and rail riders").
//
// BEAT GATES: one spot that cycles on its own beat between open, launch and wall. Each is a crossing line in W.lifts
// like 48_props_inspo2's tram: carsAt(L, t, out) draws it from sim time, collide(L, W, r, sp, air) acts on a rider
// there, botBrake(L, r, sp) holds a bot back while it would meet a wall. All of it is a pure function of sim time
// (bladeAt over { cyc, period, phase }, as the groomer's blade), so pars, ghosts and rivals repeat.
//   Psluice[@lat][:phase]  a weir gate leaf (Glasswing's spillway). Hinged at the weir crest: flat (ride through),
//                          rising (a lemon-edged ramp with red chevrons: it launches you over the weir), up (a steel
//                          wall with a hazard band on the face toward you: wait or wipe out). A strip on the snow before
//                          each leaf gate says which: green arrows (flat), lemon with red chevrons (air), red crosses (wall)
//   Pdraw[@lat][:phase]    a drawbridge leaf over the first span of a plank bridge (Pocket Peak's right shelf): down
//                          (cross), rising (a kicker over the break), up (a wall: take another line)
//   Pgeyser[@lat][:phase]  an ice vent in the snow (Hoodoo's Creek Town street): dormant it is a glazed ring you ride
//                          over; it hisses (small puffs) and then blows. Ride over it while it blows: it throws you high
//   Pportc[@lat][:phase]   a portcullis hung under a gatehouse arch (Lantern Rampart's courtyards), one per lane:
//                          up (ride under), half (tuck or go low to slide under), shut (a wall). A strip of light on
//                          the paving before it shows which: green up, amber half, red shut
//   Pportcm / Pportcs      the same, 80 / 48 wide (a side arch; Winter Capital's fort gate tunnel)
//   Pshut / Pshutm         the same mover as a steel roll-down shutter, 116 / 80 wide (Winter Capital's mall arches)
// :phase is in tenths of a second, so gates side by side can take turns.
//
// RAIL RIDERS: carts that roll along a rail you grind (R token item `run<speed>[:<n>]`, 40_course railItems). A train
// of n carts runs the rail's length at that speed, out of one end and in at the other, again and again (period from
// sim time). On the rail: hop it (a tap of jump: the hop clears a cart) or get knocked off; it scores a Cart Hop. On the
// snow beside it a cart is solid. Drawn as a W.lifts line per rail (railRunLines, 45_world). The cart model comes from
// the course's def.railItems.run (default 'mv_orecart').
// =============================================================================================

// ---------- beat gate cycle ----------
// b(t): 0 = open / down, 1 = shut / up. L.prof: [[fraction of the period, b at its end], ...] from b = prof's last b:
// a step to a new b eases there over its fraction, a step to the same b holds it
function beatB(L, t) {
  let f = ((((t + L.phase) % L.period) + L.period) % L.period) / L.period, b0 = L.prof[L.prof.length - 1][1];
  for (const [d, b1] of L.prof) { if (f < d) return b0 === b1 ? b1 : lerp(b0, b1, smooth(f / d)); f -= d; b0 = b1; }
  return b0;
}
const BEAT_FR = 7;

// a hinged leaf at angle b * 90 deg, hinge at x = 3 (uphill), the leaf running downhill (+x) when flat. The face that
// is on top when flat is painted by top(x along, y across, b); the face underneath (toward you once it stands up) in the
// tangerine and ink hazard band. len along, wid across
function vLeaf(len, wid, b, top, under, edge) {
  const th = b * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
  const v = new Vox(len + 4, wid, len + 4);
  for (let u = 0; u <= len; u += 0.5) for (let t = 0; t < 3; t += 0.5) {
    const x = Math.round(3 + u * c - t * s), z = Math.round(u * s + t * c);
    for (let y = 0; y < wid; y++) {
      const side = y < 2 || y > wid - 3, tip = u > len - 1.5;
      v.set(x, y, z, side || tip ? edge(u, y, t) : t >= 2.5 ? top(u, y, b) : t < 0.6 ? under(u, y) : PR_STEEL);
    }
  }
  return v;
}
const hazU = (u, y) => (((Math.floor(u) + y) >> 2) & 1) ? PR_TANG : PR_INK;
// red chevrons pointing downhill (the air language), on any frame but the flat one
const chevOn = (u, y, wid, b) => b > 0.01 && Math.abs(((u + Math.abs(y - wid / 2) * 0.7) % 12) - 6) < 1.7;

// the signal strip on the snow before a leaf gate (frames BEAT_FR..+2): green with white arrows (flat: ride through),
// lemon with red chevrons (rising: air), red with ink crosses (up: a wall). Height doesn't read from straight above,
// so the strip says which. 12 along, wid across, 1 high
function vLeafSig(wid, k) {
  const v = new Vox(12, wid, 1), c = [0x3cff7a, PR_LEMON, 0xff3040][k], m = [0xffffff, 0xe8343c, PR_INK][k];
  v.box(0, 0, 0, 12, wid, 1, (x, y) => {
    if (x === 0 || x === 11 || y === 0 || y === wid - 1) return PR_INK;
    const u = (y % 12) - 6;
    if (k === 2) return Math.abs(Math.abs(u) - Math.abs(x - 5.5)) < 1 ? m : c;          // crosses
    return Math.abs(x - 3 - Math.abs(u) * 0.9) < 1.1 && Math.abs(u) < 6 ? m : c;        // arrows / chevrons downhill (+x)
  });
  return v;
}
// the sluice leaf: steel, 26 long, 46 wide
for (let k = 0; k < BEAT_FR + 3; k++) def('mv_sluice' + k, { N: 48, outline: k < BEAT_FR ? 'soft' : false, shadow: k < BEAT_FR, night: k >= BEAT_FR }, () => {
  if (k >= BEAT_FR) return vLeafSig(46, k - BEAT_FR);
  const b = k / (BEAT_FR - 1);
  return vLeaf(26, 46, b, (u, y) => chevOn(u, y, 46, b) ? 0xe8343c : ((Math.floor(u) >> 2) & 1 ? PR_STEEL2 : 0x6a7484), hazU, () => PR_LEMON);
});
// the drawbridge leaf: planks across, two iron straps, 54 long, 80 wide
for (let k = 0; k < BEAT_FR + 3; k++) def('mv_draw' + k, { N: 48, outline: k < BEAT_FR ? 'soft' : false, shadow: k < BEAT_FR, night: k >= BEAT_FR }, () => {
  if (k >= BEAT_FR) return vLeafSig(80, k - BEAT_FR);
  const b = k / (BEAT_FR - 1);
  return vLeaf(54, 80, b, (u, y) => chevOn(u, y, 80, b) ? 0xe8343c : (y === 16 || y === 63) ? PR_STEEL : ((Math.floor(u) >> 2) & 1 ? PR_TIMB : PR_TIMB2), hazU, (u) => u > 52 ? PR_LEMON : PR_TIMBD);
});

// ---------- the leaf gates (sluice, drawbridge) ----------
// L: { len (leaf), w (half across), ds0 (hinge from the token's s), cyc, period, phase }
function leafSpec(o, k) {
  const sl = k === 'sluice', len = sl ? 26 : 54, w = sl ? 22 : 38, ds0 = sl ? -26 : -54;
  return { kind: k, leaf: true, len, w, ds0, car: sl ? 'mv_sluice' : 'mv_draw', nCar: BEAT_FR + 3, hang: 0, anchors: [{ ds: -40, z: 0 }, { ds: 60, z: 0 }],
    prof: [[0.34, 0], [0.08, 0.4], [0.22, 0.4], [0.06, 1], [0.18, 1], [0.12, 0]], period: sl ? 4.4 : 5.4, phase: ((o && o.phase) || 0) / 10,
    span: [-60, 80], clear: [-20, 70, -w - 10, w + 10], carsAt: leafCars, collide: leafCollide, botBrake: leafBrake };
}
function leafCars(L, t, out) {
  const b = beatB(L, t), k = Math.round(b * (BEAT_FR - 1));
  // the model's centre: the hinge sits 3 in from its uphill end
  out.push({ ds: L.ds0 + (L.len + 4) / 2 - 3, dl: 0, z: 0, k, rot: 0 });
  out.push({ ds: L.ds0 - 44, dl: 0, z: 0, k: BEAT_FR + (b < 0.08 ? 0 : b < 0.6 ? 1 : 2), rot: 0 });
}
function leafCollide(L, W, r, sp, air) {
  if (r.bail > 0 || r.rail) return;
  const sh = L.s + L.ds0, ds = r.s - sh;
  if (ds < -12 || ds > L.len + 6 || Math.abs(r.lat - L.lat) > L.w) return;
  const b = beatB(L, W.t), th = b * Math.PI / 2, h = L.len * Math.sin(th), g = terrainAt(W.C, r.x, r.y);
  if (air && r.z - g > h + 3) return; // over it
  if (b < 0.08) return;               // flat: just a deck
  if (b < 0.6) {
    // a ramp: ride up its face and leave off the lip
    if (!air && ds > 0 && ds < L.len * Math.cos(th) && sp > 40) {
      launch(r, Math.min(330, lerp(150, 290, (b - 0.08) / 0.52) + Math.min(60, sp * 0.1)), L.kind);
      emit(r, { k: 'bounce' });
    }
    return;
  }
  // up: a wall at the hinge
  if (ds > -6 && ds < 5 && r.hitT <= 0) {
    if (sp > 140) bail(r, 'SMACKED', false, L.kind);
    else { const P = trackPoint(W.C, sh - 7, r.lat); r.x = P.x; r.y = P.y; r.vx *= 0.3; r.vy *= 0.3; }
  }
}
// bots: wait while the leaf would be up when we got there (and an instant either side)
function leafBrake(L, r, sp) {
  const d = L.s + L.ds0 - r.s;
  if (d < -4 || d > 60 + sp * 2.2 || !SIM_W || Math.abs(r.lat - L.lat) > L.w + 10) return false;
  const eta = Math.max(0, d) / Math.max(40, sp);
  for (const dt of [-0.25, 0, 0.25]) if (beatB(L, SIM_W.t + eta + dt) >= 0.55) return true;
  return false;
}
PROPS.sluice = {
  name: 'Sluice gate', what: 'a steel gate leaf in a weir\'s spillway on its own beat: flat (ride through), rising (a ramp that launches you over the weir), up (a wall)',
  role: ['timing', 'air'], size: [30, 46, 30], token: 'Psluice[@lat][:phase]', opts: { phase: 0 },
  pieces() { return []; },
  preview() { const out = []; for (let k = 0; k < BEAT_FR + 3; k++) out.push({ m: prM('mv_sluice' + k), ds: 0, dl: 50 * k, rot: 0, col: 0, sort: 'up' }); return out; },
  line(o) { return leafSpec(o, 'sluice'); },
};
PROPS.drawbridge = {
  name: 'Drawbridge', what: 'a plank drawbridge leaf at the near end of a bridge, on its own beat: down (cross), rising (a kicker over the break), up (a wall)',
  role: ['timing', 'air'], size: [58, 80, 58], token: 'Pdraw[@lat][:phase]', opts: { phase: 0 },
  pieces() { return []; },
  preview() { const out = []; for (let k = 0; k < BEAT_FR + 3; k++) out.push({ m: prM('mv_draw' + k), ds: 0, dl: 90 * k, rot: 0, col: 0, sort: 'up' }); return out; },
  line(o) { return leafSpec(o, 'drawbridge'); },
};

// ---------- geysers ----------
// the vent: a ring of glazed turquoise ice with a lemon rim, dark throat. 30 x 30 x 4. Then the jet at 6 heights
def('mv_gey0', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(30, 30, 4);
  for (let x = 0; x < 30; x++) for (let y = 0; y < 30; y++) {
    const d = Math.hypot(x - 14.5, y - 14.5); if (d > 14.5) continue;
    const h = d < 4 ? 0 : Math.round(3.5 - Math.abs(d - 9) * 0.5);
    if (h <= 0) { v.set(x, y, 0, 0x1a4a58); continue; }
    v.box(x, y, 0, x + 1, y + 1, h, d > 13.4 ? PR_LEMON : hashf(x, y, 5) < 0.3 ? 0x5ad0d8 : 0x8ae8ec);
  }
  return v;
});
const GEY_H = [6, 14, 28, 44, 60, 72];
for (let k = 1; k <= 6; k++) def('mv_gey' + k, { N: 64, outline: 'soft', shadow: false }, () => {
  const H = GEY_H[k - 1], v = new Vox(30, 30, H + 2);
  for (let z = 0; z <= H; z++) {
    const r = 2.5 + z * 0.13 + (k > 2 ? 2 * Math.sin(z * 0.35 + k) : 0) + (z > H - 6 ? (z - H + 6) * 0.5 : 0), wob = Math.sin(z * 0.21 + k) * 2;
    v.cyl(15 + wob, 15, z, z + 1, Math.min(13, r), (x, y) => hashf(x, y, z + k * 7) < 0.25 ? 0xbfeaf4 : z < 8 ? 0xe8fbff : 0xf4f8fc);
  }
  return v;
});
// cycle: dormant, a hiss (small puffs: the warning), the blow, dying away. e: 0 .. 1
function geyE(L, t) {
  const f = ((((t + L.phase) % L.period) + L.period) % L.period) / L.period;
  if (f < 0.5) return 0;
  if (f < 0.68) return 0.25 * (f - 0.5) / 0.18;        // hiss
  if (f < 0.72) return 0.25 + 0.75 * (f - 0.68) / 0.04; // up it goes
  if (f < 0.9) return 1;                                // blowing
  return 1 - (f - 0.9) / 0.1;                           // dying
}
function geySpec(o) {
  return { kind: 'geyser', R: 15, period: 4.6, phase: ((o && o.phase) || 0) / 10, car: 'mv_gey', nCar: 7, hang: 0, anchors: [{ ds: -20, z: 0 }, { ds: 20, z: 0 }],
    span: [-20, 20], clear: [-20, 20, -20, 20], carsAt: geyCars, collide: geyCollide };
}
function geyCars(L, t, out) {
  out.push({ ds: 0, dl: 0, z: 0, k: 0, rot: 0 });
  const e = geyE(L, t);
  if (e > 0.02) out.push({ ds: 0, dl: 0, z: 1, k: e < 0.12 ? 1 : e < 0.25 ? 2 : Math.min(6, 2 + Math.round(e * 4)), rot: 0 });
}
function geyCollide(L, W, r, sp, air) {
  if (r.bail > 0 || r.rail || air) return;
  if (Math.abs(r.s - L.s) > L.R || Math.abs(r.lat - L.lat) > L.R || Math.hypot(r.s - L.s, r.lat - L.lat) > L.R) return;
  if (geyE(L, W.t) < 0.7) return;
  launch(r, 320, 'geyser');
  emit(r, { k: 'bounce' });
}
PROPS.geyser = {
  name: 'Geyser', what: 'an ice vent in the snow that hisses and then blows on its own beat: ride over it as it blows and it throws you high',
  role: ['timing', 'air'], size: [30, 30, 72], token: 'Pgeyser[@lat][:phase]', opts: { phase: 0 },
  pieces() { return []; },
  preview() { const out = []; for (let k = 0; k < 7; k++) out.push({ m: prM('mv_gey' + k), ds: 0, dl: 36 * k, rot: 0, col: 0, sort: 'up' }); return out; },
  line(o) { return geySpec(o); },
};

// ---------- portcullis (and roll-down shutters) ----------
// the grid at 6 heights: its spikes' tips at z = lerp(40, 0, b). 4 thick, W across, 46 tall. Iron bars, red bands,
// lemon spike tips. Then the light strip on the paving before it: green, amber, red, 8 x W x 1. Sizes: W 116 (a wide
// gatehouse, Lantern), 80 (a side arch), 48 (a fort's gate tunnel). The shutter style (Winter Capital's mall arches) is
// the same mover drawn as a steel roll-down shutter: slats across, a lemon bottom bar, red slats every few.
const PORTC_SIZES = { '': 116, m: 80, s: 48 };
function vPortc(k, W, shut) {
  if (k >= 6) { // the light strip
    const col = [0x3cff7a, 0xffb030, 0xff3040][k - 6], v = new Vox(8, W, 1);
    v.box(0, 0, 0, 8, W, 1, (x, y) => x === 0 || x === 7 || y === 0 || y === W - 1 ? PR_INK : ((y >> 2) & 1) || x === 1 || x === 6 ? col : mixCol(col, 0xffffff, 0.5));
    return v;
  }
  const gap = Math.round(lerp(40, 0, k / 5)), v = new Vox(4, W, 46);
  if (shut) {
    v.box(1, 0, gap, 3, W, 46, (x, y, z) => z < gap + 2 ? PR_LEMON : (z - gap) % 9 < 2 ? 0xe8343c : (z & 1) ? 0x8a94a6 : 0x6a7486);
    v.box(0, 0, gap, 4, 2, 46, PR_INK); v.box(0, W - 2, gap, 4, W, 46, PR_INK);
    return v;
  }
  for (let y = 2; y < W; y += 6) for (let z = gap; z < 46; z++) v.box(1, y, z, 3, y + 2, z + 1, z < gap + 2 ? PR_LEMON : (z % 8 < 2 ? 0xe8343c : 0x4a4250));
  for (let z = gap + 6; z < 46; z += 8) v.box(0, 0, z, 4, W, z + 2, 0x3a3440);
  return v;
}
for (const sz in PORTC_SIZES) for (const st of ['portc', 'shut']) if (st === 'portc' || sz !== 's')
  for (let k = 0; k < 9; k++) def('mv_' + st + sz + k, { N: 48, outline: k < 6 ? 'soft' : false, shadow: false, night: k >= 6 }, () => vPortc(k, PORTC_SIZES[sz], st === 'shut'));
const portcZ = (b) => lerp(40, 0, b); // the spikes' height over the paving
function portcSpec(o, car, W) {
  const hw = W / 2;
  return { kind: 'portcullis', w: hw, period: 5.4, prof: [[0.34, 0], [0.08, 0.6], [0.22, 0.6], [0.06, 1], [0.18, 1], [0.12, 0]], phase: ((o && o.phase) || 0) / 10, car, nCar: 9, hang: 0,
    anchors: [{ ds: -50, z: 0 }, { ds: 10, z: 0 }], span: [-60, 10], clear: [-60, 10, -hw, hw], carsAt: portcCars, collide: portcCollide, botBrake: portcBrake };
}
function portcCars(L, t, out) {
  const b = beatB(L, t), zb = portcZ(b);
  out.push({ ds: 0, dl: 0, z: 0, k: Math.round(b * 5), rot: 0 });
  out.push({ ds: -46, dl: 0, z: 0, k: zb > RIDER_TALL + 1 ? 6 : zb > RIDER_LOW + 1 ? 7 : 8, rot: 0 });
}
function portcCollide(L, W, r, sp, air) {
  if (r.bail > 0 || r.rail || Math.abs(r.s - L.s) > 5 || Math.abs(r.lat - L.lat) > L.w || r.hitT > 0) return;
  const g = terrainAt(W.C, r.x, r.y), zb = g + portcZ(beatB(L, W.t)), top = r.z + (air || r.tuck || r.load > 0.15 ? RIDER_LOW : RIDER_TALL);
  if (top <= zb || r.z > g + 46) return;
  if (sp > 120) bail(r, 'SMACKED', false, 'portcullis');
  else { const P = trackPoint(W.C, L.s - 7, r.lat); r.x = P.x; r.y = P.y; r.vx *= 0.3; r.vy *= 0.3; }
}
// bots ride tall: wait while the grid would be below a standing rider when we got there
function portcBrake(L, r, sp) {
  const d = L.s - r.s;
  if (d < -4 || d > 60 + sp * 2.2 || !SIM_W || Math.abs(r.lat - L.lat) > L.w + 6) return false;
  const eta = Math.max(0, d) / Math.max(40, sp);
  for (const dt of [-0.25, 0, 0.25]) if (portcZ(beatB(L, SIM_W.t + eta + dt)) < RIDER_TALL + 2) return true;
  return false;
}
for (const sz in PORTC_SIZES) for (const st of ['portc', 'shut']) {
  if (st === 'shut' && sz === 's') continue;
  const W = PORTC_SIZES[sz], car = 'mv_' + st + sz, key = (st === 'portc' ? 'portcullis' : 'shutter') + (sz ? '_' + sz : '');
  PROPS[key] = {
    name: (st === 'portc' ? 'Portcullis' : 'Roll-down shutter') + (sz ? ` (${W} wide)` : ''),
    what: (st === 'portc' ? 'an iron grid under a gatehouse arch' : 'a steel shutter in an archway') + ' on its own beat: up (ride under), half (tuck under), shut (a wall); a light strip before it shows green, amber or red',
    role: ['timing'], size: [4, W, 46], token: `P${st}${sz}[@lat][:phase]`, opts: { phase: 0 },
    pieces() { return []; },
    preview() { const out = []; for (let k = 0; k < 9; k++) out.push({ m: prM(car + k), ds: 14 * k, dl: 0, rot: 0, col: 0, sort: 'up' }); return out; },
    line(o) { return portcSpec(o, car, W); },
  };
  PROP_TOK[st + sz] = [key, 'phase'];
}
Object.assign(PROP_TOK, { sluice: ['sluice', 'phase'], draw: ['drawbridge', 'phase'], geyser: ['geyser', 'phase'] });

// ---------- rail riders ----------
// a big ore cart: rust body, lemon rim and buffers, a lamp on its nose, ore heaped. 26 x 14 x 12, x along the rail
def('mv_orecart', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(26, 14, 12);
  for (const x of [5, 20]) for (const y of [0, 13]) v.box(x - 2, y, 0, x + 2, y + 1, 4, PR_INK);
  v.box(1, 1, 2, 25, 13, 9, (x, y, z) => z === 8 ? PR_LEMON : x === 1 || x === 24 || y === 1 || y === 12 ? 0x6a3020 : (x + z) % 5 === 0 ? 0x7a3a26 : 0xa4502e);
  v.ell(13, 7, 8, 11, 5, 3.2, (x, y, z) => hashf(x, y, z) < 0.3 ? 0xc87a3a : 0x3a3440);
  v.box(0, 4, 3, 1, 10, 6, PR_LEMON); v.box(25, 4, 3, 26, 10, 6, PR_LEMON); v.box(25, 6, 6, 26, 8, 8, 0xfff4c0);
  return v;
});
// a goods flatcar (Winter Capital's viaduct): a steel bed with tangerine-and-ink hazard sides (solid: hop it), bright
// crates with snow caps, lamps at both ends, bright enough to read at night. 28 x 14 x 10
def('mv_flatcar', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(28, 14, 10);
  for (const x of [5, 22]) for (const y of [0, 13]) v.box(x - 2, y, 0, x + 2, y + 1, 4, PR_INK);
  v.box(0, 1, 3, 28, 13, 5, (x, y, z) => y === 1 || y === 12 || x === 0 || x === 27 ? (((x + y) >> 2) & 1 ? PR_TANG : PR_INK) : z === 4 ? PR_LEMON : PR_STEEL);
  for (const [x0, x1, h, c] of [[2, 11, 10, 0xc87a3a], [12, 19, 9, 0x3a9ac8], [20, 26, 10, 0xd0503a]]) v.box(x0, 3, 5, x1, 11, h, (x, y, z) => z === h - 1 ? PR_WHITE : (x + z) % 4 === 0 ? shadeCol(c, 0.8) : c);
  for (const x of [0, 27]) v.box(x, 5, 5, x + 1, 9, 7, 0xfff4c0);
  return v;
});
const RUN_LEN = 28, RUN_GAP = 190, RUN_CLEAR = 9, RUN_LEAD = 160; // a cart's length along the rail; carts this far apart (a hop each); hop height to clear
// carts' u along rail q at time t: the train's head runs from -RUN_LEAD to L + RUN_LEAD and round again
function runCarts(q, t, out) {
  const R = q.run, P = (q.L + 2 * RUN_LEAD + R.n * RUN_GAP) / R.v, f = ((((t + R.ph) % P) + P) % P);
  out.length = 0;
  for (let j = 0; j < R.n; j++) out.push(f * R.v - RUN_LEAD - j * RUN_GAP);
  return out;
}
const _cu = [];
// stepGrind (50_sim): the carts on the rail you are grinding. Returns true if one knocked you off
function railRunStep(C, r, q) {
  runCarts(q, SIM_T, _cu);
  const done = r.runDid || (r.runDid = {});
  for (let j = 0; j < _cu.length; j++) {
    const d = r.railU - _cu[j], key = q.idx * 16 + j;
    if (Math.abs(d) > RUN_LEN * 0.6) { if (Math.abs(d) > 60) done[key] = false; continue; }
    if (r.hopZ >= RUN_CLEAR) { if (!done[key]) { done[key] = true; r.hopDid = true; addTrick(r, { name: 'Cart Hop', pts: RAIL_PTS.bar + 100, sketchy: false }); } continue; }
    if (done[key]) continue;
    r.runWhy = 'u' + Math.round(r.railU) + ' cart' + Math.round(_cu[j]) + ' hop' + r.hopZ.toFixed(1) + (r.hopOn ? ' on' : '');
    return true;
  }
  return false;
}
// bots on the rail: hop a cart we are about to catch
function botRunHop(r) {
  const q = r.rail; if (!q || !q.run || r.hopOn) return false;
  runCarts(q, SIM_T, _cu);
  for (const u of _cu) { const du = u - r.railU - RUN_LEN * 0.5, closing = r.railSpeed - q.run.v; if (du > 0 && closing > 0 && du / closing < 0.2) return true; }
  return false;
}
// a W.lifts line per rail with carts, so the renderer draws them and the snow riders hit them (45_world calls this)
function railRunLines(C, W, mi) {
  const m = (C.def.railItems && C.def.railItems.run) || 'mv_orecart';
  const done = new Set();
  for (const q of C.F.rail) {
    if (!q.run || done.has(q)) continue;
    // the two rails of one track (same start, same carts, a gauge apart): one wagon drawn across both, each rail
    // still knocks off its own grinder (stepGrind)
    const q2 = C.F.rail.find(p => p !== q && p.run && !done.has(p) && Math.abs(p.s - q.s) < 1 && p.run.v === q.run.v && p.run.n === q.run.n && p.n === q.n && Math.abs(p.la[0] - q.la[0]) <= 24);
    if (q2) done.add(q2);
    W.lifts.push({ kind: 'run', q, q2, C, s: q.s, lat: 0, anchors: [{ ds: 0, z: 0 }, { ds: q.len, z: 0 }], span: [-RUN_LEAD, q.len + RUN_LEAD], car: m, nCar: 1, hang: 0,
      mCar: [mi(m)], carsAt: runCarsAt, collide: runCollide, botBrake: runBrake });
  }
}
const _rr = {};
function runCarsAt(L, t, out) {
  const q = L.q, C = L.C; runCarts(q, t, _cu);
  for (const u of _cu) {
    if (u < 0 || u > q.L) continue;
    const R = railAt(q, u, _rr), f = clamp(u / q.L, 0, 1) * (q.n - 1), k = Math.min(q.n - 2, Math.floor(f)), w = f - k;
    const q2 = L.q2, s = q.s + f * q.ds, lat = (q2 ? lerp(q.la[k] + q2.la[k], q.la[k + 1] + q2.la[k + 1], w) / 2 : lerp(q.la[k], q.la[k + 1], w)), P = trackPoint(C, s, lat);
    out.push({ ds: s - q.s, dl: lat, z: R.z - terrainAt(C, P.x, P.y) - 2, k: 0, rot: Math.atan2(R.ty, R.tx) - P.a });
  }
}
// the snow: a cart is solid (a rider grinding is handled in stepGrind)
function runCollide(L, W, r, sp, air) {
  if (r.bail > 0 || r.rail || r.hitT > 0) return;
  const q = L.q;
  if (r.x < q.x0 - 30 || r.x > q.x1 + 30 || r.y < q.y0 - 30 || r.y > q.y1 + 30) return;
  runCarts(q, W.t, _cu);
  const P = railProject(q, r.x, r.y);
  if (Math.abs(P.v) > 10) return;
  for (const u of _cu) {
    if (Math.abs(P.u - u) > RUN_LEN * 0.5) continue;
    const R = railAt(q, u, _rr);
    if (r.z > R.z + RUN_CLEAR + 2 || r.z + RIDER_TALL < R.z - 2) continue; // over it, or under it (a viaduct's open span)
    bail(r, 'WIPEOUT', false, 'cart-snow'); return;
  }
}
// bots on the snow, crossing a rail with carts: wait while one would be where we cross
function runBrake(L, r, sp) {
  if (r.rail || !SIM_W) return false;
  const q = L.q;
  if (r.s < q.s - 80 - sp || r.s > q.s + q.len + 20) return false;
  const P = railProject(q, r.x, r.y);
  if (Math.abs(P.v) > 40 || P.u < -20 || P.u > q.L + 20) return false;
  for (const dt of [0, 0.15, 0.3]) { runCarts(q, SIM_W.t + dt, _cu); for (const u of _cu) if (Math.abs(u - P.u - sp * dt) < RUN_LEN && Math.abs(P.v) < 16) return true; }
  return false;
}
