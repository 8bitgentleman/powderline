// ==== 49_gen.js ====
// Generated courses (prototype, lab only: index.html#lab=gen, #lab=gen&gseed=N&theme=dusk). Not on the course list.
//
// A generated course is a string of hand-built rooms lifted from the real courses, not a course made from noise:
//   1. genLibrary() cuts First Tracks, Glasswing and Couloir at their `Z<name>` room marks. Each room keeps its own
//      script tokens and its def.rooms entry (ground, edge, kit, lamps, village...), which are all placed by ds from
//      the room's start, so a room can move to another course unchanged. The width, grade, surface and meander the
//      room was entered with are recorded so they can be set again where it lands. Checkpoints are dropped.
//   2. Each room gets a phrase from its contents: 'start' and 'finish' (the source's first and last room), 'payoff'
//      (a K3/K4 big air, a crevasse or canyon, a cliff, a half-pipe or a long rail line), 'build' (several beats, no
//      payoff), 'release' (few beats: open snow to breathe in).
//   3. A rhythm template (GEN_TEMPLATES) is a sequence of phrases read off the reference beat strips
//      (docs/gen/README.md, tools/gen-course.js --templates): where the rests sit, when the big airs come, and that
//      density does not build to the end. genCourse() fills each slot with a room of that phrase, under rules:
//      no room twice, never two rooms from the same course in a row, never two payoffs back to back,
//      a theme's preferred sources first.
//   4. A theme (GEN_THEMES) picks the time of day, its ambient light and which courses the rooms are drawn from first.
//      A room borrowed from a course with another time of day takes the theme's ambient; at night one with no lamps
//      of its own gets a row of lampposts, so no room is pitch dark.
// tools/gen-course.js rides many seeds with the pro bot, scores each against the reference strips (beats per 10 s,
// p90 gap, rests, biggest air position, density curve) and reports the best: that is the quality gate, since a seed
// can pass the grammar and still ride badly.
// Must load after 40_course.js (COURSES) and before 49_lab.js (which adds LAB.gen).

const GEN_SRC = ['first', 'glass', 'couloir'];

