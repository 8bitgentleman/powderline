// ==== 48_hoodoo_2_band.js ====
// The Cliff Band (Hoodoo room `band`, rule `commit`): the pines end at a band of red sandstone across the whole run, and
// three ledges drop through it. Pick one at the lip. As the player meets it (ds from the door, len 4600):
//   0..800      the approach: snow thinning over rock, bluffs closing in on both sides, boulders at the edges.
//   800..1560   three chutes, split by two sandstone fins (solid, lat -58 and +58), each marked by a chevron board:
//                 left  (lat < -58)  LOW LEDGE: the band rolls down a ride-around ramp here. A curved rail down the ramp.
//                                    Safe, no air, slower.
//                 mid   (|lat| < 58) MID LEDGE: a K2 at the lip of a 56 cliff. A proper drop, lands on the apron.
//                 right (lat > 58)   HIGH LEDGE: a timber K3 at the lip, the long launch. Three hoodoos stand in the
//                                    right half of the landing: carry past them or land on one.
//   1560        THE BAND: D56 over mid and right (a partial cliff), the left rolls round.
//   1600..2700  the apron: wide snowy sandstone, the hoodoos of the high line's landing, rock showing everywhere.
//   2700..4600  the release: a right berm, rollers, wind lips in the lee of boulders, bluffs stepping back.
// Play rule (commit): three heights at one lip, decided 700 units before it when the fins split the run.
// Models: kit pieces (hd_fin*, hd_hoodoo*, hd_bluff*, hd_boulder*); the chevron boards are Pchev.
const HD_BAND_LIP = 1560, HD_BAND_FIN = 58;
hoodooRoom({
  id: 'band', name: 'Cliff Band', rule: 'commit', len: 4600, w: 330,
  what: 'A red cliff band across the run, split three ways by sandstone fins: roll the low ramp on the left, drop the mid ledge off a kicker, or take the timber kicker on the high ledge for the long launch over the hoodoos.',
  build() {
    const objs = [], o = (m, ds, lat, rot) => objs.push({ m, ds, lat, rot: rot || 0 });
    // the two fins that split the chutes: segments every 13, rising from the snow and ending at the lip
    for (const l of [-HD_BAND_FIN, HD_BAND_FIN]) for (let d = 860; d < HD_BAND_LIP - 30; d += 13) o('hd_fin' + ((d / 13 | 0) % 3), d, l + Math.sin(d * 0.013) * 3);
    // a hoodoo at each fin's nose, so the split reads from far off
    o('hd_hoodoo1', 820, -HD_BAND_FIN - 4); o('hd_hoodoo0', 826, HD_BAND_FIN + 4);
    // the high line's landing: three hoodoos in the right half of the apron (land long)
    o('hd_hoodoo3', 1760, 110); o('hd_hoodoo0', 1900, 60); o('hd_hoodoo2', 2040, 130);
    // talus under the cliff: red blocks fallen at its foot, out past the piste edge
    for (const [d, l, k] of [[1610, 172, 1], [1640, 196, 0], [1620, 228, 2], [1660, 260, 1]]) o('hd_boulder' + k, d, l, d);
    // the apron's scatter: boulders fallen from the band, off the lines
    for (const [d, l, k] of [[1700, -150, 1], [1850, -40, 2], [2200, -120, 0], [2350, 150, 1], [2600, 20, 2], [3100, -140, 0], [3550, 150, 1], [3900, -60, 2], [4300, 120, 0]]) o('hd_boulder' + k, d, l, d);
    const ev = [
      [0, 'w330 g0.3 t:pack'],
      [300, 'J1@-120'],
      [560, 'K1@40'],
      [780, 'Pchev@-' + HD_BAND_FIN + ':-1 Pchev@' + HD_BAND_FIN + ':1'],
      [920, 'R520@-120,-130,-150,-160,-140^3,7,9,9,5'],     // the low chute's rail, curving out then back toward the ramp
      [1380, 'K3w@112'],                                    // the high ledge: the long launch
      [1460, 'K2@0'],                                       // the mid ledge
      [HD_BAND_LIP, 'D56@-' + HD_BAND_FIN + ',400'],
      [1600, 'R420@-140,-120,-100,-100^3,8,8,4'],         // down the low ramp, a second curved rail
      [2200, 'w380'],
      [2700, 'g0.32'],
      [2800, 'br30:800'],
      [2800 + 419, 'o7'],
      [3420, 'J2@90'],
      [3600, 'R360@-80,-100,-90^3,9,4'],
      [3800, 'o6'],
      [4000, 'K2@-40'],
      [4300, 'w300'],
    ];
    const room = {
      col: '#fbf6f4', tint: 0.2, pat: 'cord', clear: true, objs, threshold: 'hd_hoodoo2',
      edge: [{ m: ['hd_bluff1', 'hd_bluff0', 'hd_bluff2'], d0: 20, rows: 1, gap: 64, skip: 0.05 },
        { m: ['hd_ponderosa0', 'hd_boulder1', 'hd_hoodoo2', 'hd_ponderosa1'], d0: 90, rows: 2, gap: 36, rowGap: 30, skip: 0.35, jit: 20 }],
      paint(ds, lat, cs, on, hw) {
        hdNoon(cs, ds, lat);
        // the band itself: a strip of bare rock along the lip, and the apron below it ragged with rock
        // the band's top: the last 30 before the lip is bare sandstone in strata rows (4 units each, red, pale, deep,
        // with a white rim rock at the very edge), ragged on its uphill side where the snow lies over it, so the cliff
        // edge reads as a red rock edge across the drop and stops at the fin where the ramp begins (Matt, 2026-12-15)
        const e = HD_BAND_LIP + 3 - ds, sideIn = lat > -HD_BAND_FIN + 3;
        if (sideIn && e > 0 && e < 34 - 10 * vnoise(lat * 0.06, 1, 62)) {
          const row = Math.floor(e / 4), cell = Math.floor(lat / 4);
          const c = row === 0 ? HD.rim[cell & 1] : row === 1 ? HD.deep[cell % 3 & 1] : [HD.red, HD.pale, HD.red, HD.deep][row % 4][(((cell + row) % 3) + 3) % 3];
          if (row >= 6 && hashf(cell, row, 63) < 0.5) return; // snow patches over the top rows
          cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return;
        }
        // under the lip, the cliff's foot in its shadow: red scree in blocky cells, thinning out down the apron
        const f = ds - HD_BAND_LIP;
        if (sideIn && f > 0 && f < 110) {
          const cell = hashf(Math.floor(ds / 5), Math.floor(lat / 5), 64), t = f / 110;
          if (cell > 0.05 + t * 0.95) { const c = cell > 0.85 ? HD.deep[0] : cell > 0.6 ? HD.pale[0] : cell > 0.35 ? HD.red[1] : HD.red[0]; cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return; }
        }
        hdRockShow(ds, lat, cs, on, hw, ds < 800 ? 0.6 : ds < 2800 ? 1 : 0.7, 62);
      },
    };
    return { room, ev };
  },
});
