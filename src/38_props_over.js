// ==== 38_props_over.js ====
// Third batch of setpiece props: things you ride UNDER, for depth. A railway trestle with a train
// running across it, a house on stilts, a power line and a chairlift crossing over the run.
// Spans that cross the run are hanging pieces (hang = height, col 0: nothing up there to hit) cut
// into segments of at most 40 and turned a quarter (rot PI/2: model x runs along +lat).
// Crossing lines (the train, the crossing chairlift) go into W.lifts like lift lines, with
// carsAt(L, t, out) giving each car's { ds, dl, z, k, rot } and span/clear rectangles for the
// renderer and the forest clearing. buildWorld sets o.hw (the piste half-width at the anchor), so a
// span defaults to the run's own width plus a margin; the :half option overrides it.

const PR_TIMB = 0x7a5432, PR_TIMB2 = 0x93704a, PR_TIMBD = 0x4a3220, PR_RAILC = 0xa8b2be;
const crossHalf = (o) => (o && o.half) || ((o && o.hw) || 60) + 28;

// hang a span along lat from dl a to b at heights given by zf(dl), cut into pieces of at most 40,
// at ds; each piece hung at its own low point (cables)
function crossCables(out, ds, a, b, zf) {
  const n = Math.ceil((b - a) / 40), len = (b - a) / n;
  for (let j = 0; j < n; j++) {
    const d0 = a + len * j, z0 = zf(d0 + 0.01), z1 = zf(d0 + len - 0.01), lo = Math.floor(Math.min(z0, z1));
    out.push({ m: cableSegModel(Math.round(len) + 1, Math.round(z0 - lo), Math.round(z1 - lo), 2), ds, dl: d0 + len / 2, rot: Math.PI / 2, col: 0, sort: 'up', hang: lo });
  }
}

