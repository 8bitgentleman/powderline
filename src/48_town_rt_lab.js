// ==== 48_town_rt_lab.js ====
// Dead Lab (Rime Temple room 7, rule 'architecture'). The station's lab, built into the dig and left in a hurry: the
// way out to the runway runs straight through it. The idea from the reference: a run through a research lab: a split
// geodesic dome, a tiled hall, a planted room, a long walled corridor. Ours, in four parts:
//   SPLIT DOME: the lab's dome is cracked in two halves and you ride the gap between them; a fallen dome panel ramp.
//   TILE HALL: blue and white tiles under drifted snow, flickering tube lights. Partition walls cross the run with
//     doorways in them (two or three per wall, never in the same place twice): pick a door each time. Toppled lab
//     benches lie in the run as box rails (lemon edge = rideable); cabinets and specimen crates are solid.
//   GREENHOUSE: magenta grow lights still on. Raised planter beds in long rows split the room into three lanes; their
//     steel edges are rails you can grind the length of the bed.
//   CORRIDOR: a neck between the station's walls, red alarm beacons turning, a pipe along one wall to grind, and the
//     doors at the end open onto the midnight sun.
// Models (tn_rt_lab_*): dome (half of the split dome), panel (a fallen dome panel), wall (a wall run, 32 long), bench,
// cab (a cabinet), tube (a hung tube light, flickers), bed (a raised planter bed, 32 long), grow (a grow lamp), arch
// (a greenhouse frame hoop overhead), alarm (a red beacon on a post), door (the end doors, open).

const RTL_LEN = 6000, RTL_W = 260;
const RTL = { white: [0xeef0f4, 0xe2e6ec, 0xf6f8fa], panel: [0xd8dce4, 0xc8ced8], seam: 0x8a94a6, blue: 0x3a78c0, blueD: 0x2a5a96,
  steel: [0x8c94a4, 0x7a8294, 0x9aa2b2], soil: [0x4a3a32, 0x3e3029], dead: [0x8a7a4a, 0x7a6a3e, 0x6a8a4a] };
