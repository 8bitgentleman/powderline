// ==== 48_hoodoo_0_kit.js ====
// Hoodoo: the fifth course. High noon in red-rock country: out of the pines, over a sandstone cliff band, down three
// braided glades, round a frozen creek town, through a turquoise ice slot, between hoodoo fins, and into a rock
// amphitheatre. Ideas only from one reference course (its beat strip and top map: room order, pacing, where it branches,
// seven shortcuts); every layout, model and name here is Powderline's own. Board: project files refcourses/board_hoodoo.jpg,
// design doc docs/courses/hoodoo.md.
//
// Each room is a file of its own (48_hoodoo_<n>_<id>.js) that registers itself here, so a lab course can ride it alone
// (#lab=hoodoo_<id>) and 48_hoodoo_9_course.js strings them together into the course. A room:
//   hoodooRoom({ id, name, rule, what, len, w, build })
//     id     short lowercase name: the room's Z name, the lab key hoodoo_<id>, the prefix of its own models (hd_<id>_*)
//     rule   its play rule (docs/course_method.md): route, surface, commit, jib...
//     what   what the player does differently in it, one or two sentences
//     len    its length along the run (ds 0..len); w the piste width it is entered at (default 260)
//     build() -> { room, ev }: room is a def.rooms entry (47_rooms.js), ev a list of [ds, 'tokens'] (40_course.js) laid
//            with hoodooSeq (a bend counts for its own length). Don't put the Z token in ev, the kit adds it.
// The shared look lives here too: the palette (HD), red sandstone pieces used by more than one room (hoodoo pillars,
// fin segments, a cliff length for the edges, boulders), and the ground paint of snow lying thin over sandstone.
// Visual language as everywhere: natural solids keep their own colours (red rock, turquoise ice); rails and rideable
// tops are the engine's lemon and cyan; red chevrons mean air.
const HOODOO = {}, HOODOO_ORDER = [];
function hoodooRoom(p) { if (HOODOO[p.id]) throw new Error('hoodoo room ' + p.id + ' twice'); HOODOO[p.id] = p; HOODOO_ORDER.push(p.id); }
const HD = {
  // red sandstone in strata: the body, a paler band, a deep band, and the white rim rock that caps the mesas
  red: [0xc0503a, 0xb24632, 0xca5c42], pale: [0xe0885a, 0xd67c50, 0xe8966a], deep: [0x8c3426, 0x7e2e22, 0x963a2c],
  rim: [0xf0dcc4, 0xe6cfb4], cap: [0x6e4a3e, 0x5e3e34, 0x7a5446], crack: 0x4a2620,
  // turquoise ice (the slot, the creek)
  tq: [0x3cc4cc, 0x30b2bc, 0x52d2d8], tqD: 0x1e8a9a, tqL: 0xa8ecee, tqW: 0xdcfafa,
  pine: [0x2a5a40, 0x24503a, 0x326848], bark: 0x6a3e2a,
  snow: 0xf7faff, snowB: 0xdde8f6, snowD: 0xbdcfe8, ink: 0x2a2436,
};
// a script from events [ds, tokens] (as 48_mountain_run.js runSeq): a bend or a straight among the tokens counts for its own length
function hoodooSeq(ev) {
  let at = 0, out = '';
  for (const [d, t] of ev.slice().sort((a, b) => a[0] - b[0])) {
    if (d < at - 4) throw new Error('hoodooSeq: ' + t + ' at ' + d + ' starts inside the bend before it, which ends at ' + (at | 0));
    if (d > at + 1) { out += ' s' + Math.round(d - at); at = d; }
    if (t) out += ' ' + t;
    for (const q of (t || '').matchAll(/(?:^|\s)(?:b-?\d*)?[lr](\d+):(\d+)/g)) at += +q[1] * Math.PI / 180 * +q[2];
    for (const q of (t || '').matchAll(/(?:^|\s)s(\d+)(?=\s|$)/g)) at += +q[1]; // a straight inside the tokens moves on too
  }
  return out.trim();
}
// the pines between rooms in a lab run
const HOODOO_LINK = { col: '#eef2fa', tint: 0.3, pat: 'cord', edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine', 'hd_boulder0'], d0: 14, rows: 3, gap: 22, skip: 0.25 }], clear: true };
// rooms in a row: ids, each in its own Z room, built once
function hoodooScript(ids, rooms) {
  const parts = [];
  for (const id of ids) {
    const p = HOODOO[id], b = p.build();
    rooms[id] = hoodooBotSolids(b.room); rooms[id].title = p.name;
    parts.push(`Z${id} ` + hoodooSeq([...b.ev, [p.len, '']]));
  }
  return parts.join(' ');
}
// the solid pieces a room stands near or on its piste, for the bots to steer round (51_bots.js botSolid): every obj whose
// model has a collider of 5 or more (not trees) and that is not look-only, within 260 of the centre line. ride: a rail runs
// along its top (a fin), so a bot heading for a rail may ride over it. br: the radius the bots keep from it, where the
// default would leave no way between close neighbours (a row of slalom pillars); near: the bots only heed it when it is
// close (rows of gates one behind another, where the far rows' pushes would undo the near one's)
function hoodooBotSolids(room) {
  if (room.botSolids || !Array.isArray(room.objs)) return room;
  room.botSolids = [];
  for (const q of room.objs) {
    const d = MODEL_DEFS[q.m], c = d && d.col; if (!c || (typeof c === 'number' && c < 5) || q.low || q.fl || Math.abs(q.lat) > 260) continue;
    room.botSolids.push({ ds: q.ds, lat: q.lat, r: q.br != null ? q.br : typeof c === 'number' ? c : Math.max(c[0], c[1]) * 0.7, ride: q.ride, near: q.near });
  }
  return room;
}
// one room alone for the lab: a short link of pines before it, a checkpoint at its door, a run-out after
function hoodooLab(id) {
  const p = HOODOO[id], rooms = { link: HOODOO_LINK };
  const script = `Zlink w${p.w || 260} g0.3 s700 c ` + hoodooScript([id], rooms) + ' Zlink2 w260 s900';
  rooms.link2 = HOODOO_LINK;
  return { id: 'lab_hoodoo_' + id, name: 'Hoodoo: ' + p.name, diff: 'Test', tod: 'day', seed: 83, cap: 8, rooms, script, blurb: p.what };
}

// ---------- ground: snow lying thin over sandstone ----------
// k 0..1 how much rock shows. The sandstone crops out in short ledges that follow the contours (across the run), where
// the wind has scoured the snow: patches past the piste edge only (on: on the piste, hw: half-width), more further out. Each ledge is a run of
// whole 4-unit cells with a pale lit lip on its uphill side and a darker face below, so it reads as a step of rock, not a
// stroke of paint. Writes into cs in place; returns true if it painted rock.
function hdRockShow(ds, lat, cs, on, hw, k, seed) {
  // off the piste only: on the riding surface the ledges read as stray brown lines (Matt, 2026-12-15)
  if (on) return false;
  seed = seed || 61;
  const out = clamp((Math.abs(lat) - (hw || 0)) / 60, 0, 1) * k;
  if (out <= 0.05) return false;
  const cd = Math.floor(ds / 4), cl = Math.floor(lat / 4);
  if (vnoise(cd * 0.035, cl * 0.06, seed + 1) < 0.72 - out * 0.22) return false; // the scoured patches
  // ledges every ~26 along the run, bent by a slow wobble across it; each 2 to 3 cells deep
  const u = cd + Math.round(5 * Math.sin(cl * 0.11 + seed) + 3 * vnoise(cl * 0.08, cd * 0.01, seed)), p = ((u % 7) + 7) % 7;
  if (p > 2) return false;
  if (vnoise(cd * 0.02, cl * 0.25, seed + 2) < 0.35) return false; // ledges break up along their length
  const c = p === 0 ? HD.rim[1] : p === 1 ? HD.red[(cl >> 2) & 1 ? 0 : 1] : HD.deep[1];
  cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255;
  return true;
}
// noon snow: white in the light, a little blue in the dips (no grey, and no sandy warmth)
function hdNoon(cs, ds, lat) {
  const n = vnoise(ds * 0.01, lat * 0.012, 67) - 0.5;
  cs[0] = Math.min(255, cs[0] + n * 6); cs[1] = Math.min(255, cs[1] + n * 5); cs[2] = Math.min(255, cs[2] + 1 + n * 7);
}

// ---------- shared models ----------
// strata colour at height z (bands of 5 with a thin pale line), the same on every red-rock model so they read as one rock
function hdStrata(z, x, seed) {
  const b = Math.floor(z / 5), u = z % 5;
  if (u === 0 && hashf(b, seed, 71) < 0.55) return mtPick(HD.pale, b + (x >> 3), seed);
  const t = hashf(b, seed, 72);
  return t < 0.22 ? mtPick(HD.deep, b + (x >> 3), seed) : t < 0.36 ? mtPick(HD.pale, b + (x >> 3), seed + 1) : mtPick(HD.red, b + (x >> 3), seed + 2);
}
// hoodoo: a tall pillar of soft red rock under a harder dark cap. The shaft waists in and bulges out band by band (each
// band erodes its own amount), snow sits on every ledge it steps in at and as a thick cap on top, a drift at its foot.
// H tall, r its widest radius. Looks the same from every side (few angles)
function vHdHoodoo(H, r, seed) {
  const S = Math.ceil(r * 2 + 6), v = new Vox(S, S, H + 4), c = S / 2;
  const capZ = H - 7, rad = (z) => {
    if (z >= capZ) return r + 1.2 - (z - capZ) * 0.25; // the cap: wider than the shaft under it
    const b = Math.floor(z / 5), t = z / capZ;
    return Math.max(2.6, r * (0.95 - 0.35 * Math.sin(t * Math.PI * 0.9 + 0.3) * (0.7 + hashf(b, seed, 73) * 0.6)) + (hashf(b, seed, 74) - 0.5) * 1.8);
  };
  for (let z = 0; z < H; z++) {
    const rr = rad(z);
    v.cyl(c, c, z, z + 1, rr, (x, y) => {
      if (z >= capZ) return z === capZ ? HD.cap[1] : mtPick(HD.cap, Math.floor(Math.atan2(y - c, x - c) * 3), seed);
      const a = Math.atan2(y + 0.5 - c, x + 0.5 - c);
      if (Math.abs(Math.sin(a * 3 + seed)) < 0.06 && hashf(Math.floor(z / 3), seed, 75) < 0.5) return HD.crack; // vertical cracks
      return hdStrata(z, Math.floor(a * 4 + 9), seed);
    });
  }
  // snow: on top of the cap (thick, rounded) and on any ledge where the band above steps in
  for (let z = 1; z < H; z++) {
    const below = rad(z - 1), here = rad(z);
    if (z === H - 1 || here < below - 0.7) {
      v.cyl(c, c, z, z + 1, z === H - 1 ? below - 0.3 : below - 0.2, (x, y) => {
        const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
        return d > here - 0.2 || z === H - 1 ? (d > below - 1.2 ? HD.snowB : HD.snow) : null;
      }, 3);
    }
  }
  v.cyl(c, c, H, H + 2, (t) => r - 0.5 - t * 2.5, HD.snow, 3);
  // a drift at its foot, heaped on the uphill side
  v.ell(c - 2, c, 0, r + 3, r + 2, 3, (x, y, z) => z > 1 ? HD.snow : HD.snowB, 3);
  return v;
}
def('hd_hoodoo0', { N: 16, col: 8, outline: 'soft' }, () => vHdHoodoo(46, 8, 3));
def('hd_hoodoo1', { N: 16, col: 9, outline: 'soft' }, () => vHdHoodoo(60, 9, 7));
def('hd_hoodoo2', { N: 16, col: 7, outline: 'soft' }, () => vHdHoodoo(34, 7, 11));
def('hd_hoodoo3', { N: 16, col: 10, outline: 'soft' }, () => vHdHoodoo(72, 10, 17));

// fin segment: a length of a sandstone fin, a wall of rock along x (the run), 16 long and about 13 thick. Chained every 13
// they make one fin; tops differ so the chain reads as one ragged blade. A snow ledge along the top (h is its height).
// A circle of col 7 per segment is the fin's hit line.
function vHdFin(h, seed) {
  const L = 16, T = 17, v = new Vox(L, T, h + 3), c = T / 2;
  for (let x = 0; x < L; x++) {
    const top = h - Math.round(2 * Math.sin((x + seed) * 0.7) + hashf(x >> 2, seed, 76) * 2), half = 6.2 + 1.2 * Math.sin(x * 0.9 + seed);
    for (let z = 0; z < top; z++) {
      const w = half * (1 - 0.25 * Math.sin(z / top * Math.PI * 1.2)) + (z < 3 ? 1 : 0);
      for (let y = 0; y < T; y++) if (Math.abs(y + 0.5 - c) < w) v.set(x, y, z, Math.abs(y + 0.5 - c) > w - 1 && hashf(x, z >> 1, seed + 3) < 0.06 ? HD.crack : hdStrata(z, x, seed));
    }
    for (let y = 0; y < T; y++) if (Math.abs(y + 0.5 - c) < half - 0.5) { v.set(x, y, top, (y === 0 || y === T - 1) ? HD.snowB : HD.snow, 3); if (hashf(x, y, seed) < 0.6) v.set(x, y, top + 1, HD.snow, 3); }
  }
  return v;
}
for (let k = 0; k < 3; k++) def('hd_fin' + k, { N: 32, col: 7, outline: 'soft' }, () => vHdFin(16 + k * 3, 5 + k * 4));
// a tall fin segment for the scenery off the run: the same rock, twice the height
def('hd_fintall', { N: 32, col: 7, outline: 'soft' }, () => vHdFin(38, 23));

// red cliff: a 64 length of sandstone bluff for the edge of a room, chained end to end (an edge row with gap 64). The
// rock steps back in level benches as it climbs (sandstone weathers in ledges, not spikes), snow on every bench, the
// white rim rock on top and a mesa of snow behind. Front faces -y.
function vHdBluff(H, seed) {
  const W = 66, D = 46, v = new Vox(W, D, H + 2);
  const benches = 4, bh = Math.floor(H / benches);
  for (let x = 0; x < W; x++) {
    for (let b = 0; b < benches; b++) {
      const set = 4 + b * 7 + Math.round(2.5 * Math.sin(x * 0.12 + b * 1.7 + seed) + 1.5 * Math.sin(x * 0.41 + seed * 3)), z0 = b * bh, z1 = b === benches - 1 ? H : z0 + bh;
      for (let y = Math.max(0, set); y < D - 2 - (hashf(x >> 2, b, seed) * 3 | 0); y++) {
        for (let z = z0; z < z1; z++) {
          const crack = (x + b * 11 + seed) % 17 === 0 && y < set + 3;
          v.set(x, y, z, crack ? HD.crack : b === benches - 1 && z >= z1 - 3 ? mtPick(HD.rim, x >> 3, seed) : hdStrata(z, x, seed));
        }
        // snow on the bench, thicker where it is deep
        if (y > set + 1 || b === benches - 1) v.set(x, y, z1, y < set + 3 ? HD.snowB : HD.snow, 3);
      }
    }
  }
  return v;
}
def('hd_bluff0', { N: 48, col: [33, 22], outline: false, shadow: false }, () => vHdBluff(40, 3));
def('hd_bluff1', { N: 48, col: [33, 22], outline: false, shadow: false }, () => vHdBluff(52, 9));
def('hd_bluff2', { N: 48, col: [33, 22], outline: false, shadow: false }, () => vHdBluff(32, 14));

// boulder: a rounded block of red rock fallen from the bands above, strata still showing, snow on its back
function vHdBoulder(r, seed) {
  const S = Math.ceil(r * 2 + 4), v = new Vox(S, S, Math.ceil(r * 1.4) + 3), c = S / 2;
  v.ell(c, c, r * 0.45, r, r * 0.85, r * 0.75, (x, y, z) => hdStrata(z + seed * 3, x, seed));
  v.paint((x, y, z, col, top) => top ? (hashf(x, y, seed) < 0.8 ? HD.snow : HD.snowB) : null);
  return v;
}
def('hd_boulder0', { N: 16, col: 8, outline: 'soft' }, () => vHdBoulder(9, 2));
def('hd_boulder1', { N: 16, col: 11, outline: 'soft' }, () => vHdBoulder(12, 5));
def('hd_boulder2', { N: 16, col: 6, outline: 'soft' }, () => vHdBoulder(6, 8));

// ponderosa: a tall pine with an orange-red trunk showing under a high, open crown of snowy clumps (the rim's forest)
function vHdPonderosa(H, seed) {
  const v = new Vox(26, 26, H + 2), c = 13;
  v.cyl(c, c, 0, H - 6, (t) => 2.2 - t * 0.9, (x, y, z) => (z + x) % 5 === 0 ? 0x8a4a30 : hashf(x, z >> 1, seed) < 0.5 ? 0xb8643a : 0xa45632);
  for (let k = 0; k < 7; k++) {
    const z = H * 0.45 + k * H * 0.08, a = k * 2.4 + seed, rr = 9 - k * 0.9, cx = c + Math.cos(a) * 3, cy = c + Math.sin(a) * 3;
    v.ell(cx, cy, z, rr, rr * 0.9, 3.2, (x, y, zz) => zz > z + 1.2 ? (hashf(x, y, seed + k) < 0.7 ? HD.snow : HD.snowB) : mtPick(HD.pine, x + y * 3 + k, seed), 1);
  }
  return v;
}
def('hd_ponderosa0', { N: 16, col: 3, outline: 'soft' }, () => vHdPonderosa(44, 1));
def('hd_ponderosa1', { N: 16, col: 3, outline: 'soft' }, () => vHdPonderosa(54, 4));
