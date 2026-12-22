// ==== 48_town_refinery.js ====
// Refinery Shore Finish (town piece `refinery`, rule: jib). The last room of Ice Coast: a tank farm on a rocky point,
// then the shore and the sea ice, with the finish line right after it. Idea board: project files city/ideas_coast.png,
// tiles 8 and 2 (a refinery yard of round tanks on the shore, rigs out in open water). Every model, layout and colour
// here is Powderline's own. Dusk, sodium yard lamps, and the flare stack throwing orange light over the middle.
//
// Layout as the player meets it (real ds from the door; two gentle bends, at 1840 and 2720):
//   0-200     the gate: rock outcrops on the point, a pipe bridge over the run on lattice towers, pump houses
//   230-700   tank 1 (big) in the middle: the left pipeline is ridden straight on at z 4 and curves round its flank;
//             right of it a K1 throws you onto the tall rack (z 16) that sweeps out past tank 2 and the sphere
//   960-1360  the snake: one low pipe slaloms between tanks 3 (left) and 4 (right)
//   1300-1620 a second tall rack off a K1 on the left, past tank 5; the flare stack stands in the middle with a low
//             pipe curving round it; checkpoint
//   1980-2700 the dense yard: a sphere, tanks 6-9, a long low pipe hugging tank 7's right side, a tall rack off a K1
//             down its left, pumps and valve skids in the lanes
//   2620-3600 the shore: a second pipe bridge, the export line (a low pipe) down past the rocks as the run bends left onto
//             the sea ice (frozen floes, marker buoys to weave). Three of our jack-up rigs stand frozen in:
//             one at each edge and one ON the run, its deck overhead, three legs to thread. The finale is a choice of
//             three tricks off the jetty: the jetty pipeline on the right, the timber jetty and its K2 in the middle, or
//             the long low pipe curving round the left rig's legs. Then the finish.
//
// Play rule (jib): the tanks are solid round islands (invisible peg rings, bots told of them); the pipes are the line.
// Low pipes start at z 4 (ride straight on) and curve round the tanks; tall racks are only reached off a kicker. Strip
// the art and it is still a slalom of round walls with curved grinds wrapped round them, low lines and high lines.
//
// Models (all new, 1 voxel = 1 unit):
//   tn_refinery_tank_<L|M|S><a|b|c>  storage tanks, three sizes in three colourways: plated shells, a painted band with
//                       the tank's number, a spiral stair, a snow-capped cone roof with a handrail and a lamp
//   tn_refinery_sphere   a gas sphere on eight legs; tn_refinery_pipe the pipe piece (lemon top: rideable) with two
//                       side pipes; tn_refinery_bent<h> rack bents; tn_refinery_cap pipe end flange; tn_refinery_drift
//   tn_refinery_flare0, _flare1      the flare stack (two pieces stacked with oz0) and its flame
//   tn_refinery_pumphouse, _pump, _valves, _drums, _tower, _pipebridge, _walk (jetty boards), _pile, _buoy
//   tn_refinery_rigleg, _riglegtop, _rigdeck, _rigderrick   a jack-up rig in pieces, stacked with oz0
//   tn_refinery_peg<r>   invisible colliders
// Surprising: (1) the pipes are drawn by this file, not the engine: the script's rails carry mat 'refpipe', cliffPrep
// turns their bar off, and the room's objs function lays pipe pieces and bents along the baked rails. (2) cliffPrep
// also appends the solids to C.F.botSolid (as 48_town_hulls.js does). (3) Events are written in real ds and converted
// for the two bends (as 48_town_apron.js does). (4) The yard lamps reuse tn_hulls_lamp.

const TN_REF_HW = 180;
// bends (real ds, token); their real length is what the course walk lays (whole STEP samples)
const TN_REF_TURNS = [[1840, 'r9:900'], [2680, 'l12:900']].map(([d, t]) => { const m = t.match(/(\d+):(\d+)/); return [d, t, Math.max(1, Math.round(+m[1] * Math.PI / 180 * +m[2] / STEP)) * STEP]; });
const TN_REF_REAL = 3600;
function tnRefEv(list) {
  for (const [d] of list) for (const [t0, , L] of TN_REF_TURNS) if (d > t0 && d < t0 + L) throw new Error('refinery: an event at ' + d + ' falls inside a bend');
  const all = list.concat(TN_REF_TURNS.map(([d, t]) => [d, t])).sort((a, b) => a[0] - b[0]);
  return all.map(([d, t]) => [Math.round((d - TN_REF_TURNS.filter(q => q[0] < d).reduce((a, q) => a + q[2], 0)) / STEP) * STEP, t]);
}
const tnRefPick = (a, n, seed) => a[(hashf(n, seed, 3) * a.length) | 0];

// ---------- palette ----------
const TN_REF_CW = {
  a: { shell: [0xe8e2d4, 0xdcd6c8, 0xf0ebe0], band: [0xe8507a, 0xd8466e], seam: 0xb8b0a4 },
  b: { shell: [0xc8ccd8, 0xbcc0ce, 0xd4d8e2], band: [0x7a5ad8, 0x6c4cc8], seam: 0x9a9eae },
  c: { shell: [0xc8b08a, 0xbca37e, 0xd4bc96], band: [0x3a4a6a, 0x324260], seam: 0x9a8668 },
};
const TN_REF_STEEL = [0x56627a, 0x4a5466, 0x626e86], TN_REF_RIG = [0xc8503a, 0xb84634, 0xd45c44];
const TN_REF_DIG = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'],
  4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'] };
const tnRefHaz = (a, b) => ((a >> 1) + b) & 1 ? TN.tang : TN.ink;
const tnRefSnow = (x, y, z) => hashf(x >> 1, y >> 1, z + 5) < 0.3 ? TN.snowB : TN.snow;

