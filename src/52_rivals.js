// ==== 52_rivals.js ====
// CPU rivals. Each rival is a full rider stepped by the same sim as the player (same physics, tricks, bails,
// respawns). It drives with botInput('pro'), which already knows how to ride every feature, and a brain
// (mem.R) that answers botInput's choice points. So the bot decides HOW to ride; the brain decides WHERE.
//
// Route map (rivalForks): every choice on a course, from the features it already has: each kicker and rail
// (take or pass), the rooftop line (one choice for the whole chain), each side of a tree island, secret
// lanes, village side streets, a cluttered room's kept-clear lanes. Each carries ratings: style (points),
// speed (time against the main line, negative = slower), risk (how likely a bail).
//
// Brain (makeRivalBrain): a fork is decided ONCE, about two seconds before its entry, and never changed
// inside it (changing its mind mid-branch is what sent the prototype into the trees). The pick weighs the
// rival's tastes against the ratings, its nerve against the risk, the race (light catch-up, below) and a
// seeded roll: one seed rides the same race again (tests), a new seed gives new lines.
//
// Skill: lag (s of steering delay), wob (line wobble), tuck (share of straights tucked), boost (how well it
// spends hype), nerve (risk taken). Difficulty scales all of them; never physics: no extra speed or grip.
//
// Catch-up (RIVAL.catchup, 'light' by default): only through choices. Well behind the player: faster
// lines, boost sooner, tuck everything. Well ahead: showier lines, a bit less tuck. No teleports.
const RIVALS = [
  // kick/rail/roof/explore: taste for each kind of fork (0..1); air: spin size; flip: chance of a flip on a
  // long air; lane: favourite lane on open snow (share of half-width, + = right); nerve: risk it takes;
  // grab: its signature grab (direct grab key 1-4: Nose Grab, Tail Grab, Melon, Indy; 0 = whatever the bot holds)
  // Bram tucks and boosts less than the rest (2026-12-21): with style points deciding places too, his big airs out-scored
  // everyone and he won 28 of 80 simulated races; now he wins on style and loses on the straights (test/race_human.js)
  // oops: its mistakes, the chance of each at every chance to make it (see rivalOops below): greed (one half turn too
  // many on a big air), miss (lines up a rail it chose and rides past it), fall (loses the balance on a rail), wide (too
  // fast into a bend: turns in late and runs wide), late (calls a tree island's side late and swerves at its nose)
  { id: 'pip',  name: 'Pip',  col: '#ffe14d', tag: 'rail rat', grab: 1, kick: 0.3,  rail: 0.95, roof: 1.0, explore: 0.45, air: 0.6,  flip: 0.0, lane: 0.25,  nerve: 0.6,  lag: 0.02, wob: 0,    tuck: 0.85, boost: 0.8, oops: { greed: 0.04, miss: 0.05, fall: 0.02, wide: 0.04, late: 0.05 } },
  { id: 'bram', name: 'Bram', col: '#ff3d55', tag: 'big air',  grab: 4, kick: 1.0,  rail: 0.15, roof: 0.2, explore: 0.25, air: 1.25, flip: 0.75, lane: 0,     nerve: 0.95, lag: 0.03, wob: 0,    tuck: 0.6,  boost: 0.7, oops: { greed: 0.16, miss: 0.08, fall: 0.08, wide: 0.06, late: 0.05 } },
  { id: 'sela', name: 'Sela', col: '#3df2ff', tag: 'racer',    grab: 0, kick: 0.45, rail: 0.4,  roof: 0.3, explore: 0.1,  air: 0.45, flip: 0.0, lane: -0.1,  nerve: 0.5,  lag: 0.0,  wob: 0,    tuck: 1.0,  boost: 1.0, oops: { greed: 0.03, miss: 0.05, fall: 0.05, wide: 0.14, late: 0.03 } },
  { id: 'moz',  name: 'Moz',  col: '#5fe36a', tag: 'explorer', grab: 3, kick: 0.6,  rail: 0.6,  roof: 0.6, explore: 1.0,  air: 0.9,  flip: 0.3, lane: -0.45, nerve: 0.75, lag: 0.03, wob: 0,    tuck: 0.75, boost: 0.7, oops: { greed: 0.07, miss: 0.06, fall: 0.05, wide: 0.05, late: 0.16 } },
  { id: 'dot',  name: 'Dot',  col: '#ff8ad8', tag: 'rookie',   grab: 2, kick: 0.7,  rail: 0.45, roof: 0.4, explore: 0.4,  air: 0.6,  flip: 0.0, lane: 0.45,  nerve: 0.35, lag: 0.12, wob: 0.35, tuck: 0.55, boost: 0.5, oops: { greed: 0.10, miss: 0.12, fall: 0.12, wide: 0.12, late: 0.20 } },
];
const RIVAL_LOOKS = {
  pip:  { jacket: 0xffe14d, hem: 0x1a1626, beanie: 0x1aa88f, pom: 0xffffff, pack: 0x1aa88f, top: 0xffe14d, pants: 0x2a3550 },
  bram: { jacket: 0xe8283f, hem: 0xffffff, beanie: 0x1a1626, pom: 0xe8283f, pack: 0x1a1626, top: 0xe8283f, pants: 0x3a2a2a },
  sela: { jacket: 0x1a1626, hem: 0x3df2ff, beanie: 0x3df2ff, pom: 0x1a1626, pack: 0x3df2ff, top: 0x3df2ff, pants: 0x1a1626 },
  moz:  { jacket: 0x4fb84a, hem: 0xc9a06a, beanie: 0xc9a06a, pom: 0x4fb84a, pack: 0x8a6a3a, top: 0x4fb84a, pants: 0x5a4a3a },
  dot:  { jacket: 0xff8ad8, hem: 0xffffff, beanie: 0xffffff, pom: 0xff8ad8, pack: 0xb48aff, top: 0xb48aff, pants: 0x6a6aa0 },
};
for (const k in RIVAL_LOOKS) RIDER_LOOKS[k] = Object.assign({}, RIDER_LOOKS.player, RIVAL_LOOKS[k], { cuff: 0x1a1626 });
// race settings (the menu writes these): difficulty scales skill; catch-up 'off' | 'light'
const RIVAL = { level: 'pro', catchup: 'light' };
// cap: a cruising speed it holds back to (carves off the rest): a careful rider, not slower physics
// Pro tucks and boosts less than the rivals' own taste (Matt 2026-12-13: a good player should be able to win).
// Slowing them with more reaction lag was tried and rejected: they crashed more and stopped stomping.
// test/race_human.js measures a human-modelled player against the field (docs/race_balance.md)
// oops: how often they make mistakes (times each rival's own oops rates)
const RIVAL_LEVELS = { chill: { lag: 0.1, wob: 0.25, tuck: -0.25, boost: -0.35, nerve: -0.25, cap: 265, oops: 1.7 }, pro: { lag: 0, wob: 0, tuck: -0.3, boost: -0.35, nerve: 0, oops: 1 }, legend: { lag: -0.03, wob: -0.4, tuck: 0.15, boost: 0.2, nerve: 0.15, oops: 0.35 } };
// per course, on top of the level: Glasswing's long open straights were a walkover, Couloir is where players bail most
const RIVAL_COURSE = { glass: { tuck: 0.15, boost: 0.15 }, couloir: { tuck: -0.2, boost: -0.2 } };