// ===== Railway trestle =====
// timber bent: four battered posts, X bracing on both faces, girts and a cap beam. 12 x 18 x 26
function vTrestleBent() {
  const v = new Vox(12, 18, 26), H = 26;
  const grain = (x, y, z) => hashf(x, y, z + 5) < 0.2 ? PR_TIMBD : (z % 5 === 0 ? PR_TIMB2 : PR_TIMB);
  const py = (side, z) => side < 0 ? Math.round(lerp(1, 5, z / H)) : Math.round(lerp(16, 12, z / H));
  for (const x of [2, 9]) {
    for (let z = 0; z < H - 2; z++) for (const sd of [-1, 1]) v.box(x, py(sd, z), z, x + 2, py(sd, z) + 1, z + 1, grain);
    v.box(x, 8, 0, x + 2, 10, H - 2, grain);                                  // inner post
    for (const [z0, z1] of [[2, 12], [12, 23]]) {                            // X bracing
      v.line(x, py(-1, z0), z0, x, py(1, z1), z1, PR_TIMBD); v.line(x, py(1, z0), z0, x, py(-1, z1), z1, PR_TIMBD);
    }
    for (const z of [12, 23]) v.box(x, py(-1, z), z, x + 2, py(1, z) + 1, z + 1, PR_TIMB2); // girts
  }
  v.box(1, 0, H - 2, 11, 18, H, (x, y, z) => z === H - 1 ? PR_TIMB2 : PR_TIMBD);  // cap beam
  for (const y of [1, 15]) v.box(1, y, 0, 11, y + 2, 2, PR_CONC);               // footings
  return prHazard(v.snow(0.35, 13), 2);
}
def('prop_trestlebent', { N: 32, col: 7, outline: 'soft' }, () => vTrestleBent());
// deck segment, x along the track (lat when turned): stringers, ties, two rails. 20 x 14 x 5
function vTrackDeck() {
  const v = new Vox(20, 14, 5);
  for (const y of [2, 10]) v.box(0, y, 0, 20, y + 2, 2, PR_TIMBD);
  for (let x = 0; x < 20; x += 2) v.box(x, 1, 2, x + 1, 13, 3, (x2, y) => hashf(x2, y, 3) < 0.15 ? PR_TIMBD : PR_TIMB);
  for (const y of [4, 9]) v.box(0, y, 3, 20, y + 1, 4, PR_RAILC);
  v.box(0, 0, 2, 20, 1, 4, PR_TIMBD); v.box(0, 13, 2, 20, 14, 4, PR_TIMBD);      // guard timbers
  return v.snow(0.25, 17);
}
def('prop_trackdeck', { N: 32, outline: 'soft' }, () => vTrackDeck());
// steel truss span over the piste: the deck between two violet trusses, portal struts overhead. 20 x 14 x 14
function vTrussSpan() {
  const v = new Vox(20, 14, 14), base = vTrackDeck();
  for (let i = 0; i < base.f.length; i++) if (base.f[i]) { const x = i % 20, y = ((i / 20) | 0) % 14, z = (i / 280) | 0; v.set(x, y, z, base.c[i]); }
  for (const y of [0, 13]) {
    v.box(0, y, 1, 20, y + 1, 3, PR_VIO); v.box(0, y, 12, 20, y + 1, 14, PR_VIO);  // chords
    for (const x of [0, 10]) v.box(x, y, 3, x + 1, y + 1, 12, PR_INK);          // verticals
    v.line(1, y, 3, 9, y, 11, PR_STEEL2); v.line(11, y, 11, 19, y, 3, PR_STEEL2); // diagonals
  }
  for (const x of [0, 10]) v.box(x, 0, 13, x + 1, 14, 14, PR_VIO);
  v.box(9, 0, 7, 11, 1, 9, PR_LEMON, 2); v.box(9, 13, 7, 11, 14, 9, PR_LEMON, 2);  // marker lamps
  return v.snow(0.4, 19);
}
def('prop_trussspan', { N: 32, outline: 'soft' }, () => vTrussSpan());
// tunnel portal in a snowy rock shoulder; the arch faces -y (turn it PI for the other side). 30 x 26 x 48
function vPortal() {
  const v = new Vox(30, 26, 48);
  const rock = speck([[0x5c6470, 5], [0x6e7682, 3], [0x4a515c, 2]], 31);
  for (let z = 0; z < 48; z++) {
    const t = z / 47, rx = lerp(15, 9, t * t), ry = lerp(13, 7, t);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 30; x++) {
      const dx = (x + 0.5 - 15) / rx, dy = (y + 0.5 - 13 - t * 4) / ry, w = hashf(x, z, 7) * 0.25;
      if (dx * dx + dy * dy <= 1.05 - w) v.set(x, y, z, rock);
    }
  }
  v.box(6, 0, 22, 24, 26, 26, PR_CONC2);                                        // track bed
  v.cut(8, 0, 26, 22, 20, 42);                                                  // the bore
  for (let z = 26; z < 44; z++) for (let x = 7; x < 23; x++) {                  // concrete arch ring
    const dx = (x + 0.5 - 15) / 8, dz = (z - 26) / 17;
    const r = dx * dx + Math.max(0, dz - 0.4) ** 2 * 3;
    if (r > 0.75 && r < 1.25 && z >= 26) v.box(x, 0, z, x + 1, 2, z + 1, z === 43 || (x + z) % 4 === 0 ? PR_CONC2 : PR_CONC);
  }
  v.box(9, 2, 26, 21, 20, 27, 0x14161c);                                         // dark inside
  v.box(10, 0, 44, 20, 1, 46, PR_LEMON); v.box(12, 0, 44, 13, 1, 46, PR_INK); v.box(16, 0, 44, 17, 1, 46, PR_INK);
  return v.snow(0.7, 33);
}
def('prop_portal', { N: 32, col: 14, outline: 'soft' }, () => vPortal());
// the train, x along its travel. Locomotive with a wedge plough, wagons with snow on top
function vLoco() {
  const v = new Vox(30, 12, 17);
  v.box(2, 2, 0, 28, 10, 3, PR_INK); for (const x of [5, 10, 19, 24]) v.box(x, 1, 0, x + 2, 11, 2, PR_STEEL2);
  v.box(3, 1, 3, 27, 11, 10, (x, y, z) => z === 6 ? PR_LEMON : PR_TANG);        // long hood
  v.box(3, 1, 10, 12, 11, 16, (x, y, z) => z >= 12 && z <= 14 && (x === 3 || y === 1 || y === 10) ? 0x2a3a50 : PR_TANG); // cab, rear
  v.box(3, 1, 16, 12, 11, 17, PR_WHITE);
  v.box(16, 5, 10, 18, 7, 13, PR_INK);                                          // stack
  for (let x = 27; x < 30; x++) v.box(x, x - 27, 0, x + 1, 12 - (x - 27), 8, (x2, y, z) => (y + z) % 4 < 2 ? PR_LEMON : PR_INK); // plough
  v.box(26, 5, 8, 27, 7, 10, 0xfff2b0, 2);                                       // headlight
  return v.snow(0.3, 41);
}
function vWagon(seed) {
  const v = new Vox(26, 12, 14), body = [PR_CYAN, PR_VIO, PR_PINK][seed % 3];
  v.box(2, 2, 0, 24, 10, 3, PR_INK); for (const x of [4, 8, 17, 21]) v.box(x, 1, 0, x + 2, 11, 2, PR_STEEL2);
  v.box(1, 1, 3, 25, 11, 12, (x, y, z) => (x % 6 === 0 ? shadeCol(body, 0.75) : body));
  v.box(11, 0, 4, 15, 1, 11, PR_STEEL); v.box(11, 11, 4, 15, 12, 11, PR_STEEL);  // doors
  v.box(1, 1, 12, 25, 11, 13, PR_WHITE); v.box(3, 2, 13, 23, 10, 14, 0xf7fbff);   // roof, snow load
  return v;
}
def('prop_train0', { N: 32, outline: 'soft', shadow: false }, () => vLoco());
for (let i = 1; i < 4; i++) def('prop_train' + i, { N: 32, outline: 'soft', shadow: false }, () => vWagon(i - 1));
const TRESTLE_Z = 26;
function trestleSpec(o) {
  const half = crossHalf(o), P = half + 320; // the line runs on well into the trees before its tunnels
  return { kind: 'train', half, P, car: 'prop_train', nCar: 4, hang: 0, z: TRESTLE_Z + 4, speed: 130, period: 13, gap: 30,
    anchors: [{ ds: -30, z: 0 }, { ds: 30, z: 0 }], span: [-30, 30], clear: [-30, 30, -P - 30, P + 30], carsAt: trainCars };
}
// the train runs out of one portal, across and into the other, then back the other way next pass
// each line runs on its own phase from where it sits (plus L.phase, which tests set)
const trainT = (L, t) => t + ((L.s || 0) * 0.37) % L.period + (L.phase || 0);
function trainCars(L, t, out) {
  t = trainT(L, t);
  const per = L.period, k = Math.floor(t / per), f = t - k * per, dir = (k & 1) ? -1 : 1;
  const head = -L.P + f * L.speed;
  for (let j = 0; j < L.nCar; j++) {
    const u = head - j * L.gap;
    if (u < -L.P + 14 || u > L.P - 14) continue;                              // inside a tunnel
    out.push({ ds: 0, dl: dir * u, z: L.z, k: j, rot: dir > 0 ? Math.PI / 2 : -Math.PI / 2 });
  }
  return out;
}
PROPS.trestle = {
  name: 'Trestle', what: 'a timber railway trestle crossing high over the run on a violet truss, tunnel portals in rock at each end, a snow train running across',
  role: ['landmark', 'overhead'], size: [12, 18, 26], token: 'Ptrestle[@lat][:half]',
  opts: {},
  pieces(o) {
    const L = trestleSpec(o), out = [];
    // bents at the piste edges, then every 40 out to the portals; the span over the piste is clear
    for (let d = L.half; d < L.P - 20; d += 40) for (const sd of [-1, 1]) out.push({ m: prM('prop_trestlebent'), ds: 0, dl: sd * d, rot: 0, col: 7, sort: 'up' });
    const n = Math.ceil(2 * L.P / 20), len = 2 * L.P / n;
    for (let j = 0; j < n; j++) {
      const dl = -L.P + len * (j + 0.5), truss = Math.abs(dl) < L.half;
      out.push({ m: prM(truss ? 'prop_trussspan' : 'prop_trackdeck'), ds: 0, dl, rot: Math.PI / 2, col: 0, sort: 'up', hang: TRESTLE_Z });
    }
    out.push({ m: prM('prop_portal'), ds: 0, dl: L.P + 2, rot: 0, col: 14, sort: 'up' });
    out.push({ m: prM('prop_portal'), ds: 0, dl: -L.P - 2, rot: Math.PI, col: 14, sort: 'up' });
    return out;
  },
  line(o) { return trestleSpec(o); },
};