// ---------- storage tanks ----------
// R radius, H shell height. Shell plates 6 high and 14 round, a band with the number on both x ends, a hazard band at the
// foot, a spiral stair (steel treads, tangerine handrail) once round, a snow cone roof with a handrail by the stair head
function tnRefTank(R, H, cw, num, seed) {
  const CW = TN_REF_CW[cw], S = 2 * R + 8, c = S / 2, v = new Vox(S, S, H + 9), rust = TN.rust;
  const bz0 = Math.round(H * 0.5), bz1 = bz0 + 12, old = cw === 'c';
  for (let z = 0; z < H; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy);
    if (d > R || d < R - 1.8) continue;
    const a = Math.atan2(dy, dx), u = Math.round((a + Math.PI) * R), st = Math.floor(z / 6), pu = u + st * 7, pl = Math.floor(pu / 14);
    let col;
    if (z < 3) col = tnRefHaz(u, z);
    else if (z % 6 === 5 || pu % 14 === 0) col = CW.seam;
    else if (z >= bz0 && z < bz1) {
      col = z === bz0 || z === bz1 - 1 ? TN.ink : CW.band[pl & 1];
      // the number in a cream panel, on both x ends (the faces the camera sees most)
      for (const a0 of [0, Math.PI]) {
        let da = a - a0; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        const du = da * R, gz = bz1 - 2 - z;
        if (Math.abs(du) < 5 && gz >= -1 && gz <= 10) col = 0xf4f0e6;
        if (Math.abs(du) < 3 && gz >= 0 && gz < 10) { const g = TN_REF_DIG[num][gz >> 1][Math.floor((du + 3) / 2)]; if (g === '1') col = TN.ink; }
      }
    } else {
      const rs = vnoise(u * 0.09, z * 0.12, seed) + (old ? 0.12 : 0) - (z > H - 4 ? 0.2 : 0);
      col = rs > 0.72 ? rust[(pl + st) % 3] : tnRefPick(CW.shell, pl * 5 + st * 11, seed);
      // rust streaks running down from the seams under the roof
      if ((pu % 14 === 1 || pu % 14 === 7) && z > H - 10 - hashf(pl, st, seed) * 12 && hashf(pl, 3, seed) < (old ? 0.7 : 0.35)) col = rust[2];
    }
    v.set(x, y, z, col);
  }
  // the roof: a shallow cone under snow, a steel lip, a shaded rim
  const RH = Math.min(7, Math.round(R / 5));
  for (let z = H; z <= H + RH; z++) {
    const rr = R - (z - H) * (R - 4) / RH;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const d = Math.hypot(x + 0.5 - c, y + 0.5 - c); if (d > rr) continue;
      if (z === H && d > R - 1) { v.set(x, y, z, TN.ink); continue; }
      const top = d > rr - 2.2 || z === H + RH;
      v.set(x, y, z, top ? (d > R - 2.5 ? TN.snowB : tnRefSnow(x, y, z)) : 0xdde8f6, 3);
    }
  }
  // spiral stair: one turn from the foot to the roof, starting on the -y side
  const a0 = -Math.PI * 0.55, turn = TAU * 0.92, N = Math.round(turn * (R + 2) * 1.6);
  for (let k = 0; k <= N; k++) {
    const t = k / N, a = a0 + turn * t, z = Math.round(3 + t * (H - 3)), ca = Math.cos(a), sa = Math.sin(a);
    for (let rr = R + 0.4; rr <= R + 3.2; rr += 0.7) {
      const x = c + ca * rr, y = c + sa * rr;
      v.set(x, y, z, (k >> 1) & 1 ? 0x8d8a98 : 0x6e6a7a);
      v.set(x, y, z - 1, 0x3e4858);
      if (hashf(k >> 2, 1, seed) < 0.4) v.set(x, y, z + 1, TN.snow, 3);
    }
    v.set(c + ca * (R + 3.6), c + sa * (R + 3.6), z + 3, TN.tang);
    if (k % 6 === 0) for (let h = 1; h < 3; h++) v.set(c + ca * (R + 3.6), c + sa * (R + 3.6), z + h, 0x3e4858);
  }
  // the stair head: a landing, a handrail round a third of the roof edge, a lamp on a post
  const ae = a0 + turn;
  for (let k = 0; k < 40; k++) {
    const a = ae - 0.9 + k * 1.8 / 40, x = c + Math.cos(a) * (R - 1), y = c + Math.sin(a) * (R - 1);
    v.set(x, y, H + 3, TN.tang);
    if (k % 5 === 0) { v.set(x, y, H + 1, 0x3e4858); v.set(x, y, H + 2, 0x3e4858); }
  }
  { const x = c + Math.cos(ae) * (R - 4), y = c + Math.sin(ae) * (R - 4), z = H + Math.round(RH * 0.4);
    v.box(Math.round(x), Math.round(y), z, Math.round(x) + 1, Math.round(y) + 1, z + 5, 0x3e4858);
    v.box(Math.round(x) - 1, Math.round(y) - 1, z + 5, Math.round(x) + 2, Math.round(y) + 2, z + 6, TN.glow, 2); }
  // roof vents and a hatch, the gauge pole in the middle
  for (const [ox, oy] of [[-R * 0.4, R * 0.2], [R * 0.25, -R * 0.35]]) { const z = H + Math.round(RH * 0.55); v.box(Math.round(c + ox), Math.round(c + oy), z, Math.round(c + ox) + 3, Math.round(c + oy) + 3, z + 3, 0x4a5466); v.box(Math.round(c + ox), Math.round(c + oy), z + 3, Math.round(c + ox) + 3, Math.round(c + oy) + 3, z + 4, TN.snow, 3); }
  v.box(Math.floor(c) - 1, Math.floor(c) - 1, H + RH, Math.floor(c) + 1, Math.floor(c) + 1, H + RH + 2, TN.ink);
  // nozzles at the foot on both x ends: a stub pipe and a rose handwheel
  for (const sd of [-1, 1]) {
    const x0 = sd > 0 ? Math.round(c + R - 1) : Math.round(c - R - 3);
    v.box(x0, Math.round(c) - 2, 3, x0 + 4, Math.round(c) + 2, 7, 0x8d8a98);
    v.box(x0 + 1, Math.round(c) - 3, 7, x0 + 3, Math.round(c) + 3, 8, TN.rose);
  }
  return v;
}
for (const [k, R, H] of [['L', 34, 36], ['M', 26, 30], ['S', 18, 22]]) for (const cw of ['a', 'b', 'c']) for (let n = 1; n <= 9; n++)
  def(`tn_refinery_tank_${k}${cw}${n}`, { N: 48, col: 0 }, () => tnRefTank(R, H, cw, n, n * 7 + R));

// a gas sphere on eight legs: equator band, a stair up the side, snow on the crown. 46 x 46 x 46
def('tn_refinery_sphere', { N: 48, col: 0 }, () => {
  const S = 46, c = S / 2, R = 18, cz = 26, v = new Vox(S, S, 46);
  for (let k = 0; k < 8; k++) {
    const a = k * TAU / 8, x = Math.round(c + Math.cos(a) * 15.5), y = Math.round(c + Math.sin(a) * 15.5);
    v.box(x - 1, y - 1, 0, x + 1, y + 1, cz, (xx, yy, z) => z < 3 ? tnRefHaz(xx + yy, z) : 0x8d8a98);
    const b = (k + 1) * TAU / 8, x2 = Math.round(c + Math.cos(b) * 15.5), y2 = Math.round(c + Math.sin(b) * 15.5);
    v.line(x, y, 4, x2, y2, 16, 0x6e6a7a); v.line(x2, y2, 4, x, y, 16, 0x6e6a7a);
  }
  v.ell(c, c, cz, R, R, R, (x, y, z) => {
    const dz = z + 0.5 - cz, a = Math.atan2(y + 0.5 - c, x + 0.5 - c), u = Math.round((a + Math.PI) * R / 8);
    if (Math.abs(dz) < 2) return dz < 0 ? 0x6c4cc8 : 0x7a5ad8;
    if (Math.abs(dz) < 3) return TN.ink;
    if (dz > 13) return tnRefSnow(x, y, z);
    return tnRefPick(TN_REF_CW.a.shell, u * 3 + Math.floor((dz + 20) / 6), 41);
  });
  for (let i = 0; i < v.c.length; i++) if (v.f[i] && (v.c[i] === TN.snow || v.c[i] === TN.snowB)) v.f[i] = 3;
  // the stair: a straight flight up the -x side to a platform on the crown
  for (let k = 0; k <= 40; k++) { const z = Math.round(k), x = Math.round(2 + k * 0.42); if (z > 42) break; v.box(x, c - 2, z, x + 1, c + 2, z + 1, (k & 1) ? 0x8d8a98 : 0x6e6a7a); v.set(x, c - 3, z + 3, TN.tang); v.set(x, c + 2, z + 3, TN.tang); }
  v.box(c - 4, c - 4, 43, c + 4, c + 4, 44, 0x6e6a7a); v.box(c - 1, c - 1, 44, c + 1, c + 1, 46, TN.glow, 2);
  return v;
});