// ----- route map -----
function rivalForks(C) {
  if (C.F.forks) return C.F.forks;
  const hwAt = (s) => C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)], F = [];
  C.F.kick.forEach((k, i) => { if (Math.abs(k.lat) < hwAt(k.s)) F.push({ kind: 'kick', key: 'k' + i, s: k.s, lat: k.lat, style: 0.35 + 0.2 * k.size, speed: -0.05 * k.size, risk: 0.1 * k.size, k }); });
  C.F.rail.forEach((q, i) => {
    if (q.roof) return;
    const high = q.z0 > 10 ? 0.2 : 0;
    F.push({ kind: 'rail', key: 'r' + i, s: q.s, lat: q.lat0, style: 0.4 + 0.5 * Math.min(1, (q.len || 300) / 700), speed: -0.1, risk: 0.15 + high, q });
  });
  const roofs = C.F.rail.filter(q => q.roof);
  if (roofs.length) F.push({ kind: 'roof', key: 'roof', s: roofs[0].s, lat: roofs[0].lat0, style: 1, speed: 0, risk: 0.45 });
  C.F.island.forEach((isl, i) => F.push({ kind: 'island', key: 'i' + i, s: isl.s0, lat: isl.lat, isl,
    // a gate (wall, weir) just past the island's end: the side it is on is the only way
    forced: (C.F.prop.filter(p => p.gate && p.s > isl.s0 && p.s < isl.s1 + 200).map(p => Math.sign(p.lat - isl.lat) || -1)[0]) || 0,
    // a side's style: the rails and kickers along it
    sideStyle: [-1, 1].map(sd => C.F.rail.filter(q => q.s > isl.s0 - 40 && q.s < isl.s1 && Math.sign(q.lat0 - isl.lat) === sd).length * 0.3 + C.F.kick.filter(k => k.s > isl.s0 && k.s < isl.s1 && Math.sign(k.lat - isl.lat) === sd).length * 0.2) }));
  C.F.secret.forEach((q, i) => F.push({ kind: 'secret', key: 's' + i, s: q.s0, lat: q.lat, style: 0.5, speed: -0.1, risk: 0.35, q }));
  if (C.vil) C.vil.paths.forEach((p, i) => { if (i) F.push({ kind: 'street', key: 'v' + i, s: p.pts[0][0], lat: p.pts[0][1], style: 0.3, speed: -0.05, risk: 0.2, p, i }); });
  for (const RM of (typeof roomsOf === 'function' ? roomsOf(C) : null) || []) if (RM.botLanes) F.push({ kind: 'lane', key: 'l' + RM.name, s: RM.s0, lat: 0, lanes: RM.botLanes, RM });
  F.sort((a, b) => a.s - b.s);
  return (C.F.forks = F);
}