// a quarter of a geodesic dome: the shell of a sphere R 62 (squashed 1.45 tall) from the cut face (x 0) outward and from
// the dome's middle (y 0) to one side (sg -1 or 1). Triangular facets in two tones with seams, a few panels gone
// (dark: you see into the hall), the torn cut edge. Two quarters a side make a half dome. 64 x 64 x 44
// a half geodesic dome, split down the middle: the cut face is at x = 0 (torn edge), the shell bulges to +x. 64 x 128 x 44
function vRtDomeHalf() {
  const v = new Vox(64, 128, 44), R = 62;
  for (let z = 0; z < 44; z++) for (let yy = 0; yy < 128; yy++) for (let x = 0; x < 64; x++) {
    const y = yy - 63.5, d = Math.hypot(x + 0.5, y, (z + 0.5) * 1.45); if (d > R || d < R - 2.4) continue;
    const a = Math.atan2(y, x + 0.5), e = Math.asin(Math.min(1, (z + 0.5) * 1.45 / R));
    const u = a * 10 / Math.PI + 10, w = e * 7 / Math.PI, iu = Math.floor(u + (Math.floor(w) & 1) * 0.5), iw = Math.floor(w), fu = u + (iw & 1) * 0.5 - iu, fw = w - iw;
    const tri = fu + fw > 1 ? 1 : 0, seam = fw < 0.08 || Math.abs(fu + fw - 1) < 0.06 || fu < 0.05;
    if (x < 3 + 3 * Math.sin(z * 0.9 + yy * 0.4)) { if (hashf(yy, z, 44) < 0.5) v.set(x, yy, z, 0x4a5262); continue; } // the torn edge
    if (hashf(iu * 2 + tri, iw, 45) < 0.08) continue; // a panel gone
    v.set(x, yy, z, seam ? RTL.seam : RTL.panel[(iu + iw + tri) & 1]);
  }
  return rtSnowCap(v, 46, 0.6);
}
def('tn_rt_lab_dome', { N: 64, outline: 'soft' }, () => vRtDomeHalf());
def('tn_rt_lab_panel', { N: 32, col: 0, outline: 'soft', shadow: false }, () => {
  const v = new Vox(30, 26, 8);
  for (let x = 0; x < 30; x++) for (let y = 0; y < 26; y++) { if (Math.abs(y - 13) > 13 * (1 - x / 30) + 1) continue; const z = Math.round(x * 0.22); v.box(x, y, 0, x + 1, y + 1, z + 1, (xx, yy, zz) => zz === z ? ((yy === 0 || Math.abs(yy - 13) > 12 * (1 - xx / 30)) ? RT.lemon : rtPick(RTL.panel, 1, 1)) : 0x6a7080); }
  return v.snow(0.3, 47);
});
// a wall run: white panels on a steel frame, a blue stripe, the hazard band at the foot, snow on the top. 32 x 6 x 22
def('tn_rt_lab_wall', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(32, 6, 22);
  v.box(0, 0, 0, 32, 6, 20, (x, y, z) => x % 16 === 0 ? rtPick(RTL.steel, z, 48) : z === 12 || z === 13 ? RTL.blue : (x % 16 === 8 && z % 6 === 3) ? RTL.seam : rtPick(RTL.white, (x >> 4) + z, 49));
  v.box(0, 0, 20, 32, 6, 21, rtPick(RTL.steel, 0, 50));
  rtSnowCap(v, 51, 0.3);
  return prHazard(v, 3);
});
def('tn_rt_lab_post', { N: 16, col: 4, outline: 'soft' }, () => { const v = new Vox(8, 8, 22); v.box(0, 0, 0, 8, 8, 21, (x, y, z) => rtPick(RTL.steel, z + x, 52)); rtSnowCap(v, 53, 0); return prHazard(v, 3); });
// an invisible collider: a wall's solid body (the wall runs themselves are look only), col 7, placed every 12
def('tn_rt_lab_stop', { N: 8, col: 7, shadow: false }, () => new Vox(2, 2, 1));
def('tn_rt_lab_bench', { N: 32, outline: 'soft', shadow: false }, () => {
  const v = new Vox(32, 12, 7);
  v.box(0, 1, 0, 32, 11, 5, (x, y, z) => x % 10 === 0 ? 0x5a6274 : z === 4 ? RTL.white[0] : rtPick(RTL.steel, x >> 3, 54));
  v.box(0, 0, 5, 32, 12, 6, (x, y) => y === 0 || y === 11 ? RT.lemon : 0x2e3442); // the black resin top, lemon edges
  return v.snow(0.25, 55);
});
def('tn_rt_lab_cab', { N: 16, col: 5, outline: 'soft' }, () => {
  const v = new Vox(10, 10, 16);
  v.box(0, 0, 0, 10, 10, 15, (x, y, z) => (z % 5 === 0) ? 0x5a6274 : (z % 5 === 2 && (y === 0 || y === 9) && x > 3 && x < 7) ? 0xd0d4dc : rtPick(RTL.steel, z, 56));
  rtSnowCap(v, 57, 0);
  return prHazard(v, 2);
});
def('tn_rt_lab_tube', { N: 32, outline: 'soft', shadow: false }, () => {
  const v = new Vox(30, 6, 4);
  v.box(0, 0, 1, 30, 6, 4, 0x4a5262); v.box(1, 1, 0, 29, 2, 1, 0xe8fff8, 2); v.box(1, 4, 0, 29, 5, 1, 0xe8fff8, 2);
  return v;
});
def('tn_rt_lab_bed', { N: 32, col: 7, outline: 'soft' }, () => {
  const v = new Vox(32, 16, 9);
  v.box(0, 0, 0, 32, 16, 6, (x, y, z) => (y === 0 || y === 15 || x === 0 || x === 31) ? (z === 5 ? RT.lemon : rtPick(RTL.steel, x >> 3, 58)) : z === 5 ? rtPick(RTL.soil, x + y, 59) : 0x3a3036);
  for (let x = 2; x < 30; x += 3) for (let y = 3; y < 13; y += 4) { const h = 1 + ((hashf(x, y, 60) * 3) | 0); for (let z = 6; z < 6 + h; z++) v.set(x + (z & 1), y, z, rtPick(RTL.dead, x + z, 61)); if (hashf(x, y, 62) < 0.5) v.set(x, y, 6 + h, MT.snow, 3); }
  return prHazard(v, 2);
});
def('tn_rt_lab_grow', { N: 16, outline: 'soft', shadow: false }, () => { const v = new Vox(16, 6, 3); v.box(0, 0, 1, 16, 6, 3, 0x3a3e4a); v.box(1, 1, 0, 15, 5, 1, 0xff70e0, 2); return v; });
def('tn_rt_lab_arch', { N: 64, outline: 'soft', shadow: false }, () => {
  const v = new Vox(4, 80, 30);
  for (let y = 0; y < 80; y++) { const z = Math.round(28 * Math.sqrt(Math.max(0, 1 - ((y - 39.5) / 40) ** 2))); v.box(0, y, Math.max(0, z - 2), 4, y + 1, z, (x, yy, zz) => (x === 1 || x === 2) && zz === z - 1 ? 0xb8c4d4 : 0x7a8696); }
  return v;
});
def('tn_rt_lab_alarm', { N: 16, col: 2, outline: 'soft' }, () => {
  const v = new Vox(6, 6, 24); v.box(2, 2, 0, 4, 4, 20, 0x5a6274); v.box(1, 1, 20, 5, 5, 23, 0xff3a2a, 2); v.box(2, 2, 23, 4, 4, 24, 0x5a6274); return prHazard(v, 2);
});
def('tn_rt_lab_door', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(6, 40, 26);
  v.box(0, 0, 0, 6, 40, 26, (x, y, z) => y < 4 || y > 35 || z > 22 ? rtPick(RTL.steel, z, 63) : -1);
  v.box(1, 4, 0, 5, 36, 2, RT.lemon); // the threshold: lemon, you ride over it
  return rtSnowCap(v, 64, 0);
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, {
  tn_rt_lab_tube: { c: '#d8fff4', dz: 30, sz: 1.1, a: 0.7, buzz: 1 }, tn_rt_lab_grow: { c: '#ff6ae0', dz: 30, sz: 1.1, a: 0.38 },
  tn_rt_lab_alarm: { c: '#ff3a2a', dz: 22, sz: 1.2, a: 0.7, blink: 1 },
});
function rtlBuild() {
  const hw = RTL_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, rnd = mulberry32(701);
  const HALL = [1300, 2900], GH = [3100, 4500], COR = [4700, RTL_LEN];
  const ev = [[0, `w${RTL_W} g0.25 t:pack`], [COR[0] - 200, 'w150'], [COR[1] - 160, `w${RTL_W}`]];
  // ---- split dome (0..1200): the halves either side, their cut faces to the run; a panel fallen in the run as a ramp
  // the halves: cut faces at lat +-50, so the gap you ride is 100 wide; each half's shell is solid round its foot (the
  // hollow inside is open: carve into it if you like)
  const DOME = 620, CUT = 50;
  for (const sd of [-1, 1]) put('tn_rt_lab_dome', DOME, sd * (CUT + 32), sd > 0 ? Math.PI / 2 : -Math.PI / 2, { fl: NC });
  for (const sd of [-1, 1]) for (let a = -Math.PI / 2 + 0.1; a < Math.PI / 2; a += 0.19) put('tn_rt_lab_stop', DOME + 60 * Math.sin(a), sd * (CUT + 60 * Math.cos(a)));
  put('tn_rt_lab_panel', 380, -30, 0); ev.push([360, 'K1@-30']); // a fallen dome panel over a kicker, before the dome
  for (const [d, l] of [[300, 70], [800, 40], [950, -60]]) put('tn_rt_drop_crate', d, l, rnd() * TAU);
  ev.push([860, 'R200@60,70,60^b:gold']);
  // ---- tile hall: partition walls with doorways, benches as box rails, cabinets and crates
  const walls = [[HALL[0] + 40, [[-hw, -80], [-10, 20], [90, hw]]], [HALL[0] + 520, [[-hw, -110], [-40, 40], [110, hw]]], [HALL[0] + 1040, [[-hw, -50], [20, 50], [120, hw]]]];
  for (const [d, solid] of walls) for (const [a, b] of solid) {
    for (let l = a + 16; l <= b - 4; l += 32) put('tn_rt_lab_wall', d, Math.min(l, b - 16), Math.PI / 2, { fl: NC });
    for (const e of [a, b]) if (Math.abs(e) < hw) put('tn_rt_lab_post', d, e);
    // the wall itself is solid: invisible colliders every 12 along it (the wall models are look only)
    for (let l = a + 7; l < b - 6; l += 12) if (Math.abs(l) < hw + 4) put('tn_rt_lab_stop', d, l);
  }
  for (const [d, l, r] of [[HALL[0] + 200, -40, 0], [HALL[0] + 330, 60, 0.3], [HALL[0] + 700, 0, -0.2], [HALL[0] + 820, -20, 0], [HALL[0] + 1250, 80, 0.2], [HALL[0] + 1380, -60, 0]]) {
    put('tn_rt_lab_bench', d, l, r, { fl: NC, low: true }); const dl = Math.round(14 * Math.sin(r)); ev.push([d - 16, `R32@${l - dl},${l + dl}^5,5:gold`]);
  }
  for (const [d, l] of [[HALL[0] + 150, 100], [HALL[0] + 420, -110], [HALL[0] + 640, 90], [HALL[0] + 880, -110], [HALL[0] + 1180, -100], [HALL[0] + 1450, 30]]) put(rnd() < 0.5 ? 'tn_rt_lab_cab' : 'tn_rt_drop_crate', d, l, rnd() * TAU);
  for (let d = HALL[0]; d < HALL[1]; d += 150) for (const l of [-60, 60]) put('tn_rt_lab_tube', d + (l > 0 ? 75 : 0), l, Math.PI / 2, { fl: NC, oz0: 34 });
  // ---- greenhouse: beds in two long rows (three lanes), hoops overhead, grow lights
  for (let d = GH[0] + 120; d < GH[1] - 80; d += 34) for (const l of [-50, 50]) if (!((d - GH[0]) % 340 < 34 && l > 0)) put('tn_rt_lab_bed', d, l, 0);
  // bed rails in pairs 16 apart, 1200 long: bars and tokens alternate between the two of a pair, so you hop the bar or
  // transfer across to the token (Matt's rail rule: no rail over ~2 s without an event)
  for (const l of [-50, 50]) for (const e of [-8, 8]) ev.push([GH[0] + 104, `R${GH[1] - GH[0] - 200}@${l + e}^6:gold~${(e < 0) === (l < 0) ? 'bar220,tok480,bar740,tok1000' : 'tok220,bar480,tok740,bar1000'}`]);
  for (let d = GH[0]; d < GH[1]; d += 120) { put('tn_rt_lab_arch', d, 0, 0, { fl: NC, oz0: 6 }); for (const l of (d / 120 | 0) % 2 ? [-90, 90] : [0]) put('tn_rt_lab_grow', d + 60, l, Math.PI / 2, { fl: NC, oz0: 32 }); }
  ev.push([GH[0] + 600, 'K1@-100'], [GH[0] + 900, 'K1@100']);
  // ---- corridor: walls both sides, red beacons, the pipe along the left wall, the doors out
  for (let d = COR[0] - 200; d < COR[1] - 120; d += 32) for (const sd of [-1, 1]) put('tn_rt_lab_wall', d, sd * 84, 0, { fl: NC });
  for (let d = COR[0]; d < COR[1] - 200; d += 220) put('tn_rt_lab_alarm', d + 110, 66);
  ev.push([COR[0] + 60, `R${COR[1] - COR[0] - 400}@-62,-60,-56,-60,-62^4,7,7,7,7,5:gold~tok200,bar420,gap600:80,tok780`]);
  put('tn_rt_lab_door', COR[1] - 130, 0, 0, { fl: NC });
  // the lab's outer walls along both sides through the hall and greenhouse (look only; the piste edge holds you in)
  for (let d = HALL[0] - 60; d < GH[1] + 60; d += 32) for (const sd of [-1, 1]) put('tn_rt_lab_wall', d, sd * (hw + 4), 0, { fl: NC });
  const paint = (ds, lat, cs) => {
    if (ds >= HALL[0] && ds < HALL[1] || ds >= COR[0] - 200 && ds < COR[1] - 120) {
      // floor tiles: white with a blue one in a pattern, dark grout, snow drifted in patches
      const qd = Math.floor(ds / 3) * 3, ql = Math.floor(lat / 3) * 3; // drifts in 3 u cells with a ragged edge, not smooth blobs
      if (vnoise(qd * 0.02, ql * 0.03, 95) + (hashf(qd, ql, 97) - 0.5) * 0.12 > 0.66) return;
      const ti = Math.floor(ds / 10), tj = Math.floor((lat + 600) / 10), blue = (ti + tj * 3) % 7 === 0, c = blue ? RTL.blue : RTL.white[(ti + tj) % 3];
      if (ds % 10 < 1 || (lat + 600) % 10 < 1) { cs[0] = 150; cs[1] = 158; cs[2] = 172; return; }
      cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return;
    }
    if (ds >= GH[0] && ds < GH[1]) { // the greenhouse floor: grating over frosted soil
      const g = (ds % 6 < 1) || ((lat + 600) % 6 < 1);
      cs[0] = g ? 96 : 70; cs[1] = g ? 104 : 62; cs[2] = g ? 116 : 60;
      const qd = Math.floor(ds / 3) * 3, ql = Math.floor(lat / 3) * 3, n = vnoise(qd * 0.03, ql * 0.04, 96) + (hashf(qd, ql, 98) - 0.5) * 0.12;
      if (n > 0.68) { cs[0] = 220; cs[1] = 226; cs[2] = 236; } else if (n > 0.6 && (Math.floor(ds / 3) + Math.floor(lat / 3)) % 2) { cs[0] = 150; cs[1] = 156; cs[2] = 168; } // frost, dithered at its edge
    }
  };
  // the bots' line through the hall: lined up with a doorway well before each wall, held through it
  const doors = walls.map(([d, solid]) => [d, solid.slice(1).map((q, k) => (solid[k][1] + q[0]) / 2)]);
  const botPath = (ds, look, r) => {
    if (ds > DOME - 260 && ds < DOME + 80) return clamp(r.lat, -CUT + 20, CUT - 20); // through the dome's gap
    if (ds < HALL[0] - 300 || ds > HALL[1]) return null;
    const nxt = doors.find(([d]) => d > ds - 24); if (!nxt || nxt[0] - ds > 420) return null;
    return nxt[1].reduce((b, c) => Math.abs(c - r.lat) < Math.abs(b - r.lat) ? c : b);
  };
  return { ev, room: { botPath, botSolids: rtBotSolids(objs, hw, q => q.m === 'tn_rt_lab_bed'), col: '#dfe2ec', tint: 0.3, pat: 'cord', offTint: 0.3, amb: '#848cba', clear: true, objs, paint } };
}
townPiece({
  id: 'rt_lab', name: 'Dead Lab', rule: 'architecture', len: RTL_LEN, w: RTL_W, tod: 'day',
  what: 'Out through the abandoned lab: between the halves of a split dome, through a tiled hall where walls cross the run and you pick a doorway each time (benches to grind), down a greenhouse of planter rows with rail edges, then a red-lit corridor with a wall pipe and the doors out.',
  build: rtlBuild,
});