// each source room as the pro bot rode it in its own course: run time, beats, beats per 10 s, longest quiet, longest
// air, holes jumped, bails, and the phrase that makes it (payoff: a 1.6 s+ air or a hole; release: a 6 s+ quiet and
// under 3.2 beats per 10 s; build: the rest). Rewritten by the tool after a source course changes.
// @@GEN_PROFILE (written by node tools/gen-course.js --profile: pro bot, seconds)
const GEN_PROFILE = {
  first_summit: {dur: 10.7, beats: 2, per10: 1.86, quiet: 6.5, air: 1.44, holes: 0, bails: 0, phrase: "start", rest: true},
  first_alley: {dur: 10.3, beats: 5, per10: 4.87, quiet: 2.2, air: 1.52, holes: 0, bails: 0, phrase: "build", rest: false},
  first_woods: {dur: 13.2, beats: 2, per10: 1.51, quiet: 6.6, air: 0, holes: 0, bails: 0, phrase: "release", rest: true},
  first_meadow: {dur: 10.8, beats: 4, per10: 3.7, quiet: 4.4, air: 0, holes: 1, bails: 1, phrase: "payoff", rest: false},
  first_logger: {dur: 6.8, beats: 3, per10: 4.42, quiet: 3.2, air: 1.2, holes: 0, bails: 0, phrase: "build", rest: false},
  first_race: {dur: 10.4, beats: 6, per10: 5.78, quiet: 2.3, air: 1.46, holes: 0, bails: 0, phrase: "build", rest: false},
  first_creek: {dur: 9.6, beats: 5, per10: 5.2, quiet: 3.2, air: 1.96, holes: 1, bails: 0, phrase: "payoff", rest: false},
  first_village: {dur: 14.8, beats: 2, per10: 1.35, quiet: 7.3, air: 2.34, holes: 0, bails: 0, phrase: "finish", rest: true},
  glass_crest: {dur: 16.9, beats: 5, per10: 2.96, quiet: 6.6, air: 2, holes: 0, bails: 0, phrase: "start", rest: true},
  glass_fins: {dur: 12.8, beats: 3, per10: 2.35, quiet: 5.3, air: 1.92, holes: 0, bails: 0, phrase: "payoff", rest: false},
  glass_icefall: {dur: 14.6, beats: 8, per10: 5.49, quiet: 2.7, air: 1.99, holes: 2, bails: 0, phrase: "payoff", rest: false},
  glass_timber: {dur: 17.2, beats: 4, per10: 2.33, quiet: 6, air: 0, holes: 0, bails: 0, phrase: "release", rest: true},
  glass_spill: {dur: 26.4, beats: 9, per10: 3.41, quiet: 7.9, air: 1.96, holes: 0, bails: 0, phrase: "payoff", rest: true},
  glass_cave: {dur: 8.1, beats: 3, per10: 3.72, quiet: 3.7, air: 2.84, holes: 0, bails: 0, phrase: "payoff", rest: false},
  glass_pipe: {dur: 12.7, beats: 2, per10: 1.58, quiet: 7.1, air: 0, holes: 0, bails: 0, phrase: "release", rest: true},
  glass_wing: {dur: 13.4, beats: 4, per10: 2.98, quiet: 4.8, air: 3.9, holes: 1, bails: 0, phrase: "finish", rest: false},
  couloir_lantern: {dur: 19.6, beats: 7, per10: 3.56, quiet: 6.9, air: 1.76, holes: 0, bails: 0, phrase: "start", rest: true},
  couloir_lift: {dur: 9.1, beats: 4, per10: 4.37, quiet: 3.4, air: 1.35, holes: 0, bails: 0, phrase: "build", rest: false},
  couloir_mine: {dur: 4.9, beats: 1, per10: 2.02, quiet: 4.6, air: 0, holes: 0, bails: 0, phrase: "build", rest: false},
  couloir_pipe: {dur: 14.2, beats: 4, per10: 2.81, quiet: 6.3, air: 0, holes: 0, bails: 0, phrase: "release", rest: true},
  couloir_gully: {dur: 12.4, beats: 5, per10: 4.02, quiet: 3.5, air: 1.4, holes: 0, bails: 0, phrase: "build", rest: false},
  couloir_trident: {dur: 10, beats: 2, per10: 2.01, quiet: 5.8, air: 0, holes: 0, bails: 0, phrase: "build", rest: false},
  couloir_mill: {dur: 17.5, beats: 6, per10: 3.43, quiet: 5.7, air: 0.32, holes: 0, bails: 0, phrase: "build", rest: false},
  couloir_icefall: {dur: 23.3, beats: 12, per10: 5.15, quiet: 8.3, air: 0.51, holes: 1, bails: 0, phrase: "payoff", rest: true},
  couloir_mouth: {dur: 8.2, beats: 4, per10: 4.9, quiet: 3.9, air: 3.1, holes: 1, bails: 0, phrase: "finish", rest: false},
};
// @@END_GEN_PROFILE

// phrase sequences. 'build' = a room with beats in it, 'payoff' = a room built round one big moment, 'release' = a
// breather. Shapes from the reference strips: Tricky-style late rest and late climax (A), On Tour-style biggest air
// early then a rest (B), an even alternation with a mid-run showpiece (C)
const GEN_TEMPLATES = {
  A: ['start', 'build', 'payoff', 'release', 'build', 'build', 'release', 'payoff', 'finish'],
  B: ['start', 'payoff', 'release', 'build', 'build', 'payoff', 'release', 'build', 'finish'],
  C: ['start', 'build', 'release', 'payoff', 'build', 'release', 'build', 'payoff', 'finish'],
};
const GEN_THEMES = {
  dawn: { name: 'Dawn Patrol', tod: 'day', amb: null, prefer: ['first', 'glass'], blurb: 'First chair, low sun: a run stitched from the morning rooms.' },
  dusk: { name: 'Sunset Traverse', tod: 'dusk', amb: '#e8b8c8', prefer: ['glass', 'first'], blurb: 'Gold to violet across the ridges, ice and timber.' },
  night: { name: 'Graveyard Shift', tod: 'night', amb: '#525894', prefer: ['couloir', 'first'], blurb: 'After hours: the lamps are on and the mill is still running.' },
};

