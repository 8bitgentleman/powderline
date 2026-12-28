// Generates src/76_mtn_data.js: what the mountain level select and loading screen (src/77_mtn.js) draws with.
//   node tools/mountain.js
// MTN_GEO     each course's own centre line, 61 points from start to finish, and its time of day
// MTN_HEROES  the landmarks: the game's own models, shrunk by f and turned to face out from their side of the mountain
//             (base64, 4 bytes a voxel: x, y, z, palette; a palette colour of 0x1000000 and up is lit from inside)
// MTN_RIDER   Kiko from the side: ride, grind, crouch, tuck, then 16 frames of a flip and 12 of a spin (runs of a palette
//             index, two bytes each: how many pixels, which colour; 0 is empty). Plain pixels, so a worker needs no image
// Rerun it after adding a course, reshaping one, or changing a model listed here. A new course also needs a side of the
// mountain (MTN_SPOT, src/77_mtn.js) and a landmark below.
'use strict';
const fs = require('fs'), path = require('path');
const { A, World, render } = require('./thumbs/render.js'), RAD = Math.PI / 180;
const OUT = path.resolve(__dirname, '../src/76_mtn_data.js');
// the side each course is on, kept in step with MTN_SPOT
const SRC = fs.readFileSync(path.resolve(__dirname, '../src/77_mtn.js'), 'utf8');
const SPOT = new Function(SRC.slice(SRC.indexOf('const MTN_SPOT'), SRC.indexOf('\n};', SRC.indexOf('const MTN_SPOT')) + 3) + ' return MTN_SPOT;')();

// ---- centre lines ----
const GEO = {};
for (const def of A.COURSES) {
  if (!SPOT[def.id]) { console.log('no side of the mountain for ' + def.id + ' (MTN_SPOT)'); continue; }
  const C = A.buildCourse(def), pts = [];
  for (let k = 0; k <= 60; k++) { const i = Math.round(k / 60 * (C.n - 1)); pts.push([Math.round(C.x[i]), Math.round(C.y[i])]); }
  GEO[def.id] = { tod: def.tod, pts };
}

// ---- landmarks ----
const LIST = [ // name, model, course, shrink, turn (g_: the giant one, seen on its run's side)
  ['g_first', 'mt_lodge', 'first', 1.95, 0], ['fch1', 'vh_chalet', 'first', 2.1, 0],
  ['g_glass', 'wingbig', 'glass', 0.95, 0], ['wing1', 'wingbig', 'glass', 1.5, 0], ['wing2', 'wing', 'glass', 1.35, 0],
  ['g_couloir', 'neon_m', 'couloir', 0.5, 180], ['frame', 'headframe', 'couloir', 1.4, 0], ['neonc', 'neon_c', 'couloir', 0.9, 180],
  ['g_pocket', 'mt_start_sign', 'pocket', 1.15, 180], ['gonda', 'mt_gondola_a', 'pocket', 1.9, 0], ['pch', 'mt_chalet_a', 'pocket', 3, 0], ['tent', 'mt_tent_r', 'pocket', 1.8, 0],
  ['g_hoodoo', 'hd_hoodoo3', 'hoodoo', 1, 0], ['g_hoodoo2', 'hd_hoodoo1', 'hoodoo', 1.2, 40], ['hd0', 'hd_hoodoo0', 'hoodoo', 1.8, 0],
  ['g_lampline', 'lp_lamp', 'lampline', 0.55, 90], ['lampb', 'lp_lamp', 'lampline', 1.9, 90], ['lch1', 'vh_chalet', 'lampline', 2, 0], ['lch2', 'vh_chalet2', 'lampline', 2, 30],
  ['g_lantern', 'lr_pagoda', 'lantern', 1.6, 0], ['lant', 'lr_biglant', 'lantern', 2.5, 0], ['wtower', 'lr_tower', 'lantern', 3, 0],
  ['g_coast', 'tn_harbour_light', 'coast', 0.85, 0], ['trawl', 'tn_harbour_trawler_a', 'coast', 2.4, 60], ['trawl2', 'tn_harbour_trawler_a', 'coast', 2.6, -30],
  ['quay', 'tn_quay_house0', 'coast', 2.3, 0], ['quay2', 'tn_quay_house2', 'coast', 2.3, 0],
  ['g_rime', 'tn_rt_colossus', 'rime', 1.02, 0], ['pillar', 'tn_rt_pillar1', 'rime', 1.9, 0],
];
const HEROES = {}; let vox = 0;
for (const [key, name, id, f, turn] of LIST) {
  const d = A.MODEL_DEFS[name]; if (!d) throw new Error('no model ' + name);
  const v = d.build(true), th = (SPOT[id].th + turn) * RAD, s = Math.sin(th), c = Math.cos(th), R = Math.ceil(Math.hypot(v.sx, v.sy) / 2 / f) + 1, Z = Math.ceil(v.sz / f), S = 2 * R + 1;
  const G = new Int32Array(S * S * Z).fill(-1), n = Math.max(1, Math.round(f * 1.4)); // n: samples a side of each new voxel
  for (let z = 0; z < Z; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const cnt = new Map(); let fill = 0, all = 0;
    for (let kz = 0; kz < n; kz++) for (let ky = 0; ky < n; ky++) for (let kx = 0; kx < n; kx++) {
      const X = (x - R - 0.5 + (kx + 0.5) / n) * f, Y = (y - R - 0.5 + (ky + 0.5) / n) * f, zz = Math.floor((z + (kz + 0.5) / n) * f);
      const lx = Math.floor(X * s - Y * c + v.sx / 2), ly = Math.floor(X * c + Y * s + v.sy / 2); all++;
      if (lx < 0 || ly < 0 || zz < 0 || lx >= v.sx || ly >= v.sy || zz >= v.sz) continue;
      const i = v.i(lx, ly, zz); if (!v.f[i]) continue;
      const cc = v.c[i] + (v.f[i] === 2 ? 0x1000000 : 0); fill++; cnt.set(cc, (cnt.get(cc) || 0) + (v.f[i] === 2 ? 2 : 1));
    }
    if (fill / all < 0.34) continue;
    let b = 0, bc = 0; for (const [q, m] of cnt) if (m > bc) { bc = m; b = q; }
    G[(z * S + y) * S + x] = b;
  }
  const g = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= S || y >= S || z >= Z ? -1 : G[(z * S + y) * S + x], pal = [], at = new Map(), B = [];
  for (let z = 0; z < Z; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const q = g(x, y, z); if (q < 0) continue;
    if (g(x - 1, y, z) >= 0 && g(x + 1, y, z) >= 0 && g(x, y - 1, z) >= 0 && g(x, y + 1, z) >= 0 && g(x, y, z + 1) >= 0) continue; // never seen
    let w = q & 0x1000000 ? q : q & 0xf8f8f8;
    if (key === 'g_first' || key === 'fch1') { if (g(x, y, z + 1) < 0 && z > Z * 0.3) w = 0xf8fcff; else if (!(q & 0x1000000)) w = z % 6 < 1 ? 0x5a3420 : 0x8a5432; } // the lodge: plain logs under snow, or it is a grey smudge this small
    if (!at.has(w)) { if (pal.length > 250) w = pal[0]; else { at.set(w, pal.length); pal.push(w); } }
    B.push(x, y, z, at.get(w));
  }
  HEROES[key] = { R, h: Z, pal, d: Buffer.from(B).toString('base64') }; vox += B.length / 4;
}

