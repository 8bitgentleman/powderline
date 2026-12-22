// ==== 48_lantern_1_chasm.js ====
// Chasm Hops (Lantern Rampart room 1, the start; rule: commit). Board tile 1: a broken rock gorge, six jumps over holes
// one after another. Ours, shrunk to a steep ~12 s opener:
//   0-700     the start on the peak's shoulder: a beacon tower burning at the gate, lantern strings over the start,
//             festival banners on poles, people seeing you off.
//   700-6400  the gorge: staggered rock benches both sides (G~), lanterns on poles down the old path. The holes come
//             about every two seconds and grow: a hop off a wind lip (44), a skewed slot (54), two pits staggered left
//             and right (ride round or hop), a kicker over a wide slot (90), rock needles to weave, a skewed slot with
//             a plank bridge in it, a timber kicker over the widest (110) with a bridge on the far right, a band of
//             needles, a skewed slot off two kickers, a wind lip over a slot split by a snow bridge.
//   Then the rampart room's big gap onto the wall.
// Models: lr_beacon (stone beacon tower with a fire basket), lr_flag (a red festival banner on a pole).

def('lr_beacon', { N: 48, col: 9, outline: 'soft', night: true }, (n) => {
  const v = new Vox(22, 22, 44);
  // a squat stone tower, battered, brick courses, a doorway, snow on its ledges
  for (let z = 0; z < 30; z++) { const r = 10 - z / 10; v.cyl(11, 11, z, z + 1, r, (x, y, zz) => lrBrick(Math.round(Math.atan2(y - 11, x - 11) * 12), zz, 61)); }
  v.box(4, 9, 0, 9, 13, 9, LRP.ink); v.box(4, 9, 9, 9, 13, 10, LRP.cope[0]);
  v.cyl(11, 11, 30, 32, 9.4, (x, y, z) => z === 31 ? LRP.snow : LRP.cope[(x + y) & 1], 0);
  // merlons round the top
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, x = Math.round(11 + Math.cos(a) * 8), y = Math.round(11 + Math.sin(a) * 8); v.box(x - 1, y - 1, 32, x + 1, y + 1, 35, LRP.brick[k % 3]); v.box(x - 1, y - 1, 35, x + 1, y + 1, 36, LRP.snow, 3); }
  // the fire basket: an iron cage on a post, flames in it
  v.box(10, 10, 32, 12, 12, 36, LRP.ink);
  for (let z = 36; z < 40; z++) for (let y = 8; y < 15; y++) for (let x = 8; x < 15; x++) {
    const e = x === 8 || x === 14 || y === 8 || y === 14;
    if (e && (x + y + z) % 2) v.set(x, y, z, 0x2a2430);
  }
  for (let z = 37; z < 44; z++) { const r = 3.2 - (z - 37) * 0.42; if (r > 0) v.cyl(11.5, 11.5, z, z + 1, r, z < 39 ? 0xffe070 : z < 41 ? 0xff9a30 : 0xff5a20, 2); }
  return v;
});
def('lr_flag', { N: 16, col: 1.4 }, () => {
  const v = new Vox(9, 4, 30);
  for (let z = 0; z < 30; z++) v.set(1, 2, z, z > 27 ? LRP.gold : 0x5a3a2a);
  for (let z = 14; z < 28; z++) for (let x = 2; x < 8; x++) { const sway = Math.round(Math.sin((x + z * 0.3) * 0.9) * 0.6); v.set(x, 2 + sway, z, z === 27 || z === 14 ? LRP.gold : x === 7 && z % 2 ? LRP.redD : lrPick(LRP.red, x + z)); }
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, { lr_beacon: { c: '#ff9030', dz: 40, sz: 1.8, a: 0.9, flick: 1 } });

function lrcBuild() {
  const objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  // the start: beacon at the gate, flags, lantern strings, crowd
  put('lr_beacon', 260, -128); put('lr_beacon', 330, 132);
  for (const [d, l] of [[80, -110], [80, 110], [420, -112], [420, 112], [600, -110], [600, 110]]) put('lr_flag', d, l, l < 0 ? 0 : Math.PI);
  put('lr_string220', 180, 0, 0, { fl: OB_NOCOL | OB_OVER }); put('lr_string220', 470, 0, 0, { fl: OB_NOCOL | OB_OVER });
  for (let k = 0; k < 10; k++) put('fan' + (k % 6), 300 + (k % 5) * 22, (k < 5 ? -1 : 1) * (100 + (k * 7) % 14), k);
  // the old path's lanterns down the gorge, both sides, every ~170 (non-solid: in the run near the benches)
  const holes = [1000, 1550, 2100, 2250, 2800, 3700, 4120, 5160, 5720];
  for (let d = 760; d < 6200; d += 170) {
    if (holes.some(h => Math.abs(h - d) < 90)) continue;
    for (const sd of [-1, 1]) put('lr_lant', d + (sd > 0 ? 85 : 0), sd * 96, 0, { fl: OB_NOCOL });
  }
  // banners where the holes are, so each one reads from up the run
  for (const h of holes) for (const sd of [-1, 1]) put('lr_flag', h - 40, sd * 104, sd < 0 ? 0 : Math.PI);
  const ev = [
    [0, 'w300 g0.26 t:pack'], [300, 'x'],
    [700, 'w250 g0.34 G5500l^90~36 G5500r^90~36'],
    [900, 'J1@-30 J1@40'], [1000, 'Y44:70'],
    [1500, 'K1@0'], [1550, 'Y54:80/0.25'],
    [2100, 'Y70:80@-140,-8'], [2250, 'Y70:80@8,140'],
    [2640, 'K1@-20 K1@50'], [2800, 'Y90:90'],
    [3250, 'T22@-70^40 T18@60^34'], [3420, 'T20@0^38'],
    [3700, 'Y60:100@-400,-18/0.3 Y60:100@18,400/0.3'],
    [3960, 'K2w@-40'], [4120, 'Y110:120@-400,70 Y110:120@108,400'],
    [4560, 'T18@-90^30 T20@-20^36 T18@104^30'], [4700, 'J1@-55 J1@25'],
    [5020, 'K1@-40 K1@60'], [5160, 'Y64:90/-0.25'],
    [5600, 'J2@0'], [5720, 'Y80:100@-400,-30 Y80:100@10,400'],
    [6200, 'w350 g0.32'],
  ];
  return { ev, room: { col: '#d8dcec', tint: 0.3, pat: 'sastrugi', amb: '#34408a', light: ['#ffa040', '#ff6a3a'], lightLats: [-0.9, 0.9], lightStep: 340, lightA: 0.3, clear: true,
    edge: [{ m: ['lr_pine', 'snowrock1', 'lr_pine', 'snowspruce1'], d0: 10, rows: 3, gap: 22, skip: 0.3 }], objs } };
}
lrRoom({ id: 'chasm', name: 'Chasm Hops', rule: 'commit', len: 6400, w: 300,
  what: 'Drop off the beacon peak into a broken gorge and hop the holes one after another, each wider than the last, to the big gap onto the wall.',
  build: lrcBuild });