// ---------- pipes and racks ----------
// a pipe piece 8 long: the insulated main pipe (its top row lemon: you ride it) and two side pipes. Its top at z 4
def('tn_refinery_pipe', { N: 64, col: 0 }, () => {
  const v = new Vox(8, 16, 5);
  const clad = [0xc8d0dc, 0xb8c0ce, 0xd8dee8];
  for (let x = 0; x < 8; x++) {
    for (let y = 5; y < 11; y++) for (let z = 0; z < 5; z++) {
      const dy = Math.abs(y - 7.5), top = z === 4 || (z === 3 && dy > 1.5);
      if (dy > 2 && (z === 0 || z === 4)) continue;
      if (z === 4 && dy > 1.5) continue;
      const col = top ? (x === 0 ? 0xe8c040 : TN.lemon) : x === 0 ? 0x8d8a98 : z < 2 ? 0x9aa2b0 : clad[(y + z) % 3];
      v.set(x, y, z, col);
    }
    v.box(x, 1, 0, x + 1, 4, 3, x === 0 ? 0x8d8a98 : clad[(x + 1) % 3]); // an insulated line
    v.box(x, 12, 0, x + 1, 15, 2, x === 0 ? 0x6e6a7a : 0x9a97a6); // a bare steam line
    if (x % 4 === 2) v.set(x, 2, 3, TN.snow, 3);
  }
  return v;
});
// a rack bent: two columns on footings and a beam on top, knee braces. top surface at h. 6 x 22 x h
for (let h = 4; h <= 30; h += 2) def('tn_refinery_bent' + h, { N: 64, col: 0 }, () => {
  const v = new Vox(6, 22, h);
  for (const y of [1, 19]) {
    v.box(1, y - 1, 0, 5, y + 3, 2, (x, yy, z) => z === 1 ? 0x9a97a6 : 0x7f7c8c);
    v.box(2, y, 2, 4, y + 2, h - 2, 0x4a5466);
  }
  v.box(1, 0, h - 2, 5, 22, h, (x, y, z) => z === h - 1 ? (y === 0 || y === 21 ? 0x3e4858 : 0x626e86) : 0x3e4858);
  if (h > 8) { v.line(3, 3, h - 6, 3, 6, h - 3, 0x3e4858); v.line(3, 18, h - 6, 3, 15, h - 3, 0x3e4858); }
  return v;
});
// a blind flange at a pipe's end: a dark disc with bolts. 3 x 10 x 8, the pipe's middle at z 2.5
def('tn_refinery_cap', { N: 64, col: 0 }, () => {
  const v = new Vox(3, 10, 8);
  for (let y = 0; y < 10; y++) for (let z = 0; z < 8; z++) { const d = Math.hypot(y - 4.5, z - 3.5); if (d < 4.2) v.box(0, y, z, 2, y + 1, z + 1, d > 3.2 && ((y + z) & 1) ? 0xc8d0dc : 0x3e4858); }
  v.set(2, 4, 4, TN.rose); v.set(2, 5, 4, TN.rose);
  return v;
});
// a snow drift banked against a low pipe's start: you ride up it onto the lemon top. 14 x 16 x 4
def('tn_refinery_drift', { N: 64, col: 0 }, () => {
  const v = new Vox(14, 16, 5);
  for (let x = 0; x < 14; x++) for (let y = 0; y < 16; y++) {
    const w = 7 - x * 0.18, d = Math.abs(y + 0.5 - 8); if (d > w) continue;
    const h = Math.round(4 * (x / 13) * (1 - Math.pow(d / w, 3) * 0.6));
    for (let z = 0; z < h; z++) v.set(x, y, z, z === h - 1 ? tnRefSnow(x, y, 3) : 0xe8eef8, 3);
  }
  return v;
});

// ---------- the flare stack ----------
// lower half: a concrete plinth with the hazard band, a tapering lattice in rose and cream bands round the stack pipe,
// a ladder and a platform halfway. 26 x 26 x 48
function tnRefLattice(v, c, z0, z1, w0, w1, band) {
  const leg = (z) => lerp(w0, w1, (z - z0) / (z1 - z0)) / 2;
  for (let z = z0; z < z1; z++) {
    const h = leg(z), col = band ? (Math.floor(z / 8) & 1 ? TN.rose : 0xf0ece4) : 0x8d8a98;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) v.box(Math.round(c + sx * h - 1), Math.round(c + sy * h - 1), z, Math.round(c + sx * h + 1), Math.round(c + sy * h + 1), z + 1, col);
    if (z % 8 === 0) for (let t = -h; t <= h; t += 0.5) for (const sd of [-1, 1]) { v.set(c + t, c + sd * h, z, 0x6e6a7a); v.set(c + sd * h, c + t, z, 0x6e6a7a); }
  }
  for (let z = z0; z + 8 <= z1; z += 8) { const a = leg(z), b = leg(z + 8);
    for (const sd of [-1, 1]) { v.line(c - a, c + sd * a, z, c + b, c + sd * b, z + 8, 0x6e6a7a); v.line(c + sd * a, c - a, z, c + sd * b, c + b, z + 8, 0x6e6a7a); } }
}
def('tn_refinery_flare0', { N: 48, col: 0 }, () => {
  const S = 26, c = 13, v = new Vox(S, S, 48);
  v.box(0, 0, 0, S, S, 4, (x, y, z) => x === 0 || y === 0 || x === S - 1 || y === S - 1 ? tnRefHaz(x + y, z) : z === 3 ? 0x9a97a6 : 0x7f7c8c);
  for (let x = 1; x < S - 1; x++) for (let y = 1; y < S - 1; y++) if (hashf(x >> 1, y >> 1, 3) < 0.5) v.set(x, y, 4, TN.snow, 3);
  tnRefLattice(v, c, 4, 48, 22, 15, true);
  v.box(c - 2, c - 2, 4, c + 2, c + 2, 48, (x, y, z) => z % 10 === 0 ? 0x3e4858 : TN_REF_STEEL[(x + y) % 3]);
  // the ladder with its cage on the -x face, the platform at 26 with a tangerine handrail
  for (let z = 4; z < 46; z++) { v.set(c - 9, c, z, z % 2 ? 0x3e4858 : 0x8d8a98); if (z % 4 === 0) { v.set(c - 11, c - 1, z, 0x6e6a7a); v.set(c - 11, c + 1, z, 0x6e6a7a); } }
  for (let x = c - 10; x < c + 10; x++) for (let y = c - 10; y < c + 10; y++) { const e = x === c - 10 || x === c + 9 || y === c - 10 || y === c + 9; v.set(x, y, 26, (x + y) & 1 ? 0x6e6a7a : 0x56627a); if (e) v.set(x, y, 29, TN.tang); if (e && (x + y) % 5 === 0) { v.set(x, y, 27, 0x3e4858); v.set(x, y, 28, 0x3e4858); } }
  v.box(c - 10, c - 10, 27, c - 8, c - 8, 28, TN.glow, 2);
  return v;
});
// upper half: the lattice tapering to the tip, the flare tip, and the flame (lit, bent over by the sea wind). 22 x 22 x 46
def('tn_refinery_flare1', { N: 48, col: 0 }, () => {
  const S = 22, c = 11, v = new Vox(S, S, 46);
  tnRefLattice(v, c, 0, 26, 15, 8, true);
  v.box(c - 2, c - 2, 0, c + 2, c + 2, 28, (x, y, z) => z % 10 === 0 ? 0x3e4858 : TN_REF_STEEL[(x + y) % 3]);
  v.box(c - 3, c - 3, 26, c + 3, c + 3, 30, (x, y, z) => z === 29 ? 0x2a2436 : 0x3e4858);
  for (let x = c - 6; x < c + 6; x++) for (let y = c - 6; y < c + 6; y++) { const e = x === c - 6 || x === c + 5 || y === c - 6 || y === c + 5; if (e) { v.set(x, y, 24, 0x56627a); v.set(x, y, 26, TN.tang); } }
  // the flame: a teardrop leaning toward +x, rose outside, tangerine, a lemon core; sparks
  for (let z = 30; z < 46; z++) {
    const t = (z - 30) / 15, cx = c + t * t * 6, r = 4.6 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.85)) * (1 - t * 0.35);
    for (let x = 0; x < S; x++) for (let y = 0; y < S; y++) {
      const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - c) * 1.15);
      const n = vnoise(x * 0.5, z * 0.4 + y * 0.3, 7) * 1.6;
      if (d > r + n - 0.6) continue;
      const k = d / (r + 0.01);
      v.set(x, y, z, k < 0.4 && t < 0.7 ? 0xfff2b0 : k < 0.65 ? TN.lemon : k < 0.9 ? TN.tang : TN.rose, 2);
    }
  }
  const rnd = mulberry32(5);
  for (let k = 0; k < 8; k++) v.set(c + 4 + rnd() * 8, c - 4 + rnd() * 8, 38 + rnd() * 7, rnd() < 0.5 ? TN.lemon : TN.tang, 2);
  return v;
});