// ===== House on stilts =====
// a cabin on a platform: log walls, warm windows, a violet gable roof along x, a chimney. 36 x 40 x 22
// a cabin on a wide platform: log walls, warm windows, a violet gable roof along x, a chimney. The
// platform runs 60 across so the stilts stand at the far edges and the lane under it is ~48 wide.
// 36 x 60 x 22
function vStiltHouse() {
  const v = new Vox(36, 60, 22);
  v.box(0, 0, 0, 36, 60, 2, (x, y, z) => z === 1 && x % 3 === 0 ? PR_TIMBD : PR_TIMB);   // platform
  for (const [x0, y0, x1, y1] of [[0, 0, 36, 1], [0, 59, 36, 60], [0, 0, 1, 60], [35, 0, 36, 60]]) v.box(x0, y0, 2, x1, y1, 4, PR_TIMB2); // rail
  v.box(4, 14, 2, 32, 46, 12, (x, y, z) => {
    const edge = x === 4 || x === 31 || y === 14 || y === 45;
    if (edge && z >= 5 && z <= 8 && ((x + y) % 7 < 3)) return 0xffd27a;                 // windows
    return z % 2 ? PR_TIMB2 : PR_TIMB;
  });
  v.box(15, 14, 2, 21, 15, 9, PR_TIMBD);                                            // door
  for (let z = 12; z < 21; z++) {
    const w = Math.round(lerp(19, 1, (z - 12) / 8));
    v.box(2, 30 - w, z, 34, 30 + w, z + 1, (x, y) => (y === 30 - w || y === 29 + w) ? 0x3a2a6a : 0x5a40a8);
  }
  v.box(24, 20, 12, 28, 24, 21, (x, y, z) => z > 18 ? PR_INK : 0x8a5a4a);            // chimney
  return v.snow(0.3, 47);
}
def('prop_stilthouse', { N: 48, outline: 'soft' }, () => vStiltHouse());
// a stilt: a thick log post banded tangerine and ink all the way up, so it reads as solid. 8 x 8 x 26
function vStilt() {
  const v = new Vox(8, 8, 26);
  v.cyl(4, 4, 0, 26, t => lerp(3.2, 2.6, t), (x, y, z) => z > 22 ? PR_TIMB : (z >> 2) % 2 ? PR_TANG : PR_INK);
  v.box(1, 1, 0, 7, 7, 2, PR_CONC);
  return v;
}
def('prop_stilt', { N: 16, col: 3.2, outline: 'soft' }, () => vStilt());
// the chevron board under the uphill eave: lemon arrows on violet pointing down the lane. 2 x 44 x 6
def('prop_stiltboard', { N: 32, outline: 'soft', shadow: false }, () => {
  const v = new Vox(2, 44, 6);
  v.box(0, 0, 0, 2, 44, 6, (x, y, z) => { const c = Math.abs(y + 0.5 - 22); return ((c + z * 1.2) % 10) < 4 ? PR_LEMON : PR_VIO; });
  v.box(0, 0, 0, 2, 44, 1, PR_INK); v.box(0, 0, 5, 2, 44, 6, PR_INK);
  return v;
});
const STILT_Z = 24;
PROPS.stilthouse = {
  name: 'Stilt house', what: 'a cabin up on a wide platform on banded log stilts: ride the 48-wide lane under the floor, marked by a chevron board',
  role: ['overhead', 'shortcut-gate'], size: [36, 60, 22], token: 'Pstilts[@lat]',
  opts: {},
  pieces() {
    const out = [{ m: prM('prop_stilthouse'), ds: 0, dl: 0, rot: 0, col: 0, sort: 'up', hang: STILT_Z, fx: { kind: 'smoke', dx: 8, dz: 22 } }];
    for (const ds of [-15, 15]) for (const dl of [-27, 27]) out.push({ m: prM('prop_stilt'), ds, dl, rot: 0, col: 3.2, sort: 'up' });
    out.push({ m: prM('prop_stiltboard'), ds: -18, dl: 0, rot: 0, col: 0, sort: 'up', hang: STILT_Z - 6 });
    return out;
  },
};

// ===== Power line across the run =====
// lattice pylon, crossarm along x (the run) carrying three conductors at x 2, 13, 24. 26 x 10 x 46
function vPowerPylon() {
  const v = new Vox(26, 10, 46), cx = 13, cy = 5;
  const lp = (z, sx, sy) => { const h = lerp(4.5, 1.5, Math.min(1, z / 40)); return [Math.round(cx - 0.5 + sx * h), Math.round(cy - 0.5 + sy * h)]; };
  const Lg = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let z = 0; z < 42; z++) for (const [sx, sy] of Lg) { const [x, y] = lp(z, sx, sy); v.set(x, y, z, z < 3 ? PR_CONC : (z >> 2) % 4 === 0 ? PR_TANG : PR_STEEL2); }
  for (let z = 0; z < 40; z += 8) for (let k = 0; k < 4; k++) {
    const a = Lg[k], b = Lg[(k + 1) % 4], z1 = Math.min(41, z + 8);
    const [ax, ay] = lp(z, a[0], a[1]), [bx, by] = lp(z, b[0], b[1]), [ax1, ay1] = lp(z1, a[0], a[1]), [bx1, by1] = lp(z1, b[0], b[1]);
    v.line(ax, ay, z, bx1, by1, z1, PR_STEEL); v.line(bx, by, z, ax1, ay1, z1, PR_STEEL);
  }
  v.box(0, 4, 41, 26, 6, 43, PR_STEEL);                                          // crossarm
  for (const x of [2, 13, 24]) v.box(x, 4, 38, x + 1, 6, 41, 0xd8e4f0);            // insulators
  v.box(12, 4, 43, 14, 6, 46, PR_STEEL); v.box(12, 4, 45, 14, 6, 46, 0xff3d3d, 2);  // peak and beacon
  return prHazard(v.snow(0.3, 53), 3);
}
def('prop_powerpylon', { N: 32, col: 5, outline: 'soft' }, () => vPowerPylon());
// an aviation marker ball. 5 x 5 x 5
def('prop_markerball', { N: 8, outline: 'soft', shadow: false }, () => { const v = new Vox(5, 5, 5); v.ell(2.5, 2.5, 2.5, 2.5, 2.5, 2.5, (x, y, z) => x < 2.5 ? PR_TANG : PR_WHITE); v.set(2, 2, 4, PR_INK); return v; });
PROPS.powerline = {
  name: 'Power line', what: 'two pairs of lattice pylons beside the run and three sagging conductors strung across it, with orange marker balls',
  role: ['landmark', 'overhead'], size: [26, 10, 46], token: 'Ppower[@lat][:half]',
  opts: {},
  pieces(o) {
    // pylons at the piste edges and twice more out along the cut line, cables running on past the last into the trees
    const half = crossHalf(o), F = half + 170, G = half + 360, E = half + 440, out = [];
    for (const d of [-G, -F, -half, half, F, G]) out.push({ m: prM('prop_powerpylon'), ds: 0, dl: d, rot: 0, col: 5, sort: 'up' });
    const A = [{ ds: -E, z: 30 }, { ds: -G, z: 38 }, { ds: -F, z: 38 }, { ds: -half, z: 38 }, { ds: half, z: 38 }, { ds: F, z: 38 }, { ds: G, z: 38 }, { ds: E, z: 30 }];
    for (const ds of [-11, 0, 11]) crossCables(out, ds, -E, E, d => liftZ(A, d));
    for (const dl of [-half * 0.45, half * 0.45]) out.push({ m: prM('prop_markerball'), ds: 0, dl, rot: 0, col: 0, sort: 'up', hang: Math.round(liftZ(A, dl)) - 2 });
    return out;
  },
  clear(o) { const F = crossHalf(o) + 440; return [-24, 24, -F - 20, F + 20]; },
};

