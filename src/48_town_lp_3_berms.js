// ==== 48_town_lp_3_berms.js ====
// Lampline room 3, Berm Valley (town piece lp_berms, rule: surface). An open slope with chalets, the line swinging
// through six big banked berms. Ideas only.
//
// Every berm has a powder lane on its inside (a braid lane, t<len>:pow): cut the inside low and you ride the shorter
// line but bog down in powder and lose the bank; carve high on the packed wall and you keep the speed. Between the
// berms: rollers, a curved rail, kickers on the exit side. Chalets in clumps on both sides, lamps on the berm apexes.
// Note: the turns lengthen the room past its nominal len (scriptSeq only counts the straights).

const LP_BERMS_LEN = 6600;
townPiece({
  id: 'lp_berms', name: 'Berm Valley', rule: 'surface', tod: 'night', len: LP_BERMS_LEN, w: 290,
  what: 'Six big banked berms down an open slope of chalets: carve high on the packed bank to keep your speed, or cut the inside through deep powder, shorter but slow.',
  build() {
    const L = 't620:pow@-160,-60', R = 't620:pow@60,160';
    const ev = [
      [0, 'w290 g0.27'], [300, 'K1'],
      [700, L + ' b30l40:820'], [900, 'o6'],
      [1300, R + ' b30r45:780'], [1500, 'K2@-30'],
      [2100, 'R420@-50,-10,-30,-60^m:gold'],
      [2700, L + ' b32l45:760'], [2900, 'J1@100'],
      [3400, R + ' b32r50:740'], [3700, 'o8'], [4100, 'K2'],
      [4600, L + ' b28l40:800'], [5000, 'R380@40,0,20,50^m:gold'],
      [5600, R + ' b30r40:800'], [6000, 'K1@50'],
    ];
    const ch = ['cottage_snow', 'cottage_blue', 'lodge', 'snowspruce1', 'snowpine', 'woodpile'];
    const room = {
      col: '#dce4fa', tint: 0.3, pat: 'cord', amb: LP.blue, clear: true, bermLamps: 'lp_lamp_w',
      // chalets stand right at the top of the banks (in view as you carve high), spruce behind them
      edge: [{ m: ['cottage_snow', 'cottage_blue', 'snowspruce1', 'cottage_snow'], d0: 18, rows: 1, gap: 46, skip: 0.35, jit: 10 },
        { m: ['snowspruce0', 'snowspruce1', 'snowpine'], d0: 70, rows: 2, gap: 28, skip: 0.4, jit: 30 }],
      clumps: [[400, -260], [1200, 280], [2000, -270], [2600, 300], [3300, -290], [4300, 280], [5200, -280], [6200, 270]].map(([ds, lat]) => ({ ds, lat, n: 5, r: 70, m: ch })),
      scatter: [{ m: ['snowdrift'], per: 3, w: 0.9 }],
    };
    return { room, ev };
  },
});
