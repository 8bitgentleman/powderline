// ==== 48_town_dome.js ====
// Glass Dome Garden (town piece `dome`, rule: architecture, night). The last room of Winter Capital: the finish line
// comes right after it. Idea board: project files city/ideas_capital.png tile 18 (a run that winds through a wooded
// park and finishes at a big domed building). Ideas only: the park, the winter garden and every model are our own.
// As the player meets it (real ds):
//   0-1340     a snowy hedged park at night, winding on two berms. The hedge rows are low curved rails (lemon tops,
//              their ends clipped down so you ride straight on; tokens, a bar and a gap on them). A frozen pond is a braid
//              of fast ice down the left (t:ice), skaters at its rim; the bandstand stands in the right half with a gold
//              rail bowed round its railing; park lamps and snowy topiary along the paths.
//   1340-1600  the avenue: two hedge rails converge on the winter garden's entrance; the run narrows to the portico.
//   1600       the portico: three doorways between cast-iron piers (solid, hazard-banded feet) under a glass fanlight.
//   1600-2000  the west wing: a glass barrel vault (iron ribs overhead), three aisles split by tropical planter beds,
//              a tiled bench box down the middle aisle, a kicker left, a planter-edge rail right.
//   2000-2740  the rotunda: the room bulges out to a round hall under the tall ribbed dome (a lit lantern at its crown).
//              A gallery walkway runs round the inside of the glass wall both sides: its handrail is the high line (stair
//              up at the start, a gap, tokens and a bar on it). Down the middle the fountain kicker (K2) throws you over
//              the warm fountain; palm planter islands ring it.
//   2740-2980  the east wing: aisles again, out through the far portico.
//   2980-3400  the finish plaza: crowd both sides, lamps, an iron arch of lights; the course's finish follows.
// Play rule (architecture): the building decides the line. Glass walls (solid, chained along both edges from the
// portico on) make the dome a closed room; the portico's piers cut the run into three doors and the planter beds carry
// them on as aisles; in the rotunda the choice is the gallery (high, rails), the fountain air (middle) or the aisles
// between palms. The overhead ribs are look only (OB_OVER | OB_NOCOL): you ride under them.
// Models (all new, tn_dome_*): wall / wallb (iron-and-glass wall bay, plinth with hazard band, warm panes, plants
// inside; b has a lamp), bay<..> (roof bays generated from the room's own width: ribs, purlins, frosted lower panes,
// festoon bulbs, cut into 24-wide pieces), crown (the dome's lantern), pier (portico pier), porch (portico header with a
// lunette), pedi (the fanlight pediment over the middle door), palm (palm in a glazed planter), bed (tropical bed),
// fountain (tiered fountain), band (bandstand with a brass band), lamp (park lamp), hedge<h> / hedgeS (clipped hedge,
// rail and edge versions), topi (topiary in a pot), bench (park bench), gal<h> (gallery walkway piece), post (plaza arch post).
// Surprising: (1) the run bends in the park, and scriptSeq does not count a turn's length, so events are written in real
// ds and converted (tnDomeEv, as 48_town_apron.js does). (2) The walls and roof follow the run's real width: tnDomeHw
// replays the w tokens the way buildCourse eases them, so rails, walls and ribs all agree. (3) Room objs have no bot
// hints: the solids go onto C.F.botSolid (tnBotSolids). (4) LIGHT_SRC gets entries for the lamps, walls, palms,
// fountain, bandstand and crown.

const TN_DOME = { LEN: 3400, P1: 1600, P2: 2980, ROT0: 2000, ROTC: 2370, ROT1: 2740, WZ: 40, DOOR: 42, GAL: 26 };
// bends, real ds: [ds, token, length]
const TN_DOME_TURNS = [[220, 'br16:520'], [1060, 'bl22:560']].map(([d, t]) => { const m = t.match(/(\d+):(\d+)$/); return [d, t, +m[1] * Math.PI / 180 * +m[2]]; });
// width tokens, real ds (full widths)
const TN_DOME_W = [[0, 360], [1340, 240], [1620, 280], [2000, 340], [2060, 400], [2140, 440], [2440, 420], [2540, 360], [2620, 300], [2700, 280], [2740, 240], [3000, 360]];
// the half-width at real ds, replaying the w easing of buildCourse (40_course.js: linear over 240 from where it is)
const TN_DOME_HWT = (() => {
  const out = []; let hw = 180, hwT = 180, rate = 0, k = 0;
  for (let s = 0; s <= TN_DOME.LEN + 8; s += STEP) {
    while (k < TN_DOME_W.length && TN_DOME_W[k][0] <= s) { hwT = TN_DOME_W[k][1] / 2; rate = Math.abs(hwT - hw) / (240 / STEP); k++; }
    out.push(hw); hw += clamp(hwT - hw, -rate, rate);
  }
  return out;
})();
const tnDomeHw = (d) => { const f = clamp(d / STEP, 0, TN_DOME_HWT.length - 1.001), j = Math.floor(f); return lerp(TN_DOME_HWT[j], TN_DOME_HWT[j + 1], f - j); };
// the roof's apex over the run: the wings' barrel vault, the rotunda's dome rising round its centre
const tnDomeApex = (d) => { const u = (d - TN_DOME.ROTC) / 380; return 74 + (Math.abs(u) < 1 ? 50 * Math.sqrt(1 - u * u) : 0); };

// ---------- palette ----------
const TND = {
  iron: [0x2c4a3e, 0x24403a, 0x34574a], ironD: 0x1a2c26, cream: 0xfff1dc, creamD: 0xe8d6b8,
  warm: 0xffd27a, warmD: 0xf2a94e, pale: 0xffe9b8, frost: [0xcfe8f4, 0xbcdcec, 0xdcf0f8], frostD: 0x9cc4dc,
  leaf: [0x2a7a3a, 0x23692f, 0x3a9a48], leafL: 0x5ab85a, leafD: 0x1a4a26, hedge: [0x24563a, 0x1e4a32, 0x2c6444],
  teal: [0x2a8a8a, 0x247a7a, 0x34a0a0], terra: [0xc0603a, 0xb05530, 0xcc6c44], soil: 0x4a3020, trunk: [0x8a6a44, 0x7a5a3a, 0x9a7a52],
  stone: [0xc8c2d2, 0xb9b3c4, 0xd6d0de], water: 0x58d8e8, waterL: 0xa8f4ff, snow: 0xf7faff, snowB: 0xdde8f6, snowD: 0xbdcfe8,
  lemon: 0xffd84a, tang: 0xff8a3c, rose: 0xe8507a, ink: 0x2a2436, red: 0xd9403a, copper: [0x3a8a78, 0x327a6a, 0x46a08a],
};
const tnDomePick = (a, n, s) => a[(hashf(n, s, 13) * a.length) | 0];
// a thick snow cap: z0..z0+th over the cells where top(x, y) is true; the rim (a cell with an empty neighbour) is shaded
function tnDomeSnow(v, x0, y0, x1, y1, z0, th, inside) {
  const on = (x, y) => x >= x0 && x < x1 && y >= y0 && y < y1 && (!inside || inside(x, y));
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) {
    if (!on(x, y)) continue;
    const rim = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1), t = rim ? th - 1 : th;
    for (let k = 0; k < t; k++) v.set(x, y, z0 + k, rim ? (k === 0 ? TND.snowD : TND.snowB) : k === t - 1 ? (hashf(x >> 1, y >> 1, 5) < 0.12 ? 0xeef4ff : TND.snow) : TND.snowB, 3);
  }
}
// leafy plants in a bed: big paddle leaves, fronds and flowers, picked per plant (never per voxel)
function tnDomePlants(v, x0, y0, x1, y1, z0, hMax, seed) {
  const rnd = mulberry32(seed);
  const n = Math.max(2, Math.round((x1 - x0) * (y1 - y0) / 30));
  for (let j = 0; j < n; j++) {
    const cx = x0 + 1 + rnd() * (x1 - x0 - 2), cy = y0 + 1 + rnd() * (y1 - y0 - 2), h = hMax * (0.45 + 0.55 * rnd()), kind = rnd();
    const c = tnDomePick(TND.leaf, j, seed), cl = rnd() < 0.3 ? TND.leafL : c;
    v.line(cx, cy, z0, cx, cy, z0 + h * 0.6, TND.leafD);
    const nl = kind < 0.5 ? 5 : 3;
    for (let l = 0; l < nl; l++) { // leaves fanning out and drooping
      const a = l / nl * TAU + rnd(), L = 3 + rnd() * (kind < 0.5 ? 4 : 7);
      for (let t = 0; t <= 1.001; t += 0.1) {
        const x = cx + Math.cos(a) * L * t, y = cy + Math.sin(a) * L * t, z = z0 + h * (0.55 + 0.45 * Math.sin(t * Math.PI * 0.8)) - (kind < 0.5 ? 0 : t * t * 4);
        v.set(x, y, z, t > 0.6 ? cl : c); if (kind >= 0.5 && t > 0.2 && t < 0.9) { v.set(x - Math.sin(a), y + Math.cos(a), z, c); v.set(x + Math.sin(a), y - Math.cos(a), z, c); }
      }
    }
    if (rnd() < 0.55) { const fc = [TND.red, TND.lemon, TND.rose, TND.tang][(rnd() * 4) | 0]; v.box(cx - 1, cy - 1, z0 + h * 0.7, cx + 1, cy + 1, z0 + h * 0.7 + 2, fc); }
  }
}