// ===== Chairlift crossing over the run =====
// towers either side of the piste, the haul rope going across, chairs riding over your head
function liftXSpec(o) {
  // a tower at each piste edge, another out in the cut lift line, the stations deep in the trees
  const half = crossHalf(o), T = half + 160, F = half + 280;
  return { kind: 'chair', cross: true, half, T, anchors: [{ ds: -F, z: 13 }, { ds: -T, z: 33 }, { ds: -half, z: 35 }, { ds: half, z: 35 }, { ds: T, z: 33 }, { ds: F, z: 13 }],
    dl: 13.5, car: 'prop_chair', nCar: 3, hang: 9, spacing: 55, speed: 42,
    span: [-30, 30], clear: [-30, 30, -F - 40, F + 40], carsAt: crossCars };
}
function crossCars(L, t, out) {
  const A = L.anchors, d0 = A[0].ds, tot = A[A.length - 1].ds - d0, n = Math.floor(tot / L.spacing);
  for (const sd of [-1, 1]) for (let j = 0; j < n; j++) {
    let u = (j * L.spacing + sd * t * L.speed) % tot; if (u < 0) u += tot;
    if (u < 10 || u > tot - 10) continue;
    out.push({ ds: sd * L.dl, dl: d0 + u, z: liftZ(A, d0 + u), k: (j * 7 + (sd > 0 ? 3 : 0)) % L.nCar, rot: sd > 0 ? Math.PI / 2 : -Math.PI / 2 });
  }
  return out;
}
PROPS.liftcross = {
  name: 'Lift crossing', what: 'a chairlift crossing over the run: a tower each side of the piste, stations off in the trees, chairs passing over your head',
  role: ['landmark', 'overhead'], size: [9, 31, 40], token: 'Pliftx[@lat][:half]',
  opts: {},
  pieces(o) {
    const L = liftXSpec(o), A = L.anchors, out = [];
    for (const d of [-L.T, -L.half, L.half, L.T]) out.push({ m: prM('prop_lifttower_bare'), ds: 0, dl: d, rot: Math.PI / 2, col: 3, sort: 'up' });
    const nA = A.length - 1;
    out.push({ m: prM('prop_liftstation'), ds: 0, dl: A[0].ds - 8, rot: Math.PI / 2, col: 17, sort: 'up' });
    out.push({ m: prM('prop_liftstation'), ds: 0, dl: A[nA].ds + 8, rot: -Math.PI / 2, col: 17, sort: 'up' });
    for (const sd of [-1, 1]) for (let i = 0; i < nA; i++) crossCables(out, sd * L.dl, A[i].ds, A[i + 1].ds, d => liftZ(A, d));
    return out;
  },
  line(o) { return liftXSpec(o); },
};

// ===== Old jump: a kicker left over from some other event =====
// a faded start flag on a leaning pole (knock it over). 8 x 3 x 22
def('prop_oldflag', { N: 16, col: 0.8, knock: true, outline: 'soft' }, () => {
  const v = new Vox(8, 4, 22);
  for (const y of [1, 2]) v.line(1, y, 0, 2, y, 21, 0x5a5048);
  v.box(2, 1, 14, 8, 3, 20, (x, y, z) => (x + z) % 5 === 0 ? -1 : z > 17 ? 0xc89aa8 : 0x9ab8c0);  // tattered, sun-faded
  return v;
});
// a broken length of slat fence, half drifted over. 20 x 3 x 6
def('prop_oldfence', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(20, 3, 6);
  for (let x = 0; x < 20; x += 3) if (x !== 9) v.box(x, 1, 0, x + 1, 2, 3 + ((x * 7) % 4), 0x7a6a58);
  v.box(0, 1, 3, 8, 2, 4, 0x8a7a64); v.line(12, 1, 4, 19, 1, 1, 0x8a7a64);
  v.box(0, 0, 0, 20, 3, 2, (x, y) => hashf(x, y, 3) < 0.6 ? 0xf2f6fb : -1);
  return v;
});
// the old lip board, weathered, propped in the snow beside the take-off. 4 x 16 x 7
def('prop_oldboard', { N: 16, outline: 'soft' }, () => {
  const v = new Vox(4, 16, 7);
  v.box(1, 0, 0, 3, 16, 6, (x, y, z) => (y >> 2) % 2 ? 0xb8a890 : 0x8a8478);
  v.box(1, 3, 2, 3, 13, 4, (x, y, z) => (y + z) % 3 ? 0xd8b070 : 0x9a8060);   // faded chevrons
  v.box(0, 0, 6, 4, 16, 7, 0xf2f6fb);
  return v;
});
PROPS.remnant = {
  name: 'Old jump', what: 'a kicker left from some other event: faded start flags, a weathered lip board and broken fencing half drifted over. The kicker is real',
  role: ['air', 'decor'], size: [8, 4, 22], token: 'Premnant[@lat][:size]',
  opts: { size: 2 },
  pieces(o) {
    const k = KICK[(o && o.size) || 2], w = k.W / 2;
    return [
      { m: prM('prop_oldflag'), ds: -26, dl: -w - 6, rot: 0.2, col: 0.8, sort: 'up' },
      { m: prM('prop_oldflag'), ds: -30, dl: w + 6, rot: -0.3, col: 0.8, sort: 'up' },
      { m: prM('prop_oldboard'), ds: k.L * 0.5, dl: -w - 8, rot: 0.15, col: 0, sort: 'low' },
      { m: prM('prop_oldfence'), ds: k.L + 30, dl: -w - 14, rot: 0.3, col: 0, sort: 'low' },
      { m: prM('prop_oldfence'), ds: k.L + 60, dl: w + 12, rot: -0.2, col: 0, sort: 'low' },
    ];
  },
  kicks(o) { return [{ ds: 0, dl: 0, size: (o && o.size) || 2 }]; },
};

