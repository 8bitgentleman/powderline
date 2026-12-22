// ==== 51_bots.js ====
// The bot driver: botInput (pro and clean skills, rail plans, dodging solids, crevasse jumps), simulateBot
// for headless runs. Sets the medal pars and drives the attract mode; 52_rivals hooks its brain into botInput.
// Moved out of 50_sim.js unchanged (2026-12-13). Deterministic: no Math.random, no wall clock.

// ----- bot driver: sets the medal times and runs the attract mode -----
let SIM_W = null, SIM_T = 0; // SIM_T: run time, for the bots' timing of icicles (63_cave.js)
function botInput(C, r, skill, mem) {
  r.bot = true; // corner cuts (A) are the player's: a bot rides their kickers as plain kickers (50_sim)
  const sp = speedOf(r);
  const look = 90 + sp * 0.45;
  const j = clamp(Math.round((r.s + look) / STEP), 0, C.n - 1);
  // where to aim: centre by default, line up with the next kicker, avoid islands
  let lat = mem.R ? mem.R.home(C, r, mem) : 0, kickS = Infinity; // a rival keeps a lane of its own (52_rivals.js)
  // (kickers and rails out in a secret lane are not on the bots' line)
  for (const k of C.F.kick) if (k.s > r.s - 20 && k.s < r.s + 700 && Math.abs(k.lat) < C.hw[clamp(Math.round(k.s / STEP), 0, C.n - 1)] && !(mem.R && mem.R.skipKick(C, r, k, mem))) { lat = k.lat; kickS = k.s; break; }
  // pro in a halfpipe, past the last kicker's landing and with the next one still well ahead:
  // carve from wall to wall
  const ih = clamp(Math.round(r.s / STEP), 0, C.n - 1);
  if (skill === 'pro' && kickS - r.s > 250 + sp * 0.5 && C.xk[ih] === XK_PIPE && C.xa[ih] && Math.abs(r.lat) < C.hw[ih]) {
    let sd = (Math.floor(r.s / 550) & 1) ? 1 : -1;
    // a rock standing in the pipe ahead (Glasswing's wrap rail): pick a wall once and hold it till the rock is behind.
    // Swapping walls beside it cut straight across the rock
    const rock = C.F.prop.find(p => solidProp(p) && !p.gate && p.s > r.s - 70 && p.s < r.s + 420);
    if (!rock) mem.rock = null;
    else {
      if (!mem.rock || r.bail > 0 || mem.rock.at > r.s + 100) mem.rock = { at: r.s, sd: rock.s - r.s > 300 ? sd : Math.sign(r.lat - rock.lat) || sd }; // too close to cross (or put back there): its own side
      mem.rock.at = Math.max(mem.rock.at, r.s); sd = mem.rock.sd;
    }
    lat = C.hw[ih] * 0.8 * sd;
  }
  // (beside an island now: one that only starts after it ends is not this one's business yet, so a run of short stands
  // set off from each other, Hoodoo's glade twist, is taken stand by stand)
  const nowEnd = C.F.island.reduce((m, o) => r.s > o.s0 - 20 && r.s < o.s1 ? Math.min(m, o.s1) : m, Infinity);
  for (const isl of C.F.island) if (r.s + look > isl.s0 - 200 && r.s < isl.s1 && isl.s0 < nowEnd) {
    // a three-way split: an island with another one (beside it, not a later stand) between it and the rider is not the one to ride beside
    if (C.F.island.some(o => o !== isl && r.s + look > o.s0 - 200 && r.s < o.s1 && o.s0 < isl.s1 && o.s1 > isl.s0 && (o.lat - r.lat) * (o.lat - isl.lat) < 0)) continue;
    let side = skill === 'pro' && C.F.rail.some(q => q.s >= isl.s0 - 20 && q.s < isl.s1 && q.lat < isl.lat) ? -1 : 1;
    // already beside it (put back there after a crash): stay on this side, never cut through the trees
    if (mem.R) side = mem.R.side(C, r, isl, side, mem);
    if (r.s > isl.s0 - (skill === 'pro' ? 20 : 300) && Math.abs(r.lat - isl.lat) > isl.hw) side = Math.sign(r.lat - isl.lat);
    lat = isl.lat + side * (isl.hw + (C.hw[j] - isl.hw) * 0.45);
    if (skill !== 'pro') { // a kicker on this side: not one out in a secret lane, nor one past another island (a three-way split's far lane)
      const kk = C.F.kick.find(k => k.s > r.s && k.s < isl.s1 && Math.sign(k.lat - isl.lat) === side && Math.abs(k.lat) < C.hw[clamp(Math.round(k.s / STEP), 0, C.n - 1)]
        && !C.F.island.some(o => o !== isl && r.s < o.s1 && k.s > o.s0 && (o.lat - r.lat) * (o.lat - k.lat) < 0));
      lat = kk ? kk.lat : lat; }
  }
  // already out in an outer lane, past an off-centre island: hold the middle of that lane till the island ends,
  // whatever line the other island of a three-way split would pick
  const outer = C.F.island.find(isl => r.s > isl.s0 && r.s < isl.s1 && isl.lat && Math.sign(r.lat - isl.lat) === Math.sign(isl.lat));
  if (outer) lat = (outer.lat + Math.sign(outer.lat) * (outer.hw + C.hw[j])) / 2;
  { const vl = roomBotLat(C, r, look, mem, skill); if (vl != null) lat = vl; } // a grown village: ride the main street (47_rooms.js)
  if (mem.R) { const sl2 = mem.R.secret(C, r, look, mem); if (sl2 != null) lat = sl2; } // a rival: secret lanes, side streets
  // pro: follow the line into the next rail it can still reach
  const rq = skill === 'pro' && !r.rail && !mem.pathHold ? botRailPlan(C, r, mem) : null; // a room's doorway line wins (47_rooms.js botPath)
  let sl = r.s + look, gain = 2.6, brake = false;
  if (rq && rq.s - r.s < 450 + sp * 0.3) { sl = r.s + Math.min(look, 60 + sp * 0.25); lat = botRailLat(rq, sl); gain = 4; }
  // a solid prop on the line close ahead: pass it on whichever side we are already
  for (const p of C.F.prop) {
    if (p.gate || p.s < r.s - 40 || p.s > r.s + 150 + sp * 0.6 || !solidProp(p)) continue;
    if (Math.abs(lat - p.lat) < 55) { lat = p.lat + (Math.sign(r.lat - p.lat) || -Math.sign(p.lat) || 1) * 60; break; }
  }
  // a tor on the line close ahead: round it on the side we are already, or toward the middle
  // (twice over, so a line pushed off one tor is checked against its neighbours in a rock band)
  // solid pieces a prop lists (festival sculptures) and grandstand spines count as tors here
  if (!C.F.botSolid) { C.F.botSolid = []; for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
    // a grandstand island's spine (i...:s): its middle and its two craggy ends, as 45_world.js makes them solid
    // solid set pieces a room lists (room.botSolids [{ ds, lat, r }]: Hoodoo's hoodoos, fins and boulders, 48_hoodoo_0_kit.js)
    for (const R of roomsOf(C) || []) for (const q of R.botSolids || []) C.F.botSolid.push({ s: R.s0 + q.ds, lat: q.lat, r: q.r, ride: q.ride, near: q.near, back: q.back });
    for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); } }
  for (const t of C.F.botSolid) {
    if (t.s < r.s - 10 || t.s > r.s + 160 + sp * 0.7) continue;
    if (t.back && !(r.backS != null && r.s < r.backS + 2500)) continue; // only for a bot put back mid-room, off the room's own line
    if (t.ride && rq) continue; // a rock a rail runs along the top of (Hoodoo's fins): no obstacle to a bot heading for a rail
    if (t.near && t.s > r.s + 60 + sp * 0.5) continue; // rows of slalom pillars: thread the next row, not every row in sight at once
    // drifting toward the line, the way to it can cross the piece: keep to the side the rider is on
    const band = t.r * 0.6 + 34, ref = Math.abs(r.lat - t.lat) < band ? r.lat : lat;
    if (Math.abs(ref - t.lat) < band || Math.sign(r.lat - t.lat) !== Math.sign(lat - t.lat)) lat = t.lat + (Math.sign(r.lat - t.lat) || 1) * (band + 6);
  }
  for (let pass = 0; pass < 2; pass++) for (const t of C.F.tor) {
    if (t.s + t.r < r.s - 20 || t.s - t.r > r.s + 160 + sp * 0.7) continue;
    if (Math.abs(lat - t.lat) < t.r * 0.6 + 34) lat = t.lat + (Math.sign(lat - t.lat) || Math.sign(r.lat - t.lat) || -Math.sign(t.lat) || 1) * (t.r * 0.6 + 40);
  }
  // a prop gate (weir spillway, rock fins) close ahead: thread the gap, whatever else was planned
  for (const p of C.F.prop) {
    if (!p.gate) continue;
    // a groomer is somewhere along its stretch, not at its token: use where it is now
    const mv = SIM_W && PROPS[p.kind].mover ? SIM_W.movers.find(q => q.s0 === p.s && q.lat === p.lat) : null;
    const m = mv ? moverAt(C, mv, SIM_W.t) : null, ps = m ? m.s : p.s;
    if (!(ps > r.s - 30 && ps < r.s + 250 + sp * 0.9)) continue;
    // an ice cave or a stilt house is a choice, not a forced gate: go through only when already lined up, else keep clear of its walls
    if ((p.kind === 'cave' || p.kind === 'stilthouse') && Math.abs(r.lat - p.lat) > 24) { if (Math.abs(lat - p.lat) < 70) lat = p.lat + (Math.sign(r.lat - p.lat) || -1) * 72; break; }
    lat = p.lat; sl = r.s + look; gain = 2.6;
    // hit the blade only if it will still be down when we get there, else go round it
    if (m) {
      // decide once, about two seconds out, and stick to it: flip-flopping leaves no time to get round
      const eta = Math.max(0, m.s - r.s) / Math.max(60, sp), key = 'mv' + p.s;
      const down = Math.max(bladeAt(mv, SIM_W.t + eta), bladeAt(mv, SIM_W.t + eta * 0.7)) <= 0.3;
      // go round on the side toward the middle of the run (more room), or our own side if it sits central
      const side = p.lat > 12 ? -1 : p.lat < -12 ? 1 : r.lat >= p.lat ? 1 : -1;
      if (mem[key] == null || eta > 2.6) mem[key] = down ? 0 : side;
      if (mem[key] === 0 && !down && eta > 0.5) mem[key] = side; // it will be up after all: still time to go round
      if (mem[key]) { lat = p.lat + mem[key] * 50; brake = !down && eta < 1.2 && Math.abs(r.lat - p.lat) < 26; } // still in its way (came down off a rail late): slow, there is time to get round
    }
    break;
  }
  if (SIM_W) for (const L of SIM_W.lifts) if (L.botLat) lat = L.botLat(L, r, lat, sp); // a swinging load's safe lane (48_town_hulls.js derrick)
  if (C.caves) lat = caveBotLat(C, r, lat, sp); // keep off icicles about to drop (63_cave.js)
  if (C.mbWall) lat = wallBotLat(C, r, lat, sl, skill); // ramparts: ride the top, or keep off the faces (48_lantern_0_wall.js)
  if (mem.R) { const A = mem.R.aim(C, r, lat, sl); lat = A[0]; sl = A[1]; } // a rival's last word on the line (52_rivals.js)
  if (r.backS != null && r.s < r.backS + 2500) lat = holeBotLat(C, r, lat);
  const P = trackPoint(C, sl, lat);
  const want = Math.atan2(P.y - r.y, P.x - r.x);
  const inp = { steer: 0, up: !r.rail, down: false, jump: false, grab: false, boost: false }; // no presses on rails: bots set the par
  if (r.air) {
    inp.up = false;
    if (skill === 'pro') {
      // plan a spin that fits the time left in the air
      // height over the snow it will come down on: the lower of here and a moment ahead
      const hz = r.z - Math.min(terrainSL(C, r.s, r.lat), terrainSL(C, r.s + sp * 0.3, r.lat));
      const tLeft = (r.vz + Math.sqrt(Math.max(0, r.vz * r.vz + 2 * PH.grav * hz))) / PH.grav;
      const total = r.airT + tLeft;
      // (under a hall's low roof (63_cave.js, look: false) there is no time for a spin: the roof cuts the air short)
      const lowRoof = C.caves && caveRoof(C, r.s) && caveAt(C, r.s).look === false;
      if (mem.plan == null) mem.plan = mem.railHop || lowRoof ? 0 : Math.max(0, Math.floor((total - 0.35) * PH.spinMax / Math.PI * 0.8 * (mem.R ? mem.R.spinK : 1))) * Math.PI;
      if (mem.R) mem.R.air(C, r, inp, total, tLeft, mem);
      if (r.spin < mem.plan - 0.6) inp.steer = 1;
      inp.grab = total > 0.9 && r.airT > 0.15 && tLeft > 0.25;
    }
    return inp;
  }
  mem.plan = null; mem.railHop = false;
  if (r.rail) {
    // lean against the wobble and ahead of the bends
    const R = railAt(r.rail, r.railU);
    inp.steer = -clamp(r.bal * 2 + r.balV * 0.8 + R.kappa * r.railSpeed * r.railSpeed * 0.004 / 4.2, -1, 1);
    // things on the rail (50_sim rail items): hop bars and gaps; the pro also hops for the tokens
    if (r.rail.items && !r.hopOn) for (let j = 0; j < r.rail.items.length; j++) {
      const it = r.rail.items[j], du = it.u - r.railU;
      if (r.itemHit && r.itemHit[j]) continue;
      if (it.kind === 'tok' && skill !== 'pro') continue;
      const lead = it.kind === 'gap' ? 0.03 : 0.24;
      if (du > 0 && du < r.railSpeed * lead + 4) { inp.hop = true; break; }
    }
    if (!inp.hop && botRunHop(r)) inp.hop = true; // carts on the rail (48_movers.js)
    // a higher rail next in line: load on this one and jump off so the drop lands on it
    const q2 = skill === 'pro' ? botRailPlan(C, r, mem) : null;
    if (q2 && q2 !== r.rail && q2.z0 > R.z + 3) {
      const rs = r.railSpeed, d = q2.s - r.s, vz = R.slope * rs + PH.ollie + 20 + PH.ollieLoad * r.load, zt = 2 * PH.grav * (q2.z0 + 8 - R.z);
      const tDown = vz * vz > zt ? (vz + Math.sqrt(vz * vz - zt)) / PH.grav : 9;
      inp.jump = (d + 30) / rs > tDown;
      if (!inp.jump && r.jumpWas) mem.railHop = true;
    }
    return inp;
  }
  // riding switch the tail leads: steer by whichever end points the way it is going
  const fwd = r.vx * Math.cos(r.a) + r.vy * Math.sin(r.a) < 0 ? r.a + Math.PI : r.a;
  const err = angDiff(want, fwd);
  inp.steer = clamp(err * gain, -1, 1);
  // way off line (landed wide of a turn): stop tucking so the board can come round
  if (Math.abs(err) > 0.3) inp.up = false;
  if (Math.abs(err) > 0.6 && sp > 250) inp.down = true;
  const curve = Math.abs(angDiff(C.a[j], C.a[r.i]));
  if (curve > 0.5 && sp > 320) { inp.up = false; inp.down = true; }
  if (skill === 'pro') {
    inp.boost = r.hype > 0.3 && curve < 0.25;
    // rails that start high: load an ollie and let go so the drop lands on the rail just past its start
    if (rq && rq.z0 - r.tz > 5) {
      const d = rq.s - r.s, vz = PH.ollie + PH.ollieLoad * r.load, zt = 2 * PH.grav * (rq.z0 - r.tz + 8);
      const tDown = vz * vz > zt ? (vz + Math.sqrt(vz * vz - zt)) / PH.grav : 9;
      if (d > -10 && d < sp * 1.6) { inp.jump = (d + 30) / sp > tDown && d > 0; if (!inp.jump && r.jumpWas) mem.railHop = true; }
    }
    // hold through the lip for a timed pop, unless that would carry it past a rail it is lined up for
    if (r.onKick) inp.jump = !(rq && rq.s - r.s < 1000);
  }
  // a crevasse coming up on our line: load an ollie and let go just before its edge
  for (const c of C.F.crack) {
    // drifting toward a crack's end counts: a bridge is only safe ridden down its middle
    if (r.lat < c.l0 - 22 || r.lat > c.l1 + 22) continue;
    const d = crackEdge(c, clamp(r.lat, c.l0, c.l1)) - r.s;
    if (d > -4 && d < sp * 0.55) { inp.jump = d > 8 + sp * 0.05; if (r.onKick) inp.jump = true; break; }
  }
  // a fallen log across our line: ollie it (47_logyard.js)
  if (C.F.logs && C.F.logs.length) logBotJump(C, r, sp, inp);
  // a level crossing with the train coming: stand on the brakes (38_props_over)
  if (brake || botTrainBrake(r, sp) || (SIM_W && SIM_W.lifts.some(L => L.botBrake && L.botBrake(L, r, sp)))) { inp.up = false; inp.down = true; inp.boost = false; inp.jump = false; }
  // keep low under a banner: no ollies or pops into it
  for (const b of C.F.hang) if (b.s > r.s - 20 && b.s < r.s + sp * 1.1) { inp.jump = false; break; }
  return inp;
}