// ---------- buildings and kit ----------
// a pump house: corrugated walls on a hazard footing, a roll door and a lamp on the -x end, our flame sign on the +x end,
// lit windows down both sides, a snow-capped roof with an exhaust fan. 36 x 26 x 26
def('tn_refinery_pumphouse', { N: 48, col: 13 }, () => {
  const v = new Vox(36, 26, 26), W = [0x8aa0a8, 0x7d929a, 0x97acb4], X0 = 2, X1 = 34, Y0 = 3, Y1 = 23, WZ = 16;
  for (let x = X0; x < X1; x++) for (let y = Y0; y < Y1; y++) for (let z = 0; z < WZ; z++) {
    const edge = x === X0 || x === X1 - 1 || y === Y0 || y === Y1 - 1; if (!edge) continue;
    const onX = x === X0 || x === X1 - 1, u = onX ? y : x, corner = (x === X0 || x === X1 - 1) && (y === Y0 || y === Y1 - 1);
    let col = corner ? 0x3e4858 : z < 3 ? tnRefHaz(u, z) : u % 2 ? W[(Math.floor(u / 6) + z % 2 * 0) % 3] : W[1];
    if (!onX && z >= 8 && z <= 11 && u % 8 >= 2 && u % 8 <= 5) col = (z === 8 || z === 11) ? 0x3e4858 : hashf(u >> 3, y, 4) < 0.7 ? TN.glow : 0x34465e;
    if (x === X0 && Math.abs(y - 13) < 5 && z < 12) col = z === 11 || Math.abs(y - 13) === 4 ? 0x3e4858 : (z % 2 ? 0xd8b040 : 0xc8a038);
    if (x === X1 - 1 && Math.abs(y - 13) < 6 && z > 4 && z < 14) { // our sign: a tangerine flame on ink
      const dy = y - 13, dz = z - 9, f = Math.abs(dy) < 3 - Math.abs(dz) * 0.3 && dz > -3 && dz < 4;
      col = f ? (Math.abs(dy) < 1.5 && dz < 1 ? TN.lemon : TN.tang) : TN.ink;
    }
    v.set(x, y, z, col, col === TN.glow ? 2 : 1);
  }
  // roof: low gable along x, a dark fascia, a thick snow cap with a shaded rim, an icicle or two
  for (let x = X0 - 1; x < X1 + 1; x++) for (let y = Y0 - 1; y < Y1 + 1; y++) {
    const h = WZ + Math.round((10 - Math.abs(y + 0.5 - 13)) * 0.35);
    v.set(x, y, WZ, 0x2a2436);
    for (let z = WZ + 1; z <= h; z++) v.set(x, y, z, 0x3e4858);
    const rim = x === X0 - 1 || x === X1 || y === Y0 - 1 || y === Y1;
    v.set(x, y, h + 1, rim ? TN.snowB : tnRefSnow(x, y, 2), 3); if (!rim && hashf(x >> 1, y >> 1, 9) < 0.35) v.set(x, y, h + 2, TN.snow, 3);
    if ((y === Y0 - 1 || y === Y1) && hashf(x, y, 2) < 0.2) v.set(x, y, WZ - 1, 0xdff2fa, 3);
  }
  v.cyl(24, 13, 19, 23, 3, 0x4a5466); v.box(22, 11, 23, 27, 16, 24, TN.snow, 3);
  v.box(0, 12, 13, 2, 15, 14, 0x3e4858); v.box(0, 12, 12, 2, 15, 13, TN.glow, 2);
  return v;
});
// a pump skid: motor, coupling guard, a tangerine pump casing, a rose handwheel; hazard frame. 22 x 14 x 12
def('tn_refinery_pump', { N: 48, col: 8 }, () => {
  const v = new Vox(22, 14, 12);
  v.box(0, 0, 0, 22, 14, 2, (x, y, z) => x === 0 || x === 21 || y === 0 || y === 13 ? tnRefHaz(x + y, z) : 0x4a5466);
  for (let x = 2; x < 11; x++) for (let y = 3; y < 11; y++) for (let z = 2; z < 10; z++) if (Math.hypot(y - 6.5, z - 5.5) < 4) v.set(x, y, z, x % 3 === 0 ? 0x3a5478 : 0x445e84); // the motor, ribbed
  v.box(11, 5, 3, 13, 9, 8, TN.lemon);
  for (let x = 13; x < 20; x++) for (let y = 2; y < 12; y++) for (let z = 2; z < 10; z++) if (Math.hypot(y - 6.5, z - 5.5) < 4.5) v.set(x, y, z, x === 13 ? 0xc86a30 : TN.tang);
  v.box(16, 6, 9, 18, 8, 12, 0x8d8a98); for (let y = 4; y < 10; y++) v.set(16, y, 11, TN.rose);
  for (let x = 2; x < 11; x++) if (hashf(x, 1, 3) < 0.6) v.set(x, 6, 9, TN.snow, 3);
  return v;
});
// a valve manifold: four risers with rose handwheels on a header. 14 x 12 x 14 (beside the run, not solid)
def('tn_refinery_valves', { N: 48, col: 0 }, () => {
  const v = new Vox(14, 12, 14);
  v.box(0, 4, 0, 14, 8, 3, (x, y, z) => x % 5 === 0 ? 0x3e4858 : TN_REF_STEEL[(x + z) % 3]);
  for (let k = 0; k < 4; k++) { const x = 1 + k * 3.5 | 0; v.box(x, 5, 3, x + 2, 7, 10, 0x8d8a98); v.box(x - 1, 4, 10, x + 3, 8, 11, 0x3e4858); for (let y = 3; y < 9; y++) v.set(x, y, 12, TN.rose); v.set(x + 1, 3, 12, TN.rose); v.set(x + 1, 8, 12, TN.rose); v.box(x, 5, 11, x + 2, 7, 12, 0x3e4858); }
  for (let x = 0; x < 14; x++) if (hashf(x, 3, 1) < 0.6) v.set(x, 5, 3, TN.snow, 3);
  return v;
});
// a stack of drums on a pallet: tangerine and violet, snow on the lids. 14 x 14 x 12 (solid, small)
def('tn_refinery_drums', { N: 32, col: 6 }, () => {
  const v = new Vox(14, 14, 12);
  v.box(0, 0, 0, 14, 14, 1, 0x8a6a4c);
  for (const [x, y, k] of [[4, 4, 0], [10, 4, 1], [4, 10, 1], [10, 10, 0]]) { v.cyl(x, y, 1, 10, 2.8, (xx, yy, z) => z % 4 === 0 ? 0x2a2436 : k ? TN.violet : TN.tang); v.cyl(x, y, 10, 11, 2.6, TN.snow, 3); }
  return v;
});
// a lattice tower for the pipe bridge over the door: hazard foot, lamp. 14 x 14 x 40
def('tn_refinery_tower', { N: 48, col: 7 }, () => {
  const v = new Vox(14, 14, 40);
  v.box(0, 0, 0, 14, 14, 3, (x, y, z) => tnRefHaz(x + y, z));
  tnRefLattice(v, 7, 3, 38, 11, 9, false);
  v.box(1, 1, 37, 13, 13, 39, 0x3e4858); v.box(1, 1, 39, 13, 13, 40, TN.snow, 3);
  v.box(12, 6, 30, 14, 8, 32, TN.glow, 2);
  return v;
});
// a length of pipe bridge: a box truss carrying three pipes, chained across the run. 48 x 16 x 12
def('tn_refinery_pipebridge', { N: 48, col: 0 }, () => {
  const v = new Vox(48, 16, 12);
  for (const y of [0, 14]) { v.box(0, y, 0, 48, y + 2, 2, 0x4a5466); v.box(0, y, 8, 48, y + 2, 10, 0x4a5466); for (let x = 0; x < 48; x += 8) { v.line(x, y, 2, x + 8, y, 8, 0x3e4858); v.box(x, y, 2, x + 1, y + 2, 8, 0x56627a); } }
  for (let x = 0; x < 48; x++) {
    v.box(x, 3, 2, x + 1, 7, 6, x % 12 === 0 ? 0x8d8a98 : [0xc8d0dc, 0xb8c0ce][x & 1]);
    v.box(x, 8, 2, x + 1, 11, 5, x % 2 ? 0x9a4a3a : 0x8a3f32);
    v.box(x, 11, 2, x + 1, 13, 4, TN_REF_STEEL[x % 3]);
    for (let y = 0; y < 16; y++) if (hashf(x >> 1, y, 3) < 0.6) v.set(x, y, 10, y === 0 || y === 15 ? TN.snowB : TN.snow, 3);
  }
  // our flame sign on its middle, facing up the run
  for (let x = 18; x < 30; x++) for (let z = 0; z < 8; z++) { const dx = x - 23.5, f = Math.abs(dx) < 3.2 - Math.abs(z - 3.5) * 0.4; v.set(x, 0, z, f ? (Math.abs(dx) < 1.4 && z < 4 ? TN.lemon : TN.tang) : TN.ink); }
  return v;
});
// timber jetty boards lying on the ice (ridden over). 24 x 20 x 3
def('tn_refinery_walk', { N: 48, col: 0 }, () => {
  const v = new Vox(24, 20, 3), P = [0x9a6a3c, 0x8c5f34, 0xa67446];
  for (let x = 0; x < 24; x++) for (let y = 0; y < 20; y++) {
    const pl = x >> 2, e = y === 0 || y === 19;
    v.set(x, y, 0, 0x5e3a24, 3);
    v.set(x, y, 1, e ? TN.ink : x % 4 === 3 ? 0x6a4a2c : tnRefPick(P, pl * 3 + (y > 9 ? 1 : 0), 4), 3);
    if (!e && hashf(x >> 1, y >> 1, 6) < 0.3) v.set(x, y, 2, TN.snow, 3);
  }
  return v;
});
// a marker buoy frozen into the ice: red and cream bands, a cage and a lamp, ice heaved round it. 12 x 12 x 16 (solid)
def('tn_refinery_buoy', { N: 16, col: 5 }, () => {
  const v = new Vox(12, 12, 17);
  for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) { const d = Math.hypot(x - 5.5, y - 5.5); if (d < 6 && hashf(x, y, 8) < 0.8) { v.set(x, y, 0, d > 4.5 ? TN.iceD : TN.ice, 3); if (d > 3.5 && d < 5 && hashf(x >> 1, y >> 1, 9) < 0.5) v.set(x, y, 1, 0xdff2fa, 3); } }
  v.cyl(6, 6, 1, 8, 4, (x, y, z) => z < 3 ? tnRefHaz(x + y, z) : (z >> 1) & 1 ? 0xf0ece4 : 0xd8463a);
  v.cyl(6, 6, 8, 9, 4, TN.snow, 3);
  for (const [x, y] of [[4, 4], [7, 4], [4, 7], [7, 7]]) v.box(x, y, 9, x + 1, y + 1, 14, 0x3e4858);
  v.box(4, 4, 14, 8, 8, 15, 0x3e4858); v.box(5, 5, 15, 7, 7, 17, TN.glow, 2);
  return v;
});
// a mooring pile at the jetty's side: a timber post with an ice collar and a snow cap. 8 x 8 x 12
def('tn_refinery_pile', { N: 16, col: 4 }, () => { const v = new Vox(8, 8, 12); for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if (Math.hypot(x - 3.5, y - 3.5) < 3.8) v.set(x, y, 0, TN.ice, 3); v.cyl(4, 4, 0, 10, 2.2, (x, y, z) => z < 2 ? tnRefHaz(x + y, z) : 0x6a4a2c); v.cyl(4, 4, 10, 11, 2.4, TN.snow, 3); return v; });

