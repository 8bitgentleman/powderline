// ==== 65_clock.js ====
// Live clocks on props (render only). A model whose def carries a `clock` spec gets the player's run time drawn on
// its clock faces every frame, the same time the HUD shows (counting from the go, frozen on the finish time).
// The digits are not baked into the prop: each character is its own tiny baked model, built once per face and
// character on first use, at the host's angle count, and drawn right after the host at the offset its voxels would
// have had inside the host. So they turn, light and depth-sort like the rest of the prop.
//   clock: { fmt, k, zt, faces }
//     fmt    'cs': M:SS.CC (the HUD's format), 's': M:SS
//     k      voxels per font pixel; zt the z of the top row of the digits; font is MTG_SMALL (48_mountain_models3_gates.js)
//     faces  [{ axis, at, n, start, dir }]: the digits run along `axis` ('x' or 'y') in the plane x = at or y = at
//            (the other axis), first column at `start`, reading toward +axis (dir 1) or -axis (dir -1, a mirrored or
//            back face). n is the face's outward normal [nx, ny]: a face is only drawn while it faces the camera.
// Used by mt_fin_sign (the finish gate's clock) and mt_timing (the summit timing tower).
const CLOCK = { glyphs: new Map() };
function clockText(G, fmt) {
  const run = G.run; if (!run) return fmt === 's' ? '0:00' : '0:00.00';
  let t = run.done ? run.time : Math.max(0, run.t);
  if (!isFinite(t)) t = 0;
  if (fmt === 's') { t = Math.min(599, Math.floor(t)); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  return fmtTime(Math.min(599.99, t)); // rounded like the HUD (80_ui.js), so the two always agree
}
// one character of one face as a baked model: { m, w } (w its width in voxels)
function clockGlyph(host, fi, ch) {
  const key = host.name + '|' + fi + '|' + ch;
  let g = CLOCK.glyphs.get(key); if (g) return g;
  const C = host.def.clock, F = C.faces[fi], k = C.k, rows = MTG_SMALL[ch].split(' '), w = rows[0].length * k;
  const v = F.axis === 'x' ? new Vox(w, (host.sh - 2), C.zt + 1) : new Vox((host.sw - 2), w, C.zt + 1);
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
    const col = i * k + a, l = F.dir > 0 ? col : w - 1 - col, z = C.zt - j * k - b;
    if (F.axis === 'x') v.set(l, F.at, z, MT.lemon, 2); else v.set(F.at, l, z, MT.lemon, 2);
  } });
  const m = v.toModel(); m.name = host.name + '_clock'; m.outline = false; m.shadow = false;
  bakeModel(m, host.Nang);
  g = { m, w }; CLOCK.glyphs.set(key, g); return g;
}
// draw the clock digits of host model m, drawn at screen (sx, sy) turned by ang; foot its depth row (zb only)
function drawClock(G, ctx, m, sx, sy, ang, foot, zb) {
  const C = m.def.clock, txt = clockText(G, C.fmt), N = m.Nang;
  const aq = Math.round(ang / TAU * N) * TAU / N, c = Math.cos(aq), s = Math.sin(aq);
  for (let fi = 0; fi < C.faces.length; fi++) {
    const F = C.faces[fi];
    if (s * F.n[0] + c * F.n[1] <= 0.05) continue; // turned away from the camera: hidden behind the box
    const half = F.axis === 'x' ? (m.sw - 2) / 2 : (m.sh - 2) / 2;
    let pos = 0;
    for (const ch of txt) {
      const g = clockGlyph(m, fi, ch);
      const lo = F.dir > 0 ? F.start + pos : F.start - pos - (g.w - 1); // the lowest host coordinate the glyph covers
      const d = lo - half + g.w / 2, du = F.axis === 'x' ? d : 0, dv = F.axis === 'x' ? 0 : d;
      const ox = c * du - s * dv, oy = (s * du + c * dv) * SQ;
      if (zb) zbB(ctx, g.m, sx + ox, sy + oy, ang, foot + oy); else drawBaked(ctx, g.m, sx + ox, sy + oy, ang);
      pos += g.w + C.k;
    }
  }
}