// beside a long hole (Rime Temple's causeway and floor): stay on your own side of it, whatever the line wanted;
// coming up to one straight ahead, which no ollie clears: go round its nearer end. Only after a reset: from the top the
// rooms' lines already lead the bots past these holes, but put back mid-room they have no plan
function holeBotLat(C, r, lat) {
  let lo = -Infinity, hi = Infinity;
  for (const k of C.F.crack) if (k.w >= LONG_HOLE && r.s > k.s - 40 && r.s < k.s + k.w - 20) {
    if (r.lat <= k.l0) hi = Math.min(hi, k.l0 - 24); else if (r.lat >= k.l1) lo = Math.max(lo, k.l1 + 24);
  }
  for (const k of C.F.crack) if (k.w >= LONG_HOLE && r.s <= k.s - 40 && r.s > k.s - 420 && lat > k.l0 - 20 && lat < k.l1 + 20) {
    const hw = C.hw[clamp(Math.round(k.s / STEP), 0, C.n - 1)] - 30, L = k.l0 - 28 > -hw, R = k.l1 + 28 < hw;
    if (L || R) lat = L && (!R || r.lat < (k.l0 + k.l1) / 2) ? Math.max(-hw, k.l0 - 60) : Math.min(hw, k.l1 + 60);
  }
  return lo > hi ? (lo + hi) / 2 : clamp(lat, lo, hi);
}