// ===== Wooden trestle ramp: a plank rail that climbs on timber legs, then just ends =====
// a ramp leg of height h: two posts and a cross tie under the plank. 4 x 12 x h
function vRampLeg(h) {
  const v = new Vox(4, 12, h + 1);
  for (const y of [2, 9]) v.box(1, y, 0, 3, y + 1, h, (x, y2, z) => z === 0 ? PR_CONC : z % 4 === 0 ? PR_TIMBD : PR_TIMB);
  if (h > 6) v.line(1, 2, 1, 1, 9, h - 2, PR_TIMBD);
  v.box(0, 1, h - 1, 4, 11, h + 1, (x, y, z) => z === h && hashf(x, y, h) < 0.5 ? 0xf2f6fb : PR_TIMB2);
  return v;
}
const RAMP_HS = [2, 6, 11, 16, 20];
RAMP_HS.forEach((h, i) => def('prop_rampleg' + i, { N: 16, outline: 'soft' }, () => vRampLeg(h)));
PROPS.trestleramp = {
  name: 'Trestle ramp', what: 'a wooden plank rail climbing on timber legs from snow level to 20 high, ending in mid-air: grind up it and send off the end',
  role: ['grindable', 'air'], size: [4, 12, 3], token: 'Pramp[@lat][:len]',
  opts: { len: 160 },
  pieces(o) {
    const len = (o && o.len) || 160, out = [];
    for (let i = 0; i < RAMP_HS.length; i++) out.push({ m: prM('prop_rampleg' + i), ds: len * i / (RAMP_HS.length - 1) - (i === RAMP_HS.length - 1 ? 3 : 0), dl: 0, rot: 0, col: 0, sort: 'low' });
    return out;
  },
  rails(o) { const len = (o && o.len) || 160; return [{ ds: 0, len, lats: [0], hs: RAMP_HS.map(h => h + 1), mat: 'wood' }]; },
};

// ===== Ski jump: the scaffold inrun tower and the judges' tower, beside the run =====
// the inrun: a lattice scaffold under a ramp that slopes down along +x, start hut on top. 46 x 16 x 48
function vSkiJump() {
  const v = new Vox(46, 16, 48);
  const top = x => Math.round(lerp(44, 6, Math.pow(x / 45, 0.85)));
  for (let x = 0; x < 46; x++) {
    const z = top(x);
    v.box(x, 3, z - 1, x + 1, 13, z + 1, (x2, y) => y === 3 || y === 12 ? PR_TANG : (x2 % 3 ? PR_WHITE : 0xdfe8f2)); // the track
    v.box(x, 2, z + 1, x + 1, 3, z + 3, PR_INK); v.box(x, 13, z + 1, x + 1, 14, z + 3, PR_INK);                    // side walls
  }
  for (let x = 2; x < 44; x += 7) for (const y of [4, 11]) {                           // scaffold
    const z = top(x) - 1;
    v.box(x, y, 0, x + 1, y + 1, z, (x2, y2, z2) => z2 % 6 === 0 ? PR_LEMON : PR_STEEL);
    if (x + 7 < 44) v.line(x, y, Math.max(0, z - 12), x + 7, y, Math.max(0, top(x + 7) - 2), PR_STEEL2);
  }
  for (let x = 2; x < 44; x += 7) for (let z = 6; z < top(x) - 2; z += 8) v.box(x, 4, z, x + 1, 12, z + 1, PR_STEEL2);
  v.box(0, 1, 42, 8, 15, 47, (x, y, z) => z === 44 && (y === 1 || y === 14) ? 0x2a3a50 : PR_VIO); // start hut
  v.box(0, 1, 47, 8, 15, 48, PR_WHITE);
  return prHazard(v.snow(0.3, 59), 2);
}
def('prop_skijump', { N: 48, col: [20, 7], outline: 'soft' }, () => vSkiJump());
// judges' tower: legs, then a glazed cabin on top with a scoreboard. 16 x 18 x 36
function vJudges() {
  const v = new Vox(16, 18, 36);
  for (const [x, y] of [[1, 1], [13, 1], [1, 15], [13, 15]]) v.box(x, y, 0, x + 2, y + 2, 24, (x2, y2, z) => z % 6 < 1 ? PR_LEMON : PR_STEEL);
  for (let z = 6; z < 24; z += 8) { v.line(1, 1, z, 14, 16, z + 6, PR_STEEL2); v.line(14, 1, z, 1, 16, z + 6, PR_STEEL2); }
  v.box(0, 0, 24, 16, 18, 26, PR_CONC2);
  v.box(1, 1, 26, 15, 17, 33, (x, y, z) => (x === 1 || x === 14 || y === 1 || y === 16) && z > 27 && z < 32 ? (x === 1 ? 0x8ad8ff : 0x2a3a50) : PR_WHITE);
  v.box(0, 0, 33, 16, 18, 35, PR_PINK); v.box(2, 2, 35, 14, 16, 36, PR_WHITE);
  v.box(0, 4, 18, 1, 14, 23, (x, y, z) => (y + z) % 3 === 0 ? 0xffe14d : PR_INK, 2); // scoreboard
  return prHazard(v.snow(0.25, 61), 2);
}
def('prop_judges', { N: 32, col: 9, outline: 'soft' }, () => vJudges());
PROPS.skijump = {
  name: 'Ski jump', what: "a big jump-hill inrun on lattice scaffold beside the run, a judges' tower and two flood masts: pure landmark, lit at night",
  role: ['landmark'], size: [46, 16, 48], token: 'Pskijump[@lat][:side]',
  opts: { side: 1 },
  pieces(o) {
    const sd = (o && o.side) < 0 ? -1 : 1, d = ((o && o.hw) || 60) + 40;
    return [
      // turned across the run so the inrun's profile reads: it drops toward the piste
      { m: prM('prop_skijump'), ds: 0, dl: sd * (d + 16), rot: -sd * Math.PI / 2, col: 9, sort: 'up' },
      { m: prM('prop_judges'), ds: 90, dl: sd * (d + 4), rot: 0, col: 9, sort: 'up' },
      { m: getModel('floodmast'), ds: 40, dl: sd * (d - 14), rot: 0, col: 2, sort: 'up' },
      { m: getModel('floodmast'), ds: 140, dl: sd * (d - 14), rot: 0, col: 2, sort: 'up' },
    ];
  },
  clear(o) { const sd = (o && o.side) < 0 ? -1 : 1, d = ((o && o.hw) || 60) + 40; return sd > 0 ? [-40, 170, d - 30, d + 60] : [-40, 170, -d - 60, -d + 30]; },
};

