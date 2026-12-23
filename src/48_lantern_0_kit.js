// ==== 48_lantern_0_kit.js ====
// Lantern Rampart: festival night on an old hill wall. Ride the wall's top over the peaks, through its gatehouse hall,
// down three courtyards and a ring of terraces to a lantern fair on the frozen lake. Ideas from the board in project
// files refcourses/board_lantern.jpg (taken from a top-down map of a snow-racing level: room order and pacing only).
// The look is the Great Wall of China and Chinese buildings (Matt, 2026-12-15), in our own voxels: grey brick wall over
// granite footings, crenellated battlements on the outer side and a low parapet on the inner, square brick watchtowers
// with a pavilion on top; halls, gates and stalls under glazed tile roofs with upturned eaves (lrRoof), red columns,
// painted beams. No copied layout or look from the reference game.
//
// Each room is a file of its own (48_lantern_<n>_<id>.js) that registers itself here with lrRoom, so it can be ridden
// alone (#lab=lr_<id>) or in the course (#lab=lantern, 48_lantern_9_course.js). The shape follows the town kit
// (48_town_0_kit.js): build() -> { room, ev }, room a def.rooms entry (47_rooms.js), ev a list of [ds, 'tokens'].
//   lrRoom({ id, name, rule, what, len, w, build })   rule: the room's play rule (docs/course_method.md)
// The wall (W token, 48_lantern_0_wall.js) is the course's second level. lrWall() writes one: its token, and the
// parapets, faces and rails that make it read as a wall, placed along its middle line.
//
// Shared models (lr_*): lr_face<h> (the wall's side, h high, brick courses on granite footings and a hazard foot),
// lr_merlon (the outer battlement: merlons with a peep hole and gaps), lr_parapet (the inner low parapet), lr_tower (a
// brick watchtower astride the wall, ridden through its arched passage, a pavilion on its roof), lr_lant (a paper lantern on a pole), lr_string
// (a lantern string hung across the run), lr_rubble (fallen wall at a breach), lr_pine (a snowy hill pine).

