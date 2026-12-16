// Shared scene scaffold for thumbnails: a run band in front (falls left to right), a mid band, a back band,
// the hero rider with a readable action (air with trail, grind with sparks, carve with spray), the camera.
const R = require('./render.js');
const { A, World, render, bands, ridge, png, fxArc, fxDots, fxShadow, kicker } = R;
const OY = 70;
function scene(o) {
  const W = new World(o.X || 220, o.Y || 280, o.Z || 130);
  for (let y = 0; y < W.Y; y++) for (let x = 0; x < W.X; x++) { const y0 = y - OY; const h = Math.max(1, Math.round(o.H(x, y0))); for (let z = 0; z < h; z++) W.set(x, y, z, o.col(x, y0, z, z === h - 1), o.flag ? o.flag(x, y0, z) : 3, 0); }
  const at = (x, y) => W.top(x, y + OY), put = (v, x, y, z, p) => W.put(v, x, y + OY, z == null ? at(x, y) : z, p || {});
  return { W, at, put };
}
// hero: { pose, x, y, lift (above ground), roll, rot, halo, act: 'air'|'grind'|'carve', lip: [x, y] (air), kick: {L,H,W} }
function hero(S, hr) {
  const { W, at, put } = S;
  const fx = [];
  if (hr.act === 'air' && hr.lip) { const [lx, ly] = hr.lip, K = hr.kick || { L: 20, H: 12, W: 22 };
    if (!hr.noKicker) kicker(W, lx, ly - K.W / 2 | 0, ly + K.W / 2 | 0, K.L, K.H, at, OY);
    const lz = at(lx - 1, ly); const RZ = at(hr.x, hr.y) + hr.lift; hr.z = RZ;
    const arc = []; for (let t = 0; t <= 1; t += 0.004) arc.push([lx + (hr.x - lx) * t, ly + OY, lz + (RZ + 4 - lz) * (1 - (1 - t) * (1 - t))]);
    fx.push((out, w, h, proj) => fxArc(out, w, h, proj, arc.slice(0, -40), hr.trail || 0xff3d54)); }
  const z = hr.z != null ? hr.z : at(hr.x, hr.y) + (hr.lift || 0);
  put(A.vRider('player', hr.pose), hr.x, hr.y, z, { rot: hr.rot == null ? 2 : hr.rot, roll: hr.roll || 0, halo: hr.halo || 0xffffff });
  if (hr.act === 'grind') { const sp = []; for (let k = 0; k < 26; k++) { const t = A.hashf(k, 2, 3), u = A.hashf(k, 5, 1); sp.push([hr.x - 6 - t * 16, hr.y + OY - 1, z - 1 + u * 3 + t * 6]); }
    fx.push((out, w, h, proj) => fxDots(out, w, h, proj, sp, [0xffe14d, 0xff9a2a, 0xffffff], 2)); }
  if (hr.act === 'carve') { const sp = []; for (let k = 0; k < 70; k++) { const t = A.hashf(k, 7, 3), u = A.hashf(k, 1, 9); sp.push([hr.x - 6 - t * 26, hr.y + OY - 2 + u * 4, z + 2 + t * 26 * (1 - t) * 2.4 + u * 5]); }
    fx.push((out, w, h, proj) => fxDots(out, w, h, proj, sp, hr.spray || [0xffffff, 0xdde8f4, 0x9fbfe0], 2)); }
  return fx;
}
// a rail along the run, lemon top (rideable), returns its top z at x
function rail(S, x0, len, y, h, slope, top = 0xffe14d) {
  const { W, at } = S; const z0 = at(x0, y) + h;
  for (let i = 0; i < len; i++) { const x = x0 + i, zt = Math.round(z0 - i * slope);
    for (let dy = 0; dy < 3; dy++) for (let z = zt - 1; z <= zt; z++) W.set(x, y + OY + dy, z, z === zt ? top : 0x8a94a6, 1, 1);
    if (i % 18 === 1 || i === len - 2) for (let z = at(x, y + 1); z < zt - 1; z++) W.set(x, y + OY + 1, z, 0x3a4250, 1, 1); }
  W.items[1] = { outline: true }; return (x) => Math.round(z0 - (x - x0) * slope);
}
function lights(list, base, q = 12) { // night ambient: base multipliers [r,g,b], list of [x, y0, z, colour, radius]
  return (c, x, y, z) => { let r = ((c >> 16) & 255) * base[0], g = ((c >> 8) & 255) * base[1], b = (c & 255) * base[2];
    for (const [lx, ly, lz, lc, rad, kk] of list) { const d = Math.hypot(x - lx, y - (ly + OY), (z - lz) * 0.7) / rad; if (d >= 1) continue; const k = (1 - d) * (kk || 0.6);
      r += ((c >> 16) & 255) * ((lc >> 16) & 255) / 255 * k; g += ((c >> 8) & 255) * ((lc >> 8) & 255) / 255 * k; b += (c & 255) * (lc & 255) / 255 * k; }
    const Q = (v) => Math.min(255, Math.round(v / q) * q); return (Q(r) << 16) | (Q(g) << 8) | Q(b); };
}
function shoot(S, name, cam, fx) {
  const img = render(S.W, Object.assign({ w: 256, h: 144, scale: 1.7, yaw: -10, pitch: 14, light: [-0.6, -0.5, 0.6] }, cam, {
    look: [cam.look[0], cam.look[1] + OY, cam.look[2]], fx: (out, w, h, proj, dep) => fx.forEach(f => f(out, w, h, proj, dep)) }));
  module.exports.last = img; return img;
}
const pickc = (a, x, y, z, s = 2) => a[(A.hashf(x >> s, y >> s, z >> 1) * a.length) | 0];
const snowTop = (x, y) => A.hashf(x, y, 5) < 0.12 ? 0xdde8f4 : 0xf6faff;
module.exports = Object.assign({}, R, { OY, scene, hero, rail, lights, shoot, pickc, snowTop });