// ===== Jump lane: a fenced lane with lamp posts down both sides, ending in a big kicker =====
// knock-down lane fence: orange mesh on ink posts. 18 x 2 x 7
def('prop_lanefence', { N: 32, col: 3, knock: true, outline: 'soft' }, () => {
  const v = new Vox(18, 2, 7);
  v.box(0, 0, 0, 18, 1, 7, (x, y, z) => (x === 0 || x === 17) ? PR_INK : z === 6 ? PR_TANG : ((x + z) & 1 ? 0xff8a2c : -1));
  return v;
});
PROPS.jumplane = {
  name: 'Jump lane', what: 'a fenced lane down the middle of the run, lamp posts on both sides, finishing in a big kicker; the mesh fence knocks over if you clip it',
  role: ['air', 'line'], size: [18, 2, 7], token: 'Plane[@lat][:len]',
  opts: { len: 280, w: 64 },
  pieces(o) {
    const len = (o && o.len) || 280, w = ((o && o.w) || 64) / 2, out = [];
    for (let d = 0; d < len; d += 18) for (const sd of [-1, 1]) out.push({ m: prM('prop_lanefence'), ds: d + 9, dl: sd * w, rot: 0, col: 3, sort: 'up' });
    for (let d = 20; d < len + 60; d += 90) for (const sd of [-1, 1]) out.push({ m: getModel('lamppost'), ds: d, dl: sd * (w + 8), rot: sd > 0 ? Math.PI : 0, col: 1.2, sort: 'up' });
    return out;
  },
  kicks(o) { return [{ ds: ((o && o.len) || 280) - 30, dl: 0, size: 3 }]; },
};

// ===== Slalom gates: knock-down poles in pairs, a zig-zag down the run =====
// a pole with its panel flying toward +y (turn it PI for the other pole of the pair). 4 x 10 x 20.
// Even box sizes and 2-voxel poles: a 1-voxel post at a half-pixel offset drops out of the bake
function vSlalomPole(c) {
  const v = new Vox(4, 10, 20);
  v.box(1, 1, 0, 3, 3, 20, (x, y, z) => (z >> 2) % 2 ? c : PR_WHITE);
  v.box(1, 1, 19, 3, 3, 20, c);
  v.box(1, 3, 11, 3, 10, 18, (x, y, z) => (y + z) % 6 < 2 ? PR_WHITE : PR_LEMON);
  return v;
}
def('prop_gatepole_r', { N: 16, col: 0.8, knock: true, outline: 'soft' }, () => vSlalomPole(PR_PINK));
def('prop_gatepole_b', { N: 16, col: 0.8, knock: true, outline: 'soft' }, () => vSlalomPole(PR_VIO));
PROPS.gateflags = {
  name: 'Slalom gates', what: 'five pairs of pink and violet poles with lemon panels, zig-zagging down the run; the poles knock over',
  role: ['line', 'decor'], size: [4, 10, 20], token: 'Pslalom[@lat][:n]',
  opts: { n: 5 },
  pieces(o) {
    const n = (o && o.n) || 5, out = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? 'b' : 'r', dl = (i % 2 ? 1 : -1) * 26;
      out.push({ m: prM('prop_gatepole_' + c), ds: i * 70, dl: dl - 9, rot: 0, col: 0.8, sort: 'up' });
      out.push({ m: prM('prop_gatepole_' + c), ds: i * 70, dl: dl + 9, rot: Math.PI, col: 0.8, sort: 'up' });
    }
    return out;
  },
};

