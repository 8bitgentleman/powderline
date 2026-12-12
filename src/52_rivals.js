// ==== 52_rivals.js ====
// CPU rivals (PROTOTYPE for the design pass). Each rival is a full rider stepped by the same sim as the
// player. It drives with botInput('pro') plus a personality (mem.R) that answers the bot's choice points:
//   home   the lane it likes on open snow (wanders slowly, its own rhythm)
//   skipKick / skipRail   which kickers and rails it passes up (decided once per feature, seeded)
//   side   which side of a tree island it takes
//   secret village streets and secret lanes it peels off into
//   air    spins, grabs and flips sized to its nerve
//   aim    last word on the line: reaction lag and wobble for the weaker riders
// Choices are rolled once per feature from a seeded rng, so a rival's run is repeatable for one seed and
// different across seeds: same course, new lines each race.
const RIVALS = [
  { id: 'pip',  name: 'Pip',  col: '#ffe14d', tag: 'rail rat',  rail: 0.95, kick: 0.35, explore: 0.5, air: 0.6,  flip: 0.0, lane: 0.25, wob: 0.0, lag: 0.0 },
  { id: 'bram', name: 'Bram', col: '#ff3d55', tag: 'big air',   rail: 0.15, kick: 1.0,  explore: 0.2, air: 1.25, flip: 0.7, lane: 0.0,  wob: 0.0, lag: 0.0 },
  { id: 'sela', name: 'Sela', col: '#3df2ff', tag: 'racer',     rail: 0.45, kick: 0.5,  explore: 0.1, air: 0.4,  flip: 0.0, lane: -0.1, wob: 0.0, lag: 0.0 },
  { id: 'moss', name: 'Moss', col: '#5fe36a', tag: 'explorer',  rail: 0.6,  kick: 0.6,  explore: 1.0, air: 0.9,  flip: 0.3, lane: -0.45, wob: 0.0, lag: 0.0 },
  { id: 'dot',  name: 'Dot',  col: '#ff8ad8', tag: 'rookie',    rail: 0.4,  kick: 0.7,  explore: 0.4, air: 0.6,  flip: 0.0, lane: 0.45, wob: 0.35, lag: 0.12 },
];
const RIVAL_LOOKS = {
  pip:  { jacket: 0xffe14d, hem: 0x1a1626, beanie: 0x1aa88f, pom: 0xffffff, pack: 0x1aa88f, top: 0xffe14d, pants: 0x2a3550 },
  bram: { jacket: 0xe8283f, hem: 0xffffff, beanie: 0x1a1626, pom: 0xe8283f, pack: 0x1a1626, top: 0xe8283f, pants: 0x3a2a2a },
  sela: { jacket: 0x1a1626, hem: 0x3df2ff, beanie: 0x3df2ff, pom: 0x1a1626, pack: 0x3df2ff, top: 0x3df2ff, pants: 0x1a1626 },
  moss: { jacket: 0x4fb84a, hem: 0xc9a06a, beanie: 0xc9a06a, pom: 0x4fb84a, pack: 0x8a6a3a, top: 0x4fb84a, pants: 0x5a4a3a },
  dot:  { jacket: 0xff8ad8, hem: 0xffffff, beanie: 0xffffff, pom: 0xff8ad8, pack: 0xb48aff, top: 0xb48aff, pants: 0x6a6aa0 },
};
if (typeof RIDER_LOOKS !== 'undefined') for (const k in RIVAL_LOOKS) RIDER_LOOKS[k] = Object.assign({}, RIDER_LOOKS.player, RIVAL_LOOKS[k], { cuff: 0x1a1626 });

function makeRivalBrain(P, seed) {
  const rnd = mulberry32(seed), seen = {};
  const roll = (key, p) => (seen[key] != null ? seen[key] : (seen[key] = rnd() < p));
  let laneT = 0, laneV = P.lane, laneW = P.lane;
  const R = {
    P, spinK: P.air,
    home(C, r) {
      // open snow: drift between lanes on a slow random rhythm around the rider's favourite
      if (r.s > laneT) { laneT = r.s + 500 + rnd() * 900; laneW = clamp(P.lane + (rnd() - 0.5) * (0.4 + P.explore * 0.5), -0.7, 0.7); }
      laneV += (laneW - laneV) * 0.004;
      return laneV * C.hw[clamp(Math.round(r.s / STEP), 0, C.n - 1)];
    },
    skipKick(C, r, k) { return !roll('k' + k.s + ':' + k.lat, P.kick); },
    skipRail(C, r, c) { return c.roof ? !roll('roof', P.rail * 0.8 + 0.1 * P.explore) : !roll('r' + c.s + ':' + c.lat0, P.rail); }, // the rooftop line is one choice, not one per roof
    side(C, r, isl, side) { const k = 'i' + isl.s0 + ':' + isl.lat; if (seen[k] == null) seen[k] = rnd() < 0.5 + (P.explore - 0.5) * 0.3 ? -side : side; return seen[k]; },
    secret(C, r, look, mem) {
      // a secret lane: the explorer goes looking, others only now and then
      for (const q of C.F.secret) if (r.s > q.s0 - 600 && r.s < q.s1 - 40 && roll('s' + q.s0, P.explore * 0.9)) return secretLat(q, clamp(r.s + look, q.s0 + 1, q.s1 - 1));
      // a village: at each branch street that opens beside us, maybe turn into it
      const v = C.vil;
      if (v && r.s > v.S0 && r.s < v.S1 && mem.vp != null) {
        const cur = v.paths[mem.vp];
        for (let k = 0; k < v.paths.length; k++) {
          const p = v.paths[k]; if (k === mem.vp) continue;
          const s0 = p.pts[0][0]; if (s0 < r.s - 60 || s0 > r.s + look) continue;
          if (Math.abs(p.pts[0][1] - r.lat) > p.w / 2 + 30) continue;
          if (roll('v' + k, 0.3 + P.explore * 0.5)) { mem.vp = k; return villageMainLat({ main: p }, clamp(r.s + look, s0, p.pts[p.pts.length - 1][0])); }
        }
      }
      return null;
    },
    air(C, r, inp, total, tLeft) {
      // flips for the brave on a long hang time, stopped in time to land
      if (P.flip && total > 1.25 && roll('f' + Math.round(r.s / 200), P.flip)) {
        const want = Math.max(1, Math.floor((total - 0.6) / 1.1)) * TAU;
        if (r.flip < want - 0.5 && tLeft > 0.45) inp.down = true;
      }
    },
    aim(C, r, lat) {
      if (!P.wob) return lat;
      return lat + Math.sin(r.s * 0.004 + seed) * P.wob * 30;
    },
  };
  return R;
}

// a field of rivals on one course: each a run of its own, stepped with the player's
function makeRivals(C, W, seed, ids) {
  return (ids || RIVALS.map(p => p.id)).map((id, k) => {
    const P = RIVALS.find(q => q.id === id), run = makeRun(C, W), mem = { R: makeRivalBrain(P, (seed || 1) * 97 + k * 13) };
    run.rider.hype = 0;
    return { P, run, mem, trail: [] };
  });
}
function stepRivals(list) {
  for (const v of list) {
    if (v.run.done) continue;
    stepRun(v.run, botInput(v.run.C, v.run.rider, 'pro', v.mem));
    const r = v.run.rider; r.events.length = 0;
    if ((v.run.step & 7) === 0) v.trail.push([r.x, r.y, r.s, r.lat, r.air ? 1 : r.rail ? 2 : r.bail > 0 ? 3 : 0]);
  }
}