function makeRivalBrain(P, seed, level, cid) {
  const L = RIVAL_LEVELS[level || RIVAL.level] || RIVAL_LEVELS.pro, CK = RIVAL_COURSE[cid] || {};
  const K = { cap: L.cap ? L.cap + 60 * (P.tuck - 0.75) : 0, lag: Math.max(0, P.lag + L.lag), wob: Math.max(0, P.wob + L.wob), tuck: clamp(P.tuck + L.tuck + (CK.tuck || 0), 0, 1), boost: clamp(P.boost + L.boost + (CK.boost || 0), 0, 1), nerve: clamp(P.nerve + L.nerve, 0, 1) };
  const rnd = mulberry32(seed), pick = {};
  // mistakes roll on a stream of their own, so the lines a seed rides don't move when the mistake rates do
  const rndO = mulberry32((seed ^ 0x9e3779b9) >>> 0), oops = {}, OM = L.oops == null ? 1 : L.oops;
  let laneT = 0, laneV = P.lane, laneW = P.lane;
  const R = {
    P, K, pick, oops, oopsN: {}, mood: 0, safeUntil: -1, // safeUntil: after a crash, ride the plain pro line (no choices) to here // mood: -1 well behind the player (push), +1 well ahead (show off), 0 close or no player
    spinK: P.air,
    // a fork's decision, made once when it first comes in reach and kept
    decide(f) {
      if (pick[f.key] != null) return pick[f.key];
      const m = this.mood, roll = rnd();
      let v;
      if (f.kind === 'island' && f.forced) v = f.forced;
      else if (f.kind === 'island') {
        // the side with more on it for a showy rider, the other now and then; explorers like the far side
        const pref = f.sideStyle[1] - f.sideStyle[0], lean = (P.kick + P.rail) / 2 + 0.3 * m;
        v = roll < 0.5 + clamp(pref * lean, -0.3, 0.3) + (rnd() - 0.5) * 0.4 * P.explore ? 1 : -1;
      } else if (f.kind === 'lane') {
        v = f.lanes[Math.floor(rnd() * f.lanes.length)];
      } else {
        const taste = f.kind === 'kick' ? P.kick : f.kind === 'rail' ? P.rail : f.kind === 'roof' ? P.roof : P.explore;
        // too risky for its nerve: rarely; pushing to catch up: slow options less; ahead: show off more
        let p = taste * (0.6 + 0.4 * f.style) - Math.max(0, f.risk - K.nerve) * 1.5;
        if (m < 0) p += m * Math.max(0, -f.speed) * 3; else p += m * 0.15 * f.style;
        v = roll < clamp(p, 0.02, 0.98) ? 1 : 0;
      }
      return (pick[f.key] = v);
    },
    // a mistake, rolled once for each chance to make it (key) and kept: kind is one of P.oops. The race moves it: ahead of
    // the player a rival shows off and gets greedy, behind it pushes and overcooks the bends
    slip(kind, key) {
      if (oops[key] != null) return oops[key];
      const m = this.mood, p = (P.oops ? P.oops[kind] || 0 : 0) * OM * (kind === 'greed' ? 1 + Math.max(0, m) : kind === 'wide' ? 1 + 0.5 * Math.max(0, -m) : 1);
      const v = rndO() < p ? 1 : 0;
      if (v) this.oopsN[kind] = (this.oopsN[kind] || 0) + 1;
      return (oops[key] = v);
    },
    // decide every fork within reach: about two seconds ahead
    look(C, r) {
      const reach = r.s + 160 + speedOf(r) * 2;
      for (const f of rivalForks(C)) { if (f.s > reach) break; if (f.s > r.s - 400) this.decide(f); }
    },
    safe(r) { return r.s < this.safeUntil; },
    home(C, r) {
      if (this.safe(r)) return 0;
      this.look(C, r);
      // open snow: drift between lanes on a slow rhythm around the favourite one
      if (r.s > laneT) { laneT = r.s + 500 + rnd() * 900; laneW = clamp(P.lane + (rnd() - 0.5) * (0.4 + P.explore * 0.5), -0.65, 0.65); }
      laneV += (laneW - laneV) * 0.004;
      return laneV * C.hw[clamp(Math.round(r.s / STEP), 0, C.n - 1)];
    },
    // heading for a secret lane: pass up whatever is not in it
    offLane(C, s, lat) { for (const f of rivalForks(C)) if (f.kind === 'secret' && pick[f.key] && s > f.q.s0 - 700 && s < f.q.s1) return !secretAt(C, s, lat); return false; },
    skipKick(C, r, k) { if (this.safe(r)) return false; if (this.offLane(C, k.s, k.lat)) return true; const f = rivalForks(C).find(f => f.k === k); return f ? !this.decide(f) : false; },
    skipRail(C, r, c) {
      if (this.safe(r)) return false;
      // a rail that starts out at the piste edge (a wall's cap from the trees): the run-in is off the snow
      if (Math.abs(c.lat0) > C.hw[clamp(Math.round(c.s / STEP), 0, C.n - 1)] - 30) return true;
      if (this.offLane(C, c.s, c.lat0)) return true;
      // a rail beside a tree island, on the side it did not pick: not on its line
      for (const f of rivalForks(C)) if (f.kind === 'island' && c.s > f.isl.s0 - 40 && c.s < f.isl.s1 && f.s < r.s + 1200 && Math.sign(c.lat0 - f.isl.lat) !== this.decide(f)) return true;
      if (c.roof) { const f = rivalForks(C).find(f => f.kind === 'roof'); return !this.decide(f); }
      const f = rivalForks(C).find(f => f.q === c); return f ? !this.decide(f) : false;
    },
    side(C, r, isl, side) { if (this.safe(r)) return side; const f = rivalForks(C).find(f => f.isl === isl); return f ? this.decide(f) : side; },
    // lanes it chose itself: secret lanes, village side streets, a room's kept-clear lanes
    secret(C, r, look, mem) {
      if (this.safe(r)) return null;
      const sp = speedOf(r);
      { const ln = this.lane(C, r); if (ln != null) return ln; }
      for (const f of rivalForks(C)) {
        if (f.kind !== 'secret' || r.s < f.s - 700 || r.s > f.q.s1 - 30 || !this.decide(f)) continue;
        const q = f.q, hw = C.hw[clamp(Math.round(r.s / STEP), 0, C.n - 1)];
        // missed the way in (on a rail, knocked wide): let it go rather than cut through the trees to it
        if (r.s > q.s0 + 40 && !secretAt(C, r.s, r.lat)) { pick[f.key] = 0; continue; }
        // run in along the piste edge on its side, then follow the lane's middle a short way ahead
        // (a long look cuts the bend into the screen of trees)
        if (r.s < q.s0 + 40) return Math.sign(q.lat) * Math.max(0, hw - 26);
        return secretLat(q, clamp(r.s + Math.min(look, 50 + sp * 0.12), q.s0 + 1, q.s1 - 1));
      }
      const v = C.vil;
      if (v && r.s > v.S0 - 60 && r.s < v.S1 && mem.vp != null) {
        for (const f of rivalForks(C)) {
          if (f.kind !== 'street' || f.i === mem.vp) continue;
          if (f.s < r.s - 60 || f.s > r.s + look) continue;
          if (Math.abs(f.lat - r.lat) > f.p.w / 2 + 30) continue;
          if (this.decide(f)) { mem.vp = f.i; return villageMainLat({ main: f.p }, clamp(r.s + look, f.s, f.p.pts[f.p.pts.length - 1][0])); }
        }
      }
      return null;
    },
    lane(C, r, lanes) {
      const f = rivalForks(C).find(f => f.kind === 'lane' && r.s >= f.s && r.s < f.RM.s1);
      return f ? this.decide(f) : null;
    },
    air(C, r, inp, total, tLeft, mem) {
      // greed: goes for as many half turns as the air could hold at full spin, at least one more than it planned. It holds
      // the spin to the last moment: sometimes it comes round (a bigger trick), often it lands still turning and bails
      if (mem && mem.greedK == null) {
        mem.greedK = 1;
        if (!this.safe(r) && total > 0.8 && mem.plan != null && !mem.railHop && !(C.caves && caveRoof(C, r.s)) && this.slip('greed', 'g' + Math.round(r.s / 40)))
          mem.plan = Math.max(mem.plan + Math.PI, Math.floor(total * PH.spinMax / Math.PI) * Math.PI);
      }
      // flips for the brave on a long hang time, stopped in time to let go and land
      const key = 'f' + Math.round(r.s / 200);
      if (P.flip && total > 1.25) {
        if (pick[key] == null) pick[key] = rnd() < P.flip * (0.7 + 0.3 * K.nerve) + 0.2 * this.mood ? 1 : 0;
        if (pick[key]) { const want = Math.max(1, Math.floor((total - 0.6) / 1.1)) * TAU; if (r.flip < want - 0.5 && tLeft > 0.45) inp.down = true; }
      }
    },
    aim(C, r, lat, sl) {
      if (this.safe(r)) return [lat, sl];
      // into and under a hall's roof with column lines (63_cave.js) the pro bot's line is the clear one: no wobble, no dodge
      // (the dodge saw the columns ahead and steered across the lines into them)
      if (C.caves && C.caves.some(q => q.lines && r.s > q.s0 - 160 - speedOf(r) * 0.9 && r.s < q.s0 + q.lines.end)) return [lat, sl];
      if (K.wob) lat += Math.sin(r.s * 0.004 + seed) * K.wob * 30;
      // late: rides at a tree island's nose before calling its side, then swerves round it
      for (const f of rivalForks(C)) {
        if (f.kind !== 'island' || f.forced || r.s < f.s - 420 || r.s > f.s - 170) continue;
        if (this.slip('late', 'L' + f.key)) { lat = f.isl.lat + this.decide(f) * 8; sl = Math.min(sl, f.s - 60); }
        break;
      }
      // miss: lined up for the rail it chose, it drifts off the line in the last stretch and rides past it
      const q = this.mem && this.mem.rail;
      if (q && !r.rail && q.s - r.s < 260 && q.s - r.s > -20 && this.slip('miss', 'M' + q.s)) {
        const sd = Math.sign(r.lat - q.lat0) || (q.lat0 > 0 ? -1 : 1);
        lat = q.lat0 + sd * 56 * clamp((260 - (q.s - r.s)) / 160, 0.3, 1);
        if (!this.missed || this.missed !== q) { this.missed = q; this.say = 'MISSED THE RAIL'; }
      }
      if (!r.rail) lat = this.clear(C, r, lat, sl);
      // beside a tree island: never aim through it. A gate or a rail past its end can pull the line across;
      // then aim at the island's end corner instead, so the turn comes round it, not through the last trees
      for (const isl of C.F.island) {
        if (r.s < isl.s0 - 30 || r.s > isl.s1 || Math.abs(r.lat - isl.lat) < isl.hw) continue;
        const sd = Math.sign(r.lat - isl.lat), edge = isl.lat + sd * (isl.hw + 2), end = isl.s1 - 110;
        if (r.s > end) continue;
        if (sl <= end) { if (sd * (lat - edge) < 0) lat = edge; continue; }
        // the straight line from here to the aim point, where it passes the island's end
        const u = (end - r.s) / (sl - r.s), at = r.lat + (lat - r.lat) * u;
        if (sd * (at - edge) < 0) { lat = edge; sl = end; }
      }
      return [lat, sl];
    },
    // eyes on the snow ahead: a solid thing (post, woodpile, house corner, tree) on the way to the aim point
    // moves the aim sideways to the nearest clear line. Rechecked every 8 steps; the shift holds between
    clear(C, r, lat, sl) {
      const W = SIM_W; if (!W) return lat;
      if (this.cT > 0 && this.cS0 === Math.round(sl / 40)) { this.cT--; return lat + this.cOff; }
      const sp = speedOf(r), reach = Math.min(Math.max(60, sl - r.s), 70 + sp * 0.55);
      const blocked = (lt) => {
        // distance from each solid near the way to the segment rider -> aim point
        const P = trackPoint(C, Math.min(C.len, r.s + reach), lt), dx = P.x - r.x, dy = P.y - r.y, L2 = dx * dx + dy * dy || 1, step = Math.sqrt(L2) / 6;
        let hit = false;
        for (let k = 0; k <= 6 && !hit; k++) forNear(W, r.x + dx * k / 6, r.y + dy * k / 6, step / 2 + 20, (o) => {
          if (hit) return; const fl = W.ofl[o];
          if (fl & (OB_GONE | OB_NOCOL | OB_HANG | OB_KNOCK | OB_BOUNCE)) return;
          const rad = W.ocol[o]; if (!rad || r.z - W.oz[o] > W.oh[o]) return;
          const ex = W.ox[o] - r.x, ey = W.oy[o] - r.y, t = clamp((ex * dx + ey * dy) / L2, 0, 1);
          if (t > 0.02 && Math.hypot(ex - dx * t, ey - dy * t) < rad + 9) hit = true;
        });
        return hit;
      };
      let off = 0;
      if (blocked(lat)) {
        // nearest clear offset, trying the rider's own side first
        const sd = Math.sign(r.lat - lat) || 1;
        for (const d of [12, 24, 36, 50, 66]) { if (!blocked(lat + sd * d)) { off = sd * d; break; } if (!blocked(lat - sd * d)) { off = -sd * d; break; } }
      }
      this.cOff = off; this.cT = 8; this.cS0 = Math.round(sl / 40);
      return lat + off;
    },
    // the choices it made, as a key (tests count distinct lines)
    lineKey() { return Object.keys(pick).filter(k => k[0] !== 'f').sort().map(k => k + '=' + pick[k]).join(','); },
  };
  return R;
}

