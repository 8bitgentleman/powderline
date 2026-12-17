// ==== 31_carve.js ====
// Four-view carving: build a Vox from four flat pixel drawings instead of voxel code (trial, 2026-12-17).
// Ported from the visual-hull carve in github.com/danielwh2/sprite-stacking (MIT, views_to_slices.py `carve`).
//
// carveVox(V, o) -> Vox. V holds four pictures as rows of characters ('.' or ' ' = empty, any other character
// is a palette key) and the palette:
//   V.pal   { ch: 0xrrggbb }        colours by character
//   V.glow  'abc'                   characters that glow (Vox flag 2: never shaded, lit at night)
//   V.top   sy rows of sx           looking straight down; row = y, column = x
//   V.side  sz rows of sx           looking from -y (row 0 is the top layer, z = sz-1); also paints the +y side
//   V.side2 (optional) sz x sx      the +y side, when the two sides differ (same orientation as side)
//   V.front sz rows of sy           looking from -x (the x = 0 end); column = y
//   V.back  sz rows of sy           looking from +x; column = y (not mirrored: same columns as front)
// o.round: clip each layer to the ellipse its side and front spans describe (towers, pots, round bodies); true for
// every layer, or a number: round only the layers from that z up (a round body on a square plinth).
//
// A voxel is kept only where every view covers it: top AND side AND (front OR back). So the views set the
// silhouette, and nothing hidden from all four (a hollow, a truck bed, a chimney beside a taller cab) can be
// drawn: two small things at the same height cross over into ghost blocks. Each surface voxel takes the colour
// of the view its open face looks at: the top view where nothing is above it (or a steep step within 2 px under
// an overhang, which reads as wall), the side view on +/-y faces, front on -x, back on +x. The game's own
// toModel() shades the faces afterwards, so draw the views in flat material colours, not with painted shading.
function carveVox(V, o) {
  o = o || {};
  const sx = V.top[0].length, sy = V.top.length, sz = V.side.length;
  const px = (rows, c, r) => { const ch = rows[r] && rows[r][c]; return ch && ch !== '.' && ch !== ' ' ? ch : null; };
  const occ = new Uint8Array(sx * sy * sz), I = (x, y, z) => x + sx * (y + sy * z);
  for (let z = 0; z < sz; z++) {
    const r = sz - 1 - z;
    const along = [], across = [];
    for (let x = 0; x < sx; x++) along[x] = !!px(V.side, x, r) || !!(V.side2 && px(V.side2, x, r));
    for (let y = 0; y < sy; y++) across[y] = !!px(V.front, y, r) || !!px(V.back, y, r);
    let ell = null;
    if (o.round === true || (typeof o.round === 'number' && z >= o.round)) {
      const xs = along.flatMap((b, i) => b ? [i] : []), ys = across.flatMap((b, i) => b ? [i] : []);
      // a gap in the row means separate posts or legs: keep those square
      if (xs.length && ys.length && xs.length === xs[xs.length - 1] - xs[0] + 1 && ys.length === ys[ys.length - 1] - ys[0] + 1)
        ell = [(xs[0] + xs[xs.length - 1]) / 2, (ys[0] + ys[ys.length - 1]) / 2, (xs[xs.length - 1] - xs[0]) / 2 + 0.5, (ys[ys.length - 1] - ys[0]) / 2 + 0.5];
    }
    for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      if (!along[x] || !across[y] || !px(V.top, x, y)) continue;
      if (ell) { const dx = (x - ell[0]) / ell[2], dy = (y - ell[1]) / ell[3]; if (dx * dx + dy * dy >= 1) continue; }
      occ[I(x, y, z)] = 1;
    }
  }
  const on = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < sx && y < sy && z < sz && occ[I(x, y, z)];
  // the nearest drawn pixel in a view's row: views disagree by a pixel at their edges and gaps
  const edge = (rows, r, i) => {
    const row = rows[r]; if (!row) return null;
    for (let k = 0; k < row.length; k++) for (const j of [i - k, i + k]) if (px(rows, j, r)) return row[j];
    return null;
  };
  const v = new Vox(sx, sy, sz), chs = new Array(sx * sy * sz).fill(null);
  const covered = new Uint8Array(sx * sy);
  for (let z = sz - 1; z >= 0; z--) {
    const r = sz - 1 - z, above = covered.slice();
    for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) if (on(x, y, z)) covered[x + sx * y] = 1;
    for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) {
      if (!on(x, y, z)) continue;
      // distance to empty in this layer: -x, +x, -y, +y
      const d = [0, 0, 0, 0];
      for (let k = 1; ; k++) if (!on(x - k, y, z)) { d[0] = k; break; }
      for (let k = 1; ; k++) if (!on(x + k, y, z)) { d[1] = k; break; }
      for (let k = 1; ; k++) if (!on(x, y - k, z)) { d[2] = k; break; }
      for (let k = 1; ; k++) if (!on(x, y + k, z)) { d[3] = k; break; }
      let face = 0; for (let k = 1; k < 4; k++) if (d[k] < d[face]) face = k;
      const depth = d[face], isAbove = above[x + sx * y];
      let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) {
        const X = x + dx, Y = y + dy;
        if (X >= 0 && Y >= 0 && X < sx && Y < sy && above[X + sx * Y]) { near = true; break; }
      }
      let ch;
      if (!isAbove && !(depth <= 2 && near)) ch = px(V.top, x, y);
      else if (isAbove && depth > 2 && chs[I(x, y, z + 1)]) ch = chs[I(x, y, z + 1)];
      else if (face === 0) ch = edge(V.front, r, y);
      else if (face === 1) ch = edge(V.back, r, y);
      else if (face === 2) ch = edge(V.side, r, x);
      else ch = edge(V.side2 || V.side, r, x);
      ch = ch || px(V.top, x, y);
      chs[I(x, y, z)] = ch;
      const col = V.pal[ch];
      if (col === undefined) throw new Error('carveVox: no colour for "' + ch + '"');
      v.set(x, y, z, col, V.glow && V.glow.includes(ch) ? 2 : 1);
    }
  }
  return v;
}
