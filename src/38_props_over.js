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
  const half = crossHalf(o), P = half + 120;
  return { kind: 'train', half, P, car: 'prop_train', nCar: 4, hang: 0, z: TRESTLE_Z + 4, speed: 130, period: 13, gap: 30,
    anchors: [{ ds: -30, z: 0 }, { ds: 30, z: 0 }], span: [-30, 30], clear: [-30, 30, -P - 30, P + 30], carsAt: trainCars };
}
// the train runs out of one portal, across and into the other, then back the other way next pass
function trainCars(L, t, out) {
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
function vStiltHouse() {
  const v = new Vox(36, 40, 22);
  v.box(0, 0, 0, 36, 40, 2, (x, y, z) => z === 1 && x % 3 === 0 ? PR_TIMBD : PR_TIMB);   // platform
  for (const [x0, y0, x1, y1] of [[0, 0, 36, 1], [0, 39, 36, 40], [0, 0, 1, 40], [35, 0, 36, 40]]) v.box(x0, y0, 2, x1, y1, 4, PR_TIMB2); // rail
  v.box(4, 6, 2, 32, 34, 12, (x, y, z) => {
    const edge = x === 4 || x === 31 || y === 6 || y === 33;
    if (edge && z >= 5 && z <= 8 && ((x + y) % 7 < 3)) return 0xffd27a;                 // windows
    return z % 2 ? PR_TIMB2 : PR_TIMB;
  });
  v.box(15, 6, 2, 21, 7, 9, PR_TIMBD);                                              // door
  for (let z = 12; z < 21; z++) {
    const w = Math.round(lerp(18, 1, (z - 12) / 8));
    v.box(2, 20 - w, z, 34, 20 + w, z + 1, (x, y) => (y === 20 - w || y === 19 + w) ? 0x3a2a6a : 0x5a40a8);
  }
  v.box(24, 10, 12, 28, 14, 21, (x, y, z) => z > 18 ? PR_INK : 0x8a5a4a);            // chimney
  return v.snow(0.3, 47);
}
def('prop_stilthouse', { N: 48, outline: 'soft' }, () => vStiltHouse());
// a stilt: a log post with a knee brace and a hazard band. 6 x 6 x 26
function vStilt() {
  const v = new Vox(6, 6, 26);
  v.cyl(3, 3, 0, 26, t => lerp(2.4, 1.8, t), (x, y, z) => hashf(x, y, z) < 0.2 ? PR_TIMBD : PR_TIMB);
  v.box(1, 1, 0, 5, 5, 2, PR_CONC);
  return prHazard(v, 2);
}
def('prop_stilt', { N: 16, col: 2.5, outline: 'soft' }, () => vStilt());
const STILT_Z = 24;
PROPS.stilthouse = {
  name: 'Stilt house', what: 'a cabin up on log stilts over the snow: ride the 28-wide lane between the stilts, under the floor',
  role: ['overhead', 'shortcut-gate'], size: [36, 40, 22], token: 'Pstilts[@lat]',
  opts: {},
  pieces() {
    const out = [{ m: prM('prop_stilthouse'), ds: 0, dl: 0, rot: 0, col: 0, sort: 'up', hang: STILT_Z, fx: { kind: 'smoke', dx: 8, dz: 22 } }];
    for (const ds of [-15, 15]) for (const dl of [-17, 17]) out.push({ m: prM('prop_stilt'), ds, dl, rot: 0, col: 2.5, sort: 'up' });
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
    const half = crossHalf(o), F = half + 170, out = [];
    for (const d of [-F, -half, half, F]) out.push({ m: prM('prop_powerpylon'), ds: 0, dl: d, rot: 0, col: 5, sort: 'up' });
    const A = [{ ds: -F, z: 38 }, { ds: -half, z: 38 }, { ds: half, z: 38 }, { ds: F, z: 38 }];
    for (const ds of [-11, 0, 11]) crossCables(out, ds, -F, F, d => liftZ(A, d));
    for (const dl of [-half * 0.45, half * 0.45]) out.push({ m: prM('prop_markerball'), ds: 0, dl, rot: 0, col: 0, sort: 'up', hang: Math.round(liftZ(A, dl)) - 2 });
    return out;
  },
  clear(o) { const F = crossHalf(o) + 170; return [-24, 24, -F - 20, F + 20]; },
};

// ===== Chairlift crossing over the run =====
// towers either side of the piste, the haul rope going across, chairs riding over your head
function liftXSpec(o) {
  const half = crossHalf(o), F = half + 80;
  return { kind: 'chair', cross: true, half, anchors: [{ ds: -F, z: 13 }, { ds: -half, z: 35 }, { ds: half, z: 35 }, { ds: F, z: 13 }],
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
    for (const d of [-L.half, L.half]) out.push({ m: prM('prop_lifttower_bare'), ds: 0, dl: d, rot: Math.PI / 2, col: 3, sort: 'up' });
    out.push({ m: prM('prop_liftstation'), ds: 0, dl: A[0].ds - 8, rot: Math.PI / 2, col: 17, sort: 'up' });
    out.push({ m: prM('prop_liftstation'), ds: 0, dl: A[3].ds + 8, rot: -Math.PI / 2, col: 17, sort: 'up' });
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) crossCables(out, sd * L.dl, A[i].ds, A[i + 1].ds, d => liftZ(A, d));
    return out;
  },
  line(o) { return liftXSpec(o); },
};