// one rival's input for this step: the pro bot with the brain, then the rider's own hands
function rivalInput(v) {
  const C = v.run.C, r = v.run.rider, R = v.mem.R, K = R.K;
  // down: once back on its feet it rides the plain pro line for a stretch (out of the trap it chose)
  if (r.bail > 0 && !v.down) R.safeUntil = Math.max(R.safeUntil, r.s + 700);
  v.down = r.bail > 0;
  // stuck (wedged between trees, sliding along a wall): no progress for 3 s, rewind like a player would
  if (v.run.live && r.bail <= 0) {
    if (v.prog == null || r.s > v.prog + 30) { v.prog = r.s; v.progT = v.run.t; }
    else if (v.run.t - v.progT > 3) {
      // a rewind goes back to the last clean spot; if that spot is the trap (a cave wall the reset doesn't see), each
      // rewind in a row there goes 300 further back and to the middle, so a rival never loops into a DNF
      v.rewN = v.rewS != null && Math.abs(r.s - v.rewS) < 300 ? v.rewN + 1 : 0; v.rewS = r.s;
      if (v.rewN > 0) { r.gi = clamp(Math.round((r.s - 300 * v.rewN) / STEP), 0, C.n - 1); r.glat = 0; R.safeUntil = Math.max(R.safeUntil, r.s + 700); }
      bail(r, 'REWIND', true); v.prog = null;
    }
  }
  if (!r.air) v.mem.greedK = null;
  const inp = botInput(C, r, 'pro', v.mem);
  // its signature grab (GRAB_NAMES by direct grab key: 1 nose, 2 tail, 3 melon, 4 indy; 0 the bot's own pick)
  if (r.air && inp.grab && v.P.grab) inp.gk = v.P.grab;
  if (R.safe(r)) return inp; // back on the plain pro line after a crash: the bot's own hands too
  // fall: a moment into a grind it over-corrects:
  // leans the wrong way into it (a short rail can run out first: a wobbly grind, still on its feet)
  if (r.rail && r.grindT > 0.2 && R.slip('fall', 'F' + r.rail.s + ':' + r.rail.lat0)) { inp.steer = (Math.sign(r.bal) || 1) * 0.6; inp.hop = false; inp.jump = false; }
  if (K.cap && !r.air && !r.rail) { const sp = speedOf(r), cap = K.cap * (1 + 0.15 * Math.max(0, -R.mood)); if (sp > cap) { inp.up = false; inp.boost = false; if (sp > cap + 25) inp.down = true; } }
  // reaction: steering follows the bot's wish with a lag
  if (K.lag > 0) { v.st = v.st == null ? inp.steer : v.st + (inp.steer - v.st) * Math.min(1, DT / K.lag); inp.steer = clamp(v.st, -1, 1); }
  // lining up a big kicker (K3, K4): the last 160 before the lip, ride straight down the run at it. A long air keeps the
  // heading it left with, so the lag or a rookie's wobble at the lip carried riders into the tree islands beside the
  // landing (Couloir's Trident, s 27400: 45 crashes in 12 races and a rewind loop)
  if (!r.air && !r.rail) {
    const k = C.F.kick.find(q => q.size >= 3 && q.s > r.s && q.s - r.s < 160 && Math.abs(r.lat - q.lat) < 30);
    if (k) { const want = C.a[r.i] + clamp((k.lat - r.lat) * 0.006, -0.05, 0.05); inp.steer = v.st = clamp(angDiff(want, Math.atan2(r.vy, r.vx)) * 4, -1, 1); }
  }
  // wide: too fast into a bend, it keeps the tuck and turns in late, runs wide and loses the speed it saved
  if (!r.air && !r.rail && v.wideT == null) {
    const sp = speedOf(r), j = clamp(Math.round((r.s + 90 + sp * 0.45) / STEP), 0, C.n - 1);
    if (sp > 320 && Math.abs(angDiff(C.a[j], C.a[r.i])) > 0.5 && R.slip('wide', 'W' + Math.floor(r.s / 600))) v.wideT = v.run.t + 0.7;
  }
  if (v.wideT != null) {
    if (v.run.t > v.wideT + 2) v.wideT = null; // (one per bend: rolled again 2 s on)
    else if (v.run.t < v.wideT && !r.air && !r.rail) { inp.up = true; inp.down = false; inp.steer *= 0.35; }
  }
  if (!r.air && !r.rail && C.vil && r.s > C.vil.S0 - 100 && r.s < C.vil.S1) {
    // the village streets bend between houses: no tuck or boost, and check speed (the bots ride its roofs)
    const sp = speedOf(r); inp.up = false; inp.boost = false; if (sp > 285) inp.down = true;
  } else if (!r.air && !r.rail) {
    // tuck on the straights only part of the time (a slow rhythm, not a flicker)
    const tk = clamp(K.tuck - 0.2 * Math.max(0, R.mood) + 0.3 * Math.max(0, -R.mood), 0, 1);
    if (inp.up && hashf(Math.floor(r.s / 300), v.P.id.length, 7) > tk && !rivalLowAhead(r)) inp.up = false;
    // boost: spends hype when it is worth it, the better riders more often
    const bk = clamp(K.boost + 0.3 * Math.max(0, -R.mood), 0, 1);
    if (inp.boost && hashf(Math.floor(r.s / 250), 3, v.P.id.length) > bk) inp.boost = false;
  }
  return inp;
}
// something hanging low just ahead (a gantry beam, wires, a banner): stay tucked under it
function rivalLowAhead(r) {
  const W = SIM_W; if (!W) return false;
  const sp = Math.max(1, speedOf(r)), ux = r.vx / sp, uy = r.vy / sp; let low = false;
  for (const d of [30, 70, 110, 150]) forNear(W, r.x + ux * d, r.y + uy * d, 28, (o) => {
    if (low || !(W.ofl[o] & OB_HANG) || (W.ofl[o] & OB_GONE)) return;
    if (W.oz[o] + W.oz0[o] + (W.C.rz[r.i] || 0) < r.z + RIDER_TALL + 2 && Math.hypot(r.x + ux * d - W.ox[o], r.y + uy * d - W.oy[o]) < (W.ocol[o] || 8) + 12) low = true;
  });
  return low;
}
// catch-up mood from the gap to the player, in seconds (+ = the rival is ahead). Light: only past 3 s
function rivalMood(v, gap) {
  if (RIVAL.catchup === 'off' || gap == null) return (v.mem.R.mood = 0);
  return (v.mem.R.mood = gap > 3 ? clamp((gap - 3) / 4, 0, 1) : gap < -3 ? -clamp((-gap - 3) / 4, 0, 1) : 0);
}