const LR = {};
function lrRoom(p) { if (LR[p.id]) throw new Error('lantern room ' + p.id + ' twice'); LR[p.id] = p; }
// the palette: slate-blue brick, warm timber, festival red and gold against the blue night snow
const LRP = {
  brick: [0x6a6874, 0x5e5c68, 0x767480], brickD: [0x4a4854, 0x403e4a], mort: 0x3a3842, cope: [0x9a98a2, 0x8c8a94],
  wood: [0x7a4430, 0x6a3a28, 0x86503a], woodD: 0x4a2a1e, red: [0xc8342c, 0xb82c26, 0xd8443a], redD: 0x8a2020,
  tang: 0xff8a3c, gold: 0xffc84a, lamp: 0xffa040, lampL: 0xffe0a0, ink: 0x221c2e, snow: 0xf4f8ff, snowB: 0xd8e4f6, ice: 0x9ad0ee,
  stone: [0x9a96aa, 0x8a8698, 0xaaa6b8], granite: [0x8e8678, 0x807a6e, 0x9a9284],
  // glazed roof tiles (jade, imperial gold, slate), ridge tiles, painted beams (blue and green with gold)
  jade: [0x3a9a72, 0x1c5440], gilt: [0xecbc44, 0x9a661c], slate: [0x5e647c, 0x30364a], ridgeJ: 0x123a2c, ridgeG: 0x6a3e12, ridgeS: 0x22242e,
  beam: [0x2a6a92, 0x2f8a6e], beamD: 0x1e4a66,
};
// a Chinese roof over the box x0..x1, y0..y1 (half open), its eave at z0: a hip roof whose slopes curve (flat at the
// eave, steep near the ridge), tile rows running down each slope, hip and main ridges in ridge tiles, the four corners
// swept up and out (flying eaves), a red fascia under the eave, snow lying in the tile troughs.
// o: { rise, tile: [a, b], ridge, snow (0..1), flare (corner lift), ext (how far the corners sweep out), fascia,
//      orn (raised ridge-end ornaments) }. Leave ext + 1 voxels of room round the box for the corners
function lrRoof(v, x0, y0, x1, y1, z0, o = {}) {
  const tile = o.tile || LRP.slate, ridge = o.ridge != null ? o.ridge : LRP.ridgeS, snow = o.snow != null ? o.snow : 0.45;
  const hx = (x1 - x0 - 1) / 2, hy = (y1 - y0 - 1) / 2, dm = Math.min(hx, hy), rise = o.rise || Math.max(4, Math.round(dm * 0.9));
  const flare = o.flare != null ? o.flare : 2, fascia = o.fascia != null ? o.fascia : LRP.red[1];
  const H = (dx, dy) => { const t = Math.min(1, Math.min(dx, dy) / dm); return z0 + rise * (0.25 * t + 0.75 * t * t); };
  for (let x = x0 - 1; x < x1 + 1; x++) for (let y = y0 - 1; y < y1 + 1; y++) {
    const dx = Math.min(x - x0, x1 - 1 - x), dy = Math.min(y - y0, y1 - 1 - y);
    const out = dx < 0 || dy < 0;
    // the swept corners stick out one beyond the eave line; the rest of the overhang ring stays empty
    if (out && !(dx < 0 && dy < 0) && !(dx < 0 && dy < 2) && !(dy < 0 && dx < 2)) continue;
    const ddx = Math.max(0, dx), ddy = Math.max(0, dy), d = Math.min(ddx, ddy);
    const corner = Math.max(0, 1 - (ddx + ddy) / 5), lift = out ? flare + 1 : flare * corner * corner;
    const z = Math.round(H(ddx, ddy) + lift);
    const ridgeL = d >= dm - 0.6, hip = Math.abs(ddx - ddy) < 1.2 && d < dm, k = ddx < ddy ? y : x;
    let c = (k & 1) ? tile[1] : tile[0], fl = 1;
    if (ridgeL || hip || out) c = ridge;
    else if (d < 1) c = fascia;
    else if ((k & 1) && hashf(x, y, z0 + 5) < snow * (0.4 + 0.6 * Math.min(1, d / dm))) { c = LRP.snow; fl = 3; }
    v.set(x, y, z, c, fl);
    if (z - 1 >= z0 && !out) v.set(x, y, z - 1, d < 1 ? fascia : tile[1]);
    if (ridgeL) v.set(x, y, z + 1, ridge);
  }
  // the flying eaves: each corner sweeps out and up along its diagonal, ridge tiles on a red underside
  const ext = o.ext != null ? o.ext : 2;
  for (const [cx, cy, sx, sy] of [[x0, y0, -1, -1], [x1 - 1, y0, 1, -1], [x0, y1 - 1, -1, 1], [x1 - 1, y1 - 1, 1, 1]])
    for (let k = 1; k <= ext + 1; k++) {
      const z = Math.round(H(0, 0) + flare + k);
      v.set(cx + sx * k, cy + sy * k, z, ridge); v.set(cx + sx * k, cy + sy * k, z - 1, fascia);
      if (k <= ext) { v.set(cx + sx * k, cy + sy * (k - 1), z - 1, ridge); v.set(cx + sx * (k - 1), cy + sy * k, z - 1, ridge); }
    }
  // ornaments at the main ridge's ends
  if (o.orn !== false) {
    const zt = Math.round(H(dm, dm)) + 2;
    if (hx >= hy) for (const x of [x0 + Math.round(hy), x1 - 1 - Math.round(hy)]) { v.set(x, Math.round(y0 + hy), zt, ridge); v.set(x, Math.round(y0 + hy), zt + 1, ridge); }
    else for (const y of [y0 + Math.round(hx), y1 - 1 - Math.round(hx)]) { v.set(Math.round(x0 + hx), y, zt, ridge); v.set(Math.round(x0 + hx), y, zt + 1, ridge); }
  }
  return v;
}
// a copy of v in a bigger box, px more on each side in x and py in y (room for a roof that overhangs)
function lrPad(v, px, py) {
  const V = new Vox(v.sx + 2 * px, v.sy + 2 * py, v.sz);
  for (let z = 0; z < v.sz; z++) for (let y = 0; y < v.sy; y++) for (let x = 0; x < v.sx; x++) { const i = v.i(x, y, z); if (v.f[i]) V.set(x + px, y + py, z, v.c[i], v.f[i]); }
  return V;
}
// a painted beam (caihua) along x or y: blue and green panels in gold frames
const lrBeamCol = (k) => k % 12 < 1 ? LRP.gold : lrPick(LRP.beam, Math.floor(k / 12));
const lrPick = (a, k) => a[((k % a.length) + a.length) % a.length];