// ---------- the jack-up rig ----------
// a leg: a square lattice in rig red with cream bands, an ice collar and the hazard band at its foot. 16 x 16 x 48
def('tn_refinery_rigleg', { N: 48, col: 0 }, () => {
  const v = new Vox(16, 16, 48), c = 8;
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 8 && hashf(x >> 1, y >> 1, 2) < 0.85) { v.set(x, y, 0, d > 6.5 ? TN.iceD : TN.ice, 3); if (d < 6.5 && hashf(x, y, 3) < 0.5) v.set(x, y, 1, TN.snow, 3); } }
  for (let z = 0; z < 48; z++) {
    const col = z < 3 ? null : Math.floor(z / 10) % 3 === 2 ? 0xf0ece4 : TN_REF_RIG[(z >> 3) % 3];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) v.box(c + sx * 5 - 1, c + sy * 5 - 1, z, c + sx * 5 + 1, c + sy * 5 + 1, z + 1, col == null ? tnRefHaz(sx + sy + 2, z) : col);
    if (z % 6 === 3) for (let t = -5; t <= 5; t++) for (const sd of [-1, 1]) { v.set(c + t, c + sd * 5, z, 0xa84030); v.set(c + sd * 5, c + t, z, 0xa84030); }
  }
  for (let z = 3; z + 6 <= 48; z += 6) for (const sd of [-1, 1]) { v.line(c - 5, c + sd * 5, z, c + 5, c + sd * 5, z + 6, 0xa84030); v.line(c + sd * 5, c - 5, z, c + sd * 5, c + 5, z + 6, 0xa84030); }
  return v;
});
// the leg above the deck, with a red beacon on its top. 16 x 16 x 24
def('tn_refinery_riglegtop', { N: 48, col: 0 }, () => {
  const v = new Vox(16, 16, 24), c = 8;
  for (let z = 0; z < 21; z++) for (const sx of [-1, 1]) for (const sy of [-1, 1]) v.box(c + sx * 5 - 1, c + sy * 5 - 1, z, c + sx * 5 + 1, c + sy * 5 + 1, z + 1, Math.floor(z / 10) % 2 ? 0xf0ece4 : TN_REF_RIG[(z >> 3) % 3]);
  for (let z = 0; z + 6 <= 21; z += 6) for (const sd of [-1, 1]) { v.line(c - 5, c + sd * 5, z, c + 5, c + sd * 5, z + 6, 0xa84030); v.line(c + sd * 5, c - 5, z, c + sd * 5, c + 5, z + 6, 0xa84030); }
  v.box(c - 6, c - 6, 21, c + 6, c + 6, 22, 0x3e4858); v.box(c - 5, c - 5, 22, c + 5, c + 5, 23, TN.snow, 3);
  v.box(c - 1, c - 1, 22, c + 1, c + 1, 24, 0xff4030, 2);
  return v;
});
// the deck: a hull with chamfered bow, grey plating with a tangerine band, leg wells, the quarters block with lit
// windows and a helideck on its roof, a crane, lifeboats, snow drifted across the deck. 80 x 80 x 22.
// Leg wells at (14,10), (14,70), (68,40): offsets from its middle (-26,-30), (-26,30), (28,0)
const TN_REF_RIGLEGS = [[-26, -30], [-26, 30], [28, 0]];
def('tn_refinery_rigdeck', { N: 48, col: 0 }, () => {
  const v = new Vox(80, 80, 22), D = 10, plate = [0xb9b3c4, 0xa8a2b6, 0xc8c2d2];
  const inHull = (x, y) => x >= 2 && x < 78 && y >= 2 && y < 78 && !(x > 50 && Math.abs(y - 39.5) > 38 - (x - 50) * 0.9);
  const well = (x, y) => TN_REF_RIGLEGS.some(([a, b]) => Math.abs(x - (40 + a)) < 8 && Math.abs(y - (40 + b)) < 8);
  for (let x = 0; x < 80; x++) for (let y = 0; y < 80; y++) {
    if (!inHull(x, y) || well(x, y)) continue;
    const edge = !inHull(x - 1, y) || !inHull(x + 1, y) || !inHull(x, y - 1) || !inHull(x, y + 1) || well(x - 1, y) || well(x + 1, y) || well(x, y - 1) || well(x, y + 1);
    if (edge) for (let z = 0; z < D; z++) {
      const u = x + y;
      v.set(x, y, z, z === 0 ? 0x2a2436 : z === 6 || z === 7 ? TN.tang : z === 5 || z === 8 ? TN.ink : z % 3 === 0 ? 0x8d8a98 : tnRefPick(plate, u >> 3, 3));
    } else v.set(x, y, 0, 0x3e4858);
    // the deck top: plates, snow drifts across it, a walkway line in cream
    const n = vnoise(x * 0.06, y * 0.09, 11);
    v.set(x, y, D - 1, edge ? 0x3e4858 : ((x >> 3) + (y >> 3)) & 1 ? 0x6e6a7a : 0x7f7c8c);
    if (!edge && n > 0.52) { v.set(x, y, D, tnRefSnow(x, y, 1), 3); if (n > 0.7) v.set(x, y, D + 1, TN.snow, 3); }
  }
  // the leg wells' jack houses: dark boxes round each well
  for (const [a, b] of TN_REF_RIGLEGS) { const x = 40 + a, y = 40 + b; for (let xx = x - 10; xx < x + 10; xx++) for (let yy = y - 10; yy < y + 10; yy++) { if (!inHull(xx, yy) || well(xx, yy)) continue; v.box(xx, yy, D, xx + 1, yy + 1, D + 4, (Math.abs(xx - x) > 8.5 || Math.abs(yy - y) > 8.5) ? 0x3e4858 : 0x4a5466); v.set(xx, yy, D + 4, TN.snowB, 3); } }
  // the quarters: three storeys of cream with lit windows, helideck on the roof (violet, a cream ring and H)
  for (let x = 24; x < 46; x++) for (let y = 22; y < 58; y++) for (let z = D; z < 21; z++) {
    const e = x === 24 || x === 45 || y === 22 || y === 57, s = (z - D) % 4;
    if (!e && z < 20) continue;
    let col = s === 0 ? 0x8d8a98 : 0xf0ece4;
    const u = x === 24 || x === 45 ? y : x;
    if (e && s >= 2 && u % 4 === 1) col = hashf(u >> 2, z >> 2, x) < 0.55 ? TN.glow : 0x34465e;
    if (z === 20) { const d = Math.hypot(x - 34.5, y - 39.5); col = (d > 13 && d < 15) || (d < 9 && ((Math.abs(y - 39.5) < 1 && Math.abs(x - 34.5) < 5) || (Math.abs(x - 34.5) > 3.5 && Math.abs(x - 34.5) < 5.5 && Math.abs(y - 39.5) < 6))) ? 0xf4f0e6 : (x + y) % 2 ? 0x6c4cc8 : 0x7a5ad8; }
    v.set(x, y, z, col, col === TN.glow ? 2 : 1);
  }
  for (let x = 24; x < 46; x++) for (const y of [22, 57]) v.set(x, y, 21, 0xd8b040);
  // a deck crane: pedestal and a lattice boom laid along the deck in lemon? no: tangerine (not rideable)
  v.cyl(56, 16, D, D + 8, 3, 0x56627a); v.box(53, 13, D + 8, 59, 19, D + 11, TN.tang);
  v.line(56, 16, D + 10, 30, 8, D + 4, TN.tang); v.line(57, 17, D + 10, 31, 9, D + 4, 0xc86a30);
  // lifeboats on the +y and -y sides: tangerine capsules
  for (const y of [3, 76]) for (const x of [28, 40]) for (let xx = x; xx < x + 9; xx++) for (let z = D; z < D + 4; z++) v.set(xx, y, z, z === D + 3 ? 0xf0ece4 : TN.tang);
  // floodlights at the deck corners
  for (const [x, y] of [[3, 3], [3, 76], [70, 32], [70, 47]]) v.box(x, y, D, x + 2, y + 2, D + 2, TN.glow, 2);
  return v;
});
// the derrick: a substructure with the doghouse, a tapering lattice in cream, the crown block and a beacon. 28 x 28 x 48
def('tn_refinery_rigderrick', { N: 48, col: 0 }, () => {
  const v = new Vox(28, 28, 48), c = 14;
  v.box(1, 1, 0, 27, 27, 6, (x, y, z) => x === 1 || x === 26 || y === 1 || y === 26 ? (z === 5 ? TN.ink : z % 2 ? 0x56627a : 0x4a5466) : 0x3e4858);
  v.box(19, 3, 6, 27, 11, 13, (x, y, z) => z === 12 ? TN.snow : (y === 3 && z > 8 && z < 11 && x > 20 && x < 25) ? TN.glow : TN.tang);
  for (let x = 1; x < 27; x++) for (let y = 1; y < 27; y++) if (hashf(x >> 1, y >> 1, 4) < 0.35) v.set(x, y, 6, TN.snow, 3);
  for (let z = 6; z < 44; z++) {
    const h = lerp(11, 3, (z - 6) / 38), col = Math.floor(z / 9) % 2 ? 0xf0ece4 : 0xe0dccc;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) v.set(Math.round(c + sx * h), Math.round(c + sy * h), z, col);
    if (z % 5 === 1) for (let t = -h; t <= h; t += 0.5) for (const sd of [-1, 1]) { v.set(c + t, c + sd * h, z, 0xb8b0a4); v.set(c + sd * h, c + t, z, 0xb8b0a4); }
  }
  for (let z = 6; z + 5 <= 44; z += 5) { const a = lerp(11, 3, (z - 6) / 38), b = lerp(11, 3, (z - 1) / 38); for (const sd of [-1, 1]) { v.line(c - a, c + sd * a, z, c + b, c + sd * b, z + 5, 0xb8b0a4); v.line(c + sd * a, c - a, z, c + sd * b, c + b, z + 5, 0xb8b0a4); } }
  v.box(c - 4, c - 4, 44, c + 4, c + 4, 46, 0x3e4858); v.box(c - 4, c - 4, 46, c + 4, c + 4, 47, TN.snow, 3);
  v.box(c - 1, c - 1, 46, c + 1, c + 1, 48, 0xff4030, 2);
  for (let z = 10; z < 44; z++) v.set(c, c, z, 0x2a2436); // the drill line
  return v;
});
for (const r of [6, 8, 10, 12, 14, 16]) def('tn_refinery_peg' + r, { N: 1, col: r, outline: false }, () => new Vox(1, 1, 1));
LIGHT_SRC.tn_refinery_flare1 = { c: '#ff7a30', dz: 36, sz: 3.2, a: 0.95 };
LIGHT_SRC.tn_refinery_flare0 = { c: '#ffd27a', dz: 27, sz: 0.7, a: 0.5 };
LIGHT_SRC.tn_refinery_pumphouse = { c: '#ffc070', dz: 12, sz: 0.8, a: 0.75 };
LIGHT_SRC.tn_refinery_tower = { c: '#ffd27a', dz: 30, sz: 0.9, a: 0.6 };
LIGHT_SRC.tn_refinery_rigdeck = { c: '#ffd27a', dz: 10, sz: 1.8, a: 0.7 };
LIGHT_SRC.tn_refinery_riglegtop = { c: '#ff4030', dz: 22, sz: 0.5, a: 0.7, blink: 1 };
LIGHT_SRC.tn_refinery_buoy = { c: '#ffd27a', dz: 16, sz: 0.5, a: 0.6 };
LIGHT_SRC.tn_refinery_sphere = { c: '#ffd27a', dz: 45, sz: 0.6, a: 0.5 };
for (const k of ['L', 'M', 'S']) for (const cw of ['a', 'b', 'c']) for (let n = 1; n <= 9; n++) LIGHT_SRC[`tn_refinery_tank_${k}${cw}${n}`] = { c: '#ffd27a', dz: { L: 42, M: 35, S: 27 }[k], sz: 0.6, a: 0.55 };