// a field of rivals on one course, each a run of its own. ids: which rivals (default all)
// grid: give each its slot on a race grid. The grid is one row across the start line, RACE_GAP apart and centred,
// so six riders sit at lat +-17, +-51, +-85: the player just left of the middle (RACE_GRID[0]), the rivals out from
// there. A start gate's wands (mtGate, 48_mountain_run.js) stand on the multiples of RACE_GAP, one rider per gap
const RACE_GAP = 34;
const RACE_GRID = [-0.5, 0.5, -1.5, 1.5, -2.5, 2.5].map(k => ({ lat: k * RACE_GAP, back: 0 }));
function makeRivals(C, W, seed, ids, level, grid) {
  return (ids || RIVALS.map(p => p.id)).map((id, k) => {
    const P = RIVALS.find(q => q.id === id), run = makeRun(C, W, grid ? { grid: RACE_GRID[1 + k] } : {}), mem = { R: makeRivalBrain(P, ((seed || 1) * 2654435761 + k * 40503) >>> 0, level, C.def && C.def.id) };
    run.rider.hype = 0; run.rider.look = id; mem.R.mem = mem;
    return { P, run, mem, trail: [], st: null };
  });
}
function stepRivals(list) {
  for (const v of list) {
    if (v.run.done) continue;
    stepRun(v.run, rivalInput(v));
    const r = v.run.rider; r.events.length = 0;
    if ((v.run.step & 7) === 0) v.trail.push([r.x, r.y, r.s, r.lat, r.air ? 1 : r.rail ? 2 : r.bail > 0 ? 3 : 0]);
  }
}