// ---------- the wall ----------
// W = { ds, len, hw, lats, h, rin, rout, ice, towers: [ds..], rails: [[ds0, ds1, side]..] (or lrRailPlan), noFace / noMerlon: [[ds0, ds1(, side)]..],
//       face: the side's model where the top is full height (default lr_face<h>), look: the top's paint (WALL_LOOKS),
//       merlon: the parapet model on both sides (default lr_merlon on the outer side, W.outer -1 or 1, lr_parapet inside), single: one row of it down the middle (a narrow garden wall) }
// (towers, rails and noFace are ds from the room start)
const lrWallMid = (W, ds) => splineAt(W.lats, clamp((ds - W.ds) / W.len, 0, 1));
function lrWallTop(W, ds) { // as wallTop in 48_lantern_0_wall.js, for placing things before the course is built
  if (ds < W.ds || ds > W.ds + W.len) return 0;
  let h = W.h;
  if (W.rin > 0 && ds < W.ds + W.rin) h *= smooth((ds - W.ds) / W.rin);
  if (W.rout > 0 && ds > W.ds + W.len - W.rout) h *= smooth((W.ds + W.len - ds) / W.rout);
  return h;
}
const LR_FACES = [4, 8, 12, 16, 20, 24, 28, 32];
// the token for the wall, its middle line sampled every 200 units or so
function lrWallTok(W) {
  return `W${Math.round(W.len)}:${W.hw}@${W.lats.map(Math.round).join(',')}^${W.h}/${W.rin},${W.rout}${W.ice ? ':ice' : W.look ? ':' + W.look : ''}`;
}
// a grind rail along the parapet on one side, from ds0 to ds1, bar top bh above the wall top, with its items (lrRailItems)
function lrParapetRail(W, side, ds0, ds1, bh, late) {
  const n = Math.max(2, Math.round((ds1 - ds0) / 30)), lats = [], hs = [];
  for (let k = 0; k <= n; k++) {
    const d = ds0 + (ds1 - ds0) * k / n;
    lats.push(Math.round(lrWallMid(W, d) + side * (W.hw - 3)));
    hs.push(k === 0 || k === n ? Math.max(2, bh - 2) : bh);
  }
  return [ds0, `R${Math.round(ds1 - ds0)}@${lats.join(',')}^${hs.join(',')}${lrRailItems(ds1 - ds0, null, late)}`];
}
// the objs that make a wall read as one: faces on both sides (on the snow below, their tops at the wall's top),
// merlons along both parapets, towers. put(m, ds, lat, rot, o)
function lrWallDress(W, put) {
  const skip = (d, L, sd) => (L || []).some(([a, b, side]) => d > a && d < b && (!side || !sd || side === sd));
  for (let d = W.ds + 6; d < W.ds + W.len - 4; d += 11) {
    const mid = lrWallMid(W, d), sl = (lrWallMid(W, d + 4) - lrWallMid(W, d - 4)) / 8, rot = Math.atan(sl), top = lrWallTop(W, d);
    if (top < 3) continue;
    const fh = LR_FACES.reduce((b, x) => x <= top + 1 ? x : b, 4);
    for (const sd of [-1, 1]) {
      if (!skip(d, W.noFace)) put(W.face && top > W.h - 1.5 ? W.face : 'lr_face' + fh, d, mid + sd * (W.hw + 1.5) / Math.cos(rot), rot + (sd < 0 ? Math.PI : 0), { fl: OB_NOCOL, low: true });
      if (top > W.h - 2 && !(W.towers || []).some(t => Math.abs(t - d) < 22) && !skip(d, W.noMerlon, sd) && !(W.single && sd > 0))
        put(W.merlon || (sd === (W.outer || -1) ? 'lr_merlon' : 'lr_parapet'), d, mid + (W.single ? 0 : sd * (W.hw - 1) / Math.cos(rot)), rot + (sd < 0 ? Math.PI : 0), { fl: OB_NOCOL, low: true });
    }
  }
  for (const t of W.towers || []) {
    const mid = lrWallMid(W, t), rot = Math.atan((lrWallMid(W, t + 4) - lrWallMid(W, t - 4)) / 8);
    put('lr_tower', t, mid, rot, { fl: OB_NOCOL });
  }
}
// a stair ramp built against a wall's side (side -1 left, 1 right): a narrow wall of its own, hard against the face,
// that climbs from the snow to the top over its length and ends there (its lats follow the wall's curve)
function lrStair(W, ds, len, side) {
  const n = Math.max(2, Math.round(len / 50)), lats = [];
  for (let k = 0; k <= n; k++) lats.push(Math.round(lrWallMid(W, ds + len * k / n) + side * (W.hw + 9)));
  return { ds, len, hw: 9, lats, h: W.h, rin: len - 30, rout: 0, side };
}
// the wall's shadow on the snow below (a room's paint calls it): a deep band on the right (the moon is up the run to the
// left), a thin one on the left, so the top reads as standing up off the snow. True when it shaded the pixel
function lrWallShadow(W, ds, lat, cs) {
  if (ds < W.ds || ds > W.ds + W.len + 10) return false;
  const top = lrWallTop(W, Math.min(ds, W.ds + W.len)), dl = lat - lrWallMid(W, ds), e = Math.abs(dl) - W.hw - 2.5;
  if (top < 3 || e < 0) return false;
  const reach = dl > 0 ? top * 0.75 : top * 0.25;
  if (e > reach) return false;
  const k = 0.62 + 0.3 * (e / reach) ** 2;
  cs[0] *= k; cs[1] *= k; cs[2] *= Math.min(1, k + 0.12);
  return true;
}
// parapet rails over stretches of a wall, laid so no rail runs much past 2 s (~450 u at wall-top speed): each
// [ds0, ds1, side] stretch becomes short rails that hand over to the other parapet (the next one starts 140 before this
// one ends, 44 across: a transfer) and, every third, a hop gap on the same parapet (its merlons left out so the gap
// reads). Writes W.rails and W.noMerlon
function lrRailPlan(W, stretches, seg = 450) {
  W.rails = []; W.noMerlon = W.noMerlon || [];
  for (const [a, b, s0] of stretches) {
    let d = a, side = s0, k = 0, late = W.rails.length ? 1 : 0;
    while (d < b - 120) {
      const e = Math.min(d + seg, b);
      W.rails.push([Math.round(d), Math.round(e), side, late]); late = 0;
      if (e >= b) break;
      if (k % 3 === 2 && e + 200 < b) { W.noMerlon.push([e + 8, e + 62, side]); d = e + 70; late = 1; }
      else { side = -side; d = e - 140; }
      k++;
    }
  }
  return W;
}
// the tokens for a wall: itself and its parapet rails (between the towers)
function lrWallEv(W) {
  const ev = [[W.ds, lrWallTok(W)]];
  for (const [a, b, sd, late] of W.rails || []) ev.push(lrParapetRail(W, sd, a, b, 5, late));
  return ev;
}