// ===== Level crossing: the railway crosses the run at grade =====
// A train comes through every period seconds, alternating direction, out of the trees on one side and
// into them on the other. Signal posts on both piste edges flash red while it is coming or crossing
// (the 'signal' emitter, linked to the line in buildWorld). The train is solid: collideTrains bails
// you if you meet it; the bots brake for it (botTrainBrake).
// track at grade, x along the track: ties, two rails, packed ballast edges. 20 x 16 x 2
function vGradeTrack() {
  const v = new Vox(20, 16, 2);
  v.box(0, 0, 0, 20, 16, 1, (x, y) => y < 2 || y > 13 ? (hashf(x, y, 9) < 0.5 ? 0x8a8478 : 0x6e6a62) : -1);
  for (let x = 0; x < 20; x += 3) v.box(x, 2, 0, x + 2, 14, 1, PR_TIMBD);
  for (const y of [5, 10]) v.box(0, y, 1, 20, y + 1, 2, PR_RAILC);
  return v;
}
def('prop_gradetrack', { N: 16, outline: false, shadow: false }, () => vGradeTrack());
// crossing signal: a post with crossbuck boards, two lamps on a bar and a bell. 6 x 14 x 26
function vXSignal() {
  const v = new Vox(6, 14, 26);
  v.box(2, 6, 0, 4, 8, 24, (x, y, z) => (z >> 2) % 2 ? PR_WHITE : PR_INK);
  v.box(1, 5, 0, 5, 9, 2, PR_CONC);
  for (let k = 0; k < 10; k++) { v.box(2, 2 + k, 15 + k * 0.9 | 0, 4, 3 + k, 17 + k * 0.9 | 0, k % 3 ? PR_WHITE : 0xff3d3d); v.box(2, 11 - k, 15 + k * 0.9 | 0, 4, 12 - k, 17 + k * 0.9 | 0, k % 3 ? PR_WHITE : 0xff3d3d); }
  v.box(2, 1, 10, 4, 13, 11, PR_INK);                                          // lamp bar
  for (const y of [1, 11]) v.box(1, y, 8, 5, y + 2, 12, (x, y2, z) => x === 0 || x === 4 ? 0x7a1010 : PR_INK);
  v.box(1, 6, 24, 5, 8, 26, PR_LEMON);                                         // bell
  return prHazard(v, 2);
}
def('prop_xsignal', { N: 16, col: 1.5, outline: 'soft' }, () => vXSignal());
function gradeSpec(o) {
  const half = crossHalf(o), P = half + 420;
  return { kind: 'train', grade: true, half, P, car: 'prop_train', nCar: 4, hang: 0, z: 1, speed: 170, period: 18, gap: 30,
    anchors: [{ ds: -30, z: 0 }, { ds: 30, z: 0 }], span: [-30, 30], clear: [-30, 30, -P, P], carsAt: trainCars };
}
// is the train on the piste (or about to be) at time t? warn: seconds of notice before it reaches the edge
function trainNear(L, t, warn) {
  t = trainT(L, t);
  const per = L.period, k = Math.floor(t / per), f = t - k * per;
  const tIn = (L.P - L.half - 20) / L.speed, tOut = (L.P + L.half + 20 + L.nCar * L.gap) / L.speed;
  return f > tIn - (warn || 0) && f < tOut;
}
// does a car cover lat (absolute) at time t, give or take pad?
const _tc = [];
function trainAtLat(L, t, lat, pad) {
  _tc.length = 0; trainCars(L, t, _tc);
  for (const c of _tc) if (Math.abs(L.lat + c.dl - lat) < L.gap / 2 + pad) return true;
  return false;
}
function collideTrains(W, r, sp, air) {
  if (r.bail > 0 || r.rail) return;
  for (const L of W.lifts) {
    if (!L.grade || Math.abs(r.s - L.s) > 10) continue;
    if (air && r.z - terrainAt(W.C, r.x, r.y) > 17) continue;               // cleared it
    if (trainAtLat(L, W.t, r.lat, 2)) bail(r, 'WIPEOUT', false, 'train');
  }
}
// bots: brake while the train would be across our lat when we got there
function botTrainBrake(r, sp) {
  if (!SIM_W) return false;
  for (const L of SIM_W.lifts) {
    if (!L.grade) continue;
    const d = L.s - r.s;
    if (d < -6 || d > 60 + sp * 2.2) continue;
    const eta = Math.max(0, d) / Math.max(40, sp);
    for (const dt of [-0.3, 0, 0.3, 0.6]) if (trainAtLat(L, SIM_W.t + eta + dt, r.lat, 14)) return true;
  }
  return false;
}
PROPS.levelcrossing = {
  name: 'Level crossing', what: 'a railway crossing the run at grade: track across the snow, flashing signals on both edges, and a snow train every 18 s. It is solid: wait for it, or time it',
  role: ['obstacle', 'timing'], size: [20, 16, 2], token: 'Pxing[@lat][:half]',
  opts: {},
  pieces(o) {
    const L = gradeSpec(o), out = [], n = Math.ceil(2 * L.P / 20), len = 2 * L.P / n;
    for (let j = 0; j < n; j++) out.push({ m: prM('prop_gradetrack'), ds: 0, dl: -L.P + len * (j + 0.5), rot: Math.PI / 2, col: 0, sort: 'low' });
    for (const sd of [-1, 1]) out.push({ m: prM('prop_xsignal'), ds: sd * -14, dl: sd * (L.half - 12), rot: 0, col: 1.5, sort: 'up', fx: { kind: 'signal', dx: 0, dz: 10 } });
    return out;
  },
  line(o) { return gradeSpec(o); },
};