// ---------- models ----------
// An iron-and-glass wall bay of the winter garden: a stone plinth (hazard band: solid), cast-iron mullions every 6
// and transoms, warm lit panes below and frosted panes above, plants pressed to the glass inside (+y faces in),
// a cream cornice with a snow cap and icicles on the outside. b: an iron lamp bracket inside. 24 x 10 x 47
for (const b of [0, 1]) def('tn_dome_wall' + (b ? 'b' : ''), { N: 32, col: 6, outline: 'soft' }, () => {
  const v = new Vox(24, 10, 47), WZ = TN_DOME.WZ;
  v.box(0, 1, 0, 24, 9, 6, (x, y, z) => z === 5 ? TND.creamD : tnDomePick(TND.stone, (x >> 2) + z * 7 + (y > 4 ? 3 : 0), 21));
  for (let x = 0; x < 24; x++) for (let z = 6; z < WZ; z++) for (const y of [4, 5]) {
    const mull = x % 6 === 0, tr = z === 6 || z === 18 || z === 30 || z === WZ - 1;
    let c, f = 1;
    if (mull || tr) c = y === 4 ? tnDomePick(TND.iron, x + z, 4) : TND.ironD;
    else {
      const pane = ((x / 6) | 0) + ((z - 6) / 12 | 0) * 4;
      if (z < 18) { c = hashf(pane, 1, 22) < 0.75 ? (z > 15 ? TND.warmD : TND.warm) : TND.pale; f = 2; }
      else if (z < 30) { const lit = hashf(pane, 2, 22) < 0.45; c = lit ? TND.pale : tnDomePick(TND.frost, pane, 23); f = lit ? 2 : 1; }
      else c = (x + z) % 7 === 0 ? 0xeef8ff : tnDomePick(TND.frost, pane, 24);
      if (y === 5 && f === 2) c = shadeCol(c, 0.92);
    }
    v.set(x, y, z, c, f);
  }
  // the ironwork's lacy spandrel in each pane's top corners, and a cream rosette where mullion meets transom
  for (let x = 0; x < 24; x += 6) for (const z of [18, 30]) { v.set(x, 3, z, TND.cream); v.set(x + 1, 4, z - 1, TND.iron[2]); v.set(x + 5, 4, z - 1, TND.iron[2]); }
  // plants inside, against the glass
  tnDomePlants(v, 0, 6, 24, 10, 6, 16, 31 + b);
  // snow on the outer transom ledges, icicles under the cornice
  for (let x = 0; x < 24; x++) { if (x % 6) { v.set(x, 3, 19, TND.snowB, 3); v.set(x, 3, 31, TND.snowB, 3); } }
  v.box(0, 1, WZ, 24, 9, WZ + 2, (x, y, z) => z === WZ ? TND.creamD : TND.cream);
  v.box(0, 0, WZ + 1, 24, 1, WZ + 2, TND.iron[1]); // gutter
  tnDomeSnow(v, 0, 0, 24, 10, WZ + 2, 4);
  for (let x = 1; x < 24; x += 2) if (hashf(x, 3, 25) < 0.5) for (let k = 0; k < 1 + ((hashf(x, 4, 25) * 3) | 0); k++) v.set(x, 0, WZ - k, 0xe8fbff, 3);
  if (b) { // the lamp bracket, inside
    v.box(11, 6, 22, 13, 9, 23, TND.ironD); v.box(11, 7, 17, 13, 9, 22, TND.ironD);
    v.box(10, 7, 14, 14, 10, 18, (x, y, z) => (x === 10 || x === 13) && z < 17 ? TND.ironD : TND.warm, 2); v.box(10, 7, 18, 14, 10, 19, TND.ironD);
  }
  return prHazard(v, 3);
});

// Roof bays: the ribs, purlins and lower panes between two ribs, built from the run's own width at each rib (h: the
// rib's half span, a: its apex, wz the wall top it springs from), cut into 24-wide pieces across the run so each piece
// draws near where it stands. Ribs are dark iron with a cream bead and a string of warm bulbs underneath; the purlins
// carry snow; the lowest band is frosted glass. Ends: rib at x=0 (and at x=sx if last).
const TN_DOME_BAYS = {};
function tnDomeBay(o) {
  const key = [o.sx, o.h0, o.a0, o.h1, o.a1, o.wz, o.last ? 1 : 0, o.glass ? 1 : 0, o.lite ? 1 : 0].join('_');
  if (TN_DOME_BAYS[key]) return TN_DOME_BAYS[key];
  const vox = [], P = (th, h, a) => [-h * Math.cos(th), o.wz + (a - o.wz) * Math.sin(th)];
  const put = (x, l, z, c, f) => vox.push([x, l, z, c, f || 1]);
  const rib = (x, h, a) => {
    let last = null, arc = 0;
    for (let th = 0; th <= Math.PI + 1e-6; th += 0.0025) {
      const [l, z] = P(th, h, a), q = [Math.round(x), Math.floor(l), Math.round(z)];
      if (last && q[1] === last[1] && q[2] === last[2]) continue;
      if (last) arc += Math.hypot(q[1] - last[1], q[2] - last[2]);
      last = q;
      put(q[0], q[1], q[2], tnDomePick(TND.iron, (arc / 6) | 0, 41)); put(q[0], q[1], q[2] + 1, o.lite ? TND.ironD : TND.cream);
      if (o.lite || o.glass) put(q[0] + (x ? -1 : 1), q[1], q[2], TND.iron[1]);
      const bs = o.lite ? 6 : 16;
      if (Math.round(arc) % bs === 0 && z > (o.lite ? 4 : o.wz + 4)) put(q[0], q[1], q[2] - 1, (Math.round(arc / bs) & 1) ? (o.lite ? TND.lemon : TND.warm) : TND.pale, 2);
      if (o.lite) put(q[0], q[1], q[2] + 2, TND.iron[2]);
      if (!o.lite && Math.abs(Math.cos(th)) < 0.55 && hashf(q[1], q[0], 43) < 0.5) put(q[0], q[1], q[2] + 2, TND.snow, 3);
    }
  };
  rib(0, o.h0, o.a0); if (o.last) rib(o.sx, o.h1, o.a1);
  if (o.glass) {
    // purlins: lines from rib to rib at fixed fractions of the arch, snow on the flatter ones
    const TH = [0.08, 0.22, 0.42, 0.66, 0.98].flatMap(t => [t, Math.PI - t]); // the crown is left open so the run reads
    for (const th of TH) {
      const [l0, z0] = P(th, o.h0, o.a0), [l1, z1] = P(th, o.h1, o.a1), n = o.sx * 2;
      for (let k = 1; k < n; k++) {
        const t = k / n, x = Math.round(o.sx * t), l = Math.floor(lerp(l0, l1, t)), z = Math.round(lerp(z0, z1, t));
        put(x, l, z, TND.ironD);
        if (Math.sin(th) > 0.6 && hashf(x >> 1, l, 47) < 0.55) put(x, l, z + 1, TND.snowB, 3);
      }
    }
    // the lowest band: frosted panes, a snow drift on each pane's foot (one tone per pane)
    for (let x = 1; x < o.sx; x++) for (let th = 0.0; th < 0.42; th += 0.004) for (const sd of [1, -1]) {
      const t = x / o.sx, h = lerp(o.h0, o.h1, t), a = lerp(o.a0, o.a1, t), [l0, z] = P(th, h, a), l = sd > 0 ? l0 : -l0;
      const pane = (th < 0.22 ? 0 : 1) + 2 * ((x / 14) | 0), drift = th < 0.05 + 0.03 * hashf(x >> 1, sd, 48) || (th > 0.22 && th < 0.25);
      put(x, Math.floor(l), Math.round(z), drift ? TND.snowB : tnDomePick(TND.frost, pane + (sd > 0 ? 9 : 0), 49), drift ? 3 : 1);
    }
  }
  // cut into pieces 24 across
  const segs = {};
  for (const q of vox) { const k = Math.floor(q[1] / 24); (segs[k] = segs[k] || []).push(q); }
  const out = [];
  for (const k in segs) {
    const name = 'tn_dome_bay' + key + '_' + k, L = segs[k];
    if (!MODEL_DEFS[name]) {
      let zt = 0; for (const q of L) zt = Math.max(zt, q[2]);
      def(name, { N: 16, col: 0 }, () => { const v = new Vox(o.sx + 2, 24, zt + 2); for (const [x, l, z, c, f] of L) v.set(x, l - k * 24, z, c, f); return v; });
    }
    out.push({ m: name, lat: k * 24 + 12 });
  }
  return (TN_DOME_BAYS[key] = out);
}

