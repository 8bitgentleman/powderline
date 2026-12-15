// ==== 48_lantern_0_wall.js ====
// Ramparts (W token, 40_course.js): a raised wall top you ride along, the second level of Lantern Rampart.
//   W<len>:<hw>[@lat[,lat..]][^h][/in,out][:ice]
// The top is hw either side of a middle line that follows its lats (spread evenly along len, joined like a rail's).
// It rises over `in` units (a ramp up from the snow, 0 = a sheer face you have to jump onto), holds h, and ends in a
// sheer drop (or a ramp `out` long). It lives in the mound system (bakeMounds / moundZ, 40_course.js), so the ground
// painter draws it lifted, rails on it stand on its top (terrainSL) and the rider rides it with nothing else to know.
// What makes it a wall and not a heap:
//   * its sides are sheer (WALL_EDGE wide). From the snow below you can't ride up them: wallShove pushes you back out
//     and takes the speed you had into the face (50_sim.js reliefHit), as a gorge wall does.
//   * ride off the top (a side or the sheer end) and the ground leaves you: you drop to the snow (wallNear lets
//     terrainAir launch you, 50_sim.js).
//   * the top is pack (or ice with :ice) whatever the room's surface is, so the snow below can be slow powder
//     (wallSurf, read by surfAt).
// Paint: wallPaint (60_render.js moundPaint) lays snowy flagstones on the top and dark stone courses on the faces.
// The parapets, towers and faces you see are room objs placed along it (48_lantern_*.js, wallSide()).

const WALL_EDGE = 2.5; // the sheer side: full height to nothing over this many units
const WALL_DS = 4;     // the middle line is sampled this often along the wall