let _genLib = null;
function genLibrary() {
  if (_genLib) return _genLib;
  const out = [];
  for (const id of GEN_SRC) {
    const def = COURSES.find(c => c.id === id);
    if (!def || !def.rooms) continue;
    const toks = def.script.trim().split(/\s+/);
    // the state a room is entered with: carried over from everything before its Z
    const st = { w: 240, g: 0.25, t: 'pack', M: 'M0' };
    let cur = null;
    const rooms = [];
    for (const tok of toks) {
      const z = tok.match(/^Z([a-z]\w*)$/);
      if (z) { cur = { src: id, name: z[1], key: id + '_' + z[1], entry: Object.assign({}, st), toks: [], tod: def.tod, def: def.rooms[z[1]] }; rooms.push(cur); continue; }
      if (tok[0] === 'w' && /^w\d+$/.test(tok)) st.w = +tok.slice(1);
      else if (/^g[\d.]+$/.test(tok)) st.g = +tok.slice(1);
      else if (/^t:\w+$/.test(tok)) st.t = tok.slice(2);
      else if (/^M\d+(:\d+)?$/.test(tok)) st.M = tok;
      if (!cur || tok === 'c') continue; // tokens before the first room are the start's; checkpoints are re-laid
      cur.toks.push(tok);
    }
    rooms.forEach((r, k) => {
      r.idx = k; r.of = rooms.length;
      r.len = 0; let turn = 0, big = 0, kick = 0, rail = 0, railLen = 0, berm = 0, hole = 0, fork = 0, pipe = 0, drop = 0, stands = 0, props = 0;
      for (const tok of r.toks) {
        let m;
        if (/^s\d+$/.test(tok)) r.len += +tok.slice(1);
        else if ((m = tok.match(/^(b(-?\d+)?)?([lr])(\d+):(\d+)$/))) { r.len += +m[4] * Math.PI / 180 * +m[5]; if (m[1]) berm++; turn += (m[3] === 'l' ? -1 : 1) * +m[4]; }
        else if ((m = tok.match(/^K(\d)/))) { kick++; if (+m[1] >= 3) big++; }
        else if (/^J\d/.test(tok)) kick++;
        else if ((m = tok.match(/^R(\d+)/))) { rail++; railLen = Math.max(railLen, +m[1]); }
        else if (/^[XY]\d/.test(tok)) hole++;
        else if ((m = tok.match(/^D(\d+)/))) { if (+m[1] >= 30) drop++; }
        else if (/^[iS]\d/.test(tok)) fork++;
        else if (/^H\d/.test(tok)) pipe++;
        else if (/^Pstand/.test(tok)) stands++;
        else if (/^P/.test(tok)) props++;
      }
      r.len = Math.round(r.len);
      // the room's net turn in degrees (right positive), a full spiral counting as none
      r.turn = ((turn % 360) + 540) % 360 - 180;
      r.tags = { big, kick, rail, railLen, berm, hole, fork, pipe, drop, stands, props };
      // beats per 1000 units, the static stand-in for beats per 10 s (the pro bot rides ~350 u/s)
      r.dens = (kick + rail + berm + hole) / (r.len / 1000);
      // the phrase from the measured profile when there is one, else a guess from the tokens
      const P = GEN_PROFILE[r.key];
      r.prof = P || null;
      r.phrase = P ? P.phrase : k === 0 ? 'start' : k === rooms.length - 1 ? 'finish'
        : (big || hole || drop || pipe || railLen >= 900) ? 'payoff' : r.dens < 1.4 ? 'release' : 'build';
      // a payoff room that also has a rest in it can stand in for a release (its rest comes after its moment)
      r.canRelease = r.phrase !== 'start' && r.phrase !== 'finish' && !!(P ? P.rest : r.dens < 1.2);
    });
    out.push(...rooms);
  }
  return (_genLib = out);
}

// a small seeded rng (mulberry32), so a seed always makes the same course
function genRng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// pick the rooms for a template: returns the list of library rooms, or null when the rules can't be met
function genPick(rng, tpl, theme) {
  const lib = genLibrary(), used = new Set(), seq = [];
  const pref = src => { const k = theme.prefer.indexOf(src); return k === 0 ? 3 : k === 1 ? 1.6 : 0.8; };
  for (const slot of tpl) {
    const prev = seq[seq.length - 1];
    let cand = lib.filter(r => !used.has(r.key) && (slot === 'release' ? r.phrase === 'release' || r.canRelease : r.phrase === slot));
    // rules: never two rooms from the same source in a row (that would just rebuild a stretch of the source course),
    // never two payoffs back to back
    cand = cand.filter(r => !prev || (r.src !== prev.src));
    if (prev && prev.phrase === 'payoff') cand = cand.filter(r => r.phrase !== 'payoff');
    if (!cand.length) return null;
    let tot = 0; const w = cand.map(r => (tot += pref(r.src)));
    const x = rng() * tot; const r = cand[w.findIndex(v => v >= x)];
    used.add(r.key); seq.push(Object.assign({ slot }, r));
  }
  return seq;
}