// ===== Frozen lake with a dock and boathouse =====
// a patch of lake ice laid on the run: blue-black clear ice with white cracks, a snowy rim. 80 x 60 x 1
function vLakeIce() {
  const v = new Vox(80, 60, 1);
  v.box(0, 0, 0, 80, 60, 1, (x, y) => {
    const dx = (x + 0.5 - 40) / 40, dy = (y + 0.5 - 30) / 30, r = dx * dx + dy * dy + 0.22 * Math.sin(Math.atan2(dy, dx) * 3 + 1) + (hashf(x >> 2, y >> 2, 4) - 0.5) * 0.12;
    if (r > 1) return -1;
    if (r > 0.86) return 0xd8e8f4;
    // wandering pressure cracks: ridges of two warped waves
    const crack = Math.abs(Math.sin(x * 0.19 + 2.2 * Math.sin(y * 0.11) + 1)) < 0.07 || Math.abs(Math.sin(y * 0.23 + 1.8 * Math.sin(x * 0.09 + 2))) < 0.06;
    return crack ? 0xe8f4fc : hashf(x, y, 8) < 0.1 ? 0x5a9ac0 : r < 0.4 ? 0x2c5a80 : 0x3f78a0;
  });
  return v;
}
def('prop_lakeice', { N: 16, outline: false, shadow: false }, () => vLakeIce());
// plank dock on posts, x along the run: grind its edge. 46 x 10 x 5
function vDock() {
  const v = new Vox(46, 10, 5);
  for (let x = 1; x < 46; x += 9) for (const y of [0, 9]) v.box(x, y, 0, x + 1, y + 1, 4, PR_TIMBD);
  v.box(0, 0, 3, 46, 10, 4, (x, y) => x % 4 === 3 ? PR_TIMBD : hashf(x, y, 2) < 0.15 ? PR_TIMB : PR_TIMB2);
  v.box(0, 0, 4, 46, 10, 5, (x, y) => hashf(x, y, 6) < 0.45 ? 0xf2f6fb : -1);
  return v;
}
def('prop_dock', { N: 32, outline: 'soft' }, () => vDock());
// boathouse: timber shed on the shore, its big door toward +y (the lake), teal roof. 34 x 30 x 24
function vBoathouse() {
  const v = new Vox(34, 30, 24);
  v.box(0, 0, 0, 34, 30, 2, PR_CONC2);
  v.box(2, 2, 2, 32, 28, 14, (x, y, z) => (x === 2 || x === 31) && z > 5 && z < 10 && y % 8 < 3 ? 0xffd27a : (x + (z >> 1)) % 6 === 0 ? PR_TIMBD : z % 3 ? PR_TIMB2 : PR_TIMB);
  v.box(8, 27, 2, 26, 28, 12, 0x1d2430); v.box(8, 27, 12, 26, 28, 13, PR_LEMON);   // the boat door, open
  for (let z = 14; z < 24; z++) {
    const w = Math.round(lerp(18, 1, (z - 14) / 9));
    v.box(0, 15 - w, z, 34, 15 + w, z + 1, (x, y) => y === 15 - w || y === 14 + w ? 0x1e5a5e : 0x2f8a8a);
  }
  return prHazard(v.snow(0.45, 71), 2);
}
def('prop_boathouse', { N: 32, col: 14, outline: 'soft' }, () => vBoathouse());
// an upturned rowboat on the ice, snow on its keel. 22 x 8 x 4
def('prop_rowboat', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(22, 8, 4);
  for (let x = 0; x < 22; x++) { const w = Math.round(3.6 * Math.sin(Math.PI * (x + 0.5) / 22)); v.box(x, 4 - w, 0, x + 1, 4 + w, 3, (x2, y, z) => z === 2 ? PR_PINK : PR_WHITE); }
  v.box(2, 3, 3, 20, 5, 4, 0xf2f6fb);
  return v;
});
PROPS.dock = {
  name: 'Lake dock', what: 'a frozen lake patch on the run with a plank dock running down it (grind the dock), a boathouse on the shore and an upturned rowboat',
  role: ['grindable', 'landmark'], size: [46, 10, 5], token: 'Pdock[@lat][:side]',
  opts: { side: -1 },
  pieces(o) {
    const sd = (o && o.side) > 0 ? 1 : -1;
    return [
      { m: prM('prop_dock'), ds: 23, dl: sd * 22, rot: 0, col: 0, sort: 'low' },
      { m: prM('prop_dock'), ds: 69, dl: sd * 22, rot: 0, col: 0, sort: 'low' },
      { m: prM('prop_lakeice'), ds: 36, dl: sd * 26, rot: 0, col: 0, sort: 'low' },
      { m: prM('prop_lakeice'), ds: 76, dl: sd * 12, rot: Math.PI, col: 0, sort: 'low' },
      { m: prM('prop_boathouse'), ds: 40, dl: sd * (((o && o.hw) || 60) + 24), rot: sd > 0 ? Math.PI : 0, col: 14, sort: 'up' },
      { m: prM('prop_rowboat'), ds: 96, dl: -sd * 6, rot: 0.4, col: 0, sort: 'low' },
    ];
  },
  rails(o) { const sd = (o && o.side) > 0 ? 1 : -1; return [{ ds: 2, len: 88, lats: [sd * 22], hs: [5, 5], mat: 'wood', bar: false }]; },
};

// ===== Cable-car top station =====
// a concrete terminal with a glass hall and a wide cyan roof; the haul ropes leave from the open
// end (+x), a cabin parked in the hall. 48 x 40 x 34
function vTopStation() {
  const v = new Vox(48, 40, 34);
  v.box(0, 0, 0, 48, 40, 10, (x, y, z) => z === 9 ? PR_CONC2 : (x + z) % 9 === 0 ? PR_CONC2 : PR_CONC);   // plinth
  v.box(4, 6, 0, 10, 12, 4, 0x2a3a50);                                        // doors
  v.box(2, 2, 10, 40, 38, 24, (x, y, z) => {
    const edge = x === 2 || y === 2 || y === 37;
    if (edge && z > 11 && z < 22) return x % 6 === 0 || y % 6 === 0 ? PR_STEEL : 0x7ac8e8;           // glazing
    return PR_WHITE;
  });
  v.cut(36, 6, 11, 48, 34, 24);                                                  // open end where the ropes run
  v.box(40, 4, 10, 48, 36, 11, PR_STEEL2);
  for (let z = 24; z < 34; z++) {                                                // the roof, overhanging, rising to a ridge
    const w = Math.round(lerp(22, 4, (z - 24) / 9));
    v.box(0, 20 - w, z, 48, 20 + w, z + 1, (x, y) => (y === 20 - w || y === 19 + w) ? 0x1a6a8a : z === 33 ? PR_WHITE : 0x2aa8c8);
  }
  v.box(14, 0, 18, 30, 2, 23, (x, y, z) => z === 22 || z === 18 ? PR_INK : (x + z) % 4 < 2 ? PR_LEMON : PR_INK, 2); // sign board
  return v.snow(0.4, 83);
}
def('prop_topstation', { N: 48, col: [24, 20], outline: 'soft' }, () => vTopStation());
PROPS.topstation = {
  name: 'Top station', what: 'a cable-car top station beside the run: glass hall under a wide cyan roof, a cabin parked inside, haul ropes heading off down the valley to a tower',
  role: ['landmark'], size: [48, 40, 34], token: 'Ptop[@lat][:side]',
  opts: { side: 1 },
  pieces(o) {
    const sd = (o && o.side) < 0 ? -1 : 1, d = ((o && o.hw) || 60) + 50, out = [];
    out.push({ m: prM('prop_topstation'), ds: 0, dl: sd * d, rot: sd > 0 ? Math.PI / 2 : -Math.PI / 2, col: 20, sort: 'up' });
    out.push({ m: prM('prop_gondolacab1'), ds: 0, dl: sd * (d + 14), rot: Math.PI / 2, col: 0, sort: 'up', hang: 11 });
    out.push({ m: prM('prop_gondolatower'), ds: 0, dl: sd * (d + 260), rot: Math.PI / 2, col: 4, sort: 'up' });
    const A = [{ ds: 0, z: 22 }, { ds: 236, z: 44 }];
    for (const dsd of [-13.5, 13.5]) crossCables(out, dsd, 0, 236, u => liftZ(A, u));
    // the ropes leave away from the run: shift each cable piece out from the station's open end
    for (const pc of out) if (pc.m.name && pc.m.name.startsWith('cable')) { pc.dl = sd * (d + 24 + pc.dl); pc.rot = sd * Math.PI / 2; }
    return out;
  },
  clear(o) { const sd = (o && o.side) < 0 ? -1 : 1, d = ((o && o.hw) || 60) + 50; return sd > 0 ? [-40, 40, d - 30, d + 300] : [-40, 40, -d - 300, -d + 30]; },
};