// ---- Kiko ----
const SZ = 46, BG = 0x261422, FR = [], shot = (v, yaw, roll) => {
  const W = new World(60, 60, 60); W.put(v, 30, 30, 30 - (roll != null ? 18 : 12), { roll: roll || 0 });
  return render(W, { w: SZ, h: SZ, scale: 1, yaw, pitch: 14, look: [30, 30, 30], bg: (c) => c.fill(BG), light: [-0.6, -0.5, 0.6] }).col;
};
for (const p of ['ride', 'grind', 'crouch', 'tuck']) FR.push(shot(A.vRider('player', p), 168));
for (let k = 0; k < 16; k++) FR.push(shot(A.vRider('player', 'grab2'), 168, k * 22.5));
for (let k = 0; k < 12; k++) FR.push(shot(A.vRider('player', 'grab1'), 168 + k * 30));
const pal = [], idx = new Map(), runs = [];
{ let n = 0, was = -1; const end = () => { if (n) runs.push(n, was); n = 0; };
  for (const col of FR) for (const c0 of col) {
    let q = 0; if (c0 !== BG) { const c = c0 & 0xf8f8f8; if (!idx.has(c)) { pal.push(c); idx.set(c, pal.length); } q = idx.get(c); if (q > 255) throw new Error('too many colours'); }
    if (q !== was || n === 255) { end(); was = q; } n++;
  } end(); }

fs.writeFileSync(OUT, '// ==== 76_mtn_data.js ====\n// GENERATED by tools/mountain.js: the courses\' centre lines, landmark voxels and Kiko\'s frames for the mountain\n// (77_mtn.js). Don\'t edit; the formats are described at the top of the tool.\n'
  + 'const MTN_GEO = ' + JSON.stringify(GEO) + ';\nconst MTN_HEROES = {\n' + Object.entries(HEROES).map(([k, v]) => '  ' + k + ': ' + JSON.stringify(v)).join(',\n') + ',\n};\n'
  + 'const MTN_RIDER = ' + JSON.stringify({ S: SZ, n: FR.length, pal, d: Buffer.from(runs).toString('base64') }) + ';\n');
console.log(vox + ' voxels, ' + FR.length + ' frames, ' + pal.length + ' colours, ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB');