// the course definition for a seed, theme and template (each picked from the seed when not given)
function genCourse(opt) {
  opt = opt || {};
  const seed = opt.seed != null ? opt.seed : 1, rng = genRng(seed * 7919 + 17 + (opt.theme ? 131 * (Object.keys(GEN_THEMES).indexOf(opt.theme) + 1) : 0));
  const themeKey = opt.theme || Object.keys(GEN_THEMES)[Math.floor(rng() * 3)], theme = GEN_THEMES[themeKey];
  const tplKey = opt.tpl || Object.keys(GEN_TEMPLATES)[Math.floor(rng() * 3)], tpl = GEN_TEMPLATES[tplKey];
  const mode = opt.mode || 'forge';
  let seq = null;
  if (mode === 'shuffle') { for (let k = 0; k < 40 && !seq; k++) seq = genPick(rng, tpl, theme); }
  else {
    // forge: every room is new (49_gen_forge.js); never the same primary rule or material twice in a row, never one recipe twice
    seq = []; const seen = new Set();
    tpl.forEach((slot, k) => {
      let f = null;
      for (let t = 0; t < 30; t++) {
        f = forgeRoom(rng, { phrase: slot, k, tod: theme.tod, amb: theme.amb });
        const prev = seq[seq.length - 1], id = f.recipe.rules.join('+');
        // and no rule in more than three rooms (the canyon four), the lane split in at most two
        const uses = k => seq.filter(q => q.recipe.rules.includes(k)).length;
        if (!seen.has(id) && !(prev && prev.recipe.rules[0] === f.recipe.rules[0]) && !(prev && prev.recipe.mat === f.recipe.mat)
          && f.recipe.rules.every(k => uses(k) < (k === 'lanes' ? 2 : k === 'canyon' ? 4 : 3))) break;
      }
      seen.add(f.recipe.rules.join('+'));
      seq.push(Object.assign({ slot }, f));
    });
  }
  if (!seq) return null;
  const rooms = {}, parts = [];
  let t = 0, head = 0; // heading so far, degrees right of straight down the mountain
  seq.forEach((r, k) => {
    const d = Object.assign({}, r.def);
    // night: a borrowed day or dusk room has no lamps, so it would be black; line it with lampposts
    // a borrowed room keeps its ground, edge and kit but takes the theme's light: a day room's warm white ambient
    // would glow like noon in the middle of a night run (seen in the first contact sheet)
    if (r.src !== 'forge' && r.tod !== theme.tod) {
      if (theme.amb) d.amb = theme.amb; else delete d.amb;
      if (theme.tod === 'night' && !d.lamps) d.lamps = [{ m: ['lamppost', 'lamppost_w'], step: 420, d: 22 }];
    }
    rooms[r.key] = d;
    const e = r.entry;
    // the seam: ease to the width, grade and surface the room was built for over a short neck, then the room
    // and swing the line back toward the fall line, so the rooms' own turns don't add up into a loop that runs into
    // itself: aim the middle of the next room straight down, at most 50 degrees per seam, on a wide plain arc
    const fix = k === 0 ? 0 : Math.round(clamp(-(head + r.turn / 2), -50, 50));
    const arc = Math.abs(fix) >= 8 ? [(fix < 0 ? 'l' : 'r') + Math.abs(fix) + ':900'] : [];
    head += fix + r.turn;
    const seam = k === 0 ? [] : ['w' + Math.min(e.w, 260), 'g' + e.g, 't:' + e.t, 'M0', 's120'].concat(arc, ['s120', 'w' + e.w]);
    // a checkpoint every second seam (the first split lands ~15-25 s in)
    if (k > 0 && k % 2 === 1) seam.push('c');
    parts.push(seam.concat(['Z' + r.key], k === 0 ? ['w' + e.w, 'g' + e.g, 't:' + e.t] : [], e.M !== 'M0' ? [e.M] : [], r.toks).join(' '));
    t += r.len;
  });
  return {
    id: 'gen_' + (mode === 'shuffle' ? 'mix_' : '') + themeKey + '_' + seed, name: theme.name + ' #' + seed, diff: 'Generated', tod: theme.tod, seed: 100 + seed, cap: 6,
    blurb: theme.blurb + ' (generated, seed ' + seed + ', rhythm ' + tplKey + ')',
    gen: { seed, theme: themeKey, tpl: tplKey, mode, rooms: seq.map(r => ({ key: r.key, name: r.name || r.key, recipe: r.recipe, slot: r.slot, phrase: r.phrase, len: r.len })) },
    rooms, script: parts.join('\n'),
  };
}