// ---------- the layout ----------
// tanks: [size, colourway, number, ds, lat]
const TN_REF_R = { L: 34, M: 26, S: 18 };
const TN_REF_TANKS = [
  ['L', 'a', 1, 560, 20], ['S', 'b', 2, 455, 140], ['M', 'b', 3, 1060, -122], ['M', 'c', 4, 1185, 128], ['L', 'c', 5, 1450, -58],
  ['S', 'a', 6, 300, 60], ['M', 'a', 2, 820, -132], ['S', 'c', 7, 1425, 112], ['M', 'b', 9, 2180, -150],
  ['S', 'b', 6, 2110, 142], ['L', 'a', 7, 2380, 28], ['M', 'a', 8, 2560, -122], ['S', 'c', 9, 2650, 152],
];
const TN_REF_SPHERES = [[985, 150], [2050, -100]];
const TN_REF_FLARE = [1680, 40];
// rigs: middle ds, lat, rotation
// (the one on the run stands between the jetty's line and the jetty pipeline: at lat 0 its front leg sat on the K2's
// run-in, and a gap between two legs is too narrow to thread at finish speed; under its deck is the daring option)
const TN_REF_RIGS = [[2990, 214, 0.35], [3190, 62, 0], [3430, -222, -0.3]];
// rails (real ds): [ds, len, lats, heights]; low pipes start at 4, tall racks follow a K1
// [ds, len, lats, heights, rail items (R ~ suffix, 50_sim: valve bars to hop, tokens) or none]
const TN_REF_RAILS = [
  [230, 470, [-110, -120, -100, -70, -45, -38, -40, -46], [4, 6, 8, 10, 10, 10, 8, 5], 'tok150,tok190,bar430'], // the left pipeline round tank 1
  [600, 250, [86, 82, 86, 94, 90, 80], [14, 16, 16, 16, 14, 12]], // the first tall rack
  [960, 400, [-30, -50, -40, 0, 50, 42, 20, 10], [4, 6, 8, 9, 9, 8, 6, 4], 'bar210'], // the snake
  [1330, 290, [-128, -136, -134, -120, -104], [14, 16, 16, 14, 10]], // the second tall rack past tank 5
  [1580, 220, [10, -10, -16, -8, 12], [4, 6, 7, 6, 4]], // round the flare stack
  [2000, 200, [30, 38, 52, 68, 84], [4, 6, 8, 6, 4]], // into the hug of tank 7
  [2230, 330, [92, 108, 100, 86, 90, 106], [4, 7, 10, 10, 8, 5], 'tok150,tok190'], // hugging tank 7
  [2240, 280, [-40, -50, -46, -40, -46], [14, 18, 18, 16, 12]], // the tall rack down tank 7's left
  [2620, 300, [-30, -20, 0, 16, 18, 10], [4, 6, 8, 8, 6, 4]], // the export line down onto the shore
  [3000, 230, [-100, -110, -100, -84, -90], [4, 6, 8, 6, 4]],
  [3270, 260, [118, 114, 100, 96, 102], [4, 8, 10, 10, 8]], // the jetty pipeline
  [3250, 310, [-80, -110, -136, -132, -104], [4, 6, 8, 8, 5], 'tok170,tok210'], // round the left rig's legs
];
const TN_REF_KICK = [[540, 'K1@86'], [1270, 'K1@-128'], [2180, 'K1@-40'], [3400, 'K2w@0']];

