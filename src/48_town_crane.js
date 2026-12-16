// ==== 48_town_crane.js ====
// Crane Works (town piece `crane`, rule: mover). Our own version of an idea from the winter capital board (project files
// city/ideas_capital.png, tile 14: a works yard with cranes and a low shortcut). Ideas only: every model and the layout
// are Powderline's own. Night, under work floods: a building site where a new tower is going up.
//
// As the player meets it: through the site gate (hoarding both sides, a striped gate beam overhead, site cabins and
// floods), chevron boards split the run at a sheet-pile wall that runs down the middle for ~2300:
//   LOW  (left) the foundation pit: a partial cliff drops you into it (D16 over the left half), then a concrete slab
//        with rebar showing, sand heaps (U mounds), parked mixer trucks, pipe and beam stacks to weave, a K1 and a
//        formwork box. Three tower cranes stand in the wall, their jibs out over the pit, and each swings a load of
//        steel beams across the pit lane on its own beat. Low in the middle of its swing the load is a wall (it
//        SMACKS you); near the ends of its swing it rides up high enough to pass under standing, tucked a bit further
//        in; in the air you clear it. A hatched tangerine band on the slab shows where each one sweeps.
//   HIGH (right) the scaffold and the steel: two scaffold decks with a lemon deck rail each (ride up the board ramps
//        onto them, transfer between them, tokens, a bar and a gap), then two parallel I-beam rails on trestles (cyan
//        top flange: a gap on one, a bar on the other, transfer across), then a timber ramp off a stack of boards (K2w)
//        over a beam stack, then the tall scaffold along the new tower's flank (a high lemon rail and a lower one).
//        The loads swing under the high line: grinders pass over them.
//   The wall has one gap halfway (switch lines). After the wall ends the lines rejoin and the fourth crane, standing
//   beside the run, swings its load across the whole width: a K1 in front of it lets you jump it. Then the site's
//   yard (mixers, cabins, floods) and out through the far gate.
// Play rule in the engine: the swinging loads are a prop (PROPS.tn_crane_hook, token Ptncranehook@<mast lat>:<k>) with
// a `line` in W.lifts like 48_props_inspo2's tram: carsAt draws the load from sim time, collide() smacks a rider it
// reaches, botBrake() makes the bots wait for it. Everything is a pure function of W.t, so it stays deterministic.
// The swing is a pendulum: the load's lat is trolley + LC*sin(theta), its bottom JZ - LC*cos(theta) - hook drop.
// Solids in the run are invisible pegs (tn_crane_peg<r>) under the models so long things (walls, mixers) are solid
// along their length, and the room lists them for the bots (room.botSolids, 51_bots.js; bays under a rail ride: true).
// Models (all new): tn_crane_mast (tower crane mast with cab and apex), _jib, _jibtip, _cjib (counter-jib with its
// counterweights), _trolley, _load0..12 (the swinging load: beam bundle, slings, hook block and cable at 13 swing
// angles), _scaf0/_scaf1 (scaffold bays, deck 13 / 17), _ibeam, _trestle, _beams, _pipes, _boards, _mixer (concrete
// mixer truck), _cabin (two-high site cabins with a stair), _flood (work flood mast), _hoard (site hoarding),
// _gate (gate beam), _wall (sheet-pile wall), _tower (the new tower going up), _peg<r>.
// Surprising: (1) a car model is drawn centred, so the load car is placed at the middle of the load-plus-cable box,
// not at the load. (2) room.botSolids is read by 51_bots.js when it builds C.F.botSolid itself, and by the kit's
// tnBotSolids when an earlier room (apron, hulls, rail...) seeds the list first. (3) LIGHT_SRC gets the flood, cab, cabin.

const TN_CRANE = {
  HW: 180, LEN: 3600, WALL: -32, P0: 540, P1: 2760, GAP: [1690, 1770], JZ: 95, LC: 72, DROP: 20, LH: 9, TH: 0.8, NF: 13,
};
const TN_CRANE_C = {
  lemon: 0xffd23f, lemonD: 0xe0a800, tang: 0xff7a1a, tangD: 0xd85e10, ink: 0x1b1b20, steel: [0x4a5466, 0x3e4858, 0x56627a],
  steelL: 0x8a96aa, conc: [0xa8aab6, 0x9a9caa, 0xb4b6c2], concD: 0x7a7c8a, timb: [0xc8a06a, 0xb88f5a, 0xd4ae78], timbD: 0x8a6438,
  rust: [0xa85a32, 0x96502c, 0xb8683c], snow: 0xf7faff, snowB: 0xdde8f6, snowD: 0xbdcfe8, glow: 0xffd27a, glowD: 0xf2a94e,
  cyan: 0x4fd8ff, cyanD: 0x2aa8d0, teal: 0x2a5a6a, tealD: 0x1e4654, violet: 0x6a58b8, violetD: 0x54449a, white: 0xf4f8fc, glass: 0x3c5878,
};
const tnCranePick = (a, n, s) => a[(hashf(n, s, 17) * a.length) | 0];
const tnCraneHaz = (u, z) => (((u + z) >> 1) & 1) ? TN_CRANE_C.tang : TN_CRANE_C.ink;
// a thick snow cap over x0..x1, y0..y1 from z, a shaded rim
function tnCraneCap(v, x0, y0, x1, y1, z, th) {
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) {
    const e = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y), t = e === 0 ? Math.max(1, th - 1) : th;
    for (let k = 0; k < t; k++) v.set(x, y, z + k, e === 0 ? (k === 0 ? TN_CRANE_C.snowD : TN_CRANE_C.snowB) : k === t - 1 ? TN_CRANE_C.snow : TN_CRANE_C.snowB, 3);
  }
}
// invisible colliders
for (const r of [6, 8, 10, 12, 14]) def('tn_crane_peg' + r, { N: 1, col: r, outline: false }, () => new Vox(1, 1, 1));