function wallBake(q) {
  const n = Math.max(2, Math.ceil((q.s1 - q.s) / WALL_DS) + 1);
  q.cl = new Float32Array(n);
  for (let k = 0; k < n; k++) q.cl[k] = splineAt(q.lats, Math.min(1, k * WALL_DS / (q.s1 - q.s)));
  q.R = 0;
}
// the wall's middle line at s (clamped to its ends)
function wallMid(q, s) {
  const f = clamp((s - q.s) / WALL_DS, 0, q.cl.length - 1.001), j = Math.floor(f);
  return q.cl[j] + (q.cl[j + 1] - q.cl[j]) * (f - j);
}
// the top's height along the wall: the ramp in, the hold, the end
function wallTop(q, s) {
  if (s < q.s || s > q.s1) return 0;
  let h = q.h;
  if (q.rin > 0 && s < q.s + q.rin) h *= smooth((s - q.s) / q.rin); // eased at both ends: no kink to throw you
  if (q.rout > 0 && s > q.s1 - q.rout) h *= smooth((q.s1 - s) / q.rout);
  else if (q.rout === 0 && s > q.s1 - WALL_EDGE) h *= (q.s1 - s) / WALL_EDGE;
  return h;
}
// height of the wall at s, lat (0 off it); wallZ.u: 0 on the top, up to 1 down its side
function wallZ(q, s, lat) {
  wallZ.u = 0;
  if (s < q.s || s > q.s1) return 0;
  const d = Math.abs(lat - wallMid(q, s)) - q.hw;
  if (d >= WALL_EDGE) return 0;
  const h = wallTop(q, s);
  if (d <= 0) return h;
  wallZ.u = d / WALL_EDGE;
  return h * (1 - wallZ.u);
}
// the wall whose footprint (and a margin m round it) holds s, lat, or null
function wallAt(C, s, lat, m) {
  if (!C.mbWall) return null;
  const L = C.mb[Math.floor(s / MB)];
  if (!L) return null;
  for (let k = 0; k < L.length; k++) {
    const q = L[k];
    if (!q.wall || s < q.s - m || s > q.s1 + m) continue;
    if (Math.abs(lat - wallMid(q, s)) < q.hw + WALL_EDGE + m) return q;
  }
  return null;
}
// the wall standing highest at s, lat (where two meet, a stair against a wall, the one you are on or under), or null
function wallOn(C, s, lat) {
  if (!C.mbWall) return null;
  const L = C.mb[Math.floor(s / MB)];
  if (!L) return null;
  let best = null, bz = 0;
  for (let k = 0; k < L.length; k++) { const q = L[k]; if (!q.wall) continue; const z = wallZ(q, s, lat); if (z > bz) { bz = z; best = q; } }
  return best;
}
// just off a wall's top (down its side or past its sheer end): ground falling away here is its edge, and terrainAir
// launches you. On the top itself (the ramps included) it never does
function wallNear(C, s, lat) {
  const q = wallAt(C, s, lat, 16);
  if (!q) return false;
  return s > q.s1 - WALL_EDGE || Math.abs(lat - wallMid(q, s)) > q.hw;
}
// the surface on a wall's top (surfAt): pack, or ice when it is glazed; -1 off every wall
function wallSurf(C, s, lat) {
  const q = wallAt(C, s, lat, 0);
  if (!q || Math.abs(lat - wallMid(q, s)) > q.hw || wallTop(q, s) < 4) return -1;
  return q.ice ? 2 : 0;
}
// a rider below a wall's top pushing into its side: put them back outside it and take the speed into the face.
// Returns true when it shoved. Above the top (in the air, or riding it) passes; so does the ramp's low end
function wallShove(C, r) {
  if (!wallAt(C, r.s, r.lat, 40)) return false; // cheap test first, on last step's place
  const p = locate(C, r.x, r.y, r.i), q = wallOn(C, p.s, p.lat); // where the rider is now (r.s, r.lat lag a step)
  if (!q) return false;
  const top = wallTop(q, p.s), z = wallZ(q, p.s, p.lat);
  if (top < 6 || z <= 0) return false;
  const base = terrainSL(C, p.s, p.lat) - z;
  if (r.z - base > top - 5) return false; // up on it (or over it)
  const mid = wallMid(q, p.s), side = p.lat < mid ? -1 : 1;
  const ov = q.hw + WALL_EDGE + 0.5 - Math.abs(p.lat - mid);
  if (ov <= 0) return false;
  const a = C.a[p.i], nx = -Math.sin(a) * side, ny = Math.cos(a) * side;
  r.x += nx * ov; r.y += ny * ov;
  const vo = -(r.vx * nx + r.vy * ny); // speed into the face
  if (vo > 0) { r.vx += nx * vo * 1.3; r.vy += ny * vo * 1.3; r.vx *= 0.9; r.vy *= 0.9; emit(r, { k: vo > 80 ? 'knock' : 'scrape' }); }
  return true;
}
// paint of the wall (moundPaint hands it here): the top is grey square paving bricks (as on the Great Wall's walk) under a skin of snow, worn clear down the
// middle where everyone rides, the edges a darker coping line; the side band is the face's top course, in shade
// other tops by name (W...:<look>): WALL_LOOKS[look](q, s, lat, u, out), registered by the rooms that use them
const WALL_LOOKS = {};
const WALL_STONE = [[148, 144, 148], [134, 130, 136], [160, 156, 158]], WALL_FACE = [[84, 80, 90], [72, 68, 78]]; // grey square paving bricks
function wallPaint(q, s, lat, u, out) {
  if (q.look && WALL_LOOKS[q.look]) return WALL_LOOKS[q.look](q, s, lat, u, out);
  const mid = wallMid(q, s), dl = lat - mid, e = q.hw - Math.abs(dl);
  if (u > 0) { const c = WALL_FACE[(Math.floor(s / 6) + (dl > 0 ? 1 : 0)) & 1]; out[0] = c[0]; out[1] = c[1]; out[2] = c[2]; return; }
  if (e < 2.2) { out[0] = 100; out[1] = 96; out[2] = 104; return; } // the coping
  // paving bricks: rows across, joints staggered, each stone its own tone
  const row = Math.floor((s - q.s) / 8), off = (row & 1) * 4, col = Math.floor((dl + 400 + off) / 8);
  const js = ((s - q.s) % 8 + 8) % 8, jl = ((dl + 400 + off) % 8 + 8) % 8;
  const st = WALL_STONE[Math.floor(hashf(row, col, 41) * 3)];
  // snow lies thicker toward the edges and in drifts; the middle is ridden bare
  const drift = vnoise(s * 0.05, dl * 0.12, 43), snow = clamp((drift - 0.35) * 1.6 + (1 - e / q.hw) * 0.9 - 0.25, 0, 1) * (q.ice ? 0.5 : 1);
  let c = [st[0], st[1], st[2]];
  if (js < 1 || jl < 1) c = [st[0] * 0.66, st[1] * 0.64, st[2] * 0.7];
  if (q.ice) c = [c[0] * 0.8 + 30, c[1] * 0.85 + 50, c[2] * 0.85 + 70]; // a glaze of blue ice over the stone
  const sw = [236, 240, 250];
  for (let k = 0; k < 3; k++) out[k] = c[k] + (sw[k] - c[k]) * snow;
  if (e < 4) for (let k = 0; k < 3; k++) out[k] *= 0.86; // the inside of the parapet in its own shade
}
// The bots (51_bots.js botInput): up on a wall, ride its middle and cross onto a wall that carries on from it (a stair
// onto the wall, the far side of a breach); below one, keep to the side you are on and never steer into its face; the
// pro climbs a wall whose ramp starts just ahead. lat is the line planned so far, sl how far ahead it aims
function wallBotLat(C, r, lat, sl, skill) {
  const L = C.F.mound, on = wallOn(C, r.s, r.lat);
  const top = on ? wallZ(on, r.s, r.lat) : 0;
  if (on && top > 4 && Math.abs(r.lat - wallMid(on, r.s)) <= on.hw + 1) {
    // the wall that is under the line ahead and goes on furthest (this one, or one it runs into)
    let best = on;
    for (const q of L) if (q.wall && q !== on && q.s <= sl + 40 && q.s1 > best.s1 && q.s > r.s - 400 && Math.abs(wallMid(q, Math.max(q.s, r.s)) - r.lat) < q.hw + on.hw + 30) best = q;
    // cross over only once this top has climbed level with the other one
    if (best !== on && wallTop(on, r.s) < wallTop(best, clamp(r.s, best.s, best.s1)) - 3) return wallMid(on, clamp(sl, on.s, on.s1));
    if (best !== on && sl < best.s) return wallMid(best, best.s + 30);
    return wallMid(best, clamp(sl, best.s, best.s1));
  }
  // below: a ramp that starts just ahead (pro only), else stay clear of every face near the line
  if (skill === 'pro') for (const q of L) if (q.wall && q.rin > 0 && q.s > r.s + 40 && q.s < r.s + 380 && Math.abs(q.lats[0] - r.lat) < 90 && wallTop(q, q.s + q.rin) > 10) return wallMid(q, q.s + 4);
  for (const q of L) {
    if (!q.wall || q.s1 < r.s - 10 || q.s > sl + 60) continue;
    const at = clamp(sl, q.s, q.s1), m = wallMid(q, at), mr = wallMid(q, clamp(r.s, q.s, q.s1)), band = q.hw + WALL_EDGE + 16;
    if (r.s < q.s - 30 && q.rin > 0) continue; // a ramp ahead: riding onto it is fine
    const side = Math.sign(r.lat - mr) || 1;
    if (Math.abs(lat - m) < band || Math.sign(lat - m) !== side) lat = m + side * band;
  }
  return lat;
}