townPiece({
  id: 'refinery', name: 'Refinery Shore Finish', rule: 'jib', len: TN_REF_REAL - TN_REF_TURNS.reduce((a, q) => a + q[2], 0), w: 360, tod: 'dusk',
  what: 'The last room: a tank farm on a rocky point, then the shore. Weave between round storage tanks, grind the pipes that curve round them (low ones straight on, tall racks off a kicker), ride under a frozen rig and take the jetty to the finish.',
  build() {
    const HW = TN_REF_HW, objs = [], solids = [], ev = [];
    const put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
    // a ring of pegs inside a round wall of radius R
    const ring = (ds, lat, R) => {
      if (R <= 20) { put('tn_refinery_peg' + Math.min(16, Math.round(R / 2) * 2), ds, lat); return; }
      const pr = R > 30 ? 14 : 12, rr = R - pr + 2, n = Math.ceil(TAU * rr / (pr * 1.4));
      for (let k = 0; k < n; k++) put('tn_refinery_peg' + pr, ds + Math.cos(k * TAU / n) * rr, lat + Math.sin(k * TAU / n) * rr);
      put('tn_refinery_peg16', ds, lat);
    };
    // ---- the gate on the point ----
    for (const sd of [-1, 1]) put('tn_refinery_tower', 90, sd * (HW + 14), 0);
    for (let l = -HW - 24; l < HW + 24; l += 48) put('tn_refinery_pipebridge', 90, l + 24, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 30 });
    // pipe bridges over the run: at the gate, halfway, and the last one at the shore
    for (const pd of [1290, 2620]) {
      for (const sd of [-1, 1]) put('tn_refinery_tower', pd, sd * (HW + 14), 0);
      for (let l = -HW - 24; l < HW + 24; l += 48) put('tn_refinery_pipebridge', pd, l + 24, Math.PI / 2, { fl: OB_NOCOL | OB_OVER, oz0: 30 });
    }
    put('tn_refinery_pumphouse', 170, -(HW + 34), Math.PI / 2); put('tn_refinery_pumphouse', 250, HW + 36, -Math.PI / 2);
    ev.push([0, 'w360'], [0, 'g0.3'], [30, 'T34@-212'], [150, 'T28@214'], [320, 'T18@-196'], [700, 'T22@200']);
    // ---- tanks, spheres, the flare ----
    for (const [k, cw, n, d, l] of TN_REF_TANKS) { const R = TN_REF_R[k]; put(`tn_refinery_tank_${k}${cw}${n}`, d, l, 0, { fl: OB_NOCOL }); ring(d, l, R); solids.push({ ds: d, lat: l, r: R + 20 }); }
    for (const [d, l] of TN_REF_SPHERES) { put('tn_refinery_sphere', d, l, 0.4, { fl: OB_NOCOL }); ring(d, l, 18); solids.push({ ds: d, lat: l, r: 22 }); }
    { const [d, l] = TN_REF_FLARE; put('tn_refinery_flare0', d, l, 0, { fl: OB_NOCOL }); put('tn_refinery_flare1', d, l, 0, { fl: OB_NOCOL, oz0: 48 }); put('tn_refinery_peg14', d, l); solids.push({ ds: d, lat: l, r: 26 }); }
    // ---- pumps, houses, valves, drums in and beside the lanes ----
    for (const [m, d, l, r] of [['tn_refinery_pump', 380, 0, 0.2], ['tn_refinery_pump', 905, 10, 1.4], ['tn_refinery_drums', 770, -10, 0], ['tn_refinery_pump', 1560, 140, 0.1],
      ['tn_refinery_drums', 1250, -20, 0.5], ['tn_refinery_pump', 2270, -110, 1.5], ['tn_refinery_drums', 2500, 110, 0.3], ['tn_refinery_pump', 2640, -30, 0.2], ['tn_refinery_drums', 1950, 150, 0]]) {
      put(m, d, l, r); solids.push({ ds: d, lat: l, r: m === 'tn_refinery_pump' ? 12 : 9 });
    }
    for (const [d, sd] of [[640, -1], [1120, 1], [1400, 1], [1800, -1], [2200, 1], [2460, -1], [2640, 1]]) put('tn_refinery_pumphouse', d, sd * (HW + 32), sd * Math.PI / 2);
    for (const [d, l] of [[420, -174], [900, 176], [1300, -176], [1500, 176], [2000, -176], [2330, -176], [2600, 176], [2700, -170]]) put('tn_refinery_valves', d, l, l > 0 ? Math.PI : 0, { fl: OB_NOCOL });
    // sodium yard lamps along both edges (Hull Graveyard's lamp)
    for (let d = 300; d < 2700; d += 240) for (const sd of [-1, 1]) put('tn_hulls_lamp', d + (sd > 0 ? 120 : 0), sd * (HW + 12), sd < 0 ? Math.PI : 0);
    // ---- the shore: rocks, rigs, the jetty ----
    ev.push([2870, 'g0.22'], [2900, 't:ice'], [2660, 'T30@-190'], [2870, 'T24@186'], [2920, 'T16@-120'], [1990, 'T20@196']);
    for (const [d, l, rot] of TN_REF_RIGS) {
      const cs = Math.cos(rot), sn = Math.sin(rot), P = (a, b) => [d + a * cs - b * sn, l + a * sn + b * cs];
      put('tn_refinery_rigdeck', d, l, rot, { fl: OB_NOCOL | OB_OVER, oz0: 36 }); solids.push({ ds: d, lat: l, r: 50, rig: 1 }); // bots pass the whole rig, never thread its legs
      put('tn_refinery_rigderrick', ...P(10, 0), rot, { fl: OB_NOCOL | OB_OVER, oz0: 46 });
      for (const [a, b] of TN_REF_RIGLEGS) { const [ld, ll] = P(a, b); put('tn_refinery_rigleg', ld, ll, rot, { fl: OB_NOCOL }); put('tn_refinery_riglegtop', ld, ll, rot, { fl: OB_NOCOL | OB_OVER, oz0: 48 }); put('tn_refinery_peg10', ld, ll); solids.push({ ds: ld, lat: ll, r: 22, rig: 1 }); }
    }
    // marker buoys frozen into the ice, a navigation light on the rocks
    for (const [d, l] of [[2960, -60], [3040, 70], [3110, -150], [3560, 60], [3500, -40]]) { put('tn_refinery_buoy', d, l, 0); solids.push({ ds: d, lat: l, r: 10 }); }
    // the timber jetty in the middle up to the K2, boards under the pipeline on the right, piles along them
    for (let d = 3260; d < 3400; d += 24) put('tn_refinery_walk', d, 0, 0, { low: true });
    for (let d = 3290; d < 3530; d += 24) put('tn_refinery_walk', d, 108, 0, { low: true });
    // the jetty's piles, look only (as the dock's pilings): solid at +-16 they left a lane 8 wide down a 20 wide jetty
    for (const [d, l] of [[3270, -14], [3330, 14], [3390, -14]]) put('tn_refinery_pile', d, l, 0, { fl: OB_NOCOL });
    // the pipeline's piles stand off its boards (at 128 a bot lined up for the pipe was pushed off it into the rig's
    // legs); look only, like the jetty's (a rider thrown off the pipe's end came down on one)
    for (const d of [3300, 3420, 3510]) put('tn_refinery_pile', d, 140, 0, { fl: OB_NOCOL });
    // ---- rails and kickers ----
    for (const [d, len, lats, hs, it] of TN_REF_RAILS) ev.push([d, `R${len}@${lats.join(',')}^${hs.join(',')}:refpipe` + (it ? '~' + it : '')]);
    for (const [d, t] of TN_REF_KICK) ev.push([d, t]);
    // steam vents in the open lanes (48_movers.js geysers), blowing in turn: ride one while it blows for a big launch
    for (const [d, l, ph] of [[1050, 50, 0], [1600, -50, 12], [1620, 70, 35], [2200, 0, 23], [2550, 30, 8]]) ev.push([d, `Pgeyser@${l}:${ph}`]);
    ev.push([1780, 'c']);
    const room = {
      col: '#d8dcea', tint: 0.4, pat: 'cord', offTint: 0.35, amb: '#8a76a8', clear: true,
      light: '#ffb060', lightStep: 240, lightA: 0.3, lightLats: [-1.05, 1.05],
      edge: [{ m: ['snowrock0', 'snowrock1', 'snowrock2', 'tn_refinery_drums'], d0: 30, rows: 2, gap: 34, skip: 0.45, ds1: 2700 },
        { m: ['snowrock1', 'snowrock2'], d0: 20, rows: 2, gap: 40, skip: 0.6, ds0: 2700 }],
      objs(C, R) {
        const out = objs.slice();
        // the pipes along the baked rails: a piece every 8, a bent every 32 where the pipe is up, caps and drifts at the ends
        for (const q of C.F.rail) {
          if (!q.tnRef || q.s < R.s0 || q.s > R.s1) continue;
          const pt = (k) => { const s = q.s + k * q.ds, i = clamp(Math.round(s / STEP), 0, C.n - 1), z = terrainAt(C, q.px[k], q.py[k]); return { ds: s - R.s0, a: C.a[i], z }; };
          for (let k = 0; k + 2 < q.n; k += 2) {
            const P = pt(k + 1), rot = Math.atan2(q.py[k + 2] - q.py[k], q.px[k + 2] - q.px[k]) - P.a, oz0 = Math.max(0, q.pz[k + 1] - P.z - 4);
            out.push({ m: 'tn_refinery_pipe', ds: P.ds, lat: q.la[k + 1], rot, fl: OB_NOCOL, z: P.z, oz0 });
            if (k % 8 === 4 && oz0 >= 4) out.push({ m: 'tn_refinery_bent' + Math.min(30, Math.floor(oz0 / 2) * 2), ds: P.ds, lat: q.la[k + 1], rot, fl: OB_NOCOL, z: P.z });
          }
          const E = pt(q.n - 1), e0 = Math.atan2(q.py[q.n - 1] - q.py[q.n - 3], q.px[q.n - 1] - q.px[q.n - 3]) - E.a;
          out.push({ m: 'tn_refinery_cap', ds: E.ds, lat: q.la[q.n - 1], rot: e0, fl: OB_NOCOL, z: E.z, oz0: Math.max(0, q.pz[q.n - 1] - E.z - 6) });
          if (q.hs[0] <= 5) { const S0 = pt(0), a0 = Math.atan2(q.py[2] - q.py[0], q.px[2] - q.px[0]) - S0.a; out.push({ m: 'tn_refinery_drift', ds: S0.ds - 8, lat: q.la[0], rot: a0, fl: OB_NOCOL, low: true }); }
        }
        return out;
      },
      paint(ds, lat, cs) { tnRefPaint(ds, lat, cs); },
      cliffPrep(C, s0) {
        for (const q of C.F.rail) if (q.mat === 'refpipe') { q.bar = false; q.mat = 'metal'; q.tnRef = true; }
        if (!C.F.botSolid) { // as 51_bots.js seeds it, so props elsewhere on the course keep theirs
          C.F.botSolid = [];
          for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
          for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); }
        }
        for (const q of solids) C.F.botSolid.push({ s: s0 + q.ds, lat: q.lat, r: q.r });
      },
    };
    solids.sort((a, b) => (a.rig || 0) - (b.rig || 0)); // the rigs' solids last, so the bots' dodging ends on them
    return { room, ev: tnRefEv(ev) };
  },
});

