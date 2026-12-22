// ==== 48_town_rt_sump.js ====
// Sump Pool (Rime Temple room 6, rules 'surface' + 'commit'). The dig's flooded sump, frozen over and broken, open to
// the sky again after the cavern. The idea from the reference: a blue pool of broken ice with dark holes in it. Ours:
//   Three braid lanes side by side down the pool (t<len>:<surf>@lat0,lat1): LEFT sheet ice (fast, little grip),
//   MIDDLE packed snow on the old pump causeway, RIGHT drifted powder (slow) with wind lips. The ice is punched with
//   holes (Y pits): read them and pick your way; the middle lane has fewer, the powder none. The fast lane is the one
//   with the holes, so speed costs risk.
//   The station's pump line runs along the middle lane: a long curved yellow pipe you can grind, pump huts beside it.
//   The dig's walls close it in: staggered ice benches either side (G walls).
// Models (tn_rt_sump_*): pump (a pump hut with its motor), floe (a slab of broken ice tilted on the pool's edge).

const RTP_LEN = 4800, RTP_W = 340;
def('tn_rt_sump_pump', { N: 24, col: 8, outline: 'soft' }, () => {
  const v = new Vox(20, 16, 16);
  v.box(0, 0, 0, 20, 16, 11, (x, y, z) => z < 2 ? 0x5a5e6a : (x === 0 || x === 19 || y === 0 || y === 15) && z % 4 === 1 ? 0xd8a020 : 0xf2c040);
  v.box(6, 15, 2, 12, 16, 9, 0x3a3e4a); // door
  v.box(-1, 0, 11, 21, 16, 12, 0x5a5e6a); rtSnowCap(v, 42, 0.5);
  v.box(14, 4, 12, 18, 8, 15, 0x4a4e5a); // the exhaust stub
  return prHazard(v, 3);
});
for (let k = 0; k < 3; k++) def('tn_rt_sump_floe' + k, { N: 24, col: 6, outline: 'soft' }, () => {
  const v = new Vox(18, 16, 10), rnd = mulberry32(60 + k), tilt = 0.3 + rnd() * 0.3;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 18; x++) {
    const d = Math.hypot((x - 9) / 9, (y - 8) / 8) + (rnd() - 0.5) * 0.25; if (d > 1) continue;
    const z = Math.round(1 + x * tilt * 0.4);
    v.box(x, y, 0, x + 1, y + 1, z, (xx, yy, zz) => zz === z - 1 ? (d > 0.8 ? 0xbfe6f2 : MT.snow) : rtPick(RTC_ICE, zz + yy, 43));
  }
  return v;
});
function rtpBuild() {
  const hw = RTP_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const rnd = mulberry32(601), ICE = [-hw - 40, -48], MID = [-48, 48], POW = [48, hw + 40], L = RTP_LEN - 300;
  const ev = [[0, `w${RTP_W} g0.24 t:pack`],
    [150, `t${L}:ice@${ICE[0]},${ICE[1]} t${L}:pow@${POW[0]},${POW[1]}`],
    [100, `G${RTP_LEN}l^70:ice~26 G${RTP_LEN}r^70:ice~26`]];
  // the holes: a row across the ice every ~160. Each row leaves one gap (the path, 44 wide) that swings side to side,
  // and fills the ice either side of it with a hole (or only one side, every other row): a slalom through the holes.
  // The middle lane gets a small hole now and then. Never two Y at one s (that makes a bridge): the second is offset
  for (let d = 380, k = 0; d < L - 250; d += 140 + rnd() * 50, k++) {
    const p = -112 + 40 * Math.sin(k * 1.25) + (rnd() - 0.5) * 16, A = [-hw + 4, p - 22], B = [p + 22, ICE[1] - 2];
    const both = k % 2 === 0, first = rnd() < 0.5;
    [[A, both || first, 0], [B, both || !first, 23]].forEach(([q, on, off]) => {
      if (!on || q[1] - q[0] < 22) return;
      const w = Math.round(30 + rnd() * 40); ev.push([Math.round(d + off), `Y${w}:90@${Math.round(q[0])},${Math.round(q[1])}`]);
    });
    if (k % 4 === 2) { const c = Math.round((rnd() - 0.5) * 50); ev.push([Math.round(d + 70), `Y26:90@${c - 13},${c + 13}`]); }
  }
  // the pump line along the middle: a long yellow pipe, curving, ridden straight on at its low end; a second further on
  ev.push([700, 'R900@-20,-6,14,22,10,-12^4,5,5,5,5,4:gold~tok220,bar440,gap620:80'], [2600, 'R1000@16,4,-16,-24,-8,14^4,5,5,5,5,4:gold~bar240,tok460,gap660:80,tok860']);
  for (const [d, l] of [[640, 36], [1700, -36], [2500, -36], [3700, 36]]) put('tn_rt_sump_pump', d, l, 0);
  // the powder lane: wind lips off floes, a kicker
  for (const [d, l, j] of [[900, 110, 'J1'], [1800, 90, 'J2'], [2900, 120, 'J1'], [3900, 100, 'J2']]) { put('tn_rt_sump_floe' + (d % 3), d - 30, l + 16, rnd() * TAU); ev.push([d, `${j}@${l}`]); }
  ev.push([3300, 'K1@100']);
  // floes heaved up on the pool's edges
  for (let d = 200; d < RTP_LEN; d += 70 + rnd() * 80) put('tn_rt_sump_floe' + ((rnd() * 3) | 0), d, -hw + 8 + rnd() * 14, rnd() * TAU);
  const paint = (ds, lat, cs) => {
    // the pool: blue-green ice, cracked in plates, frost drifted on it; the middle lane trodden, the right drifted snow
    if (lat < ICE[1] + 4) {
      const n = vnoise(ds * 0.02, lat * 0.03, 91), plate = vnoise(ds * 0.06, lat * 0.06, 92);
      cs[0] = 70 + n * 50; cs[1] = 150 + n * 40; cs[2] = 196 + n * 30;
      if (Math.abs(plate - 0.5) < 0.02) { cs[0] = 210; cs[1] = 236; cs[2] = 248; } // the cracks between plates
      if (n > 0.7) { const k = (n - 0.7) * 3; cs[0] += (236 - cs[0]) * k; cs[1] += (244 - cs[1]) * k; cs[2] += (250 - cs[2]) * k; }
      return;
    }
    if (lat < MID[1]) { const n = vnoise(ds * 0.05, lat * 0.05, 93); cs[0] *= 0.92 + n * 0.05; cs[1] *= 0.93 + n * 0.05; }
  };
  return { ev, room: { col: '#dfe8f6', tint: 0.3, pat: 'cord', offTint: 0.3, amb: '#c8d2f0', clear: true, objs, paint, botSolids: rtBotSolids(objs, hw, q => q.m === 'tn_rt_sump_pump', true), holeTrees: false } };
}
townPiece({
  id: 'rt_sump', name: 'Sump Pool', rule: 'surface', len: RTP_LEN, w: RTP_W, tod: 'day',
  what: 'The flooded dig, frozen and broken. Three lanes: sheet ice (fast) punched with holes you must read, the packed pump causeway with a yellow pipe to grind, and drifted powder (slow) with wind lips. Speed costs risk.',
  build: rtpBuild,
});