// ---------- shared models ----------
// brick in staggered courses (u along the face, z up): a tone per brick, mortar joints
function lrBrick(u, z, seed) {
  const row = z >> 1, k = u + (row & 1) * 2;
  if ((z & 1) === 1 && hashf(k >> 2, row, seed) < 0.18) return LRP.mort;
  if (((k % 4) + 4) % 4 === 0) return LRP.mort;
  return lrPick(LRP.brick, Math.floor(hashf(k >> 2, row, seed + 3) * 3));
}
// the side of the wall: 12 long (x), 3 thick (y, +y faces out), h high; a hazard foot (solid from below), a drip
// course near the top, snow on the ledge, icicles here and there, a red festival banner on every third one
function vLrFace(h) {
  const v = new Vox(12, 4, h + 1);
  for (let z = 0; z < h; z++) for (let y = 0; y < 3; y++) for (let x = 0; x < 12; x++) {
    let c = y === 2 ? lrBrick(x, z, 11) : LRP.brickD[(x + z) & 1];
    if (z === h - 3 && y === 2) c = LRP.cope[x & 1];
    else if (z < 6 && y === 2) c = (z === 4 || (x + (z >> 2) * 3) % 6 === 0) ? 0x6a6458 : lrPick(LRP.granite, (x / 6 | 0) + z); // granite footing
    if (z < 2 && y === 2) c = (((x + z) >> 1) & 1) ? LRP.tang : LRP.ink;
    v.set(x, y, z, c);
  }
  // a little batter: the foot steps out one
  for (let x = 0; x < 12; x++) for (let z = 0; z < Math.min(4, h); z++) v.set(x, 3, z, z < 2 ? ((((x + z) >> 1) & 1) ? LRP.tang : LRP.ink) : LRP.granite[2]);
  for (let x = 0; x < 12; x++) { v.set(x, 3, 4, LRP.snowB, 3); }
  for (let x = 1; x < 12; x += 3) if (hashf(x, h, 7) < 0.5) { v.set(x, 3, h - 4, 0xcfe6f6); if (hashf(x, h, 8) < 0.5) v.set(x, 3, h - 5, 0xe6f4fc); }
  if (h >= 16) { // a banner hung down the face: red, a gold band and a tassel
    for (let z = h - 13; z < h - 3; z++) for (let x = 4; x < 8; x++) v.set(x, 3, z, z === h - 5 ? LRP.gold : lrPick(LRP.red, x + z));
    v.set(5, 3, h - 14, LRP.gold); v.set(6, 3, h - 14, LRP.gold);
  }
  return v;
}
for (const h of LR_FACES) def('lr_face' + h, { N: 48, outline: 'soft' }, () => vLrFace(h));
// the outer battlement on the wall's edge, 11 long: a breastwork with one tall merlon (a peep hole through it, an
// arrow slit under), then the crenel gap; capped in snow
def('lr_merlon', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(11, 3, 10);
  for (let x = 0; x < 11; x++) for (let y = 0; y < 3; y++) {
    const hi = x >= 1 && x < 7, top = hi ? 8 : 3;
    for (let z = 0; z < top; z++) {
      if (hi && (x === 3 || x === 4) && (z === 6 || (z === 2 && x === 3))) continue; // the peep hole, the slit
      v.set(x, y, z, z === top - 1 ? LRP.cope[(x + y) & 1] : lrBrick(x, z, 21 + y));
    }
    v.set(x, y, top, y === 1 || hashf(x, y, 9) < 0.7 ? LRP.snow : LRP.snowB, 3);
  }
  return v;
});
// the inner parapet: a low plain wall, coping on top, snow
def('lr_parapet', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(11, 3, 5);
  for (let x = 0; x < 11; x++) for (let y = 0; y < 3; y++) {
    for (let z = 0; z < 4; z++) v.set(x, y, z, z === 3 ? LRP.cope[(x + y) & 1] : lrBrick(x, z, 25 + y));
    v.set(x, y, 4, hashf(x, y, 19) < 0.75 ? LRP.snow : LRP.snowB, 3);
  }
  return v;
});
// a Great Wall watchtower astride the walk: two brick piers on the parapets with arched windows, the passage between
// them (you ride through it) under a round arch, a brick deck over it ringed by battlements, and on the deck a small
// pavilion on red columns under a slate tile roof with swept eaves, lanterns at its corners. 30 long, 50 across
function vLrTower() {
  const L = 30, D = 50, P = 7, v = new Vox(L, D, 54), c = (D - 1) / 2, hw = c - P + 0.5;
  // piers and the deck
  v.box(0, 0, 0, L, P, 22, (x, y, z) => lrBrick(x + y, z, 31));
  v.box(0, D - P, 0, L, D, 22, (x, y, z) => lrBrick(x + y, z, 33));
  v.box(0, 0, 22, L, D, 30, (x, y, z) => z === 22 || z === 29 ? LRP.cope[(x + y) & 1] : lrBrick(x + y, z, 35));
  // granite footings and the hazard foot on the piers
  for (const [y0, y1] of [[0, P], [D - P, D]]) v.box(0, y0, 0, L, y1, 5, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : lrPick(LRP.granite, (x >> 2) + z));
  // the arch at both ends of the passage: brick spandrels down to a round arch
  for (const x of [0, 1, L - 2, L - 1]) for (let y = P; y < D - P; y++) {
    const t = (y - c) / hw, top = 16 + 6 * Math.sqrt(Math.max(0, 1 - t * t));
    for (let z = Math.ceil(top); z < 22; z++) v.set(x, y, z, Math.abs(z - top) < 1 ? LRP.cope[0] : lrBrick(x + y, z, 37));
  }
  // arched windows on the piers' outer faces, dark inside, a lamp glow in one
  for (const y of [0, D - 1]) for (const x0 of [6, 18]) for (let x = x0; x < x0 + 5; x++) for (let z = 9; z < 17; z++) {
    const t = (x - x0 - 2) / 2.5; if (z > 14 + 2 * Math.sqrt(Math.max(0, 1 - t * t))) continue;
    v.set(x, y, z, x0 === 18 && y === 0 ? LRP.lampL : 0x22202a, x0 === 18 && y === 0 ? 2 : 1);
  }
  // the deck: snow, battlements round its edge
  v.box(1, 1, 30, L - 1, D - 1, 31, (x, y) => hashf(x, y, 3) < 0.8 ? LRP.snow : LRP.snowB, 3);
  for (let x = 0; x < L; x++) for (let y = 0; y < D; y++) {
    if (x > 0 && x < L - 1 && y > 0 && y < D - 1) continue;
    const k = (x === 0 || x === L - 1) ? y : x, hi = (k % 5) < 3;
    for (let z = 30; z < (hi ? 35 : 32); z++) v.set(x, y, z, z === (hi ? 34 : 31) ? LRP.cope[k & 1] : lrBrick(k, z, 39));
    v.set(x, y, hi ? 35 : 32, LRP.snow, 3);
  }
  // the pavilion: red columns, a lit lattice screen at its back, the roof
  for (const [x, y] of [[8, 15], [L - 9, 15], [8, D - 16], [L - 9, D - 16]]) v.box(x, y, 31, x + 2, y + 2, 39, (xx, yy, z) => z === 38 ? LRP.gold : lrPick(LRP.red, z));
  v.box(9, D - 15, 31, L - 9, D - 14, 37, (x, y, z) => (x + z) % 3 === 0 ? LRP.woodD : LRP.lampL, 0);
  v.box(7, 14, 39, L - 7, D - 14, 40, (x, y) => lrBeamCol(x + y));
  lrRoof(v, 5, 11, L - 5, D - 11, 40, { tile: LRP.slate, ridge: LRP.ridgeS, rise: 7, snow: 0.5 });
  // lanterns hung at the pavilion's corners
  for (const [x, y] of [[5, 11], [L - 6, 11], [5, D - 12], [L - 6, D - 12]]) { v.set(x, y, 38, LRP.woodD); v.box(x, y, 34, x + 1, y + 1, 38, LRP.lamp, 2); v.set(x, y, 33, LRP.gold); }
  return v;
}
def('lr_tower', { N: 64, outline: 'soft', shadow: false }, () => vLrTower());
// a paper lantern on a bamboo-ish pole: red with gold bands, lit from inside
def('lr_lant', { N: 16, col: 1.5 }, () => {
  const v = new Vox(7, 7, 22);
  for (let z = 0; z < 20; z++) v.set(3, 3, z, z % 5 === 4 ? LRP.woodD : 0x8a6a3a);
  v.box(1, 3, 19, 6, 4, 20, LRP.woodD);
  for (const x of [1, 5]) { v.set(x, 3, 18, LRP.woodD); v.ell(x + 0.5, 3.5, 15.5, 1.6, 1.6, 2.4, (xx, yy, zz) => zz === 13 || zz === 17 ? LRP.gold : LRP.lamp, 2); }
  return v;
});
// a string of lanterns hung across the run: a slack rope between two poles and lanterns along it. 8 x 120 x 34,
// hung (oz0 0, OB_NOCOL|OB_OVER): the rider rides under it
function vLrString(w, seed) {
  const v = new Vox(5, w, 36), rnd = mulberry32(seed);
  for (const y of [1, w - 2]) for (let z = 0; z < 34; z++) v.set(2, y, z, z % 6 === 5 ? LRP.woodD : 0x7a5a34);
  const sag = (y) => 32 - 6 * Math.sin(Math.PI * y / (w - 1));
  for (let y = 1; y < w - 1; y++) v.set(2, y, Math.round(sag(y)), 0x3a3040);
  for (let y = 6; y < w - 6; y += 7 + ((rnd() * 3) | 0)) {
    const z = Math.round(sag(y)), c = rnd() < 0.7 ? LRP.lamp : rnd() < 0.5 ? 0xff5a5a : LRP.gold;
    v.set(2, y, z - 1, 0x3a3040);
    v.box(1, y - 1, z - 5, 4, y + 2, z - 1, (x, yy, zz) => zz === z - 5 || zz === z - 2 ? LRP.redD : c, 2);
  }
  return v;
}
for (const w of [80, 120, 160, 220]) def('lr_string' + w, { N: 48, shadow: false }, () => vLrString(w, w));
// fallen wall at a breach: tumbled bricks under snow, a low heap (scenery on the snow below; not solid)
def('lr_rubble', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(26, 30, 10), rnd = mulberry32(5);
  for (let k = 0; k < 40; k++) {
    const x = 2 + rnd() * 20, y = 2 + rnd() * 24, z = rnd() * 5 * (1 - Math.abs(y - 15) / 15), r = 1.5 + rnd() * 2;
    v.box(Math.floor(x), Math.floor(y), Math.floor(z), Math.floor(x + r * 1.4), Math.floor(y + r), Math.floor(z + r * 0.8) + 1, (xx, yy, zz) => lrPick(LRP.brick, xx + yy + zz));
  }
  return v.snow(0.55, 3);
});
// a hill pine, bent and snow-loaded (edge scenery on the peaks)
def('lr_pine', { N: 24, col: 4, outline: 'soft' }, () => {
  const v = new Vox(19, 19, 34);
  for (let z = 0; z < 10; z++) v.set(9, 9, z, 0x5a3a2a);
  for (let t = 0; t < 4; t++) {
    const z0 = 7 + t * 6, r = 8 - t * 1.6, dx = t * 0.7;
    v.ell(9.5 + dx, 9.5, z0 + 2, r, r * 0.85, 2.6, (x, y, z) => z >= z0 + 3 ? (hashf(x, y, z) < 0.75 ? LRP.snow : LRP.snowB) : hashf(x, y, t) < 0.5 ? 0x24483e : 0x2e5a4a, 0);
  }
  v.box(9, 9, 30, 11, 11, 33, LRP.snow, 3);
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  lr_lant: { c: '#ffa040', dz: 16, sz: 0.7, a: 0.8, night: 1 }, lr_tower: { c: '#ffb060', dz: 30, sz: 1.2, a: 0.7, night: 1 },
  lr_string80: { c: '#ff9a40', dz: 28, sz: 1.0, a: 0.5 }, lr_string120: { c: '#ff9a40', dz: 28, sz: 1.3, a: 0.5 },
  lr_string160: { c: '#ff9a40', dz: 28, sz: 1.6, a: 0.5 }, lr_string220: { c: '#ff9a40', dz: 28, sz: 2.0, a: 0.5 },
});

