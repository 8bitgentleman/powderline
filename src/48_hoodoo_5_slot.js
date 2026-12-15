// ==== 48_hoodoo_5_slot.js ====
// Turquoise Slot (Hoodoo room `slot`, rule `commit`): the run tips into a slot canyon of turquoise ice, the steepest
// pitch of the course. As the player meets it (len 6400):
//   0..1400     the entry: narrows to 240, turquoise ice walls rise on both sides; three whoops, then two ice benches
//               step down it, left then right (pop off, or ride the low side round), then a clear run-in to the launch
//               (nothing in the last 600: the launch needs your speed). Chevron board? no: the red run-in arrows of the big kicker say it.
//   1400        THE SLOT LAUNCH: a K3 aimed straight down the canyon (A1110, a Corner Cut). Below it the slot snakes
//               right, left, right round three red-rock buttresses; the launch carries straight over all of them to a
//               painted deck 1110 further down the run. Pop off the lip (or boost) to make it, at any cruising speed; hit it
//               without a pop and you fall short into the bends and go back before the kicker (Matt, 2026-12-15: the first
//               cut asked for tuck + pop and he never made it). Go round the kicker (as the bots do) and you drop into the slot
//               floor: three tight bends of glare ice, slower, but sure.
//   3040..5200  the pitch: g0.46, ice floor, ice walls again, rollers, then a big kicker over a crevasse across the slot
//               (an ice gap), with a snow bridge on the right for anyone who doesn't want the air.
//   5200..6400  the canyon opens into the fins: red rock again, the grade eases.
// Play rule (commit): one launch decides the room, and missing it costs. The snow bridge is the second, smaller commit.
// Models (hd_slot_*): buttress (a red-rock knuckle the slot snakes round, capped with turquoise ice), icicle curtain.
const HD_SLOT_K = 1400, HD_SLOT_SNAKE = 40 + 60 * Math.PI / 180 * 200 * 2 + 200 * 2 + 120 * Math.PI / 180 * 200; // ~1278

// buttress: a knuckle of red rock with turquoise ice poured over its top and down its faces, 60 x 60 x 56
def('hd_slot_buttress', { N: 32, col: 26, outline: 'soft' }, () => {
  const v = new Vox(64, 64, 58), c = 32;
  for (let z = 0; z < 52; z++) {
    const r = 28 - z * 0.22 + 2 * Math.sin(z * 0.6) * (z % 10 < 5 ? 1 : 0);
    v.cyl(c, c, z, z + 1, r, (x, y) => { const a = Math.atan2(y - c, x - c); return Math.abs(Math.sin(a * 5 + z * 0.05)) < 0.07 ? HD.crack : hdStrata(z, Math.floor(a * 6 + 12), 31); });
  }
  // ice poured over: drips down the faces from the top, a thick turquoise cap
  for (let a = 0; a < TAU; a += 0.09) {
    const L = 10 + hashf(Math.floor(a * 20), 3, 33) * 30;
    for (let z = 52 - L; z < 52; z++) { const r = 28 - z * 0.22 + 0.8; v.set(c + Math.cos(a) * r, c + Math.sin(a) * r, z, z > 48 - L * 0.3 ? HD.tqL : mtPick(HD.tq, Math.floor(a * 9), 34)); }
  }
  v.cyl(c, c, 52, 56, (t) => 17 - t * 6, (x, y, z) => z === 55 ? HD.snow : z === 54 ? HD.tqW : HD.tq[0], 1);
  return v;
});
// a curtain of icicles hung off a rim, look only, 40 long
def('hd_slot_curtain', { N: 32, col: 0, outline: 'soft' }, () => {
  const v = new Vox(40, 10, 40);
  v.box(0, 4, 32, 40, 10, 40, (x, y, z) => z === 39 ? HD.snow : hdStrata(z, x, 35));
  for (let x = 0; x < 40; x++) { const L = 6 + (hashf(x, 1, 36) * 26 | 0); for (let z = 32 - L; z < 32; z++) v.set(x, 4 + (x % 3 === 0 ? 0 : 1), z, z < 32 - L * 0.7 ? HD.tqW : mtPick(HD.tq, x, 37)); }
  return v;
});