// The dome's crown: an iron lantern ring glazed warm, a little cupola with a snow cap and a lemon finial. 36 x 36 x 28
def('tn_dome_crown', { N: 32, col: 0 }, () => {
  const v = new Vox(36, 36, 28), c = 17.5;
  for (let x = 0; x < 36; x++) for (let y = 0; y < 36; y++) {
    const r = Math.hypot(x + 0.5 - c - 0.5, y + 0.5 - c - 0.5), a = Math.atan2(y - c, x - c), sec = Math.floor((a + Math.PI) / TAU * 16);
    if (r < 17 && r >= 15) for (let z = 0; z < 3; z++) v.set(x, y, z, z === 2 ? TND.cream : TND.iron[0]);
    const spoke = Math.abs(((a + Math.PI) / TAU * 16) - sec - 0.5) > 0.38;
    if (r < 13.4 && r >= 12) for (let z = 3; z < 13; z++) v.set(x, y, z, spoke || z === 3 || z === 12 ? TND.ironD : (z < 8 ? TND.warm : TND.pale), spoke || z === 3 || z === 12 ? 1 : 2);
    if (r < 13.4 && r >= 8) v.set(x, y, 13, r > 12.4 || spoke ? TND.cream : (sec & 1 ? TND.warm : TND.pale), r > 12.4 || spoke ? 1 : 2);
    if (r < 8) { const zt = 14 + Math.round(6 * Math.sqrt(Math.max(0, 1 - (r / 8) ** 2))); for (let z = 13; z <= zt; z++) v.set(x, y, z, z === zt && r < 6 ? TND.snow : tnDomePick(TND.copper, sec, 51), z === zt && r < 6 ? 3 : 1); }
    if (r < 15 && r >= 13 && (sec & 1)) v.set(x, y, 2, TND.warmD, 2); // bulbs round the ring
  }
  v.box(17, 17, 21, 19, 19, 26, TND.ironD); v.box(16, 16, 25, 20, 20, 27, TND.lemon, 2);
  return v;
});

// A portico pier: clustered cast-iron columns on a stone foot (hazard band), a cream capital, a lantern on top. 14 x 14 x 40
def('tn_dome_pier', { N: 24, col: 9, outline: 'soft' }, () => {
  const v = new Vox(14, 14, 42);
  v.box(1, 1, 0, 13, 13, 7, (x, y, z) => z === 6 ? TND.creamD : tnDomePick(TND.stone, (x + y >> 2) + z, 61));
  for (const [cx, cy] of [[4, 4], [10, 4], [4, 10], [10, 10]]) v.cyl(cx, cy, 7, 30, 2, (x, y, z) => z % 6 === 0 ? TND.cream : tnDomePick(TND.iron, z >> 2, 62));
  v.box(5, 5, 7, 9, 9, 30, TND.iron[1]);
  v.box(1, 1, 30, 13, 13, 33, (x, y, z) => z === 31 && (x + y) % 3 === 0 ? TND.lemon : TND.cream);
  v.box(0, 0, 33, 14, 14, 34, TND.iron[0]);
  tnDomeSnow(v, 0, 0, 14, 14, 34, 2);
  v.box(5, 5, 35, 9, 9, 40, (x, y, z) => (x === 5 || x === 8 || y === 5 || y === 8) && z < 39 && z > 35 ? TND.warm : TND.ironD, 2);
  v.box(5, 5, 40, 9, 9, 42, TND.snow, 3);
  return prHazard(v, 3);
});
// The portico header between the piers: an iron beam, a glazed lunette in each 24 (warm rays behind iron spokes), cream
// spandrels and cornice, snow on top. Hung (oz0), look only. 10 x 24 x 27
def('tn_dome_porch', { N: 24, col: 0 }, () => {
  const v = new Vox(10, 24, 27);
  for (let y = 0; y < 24; y++) for (let z = 0; z < 22; z++) {
    const r = Math.hypot(y + 0.5 - 12, z - 3), a = Math.atan2(z - 3, y + 0.5 - 12);
    let c = TND.cream, f = 1;
    if (z < 3) c = z === 2 ? TND.lemon : TND.iron[1];
    else if (r < 11) { const sp = Math.abs(((a / Math.PI * 7) % 1 + 1) % 1 - 0.5) > 0.38; c = r > 9.6 || sp || r < 2.5 ? TND.ironD : (r < 6 ? TND.warm : TND.pale); f = c === TND.ironD ? 1 : 2; }
    else if (z > 18) c = z === 19 ? TND.creamD : TND.cream;
    else c = (y + z) % 5 === 0 ? TND.creamD : TND.cream;
    for (const x of [4, 5]) v.set(x, y, z, c, x === 5 && f === 2 ? 2 : f);
  }
  v.box(2, 0, 21, 8, 24, 23, TND.cream);
  tnDomeSnow(v, 2, 0, 8, 24, 23, 4);
  for (let y = 0; y < 24; y += 2) if (hashf(y, 1, 63) < 0.5) v.set(3, y, 1, 0xe8fbff, 3);
  return v;
});
// The fanlight pediment over the middle door: a half wheel of glass, warm and lemon rays between iron spokes round our
// own eight-point star in a cream ring, a cream frame with a snow cap on the arc. Hung, look only. 10 x 88 x 48
def('tn_dome_pedi', { N: 24, col: 0 }, () => {
  const v = new Vox(10, 88, 48), cy = 44, R = 42;
  for (let y = 0; y < 88; y++) for (let z = 0; z < 46; z++) {
    const r = Math.hypot(y + 0.5 - cy, z + 0.5), a = Math.atan2(z + 0.5, y + 0.5 - cy);
    if (r > R + 1) continue;
    let c, f = 1;
    if (r > R - 3) c = r > R - 1 ? TND.creamD : TND.cream;
    else if (r < 9) { const s8 = Math.abs(Math.cos(4 * (a + Math.PI / 8))); c = r < 2 ? TND.ink : r < 4 + 4 * s8 ? TND.lemon : TND.cream; f = c === TND.lemon ? 2 : 1; }
    else if (r < 11) c = TND.iron[0];
    else { const sec = Math.floor(a / Math.PI * 13), edge = Math.abs((a / Math.PI * 13) - sec - 0.5) > 0.4; c = edge || Math.abs(r - 26) < 0.8 ? TND.ironD : sec & 1 ? (r < 26 ? TND.lemon : TND.warm) : (r < 26 ? TND.pale : TND.warmD); f = c === TND.ironD ? 1 : 2; }
    for (const x of [4, 5]) v.set(x, y, z, c, f);
  }
  for (let y = 0; y < 88; y++) for (let z = 1; z < 48; z++) { // snow lies on the arc's top
    const r = Math.hypot(y + 0.5 - cy, z - 0.5); if (r < R + 1 && Math.hypot(y + 0.5 - cy, z + 0.5) >= R + 1 && z > 8) for (let k = 0; k < (z > 30 ? 3 : 2); k++) for (const x of [3, 4, 5, 6]) v.set(x, y, z + k, k ? TND.snow : TND.snowB, 3);
  }
  return v;
});