// ---------- the tower crane ----------
// Mast: a concrete base with ballast blocks, a square lattice (lemon chords, tangerine bracing, a ring every 12), the
// slewing ring, the operator's cab (lit), and the A-frame apex above the jib with a red light. 24 x 24 x JZ+24
function vTnCraneMast() {
  const C = TN_CRANE_C, JZ = TN_CRANE.JZ, H = JZ + 24, v = new Vox(24, 24, H);
  v.box(0, 0, 0, 24, 24, 3, (x, y, z) => z === 2 ? tnCranePick(C.conc, (x >> 2) + (y >> 2) * 7, 3) : C.concD);
  for (const [x, y] of [[1, 1], [17, 1], [1, 17], [17, 17]]) v.box(x, y, 3, x + 6, y + 6, 7, (xx, yy, z) => z === 6 ? C.conc[2] : (xx + yy + z) % 7 === 0 ? C.concD : C.conc[0]);
  const a = 4, b = 19; // lattice corners: two-voxel chords
  for (const [x, y] of [[a, a], [b - 1, a], [a, b - 1], [b - 1, b - 1]]) v.box(x, y, 3, x + 2, y + 2, JZ - 4, (xx, yy, z) => (z % 12) < 2 ? C.lemonD : C.lemon);
  for (let z = 3; z < JZ - 6; z += 6) {
    const k = ((z - 3) / 6) & 1, z1 = z + 6;
    v.line(a, a, k ? z : z1, b, a, k ? z1 : z, C.tang); v.line(a, b, k ? z1 : z, b, b, k ? z : z1, C.tang);
    v.line(a, a, k ? z1 : z, a, b, k ? z : z1, C.tang); v.line(b, a, k ? z : z1, b, b, k ? z1 : z, C.tang);
    if ((z - 3) % 12 === 0) { v.box(a, a, z, b + 1, a + 1, z + 1, C.lemonD); v.box(a, b, z, b + 1, b + 1, z + 1, C.lemonD); v.box(a, a, z, a + 1, b + 1, z + 1, C.lemonD); v.box(b, a, z, b + 1, b + 1, z + 1, C.lemonD); }
  }
  // a ladder up the inside face
  for (let z = 4; z < JZ - 6; z += 2) v.box(11, a + 1, z, 13, a + 2, z + 1, C.steelL);
  // slewing ring and turntable
  v.box(4, 4, JZ - 6, 20, 20, JZ - 3, (x, y, z) => z === JZ - 4 ? C.lemonD : C.ink);
  v.box(3, 3, JZ - 3, 21, 21, JZ, (x, y, z) => (x === 3 || y === 3 || x === 20 || y === 20) ? C.tangD : C.tang);
  // the cab on the uphill side: lemon box, a lit glass band, a snow roof
  v.box(0, 2, JZ - 11, 8, 12, JZ - 1, (x, y, z) => {
    const edge = x === 0 || y === 2 || y === 11;
    if (z === JZ - 11) return C.ink;
    if (edge && z > JZ - 9 && z < JZ - 3) return (x + y) % 5 === 0 ? C.ink : C.glow;
    return C.lemon;
  });
  v.paint((x, y, z, c) => (c === C.glow ? (v.f[v.i(x, y, z)] = 2, null) : null));
  tnCraneCap(v, 0, 2, 8, 12, JZ - 1, 1);
  // the apex: an A-frame above the jib, lemon, a red light on top
  for (const y of [8, 15]) { v.line(6, y, JZ + 8, 12, y, H - 3, C.lemon); v.line(17, y, JZ + 8, 12, y, H - 3, C.lemon); }
  v.box(11, 8, H - 3, 13, 16, H - 2, C.lemonD);
  v.box(11, 11, H - 2, 13, 13, H, 0xff3a3a, 2);
  return prHazard(v, 3);
}
def('tn_crane_mast', { N: 32, col: 0, outline: 'soft', night: true }, () => vTnCraneMast());
// Jib piece: a box lattice 24 long (x), 14 wide: two lemon top chords (two voxels wide, snow on them), tangerine
// cross members and a zigzag between them, two bottom chords and zigzag sides, an ink walk grating along the bottom.
// From straight above it reads as a lemon ladder with a tangerine zigzag. Hung at JZ, laid across the run. 24 x 14 x 11
function vTnCraneJib(tip) {
  const C = TN_CRANE_C, v = new Vox(24, 14, 11);
  for (let x = 0; x < 24; x++) {
    const tz = tip ? Math.max(3, Math.round(9 - Math.max(0, x - 8) * 0.35)) : 9;
    for (const y of [0, 1, 12, 13]) { v.set(x, y, tz, y === 1 || y === 12 ? C.lemonD : C.lemon); if (hashf(x >> 1, y, 3) < 0.6) v.set(x, y, tz + 1, C.snow, 3); }
    for (const y of [1, 12]) v.set(x, y, 0, C.lemonD);
    if (x % 2 === 0) for (let y = 4; y < 10; y++) v.set(x, y, 0, C.ink);        // walk grating
    if (x % 6 === 0) {
      v.box(x, 2, tz, x + 1, 12, tz + 1, C.tang);                              // cross member
      v.line(x, 2, tz, x + 6, 11, tz, C.tangD);                               // zigzag on top
      for (const y of [0, 13]) { v.line(x, y, 0, x + 3, y, tz, C.tang); v.line(x + 3, y, tz, x + 6, y, 0, C.tangD); }
    }
  }
  if (tip) { v.box(21, 0, 0, 24, 14, 3, C.ink); v.box(22, 5, 3, 24, 9, 5, 0xff3a3a, 2); }
  return v;
}
def('tn_crane_jib', { N: 32, outline: 'soft' }, () => vTnCraneJib(false));
def('tn_crane_jibtip', { N: 32, outline: 'soft' }, () => vTnCraneJib(true));
// Counter-jib: a flat lattice deck with the hoist winch near the mast and three concrete counterweight slabs hanging
// at the far end (striped so they read from above). 34 x 12 x 16, hung at JZ - 8
function vTnCraneCJib() {
  const C = TN_CRANE_C, v = new Vox(34, 12, 16);
  for (let x = 0; x < 34; x++) {
    for (const y of [1, 10]) { v.set(x, y, 8, C.lemon); v.set(x, y, 9, C.snow, 3); if (x % 5 === 0) v.line(x, y, 8, x + 2, y, 12, C.tangD); v.set(x, y, 12, C.lemonD); }
    if (x % 2 === 0) v.box(x, 2, 8, x + 1, 10, 9, C.ink);
  }
  // winch: a tangerine drum in a frame
  v.box(3, 3, 9, 11, 9, 10, C.ink);
  for (let x = 4; x < 10; x++) for (let y = 3; y < 9; y++) for (let z = 10; z < 15; z++) if (Math.hypot(y - 5.5, z - 12) < 2.8) v.set(x, y, z, x % 3 === 0 ? C.tangD : C.tang);
  // counterweights: three slabs side by side, concrete with a tangerine and ink stripe
  for (let k = 0; k < 3; k++) {
    const x0 = 20 + k * 4;
    v.box(x0, 1, 0, x0 + 4, 11, 10, (x, y, z) => x === x0 + 3 ? C.concD : (z === 6 || z === 7) ? tnCraneHaz(y, 0) : tnCranePick(C.conc, k * 3 + (z >> 2), 5));
    tnCraneCap(v, x0, 1, x0 + 4, 11, 10, 1);
  }
  return v;
}
def('tn_crane_cjib', { N: 32, outline: 'soft' }, () => vTnCraneCJib());
// Trolley under the jib: a carriage striped tangerine and ink (the load hangs from it) with two sheaves. 14 x 14 x 5
def('tn_crane_trolley', { N: 16, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(14, 14, 5);
  v.box(0, 1, 2, 14, 13, 5, (x, y, z) => z === 4 ? tnCraneHaz(x + y, 0) : C.ink);
  for (const x of [3, 10]) v.box(x, 4, 0, x + 1, 10, 2, C.steelL);
  v.box(6, 6, 0, 8, 8, 2, C.steelL);
  return v;
});
// The swinging load at swing angle theta: a bundle of steel beams (painted steel, tangerine and ink hazard bands round
// both ends: it is solid), four slings up to a striped hook block, and the hoist rope up to the trolley. The rope leans
// by LC*sin(theta) across y. Model z 0 is the load's bottom. Size 36 x (24 + |off|) x (DROP + LC + 2)
const TN_CRANE_FR = [];
function vTnCraneLoad(th) {
  const C = TN_CRANE_C, T = TN_CRANE, off = Math.round(T.LC * Math.sin(th)), rise = Math.round(T.LC * Math.cos(th));
  const Y = 26 + Math.abs(off), yl = off >= 0 ? 13 + off : 13, yt = yl - off, v = new Vox(36, Y, T.DROP + rise + 2);
  // beams: three across, three high, each an I in section (flanges and web), laid along x
  for (let row = 0; row < 3; row++) for (let k = 0; k < 3; k++) {
    const y0 = yl - 10 + k * 7, z0 = row * 3;
    for (let x = 1; x < 35; x++) {
      const band = x < 6 || x > 29, col = band ? tnCraneHaz(x + k, row) : tnCranePick(C.steel, k * 5 + row, 11);
      v.box(x, y0, z0, x + 1, y0 + 6, z0 + 1, col); v.box(x, y0 + 2, z0 + 1, x + 1, y0 + 4, z0 + 2, band ? col : C.steel[1]); v.box(x, y0, z0 + 2, x + 1, y0 + 6, z0 + 3, band ? col : row === 2 ? C.steelL : C.steel[2]);
    }
  }
  // snow along the top beams
  for (let x = 6; x < 30; x++) for (let k = 0; k < 3; k++) if (hashf(x >> 1, k, 7) < 0.55) v.set(x, yl - 9 + k * 7, 9, C.snow, 3);
  // hook block, slings
  const hz = T.DROP - 4;
  for (const [x, y] of [[4, yl - 9], [31, yl - 9], [4, yl + 9], [31, yl + 9]]) v.line(x, y, 9, 18, yl, hz, C.ink);
  v.box(15, yl - 2, hz, 21, yl + 3, hz + 4, (x, y, z) => tnCraneHaz(x + y, z));
  v.box(17, yl - 1, hz - 1, 19, yl + 1, hz, C.lemon);
  // the rope: two voxels thick so it doesn't drop out of the stack
  const n = Math.max(Math.abs(off), rise) * 2;
  for (let i = 0; i <= n; i++) { const t = i / n, y = Math.round(lerp(yl, yt, t)), z = Math.round(lerp(hz + 4, hz + 4 + rise, t)); v.set(18, y, z, i % 9 < 1 ? C.steelL : 0x2a2f3a); v.set(17, y, z, 0x2a2f3a); }
  return { v, yl, Y };
}
for (let k = 0; k < TN_CRANE.NF; k++) {
  const th = -TN_CRANE.TH + 2 * TN_CRANE.TH * k / (TN_CRANE.NF - 1);
  TN_CRANE_FR.push({ th, yl: null, Y: null });
  def('tn_crane_load' + k, { N: 32, outline: 'soft' }, () => { const r = vTnCraneLoad(th); TN_CRANE_FR[k].yl = r.yl; TN_CRANE_FR[k].Y = r.Y; return r.v; });
}
// frame geometry without building the model
function tnCraneFrame(k) {
  const F = TN_CRANE_FR[k];
  if (F.yl == null) { const off = Math.round(TN_CRANE.LC * Math.sin(F.th)); F.Y = 26 + Math.abs(off); F.yl = off >= 0 ? 13 + off : 13; }
  return F;
}

