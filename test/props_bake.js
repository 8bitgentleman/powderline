// Headless: build and bake every prop in PROPS, check sizes, voxels and rail splines.
// node test/props_bake.js   (exits 1 on any failure)
const fs = require('fs'), vm = require('vm');
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
const sandbox = { console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } };
vm.createContext(sandbox);
const files = ['vendor/00_util_vox.js', 'vendor/10_stack.js', 'vendor/20_models_base.js', 'vendor/25_snow_models.js', 'src/30_models.js', 'src/35_props.js', 'src/36_props_more.js', 'src/38_props_over.js', 'src/37_room_models.js', 'src/39_props_works.js', 'src/40_course.js', 'src/47_rooms.js', 'src/48_props_inspo.js', 'src/48_props_inspo2.js', 'src/63_cave.js'];
let code = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
code += `
(() => {
const fails = [];
const bad = (k, msg) => fails.push(k + ': ' + msg);
// a plain wide straight course to bake rails on; the anchor sits at s = 400, lat 0
const C = buildCourse({ script: 'w300 g0.25 s1600', seed: 1, tod: 'day' });
const S0 = 400;
const voxOf = m => MODEL_DEFS[m.name].build(false);
let nModels = 0, nRails = 0;
for (const key in PROPS) {
  const P = PROPS[key];
  for (const f of ['name', 'what', 'role', 'size', 'token']) if (P[f] == null) bad(key, 'missing ' + f);
  let pieces;
  try { pieces = P.pieces(Object.assign({}, P.opts)); if (!pieces.length && P.preview) pieces = P.preview(Object.assign({}, P.opts)); } catch (e) { bad(key, 'pieces threw ' + e.message); continue; }
  if (!pieces.length) { bad(key, 'no pieces'); continue; }
  const seen = new Set(), vox = new Map();
  for (const p of pieces) {
    const m = p.m;
    if (!m || !m.strip || !(m.n > 0) || !(m.sw > 2) || !(m.sh > 2)) { bad(key, 'piece without a model'); continue; }
    for (const f of ['ds', 'dl', 'rot', 'col']) if (!Number.isFinite(p[f])) bad(key, 'piece ' + m.name + ' ' + f + ' not a number');
    if (p.sort !== 'low' && p.sort !== 'up') bad(key, 'piece ' + m.name + ' sort ' + p.sort);
    if (seen.has(m.name)) continue;
    if (!MODEL_DEFS[m.name]) { seen.add(m.name); if (m.vox) vox.set(m.name, m.vox); continue; } // generated per use (cable spans), not a def
    seen.add(m.name);
    const v = voxOf(m);
    vox.set(m.name, v);
    let filled = 0; const cols = new Set();
    for (let i = 0; i < v.f.length; i++) if (v.f[i]) { filled++; cols.add(v.c[i]); }
    if (!filled) bad(key, m.name + ' has no voxels');
    if (cols.size < 3) bad(key, m.name + ' only ' + cols.size + ' colours');
    if (v.sx > 80 || v.sy > 80 || v.sz > 48) bad(key, m.name + ' too big ' + [v.sx, v.sy, v.sz]);
    if (m.name.startsWith('prop_') && m.n < v.sz - 2) bad(key, m.name + ' top slice ' + m.n + ' well under its box ' + v.sz);
    // night variants build too
    if (MODEL_DEFS[m.name].night) getModel(m.name, true);
    try { const b = bakeModel(m, m.Nang); if (!b || b.N !== m.Nang) bad(key, m.name + ' bake missing N'); }
    catch (e) { bad(key, m.name + ' bake threw ' + e.message); }
    nModels++;
  }
  // the registry size names the main (first) piece
  const v0 = vox.get(pieces[0].m.name);
  if (v0 && (v0.sx !== P.size[0] || v0.sy !== P.size[1] || Math.abs(v0.sz - P.size[2]) > 2)) bad(key, 'size ' + P.size + ' but main piece is ' + [v0.sx, v0.sy, v0.sz]);
  const rails = P.rails ? P.rails(Object.assign({}, P.opts)) : [];
  console.log(key.padEnd(10) + ' ' + P.name.padEnd(16) + ' ' + String(pieces.length).padStart(2) + ' pieces, size ' + P.size.join('x').padEnd(9) + ' rails ' + rails.length + '  ' + P.token);
  for (const r of rails) {
    nRails++;
    if (!(r.len > 0) || !r.lats.length || !r.hs.length || (r.mat !== 'metal' && r.mat !== 'wood')) { bad(key, 'rail spec ' + JSON.stringify(r)); continue; }
    if (r.hs.some(h => !(h >= 1) || h !== Math.round(h))) bad(key, 'rail heights must be whole and >= 1 for the R token: ' + r.hs);
    const q = { s: S0 + r.ds, len: r.len, lats: r.lats.slice(), hs: r.hs.slice(), mat: r.mat };
    try { bakeRail(C, q); } catch (e) { bad(key, 'bakeRail threw ' + e.message); continue; }
    // expected length along the spline (a rail may cross the run on a diagonal)
    let Lx = 0; for (let u = 0; u < 64; u++) Lx += Math.hypot(r.len / 64, splineAt(r.lats, (u + 1) / 64) - splineAt(r.lats, u / 64));
    if (!(q.n >= 2) || !(Math.abs(q.L - Lx) < Lx * 0.05 + 4)) bad(key, 'rail length ' + q.L + ' vs ' + Lx);
    for (let k = 0; k < q.n; k++) if (!Number.isFinite(q.pz[k])) { bad(key, 'rail z not finite'); break; }
    // rails the prop draws itself must sit on the model: the bar top voxel is there along the run.
    // Any piece whose box holds the sample counts, at any rotation and hang height
    if (r.bar === false) {
      let tot = 0, hit = 0;
      for (let u = 4; u < r.len - 4; u += 4) {
        const ds = r.ds + u, lat = splineAt(r.lats, u / r.len), h = Math.round(splineAt(r.hs, u / r.len));
        let any = false, ok = false;
        for (const p of pieces) {
          const v = vox.get(p.m.name); if (!v) continue;
          const dx = ds - p.ds, dy = lat - p.dl, c = Math.cos(p.rot), sn = Math.sin(p.rot);
          const x = Math.floor(dx * c + dy * sn + v.sx / 2), y = Math.floor(-dx * sn + dy * c + v.sy / 2), z = h - (p.hang || 0);
          if (x < 0 || x >= v.sx || y < -1 || y > v.sy) continue;
          any = true;
          for (let dy2 = -1; dy2 <= 1 && !ok; dy2++) for (let dz = -1; dz <= 0 && !ok; dz++) if (v.get(x, y + dy2, z + dz)) ok = true;
          if (ok) break;
        }
        if (!any) continue;
        tot++; if (ok) hit++;
      }
      if (!tot || hit < tot * 0.8) bad(key, 'rail not on the model: ' + hit + '/' + tot + ' samples');
    }
  }
}
console.log(nModels + ' models baked, ' + nRails + ' rails baked');
if (fails.length) { console.log('FAIL\\n  ' + fails.join('\\n  ')); process.exit(1); }
console.log('ok');
})();
`;
vm.runInContext(code, sandbox);