// A palm in a glazed planter: an octagonal teal-tiled tub (hazard band at the foot: solid), a cream rim, ferns and
// flowers round a ringed trunk that leans a little, a crown of nine drooping fronds and a cluster of nuts. 30 x 30 x 62
def('tn_dome_palm', { N: 32, col: 12, outline: 'soft' }, () => {
  const v = new Vox(30, 30, 62), c = 15;
  const oct = (x, y, r) => Math.max(Math.abs(x + 0.5 - c), Math.abs(y + 0.5 - c), (Math.abs(x + 0.5 - c) + Math.abs(y + 0.5 - c)) * 0.72) <= r;
  for (let x = 0; x < 30; x++) for (let y = 0; y < 30; y++) for (let z = 0; z < 12; z++) {
    if (!oct(x, y, 11 - (z < 2 ? 0 : 0))) continue;
    const rim = !oct(x, y, 10);
    v.set(x, y, z, z >= 10 ? (rim ? TND.cream : TND.soil) : rim ? (z === 5 ? TND.lemon : tnDomePick(TND.teal, ((x + y) >> 2) + (z >> 2) * 3, 71)) : TND.soil);
  }
  tnDomePlants(v, 6, 6, 24, 24, 11, 9, 72);
  // the trunk: rings every three, leaning toward +x as it climbs
  const tx = (z) => c + 3 * ((z - 11) / 38) ** 2, ty = (z) => c - 1.5 * ((z - 11) / 38);
  for (let z = 11; z < 50; z++) v.cyl(tx(z), ty(z), z, z + 1, z < 16 ? 2.6 : 2, z % 3 === 0 ? TND.trunk[1] : tnDomePick(TND.trunk, (z / 3) | 0, 73));
  const cx = tx(49), cyy = ty(49);
  for (let k = 0; k < 9; k++) { // fronds: rise then droop, leaflets either side, lighter at the tip
    const a = k / 9 * TAU + 0.3, L = 14 + (k % 3) * 2, fc = tnDomePick(TND.leaf, k, 74);
    for (let t = 0; t <= 1.001; t += 0.035) {
      const r = L * t, x = cx + Math.cos(a) * r, y = cyy + Math.sin(a) * r, z = 50 + 7 * t - 15 * t * t;
      v.set(x, y, z, t > 0.75 ? TND.leafL : fc);
      if (t > 0.12) { const w = 2.5 * Math.sin(t * Math.PI); for (const s of [-1, 1]) v.set(x - Math.sin(a) * s * w, y + Math.cos(a) * s * w, z - w * 0.6, fc); }
    }
  }
  v.box(cx - 1, cyy - 1, 46, cx + 2, cyy + 2, 49, 0x8a5a2a); v.set(cx, cyy, 50, TND.leafD);
  return prHazard(v, 3);
});
// A tropical bed: a long low tiled planter (hazard band: solid), cream coping, banana paddles, ginger and lemon blooms. 26 x 16 x 24
def('tn_dome_bed', { N: 32, col: 9, outline: 'soft' }, () => {
  const v = new Vox(26, 16, 24);
  v.box(1, 1, 0, 25, 15, 8, (x, y, z) => z === 7 ? TND.cream : z === 3 ? TND.lemon : tnDomePick(TND.terra, ((x + y) >> 2) + (z >> 2) * 5, 81));
  v.box(2, 2, 7, 24, 14, 8, TND.soil);
  tnDomePlants(v, 2, 2, 24, 14, 8, 15, 82);
  // two banana paddles, the bed's silhouette from the run
  for (const [bx, by, a] of [[7, 8, 0.6], [19, 8, 3.6]]) {
    v.line(bx, by, 8, bx, by, 16, TND.leafD);
    for (let t = 0; t <= 1; t += 0.06) { const x = bx + Math.cos(a) * 8 * t, y = by + Math.sin(a) * 8 * t, z = 16 + 4 * t - 6 * t * t; for (let w = -1.5; w <= 1.5; w += 0.5) v.set(x - Math.sin(a) * w, y + Math.cos(a) * w, z, Math.abs(w) > 1 ? TND.leaf[2] : TND.leafL); }
  }
  return prHazard(v, 3);
});
// The fountain in the rotunda: a round basin (cream stone, a teal tile band, lemon bulbs round the rim, a hazard band at
// the foot: solid), lit water, a pedestal with a wide lower bowl spilling a curtain, a slim column, an upper bowl and a
// lemon finial, jets arcing out. 60 x 60 x 44
def('tn_dome_fountain', { N: 32, col: 26, outline: 'soft' }, () => {
  const v = new Vox(60, 60, 44), c = 30;
  for (let x = 0; x < 60; x++) for (let y = 0; y < 60; y++) {
    const r = Math.hypot(x + 0.5 - c, y + 0.5 - c), a = Math.atan2(y + 0.5 - c, x + 0.5 - c);
    if (r > 28) continue;
    if (r > 25) { for (let z = 0; z < 9; z++) v.set(x, y, z, z === 8 ? (r > 27 ? TND.creamD : TND.cream) : z >= 4 && z <= 5 ? tnDomePick(TND.teal, Math.floor((a + 4) * 6), 91) : tnDomePick(TND.stone, Math.floor((a + 4) * 4) + z, 92)); if (Math.round((a + Math.PI) / TAU * 24 * 4) % 4 === 0 && r > 26) v.set(x, y, 9, TND.lemon, 2); }
    else { // water: rings round the bowl's fall
      const ring = Math.abs(r - 17 - 1.5 * Math.sin(a * 5)) < 0.8 || Math.abs(r - 21) < 0.6;
      for (let z = 0; z < 5; z++) v.set(x, y, z, z === 4 ? (ring ? TND.waterL : TND.water) : 0x2a6a8a, z === 4 ? 2 : 1);
    }
    if (r < 14 && r > 12) for (let z = 17; z < 21; z++) v.set(x, y, z, z === 20 ? TND.cream : tnDomePick(TND.stone, Math.floor((a + 4) * 3), 93));
    if (r <= 12) v.set(x, y, 19, r > 10 ? TND.waterL : TND.water, 2);
    if (r < 13 && r > 11.5 && hashf(Math.floor((a + 4) * 9), 1, 94) < 0.55) for (let z = 5; z < 17; z++) if (hashf(Math.floor((a + 4) * 9), z, 95) < 0.7) v.set(x, y, z, z % 3 ? TND.waterL : TND.water, 2);
    if (r < 7 && r > 5.5) for (let z = 31; z < 34; z++) v.set(x, y, z, z === 33 ? TND.cream : TND.stone[0]);
    if (r <= 5.5) v.set(x, y, 32, TND.waterL, 2);
  }
  v.cyl(c, c, 4, 17, 4, (x, y, z) => z % 4 === 0 ? TND.cream : tnDomePick(TND.stone, z >> 2, 96));
  v.cyl(c, c, 20, 31, 2, (x, y, z) => z === 25 ? TND.lemon : TND.cream);
  v.cyl(c, c, 34, 40, (t) => 2.4 - t * 1.6, TND.lemon, 2); v.box(c, c, 40, c + 1, c + 1, 43, TND.waterL, 2);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; for (let t = 0; t <= 1; t += 0.05) v.set(c + Math.cos(a) * (6 + 9 * t), c + Math.sin(a) * (6 + 9 * t), 34 + 8 * t - 14 * t * t, TND.waterL, 2); }
  return prHazard(v, 3);
});
// The bandstand: an octagonal stone plinth (hazard band), lemon railing, eight slim iron posts, a scalloped cream valance,
// an ogee roof in weathered copper under deep snow, a lemon finial, a lamp hung in the middle and a brass band of four
// (lemon horns) on the boards. 48 x 48 x 58
def('tn_dome_band', { N: 48, col: 22, outline: 'soft' }, () => {
  const v = new Vox(48, 48, 58), c = 24;
  const oct = (x, y, r) => Math.max(Math.abs(x + 0.5 - c), Math.abs(y + 0.5 - c), (Math.abs(x + 0.5 - c) + Math.abs(y + 0.5 - c)) * 0.72) <= r;
  for (let x = 0; x < 48; x++) for (let y = 0; y < 48; y++) {
    if (oct(x, y, 20)) for (let z = 0; z < 7; z++) v.set(x, y, z, z === 6 ? (oct(x, y, 19) ? ((x >> 1) & 1 ? 0xb98a5e : 0xae7f54) : TND.cream) : tnDomePick(TND.stone, ((x + y) >> 2) + z * 3, 101));
    if (oct(x, y, 19) && !oct(x, y, 18)) { for (let z = 7; z < 11; z++) if (z === 10 || (x + y + z) % 3 === 0) v.set(x, y, z, TND.lemon); }
  }
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + Math.PI / 8, px = c + Math.cos(a) * 17, py = c + Math.sin(a) * 17; v.box(px - 0.5, py - 0.5, 7, px + 1, py + 1, 32, (x, y, z) => z % 8 === 0 ? TND.cream : TND.iron[0]); }
  for (let x = 0; x < 48; x++) for (let y = 0; y < 48; y++) {
    if (!oct(x, y, 22)) continue;
    const r = Math.max(Math.abs(x + 0.5 - c), Math.abs(y + 0.5 - c), (Math.abs(x + 0.5 - c) + Math.abs(y + 0.5 - c)) * 0.72);
    if (r > 20.5) { const sc = ((Math.round(Math.atan2(y - c, x - c) * 12)) & 1); for (let z = sc ? 29 : 30; z < 33; z++) v.set(x, y, z, z === 32 ? TND.creamD : TND.cream); }
    const top = 33 + Math.round(14 * Math.pow(Math.max(0, 1 - r / 22), 0.75) + 3 * Math.sin(Math.max(0, 1 - r / 22) * Math.PI));
    const sn = r < 9 || (r < 17 && hashf(((Math.atan2(y - c, x - c) + 4) * 5) | 0, (r / 3) | 0, 103) < 0.45);
    for (let z = 33; z <= top; z++) v.set(x, y, z, sn && z === top ? (r > 14 ? TND.snowB : TND.snow) : (r > 20.5 ? TND.cream : tnDomePick(TND.copper, ((Math.atan2(y - c, x - c) + 4) * 4) | 0, 102)), sn && z === top ? 3 : 1);
  }
  v.box(23, 23, 50, 25, 25, 56, TND.lemon); v.box(22, 22, 52, 26, 26, 54, TND.lemon, 2);
  v.box(23, 23, 26, 25, 25, 33, TND.ironD); v.box(22, 22, 23, 26, 26, 26, TND.warm, 2);
  [[17, 19, 0, 1], [29, 18, 1, 2], [18, 29, 2, 0], [29, 28, 3, 3]].forEach(([px, py, i, k]) => {
    mtStamp(v, vPerson(i + 3, i & 1, { shirt: [0xd9403a, 0x2a2436, 0xd9403a, 0x2a2436][i], hat: TND.ink }), px, py, 7, k);
    v.box(px + 1, py - 1, 13, px + 4, py + 1, 16, TND.lemon); // the horn
  });
  return prHazard(v, 3);
});
// A park lamp: a hazard-banded foot, a fluted iron post with a cream collar, a cross arm with two glazed lanterns, snow
// on their caps. 13 x 5 x 32
def('tn_dome_lamp', { N: 16, col: 1.8 }, () => {
  const v = new Vox(13, 5, 32);
  v.box(4, 0, 0, 9, 5, 3, TND.ink); v.box(5, 1, 3, 8, 4, 6, TND.iron[1]);
  v.box(6, 2, 6, 7, 3, 24, (x, y, z) => z === 12 ? TND.cream : TND.iron[z & 1]);
  v.box(1, 2, 23, 12, 3, 24, TND.iron[0]); v.set(6, 2, 25, TND.iron[0]);
  for (const lx of [1, 9]) {
    v.box(lx, 1, 17, lx + 3, 4, 22, (x, y, z) => (x === lx + 1 && y === 2) || z === 17 ? TND.ironD : TND.warm, 2);
    v.box(lx, 1, 22, lx + 3, 4, 23, TND.ironD); v.box(lx, 1, 23, lx + 3, 4, 24, TND.snow, 3);
  }
  v.box(5, 2, 24, 8, 3, 26, TND.snow, 3);
  return prHazard(v, 3);
});
// A clipped hedge for a hedge rail: h tall (just under the rail's bar), rounded shoulders, leaf clumps 2 x 2, a thick snow
// top. Laid along a rail (low: drawn under it, no collision). 12 x 9 x h+3
for (let h = 2; h <= 8; h++) def('tn_dome_hedge' + h, { N: 24, col: 0 }, () => {
  const v = new Vox(12, 9, h + 3);
  for (let x = 0; x < 12; x++) for (let y = 0; y < 9; y++) {
    const e = Math.min(y, 8 - y), top = h - (e === 0 ? 1 : 0);
    for (let z = 0; z < top; z++) v.set(x, y, z, z === 0 ? TND.leafD : tnDomePick(TND.hedge, (x >> 1) + 7 * (y >> 1) + 31 * (z >> 1), 111));
  }
  tnDomeSnow(v, 0, 1, 12, 8, h, h > 4 ? 3 : 2);
  return v;
});
// The same hedge as a solid edge row along the park's sides: taller, not rideable, so its foot carries the hazard band. 24 x 12 x 14
def('tn_dome_hedgeS', { N: 24, col: 7 }, () => {
  const v = new Vox(24, 12, 14);
  for (let x = 0; x < 24; x++) for (let y = 0; y < 12; y++) {
    const e = Math.min(y, 11 - y), top = 11 - (e === 0 ? 2 : e === 1 ? 1 : 0);
    for (let z = 0; z < top; z++) v.set(x, y, z, tnDomePick(TND.hedge, (x >> 1) + 7 * (y >> 1) + 31 * (z >> 1), 112));
  }
  tnDomeSnow(v, 0, 1, 24, 11, 10, 3, (x, y) => !(Math.min(y, 11 - y) === 1 && hashf(x >> 2, y, 113) < 0.4));
  return prHazard(v, 2);
});
// Topiary: a stone urn (hazard band), a spiral-clipped cone of box, snow caught on each turn. 12 x 12 x 26
def('tn_dome_topi', { N: 24, col: 4 }, () => {
  const v = new Vox(12, 12, 26);
  v.cyl(6, 6, 0, 6, (t) => 4 + t * 1.5, (x, y, z) => z === 5 ? TND.cream : tnDomePick(TND.stone, z, 121));
  for (let z = 6; z < 24; z++) {
    const t = (z - 6) / 18, r = 5 * (1 - t) + 0.5;
    v.cyl(6, 6, z, z + 1, r, (x, y) => { const a = Math.atan2(y - 6, x - 6), gr = Math.sin(a + z * 0.9) > 0.55; return gr ? TND.leafD : tnDomePick(TND.hedge, z >> 1, 122); });
    for (let x = 0; x < 12; x++) for (let y = 0; y < 12; y++) { const a = Math.atan2(y + 0.5 - 6, x + 0.5 - 6), d = Math.hypot(x + 0.5 - 6, y + 0.5 - 6); if (Math.abs(d - r) < 0.8 && Math.sin(a + z * 0.9) > 0.85) v.set(x, y, z + 1, TND.snow, 3); }
  }
  v.box(5, 5, 24, 7, 7, 26, TND.snow, 3);
  return prHazard(v, 2);
});
// A gallery walkway piece: a deck dz up on a slim iron column, mosaic boards (cream and teal), iron lattice brackets back
// to the wall (+y), warm bulbs under the deck edge. Laid under the gallery rail (low). 24 x 16 x dz+2
for (let dz = 0; dz <= 14; dz += 2) def('tn_dome_gal' + dz, { N: 24, col: 0 }, () => {
  const v = new Vox(24, 16, dz + 3);
  for (let x = 0; x < 24; x++) for (let y = 2; y < 16; y++) v.set(x, y, dz, y === 2 ? TND.iron[0] : ((x >> 2) + (y >> 2)) & 1 ? TND.cream : TND.teal[0]);
  for (let x = 0; x < 24; x++) for (let y = 2; y < 16; y += 3) if (hashf(x >> 2, y, 131) < 0.3) v.set(x, y, dz + 1, TND.snowB, 3);
  if (dz >= 4) {
    for (const x of [2, 14]) v.box(x, 3, 0, x + 2, 5, dz, (xx, y, z) => z % 5 === 0 ? TND.cream : TND.iron[1]);
    for (let x = 0; x < 24; x++) { const z = dz - 1 - Math.abs(((x % 12) - 6)) * 0.4; if (z > 0) v.set(x, 14, z, TND.ironD); }
    for (let x = 1; x < 24; x += 4) v.set(x, 2, dz - 1, TND.warm, 2);
  }
  return v;
});
// A park bench: iron ends with a hazard-banded foot, warm timber slats, snow on the seat and the back rail. 14 x 7 x 10
def('tn_dome_bench', { N: 16, col: 4 }, () => {
  const v = new Vox(14, 7, 10);
  for (const x of [1, 12]) { v.box(x, 1, 0, x + 1, 6, 4, TND.ink); v.box(x, 5, 4, x + 1, 6, 9, TND.iron[0]); }
  v.box(0, 1, 4, 14, 5, 5, (x, y) => y % 2 ? 0xa66c40 : 0x8c5730); v.box(0, 5, 6, 14, 6, 9, (x, y, z) => z === 7 ? 0x8c5730 : 0xa66c40);
  for (let x = 0; x < 14; x++) { if (hashf(x >> 1, 1, 151) < 0.8) v.set(x, 2 + ((x >> 2) & 1), 5, TND.snow, 3); v.set(x, 5, 9, TND.snowB, 3); }
  return prHazard(v, 2);
});
// A plaza arch post: a lattice iron pylon on a stone foot (hazard band), a lamp cage on top. 10 x 10 x 46
def('tn_dome_post', { N: 24, col: 5 }, () => {
  const v = new Vox(10, 10, 46);
  v.box(1, 1, 0, 9, 9, 5, (x, y, z) => tnDomePick(TND.stone, z + x, 141));
  for (let z = 5; z < 38; z++) { for (const [x, y] of [[2, 2], [7, 2], [2, 7], [7, 7]]) v.set(x, y, z, TND.iron[0]); if (z % 6 === 0) v.box(2, 2, z, 8, 8, z + 1, TND.iron[1]); const k = z % 6; v.set(2 + k, 2, z, TND.iron[2]); v.set(7 - k, 7, z, TND.iron[2]); v.set(2, 7 - k, z, TND.iron[2]); v.set(7, 2 + k, z, TND.iron[2]); }
  v.box(1, 1, 38, 9, 9, 39, TND.cream); v.box(3, 3, 39, 7, 7, 44, (x, y, z) => (x === 3 || x === 6) && (y === 3 || y === 6) ? TND.ironD : TND.warm, 2);
  v.box(2, 2, 44, 8, 8, 46, TND.snow, 3);
  return prHazard(v, 3);
});
// light pools (47_rooms.js LIGHT_SRC, keyed by model name)
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  tn_dome_lamp: { c: '#ffc070', dz: 20, sz: 0.9, a: 0.8 }, tn_dome_wallb: { c: '#ffcf80', dz: 16, sz: 1.1, a: 0.55 },
  tn_dome_palm: { c: '#c8f07a', dz: 12, sz: 0.9, a: 0.45 }, tn_dome_bed: { c: '#ffd890', dz: 8, sz: 0.6, a: 0.35 },
  tn_dome_fountain: { c: '#60e8f0', dz: 6, sz: 1.6, a: 0.6 }, tn_dome_band: { c: '#ffc070', dz: 24, sz: 1.3, a: 0.7 },
  tn_dome_pier: { c: '#ffc070', dz: 36, sz: 0.8, a: 0.7 }, tn_dome_post: { c: '#ffd890', dz: 40, sz: 0.9, a: 0.7 },
});

