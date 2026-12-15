// Throwaway prototype layer for the "make long rails active" options (not game code).
// Monkey-patches a built index.html in the browser: stepGrind (on-rail moves), botInput (scripted moves for clips),
// finishCorral (adds rail obstacles and pickups as voxel objects before the world grid is built).
// Used by `node tools/pl.js clip <course> ... --eval "window.RL={...};$(cat tools/mockup/rails_layer.js)"`.
// window.RL: { switchups, hop, hud, rail: <C.F.rail index>, items: [{ u, kind: 'bar'|'lant'|'gap', len }],
//              acts: [{ rail, u, a: 'gk1'..'gk4'|'hop'|'hopL'|'hopR'|'spin' }] }
(function () {
const RL = window.RL || {};
const ITEMS = []; // { q, u, kind, len, oi: [object indices], done }
const HOP_V = 120, HOP_G = 480; // a hop along a rail: quick (0.5 s), about a rider's knee high
const NAMES = ['', 'Nosegrind', 'Crooked', 'Boardslide', 'Lipslide'];
const ANG = [0, 0, Math.PI / 4, Math.PI / 2, -Math.PI / 2];

// ---------- voxel models ----------
// a crossbar over the rail on two posts: tangerine + ink hazard band on the beam (solid: hop it)
def('rl_bar', { N: 48, shadow: true }, () => {
  const v = new Vox(5, 46, 30), HZ = (y) => ((y >> 2) & 1) ? 0xff8a2c : 0x1b1b20;
  for (const y of [1, 2, 43, 44]) for (let z = 0; z < 30; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, z % 7 === 6 ? 0x6a1a1a : 0xc8342e);
  v.box(0, 0, 28, 5, 46, 30, LRP.gold); // a gilded cap beam
  for (let y = 3; y < 43; y++) for (let z = 20; z < 27; z++) for (let x = 1; x < 4; x++) v.set(x, y, z, HZ(y)); // the hazard beam across the rail
  // lanterns hung under the beam
  for (const y of [12, 22, 32]) v.box(1, y - 2, 12, 4, y + 2, 19, (x, yy, z) => z === 12 || z === 18 ? LRP.redD : LRP.lamp);
  return v;
});
// a gold lantern floating over the rail at hop height: hop to take it
def('rl_lant', { N: 48, shadow: true }, () => {
  const v = new Vox(14, 14, 18);
  v.ell(7, 7, 9, 6.2, 6.2, 7, (x, y, z) => z === 4 || z === 14 ? 0xb8862a : (x + y) % 4 < 2 ? 0xffd23f : 0xffb22a, 2);
  v.box(6, 6, 16, 8, 8, 18, 0xb8862a); v.box(5, 5, 0, 9, 9, 3, 0xc8342e);
  return v;
});
if (typeof LIGHT_SRC !== 'undefined') Object.assign(LIGHT_SRC, { rl_lant: { c: '#ffd040', dz: 6, sz: 0.6, a: 0.9 }, rl_bar: { c: '#ff9a40', dz: 14, sz: 0.6, a: 0.6 } });

// ---------- world: add items along a rail, cut gaps out of it ----------
const _fc = finishCorral;
finishCorral = function (C, W, add, mi, at, hwAt, rnd) {
  _fc(C, W, add, mi, at, hwAt, rnd);
  ITEMS.length = 0;
  const q = C.F.rail[RL.rail];
  if (!q) return;
  for (const it of RL.items || []) {
    const I = Object.assign({ q }, it); ITEMS.push(I);
    if (it.kind === 'gap') continue;
    const R = railAt(q, it.u), ta = Math.atan2(R.ty, R.tx);
    const m = mi(it.kind === 'bar' ? 'rl_bar' : 'rl_lant');
    const g = terrainAt(C, R.x, R.y);
    add(m, R.x, R.y, ta, OB_NOCOL | (it.kind === 'lant' ? OB_OVER : 0), 0, it.kind === 'bar' ? g : R.z, it.kind === 'bar' ? Math.max(0, R.z - g - 8) : 16, true);
    I.oi = W.ox.length - 1;
  }
};
const _bw = buildWorld;
buildWorld = function (C) {
  const W = _bw(C);
  // gaps: hide the rail pieces inside [u, u + len]
  const q = C.F.rail[RL.rail];
  for (const it of RL.items || []) if (it.kind === 'gap' && q) {
    for (let i = 0; i < W.ox.length; i++) {
      if (!(W.ofl[i] & OB_NOCOL)) continue;
      const P = railProject(q, W.ox[i], W.oy[i]);
      if (Math.abs(P.v) < 2 && P.u > it.u - 4 && P.u < it.u + it.len + 4 && Math.abs(W.oz[i] + W.oz0[i] - railAt(q, P.u).z) < 30) W.ofl[i] |= OB_GONE;
    }
  }
  return W;
};

// ---------- the sim: on-rail moves ----------
stepGrind = function (C, r, inp, run) {
  let q = r.rail;
  r.grindT += DT;
  if (r.stT == null || r.stRail !== q) { r.stRail = q; for (const it of ITEMS) if (it.q === q) { it.hit = false; if (it.oi != null && SIM_W) SIM_W.ofl[it.oi] &= ~OB_GONE; } r.stT = r.grindSide * Math.PI / 2; r.stA = r.stT; r.chain = 0; r.hopZ = 0; r.hopOn = false; r.hopSpin = 0; r.jHold = 0; r.xferT = 0; }
  let R = railAt(q, r.railU);
  if (q.guard) r.railSpeed += (PH.fall * C.gr[r.i] * 0.45 - PH.grav * 0.5 * R.slope - 0.0015 * r.railSpeed * r.railSpeed) * DT;
  else r.railSpeed += ((r.railTarget - r.railSpeed) * 6 - PH.grav * 0.5 * R.slope) * DT;
  if (r.boosting = inp.boost && r.hype > 0.01) { r.railTarget = Math.min(PH.maxSpeed, r.railTarget + PH.boost * 0.5 * DT); r.hype -= PH.boostDrain * DT; }
  r.railSpeed = Math.max(60, r.railSpeed);
  r.railU += r.railSpeed * DT;
  // a transfer slides the offset to the new rail across the hop; otherwise snap onto the line as before
  if (r.xferT > 0) { r.railOff -= r.railOff * Math.min(1, DT / r.xferT); r.xferT = Math.max(0, r.xferT - DT); } else r.railOff *= Math.exp(-14 * DT);
  R = railAt(q, r.railU);
  const rs = r.railSpeed, ta = Math.atan2(R.ty, R.tx);
  // switch-ups: a grab key (Z X C V / pad face button) changes the stance on the rail, each one a trick in the combo
  const gk = inp.gk || 0;
  if (RL.switchups && gk && gk !== r.gkWas && !r.hopOn) {
    r.chain++; r.stT = ANG[gk]; r.grindName = (r.grindFlip ? 'Switch ' : '') + NAMES[gk];
    addTrick(r, { name: (r.chain > 1 ? 'to ' : '') + r.grindName, pts: 150 + 50 * Math.min(6, r.chain), sketchy: false });
    r.balV += (r.rng() - 0.5) * 1.4; // a switch-up costs a little balance
    emit(r, { k: 'grind', on: true, q: q.idx });
  }
  r.gkWas = gk;
  r.stA += (r.stT - r.stA) * Math.min(1, DT * 22);
  // jump: a tap hops along the rail (RL.hop), a held press and release still ollies off it
  const press = inp.up && !inp.down ? 1 : inp.down && !inp.up ? 2 : 0;
  if (press !== r.press) { scorePress(r); r.press = press; r.pressT = 0; }
  r.pressT += DT;
  if (inp.jump) r.jHold = (r.jHold || 0) + DT;
  const released = !inp.jump && r.jumpWas;
  const tap = RL.hop && (inp.hop || (released && r.jHold < 0.22 && !r.bot));
  let jumpOff = released && !tap && !(RL.hop && r.jHold < 0.22);
  if (!inp.jump) r.jHold = 0;
  r.jumpWas = inp.jump;
  if (inp.jump) r.load = Math.min(1, r.load + DT * 2.6);
  if (tap && !r.hopOn) {
    r.hopOn = true; r.hopV = HOP_V; r.hopCleared = false; r.hopZ = 0.01; r.hopSpin = 0;
    // steer held at the hop: transfer to the nearest rail on that side, if there is one in reach
    const side = inp.xfer || (Math.abs(inp.steer) > 0.6 ? Math.sign(inp.steer) : 0);
    if (side) {
      let best = null, bd = 1e9;
      for (const q2 of r.rails) {
        if (q2 === q) continue;
        const P = railProject(q2, r.x + R.tx * rs * 0.25, r.y + R.ty * rs * 0.25);
        if (P.u < -20 || P.u > q2.L - 20) continue;
        const R2 = railAt(q2, P.u); // which side of us is it?
        const d = -(R2.x - r.x) * R.ty + (R2.y - r.y) * R.tx;
        if ((side !== 2 && Math.sign(d) !== side) || Math.abs(d) > (RL.reach || 110)) continue;
        if (Math.abs(d) < bd) { bd = Math.abs(d); best = q2; }
      }
      if (best) {
        const P = railProject(best, r.x, r.y);
        r.rail = q = best; r.stRail = best; r.railU = Math.max(0, P.u); r.railOff = P.v; r.xferT = 2 * r.hopV / HOP_G;
        r.xferPending = true;
        R = railAt(q, r.railU);
      }
    }
  }
  if (r.hopOn) {
    r.hopV -= HOP_G * DT; r.hopZ += r.hopV * DT;
    r.hopSpin += (inp.spin != null ? inp.spin : inp.steer) * 14 * DT;
    r.bal *= Math.exp(-5 * DT); r.balV *= Math.exp(-5 * DT); // a hop takes the weight off: balance settles
    if (r.hopZ <= 0) {
      r.hopOn = false; r.hopZ = 0;
      const halves = Math.round(r.hopSpin / Math.PI); r.hopSpin = 0;
      if (halves & 1) r.grindFlip = r.grindFlip ? 0 : Math.PI;
      const nm = r.xferPending ? (halves ? Math.abs(halves) * 180 + ' Transfer' : 'Transfer') : halves ? Math.abs(halves) * 180 + ' Hop' : 'Hop';
      if (!r.hopCleared || halves || r.xferPending) addTrick(r, { name: nm, pts: (r.xferPending ? 300 : 120) + 150 * Math.abs(halves), sketchy: false });
      r.xferPending = false;
    }
  } else {
    const noise = (r.rng() - 0.5) * 3.2 * (r.grindT < 0.3 ? 0.5 : 1) * (press ? 1.35 : 1);
    r.balV += (noise + r.bal * 1.5 + inp.steer * 4.2 + R.kappa * rs * rs * 0.004) * DT;
    r.balV *= 1 - 1.2 * DT;
    r.bal += r.balV * DT;
  }
  // what stands on the rail: bars (hop them or be knocked off), lanterns (hop to take them), gaps (hop across)
  for (const it of ITEMS) {
    if (it.q !== q) continue;
    const a = it.u, b = it.u + (it.len || 0);
    if (r.railU < a - 2 || r.railU > b + 6) continue;
    if (it.kind === 'bar' && !it.hit && r.railU >= a) {
      it.hit = true;
      if (r.hopZ < 10) { endGrind(r, false); r.z = R.z; bail(r, 'KNOCKED OFF', false, 'rail-bar'); return; }
      addTrick(r, { name: 'Bar Hop', pts: 250, sketchy: false }); r.hopCleared = true;
    }
    if (it.kind === 'lant' && !it.hit && r.railU >= a && r.hopZ > 8) {
      it.hit = true; r.hype = Math.min(1, r.hype + 0.12); r.railTarget = Math.min(PH.maxSpeed, r.railTarget + 25);
      if (it.oi != null && SIM_W) SIM_W.ofl[it.oi] |= OB_GONE;
      addTrick(r, { name: 'Lantern', pts: 100, sketchy: false }); r.hopCleared = true;
      emit(r, { k: 'pickup' });
    }
    if (it.kind === 'gap' && r.railU >= a && r.railU <= b && r.hopZ <= 0.5 && !r.hopOn) { r.railU = b + 30; endGrind(r, true); r.a = r.airA = ta + r.grindFlip; launch(r, 10, ''); return; }
    if (it.kind === 'gap' && r.railU > b && !it.hit) { it.hit = true; r.hopCleared = true; addTrick(r, { name: 'Rail Gap', pts: 400, sketchy: false }); }
  }
  r.x = R.x - R.ty * r.railOff; r.y = R.y + R.tx * r.railOff;
  r.vx = R.tx * rs; r.vy = R.ty * rs; r.z = R.z + r.hopZ;
  r.a = ta + r.grindFlip + r.stA + r.hopSpin + r.bal * 0.25;
  r.hype = Math.min(1, r.hype + 0.1 * DT);
  r.speed = rs;
  if (Math.abs(r.bal) > 1) { endGrind(r, false); bail(r, 'BAIL', false, 'rail-balance'); return; }
  if (r.railU >= q.L - 2 || jumpOff) {
    endGrind(r, true); r.stT = null; r.chain = 0;
    r.a = r.airA = ta + r.grindFlip;
    if (!jumpOff && R.z < 4 && !r.hopOn) return;
    const vz = r.hopOn ? Math.max(25, r.hopV) : Math.max(25, R.slope * rs + (jumpOff ? PH.ollie + 20 + PH.ollieLoad * r.load : 40));
    r.hopOn = false; r.hopZ = 0;
    throwAssist(C, r, vz);
    launch(r, vz, '');
  }
};

// ---------- the clip's bot: scripted moves on the rail ----------
const _bot = botInput;
botInput = function (C, r, skill, mem) {
  const inp = _bot(C, r, skill, mem);
  if (window.RLKEYS) RLKEYS.classList.toggle('on', !!r.rail);
  if (!r.rail) { mem.rlDone = null; return inp; }
  const idx = C.F.rail.indexOf(r.rail);
  mem.rlDone = mem.rlDone || new Set();
  // auto-hop the items on this rail (RL.autoHop), so the clip shows them working
  if (RL.autoHop) for (const it of ITEMS) {
    if (it.q !== r.rail || it.skip) continue;
    const lead = it.kind === 'gap' ? 0.04 : 0.24, du = it.u - r.railU;
    if (du > 0 && du < r.railSpeed * lead && !mem.rlDone.has(it)) { mem.rlDone.add(it); inp.hop = true; }
  }
  for (const A of RL.acts || []) {
    if (A.rail !== idx || mem.rlDone.has(A) || r.railU < A.u) continue;
    if (A.hold) { if (r.railU < A.u + A.hold) { if (/^gk/.test(A.a)) inp.gk = +A.a.slice(2); continue; } mem.rlDone.add(A); continue; }
    mem.rlDone.add(A);
    if (/^gk/.test(A.a)) inp.gk = +A.a.slice(2);
    if (A.a === 'hop') inp.hop = true;
    if (A.a === 'hopL' || A.a === 'hopR' || A.a === 'hopX') { inp.hop = true; inp.xfer = A.a === 'hopL' ? -1 : A.a === 'hopR' ? 1 : 2; if (A.dir) mem.rlSpin = A.dir; }
    if (A.a === 'spin') { inp.hop = true; mem.rlSpin = A.dir || 1; }
  }
  if (r.hopOn && mem.rlSpin) { inp.spin = mem.rlSpin * 1.0; if (Math.abs(r.hopSpin) > Math.PI * 0.92) inp.spin = 0; }
  if (!r.hopOn && !inp.hop) mem.rlSpin = 0;
  // the bot's rail-end jump stays a held ollie
  if (inp.jump) r.jHold = Math.max(r.jHold || 0, 0.3);
  return inp;
};

// ---------- HUD: what you can do on a rail (keys) ----------
if (RL.hud && typeof document !== 'undefined') {
  const el = document.createElement('div');
  el.id = 'rl-keys';
  el.innerHTML = '<span><b>Z</b><b>X</b><b>C</b><b>V</b> SWITCH-UP</span><span><b>SPACE</b> TAP: HOP</span>';
  const st = document.createElement('style');
  st.textContent = '#rl-keys{position:fixed;left:50%;top:83%;transform:translateX(-50%);display:flex;gap:12px;font:900 13px/1 \"Saira Extra Condensed\",sans-serif;letter-spacing:.03em;color:#fff;text-shadow:0 1px 0 #141828,0 -1px 0 #141828,1px 0 0 #141828,-1px 0 0 #141828;white-space:nowrap;opacity:0;pointer-events:none;z-index:5}#rl-keys.on{opacity:1}#rl-keys b{display:inline-block;min-width:14px;padding:2px 4px;font-family:Silkscreen,monospace;font-size:10px;font-weight:400;margin-right:2px;border-radius:3px;background:#ffe14d;color:#141828;text-shadow:none;text-align:center}';
  document.head.appendChild(st); document.body.appendChild(el);
  window.RLKEYS = el;
}
})();