hoodooRoom({
  id: 'slot', name: 'Turquoise Slot', rule: 'commit', len: 6400, w: 240,
  what: 'The steepest pitch: a slot canyon of turquoise ice. One launch at the top carries straight over the slot as it snakes round three red-rock buttresses; miss it and you go back. Ride the floor instead and the bends are slow but sure. Then a big air over an ice gap, or the snow bridge.',
  build() {
    const objs = [], o = (m, ds, lat, rot, ex) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, ex));
    const snakeEnd = HD_SLOT_K + Math.round(HD_SLOT_SNAKE);
    // the buttresses on the inside of each bend of the snake (look only: they are off the piste, the run bends round them)
    o('hd_slot_buttress', HD_SLOT_K + 250, 170, 0, { fl: OB_NOCOL }); o('hd_slot_buttress', HD_SLOT_K + 680, -170, 0, { fl: OB_NOCOL }); o('hd_slot_buttress', HD_SLOT_K + 1120, 175, 0, { fl: OB_NOCOL });
    // icicle curtains on the rims of the pitch
    for (let d = snakeEnd + 200; d < 5100; d += 180) for (const sd of [-1, 1]) o('hd_slot_curtain', d + (sd > 0 ? 90 : 0), sd * 150, sd > 0 ? Math.PI / 2 : -Math.PI / 2, { fl: OB_NOCOL });
    const ev = [
      [0, 'w240 g0.34 t:pack'],
      [100, 'G1200l^64:ice~18 G1200r^64:ice~18'],
      // the entry steps down the canyon in ice benches, left then right (pop off each, or ride the low side round),
      // then whoops into the launch
      [140, 'o6'],
      [250, 'o6'],
      [360, 'o6'],
      [520, 'D12@-120,-40'],
      [780, 'D12@40,120'],
      [HD_SLOT_K, 'K3 A1110:220 s40 r60:200 s200 l120:200 s200 r60:200'],
      [snakeEnd + 60, 'g0.46 t:ice'],
      [snakeEnd + 120, 'G1900l^80:ice~14 G1900r^80:ice~14'],
      // the pitch: a rail along the right wall, a kicker, an ice step across the slot, another kicker
      [snakeEnd + 300, 'R480@60,70,80,70^3,10,10,4'],
      [snakeEnd + 500, 'o8'],
      [snakeEnd + 700, 'K1@-60'],
      [snakeEnd + 1250, 'D12'],
      [snakeEnd + 1550, 'K1@50'],
      [snakeEnd + 950, 'o7'],
      [4500, 'K3@-30'],
      [4760, 'X120@-300,50 X120@104,300'],
      [5200, 't:pack g0.3 w300'],
      [5400, 'K1@40'],
      [5600, 'o6'],
      [5800, 'R400@-60,-80,-70^3,9,4'],
      [6200, 'J1@-40'],
    ];
    const room = {
      col: '#c8f2f2', tint: 0.5, pat: 'glass', clear: true, objs, wallPat: 'glass', threshold: 'hd_hoodoo1',
      edge: [{ m: ['hd_bluff1', 'hd_bluff0', 'hd_bluff2'], d0: 60, rows: 2, gap: 64, rowGap: 50, skip: 0.1 }],
      paint(ds, lat, cs, on, hw) {
        // turquoise ice floor: the room's glass pattern tinted toward turquoise, white crazing
        if (Math.abs(lat) > 132) { if (ds > 5200) hdRockShow(ds, lat, cs, on, hw, 1, 65); return; } // off the floor: snow and rock, not ice
        const n = vnoise(ds * 0.015, lat * 0.03, 81);
        cs[0] = cs[0] * 0.75 + 0x6a * 0.25 * (1 + n * 0.2); cs[1] = Math.min(255, cs[1] * 0.85 + 0xe0 * 0.15); cs[2] = Math.min(255, cs[2] * 0.9 + 0xe4 * 0.1);
        if (ds > 5200) hdRockShow(ds, lat, cs, on, hw, 1, 65);
      },
    };
    return { room, ev };
  },
});
