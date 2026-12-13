// ==== 48_mountain_models3_lift.js ====
// Pocket Peak's gondola line over the run (docs/courses/mountain/, phase 5), from the lift models in
// 48_mountain_models2_lift.js (mt_pylon, mt_gondola_a|b) and one new piece:
//   mt_cable          a length of haul rope, 40 along x, hung at MTL_Z. 40 x 2 x 1, no collision
// mtLiftLine lays the whole line as room objs: a pylon each side of the run, the two ropes out past both to a desktop
// window's edge, and cabins hanging still on them. Scenery only: it is not a PROPS lift, so nothing moves and the sim
// never sees it (a moving line would have to be a scripted prop, which changes the course script).
const MTL_Z = 45, MTL_ROPE = 14.5; // rope height on the pylon, and its offset along the run from the pylon's middle
def('mt_cable', { N: 32, col: 0 }, () => {
  const v = new Vox(40, 2, 1);
  for (let x = 0; x < 40; x++) for (let y = 0; y < 2; y++) v.set(x, y, 0, x % 9 === 0 ? 0x4a4e58 : y ? 0x30323c : 0x22242c);
  return v;
});
// ds: where it crosses; L: the pylons' lat (+-L); reach: how far out the ropes run; cabins [[side of the pylon -1|1, lat, 'a'|'b']]
function mtLiftLine(ds, L, reach, cabins) {
  const out = [];
  for (const sd of [-1, 1]) out.push({ m: 'mt_pylon', ds, lat: sd * L, rot: PL_X });
  for (const r of [-1, 1]) for (let l = -reach + 20; l < reach; l += 40) out.push({ m: 'mt_cable', ds: ds + r * MTL_ROPE, lat: l, rot: PL_X, fl: OB_NOCOL, oz0: MTL_Z - 1 });
  for (const [r, lat, k] of cabins) out.push({ m: 'mt_gondola_' + k, ds: ds + r * MTL_ROPE, lat, rot: PL_X + (r > 0 ? 0 : Math.PI), fl: OB_NOCOL, oz0: MTL_Z - 39 });
  return out;
}