// ---------- layout ----------
// events in real ds -> the kit's scriptSeq, which doesn't count a turn's own length
function tnDomeEv(list) {
  for (const [d] of list) for (const [t0, , L] of TN_DOME_TURNS) if (d > t0 && d < t0 + L) throw new Error('dome: an event at ' + d + ' falls inside a bend');
  const all = list.concat(TN_DOME_TURNS.map(([d, t]) => [d, t])).sort((a, b) => a[0] - b[0]);
  return all.map(([d, t]) => [Math.round(d - TN_DOME_TURNS.filter(q => q[0] < d).reduce((a, q) => a + q[2], 0)), t]);
}
// a rail token and the hedge (or gallery) pieces under it: lats and heights spread evenly along len (as the R token does)
function tnDomeRail(objs, d0, len, lats, hs, items, mat, under) {
  const n = Math.max(2, Math.round(len / 12));
  for (let k = 0; k <= n; k++) {
    const d = d0 + len * k / n, t = k / n, l = splineAt(lats, t), h = splineAt(hs, t), rot = Math.atan2(splineAt(lats, Math.min(1, t + 0.01)) - splineAt(lats, Math.max(0, t - 0.01)), len * (Math.min(1, t + 0.01) - Math.max(0, t - 0.01)));
    if (under === 'hedge') objs.push({ m: 'tn_dome_hedge' + clamp(Math.round(h) - 1, 2, 8), ds: d, lat: l, rot, low: true });
    else if (under && k % 2 === 0) { const sd = Math.sign(l); objs.push({ m: 'tn_dome_gal' + clamp(Math.round((h - 3) / 2) * 2, 0, 14), ds: d, lat: l + sd * 7, rot: rot + (sd > 0 ? Math.PI : 0), low: true }); }
  }
  return `R${len}@${lats.map(Math.round).join(',')}^${hs.map(Math.round).join(',')}${mat ? ':' + mat : ''}${items ? '~' + items : ''}`;
}