// Chinese buildings for the course's set pieces and banks (all solid: stand them on a hidden tor, lrBuildingAt)
//   lr_pavilion  an open square pavilion: a stone plinth, red columns, lattice rails, painted beams, a jade or gold
//                hip roof with swept eaves (look 0 jade, 1 gold), lanterns at its corners. 52 x 52
//   lr_temple    an enclosed temple hall: a white stone terrace and steps, red walls with lit lattice windows and doors,
//                a double-eaved roof (a lower skirt roof, the main hip roof over it). 64 x 112
//   lr_bell      a two-storey bell tower: a brick base with an arched door, a timber storey over it under a gold roof
function vLrPavilion(look) {
  const S = 52, v = new Vox(S, S, 44), tile = look ? LRP.gilt : LRP.jade, ridge = look ? LRP.ridgeG : LRP.ridgeJ;
  v.box(4, 4, 0, S - 4, S - 4, 5, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z === 4 ? 0xe8e4f0 : 0xc8c4d4);
  for (const [x, y] of [[8, 8], [S - 10, 8], [8, S - 10], [S - 10, S - 10], [8, 25], [S - 10, 25], [25, 8], [25, S - 10]]) v.box(x, y, 5, x + 2, y + 2, 26, (xx, yy, z) => z === 25 ? LRP.gold : lrPick(LRP.red, z >> 2));
  for (let x = 8; x < S - 8; x++) for (const y of [8, S - 9]) if (x % 17 > 3) { v.set(x, y, 9, LRP.red[1]); v.set(x, y, 7, (x & 1) ? LRP.red[1] : 0); }
  for (let y = 8; y < S - 8; y++) for (const x of [8, S - 9]) if (y % 17 > 3) { v.set(x, y, 9, LRP.red[1]); v.set(x, y, 7, (y & 1) ? LRP.red[1] : 0); }
  v.box(7, 7, 26, S - 7, S - 7, 28, (x, y) => lrBeamCol(x + y));
  lrRoof(v, 4, 4, S - 4, S - 4, 28, { tile, ridge, rise: 12, snow: 0.35 });
  for (const [x, y] of [[4, 4], [S - 5, 4], [4, S - 5], [S - 5, S - 5]]) { v.set(x, y, 26, LRP.woodD); v.box(x, y, 21, x + 1, y + 1, 26, LRP.lamp, 2); v.set(x, y, 20, LRP.gold); }
  return v;
}
for (const k of [0, 1]) def('lr_pavilion' + k, { N: 48, outline: 'soft', night: true }, () => vLrPavilion(k));
function vLrTemple() {
  const X = 64, Y = 112, v = new Vox(X, Y, 58);
  v.box(2, 2, 0, X - 2, Y - 2, 6, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z === 5 ? 0xf0ecf6 : 0xd0ccdc);
  // walls: red, lattice windows lit warm, doors on the long side facing -x, columns at the corners
  v.box(10, 12, 6, X - 10, Y - 12, 28, (x, y, z) => {
    const edge = x === 10 || x === X - 11 || y === 12 || y === Y - 13;
    if (!edge) return LRP.woodD;
    const k = (x === 10 || x === X - 11) ? y : x;
    if (k % 14 < 2) return LRP.red[2];
    if (z > 10 && z < 24 && k % 14 > 3 && k % 14 < 12) return (k + z) % 3 === 0 ? LRP.woodD : LRP.lampL;
    return LRP.red[(k + z) & 1];
  }, 0);
  for (let y = 12; y < Y - 12; y++) for (let z = 7; z < 25; z++) if (y % 14 > 3 && y % 14 < 12 && z > 10 && z < 24 && v.get(10, y, z)) v.set(10, y, z, (y + z) % 3 === 0 ? LRP.woodD : LRP.lampL, 2);
  v.box(9, 11, 28, X - 9, Y - 11, 30, (x, y) => lrBeamCol(x + y));
  lrRoof(v, 4, 6, X - 4, Y - 6, 30, { tile: LRP.slate, ridge: LRP.ridgeS, rise: 5, snow: 0.4, orn: false }); // the skirt roof
  v.box(14, 18, 33, X - 14, Y - 18, 38, (x, y, z) => (x + y) % 9 === 0 ? LRP.red[0] : LRP.red[1]);
  lrRoof(v, 8, 12, X - 8, Y - 12, 38, { tile: LRP.slate, ridge: LRP.ridgeS, rise: 14, snow: 0.4 });
  // the steps up the terrace, and a gold name board over the middle door
  v.box(0, Y / 2 - 10, 0, 4, Y / 2 + 10, 4, (x, y, z) => (x + z) & 1 ? 0xe8e4f0 : 0xc8c4d4);
  v.box(9, Y / 2 - 6, 23, 10, Y / 2 + 6, 27, (x, y, z) => (y === Y / 2 - 6 || y === Y / 2 + 5 || z === 23 || z === 26) ? LRP.gold : LRP.beamD);
  return v;
}
def('lr_temple', { N: 64, outline: 'soft', night: true }, () => vLrTemple());
def('lr_bell', { N: 48, outline: 'soft', night: true }, () => {
  const S = 40, v = new Vox(S, S, 66);
  v.box(4, 4, 0, S - 4, S - 4, 24, (x, y, z) => z < 2 ? ((((x + y + z) >> 1) & 1) ? LRP.tang : LRP.ink) : z === 23 ? LRP.cope[0] : lrBrick(x + y, z, 51));
  for (let y = 15; y < 25; y++) for (let z = 2; z < 16; z++) { const t = (y - 19.5) / 5; if (z < 11 + 4 * Math.sqrt(Math.max(0, 1 - t * t))) v.set(4, y, z, 0x22202a); }
  v.box(7, 7, 24, S - 7, S - 7, 40, (x, y, z) => {
    const edge = x === 7 || x === S - 8 || y === 7 || y === S - 8;
    if (!edge) return null;
    const k = (x === 7 || x === S - 8) ? y : x;
    return k % 8 < 2 ? lrPick(LRP.red, z) : (z > 27 && z < 37 ? ((k + z) % 3 ? LRP.lampL : LRP.woodD) : LRP.red[1]);
  });
  v.cyl(20, 20, 28, 37, (t) => 3 + t * 3, 0x8a6a2a);
  v.box(6, 6, 40, S - 6, S - 6, 42, (x, y) => lrBeamCol(x + y));
  lrRoof(v, 3, 3, S - 3, S - 3, 42, { tile: LRP.gilt, ridge: LRP.ridgeG, rise: 12, snow: 0.35 });
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  lr_pavilion0: { c: '#ffb060', dz: 20, sz: 1.4, a: 0.6, night: 1 }, lr_pavilion1: { c: '#ffb060', dz: 20, sz: 1.4, a: 0.6, night: 1 },
  lr_temple: { c: '#ffb868', dz: 16, sz: 2.2, a: 0.55, night: 1 }, lr_bell: { c: '#ffb060', dz: 32, sz: 1.2, a: 0.6, night: 1 },
});
// a building stands on a hidden tor of its size (solid, the bots go round), the model put on the tor's own spot once the
// course is built (a tor written in a turn moves). In a room build: ev.push(...) the token, objs from lrBuildingObjs
const LR_BLD = { lr_pavilion0: 24, lr_pavilion1: 24, lr_temple: 34, lr_bell: 19, lr_pagoda: 24 };
function lrBuildingTok(m, lat) { return `T${LR_BLD[m]}@${Math.round(lat)}^${m === 'lr_pagoda' ? 100 : 50}`; }
// in a room's objs function: the buildings on their tors (by size), each as listed in B = [[m, ds, lat, rot]..]
function lrBuildingObjs(C, room, B) {
  const out = [], used = new Set();
  for (const [m, ds, lat, rot] of B) {
    let best = null;
    for (const t of C.F.tor) if (!used.has(t) && t.r === LR_BLD[m] && Math.abs(t.lat - Math.round(lat)) < 2 && Math.abs(t.s - room.s0 - ds) < 600 && (!best || Math.abs(t.s - room.s0 - ds) < Math.abs(best.s - room.s0 - ds))) best = t;
    if (!best) continue;
    used.add(best); best.hide = true;
    out.push({ m, ds: best.s - room.s0, lat: best.lat, rot: rot || 0, span: true });
  }
  return out;
}