// the cranes: mast at the prop's lat; tl: the trolley (swing centre) from the mast; jib0/jib1: the jib's reach from the
// mast (lat offsets, the jib side and the counter-jib side); per: swing period (s); ph: phase (s)
const TN_CRANE_HOOKS = [
  { tl: -78, jib: -190, cj: 1, per: 3.6, ph: 0.0 },
  { tl: -80, jib: -190, cj: 1, per: 3.1, ph: 1.3 },
  { tl: -76, jib: -190, cj: 1, per: 3.9, ph: 2.1 },
  { tl: -214, jib: -420, cj: 1, per: 4.2, ph: 0.6 },
];
// swing angle at time t
// (L.G: the swing's geometry, TN_CRANE's keys JZ LC DROP LH TH; another room's swinging load (48_town_hulls.js derrick)
// brings its own and shares tnCraneLoadAt, tnCraneCollide and tnCraneBrake. Those run at world build, so load order is fine)
const tnCraneTh = (L, t) => (L.G || TN_CRANE).TH * Math.sin(TAU * (t + L.ph) / L.per);
// the load's centre lat offset from the anchor, and its bottom above the snow, at time t
function tnCraneLoadAt(L, t) {
  const th = tnCraneTh(L, t), T = L.G || TN_CRANE;
  return { th, dl: L.tl + T.LC * Math.sin(th), zb: T.JZ - T.LC * Math.cos(th) - T.DROP };
}
function tnCraneSpec(o) {
  const H = TN_CRANE_HOOKS[(o && o.k) || 0], T = TN_CRANE, amp = T.LC * Math.sin(T.TH) + 20;
  return Object.assign({ kind: 'tncranehook', anchors: [{ ds: -20, z: 0 }, { ds: 20, z: 0 }], car: 'tn_crane_load', nCar: T.NF, hang: 0,
    span: [-40, 40], clear: [-30, 30, Math.min(H.jib, H.tl - amp) - 20, 60], carsAt: tnCraneCars, collide: tnCraneCollide, botBrake: tnCraneBrake }, H);
}
function tnCraneCars(L, t, out) {
  const T = TN_CRANE, q = tnCraneLoadAt(L, t), k = clamp(Math.round((q.th + T.TH) / (2 * T.TH) * (T.NF - 1)), 0, T.NF - 1), F = tnCraneFrame(k);
  // the car is drawn centred on its box: put the box's middle where the load's middle should be, less its offset in the box
  out.push({ ds: 0, dl: q.dl - (F.yl - F.Y / 2), z: q.zb, k, rot: 0 });
  return out;
}
// a rider the load reaches: under its bottom (standing 20, tucked or in the air 13) or over its top, you're clear
function tnCraneCollide(L, W, r, sp, air) {
  if (r.bail > 0 || r.rail || r.hitT > 0 || Math.abs(r.s - L.s) > 20) return; // hitT: just picked up after a crash
  const q = tnCraneLoadAt(L, W.t);
  if (Math.abs(r.lat - (L.lat + q.dl)) > 15) return;
  const g = terrainAt(W.C, r.x, r.y), zb = g + q.zb, top = r.z + (air || r.tuck || r.load > 0.15 ? RIDER_LOW : RIDER_TALL);
  if (top > zb && r.z < zb + (L.G || TN_CRANE).LH) bail(r, 'SMACKED', false, L.why || 'crane-load');
}
// bots: if the load will be low across our lat when we get there, ease off
function tnCraneBrake(L, r, sp) {
  const d = L.s - r.s;
  if (d < 16 || d > 50 + sp * 1.6 || !SIM_W || r.rail || r.air) return false; // under it already: go, don't stop there
  const eta = Math.max(0, d) / Math.max(40, sp);
  for (const dt of [-0.15, 0, 0.15, 0.3]) { const q = tnCraneLoadAt(L, SIM_W.t + eta + dt); if (q.zb < 18 && Math.abs(L.lat + q.dl - r.lat) < 26) return true; }
  return false;
}
Object.assign(PROPS, {
  tn_crane_hook: {
    name: 'Tower crane', what: 'a tower crane with its jib over the run, swinging a load of steel beams across it on its own beat: low in the middle of the swing (a wall), high at the ends',
    role: ['landmark', 'overhead', 'timing'], size: [24, 24, 119], token: 'Ptncranehook[@lat][:k]', opts: { k: 0 },
    pieces(o) {
      const L = tnCraneSpec(o), T = TN_CRANE, out = [];
      out.push({ m: getModel('tn_crane_mast', o && o.night), ds: 0, dl: 0, rot: 0, col: 0, sort: 'up' });
      const n = Math.ceil((-L.jib - 12) / 24);
      for (let j = 0; j < n; j++) out.push({ m: getModel(j === n - 1 ? 'tn_crane_jibtip' : 'tn_crane_jib'), ds: 0, dl: -12 - 24 * j - 12, rot: -Math.PI / 2, col: 0, sort: 'up', hang: T.JZ });
      out.push({ m: getModel('tn_crane_cjib'), ds: 0, dl: 12 + 17, rot: Math.PI / 2, col: 0, sort: 'up', hang: T.JZ - 8 });
      out.push({ m: getModel('tn_crane_trolley'), ds: 0, dl: L.tl, rot: 0, col: 0, sort: 'up', hang: T.JZ - 4 });
      return out;
    },
    botSolids() { return [{ ds: 0, dl: 0, r: 14 }]; },
    line(o) { return tnCraneSpec(o); },
  },
});
// jib pieces are turned -PI/2 (their x, tip end last, toward -lat) out from the mast: centres every 24
Object.assign(PROP_TOK, { tncranehook: ['tn_crane_hook', 'k'] });

