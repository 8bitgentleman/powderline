// ==== 48_mountain_cliffs.js ====
// What every section of the small mountain is dressed with (docs/courses/mountain/): the step up to a plateau on either
// side of the run, and the helpers that stand a crowd, market, stands and forest along it. All of it is scenery: the ride
// never knows. Used by the plaza (48_mountain_plaza.js) and the rest of the run (48_mountain_run.js).
//
// ---------- cliffs and plateaus ----------
// The run sits between two steps up. cliffs(table) takes one entry a tier, { '-1': walls, 1: walls }, where a side's walls
// are [from, how many lengths, lat of the foot]. Where the next wall stands further in, its near end turns and runs across
// the screen out to the last one: that face looks straight at the camera, so it is what shows the height. Where the next
// wall stands further out, the plateau ends and leaves a bay at the run's level, with a chalet or the big screen in it.
// The raised ground is paint: height only ever lifts things up the screen, and one sheet of level snow lifted looks the
// same as before. What stands on it is lifted (z in objs), and the paint runs on past a plateau's far end by its height.
//   .at(d, lat)          how many steps up the ground is; .at.near is then how far it is from the closest wall or far end
//   .walls(bend)         every length of wall: [model, d, lat, rot, z]. bend(d) is the run's curvature there: round a bend the
//                        outside is longer than the run and the inside shorter, so the lengths close up or spread to still join
//   .paint(d, lat, cs)   the ground, for a room's paint hook
// a tier stands MT_CRAG_H up the screen above the one below it, measured from the ground under it (objs' zl), so the
// crags of the second tier stand right on the first one's top wherever the ground slopes
const CLIFF_LIM = 700, CLIFF_FAR = 46;
function cliffs(tiers) {
  // the painter asks about every pixel of ground, so each side's walls are filed by where they are along the run
  const CELL = 64; let file;
  const refile = () => { file = { '-1': [], 1: [] }; tiers.forEach((T, t) => { for (const sd of [-1, 1]) for (const [d0, n, l0] of T[sd]) {
    const d1 = d0 + n * MT_CRAG;
    for (let c = Math.floor((d0 - 60) / CELL); c <= Math.floor((d1 + 60) / CELL); c++) { const F = file[sd][c] || (file[sd][c] = tiers.map(() => [])); F[t].push({ d0, d1, l0 }); }
  } }); };
  refile();
  // ok(t, sd, d, l0): may the length of wall from d to d + 64 stand? The walls keep only their runs of lengths that may (in
  // place, so the plateau tops in 61_depth.js and the ground paint follow), once per course
  let pruned = false;
  const prune = (ok) => {
    if (pruned) return; pruned = true;
    tiers.forEach((T, t) => { for (const sd of [-1, 1]) {
      const out = [];
      for (const [d0, n, l0] of T[sd]) { let a = -1; for (let k = 0; k <= n; k++) { const good = k < n && ok(t, sd, d0 + k * MT_CRAG, l0); if (good && a < 0) a = k; if (!good && a >= 0) { out.push([d0 + a * MT_CRAG, k - a, l0]); a = -1; } } }
      T[sd] = out;
    } });
    refile();
  };
  const at = (d, lat) => {
    const a = Math.abs(lat), F = file[lat < 0 ? -1 : 1][Math.floor(d / CELL)]; let up = 0, near = 1e3;
    if (F) for (let t = 0; t < F.length; t++) {
      let on = false;
      for (let k = 0; k < F[t].length; k++) {
        const { d0, d1, l0 } = F[t][k]; if (d < d0 - 60 || d > d1 + 60) continue;
        const dd = Math.max(d0 - d, d - d1), dl = l0 - a;
        if (dd < 0 && dl < 0) on = true;
        near = Math.min(near, dl > 0 && dd > 0 ? Math.hypot(dd, dl) : dl > 0 || dd > 0 ? Math.max(dd, dl) : Math.min(-dd, -dl));
      }
      if (on) up++;
    }
    at.near = near; return up;
  };
  const walls = (bend) => {
    const out = []; let q = 0; const crag = () => 'mt_crag' + (q++ * 2 % 3);
    const X = -MT_CRAG_IN + 33, Y = -MT_CRAG_IN + 25; // from a wall's foot to the middle of the model, along it and back from it
    const long = (d, lat) => bend ? 1 - bend(d) * lat : 1; // how long one unit of run is out at this lat
    tiers.forEach((T, t) => { for (const sd of [-1, 1]) {
      let end = -1, last = CLIFF_LIM;
      for (const [d0, n, l0] of T[sd]) {
        const prev = d0 <= end ? last : CLIFF_LIM, turn = l0 < prev, rot = sd < 0 ? PL_L : PL_R, z = t * MT_CRAG_H, d1 = d0 + n * MT_CRAG;
        if (turn) {
          out.push(['mt_crag_turn', d0 + X, sd * (l0 + X), sd < 0 ? -PL_X : 0, z]);
          // (the last length across meets the wall before at its outer end, inside that plateau: vMtCrag bury)
          for (let l = l0 + MT_CRAG; l < prev - 8; l += MT_CRAG) if (long(d0, sd * l) > 0.3) out.push([crag() + (l + MT_CRAG >= prev - 8 ? (sd < 0 ? '_bh' : '_bl') : ''), d0 + Y, sd * (l + X), -PL_X, z]);
        }
        // stepping back out from a wall just before: the first length's near end stands against that plateau (vMtCrag bury)
        let bury = d0 <= end && l0 > last ? (sd > 0 ? '_bl' : '_bh') : '';
        for (let d = turn ? d0 + MT_CRAG / Math.max(0.3, long(d0, sd * l0)) : d0; d < d1 - 1;) {
          const k = long(d, sd * l0); if (k < 0.3) { d += MT_CRAG; continue; }
          out.push([crag() + bury, Math.min(d, d1 - MT_CRAG / k) + X / k, sd * (l0 + Y), rot, z]); bury = '';
          d += MT_CRAG / k;
        }
        end = d1; last = l0;
      }
    } });
    return out;
  };
  // a plateau is brighter, cleaner snow than the run; the ground under a wall and past a far end is in its shade
  const RGB = [MT_PLATEAU >> 16, MT_PLATEAU >> 8 & 255, MT_PLATEAU & 255];
  // paint.cover does the plateaus alone and says if it did: it replaces what is under it, so the painter asks it first
  // and skips working that out. What it found is kept for the paint call that follows on the same spot
  let cd, cl, cn, cf;
  const cover = (d, lat, cs) => {
    const far = CLIFF_FAR + 6 - vnoise(lat * 0.045, 3, 62) * 18; // the brink of a far end wanders
    let up = at(d, lat); cd = d; cl = lat; cn = at.near; cf = far;
    up = up || at(d - far, lat); // a plateau's far end stands up the screen over the ground behind it
    if (up) {
      // the top: lit powder (soft hollows like the snow below, a shade brighter the higher the tier), a bright cornice
      // along the brink over a dark rim right at the edge, so the top reads as ground up there and the edge as a drop
      const tier = at(d, lat) || at(d - far, lat), n1 = vnoise(d * 0.045, lat * 0.045, 63), n2 = vnoise(d * 0.011, lat * 0.011, 64);
      let f = 0.95 + n2 * 0.06 + n1 * 0.04 + (tier - 1) * 0.02;
      const nr = at.near; at(d, lat); const ne = at.near; at.near = nr;
      if (ne < 3) f *= 0.82; else if (ne < 12) f = Math.max(f, 1.04 - (ne - 3) * 0.006);
      for (let k = 0; k < 3; k++) cs[k] = Math.min(255, RGB[k] * f * (k === 2 ? 1 : 0.995));
      return true;
    }
    return false;
  };
  const paint = (d, lat, cs) => {
    if ((d !== cd || lat !== cl) && cover(d, lat, cs)) return;
    const far = cf, near = cn;
    // below a wall: its shadow, deep at the foot and fading over 46, cool blue, so the ground reads as lower
    const past = at(d - far - 12, lat) ? 0.2 : 0, m = 1 - Math.max(past, near < 46 ? 0.34 * Math.pow(1 - near / 46, 1.6) : 0);
    if (m < 1) { cs[0] *= m * 0.97; cs[1] *= m; cs[2] *= Math.min(1, m * 1.07); }
  };
  paint.cover = cover;
  return { at, walls, paint, prune };
}
// walls for a stretch, written by rule: each side steps in and out between base and base + 64 in runs of 2 to 5 lengths.
// spans: [[side, from, to, base of the first tier, base of the second]]; nothing stands between two spans
function cliffTiers(seed, spans) {
  const rnd = mulberry32(seed), tiers = [{ '-1': [], 1: [] }, { '-1': [], 1: [] }];
  for (const [sd, from, to, b0, b1] of spans) [b0, b1].forEach((b, t) => {
    if (!b) return;
    let d = from + t * 90, out = rnd() < 0.5;
    while (to - d >= MT_CRAG * 2) {
      const n = Math.min(Math.floor((to - d) / MT_CRAG), out ? 2 + ((rnd() * 2) | 0) : 3 + ((rnd() * 3) | 0));
      tiers[t][sd].push([d, n, b + (out ? 64 : 0)]); d += n * MT_CRAG; out = !out;
    }
  });
  return tiers;
}