function tnDomePaint(ds, lat, cs) {
  const set = (c, k) => { cs[0] += (c[0] - cs[0]) * k; cs[1] += (c[1] - cs[1]) * k; cs[2] += (c[2] - cs[2]) * k; };
  const hw = tnDomeHw(ds), e = hw - Math.abs(lat), D = TN_DOME;
  if (ds < D.P1 - 10 || ds > D.P2 + 10) {
    // the frozen pond: dark clear ice, skate scratches curling over it, a frosted rim
    if (ds > 440 && ds < 960 && lat > -172 && lat < -38) {
      const u = (ds - 700) / 260, w = (lat + 105) / 67, r = u * u + w * w;
      if (r < 1) {
        set(r > 0.86 ? [214, 232, 246] : [120, 160, 196], r > 0.86 ? 0.5 : 0.55);
        const sc = Math.sin(ds * 0.045 + Math.sin(lat * 0.06) * 2.4) * 30 + Math.sin(ds * 0.011) * 40;
        if (Math.abs(((lat - sc) % 23 + 23) % 23 - 11) < 0.5 && hashf(Math.floor(ds / 30), 1, 9) < 0.7) set([235, 246, 255], 0.5);
        return;
      }
    }
    // swept park paths: a winding path down the run, its edge stones peeping through, lamp-warm snow beside it
    const pc = 50 * Math.sin(ds / 260) + 30 * Math.sin(ds / 97 + 1), pd = Math.abs(lat - pc);
    if (pd < 18) { set([214, 220, 236], 0.35); if (Math.abs(pd - 17) < 0.8 && Math.floor(ds / 4) % 3) set([150, 150, 172], 0.4); }
    if (e < 14) set([236, 240, 250], 0.2);
    // the plaza's setts and a lemon finish-way stripe pair
    if (ds > D.P2 + 10) { const row = Math.floor(ds / 6), col = Math.floor((lat + (row & 1) * 5) / 10); if ((ds % 6 < 0.8 || ((lat + (row & 1) * 5) % 10 + 10) % 10 < 0.8) && hashf(row, col, 7) < 0.6) set([170, 168, 190], 0.25); if (Math.abs(Math.abs(lat) - 60) < 1.2) set([250, 206, 70], 0.7); }
    return;
  }
  if (Math.abs(lat) > hw + 13) { set([150, 160, 205], 0.35); return; }
  // inside the winter garden: warm-lit snow over a mosaic floor, a terracotta border at the wall, the fountain's ring
  set([255, 236, 200], 0.18);
  if (e < 8) { set([200, 110, 70], 0.45); return; }
  if (e < 10) { set([255, 241, 220], 0.6); return; }
  const fr = Math.hypot(ds - D.ROTC, lat);
  if (fr < 70 && fr > 30) {
    const a = Math.atan2(lat, ds - D.ROTC), k = Math.floor((a + Math.PI) / TAU * 32);
    if (Math.abs(fr - 68) < 1.2 || Math.abs(fr - 32) < 1.2) set([200, 110, 70], 0.55);
    else set((k & 1) ? [60, 160, 160] : [255, 241, 220], 0.3);
    return;
  }
  // a lemon compass star let into the floor in front of the fountain kicker
  const q = Math.floor(ds / 12) + Math.floor((lat + 600) / 12);
  if (hashf(Math.floor(ds / 12), Math.floor((lat + 600) / 12), 17) < 0.25) set(q & 1 ? [60, 160, 160] : [200, 110, 70], 0.12);
  if (ds % 12 < 0.7 || ((lat + 600) % 12) < 0.7) set([170, 150, 140], 0.15);
}