// ---------- site kit ----------
// Scaffold bay: tube standards, ledgers every 7, a diagonal brace on both long faces, a deck of boards (lemon toe boards:
// the deck you ride is the rail along its middle), guard rails on the outer side. 24 x 18 x (deck + 7)
function vTnCraneScaf(dz) {
  const C = TN_CRANE_C, v = new Vox(24, 18, dz + 8);
  const tube = (x, y, z) => (z % 7 === 0 ? C.steelL : C.steel[2]);
  for (const x of [0, 11, 23]) for (const y of [0, 17]) { v.box(x, y, 0, x + 1, y + 1, dz + 7, tube); v.box(x - (x ? 1 : 0), y - (y ? 1 : 0), 0, x + 1 + (x ? 0 : 1), y + 1 + (y ? 0 : 1), 1, C.ink); }
  for (let z = 4; z < dz; z += 7) for (const y of [0, 17]) v.box(0, y, z, 24, y + 1, z + 1, C.steel[0]);
  for (let z = 4; z < dz; z += 7) for (const x of [0, 23]) v.box(x, 0, z, x + 1, 18, z + 1, C.steel[0]);
  for (const y of [0, 17]) v.line(1, y, 1, 22, y, dz - 1, C.steel[1]);
  // deck boards across, three tones per board, toe boards lemon
  for (let x = 0; x < 24; x++) for (let y = 1; y < 17; y++) v.set(x, y, dz - 1, (y === 1 || y === 16) ? C.lemon : tnCranePick(C.timb, x >> 1, dz));
  for (let x = 0; x < 24; x++) { v.set(x, 1, dz, C.lemon); v.set(x, 16, dz, C.lemon); }
  // guard rails at the deck's two long sides, low enough to sit under the rider's knees in the shot
  for (const y of [0, 17]) { v.box(0, y, dz + 3, 24, y + 1, dz + 4, C.tang); v.box(0, y, dz + 6, 24, y + 1, dz + 7, C.tangD); }
  // snow drifted on the deck's edges
  for (let x = 0; x < 24; x++) for (const y of [2, 15]) if (hashf(x >> 1, y, dz) < 0.6) v.set(x, y, dz, C.snow, 3);
  return prHazard(v, 2);
}
def('tn_crane_scaf0', { N: 32, outline: 'soft' }, () => vTnCraneScaf(13));
def('tn_crane_scaf1', { N: 32, outline: 'soft' }, () => vTnCraneScaf(17));
// I-beam: 20 long, bottom flange 7 wide, a web, a cyan-painted top flange (rideable). Hung under the rail. 20 x 7 x 5
def('tn_crane_ibeam', { N: 32, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(20, 7, 5);
  for (let x = 0; x < 20; x++) {
    const t = tnCranePick(C.rust, x >> 2, 21);
    v.box(x, 0, 0, x + 1, 7, 1, t); v.box(x, 3, 1, x + 1, 4, 4, t); v.box(x, 0, 4, x + 1, 7, 5, x % 10 === 0 ? C.cyanD : C.cyan);
  }
  return v;
});
// Trestle under the beams: two steel legs splayed across, a cross head at 9, a tangerine and ink foot. 6 x 20 x 10
def('tn_crane_trestle', { N: 32, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(6, 20, 10);
  for (const [y0, y1] of [[1, 7], [18, 12]]) for (const x of [1, 4]) v.line(x, y0, 0, x, y1, 8, C.steel[2]);
  v.box(0, 5, 8, 6, 15, 10, C.steel[0]); v.box(0, 5, 9, 6, 15, 10, C.lemonD);
  for (const y of [0, 16]) v.box(0, y, 0, 6, y + 4, 2, (x, yy, z) => tnCraneHaz(x + yy, z));
  return v;
});
// Beam stack: three layers of steel beams in red primer, timber bearers between, snow on the top. 42 x 24 x 13
def('tn_crane_beams', { N: 32, col: 0, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(42, 24, 13);
  for (let row = 0; row < 3; row++) {
    const z0 = row * 4 + 1, n = 4 - (row === 2 ? 1 : 0);
    for (const x of [4, 19, 34]) v.box(x, 1, z0 - 1, x + 4, 23, z0, tnCranePick(C.timb, x + row, 4));
    for (let k = 0; k < n; k++) {
      const y0 = 2 + k * 5 + (row === 2 ? 2 : 0), col = tnCranePick(C.rust, k + row * 4, 9);
      v.box(1, y0, z0, 41, y0 + 4, z0 + 1, col); v.box(1, y0 + 1, z0 + 1, 41, y0 + 3, z0 + 2, C.rust[1]); v.box(1, y0, z0 + 2, 41, y0 + 4, z0 + 3, col);
      v.box(0, y0, z0, 1, y0 + 4, z0 + 3, 0x6a3a20); v.box(41, y0, z0, 42, y0 + 4, z0 + 3, 0x6a3a20);
    }
  }
  return prHazard(v.snow(0.15, 31), 2);
});
// Pipe stack: big concrete pipes, three below and two on top, timber chocks, dark bores with snow inside. 38 x 30 x 18
def('tn_crane_pipes', { N: 32, col: 0, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(38, 30, 18), R = 5.6;
  const pipe = (cy, cz, k) => // ends lemon-ringed so the stack reads from above
    { for (let x = 1; x < 37; x++) for (let y = 0; y < 30; y++) for (let z = 0; z < 18; z++) {
    const d = Math.hypot(y + 0.5 - cy, z + 0.5 - cz); if (d > R) continue;
    const end = x < 2 || x > 34;
    if (end && d < R - 1.6) { if (d < R - 1.6 && z + 0.5 < cz - 2.2) v.set(x, y, z, C.snowB, 3); continue; }
    v.set(x, y, z, end ? C.conc[2] : (x % 9 === 0 ? C.concD : tnCranePick(C.conc, k, 6)));
  } };
  pipe(6.5, R + 1, 0); pipe(15, R + 1, 1); pipe(23.5, R + 1, 2); pipe(10.7, 2 * R + 3, 3); pipe(19.3, 2 * R + 3, 4);
  for (const x of [6, 30]) v.box(x, 0, 0, x + 3, 30, 1, C.timbD);
  return prHazard(v.snow(0.12, 33), 1);
});
// Board stack: sawn boards in layers with spacers, ink straps, a lemon tag. 26 x 16 x 11
def('tn_crane_boards', { N: 32, col: 0, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(26, 16, 11);
  for (let z = 0; z < 9; z++) {
    if (z % 3 === 2) { for (const x of [2, 12, 22]) v.box(x, 0, z, x + 2, 16, z + 1, C.timbD); continue; }
    for (let y = 0; y < 16; y++) v.box(0, y, z, 26, y + 1, z + 1, (x) => (y % 4 === 3) ? C.timbD : x === 0 || x === 25 ? 0xe8c890 : tnCranePick(C.timb, (y >> 2) + z * 5, 8));
  }
  for (const x of [6, 19]) { v.box(x, 0, 0, x + 1, 1, 9, C.ink); v.box(x, 15, 0, x + 1, 16, 9, C.ink); v.box(x, 0, 8, x + 1, 16, 9, C.ink); }
  v.box(0, 6, 3, 1, 10, 6, C.lemon);
  return prHazard(v.snow(0.35, 67), 1);
});
// Concrete mixer truck, nose toward +x: ink chassis on six wheels, a lemon cab with a lit glass band and headlamps, the
// drum tilted up toward the back with a tangerine and white spiral, the chute and water tank at the back. 56 x 22 x 26
function vTnCraneMixer() {
  const C = TN_CRANE_C, v = new Vox(56, 22, 26), cy = 11;
  v.box(2, 4, 3, 54, 18, 6, C.ink);
  for (const x of [8, 18, 44]) for (const y of [2, 17]) { v.box(x - 3, y, 0, x + 4, y + 3, 6, 0x2a2a32); v.box(x - 1, y + (y < 5 ? 0 : 2), 2, x + 2, y + (y < 5 ? 1 : 3), 4, C.steelL); }
  // cab
  v.box(42, 3, 6, 55, 19, 18, (x, y, z) => {
    if (z > 12 && z < 17 && (x === 54 || y === 3 || y === 18)) return (x + y) % 6 === 0 ? C.ink : C.glass;
    if (z === 8 && x === 54 && (y < 7 || y > 15)) return 0xfff6d8;
    if (z < 9) return (((x + y) >> 1) & 1) && z < 8 && (y === 3 || y === 18) ? C.ink : C.lemonD;
    return C.lemon;
  });
  v.paint((x, y, z, c) => { if (c === 0xfff6d8) v.f[v.i(x, y, z)] = 2; });
  tnCraneCap(v, 42, 3, 55, 19, 18, 2);
  v.box(50, 6, 20, 52, 16, 21, 0xff8a3c, 2); // amber beacon bar
  // drum: an ellipsoid along a line tilted up toward the back
  for (let x = 6; x < 41; x++) {
    const t = (x - 6) / 35, cz = lerp(17, 13, t), r = 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.55) / 0.62, 2)));
    for (let y = 0; y < 22; y++) for (let z = 6; z < 26; z++) {
      const d = Math.hypot(y + 0.5 - cy, z + 0.5 - cz); if (d > r) continue;
      const an = Math.atan2(z + 0.5 - cz, y + 0.5 - cy), sp = ((x * 0.35 + an * 1.6) / Math.PI * 2 + 40) % 2;
      v.set(x, y, z, sp < 0.62 ? C.tang : sp < 0.7 ? C.tangD : C.white);
    }
  }
  for (let x = 12; x < 34; x++) if (hashf(x >> 1, 3, 1) < 0.7) v.set(x, cy, Math.round(lerp(17, 13, (x - 6) / 35) + 7.4 * Math.sqrt(Math.max(0, 1 - Math.pow(((x - 6) / 35 - 0.55) / 0.62, 2)))) + 1, C.snow, 3);
  // back: chute, ladder, water tank
  v.box(0, 8, 9, 6, 14, 11, C.steel[2]); v.box(0, 9, 11, 2, 13, 13, C.steel[0]);
  v.box(36, 4, 6, 41, 8, 12, C.steelL); v.box(36, 14, 6, 41, 18, 12, C.white);
  return prHazard(v, 4);
}
def('tn_crane_mixer', { N: 48, col: 0, outline: 'soft', night: true }, () => vTnCraneMixer());
// Site cabins, two high: corrugated teal cabin below, violet one on top set back, lit windows (per window), a lemon
// stair up the front to the upper door, thick snow roofs. Front -y. 42 x 20 x 30
function vTnCraneCabin(n) {
  const C = TN_CRANE_C, v = new Vox(42, 20, 30);
  const cab = (x0, y0, z0, L, D, wall, wallD, seed) => {
    v.box(x0, y0, z0, x0 + L, y0 + D, z0 + 12, (x, y, z) => {
      const ex = x === x0 || x === x0 + L - 1, ey = y === y0 || y === y0 + D - 1;
      if (z === z0) return C.ink;
      if (!ex && !ey) return wallD;
      const u = ex ? y - y0 : x - x0, p = u % 9;
      if (z > z0 + 3 && z < z0 + 9 && p > 2 && p < 8) return hashf((u / 9) | 0, z0 + (ex ? 50 : 0) + (y === y0 ? 0 : 9), seed) < (n ? 0.7 : 0.1) ? (z > z0 + 6 ? C.glowD : C.glow) : C.glass;
      return u % 2 ? wall : wallD;
    });
    tnCraneCap(v, x0, y0, x0 + L, y0 + D, z0 + 12, 2);
  };
  cab(1, 4, 0, 40, 15, C.teal, C.tealD, 3);
  cab(8, 5, 13, 33, 14, C.violet, C.violetD, 5);
  v.paint((x, y, z, c) => { if (c === C.glow || c === C.glowD) v.f[v.i(x, y, z)] = 2; });
  // stair up the front: treads rising toward x 8, a lemon handrail
  for (let k = 0; k < 7; k++) { const x = 30 - k * 3, z = 1 + k * 2; v.box(x - 3, 1, z, x, 4, z + 1, C.steel[2]); v.set(x - 1, 0, z + 6, C.lemon); v.set(x - 2, 0, z + 6, C.lemon); v.set(x - 3, 0, z + 5, C.lemon); }
  v.box(2, 1, 13, 9, 5, 14, C.steel[2]);
  return prHazard(v, 1);
}
def('tn_crane_cabin', { N: 48, col: 14, outline: 'soft', night: true }, (n) => vTnCraneCabin(n));
// Work flood mast: a generator box (tangerine and ink), a steel pole with lemon bands, a bar of four lamps at the top
// (white, lit). 14 x 12 x 60
def('tn_crane_flood', { N: 16, col: 4, outline: 'soft', night: true }, () => {
  const C = TN_CRANE_C, v = new Vox(14, 12, 60);
  v.box(1, 2, 0, 13, 10, 7, (x, y, z) => z === 6 ? C.lemonD : (z < 3 ? tnCraneHaz(x + y, z) : (x % 3 === 0 ? C.tangD : C.tang)));
  tnCraneCap(v, 1, 2, 13, 10, 7, 1);
  v.box(6, 5, 7, 8, 7, 54, (x, y, z) => (z % 10 < 2 ? C.lemon : C.steel[2]));
  v.box(1, 4, 54, 13, 8, 55, C.ink);
  for (const x of [1, 4, 8, 11]) { v.box(x, 3, 55, x + 2, 8, 59, C.ink); v.box(x, 3, 56, x + 2, 4, 58, 0xf4f8ff, 2); v.box(x, 4, 55, x + 2, 7, 56, 0xf4f8ff, 2); }
  return v;
});
// Site hoarding: plywood panels painted deep teal with a lemon band, our crane-hook mark in white on every other panel,
// a tangerine and ink foot, posts and braces at the back, snow on the top. 24 x 5 x 16
function vTnCraneHoard(mark) {
  const C = TN_CRANE_C, v = new Vox(24, 5, 16);
  v.box(0, 3, 0, 24, 4, 15, (x, y, z) => {
    if (z < 2) return tnCraneHaz(x, z);
    if (z === 9 || z === 10) return C.lemon;
    if (x === 0 || x === 12) return C.tealD;
    // the mark: a hook (a J) under a short jib bar
    if (mark) { const dx = x - 17, dz = z - 6;
      if ((z === 13 && x >= 13 && x <= 21) || (x === 17 && z >= 6 && z <= 12)) return C.white;
      if (dz <= 0 && dz >= -3 && Math.abs(Math.hypot(dx + 2, dz) - 2) < 0.7 && !(dx < -2)) return C.white; }
    return x % 4 === 0 ? C.tealD : C.teal;
  });
  for (const x of [1, 12, 22]) { v.box(x, 0, 0, x + 1, 3, 1, C.timbD); v.line(x, 0, 0, x, 3, 10, C.timbD); }
  for (let x = 0; x < 24; x++) { v.set(x, 3, 15, C.snow, 3); if (hashf(x, 3, 4) < 0.5) v.set(x, 4, 0, C.snowB, 3); }
  return v;
}
def('tn_crane_hoard', { N: 32, col: 0, outline: 'soft' }, () => vTnCraneHoard(false));
def('tn_crane_hoardm', { N: 32, col: 0, outline: 'soft' }, () => vTnCraneHoard(true));
// Gate beam piece: a box girder in tangerine and ink diagonal stripes with lemon lamps under it. 12 x 6 x 6, hung
def('tn_crane_gate', { N: 32, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(12, 6, 6);
  v.box(0, 0, 1, 12, 6, 5, (x, y, z) => (((x + z) >> 1) & 1 ? C.tang : C.ink));
  v.box(0, 0, 5, 12, 6, 6, C.snow, 3);
  v.box(5, 2, 0, 7, 4, 1, 0xffd27a, 2);
  return v;
});
// Sheet-pile wall: the foundation pit's wall, steel piles in a pan profile (each pan its own tone), a timber waler along
// the top, a tangerine and ink foot. 24 x 7 x 14
def('tn_crane_wall', { N: 32, col: 0, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(24, 7, 14);
  for (let x = 0; x < 24; x++) {
    const p = x % 8, d = p < 3 ? 1 : p < 4 ? 2 : p < 7 ? 4 : 3, col = tnCranePick(C.steel, (x >> 3) * 3 + 1, 13);
    v.box(x, d, 0, x + 1, d + 2, 12, (xx, y, z) => z < 2 ? tnCraneHaz(x, z) : (z > 9 && hashf(x, z, 2) < 0.2 ? C.rust[0] : col));
  }
  v.box(0, 0, 10, 24, 7, 12, (x, y, z) => (y === 0 || y === 6) ? C.timbD : tnCranePick(C.timb, x >> 2, 14));
  tnCraneCap(v, 0, 0, 24, 7, 12, 2);
  return v;
});
// The new tower going up: four storeys of concrete slabs on columns (dark inside, a few work lamps lit), a tangerine
// edge net round the open floors, a lemon climbing formwork round the core on top with rust starter bars, a material
// hoist up one end. Snow along every slab edge. 72 x 56 x 70
function vTnCraneTower(n) {
  const C = TN_CRANE_C, L = 72, D = 56, v = new Vox(L, D, 70), F = [0, 13, 26, 39, 52];
  for (const z of F) v.box(1, 1, z, L - 1, D - 1, z + 2, (x, y, zz) => zz === z + 1 && (x < 3 || y < 3 || x > L - 4 || y > D - 4) ? C.snow : tnCranePick(C.conc, (x >> 3) + (y >> 3) * 9, z));
  for (let x = 2; x < L - 2; x += 14) for (let y = 2; y < D - 2; y += 13) v.box(x, y, 2, x + 2, y + 2, 52, (xx, yy, z) => (z % 13 === 2 ? C.concD : C.conc[0]));
  // a dark interior wall on each floor, with work lamps on some
  for (let f = 0; f < 4; f++) v.box(20, 20, F[f] + 2, 52, 36, F[f] + 13, (x, y, z) => {
    const e = x === 20 || x === 51 || y === 20 || y === 35;
    if (!e) return 0x2a2a36;
    return z === F[f] + 8 && (x + y) % 9 === f && n ? C.glow : C.concD;
  });
  v.paint((x, y, z, c) => { if (c === C.glow) v.f[v.i(x, y, z)] = 2; });
  // edge nets on the open floors
  for (let f = 1; f < 5; f++) for (let x = 1; x < L - 1; x++) for (let y = 1; y < D - 1; y++) {
    if (x > 1 && y > 1 && x < L - 2 && y < D - 2) continue;
    for (let z = F[f] + 2; z < F[f] + 6; z++) if ((x + y + z) % 2 === 0 || z === F[f] + 5) v.set(x, y, z, z === F[f] + 5 ? C.tang : C.tangD);
  }
  // core formwork on top: lemon panels round a core, starter bars
  v.box(24, 18, 54, 48, 38, 66, (x, y, z) => ((x === 24 || x === 47 || y === 18 || y === 37) ? ((x + y) % 6 === 0 ? C.ink : C.lemon) : 0x3a3a46));
  v.box(23, 17, 66, 49, 39, 67, C.ink);
  for (let x = 4; x < L - 4; x += 6) for (let y = 4; y < D - 4; y += 6) if (x < 22 || x > 50 || y < 16 || y > 40) v.box(x, y, 54, x + 1, y + 1, 57, C.rust[(x + y) % 3]);
  // hoist up the +x end
  v.box(L - 1, 22, 0, L, 34, 69, (x, y, z) => (y === 22 || y === 33 || z % 8 === 0 ? C.tang : null));
  v.box(L - 1, 24, 30, L, 32, 38, C.lemon);
  return v;
}
def('tn_crane_tower', { N: 48, col: 30, outline: 'soft', night: true }, (n) => vTnCraneTower(n));

