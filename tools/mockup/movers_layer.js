// Throwaway mock layer for the movers survey (not game code). Poses a mover in one state as static voxel models,
// so a shot shows what the idea would look like in the room. The sim is untouched: these are pictures of the idea.
// Used by `node tools/pl.js shoot <course> --s <s> --mock tools/mockup/movers_layer.js --mockdata <json>`, where the
// json sets SHOT.objs = [{ s, lat, m, rot, zl, z, oz0 }] (absolute s; added to whichever room holds it).
(function () {
const SH = window.SHOT;
const ramp = (v, x0, x1, y0, y1, z0, z1, col) => { for (let x = x0; x < x1; x++) { const h = Math.round(z0 + (z1 - z0) * (x - x0) / (x1 - x0 - 1)); v.box(x, y0, 0, x + 1, y1, h + 1, col); } };
// a sluice gate leaf raised: a steel wall across the gap, lemon cap, hazard band at its foot. 6 x 60 x 26
def('mv_sluice_up', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(6, 46, 26);
  v.box(0, 0, 0, 6, 46, 26, (x, y, z) => z >= 24 ? PR_LEMON : (y % 10 === 0 ? PR_STEEL : PR_STEEL2));
  for (const y of [0, 45]) v.box(0, y, 0, 6, y + 1, 26, PR_INK);
  return prHazard(v, 5);
});
// the leaf lowered into the gap: a lemon-edged ramp rising downhill (+x), red chevrons on its face. 30 x 60 x 7
def('mv_sluice_down', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(30, 46, 8);
  ramp(v, 0, 30, 0, 46, 0, 7, (x, y, z) => (y < 2 || y > 43) ? PR_LEMON : (Math.abs(((x + Math.abs(y - 23) * 0.6) % 12) - 6) < 1.6 ? 0xe8343c : PR_STEEL2));
  return v;
});
// a drawbridge leaf raised: planks standing up on end, iron straps, chains to the gallows, hazard band. 8 x 60 x 54
def('mv_leaf_up', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(8, 60, 56);
  v.box(2, 0, 0, 7, 60, 52, (x, y, z) => (z % 14 === 0) ? PR_STEEL : ((y >> 2) & 1 ? PR_TIMB : PR_TIMB2));
  for (const y of [1, 58]) { v.box(0, y, 0, 2, y + 1, 56, PR_STEEL); v.line(0, y, 55, 0, y, 30, PR_INK); }
  v.box(2, 0, 52, 7, 60, 54, PR_LEMON);
  return prHazard(v, 6);
});
// a geyser jet: a column of steam and spray, puffs widening as it rises. 28 x 28 x 70
def('mv_steam', { N: 64, outline: 'soft', shadow: false }, () => {
  const v = new Vox(28, 28, 70);
  for (let z = 0; z < 70; z++) {
    const r = 3 + z * 0.12 + 2.2 * Math.sin(z * 0.35), wob = Math.sin(z * 0.21) * 2;
    v.cyl(14 + wob, 14, z, z + 1, r, (x, y) => hashf(x, y, z) < 0.25 ? 0xbfeaf4 : z < 10 ? 0xe8fbff : 0xf4f8fc);
  }
  return v;
});
// the geyser's vent: a ring of glazed turquoise ice, lemon rim (you can ride over it), dark throat. 30 x 30 x 4
def('mv_vent', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(30, 30, 4);
  for (let x = 0; x < 30; x++) for (let y = 0; y < 30; y++) {
    const d = Math.hypot(x - 14.5, y - 14.5); if (d > 14.5) continue;
    const h = d < 4 ? 0 : Math.round(3.5 - Math.abs(d - 9) * 0.5);
    if (h <= 0) { v.set(x, y, 0, 0x1a4a58); continue; }
    v.box(x, y, 0, x + 1, y + 1, h, d > 13.4 ? PR_LEMON : hashf(x, y, 5) < 0.3 ? 0x5ad0d8 : 0x8ae8ec);
  }
  return v;
});
// a portcullis: an iron grid hung in a gatehouse arch, gap (0..) under its spikes. 4 x 56 x 44
for (const [nm, gap] of [['mv_portc_down', 0], ['mv_portc_half', 11], ['mv_portc_up', 30]]) def(nm, { N: 48, outline: 'soft', shadow: false }, () => {
  const v = new Vox(4, 104, 44);
  for (let y = 2; y < 104; y += 6) for (let z = gap; z < 44; z++) v.box(1, y, z, 3, y + 2, z + 1, z < gap + 2 ? PR_LEMON : (z % 8 < 2 ? 0xe8343c : 0x4a4250));
  for (let z = gap + 6; z < 44; z += 8) v.box(0, 0, z, 4, 104, z + 2, 0x3a3440);
  return v;
});
// an ice resurfacer: a boxy blue machine, cab on top, lemon beacon, a wet glossy smear off its back. 30 x 22 x 16
def('mv_resurf', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(36, 26, 16);
  v.box(2, 1, 1, 34, 25, 10, (x, y, z) => z === 9 ? (y < 3 || y > 22 ? PR_LEMON : 0xf4f8fc) : z < 3 ? PR_INK : (x + z) % 7 === 0 ? 0x2a8a9a : 0x3ab8c8);
  v.box(20, 5, 10, 32, 21, 15, (x, y, z) => z === 14 ? 0xf4f8fc : (z > 11 && (x === 20 || x === 31)) ? 0xfff4c0 : 0x3ab8c8);
  v.box(25, 12, 15, 27, 14, 16, PR_LEMON);
  v.box(0, 2, 0, 2, 20, 3, PR_TANG);
  return prHazard(v, 3);
});
// a slab of roof snow sliding off: a thick white block with a blue underside. 18 x 26 x 7
def('mv_slab', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(18, 26, 7);
  v.ell(9, 13, 3, 9, 13, 3.5, (x, y, z) => z < 2 ? 0xb8cce8 : hashf(x, y, z) < 0.2 ? 0xe4ecf8 : 0xfbfdff);
  return v;
});
// a fresh roof-dump pile on the street: a soft mound, lemon arrow painted on it (it pops you). 34 x 30 x 8
def('mv_pile', { N: 32, outline: 'soft' }, () => {
  const v = new Vox(34, 30, 9);
  v.ell(17, 15, 0, 16, 14, 8, (x, y, z) => hashf(x, y, z) < 0.15 ? 0xe4ecf8 : 0xfbfdff);
  return v;
});