// rail items (the rail moves, 52_rails / railItems in 40_course.js) in the course's look: lr_railbar a red frame with a
// hazard-striped bar across the rail and lanterns hung under it (hop it or be knocked off), lr_railtok a gold paper
// lantern at hop height (take it in a hop). def.railItems points the course at them
def('lr_railbar', { N: 48, shadow: true }, () => {
  const v = new Vox(5, 46, 30), HZ = (y) => ((y >> 2) & 1) ? 0xff8a2c : 0x1b1b20;
  for (const y of [1, 2, 43, 44]) for (let z = 0; z < 30; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, z % 7 === 6 ? 0x6a1a1a : 0xc8342e);
  v.box(0, 0, 28, 5, 46, 30, LRP.gold);
  for (let y = 3; y < 43; y++) for (let z = 20; z < 27; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, HZ(y));
  for (const y of [12, 22, 32]) v.box(1, y - 2, 12, 4, y + 2, 19, (x, yy, z) => z === 12 || z === 18 ? LRP.redD : LRP.lamp);
  return v;
});
def('lr_railtok', { N: 48, shadow: true }, () => {
  const v = new Vox(14, 14, 18);
  v.ell(7, 7, 9, 6.2, 6.2, 7, (x, y, z) => z === 4 || z === 14 ? 0xb8862a : (x + y) % 4 < 2 ? 0xffd23f : 0xffb22a, 2);
  v.box(6, 6, 16, 8, 8, 18, 0xb8862a); v.box(5, 5, 0, 9, 9, 3, 0xc8342e);
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, { lr_railtok: { c: '#ffd040', dz: 8, sz: 0.6, a: 0.9 }, lr_railbar: { c: '#ff9a40', dz: 14, sz: 0.6, a: 0.6 } });
// the items for a rail len long. A rail hop (50_sim: 0.5 s up and down, ~250 u at grind speed) leaves room for one
// thing per ~450 u rail, so the rails take turns: a bar to hop past the middle, or a pair of lanterns to take in one
// hop (kind 0 bar, 1 lanterns; short rails get one lantern). The bar stands early, ~100 in: riders transfer onto a
// chain rail about 140 in and hop a gap onto it further still, and a bar just past where you land can't be hopped.
// late: the rail is entered by hopping a gap (lrRailPlan), so its bar stands far down it, past the landing
let lrRailK = 0;
function lrRailItems(len, kind, late) {
  const k = kind != null ? kind : (lrRailK++ & 1), u = (f) => Math.round(len * f);
  if (len < 260) return `~tok${u(0.5)}`;
  return k === 0 ? `~bar${late ? u(0.73) : Math.min(110, u(0.3))}` : `~tok${u(0.62)},tok${u(0.62) + 36}`;
}

// ---------- courses from rooms ----------
// scriptSeq (40_course.js) that knows a turn moves s: a turn token (l/r, banked or not) runs its arc length. A
// feature written inside a turn's arc would land at its end, so the turn is split there (whole degrees) and the feature
// goes in where it was written. Write a turn alone at its ds
function lrSeq(ev) {
  let at = 0, out = '', turn = null; // turn: { pre, dir, deg, r } still to run
  const runTurn = (to) => { // run the open turn up to s = to (or to its end)
    if (!turn) return;
    const per = Math.PI / 180 * turn.r, deg = Math.min(turn.deg, Math.max(1, Math.round((to - at) / per)));
    out += ` ${turn.pre}${turn.dir}${deg}:${turn.r}`; at += deg * per; turn.deg -= deg;
    if (turn.deg <= 0) turn = null;
  };
  for (const [d, t] of ev.slice().sort((a, b) => a[0] - b[0])) {
    while (turn && d > at + 1) runTurn(d);
    if (d > at) out += ' s' + Math.round(d - at);
    at = Math.max(at, d);
    if (!t) continue;
    const rest = [];
    for (const tok of t.split(/\s+/)) {
      const m = tok.match(/^(b-?\d*)?([lr])(\d+):(\d+)$/);
      if (m) { if (turn) runTurn(1e9); turn = { pre: m[1] || '', dir: m[2], deg: +m[3], r: +m[4] }; } else rest.push(tok);
    }
    if (rest.length) out += ' ' + rest.join(' ');
  }
  while (turn) runTurn(1e9);
  return out.trim();
}
// the rooms in a row, each opened with its own Z mark, with a checkpoint at each door but the first; def.lead is
// written before the first room (a lab's run-in)
function lrCourse(ids, def) {
  const rooms = {}, parts = [];
  ids.forEach((id, k) => {
    const p = LR[id], b = p.build();
    rooms[id] = b.room; b.room.title = p.name;
    parts.push((k ? 'c ' : '') + `Z${id} ` + lrSeq([...b.ev, [p.len, '']]));
  });
  const o = Object.assign({ diff: 'Expert', tod: 'night', seed: 88, cap: 8, rooms, railItems: { bar: 'lr_railbar', tok: 'lr_railtok', tokName: 'Lantern' }, script: (def.lead ? def.lead + ' ' : '') + parts.join(' ') + ' s700' }, def);
  delete o.lead;
  return o;
}