// ---------- dressing ----------
// rows of [model, ds, lat, rot] along the run. hw(ds) is its half-width; out is how far past the edge a thing stands
function mtSet(hw, seed) {
  const rows = [], rnd = mulberry32(seed);
  // put things on one side (sd -1 left, 1 right), out from the edge of the run. About 100 is on screen in the boxes, 80 after
  // a name in VARY takes the next of its versions, so no two in a row match
  const VARY = { stand: ['mt_stand_a', 'mt_stand_b'], roof: ['mt_roofstand_a', 'mt_roofstand_b'], chalet: ['mt_chalet_a', 'mt_chalet_b'], board: ['mt_board_a', 'mt_board_b', 'mt_board_c'], packed: ['mt_packed_a', 'mt_packed_b'] }, used = {};
  const pick = (m) => { const v = VARY[m]; return v ? v[(used[m] = (used[m] || 0) + 1) % v.length] : m; };
  const put = (sd, list) => { for (const [m, ds, out, rot] of list) rows.push([pick(m), ds, sd * (hw(ds) + out), rot === 'in' ? (sd < 0 ? PL_L : PL_R) : rot === 'sign' ? (sd < 0 ? -2.2 : -0.8) : rot || 0]); };
  const folk = (sd, ds, n, r, out = 10) => { for (let k = 0; k < n; k++) { const d = ds + (rnd() * 2 - 1) * r; rows.push(['fan' + ((rnd() * 6) | 0), d, sd * (hw(d) + out + (rnd() * 2 - 1) * 5), rnd() * TAU]); } };
  const trees = (sd, ds, n, out = 78) => { for (let k = 0; k < n; k++) { const d = ds + k * 15 + rnd() * 8; rows.push(['snowspruce' + (k % 3), d, sd * (hw(d) + out + rnd() * 20), k % 4]); } };
  const rocks = (sd, ds, n, out = 62) => { for (let k = 0; k < n; k++) { const d = ds + k * 11; rows.push(['snowrock' + (k % 3), d, sd * (hw(d) + out + rnd() * 14), k]); } };
  // a string of bulbs along the edge between two posts
  const lights = (sd, a, n) => { const b = a + n * 11.5; put(sd, [['lanternpost', a - 4, 15], ['lanternpost', b - 7, 15]]); for (let k = 0; k < n; k++) put(sd, [['lstring', a + k * 11.5, 15]]); };
  const flags = (from, to, gap) => { let k = 0; for (let d = from; d <= to; d += gap, k++) for (const sd of [-1, 1]) put(sd, [['mt_flag_' + 'cmor'[(k + (sd > 0 ? 2 : 0)) % 4], d, 6, PL_X]]); };
  return { rows, rnd, hw, put, folk, trees, rocks, lights, flags };
}
// rows -> a room's objs: stand it all on its own level, and drop the trees and stones that would be in the rock, on its
// brink or behind a far end
function mtStand(rows, cliff, bend) {
  // (with relief plateaus, 61_depth.js draws the raised top; it sorts so its crags and what stands on it draw after it)
  const relief = typeof MT_RELIEF !== 'undefined' && MT_RELIEF;
  const objs = cliff.walls(bend).map(([m, ds, lat, rot, zl]) => ({ m, ds, lat, rot, zl }));
  for (const [m, ds, lat, rot] of rows) {
    const up = cliff.at(ds, lat), near = cliff.at.near;
    if (/^snow(spruce|rock|pine)/.test(m) && (near < (up ? 36 : 12) || cliff.at(ds - CLIFF_FAR - 10, lat) > up)) continue;
    objs.push({ m, ds, lat, rot, low: m === 'mt_frame_a', zl: up * MT_CRAG_H });
  }
  return objs;
}