// Skip: a steel waste skip, tangerine with ink chevrons on its sloped ends, full of broken boards and rubble under
// snow. Solid. 30 x 16 x 11
def('tn_crane_skip', { N: 32, col: 0, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(30, 16, 11);
  for (let z = 0; z < 10; z++) {
    const ins = Math.round((9 - z) * 0.45), x0 = ins, x1 = 30 - ins;
    for (let x = x0; x < x1; x++) for (let y = 0; y < 16; y++) {
      const shell = x === x0 || x === x1 - 1 || y === 0 || y === 15 || z === 0;
      if (!shell) continue;
      const end = x === x0 || x === x1 - 1;
      v.set(x, y, z, end ? ((((y + z) >> 1) & 1) ? C.tang : C.ink) : z === 9 ? C.tangD : (x % 6 === 0 ? C.tangD : C.tang));
    }
  }
  for (const x of [8, 21]) for (const y of [0, 15]) v.box(x, y, 3, x + 2, y + 1, 6, C.ink); // lifting lugs
  const r = mulberry32(57);
  for (let k = 0; k < 16; k++) { const x = 3 + ((r() * 23) | 0), y = 2 + ((r() * 11) | 0), z = 6 + ((r() * 3) | 0);
    if (k % 3) v.box(x, y, z, x + 2 + ((r() * 5) | 0), y + 1, z + 1, tnCranePick(C.timb, k, 3)); else v.box(x, y, z, x + 2, y + 2, z + 2, C.conc[k % 3]); }
  for (let x = 1; x < 29; x++) for (let y = 1; y < 15; y++) if (hashf(x >> 1, y >> 1, 59) < 0.45) v.set(x, y, 9, C.snow, 3);
  return v;
});
// Rebar cage lying on the slab: rust bars along it, stirrups round them every 4, a lemon tag. Low, ride over. 32 x 10 x 5
def('tn_crane_rebar', { N: 32, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(32, 10, 5);
  for (const [y, z] of [[1, 0], [8, 0], [1, 4], [8, 4], [4, 4], [5, 0]]) v.box(0, y, z, 32, y + 1, z + 1, C.rust[(y + z) % 3]);
  for (let x = 1; x < 32; x += 4) { v.box(x, 1, 0, x + 1, 9, 1, C.rust[1]); v.box(x, 1, 4, x + 1, 9, 5, C.rust[1]); v.box(x, 1, 0, x + 1, 2, 5, C.rust[2]); v.box(x, 8, 0, x + 1, 9, 5, C.rust[2]); }
  v.box(14, 0, 3, 16, 1, 5, C.lemon);
  return v.snow(0.25, 61);
});
// Barrier block: a water-filled site barrier, tangerine and white halves, a ribbed top. Solid. 14 x 6 x 8
def('tn_crane_jersey', { N: 32, col: 0, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(14, 6, 8);
  for (let z = 0; z < 8; z++) { const ins = z > 4 ? 1 : 0; v.box(0, ins, z, 14, 6 - ins, z + 1, (x) => z === 7 && x % 3 === 0 ? C.ink : (x < 7 ? C.tang : C.white)); }
  return v.snow(0.3, 63);
});
// Pallet of cement bags: grey sacks stacked in a bond on a timber pallet, wrapped, snow on top. Solid. 16 x 14 x 9
def('tn_crane_bags', { N: 32, col: 0, outline: 'soft' }, () => {
  const C = TN_CRANE_C, v = new Vox(16, 14, 9);
  v.box(0, 0, 0, 16, 14, 2, (x, y, z) => z === 1 && x % 4 !== 0 ? tnCranePick(C.timb, x >> 2, 6) : C.timbD);
  for (let L = 0; L < 3; L++) for (let k = 0; k < 4; k++) {
    const z = 2 + L * 2, along = (L & 1) === 0;
    if (along) v.box(0, k * 3 + 1, z, 16, k * 3 + 3, z + 2, (x) => (x % 8 === 0 ? 0x8a8c98 : [0xc8c8d0, 0xbcbcc6, 0xd2d2da][(k + L) % 3]));
    else v.box(k * 4, 0, z, k * 4 + 3, 14, z + 2, (x, y) => (y % 7 === 0 ? 0x8a8c98 : [0xc8c8d0, 0xbcbcc6, 0xd2d2da][(k + L + 1) % 3]));
  }
  v.box(0, 0, 4, 16, 14, 5, (x, y) => (x === 0 || y === 0 || x === 15 || y === 13) ? C.cyanD : null);
  return prHazard(v.snow(0.5, 65), 1);
});
// Compact excavator: a lemon house on ink tracks, a lit cab, its boom and dipper reaching up and forward with the
// bucket curled, a counterweight striped at the back. Solid. 44 x 22 x 26
function vTnCraneDigger(n) {
  const C = TN_CRANE_C, v = new Vox(44, 22, 26);
  for (const y0 of [1, 15]) v.box(4, y0, 0, 30, y0 + 6, 5, (x, y, z) => (z === 4 && x % 3 === 0 ? 0x4a4a55 : C.ink));
  v.box(12, 6, 5, 22, 16, 7, C.steel[1]);
  v.box(6, 3, 7, 26, 19, 14, (x, y, z) => (x < 9 ? tnCraneHaz(y, z) : z === 13 ? C.lemonD : C.lemon));
  // cab on the left front, lit glass
  v.box(17, 3, 14, 26, 11, 23, (x, y, z) => ((x === 25 || y === 3 || x === 17) && z > 15 && z < 22 ? (n ? C.glow : C.glass) : C.lemon));
  v.paint((x, y, z, c) => { if (c === C.glow) v.f[v.i(x, y, z)] = 2; });
  tnCraneCap(v, 17, 3, 26, 11, 23, 1);
  // boom: from the house up and out, the dipper down to the bucket
  for (const y of [12, 13, 14]) { v.line(24, y, 12, 34, y, 23, y === 13 ? C.lemonD : C.lemon); v.line(34, y, 23, 41, y, 10, y === 13 ? C.lemonD : C.lemon); }
  v.line(25, 13, 15, 33, 13, 21, C.steelL);
  v.box(38, 10, 3, 44, 17, 10, (x, y, z) => (x === 43 && z < 5 ? C.steelL : C.ink));
  tnCraneCap(v, 6, 11, 16, 19, 14, 2);
  return v;
}
def('tn_crane_digger', { N: 48, col: 0, outline: 'soft', night: true }, (n) => vTnCraneDigger(n));