// ground: plinth rings round the tanks, packed aprons, walkway lines between them; the rocky shore and the sea ice
function tnRefPaint(ds, lat, cs) {
  const set = (c, k) => { cs[0] += (c[0] - cs[0]) * k; cs[1] += (c[1] - cs[1]) * k; cs[2] += (c[2] - cs[2]) * k; };
  const al = Math.abs(lat);
  // the shoreline: a ragged line of rock and gravel, then sea ice
  const shore = 2840 + 26 * Math.sin(lat * 0.021) + 14 * Math.sin(lat * 0.057 + 1);
  if (ds > shore - 30 && ds < shore + 10) {
    const h = hashf(Math.floor(ds / 3), Math.floor((lat + 1000) / 3), 21);
    if (h < 0.35) set([92, 88, 104], 0.7); else if (h < 0.5) set([140, 136, 150], 0.5);
    return;
  }
  if (ds >= shore + 10) {
    const k = Math.min(1, (ds - shore - 10) / 60);
    set([186, 216, 234], 0.5 * k);
    // frozen floes: plates of ice, each its own shade, a dark crack round each and a bright rim of rafted ice
    const G = 46, gx = Math.floor(ds / G), gy = Math.floor((lat + 1000) / G);
    let d1 = 1e9, d2 = 1e9, id = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const cx = (gx + i + 0.15 + hashf(gx + i, gy + j, 61) * 0.7) * G, cy = (gy + j + 0.15 + hashf(gx + i, gy + j, 62) * 0.7) * G;
      const d = Math.hypot(Math.floor(ds / 2) * 2 - cx, Math.floor((lat + 1000) / 2) * 2 - cy);
      if (d < d1) { d2 = d1; d1 = d; id = hashf(gx + i, gy + j, 63); } else if (d < d2) d2 = d;
    }
    const e = d2 - d1;
    if (e < 2.5) set([70, 112, 150], 0.55 * k);
    else if (e < 5) set([248, 252, 255], 0.5 * k);
    else set(id < 0.33 ? [200, 226, 240] : id < 0.66 ? [176, 206, 228] : [214, 232, 244], 0.3 * k);
    // beyond the piste the sea ice darkens toward open water
    if (al > TN_REF_HW + 30) set([110, 150, 180], Math.min(0.55, (al - TN_REF_HW - 30) / 160));
    return;
  }
  // tank plinths and aprons
  for (const [k, , , d, l] of TN_REF_TANKS) {
    const R = TN_REF_R[k], dd = Math.hypot(ds - d, lat - l);
    if (dd < R + 3) { set([150, 146, 160], 0.6); return; }
    if (dd < R + 4.2) { set(((Math.atan2(lat - l, ds - d) * R) & 2) ? [255, 138, 60] : [42, 36, 54], 0.75); return; }
    if (dd < R + 12) { set([200, 204, 218], 0.35); return; }
  }
  // the yard's painted walkway lines down both edges
  if (Math.abs(al - (TN_REF_HW - 8)) < 1.2 && (Math.floor(ds / 10) & 1)) set([255, 216, 74], 0.55);
}