function tnDomeBuild() {
  const D = TN_DOME, hw = tnDomeHw, objs = [], bots = [], ev = [];
  const put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, OV = OB_NOCOL | OB_OVER;
  ev.push([0, 'g0.3']);
  for (const [d, w] of TN_DOME_W) if (d > 0) ev.push([d, 'w' + w]);
  ev[0][1] = 'w360 g0.3';

  // ---- the park: hedge rails, the pond, the bandstand, lamps and topiary ----
  ev.push([60, tnDomeRail(objs, 60, 300, [-40, -70, -105, -128, -130], [3, 7, 7, 7, 7], 'tok150', 'gold', 'hedge')]);
  ev.push([150, 'K1@90']);
  ev.push([400, tnDomeRail(objs, 400, 320, [70, 104, 128, 138, 128], [3, 7, 7, 7, 7], 'bar120,tok240', 'gold', 'hedge')]);
  ev.push([440, 't520:ice@-172,-38']);
  ev.push([600, 'R200@36,24,20,24,36^6:gold~tok100']);
  put('tn_dome_band', 700, 76); bots.push([700, 76, 24], [680, 76, 18], [720, 76, 18]);
  ev.push([890, 'K1@-100']);
  ev.push([960, tnDomeRail(objs, 960, 380, [-10, -50, -90, -110, -96, -60], [3, 7, 7, 7, 7, 7], 'tok110,gap200:50,tok310', 'gold', 'hedge')]);
  ev.push([1300, tnDomeRail(objs, 1300, 260, [-150, -112, -72, -42, -28], [3, 7, 7, 7, 7], 'tok140', 'gold', 'hedge')]);
  ev.push([1300, tnDomeRail(objs, 1300, 260, [150, 132, 104, 80], [3, 7, 7, 7], 'bar130', 'gold', 'hedge')]);
  ev.push([1400, 'K1@0']);
  // skaters at the pond's rim, folk round the bandstand
  [[520, -160, 0], [610, -48, 1], [800, -150, 2], [905, -60, 3], [660, 112, 4], [742, 110, 5], [756, 40, 0]].forEach(([d, l, i]) => put('fan' + i, d, l, hashf(d, l, 3) * TAU, { fl: NC | OB_FAN }));
  // lamps along the paths and round the pond and bandstand, topiary pairs at the rail ends (a lamp and a topiary stand
  // together, never ~20 apart across a line: the bots try to pass between a pair like that, and can't)
  for (const [d, l] of [[40, 40], [40, -60], [380, -150], [380, 160], [470, -60], [650, 162], [930, -20], [960, 60], [1040, 140], [1290, -40], [1290, 40], [1460, -112], [1460, 112], [1560, -100], [1560, 100]]) { put('tn_dome_lamp', d, l, Math.PI / 2); bots.push([d, l, 4]); }
  for (const [d, l] of [[50, -26], [370, -150], [392, 58], [730, 150], [950, -32], [1350, -164], [1350, 164], [1572, -42], [1572, 42]]) { put('tn_dome_topi', d, l); bots.push([d, l, 6]); }
  // park trees in clumps along the sides, benches by the lamps, a snowman or two
  for (const [d, l, m] of [[250, 142, 'tn_round_ctree'], [266, 164, 'barebirch1'], [540, 158, 'barebirch1'], [1000, 150, 'tn_round_ctree'], [1016, 126, 'barebirch1'],
    [1190, 118, 'tn_round_ctree'], [1212, 150, 'barebirch1'], [180, -150, 'tn_round_ctree'], [1420, -160, 'barebirch1'], [1440, 160, 'tn_round_ctree'], [840, 160, 'tn_round_ctree']]) { put(m, d, l, hashf(d, l, 6) * TAU); bots.push([d, l, 8]); }
  for (const [d, l, r] of [[392, -162, 0], [470, -40, Math.PI], [664, 162, Math.PI], [1292, -60, 0], [1292, 60, Math.PI], [1050, 162, Math.PI]]) { put('tn_dome_bench', d, l, r + Math.PI / 2); bots.push([d, l, 6]); }
  put('snowman', 600, 150); put('snowman', 1240, -160); bots.push([600, 150, 5], [1240, -160, 5]);
  // the park's edge: clipped hedges just outside, trees behind, lamps peeping over
  const rp = mulberry32(57);
  for (let d = 0; d < D.P1 - 10; d += 22) for (const sd of [-1, 1]) {
    const h = hw(d); put('tn_dome_hedgeS', d, sd * (h + 9), 0);
    if (rp() < 0.7) put(['snowspruce0', 'snowspruce1', 'snowpine'][(rp() * 3) | 0], d + rp() * 10, sd * (h + 30 + rp() * 40));
  }
  for (let d = 100; d < D.P1 - 60; d += 170) for (const sd of [-1, 1]) put('tn_dome_lamp', d + (sd > 0 ? 85 : 0), sd * (hw(d) + 18), 0);

  // ---- the winter garden: walls, portico, wings, rotunda ----
  // the portico at each end: piers across, the header and pediment hung over the doors, the facade carried out past the run
  for (const P of [D.P1, D.P2]) {
    const h = hw(P) + 8;
    for (const l of [-h, -D.DOOR, D.DOOR, h]) { put('tn_dome_pier', P, l); bots.push([P, l, 10]); }
    for (let l = -h + 12; l < h; l += 24) put('tn_dome_porch', P, l, 0, { fl: OV, oz0: 36 });
    put('tn_dome_pedi', P, 0, 0, { fl: OV, oz0: 59 });
    for (const sd of [-1, 1]) for (let l = h + 16; l < h + 220; l += 24) put(hashf(l, P, 2) < 0.3 ? 'tn_dome_wallb' : 'tn_dome_wall', P, sd * l, sd * Math.PI / 2 + (P === D.P1 ? 0 : Math.PI));
  }
  // walls down both edges, each bay turned to the edge's slant, chained so there's no gap
  for (const sd of [-1, 1]) {
    let d = D.P1 + 12, k = 0;
    while (d < D.P2 - 8) {
      const sl = (hw(d + 4) - hw(d - 4)) / 8, rot = Math.atan(sd * sl);
      put(k % 3 === 1 ? 'tn_dome_wallb' : 'tn_dome_wall', d, sd * (hw(d) + 8), rot + (sd > 0 ? Math.PI : 0));
      d += 23 / Math.sqrt(1 + sl * sl); k++;
    }
  }
  // outside the glass: drifts banked against the plinth, snowy evergreens in the dark
  { const rx = mulberry32(61);
    for (let d = D.P1 + 30; d < D.P2; d += 26) for (const sd of [-1, 1]) {
      put('snowdrift', d + rx() * 6, sd * (hw(d) + 22 + rx() * 6), (rx() - 0.5) * 0.4, { low: true });
      if (rx() < 0.45) put(['snowspruce0', 'snowspruce1', 'snowpine'][(rx() * 3) | 0], d + rx() * 10, sd * (hw(d) + 44 + rx() * 90));
    } }
  // the roof: ribs every ~52 from portico to portico, the bays between them
  { const ribs = []; for (let d = D.P1 + 8; d < D.P2 - 20; d += 52) ribs.push(d); ribs.push(D.P2 - 8);
    for (let j = 0; j < ribs.length - 1; j++) {
      const d0 = ribs[j], d1 = ribs[j + 1], q = (d) => Math.round(hw(d) + 8);
      const bay = tnDomeBay({ sx: Math.round(d1 - d0), h0: q(d0), a0: Math.round(tnDomeApex(d0)), h1: q(d1), a1: Math.round(tnDomeApex(d1)), wz: D.WZ + 2, last: j === ribs.length - 2, glass: true });
      for (const p of bay) put(p.m, d0 + (d1 - d0 + 2) / 2, p.lat, 0, { fl: OV });
    }
    put('tn_dome_crown', D.ROTC, 0, 0, { fl: OV, oz0: Math.round(tnDomeApex(D.ROTC)) - 4 }); }
  // west wing: three aisles, beds between them in line with the piers
  for (const [a, b] of [[1660, 1736], [1790, 1842], [1900, 1980]]) for (const sd of [-1, 1]) for (let d = a + 13; d < b; d += 26) { put('tn_dome_bed', d, sd * D.DOOR, 0); bots.push([d - 7, sd * D.DOOR, 9], [d + 7, sd * D.DOOR, 9]); }
  ev.push([1690, 'R170@0^b:gold~tok85']);
  ev.push([1760, 'K1@-88']);
  ev.push([1720, 'R220@80,92,100,92^3,6,6,4:gold~bar110']);
  // rotunda: the gallery rails round the inside of the wall (stair up, along, stair down), the fountain kicker, palms
  { const g0 = 2070, gl = 600, n = 12, lats = [], hs = [];
    for (let k = 0; k <= n; k++) { const d = g0 + gl * k / n; lats.push(hw(d) - D.GAL); hs.push(k === 0 ? 3 : k === 1 ? 10 : k === n ? 4 : k === n - 1 ? 11 : 15); }
    ev.push([g0, tnDomeRail(objs, g0, gl, lats.map(l => -l), hs, 'tok150,gap280:56,tok420,tok520', 'gold', 'gal')]);
    ev.push([g0 + 20, tnDomeRail(objs, g0 + 20, gl - 40, lats.slice(0, n).map(l => l), hs.slice(0, n), 'tok160,tok300,gap400:50', 'gold', 'gal')]); }
  ev.push([2230, 'K2@0']);
  put('tn_dome_fountain', D.ROTC, 0); bots.push([D.ROTC, 0, 30], [D.ROTC - 18, 0, 22], [D.ROTC + 18, 0, 22]);
  for (const [d, l] of [[2160, -46], [2160, 46], [2300, -118], [2300, 118], [2460, -124], [2460, 124], [2620, -92], [2620, 92]]) { put('tn_dome_palm', d, l, hashf(d, l, 4) * TAU); bots.push([d, l, 14]); }
  for (const [d, l] of [[2080, -40], [2080, 40], [2660, -40], [2660, 40]]) { put('tn_dome_bed', d, l, Math.PI / 2); bots.push([d, l, 10]); }
  // folk in the hall: on the gallery ends and round the fountain
  [[2330, -50, 0], [2410, 52, 1], [2380, -44, 2], [2690, -150, 3], [2690, 150, 4]].forEach(([d, l, i]) => put('fan' + i, d, l, hashf(d, 1, 5) * TAU, { fl: NC | OB_FAN }));
  // east wing
  for (const [a, b] of [[2790, 2842], [2890, 2950]]) for (const sd of [-1, 1]) for (let d = a + 13; d < b; d += 26) { put('tn_dome_bed', d, sd * D.DOOR, 0); bots.push([d - 7, sd * D.DOOR, 9], [d + 7, sd * D.DOOR, 9]); }
  ev.push([2770, 'K1@0']);
  ev.push([2790, 'R160@-84,-92,-84^3,6,4:gold~tok80']);

  // ---- the finish plaza: crowd, lamps, the iron arch of lights ----
  const rc = mulberry32(91);
  for (let d = D.P2 + 40; d < D.LEN; d += 9) for (const sd of [-1, 1]) if (rc() < 0.75) { const f = (rc() * 6) | 0; put('fan' + f, d, sd * (hw(d) - 4 + rc() * 22), sd > 0 ? Math.PI : 0, { fl: NC | OB_FAN }); }
  for (let d = D.P2 + 55; d < D.LEN; d += 70) for (const sd of [-1, 1]) { put('tn_dome_lamp', d, sd * (hw(d) - 8), 0); bots.push([d, sd * (hw(d) - 6), 4]); }
  { const A = 3180, h = Math.round(hw(A) + 6);
    for (const sd of [-1, 1]) put('tn_dome_post', A, sd * h);
    for (const p of tnDomeBay({ sx: 4, h0: h, a0: 64, h1: h, a1: 64, wz: 40, last: true, glass: false, lite: true })) put(p.m, A, p.lat, 0, { fl: OV });
    for (const sd of [-1, 1]) for (let d = D.P2 + 90; d < D.LEN - 40; d += 70) { put('tn_dome_topi', d, sd * (hw(d) - 22)); bots.push([d, sd * (hw(d) - 22), 6]); } }
  ev.push([3060, 'x'], [3240, 'x']);

  const room = {
    col: '#d8d0e8', tint: 0.35, pat: null, amb: '#4e4a8e', clear: true, paint: tnDomePaint,
    light: ['#ffc070', '#c8f07a', '#ffd890'], lightLats: [-0.6, 0, 0.6], lightStep: 200, lightA: 0.35,
    objs: (C, R) => { if (!C.F.botSolid || !C.F.botSolid.tnDome) { tnBotSolids(C, bots.map(([d, l, r]) => [R.s0 + d, l, r]).sort((a, b) => b[0] - a[0])); C.F.botSolid.tnDome = true; } return objs; },
  };
  return { room, ev: tnDomeEv(ev) };
}

townPiece({
  id: 'dome', name: 'Glass Dome Garden', rule: 'architecture', tod: 'night', w: 360,
  len: Math.round(TN_DOME.LEN - TN_DOME_TURNS.reduce((a, q) => a + q[2], 0)),
  what: 'Wind down a snowy hedged park (hedge rails, a frozen pond braid, the bandstand rail) into a glass winter garden: three doors, planter aisles, then the domed rotunda: grind the gallery round its wall, or fly the fountain kicker, and out through the far doors to the finish plaza.',
  build: tnDomeBuild,
});