Object.assign(LIGHT_SRC, {
  tn_crane_flood: { c: '#f4f0ff', dz: 56, sz: 2, a: 0.95 },
  tn_crane_mast: { c: '#ffd27a', dz: TN_CRANE.JZ - 6, sz: 0.7, a: 0.5 },
  tn_crane_cabin: { c: '#ffc070', dz: 10, sz: 0.9, a: 0.6 },
  tn_crane_mixer: { c: '#ffb050', dz: 8, sz: 0.6, a: 0.5 },
});

// ---------- the piece ----------
// rails: [ds, len, lats, hs, items, mat, bays (0 none, 1 scaffold 13, 2 scaffold 17, 3 I-beam)]
// rail items at least ~250 apart: a hop (for a token or a bar) carries you ~0.26 s x speed past it and the next hop needs
// ~0.1 s to clear a bar, so at a course's pace (~550 on the rails) closer items knock the rider off the second
const TN_CRANE_RAILS = [
  // scaffold A: two decks side by side, ride up the board ramps; transfer between them
  [470, 640, [30, 34, 40, 46, 48, 44, 38, 36], [3, 10, 16, 16, 16, 16, 16, 14], 'tok140,bar390,gap590:40', 'gold', 1],
  [560, 560, [100, 104, 110, 116, 114, 106, 100], [3, 11, 16, 16, 16, 16, 13], 'tok160,tok200,bar470', 'gold', 1],
  // the I-beams: two parallel curves on trestles
  [1200, 470, [24, 34, 52, 72, 80, 74, 60], [4, 10, 12, 12, 12, 12, 10], 'tok120,gap380:52', 'metal', 3],
  [1230, 450, [92, 104, 122, 140, 146, 138, 126], [4, 10, 12, 12, 12, 12, 10], 'bar150,tok400', 'metal', 3],
  // scaffold C along the tower: a high deck and a lower one inside it
  [2180, 520, [112, 126, 132, 118, 98, 78, 62], [3, 12, 20, 20, 20, 20, 18], 'tok150,bar420', 'gold', 2],
  [2220, 470, [34, 38, 36, 30, 24, 20], [3, 10, 16, 16, 16, 13], 'gap230:48', 'gold', 1], // starts on the K2w's landing line
];
// the run is straight in ds (a gentle meander from M sways it), so real and script distance are the same
function tnCraneBuild() {
  const T = TN_CRANE, C = TN_CRANE_C, HW = T.HW, objs = [], bots = [], ev = [];
  const O = (m, ds, lat, rot, ex) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, ex || {}));
  const peg = (ds, lat, r, ride) => { O('tn_crane_peg' + r, ds, lat, 0); bots.push({ ds, lat, r, ride: !!ride }); };
  const inWall = (d) => d > T.P0 && d < T.P1 && !(d > T.GAP[0] && d < T.GAP[1]);
  // --- the gates: hoarding ends, a striped beam overhead, floods; at the top and the bottom ---
  for (const gd of [110, 3470]) {
    for (let l = -HW - 6; l <= HW + 6; l += 12) O('tn_crane_gate', gd, l, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 34 });
    for (const sd of [-1, 1]) { O('tn_crane_flood', gd, sd * (HW + 14), 0); }
  }
  // --- hoarding along both edges, the whole room (the mark on every other panel), floods every 300 ---
  for (let d = 0; d < T.LEN; d += 24) for (const sd of [-1, 1]) {
    if ((sd > 0 && d > 2340 && d < 2520) || (sd < 0 && d > 1160 && d < 1340)) continue; // the tower stands right at the edge there
    O(((d / 24) | 0) % 2 ? 'tn_crane_hoardm' : 'tn_crane_hoard', d + 12, sd * (HW + 9), sd > 0 ? Math.PI : 0);
  }
  for (let d = 400; d < T.LEN - 200; d += 300) for (const sd of [-1, 1]) O('tn_crane_flood', d + (sd > 0 ? 150 : 0), sd * (HW + 24), 0);
  // --- the yard at the top: cabins, a mixer, board and pipe stacks along the edges ---
  O('tn_crane_cabin', 220, -(HW - 30), 0); peg(220, -(HW - 30), 14);
  O('tn_crane_cabin', 268, HW + 34, Math.PI);
  O('tn_crane_boards', 170, HW - 24, 0.2); peg(170, HW - 24, 10);
  O('tn_crane_pipes', 300, HW - 30, 0); peg(300, HW - 30, 14);
  // --- the sheet-pile wall down the middle, a gap halfway; crane masts stand in it ---
  const masts = [720, 1480, 2240];
  for (let d = T.P0 + 12; d < T.P1; d += 24) {
    if (!inWall(d) || masts.some(m => Math.abs(d - m) < 16)) continue;
    O('tn_crane_wall', d, T.WALL, 0); peg(d - 6, T.WALL, 8); peg(d + 6, T.WALL, 8);
  }
  // the wall's ends get a flood each
  O('tn_crane_boards', T.P0 - 6, T.WALL, Math.PI / 2); peg(T.P0 - 6, T.WALL, 8);
  for (const k of [0, 1]) { O('tn_crane_boards', T.GAP[k] + (k ? 14 : -14), T.WALL, Math.PI / 2); peg(T.GAP[k] + (k ? 14 : -14), T.WALL, 8); }
  // --- the pit (LOW): mixers, stacks, a box ---
  const solidAt = (m, d, l, rot, pegs) => { O(m, d, l, rot); for (const [a, r] of pegs) peg(d + Math.cos(rot) * a, l + Math.sin(rot) * a, r); };
  solidAt('tn_crane_mixer', 600, -150, -0.12, [[-18, 10], [0, 10], [18, 10]]);
  solidAt('tn_crane_pipes', 1010, -160, 0, [[-8, 12], [8, 12]]);
  solidAt('tn_crane_beams', 1030, -66, 0.08, [[-12, 10], [10, 10]]);
  solidAt('tn_crane_mixer', 1650, -72, Math.PI + 0.15, [[-18, 10], [0, 10], [18, 10]]);
  solidAt('tn_crane_beams', 2450, -154, -0.1, [[-12, 10], [10, 10]]);
  solidAt('tn_crane_boards', 2080, -170, 0.3, [[0, 10]]);
  // the site's clutter, dense on both lines: skips, a digger, cement pallets, barrier rows (solid), rebar cages (low)
  const low = (m, d, l, rot) => O(m, d, l, rot, { low: true });
  for (const [d, l, rot] of [[520, -130, 0.1], [650, -84, 0.3], [1360, -92, -0.2], [1600, -112, 0.1], [2350, -122, 0.15],
    [900, 76, 0.05], [1400, 112, 0.2], [1760, 150, 0.3], [1995, 44, -0.2], [2005, 130, 0.1], [2950, 60, -0.3], [3250, -60, 0.4], [2050, -36 - 60, 0]]) low('tn_crane_rebar', d, l, rot);
  solidAt('tn_crane_skip', 830, -162, 0.05, [[-8, 10], [8, 10]]);
  solidAt('tn_crane_digger', 1300, -148, 0.35, [[-10, 12], [8, 12]]);
  solidAt('tn_crane_bags', 1585, -162, 0.2, [[0, 10]]);
  solidAt('tn_crane_skip', 1880, -58, -0.1, [[-8, 10], [8, 10]]);
  solidAt('tn_crane_bags', 2125, -70, 0.1, [[0, 10]]);
  solidAt('tn_crane_digger', 2540, -64, Math.PI - 0.3, [[-10, 12], [8, 12]]);
  solidAt('tn_crane_skip', 2700, -164, 0.1, [[-8, 10], [8, 10]]);
  for (let d = 905; d < 1000; d += 16) solidAt('tn_crane_jersey', d, -54, 0, [[0, 6]]);
  // the high line's ground between and beside the rails
  solidAt('tn_crane_bags', 700, 72, 0.3, [[0, 10]]);
  solidAt('tn_crane_skip', 820, 160, 0, [[-8, 10], [8, 10]]);
  solidAt('tn_crane_bags', 1050, 158, -0.2, [[0, 10]]);
  for (let d = 1260; d < 1380; d += 16) solidAt('tn_crane_jersey', d, -4, 0, [[0, 6]]);
  solidAt('tn_crane_digger', 1585, 8, 0.15, [[-10, 12], [8, 12]]);
  solidAt('tn_crane_bags', 2030, 122, 0.2, [[0, 10]]); // off the K2w's landing (at a course's pace it comes down ~1970 near lat 25, drifting left)
  solidAt('tn_crane_skip', 2100, 156, 0.1, [[-8, 10], [8, 10]]);
  solidAt('tn_crane_bags', 2625, 150, 0, [[0, 10]]);
  // where the lines rejoin: the site office in the run, a beam stack, cages on the snow
  solidAt('tn_crane_cabin', 2810, -112, 0.1, [[-12, 10], [0, 10], [12, 10]]);
  solidAt('tn_crane_beams', 2800, 128, -0.15, [[-12, 10], [10, 10]]);
  low('tn_crane_rebar', 2840, -30, 0.5); low('tn_crane_rebar', 2830, 70, -0.3);
  // the yard at the bottom: a digger, skips and barrier rows funnelling to the far gate
  solidAt('tn_crane_digger', 3050, -122, 0.5, [[-10, 12], [8, 12]]);
  solidAt('tn_crane_skip', 3410, 104, -0.1, [[-8, 10], [8, 10]]);
  for (const sd of [-1, 1]) for (let d = 3380; d < 3470; d += 16) solidAt('tn_crane_jersey', d, sd * (HW - 26 - (d - 3380) * 0.25), sd * 0.25, [[0, 6]]);
  // formwork box in the pit: a low steel box rail
  ev.push([1960, 'R170@-128,-114,-100,-108^b']);
  ev.push([1150, 'K1@-112'], [2620, 'K1@-110']);
  solidAt('tn_crane_pipes', 880, -96, 0.3, [[-8, 12], [8, 12]]);
  solidAt('tn_crane_boards', 1820, -150, -0.4, [[0, 10]]);
  solidAt('tn_crane_boards', 1840, -80, 0.2, [[0, 10]]);
  // --- the high line (HIGH): scaffold decks and I-beams on the rails ---
  for (const [d0, len, lats, hs, items, mat, bay] of TN_CRANE_RAILS) {
    ev.push([d0, `R${len}@${lats.join(',')}^${hs.join(',')}${mat !== 'metal' ? ':' + mat : ''}~${items}`]);
    const at = (u) => [d0 + u * len, splineAt(lats, u), splineAt(hs, u)];
    if (bay === 1 || bay === 2) {
      const need = bay === 1 ? 15 : 19;
      for (let s = d0 + 12; s < d0 + len - 10; s += 24) {
        const u = (s - d0) / len, [, l, h] = at(u); if (h < need) continue;
        const [, l2] = at(u + 4 / len), [, l1] = at(u - 4 / len), rot = Math.atan2(l2 - l1, 8);
        O(bay === 1 ? 'tn_crane_scaf0' : 'tn_crane_scaf1', s, l, rot); peg(s, l, 10, true);
      }
      // the board ramp up onto the deck: a stack of boards at the foot of the rail
      // (not solid: the rail climbs over it, and a peg here would push the bots off the rail's line)
      O('tn_crane_boards', d0 + 14, lats[0], Math.atan2(lats[1] - lats[0], len / (lats.length - 1)), { low: true });
    }
    if (bay === 3) {
      for (let s = d0 + 10; s < d0 + len - 6; s += 18) {
        const u = (s - d0) / len, [, l, h] = at(u); if (h < 6) continue;
        const [, l2] = at(u + 4 / len), [, l1] = at(u - 4 / len), rot = Math.atan2(l2 - l1, 8);
        O('tn_crane_ibeam', s, l, rot, { fl: OB_NOCOL, oz0: Math.max(0, h - 5) });
      }
      for (let s = d0 + 60; s < d0 + len - 20; s += 75) { const [, l] = at((s - d0) / len); O('tn_crane_trestle', s, l, 0); peg(s, l, 6, true); }
    }
  }
  // the board kicker over a beam stack: stacks of boards either side of it
  ev.push([1860, 'K2w@84']);
  for (const l of [40, 128]) { O('tn_crane_boards', 1846, l, Math.PI / 2); peg(1846, l, 10); }
  solidAt('tn_crane_beams', 1945, 84, 0, [[-12, 10], [10, 10]]);
  // --- the cranes ---
  masts.forEach((d, k) => ev.push([d, `Ptncranehook@${T.WALL}:${k}`]));
  ev.push([2960, `Ptncranehook@${HW + 34}:3`], [2880, 'K1@0']);
  // --- the new tower at the right edge, a second one going up on the left; the city behind ---
  O('tn_crane_tower', 2430, HW + 34, Math.PI / 2); peg(2410, HW + 6, 14); peg(2450, HW + 6, 14);
  O('tn_crane_tower', 1250, -(HW + 36), -Math.PI / 2); peg(1230, -(HW + 6), 14); peg(1270, -(HW + 6), 14);
  for (const sd of [-1, 1]) for (let d = 30; d < T.LEN; d += 26) {
    const l = sd * (HW + (Math.abs(d - (sd > 0 ? 2430 : 1250)) < 60 ? 110 : 84));
    O('tn_round_apt' + ((hashf(d, sd, 71) * 6) | 0), d, l, 0);
  }
  // --- the yard at the bottom: mixers, cabins, stacks ---
  solidAt('tn_crane_mixer', 3120, 120, 0.25, [[-18, 10], [0, 10], [18, 10]]);
  solidAt('tn_crane_pipes', 3200, -130, 0, [[-8, 12], [8, 12]]);
  O('tn_crane_cabin', 3330, -(HW + 30), 0); O('tn_crane_cabin', 3380, HW + 30, Math.PI);
  solidAt('tn_crane_beams', 3300, 40, -0.2, [[-12, 10], [10, 10]]);
  ev.push([3160, 'R240@-60,-40,-14,10,20^3,9,9,9,6:gold~tok120']);
  // the first scaffold (from the top): chevrons at the split
  ev.unshift([0, 'g0.3'], [120, 'M3:1800'], [330, `Pchev@-104:-1 Pchev@80:1`], [430, 'D16@-260,-52'], [3300, 'M0']);
  // --- ground paint ---
  const sweeps = masts.map((d, k) => ({ d, l0: T.WALL + TN_CRANE_HOOKS[k].tl - T.LC * Math.sin(T.TH) - 14, l1: T.WALL + TN_CRANE_HOOKS[k].tl + T.LC * Math.sin(T.TH) + 14 }))
    .concat([{ d: 2960, l0: HW + 34 + TN_CRANE_HOOKS[3].tl - T.LC * Math.sin(T.TH) - 14, l1: HW + 34 + TN_CRANE_HOOKS[3].tl + T.LC * Math.sin(T.TH) + 14 }]);
  const paint = (d, lat, cs) => {
    let r = cs[0], g = cs[1], b = cs[2];
    const pit = d > T.P0 && d < T.P1 + 40 && lat < T.WALL - 6 && lat > -HW - 6;
    if (pit) {
      // the slab: concrete showing through the snow in crisp patches, rebar mesh where it is bare, a shadow under the wall
      const n = vnoise(d * 0.03, lat * 0.03, 401), bare = n > 0.5 ? 0.85 : 0;
      if (bare) {
        const mesh = (((d + 400) % 9) < 1.1 || ((lat + 400) % 9) < 1.1);
        const k = hashf(Math.floor(d / 24), Math.floor(lat / 24), 402), c = mesh ? [150, 92, 60] : k < 0.5 ? [176, 178, 192] : [164, 166, 182];
        r += (c[0] - r) * bare; g += (c[1] - g) * bare; b += (c[2] - b) * bare;
      }
      if (lat > T.WALL - 30) { const k = 1 - (lat - (T.WALL - 30)) / 24 * 0.25; r *= k; g *= k; b *= k * 1.03; }
    }
    // tyre ruts in the high lane and the yards
    if (!pit && [[60, 70], [140, 150]].some(([a, c]) => Math.abs(lat - a) < 2.4 || Math.abs(lat - c) < 2.4)) { r *= 0.9; g *= 0.9; b *= 0.94; }
    // the sweep bands: a tangerine hatched band under each swinging load
    for (const q of sweeps) {
      const dd = Math.abs(d - q.d); if (dd > 24 || lat < q.l0 || lat > q.l1) continue;
      const rim = dd > 19 || lat < q.l0 + 4 || lat > q.l1 - 4;
      const hatch = ((Math.floor((d + lat) / 5)) & 1) === 0;
      const c = rim ? (hatch ? [255, 122, 26] : [27, 27, 32]) : [255, 160, 90], a = rim ? 0.9 : 0.22;
      r += (c[0] - r) * a; g += (c[1] - g) * a; b += (c[2] - b) * a;
    }
    cs[0] = r; cs[1] = g; cs[2] = b;
  };
  const room = {
    col: '#d6d4e6', tint: 0.35, offTint: 0.35, amb: '#4e4a8e', clear: true, objs, paint, botSolids: bots,
    light: ['#ffb070', '#e8f0ff'], lightLats: [-0.62, 0.45], lightStep: 300, lightA: 0.4,
  };
  return { room, ev };
}

townPiece({
  id: 'crane', name: 'Crane Works', rule: 'mover', len: TN_CRANE.LEN, w: 2 * TN_CRANE.HW, tod: 'night',
  what: 'A building site at night: drop into the foundation pit and time the beam loads the tower cranes swing across it, or ride the high line over them on scaffold decks and I-beam rails and launch off the board ramp.',
  build: tnCraneBuild,
});