// ----- a race: the player and the field on one course (90_main.js drives it) -----
// G.rivals: the field. raceStep after each player step: moods from the gap to the player (light catch-up),
// the rivals' own steps, then shoulder bumps between everyone on the snow.
function raceStart(G, seed) {
  G.raceSeed = seed;
  G.rivals = makeRivals(G.C, G.W, seed, null, RIVAL.level, true);
  G.raceN = 0; G.rvShow = [];
}
function raceStep(G) {
  const L = G.rivals; if (!L) return;
  const me = G.run.rider, play = !G.attract;
  if ((G.raceN++ % 60) === 0) for (const v of L) rivalMood(v, play && G.run.live ? (v.run.rider.s - me.s) / Math.max(200, speedOf(me)) : null);
  for (const v of L) {
    // past the line a rival carves to a stop in the finish corral (finishInput) instead of freezing on the line
    stepRun(v.run, v.run.done ? null : rivalInput(v));
    // their tricks and stomps, for the screen (90_main rivalShow: a trick name over the rider, a stomp ring), and their
    // mistakes: a bail's word (BAIL, WIPEOUT, KNOCKED OFF) or a rail ridden past, struck through over the tag.
    // Display only: nothing here feeds back into the sim
    const k = L.indexOf(v), R = v.mem.R;
    for (const e of v.run.rider.events) {
      if (G.rvShow.length >= 32) break;
      if (e.k === 'trick') G.rvShow.push({ v, k, name: e.name, pts: e.pts, mult: e.mult, stomp: e.stomp, sketchy: e.sketchy });
      else if (e.k === 'bail' && e.msg !== 'REWIND') G.rvShow.push({ v, k, name: e.msg, pts: 0, sketchy: true, oops: true });
    }
    if (R.say) { if (G.rvShow.length < 32) G.rvShow.push({ v, k, name: R.say, pts: 0, sketchy: true, oops: true }); R.say = null; }
    v.run.rider.events.length = 0;
  }
  raceBump([me].concat(L.map(v => v.run.rider)), play ? me : null);
}
// shoulder to shoulder: riders on the snow (or both in the air) closer than 11 are pushed apart and trade a
// little sideways speed; each loses a touch of pace. Nobody bails from a bump. Rails and crashes pass through.
function raceBump(rs, me) {
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
    const a = rs[i], b = rs[j];
    if (a.rail || b.rail || a.bail > 0 || b.bail > 0 || a.air !== b.air || Math.abs(a.z - b.z) > 10) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= 11 || d < 1e-3) continue;
    const nx = dx / d, ny = dy / d, push = (11 - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
    if (va > vb) { const dv = (va - vb) * 0.6; a.vx -= nx * dv; a.vy -= ny * dv; b.vx += nx * dv; b.vy += ny * dv; }
    for (const r of [a, b]) { r.vx *= 0.985; r.vy *= 0.985; }
    if (me && (a === me || b === me) && !me.bumpT) { emit(me, { k: 'bump' }); me.bumpT = 0.4; }
  }
  if (me && me.bumpT) me.bumpT = Math.max(0, me.bumpT - DT);
}
// standings: finished riders by time, then the rest by how far down they are
function raceOrder(G) {
  const me = G.run, all = [{ you: true, name: 'You', col: '#ff3d7f', run: me }].concat((G.rivals || []).map(v => ({ id: v.P.id, name: v.P.name, col: v.P.col, run: v.run, v })));
  // on the start line (the countdown) the row is level: everyone ties and the stable sort keeps you on top, rather
  // than ranking the row by how a bend at the start skews each slot's s
  for (const e of all) { e.done = e.run.done; e.t = e.run.done ? e.run.time : null; e.s = e.run.rider.s; e.k = e.run.live || e.done ? e.s : 0; }
  all.sort((a, b) => (a.done && b.done ? a.t - b.t : a.done ? -1 : b.done ? 1 : b.k - a.k));
  return all;
}
// Race + style points (Matt 2026-12-21): the place is not finish order alone. Each rider gets points for its race place
// (finish order, or how far down the course while racing) and the same points for its style place (run score: tricks,
// gaps, secret lanes). Most points wins; a tie goes to the better race place. RACE_PTS[k] is for place k + 1.
const RACE_PTS = [10, 8, 6, 4, 2, 1];
// E: entries in race order (raceOrder, or sorted by finish time). Adds racePl, stylePl (1-based), racePts, stylePts, pts
// and returns a new array in final order. score: e.score, or e.run.rider.score
function raceStandings(E) {
  const sc = (e) => e.score != null ? e.score : e.run ? e.run.rider.score : 0;
  E.forEach((e, k) => { e.racePl = k + 1; e.racePts = RACE_PTS[k] || 0; });
  // style place: most points first; a tie keeps race order (stable sort)
  E.slice().sort((a, b) => sc(b) - sc(a)).forEach((e, k) => { e.stylePl = k + 1; e.stylePts = RACE_PTS[k] || 0; });
  // nobody has scored yet (the start line): the style column says nothing, so it gives no points
  if (E.every(e => !sc(e))) E.forEach(e => { e.stylePl = 0; e.stylePts = 0; });
  E.forEach(e => { e.pts = e.racePts + e.stylePts; });
  return E.slice().sort((a, b) => b.pts - a.pts || a.racePl - b.racePl);
}
// and its run score, from its scoring so far over the share of the course it has ridden (shown with ~)
function raceScoreEta(e, C) {
  const sc = e.run.rider.score; if (e.done) return sc;
  const f = clamp((e.run.rider.s - C.startS) / (C.finishS - C.startS), 0.25, 1);
  return Math.round(sc / f / 5) * 5;
}
// a rider still out on the course when the player finishes: a time from its pace so far (shown with ~)
function raceEta(e, C) {
  if (e.done) return e.t;
  const r = e.run.rider, t = Math.max(1, e.run.t), pace = Math.max(120, (r.s - C.startS) / t);
  return e.run.t + Math.max(0, C.finishS - r.s) / pace;
}