// a big ore cart for the Ore Line: rust body, lemon rim and buffers, a lamp on its nose, ore heaped. 26 x 14 x 13
def('mv_cart', { N: 48, outline: 'soft' }, () => {
  const v = new Vox(26, 14, 13);
  for (const x of [5, 20]) for (const y of [0, 13]) v.box(x - 2, y, 0, x + 2, y + 1, 4, PR_INK);
  v.box(1, 1, 3, 25, 13, 10, (x, y, z) => z === 9 || x === 1 || x === 24 || y === 1 || y === 12 ? (z === 9 ? PR_LEMON : 0x6a3020) : (x + z) % 5 === 0 ? 0x7a3a26 : 0xa4502e);
  v.ell(13, 7, 9, 11, 5, 3.5, (x, y, z) => hashf(x, y, z) < 0.3 ? 0xc87a3a : 0x3a3440);
  v.box(0, 4, 4, 1, 10, 7, PR_LEMON); v.box(25, 4, 4, 26, 10, 7, PR_LEMON); v.box(25, 6, 7, 26, 8, 9, 0xfff4c0);
  return v;
});
// a glossy strip of fresh-flooded ice behind the resurfacer (the fast wake). 60 x 26 x 1
def('mv_wake', { N: 48, outline: false, shadow: false }, () => {
  const v = new Vox(60, 26, 1);
  v.box(0, 1, 0, 60, 25, 1, (x, y) => (y === 1 || y === 24) ? 0x9fe8ff : (x + y * 3) % 17 === 0 ? 0xffffff : 0xcff4ff);
  return v;
});
// open water with brash ice: the channel an icebreaker leaves behind it. 34 x 120 x 1
def('mv_lead', { N: 48, outline: false, shadow: false }, () => {
  const v = new Vox(34, 120, 1);
  for (let x = 0; x < 34; x++) for (let y = 0; y < 120; y++) {
    const e = Math.min(x, 33 - x) + 3 * hashf(x >> 2, y >> 2, 7); if (e < 2) continue;
    v.set(x, y, 0, hashf(x >> 1, y >> 1, 9) < 0.28 ? 0xe8f4fc : hashf(x, y, 3) < 0.5 ? 0x1c3c58 : 0x244a6a);
  }
  return v;
});
// add SHOT.objs to whichever room holds them
const rooms = new Set();
for (const o of SH.objs || []) rooms.add(o.room || '*');
for (const C of COURSES) {
  if (SH.course && !(C.id === SH.course || C.name.toLowerCase().startsWith(String(SH.course).toLowerCase()))) continue;
  for (const nm of Object.keys(C.rooms || {})) {
    const R = C.rooms[nm], keep = R.objs;
    R.objs = function (Cc, r) {
      const base = (typeof keep === 'function' ? keep(Cc, r) : keep) || [];
      const add = (SH.objs || []).filter(o => o.s >= r.s0 && o.s < r.s1).map(o => Object.assign({}, o, { ds: o.s - r.s0, fl: (o.fl != null ? o.fl : OB_NOCOL) }));
      return base.concat(add);
    };
  }
}
})();