// a prop the bots must steer round: an obstacle that is not itself ridden (logs and fins are), or the mill shed
function solidProp(p) { const P = PROPS[p.kind], ro = P.role || []; return (ro.includes('obstacle') && !ro.includes('grindable')) || p.kind === 'sawmill' || !!P.botAvoid; } // botAvoid: a grindable prop with a solid core on its lat (wrap rail's boulder)

function botRailPlan(C, r, mem) {
  // a tree island in the way: only rails on our side of it
  // (while still beside the island, a rail past its end on the far side would mean cutting through the trees)
  const behindIsl = (c) => C.F.island.some(isl => r.s > isl.s0 - 60 && c.s > isl.s0 && (c.s < isl.s1 || r.s < isl.s1 - 40) && Math.sign(c.lat0 - isl.lat) !== Math.sign(r.lat - isl.lat));
  let q = mem.rail;
  if (q && r.s > q.s + 30) q = mem.rail = null; // ridden or missed: on to the next
  if (q && behindIsl(q)) q = mem.rail = null; // picked before an island came between (Hoodoo's glade twist): drop it
  if (!q) for (const c of C.F.rail) {
    if (c.s < r.s + 40 || c.s > r.s + 1100 || c.noBot) continue; // noBot: a player's line (Hull Graveyard's hold coaming)
    if (Math.abs(c.lat0) > C.hw[clamp(Math.round(c.s / STEP), 0, C.n - 1)]) continue;
    if (Math.abs(c.lat0 - r.lat) > (c.s - r.s) * 0.35) continue;
    if (C.caves && !caveRailOk(C, r, c)) continue; // in an ice cave's colonnade, only rails in our own line (63_cave.js)
    if (mem.R && mem.R.skipRail(C, r, c, mem)) continue; // a rival passes this one up
    if (behindIsl(c)) continue;
    q = mem.rail = c; break;
  }
  return q;
}
// the lateral line into a rail: its entry tangent extended back up to 120 units, then the rail itself
function botRailLat(q, s) {
  const d = s - q.s;
  if (d >= 0) { const k = Math.min(q.n - 1, d / q.ds), k0 = Math.floor(k), k1 = Math.min(q.n - 1, k0 + 1); return lerp(q.la[k0], q.la[k1], k - k0); }
  const m0 = (q.la[1] - q.la[0]) / q.ds;
  return q.lat0 + m0 * Math.max(d, -120);
}

function simulateBot(C, skill, maxT, W) {
  const run = makeRun(C, W || null);
  const mem = {};
  run.rider.hype = 0;
  while (!run.done && run.t < (maxT || 400)) stepRun(run, botInput(C, run.rider, skill, mem));
  run.rider.events.length = 0;
  return { time: run.done ? run.time : null, score: run.rider.score, run };
}
