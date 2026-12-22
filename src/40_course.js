// ==== 40_course.js ====
// A course is a turtle script. The builder walks it into a centre line sampled every STEP units,
// with per-sample width, grade, surface and bank, plus a list of park features.
//
//   s<len>            straight
//   l<deg>:<r>        left arc (r<deg>:<r> right); prefix b for a banked berm: bl40:700 (22 deg),
//                     b35l40:700 a steeper one, b-12r30:600 off-camber (the run tilts toward the outside)
//   w<width>          full piste width, eased in over the next 240 units
//   g<grade>          steepness 0.05..0.6, eased in over the next 300 units
//   t:<surf>          surface from here: pack, pow, ice
//   t<len>:<surf>@<lat0>,<lat1>  a lane of that surface for len units, between lat0 and lat1 (a braid: ice, pack and
//                     powder side by side). Its edges sway a little; where an edge is inside the piste it is painted as
//                     a low snow ridge with a cyan seam. The sim, the paint, grooves and board sound all read it (surfAt)
//   K<size>[@lat]     kicker (1 small, 2 medium, 3 big air), lat = offset right of centre
//   K<size>w[@lat]    the same built of timber: planks on an open braced frame, and it pops harder (KICK_WOOD_POP)
//   J<1|2>[@lat]      wind lip: a natural kicker (size 1 or 2) drifted in the lee of a rock or tree; rides like K, looks like a drift
//   o<h>              roller across the whole piste, h units tall
//   R<len>[@lat[,lat..]][^h[,h..]|^b|^m|^t|^k|^d][:wood|:gold|:belt][~items]
//                     rail starting here. Several lats (and heights) are spread evenly along it and
//                     joined smoothly; height presets: b box, m medium ride-on (default), t tall,
//                     k kink, d down-rail. Rails starting low (z <= 5) can be ridden straight onto.
//                     ~items: things on the rail at u units along it (railItems): bar<u> a bar across it to hop or be
//                     knocked off, tok<u> a token at hop height to take, gap<u>:<len> a gap to hop across.
//                     run<speed>[:<n>] n carts rolling down it at speed (48_movers.js): hop them or be knocked off.
//                     Example R1200@-30~bar300,tok560,tok600,gap820:90. A rail made in code takes items: [{ u, kind, len }]
//   i<len>@<lat>:<hw> tree island over the next len units (splits the run into two lines)
//   i<len>@<lat>:<hw>:s  the same, but a rock spine with a grandstand on it (mt_spinestand, Pocket Peak) instead of trees
//   i<len>+<ds>@...  an island that starts ds further on (so it can sit part way round the bend it is written with)
//   H<len>[:<deg>]    half-pipe over the next len units (walls default 35 deg; lips launch you)
//   Q<len><l|r>[:<deg>] quarter-pipe wall on one side over the next len units
//   H<len>@<lat0>,<lat1>^<h>[:<look>]  a half-pipe in a span of the width only (a trough, lips at lat0 and lat1, walls h
//                     high, a short outer face falling back to the snow): the other lines beside it ride on. Q<len><l|r>@..
//                     the same with one wall, rising over the span to its lip on the l or r side. Mound system (pipeZ);
//                     its lips launch you up and back in like a full pipe's (50_sim terrainAir); :look paints it (PIPE_LOOKS)
//   V<len>[:<deg>]    V-shaped chute over the next len units (sides default 12 deg)
//   D<h>[:<len>][@<lat0>,<lat1>]  drop: the run falls away by h here, a cliff, or a convex roll-over len
//                     long. The ground before it is lifted gently so the run keeps its overall line.
//                     With @lat0,lat1 it is a partial cliff: only that span drops off (a cliff, or the
//                     roll-over len); the rest of the width rolls down a gentle ride-around ramp. A partial cliff
//                     written D..@lat0,lat1)R has a smooth curved lip instead of a broken one: an arc of radius R
//                     bowed up the run (a ring of a terrace round a middle further down)
//   h[<w>][@lat][^z]  hanging banner across the run, its bottom z above the snow (default 30): only
//                     hits you in the air. w = 0 or omitted spans the whole piste
//   B[<r>][@lat]      inflatable: bounces you up into the air (r = radius, default 13)
//   P<kind>[@lat][:opt] setpiece prop from PROPS (35_props.js), anchored here at lat. kind is the
//                     short name in PROP_TOK (pylon, flume, pipe, fence, log, mill, tank, weir, lift,
//                     cat, fin, stand); opt sets that prop's one option (spans, pieces, side, gap...).
//                     Its rails join F.rail, so grinding, scoring and the bots need nothing else
//   X<w>[@<lat0>,<lat1>][/<skew>]  crevasse: a jagged slot w long across the run (from lat0 to lat1, default
//                     the whole width and beyond). Jump it or bail; leave a gap between two X for a snow bridge.
//                     skew tilts it: its edge sits skew*lat further down the run
//   Y<w>:<depth>[@<lat0>,<lat1>][/<skew>]  canyon: a crevasse w long and depth deep, drawn with real depth (61_depth.js):
//                     strata walls, a floor below with haze and mist. Two Y at the same spot with a gap between them leave a
//                     plank bridge on trestles; a narrow span (@lat0,lat1 inside the piste) is a pit to ride round
//   X...:w, Y...:w    the same hole drawn as open water in the ice (60_render.js waterPaint): dark sea with floating
//                     brash and floes, a slush rim and a thin ice-shelf lip, sitting just below the ice. Looks only: it
//                     is still a crevasse to the sim (fall in = bail). A room's water option does the same for every hole in it
//   E<len><l|r>[:<depth>][:<width>]  ledge: for len units the run is a shelf, the off-piste on that side falls away
//                     into a canyon depth deep and width wide just past the piste edge. Go over the edge and you fall
//   T<r>[@lat][^h][:ice]  tor: a mass of rock (or ice) r across and h tall standing in the snow (61_depth.js draws it with
//                     real height). Solid: hit it and you go down, unless you are in the air higher than it. Several make a
//                     rock band with gaps; a narrow tall one is a needle; off the piste they are the mountains
//   G<len><l|r>[^h][:ice][~amp]  gorge wall: for len units a cliff h tall rises straight from the piste edge on that side; it
//                     (~amp: the wall steps in by up to amp as staggered rock benches, left and right out of step: a slalom)
//                     shoves you back in if you touch it and its shadow lies across the run
//   S<len>@<lat>:<hw> secret lane: a groomed track that peels off the piste behind a screen of trees,
//                     its middle lat right of centre, half-width hw, and rejoins len later. Features placed at
//                     its lat (rails, kickers) sit in it. Not on the minimap; finding it scores
//   U<r>[@lat][^h]    spoil mound: a round heap of mine spoil r across and h tall (default r/4) in the run. Ride over it
//                     (it lifts you, and an ollie off its face or a fast crest throws you); painted as rock under snow
//   W<len>:<hw>[@lat[,lat..]][^h][/in,out][:ice|:<look>]  rampart: a raised wall top hw wide each side of its middle line (lats
//                     spread along it like a rail's), h high (default 22), rising over a ramp `in` long (default 90, 0 = a
//                     sheer face you must jump onto) and ending in a sheer drop (or a ramp `out` long). It is terrain (the
//                     mound system), so it draws lifted; its sides are sheer: from the snow below they shove you back,
//                     ride off the top and you drop to the snow. :ice glazes the top (fast); another :name paints
//                     the top with WALL_LOOKS[name] (a row of market stalls' roofs). 48_lantern_0_wall.js
//   U<r>...:log       the same heap as a crib log deck (Mill Row's floor line): squarer, flat-topped, painted as snow-capped
//                     logs laid across the run, their cut ends at the rim
//   U<r>...:zig       a stepped temple mound (Rime Temple): square, flat-topped, steep stone flanks and back, a grand
//                     stair up the middle of its uphill face you ride up; off the top's downhill edge you fly. Painted
//                     as stone tiers (60_render zigPaint, RT's palette when it is loaded)
//   U<r>...:giant     a fallen stone colossus lying on its back down the run, feet uphill: r long, 0.45 r wide. You
//                     ride up its legs onto its chest (h at the chest) and off its head into the air. Painted as the
//                     figure (60_render giantPaint)
//   M<deg>[:<wavelength>]  meander from here: the heading sways +-deg over each wavelength units
//                     (default 1400), eased in; M0 straightens it out again
//   A<ds>[:<len>][@<lat>]  corner cut: write it right after a K kicker. The kicker's flight is no longer bent back onto
//                     the run: it carries straight on, over whatever is in the way, to a landing deck ds further down the
//                     run (len long, at lat). Land on that stretch and the skipped run counts; come down anywhere off
//                     the run and you go back to before the kicker. Use sparingly: it should be hard and cost to miss.
//                     Bots and rivals ride the kicker as a plain kicker (it is a player's shortcut). Keep c gates out
//                     of the skipped stretch
//   c                 checkpoint gate
//   x                 crowd here
//
// The line may cross itself (a 360 spiral: b30r270:420 s680 r90:380). Each crossing becomes an
// overpass, found after the walk (findCrossings): the earlier stretch rises onto a bridge deck BRIDGE_H
// high with parapets and rolls back down after it; the later stretch passes underneath. Crossings must
// be at least 30 degrees and keep features (kickers, rails) off the deck and out from under it: the deck
// brings its own pair of ride-on grind rails, one inside each parapet.
const STEP = 4;
// the finish line sits FINISH_IN before the end of a course's script; the corral runs FINISH_OUT past that end,
// and the slope eases off from FINISH_FLAT past the line
const FINISH_IN = 520, FINISH_OUT = 700, FINISH_FLAT = 10;
const BRIDGE_H = 36, BRIDGE_PAD = 14; // deck height; parapet band past the upper piste edge
const SURF = {
  pack: { grip: 1.0, drag: 0, col: 0xf1f5fa, name: 'packed' },
  pow: { grip: 1.15, drag: 34, col: 0xfbfdff, name: 'powder' },
  ice: { grip: 0.42, drag: -6, col: 0xcfe6f6, name: 'ice' },
  deep: { grip: 1.2, drag: 150, col: 0xf7fbff, name: 'deep' },
};
const SURF_ID = ['pack', 'pow', 'ice'];
// P token short names: [PROPS key, the option the :opt value sets]
const PROP_TOK = {
  pylon: ['pylonline', 'spans'], flume: ['flume', 'n'], pipe: ['snowpipe', 'n'], fence: ['fence', 'n'],
  log: ['deadfall', null], mill: ['sawmill', 'side'], tank: ['watertank', null], weir: ['weir', 'span'],
  lift: ['lifttower', 'n'], cat: ['snowcat', 'deg'], fin: ['ridgefin', 'gap'], stand: ['bleachers', 'side'],
  // 36_props_more.js
  cave: ['cave', 'gap'], deck: ['creekdeck', 'span'], crane: ['crane', 'side'], chev: ['chevron', 'dir'],
  pump: ['pumphut', null], pad: ['helipad', 'side'], bridge: ['trussbridge', 'span'], station: ['liftstation', null],
  road: ['road', 'span'], carpet: ['carpet', 'n'], sign: ['trailsign', null], camp: ['snowcamp', 'side'],
  groomer: ['groomer', 'len'], gondola: ['gondola', 'n'],
  trestle: ['trestle', 'half'], stilts: ['stilthouse'], power: ['powerline', 'half'], liftx: ['liftcross', 'half'],
  remnant: ['remnant', 'size'], ramp: ['trestleramp', 'len'], skijump: ['skijump', 'side'], lane: ['jumplane', 'len'], slalom: ['gateflags', 'n'],
  xing: ['levelcrossing', 'half'], dock: ['dock', 'side'], top: ['topstation', 'side'],
  // 39_props_works.js
  head: ['headgear', 'side'], carts: ['cartbridge', 'half'], shed: ['millshed', 'deg'], gantry: ['gantry', 'half'],
};

function buildCourse(def) {
  const T = { x: [], y: [], a: [], hw: [], gr: [], sf: [] };
  const F = { kick: [], rail: [], roll: [], gate: [], island: [], crowd: [], sec: [], drop: [], hang: [], bounce: [], prop: [], crack: [], secret: [], room: [], ledge: [], tor: [], gorge: [], mound: [], lane: [], gap: [] };
  let x = 0, y = 0, a = -Math.PI / 2, hw = 120, hwT = 120, hwRate = 0, gr = 0.25, grT = 0.25, grRate = 0, sf = 0, s = 0;
  const push = () => {
    T.x.push(x); T.y.push(y); T.a.push(a); T.hw.push(hw); T.gr.push(gr); T.sf.push(sf);
    hw += clamp(hwT - hw, -hwRate, hwRate); gr += clamp(grT - gr, -grRate, grRate);
  };
  // meander: a slow sway of the heading laid over everything, so straights wander like a real run.
  // mA eases toward its target over 600 units; mo is the sway applied so far
  let mA = 0, mAT = 0, mL = 1400, mo = 0;
  // where the sway must be gone: tree-island splits and solid or gate props, from a little before them
  const quiet = [];
  { let ss = 0;
    for (const tok of def.script.trim().split(/\s+/)) {
      let q;
      if (/^s\d+$/.test(tok)) ss += +tok.slice(1);
      else if ((q = tok.match(/^(?:b-?\d*)?[lr](\d+):(\d+)$/))) ss += +q[1] * Math.PI / 180 * +q[2];
      else if ((q = tok.match(/^i(\d+)@/))) quiet.push([ss - 1200, ss + +q[1] + 300]);
      else if ((q = tok.match(/^P([a-z]+)/)) && PROP_TOK[q[1]] && typeof PROPS !== 'undefined' && PROPS[PROP_TOK[q[1]][0]]) {
        const ro = PROPS[PROP_TOK[q[1]][0]].role || [];
        if (ro.includes('obstacle') || ro.includes('shortcut-gate') || q[1] === 'mill') quiet.push([ss - 1000, ss + 500]);
      }
    } }
  const walk = (len, turn) => { // turn: radians per unit
    const n = Math.max(1, Math.round(len / STEP));
    for (let k = 0; k < n; k++) {
      push();
      // the sway dies away through tree-island splits and prop gates, so their lanes run true
      const tgt = quiet.some(z => s > z[0] && s < z[1]) ? 0 : mAT;
      mA += clamp(tgt - mA, -STEP / 600 * 0.35, STEP / 600 * 0.35);
      const m = mA * Math.sin(s * TAU / mL);
      a += turn * STEP + (m - mo); mo = m;
      x += Math.cos(a) * STEP; y += Math.sin(a) * STEP; s += STEP;
    }
  };
  push();
  for (const tok of def.script.trim().split(/\s+/)) {
    const c = tok[0];
    let m;
    if (c === 's') walk(+tok.slice(1), 0);
    else if ((m = tok.match(/^(b(-?\d+)?)?([lr])(\d+):(\d+)$/))) {
      const deg = +m[4], r = +m[5], dir = m[3] === 'l' ? -1 : 1, len = deg * Math.PI / 180 * r;
      if (m[1]) {
        // a berm walls up the outside of the turn; a negative angle tilts the run down toward the outside
        const ang = m[2] != null ? +m[2] : 22;
        F.sec.push(ang > 0 ? { s0: s, s1: s + len, k: XK_WALL, side: -dir, deg: ang, wf: 0.75 } : { s0: s, s1: s + len, k: XK_TILT, side: dir, deg: -ang });
      }
      walk(len, dir / r);
    }
    else if ((m = tok.match(/^([HQ])(\d+)([lr])?@(-?\d+),(-?\d+)\^(\d+)(?::([a-z]+))?$/))) // a pipe or quarter in a span of the width (pipeZ)
      F.mound.push({ pipe: true, s, s1: s + +m[2], l0: Math.min(+m[4], +m[5]), l1: Math.max(+m[4], +m[5]), h: +m[6], side: m[1] === 'H' ? 0 : m[3] === 'l' ? -1 : 1, look: m[7] || null, lat: (+m[4] + +m[5]) / 2, r: 0 });
    else if ((m = tok.match(/^H(\d+)(?::(\d+))?$/))) F.sec.push({ s0: s, s1: s + +m[1], k: XK_PIPE, side: 1, deg: +(m[2] || 35), wf: 0.7 });
    else if ((m = tok.match(/^Q(\d+)([lr])(?::(\d+))?$/))) F.sec.push({ s0: s, s1: s + +m[1], k: XK_WALL, side: m[2] === 'l' ? -1 : 1, deg: +(m[3] || 40), wf: 0.5 });
    else if ((m = tok.match(/^V(\d+)(?::(\d+))?$/))) F.sec.push({ s0: s, s1: s + +m[1], k: XK_V, side: 1, deg: +(m[2] || 12) });
    else if ((m = tok.match(/^D(\d+)(?::(\d+))?(?:@(-?\d+),(-?\d+))?(?:\)(\d+))?$/))) {
      const d = { s, h: +m[1], L: +(m[2] || 0) };
      if (m[5] != null && m[3] != null) d.arc = +m[5]; // a built terrace's curved lip (Lantern Rampart's ring terraces)
      // a partial cliff: the span l0..l1 drops as written, the rest of the width rolls down over Lr
      if (m[3] != null) Object.assign(d, { part: true, l0: Math.min(+m[3], +m[4]), l1: Math.max(+m[3], +m[4]), Lr: Math.max(300, d.h * 10, d.L * 1.5) });
      F.drop.push(d);
    }
    else if ((m = tok.match(/^h(\d+)?(?:@(-?\d+))?(?:\^(\d+))?$/))) F.hang.push({ s, w: +(m[1] || 0), lat: +(m[2] || 0), z: +(m[3] || 30) });
    else if ((m = tok.match(/^B(\d+)?(?:@(-?\d+))?$/))) F.bounce.push({ s, r: +(m[1] || 13), lat: +(m[2] || 0) });
    else if ((m = tok.match(/^X(\d+)(?:@(-?\d+),(-?\d+))?(?:\/(-?[\d.]+))?(:w)?$/))) F.crack.push(Object.assign({ s, w: +m[1], l0: m[2] != null ? +m[2] : -1e4, l1: m[3] != null ? +m[3] : 1e4, sk: +(m[4] || 0) }, m[5] ? { water: true } : null));
    else if ((m = tok.match(/^Y(\d+):(\d+)(?:@(-?\d+),(-?\d+))?(?:\/(-?[\d.]+))?(:w)?$/))) F.crack.push(Object.assign({ s, w: +m[1], deep: +m[2], l0: m[3] != null ? +m[3] : -1e4, l1: m[4] != null ? +m[4] : 1e4, sk: +(m[5] || 0) }, m[6] ? { water: true } : null));
    else if ((m = tok.match(/^E(\d+)([lr])(?::(\d+))?(?::(\d+))?$/))) F.ledge.push({ s0: s, s1: s + +m[1], side: m[2] === 'l' ? -1 : 1, deep: +(m[3] || 160), wd: +(m[4] || 240), inset: 8 });
    else if ((m = tok.match(/^T(\d+)(?:@(-?\d+))?(?:\^(\d+))?(:ice)?$/))) F.tor.push({ s, r: +m[1], lat: +(m[2] || 0), h: +(m[3] || Math.round(+m[1] * 1.3)), ice: !!m[4] });
    else if ((m = tok.match(/^G(\d+)([lr])(?:\^(\d+))?(:ice)?(?:~(\d+))?$/))) F.gorge.push({ s0: s, s1: s + +m[1], side: m[2] === 'l' ? -1 : 1, h: +(m[3] || 110), ice: !!m[4], inset: 3, amp: +(m[5] || 0) });
    else if ((m = tok.match(/^U(\d+)(?:@(-?\d+))?(?:\^(\d+))?(:log|:zig|:giant)?$/))) F.mound.push({ s, r: +m[1], lat: +(m[2] || 0), h: +(m[3] || Math.round(+m[1] / 4)), log: m[4] === ':log', zig: m[4] === ':zig', giant: m[4] === ':giant' });
    else if ((m = tok.match(/^W(\d+):(\d+)(?:@(-?\d+(?:,-?\d+)*))?(?:\^(\d+))?(?:\/(\d+),(\d+))?(?::([a-z]+))?$/))) // a rampart (48_lantern_0_wall.js)
      F.mound.push({ wall: true, s, s1: s + +m[1], hw: +m[2], lats: m[3] ? m[3].split(',').map(Number) : [0], h: +(m[4] || 22), rin: m[5] != null ? +m[5] : 90, rout: m[6] != null ? +m[6] : 0, ice: m[7] === 'ice', look: m[7] && m[7] !== 'ice' ? m[7] : null, lat: 0, r: 0 });
    else if ((m = tok.match(/^S(\d+)@(-?\d+):(\d+)$/))) F.secret.push({ s0: s, s1: s + +m[1], lat: +m[2], hw: +m[3] });
    else if ((m = tok.match(/^M(\d+)(?::(\d+))?$/))) { mAT = +m[1] * Math.PI / 180; if (m[2]) mL = +m[2]; }
    else if (c === 'w') { hwT = +tok.slice(1) / 2; hwRate = Math.abs(hwT - hw) / (240 / STEP); }
    else if (c === 'g') { grT = +tok.slice(1); grRate = Math.abs(grT - gr) / (300 / STEP) + 1e-6; }
    else if ((m = tok.match(/^t(\d+):(pack|pow|ice)@(-?\d+),(-?\d+)$/))) F.lane.push({ s0: s, s1: s + +m[1], l0: Math.min(+m[3], +m[4]), l1: Math.max(+m[3], +m[4]), sf: SURF_ID.indexOf(m[2]) });
    else if ((m = tok.match(/^A(\d+)(?::(\d+))?(?:@(-?\d+))?$/))) F.gap.push({ s, ds: +m[1], len: +(m[2] || 140), lat: +(m[3] || 0) });
    else if (c === 't') sf = SURF_ID.indexOf(tok.slice(2));
    else if ((m = tok.match(/^K(\d)(w)?(?:@(-?\d+))?$/))) F.kick.push({ s, size: +m[1], lat: +(m[3] || 0), wood: !!m[2] });
    else if ((m = tok.match(/^J([12])(?:@(-?\d+))?$/))) F.kick.push({ s, size: +m[1], lat: +(m[2] || 0), lip: true });
    else if ((m = tok.match(/^o(\d+)$/))) F.roll.push({ s, h: +m[1], L: 90 + +m[1] * 6 });
    else if ((m = tok.match(/^R(\d+)(?:@(-?\d+(?:,-?\d+)*))?(?:\^([bmtkd]|\d+(?:,\d+)*))?(?::(\w+))?(?:~([a-z0-9:,]+))?$/))) {
      const lats = (m[2] || '0').split(',').map(Number);
      const hs = RAIL_HP[m[3] || 'm'] || m[3].split(',').map(Number);
      F.rail.push(railRunSplit({ s, len: +m[1], lats, hs, lat: lats[0], mat: m[4] || 'metal', items: m[5] ? railItems(m[5], tok) : null }));
    }
    else if ((m = tok.match(/^i(\d+)(?:\+(\d+))?@(-?\d+):(\d+)(:v|:s)?$/))) F.island.push({ s0: s + +(m[2] || 0), s1: s + +(m[2] || 0) + +m[1], lat: +m[3], hw: +m[4], v: m[5] === ':v', stand: m[5] === ':s' });
    else if ((m = tok.match(/^P([a-z]+)(?:@(-?\d+))?(?::(-?\d+))?$/))) {
      const pt = PROP_TOK[m[1]];
      if (!pt || typeof PROPS === 'undefined' || !PROPS[pt[0]]) throw new Error('bad prop ' + tok);
      const P = PROPS[pt[0]], lat = +(m[2] || 0), o = Object.assign({}, P.opts, { lat, night: def.tod === 'night', hwc: hwT });
      if (m[3] != null && pt[1]) o[pt[1]] = +m[3];
      // gates (a weir's spillway, the gap between fins) are where the bots aim
      F.prop.push({ s, kind: pt[0], lat, o, gate: P.role.includes('shortcut-gate') || P.role.includes('mover') });
      for (const r of P.rails ? P.rails(o) : []) {
        const lats = r.lats.map(l => l + lat);
        F.rail.push({ s: s + r.ds, len: r.len, lats, hs: r.hs.slice(), lat: lats[0], mat: r.mat, bar: r.bar !== false });
      }
      // props that bring a real kicker (an old jump, the end of a jump lane)
      for (const k of P.kicks ? P.kicks(o) : []) F.kick.push({ s: s + k.ds, size: k.size, lat: lat + k.dl });
      // props that shape the run itself (a stair set brings its own drop): 48_props_inspo.js
      if (P.feats) P.feats(o, s, lat, F);
    }
    else if ((m = tok.match(/^Z([a-z]\w*)$/))) F.room.push({ s, name: m[1] }); // a room starts here (47_rooms.js)
    else if (c === 'c') F.gate.push({ s });
    else if (c === 'x') F.crowd.push({ s });
    else throw new Error('bad course token ' + tok);
  }
  // the finish corral: the line sits FINISH_IN before the script's end, and past that end the run carries on
  // FINISH_OUT more, flattening out (from FINISH_FLAT past the line) so a finished rider carves to a stop on
  // drawn, groomed snow (finishInput in 50_sim) instead of sliding off the edge of the world
  const endS = s, finS = endS - FINISH_IN;
  for (let k = Math.ceil((finS + FINISH_FLAT) / STEP); k < T.gr.length; k++) { const u = clamp((k * STEP - finS - FINISH_FLAT) / 80, 0, 1); T.gr[k] *= 1 - u * u * (3 - 2 * u); }
  gr = grT = 0; mAT = 0;
  walk(FINISH_OUT, 0);
  const n = T.x.length;
  const over = findCrossings(T, F);
  const C = {
    def, n, len: (n - 1) * STEP,
    x: Float32Array.from(T.x), y: Float32Array.from(T.y), a: Float32Array.from(T.a), hw: Float32Array.from(T.hw),
    gr: Float32Array.from(T.gr), sf: Uint8Array.from(T.sf), F, over,
  };
  C.finishS = finS; C.endS = endS;
  C.startS = 120;
  // roller heights along the run, sampled
  C.rz = new Float32Array(n);
  for (const r of F.roll) {
    for (let i = Math.floor((r.s - r.L / 2) / STEP); i <= Math.ceil((r.s + r.L / 2) / STEP); i++) {
      if (i < 0 || i >= n) continue;
      const u = (i * STEP - r.s) / (r.L / 2);
      if (Math.abs(u) < 1) C.rz[i] = Math.max(C.rz[i], r.h * 0.5 * (1 + Math.cos(u * Math.PI)));
    }
  }
  bakeTerrain(C);
  bakeMounds(C);
  // secret lanes start and end overlapping the piste edge, so they peel off it and merge back
  for (const q of F.secret) {
    const sg = Math.sign(q.lat) || 1;
    q.lat0 = sg * (C.hw[clamp(Math.round(q.s0 / STEP), 0, n - 1)] - q.hw * 0.6);
    q.lat1 = sg * (C.hw[clamp(Math.round(q.s1 / STEP), 0, n - 1)] - q.hw * 0.6);
    q.E = Math.min(420, (q.s1 - q.s0) / 3); q.found = false;
  }
  // place features in the world (prop kickers can land out of order)
  F.kick.sort((p, q) => p.s - q.s);
  for (const k of F.kick) {
    const i = clamp(Math.round(k.s / STEP), 0, n - 1), P = trackPoint(C, k.s, k.lat);
    k.a = C.a[i]; k.cs = Math.cos(k.a); k.sn = Math.sin(k.a); k.x = P.x; k.y = P.y; k.k = k.wood ? kickWood(k.size) : KICK[k.size];
    k.z0 = terrainSL(C, k.s, k.lat);
  }
  // corner cuts: each takes the kicker written with it, and knows where its landing stretch is
  for (const g of F.gap) {
    let best = null;
    for (const k of F.kick) if (!k.lip && Math.abs(k.s - g.s) < 120 && (!best || Math.abs(k.s - g.s) < Math.abs(best.s - g.s))) best = k;
    if (!best) throw new Error('corner cut A at s ' + g.s + ' has no kicker');
    best.gap = g; g.k = best; g.a = best.a; g.ls = g.s + g.ds; g.li = clamp(Math.round((g.ls + g.len / 2) / STEP), 0, n - 1);
    g.deckW = Math.min(70, C.hw[g.li] - 8);
  }
  bridgeRails(C); // plank bridges over canyons carry a rope rail along each edge (Y gaps)
  canyonRims(C); // snow-capped boulders on canyon lips just off the run (61_depth.js)
  roomPlan(C); // rooms' own features: a grown village's rooftop rails, glass wing ramps (47_rooms.js)
  caveInit(C); // ice caves: roof, arches, icicles (63_cave.js)
  // rooms whose cliffs must know the course: walls inside a gorge wall or folded by a bend go (48_mountain_cliffs.js prune)
  for (const z of F.room) { const d = C.def.rooms && C.def.rooms[z.name]; if (d && d.cliffPrep) d.cliffPrep(C, z.s); }
  // prop rails were added at their anchors' places: keep the list in course order (the bots plan by it)
  F.rail.sort((p, q) => p.s - q.s);
  F.rail.forEach((r, j) => { r.idx = j; bakeRail(C, r); });
  F.gate.forEach((g, j) => { g.idx = j; });
  // spatial grid of centre-line samples for nearest lookups from arbitrary points
  const GS = 256;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, C.x[i]); y0 = Math.min(y0, C.y[i]); x1 = Math.max(x1, C.x[i]); y1 = Math.max(y1, C.y[i]); }
  C.bx0 = x0; C.by0 = y0; C.bx1 = x1; C.by1 = y1;
  C.gx0 = Math.floor(x0 / GS) - 2; C.gy0 = Math.floor(y0 / GS) - 2;
  C.gw = Math.floor(x1 / GS) - C.gx0 + 3; C.gh = Math.floor(y1 / GS) - C.gy0 + 3; C.GS = GS;
  const cells = Array.from({ length: C.gw * C.gh }, () => []);
  for (let i = 0; i < n; i += 2) cells[(Math.floor(C.y[i] / GS) - C.gy0) * C.gw + Math.floor(C.x[i] / GS) - C.gx0].push(i);
  C.cells = cells;
  return C;
}

// ----- overpasses: where the line crosses itself -----
// Segment intersections of the centre line between samples at least 1200 units apart. For each, the
// earlier (upper) stretch gets a bridge: a drop with a held top (H) that lifts the deck BRIDGE_H over
// the span the lower piste needs, then rolls back down. o.sU0..sU1 is the deck along the upper run,
// o.sL0..sL1 the stretch of the lower run under (and beside) it.
function findCrossings(T, F) {
  const n = T.x.length, G = 64, cells = new Map(), out = [];
  const key = (x, y) => Math.floor(x / G) * 100003 + Math.floor(y / G);
  for (let k = 0; k < n - 1; k++) {
    const kk = [key(T.x[k], T.y[k]), key(T.x[k + 1], T.y[k + 1])];
    for (const c of kk[0] === kk[1] ? [kk[0]] : kk) { let L = cells.get(c); if (!L) cells.set(c, L = []); L.push(k); }
  }
  const seen = [];
  for (let k = 0; k < n - 1; k++) {
    const c = key(T.x[k], T.y[k]);
    for (const m of cells.get(c) || []) {
      if (m < k + 300 || seen.some(q => Math.abs(q[0] - k) < 60 && Math.abs(q[1] - m) < 60)) continue;
      // segment k (p..p+r) against m (q..q+s)
      const px = T.x[k], py = T.y[k], rx = T.x[k + 1] - px, ry = T.y[k + 1] - py;
      const qx = T.x[m], qy = T.y[m], sx = T.x[m + 1] - qx, sy = T.y[m + 1] - qy, den = rx * sy - ry * sx;
      if (!den) continue;
      const u = ((qx - px) * sy - (qy - py) * sx) / den, v = ((qx - px) * ry - (qy - py) * rx) / den;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      seen.push([k, m]);
      const sinT = Math.abs(Math.sin(T.a[m] - T.a[k])), cotT = Math.abs(1 / Math.tan(T.a[m] - T.a[k]));
      if (sinT < 0.5) throw new Error('course crosses itself at under 30 degrees (s ' + k * STEP + ' and ' + m * STEP + ')');
      const sU = (k + u) * STEP, sL = (m + v) * STEP, hwU = T.hw[k], hwL = T.hw[m];
      // the deck covers the lower piste and a margin; the lower run is "under" wherever the deck and
      // its parapets reach over it
      const hU = (hwL + 30) / sinT + (hwU + BRIDGE_PAD) * cotT, hL = (hwU + BRIDGE_PAD + 20) / sinT + hwL * cotT;
      const o = { sU, sL, sU0: sU - hU, sU1: sU + hU, sL0: sL - hL, sL1: sL + hL, h: BRIDGE_H, pad: BRIDGE_PAD };
      F.drop.push({ s: o.sU1, h: BRIDGE_H, L: Math.max(300, BRIDGE_H * 9), H: o.sU1 - o.sU0 + 60, R: Math.max(360, BRIDGE_H * 10), bridge: o });
      // the deck is a jib: a ride-on grind rail just inside each parapet, the length of the deck
      for (const sd of [-1, 1]) {
        const l = sd * (hwU - 16);
        F.rail.push({ s: o.sU0 + 10, len: Math.round(o.sU1 - o.sU0 - 20), lats: [l], hs: [2, 8, 8, 2], lat: l, mat: 'metal', bridge: true });
      }
      out.push(o);
    }
  }
  return out;
}

// rail items from an R token's ~ suffix: 'bar300,tok560,gap820:90' -> [{ u, kind, len }] in order along the rail
function railItems(str, tok) {
  return str.split(',').map(p => {
    const m = p.match(/^(bar|tok|gap|run)(\d+)(?::(\d+))?$/);
    if (!m) throw new Error('bad rail item ' + p + ' in ' + tok);
    if (m[1] === 'run') return { kind: 'run', u: -1, v: +m[2], n: +(m[3] || 2) }; // carts rolling along it (48_movers.js)
    return { kind: m[1], u: +m[2], len: m[1] === 'gap' ? +(m[3] || 80) : 0 };
  }).sort((a, b) => a.u - b.u);
}
// a run item (carts on the rail, 48_movers.js) leaves the items list for the rail's own run: { v, n, ph }
function railRunSplit(q) {
  const it = q.items && q.items.find(i => i.kind === 'run');
  if (!it) return q;
  q.items = q.items.filter(i => i !== it); if (!q.items.length) q.items = null;
  q.run = { v: it.v, n: it.n, ph: (q.s * 0.013) % 7 };
  return q;
}
// ----- rails: a spline baked into samples every RS units of course length -----
const RS = 4;
const RAIL_HP = { b: [2, 3, 3, 2], m: [1, 9, 9], t: [2, 14, 16], k: [1, 8, 8, 13], d: [12, 6, 2] };
const RAIL_MINR = 60; // tightest bend, in lateral offset per unit of course length
// Catmull-Rom through values spread evenly over t = 0..1, end points held
function splineAt(v, t) {
  const m = v.length; if (m === 1) return v[0];
  const f = clamp(t, 0, 1) * (m - 1), j = Math.min(m - 2, Math.floor(f)), u = f - j;
  const p0 = v[Math.max(0, j - 1)], p1 = v[j], p2 = v[j + 1], p3 = v[Math.min(m - 1, j + 2)];
  return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);
}
function bakeRail(C, r) {
  const n = Math.max(2, Math.round(r.len / RS) + 1), ds = r.len / (n - 1);
  const lat = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const s = r.s + k * ds, lim = secretAt(C, r.s, r.lats[0]) ? 1e4 : C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)] - 10;
    lat[k] = clamp(splineAt(r.lats, k / (n - 1)), -lim, lim);
  }
  // too tight a wiggle: shrink it toward the straight line between its ends until the tightest bend fits
  let curv = 0;
  for (let k = 1; k < n - 1; k++) curv = Math.max(curv, Math.abs(lat[k + 1] - 2 * lat[k] + lat[k - 1]) / (ds * ds));
  if (curv > 1 / RAIL_MINR) {
    const f = 1 / RAIL_MINR / curv, l0 = lat[0], l1 = lat[n - 1];
    for (let k = 0; k < n; k++) { const b = lerp(l0, l1, k / (n - 1)); lat[k] = b + (lat[k] - b) * f; }
  }
  const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const P = trackPoint(C, r.s + k * ds, lat[k]);
    px[k] = P.x; py[k] = P.y; pz[k] = splineAt(r.hs, k / (n - 1)) + terrainSL(C, r.s + k * ds, lat[k]);
  }
  const tx = new Float32Array(n), ty = new Float32Array(n), cum = new Float32Array(n), slope = new Float32Array(n), kap = new Float32Array(n);
  for (let k = 1; k < n; k++) cum[k] = cum[k - 1] + Math.hypot(px[k] - px[k - 1], py[k] - py[k - 1]);
  for (let k = 0; k < n; k++) {
    const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
    const dx = px[b] - px[a], dy = py[b] - py[a], d = Math.hypot(dx, dy) || 1;
    tx[k] = dx / d; ty[k] = dy / d; slope[k] = (pz[b] - pz[a]) / (cum[b] - cum[a] || 1);
  }
  for (let k = 0; k < n; k++) {
    const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1);
    kap[k] = angDiff(Math.atan2(ty[b], tx[b]), Math.atan2(ty[a], tx[a])) / (cum[b] - cum[a] || 1);
  }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let k = 0; k < n; k++) { x0 = Math.min(x0, px[k]); y0 = Math.min(y0, py[k]); x1 = Math.max(x1, px[k]); y1 = Math.max(y1, py[k]); }
  Object.assign(r, { n, px, py, pz, tx, ty, cum, slope, kap, L: cum[n - 1], x0, y0, x1, y1, z0: pz[0], la: lat, ds, lat0: lat[0], lat1: lat[n - 1] });
}
// a point along a rail by arc length
const _ra = { x: 0, y: 0, z: 0, tx: 1, ty: 0, slope: 0, kappa: 0, k: 0 };
function railAt(q, u, out) {
  out = out || _ra;
  u = clamp(u, 0, q.L);
  let lo = 0, hi = q.n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (q.cum[m] <= u) lo = m; else hi = m; }
  const f = (u - q.cum[lo]) / (q.cum[hi] - q.cum[lo] || 1);
  out.x = lerp(q.px[lo], q.px[hi], f); out.y = lerp(q.py[lo], q.py[hi], f); out.z = lerp(q.pz[lo], q.pz[hi], f);
  const tx = lerp(q.tx[lo], q.tx[hi], f), ty = lerp(q.ty[lo], q.ty[hi], f), d = Math.hypot(tx, ty) || 1;
  out.tx = tx / d; out.ty = ty / d; out.slope = lerp(q.slope[lo], q.slope[hi], f); out.kappa = lerp(q.kap[lo], q.kap[hi], f); out.k = lo;
  return out;
}
// nearest point on a rail: u along it (runs past either end), v sideways (+ = right, like lat)
const _rp = { u: 0, v: 0, k: 0 };
function railProject(q, x, y) {
  let bd = Infinity;
  for (let k = 0; k < q.n - 1; k++) {
    const ax = q.px[k], ay = q.py[k], sx = q.px[k + 1] - ax, sy = q.py[k + 1] - ay, l = Math.hypot(sx, sy) || 1;
    const dx = x - ax, dy = y - ay;
    let f = (dx * sx + dy * sy) / (l * l);
    if (k > 0) f = Math.max(0, f);
    if (k < q.n - 2) f = Math.min(1, f);
    const ex = dx - sx * f, ey = dy - sy * f, d = ex * ex + ey * ey;
    if (d < bd) { bd = d; _rp.u = q.cum[k] + f * l; _rp.v = (-dx * sy + dy * sx) / l; _rp.k = k; }
  }
  return _rp;
}

function trackPoint(C, s, lat) {
  const i = clamp(Math.round(s / STEP), 0, C.n - 1), a = C.a[i];
  const ds = s - i * STEP;
  return { x: C.x[i] + Math.cos(a) * ds - Math.sin(a) * lat, y: C.y[i] + Math.sin(a) * ds + Math.cos(a) * lat, a };
}

// nearest centre-line point for something moving along the course: search near its last index
const _q = { i: 0, s: 0, lat: 0, d2: 0 };
function locate(C, x, y, hint) {
  let best = -1, bd = Infinity;
  const i0 = Math.max(0, hint - 50), i1 = Math.min(C.n - 1, hint + 50);
  for (let i = i0; i <= i1; i++) { const dx = x - C.x[i], dy = y - C.y[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
  // far from the windowed match: search everywhere, but never jump to a distant stretch of the run
  // (a big air across a hairpin must not skip course)
  if (bd > 300 * 300) { const g = locateAny(C, x, y); if (g.i >= 0 && Math.abs(g.i - hint) <= 120) return g; }
  return fillQ(C, best, x, y);
}
function fillQ(C, i, x, y) {
  const a = C.a[i], dx = x - C.x[i], dy = y - C.y[i];
  _q.i = i; _q.s = i * STEP + dx * Math.cos(a) + dy * Math.sin(a); _q.lat = -dx * Math.sin(a) + dy * Math.cos(a); _q.d2 = dx * dx + dy * dy;
  return _q;
}
// from anywhere: grid search; i = -1 when nothing is within about 2 cells
function locateAny(C, x, y) {
  const gx = Math.floor(x / C.GS) - C.gx0, gy = Math.floor(y / C.GS) - C.gy0;
  let best = -1, bd = Infinity;
  for (let yy = gy - 1; yy <= gy + 1; yy++) for (let xx = gx - 1; xx <= gx + 1; xx++) {
    if (xx < 0 || yy < 0 || xx >= C.gw || yy >= C.gh) continue;
    for (const i of C.cells[yy * C.gw + xx]) { const dx = x - C.x[i], dy = y - C.y[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
  }
  if (best < 0) { _q.i = -1; return _q; }
  // refine to the odd neighbours skipped by the grid
  for (const j of [best - 1, best + 1]) if (j >= 0 && j < C.n) { const dx = x - C.x[j], dy = y - C.y[j], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = j; } }
  // overpasses: the deck (and its parapets) wins over the run underneath; beside the deck, the lower run
  // wins over the upper stretch's off-piste
  for (const o of C.over) {
    const s = best * STEP;
    if (s > o.sL0 - 40 && s < o.sL1 + 40) {
      const j = nearIn(C, x, y, gx, gy, o.sU0 - 80, o.sU1 + 80);
      if (j >= 0) { fillQ(C, j, x, y); if (Math.abs(_q.lat) < C.hw[j] + o.pad) return _q; }
    } else if (s > o.sU0 - 80 && s < o.sU1 + 80) {
      fillQ(C, best, x, y);
      if (Math.abs(_q.lat) < C.hw[best] + o.pad) return _q;
      const j = nearIn(C, x, y, gx, gy, o.sL0 - 40, o.sL1 + 40);
      if (j >= 0) { fillQ(C, j, x, y); if (Math.abs(_q.lat) < C.hw[j] + 60) return _q; }
    }
  }
  return fillQ(C, best, x, y);
}
// the nearest centre-line sample whose s is in s0..s1, from the grid cells round (gx, gy); -1 if none
function nearIn(C, x, y, gx, gy, s0, s1) {
  let best = -1, bd = Infinity;
  const i0 = s0 / STEP, i1 = s1 / STEP;
  for (let yy = gy - 1; yy <= gy + 1; yy++) for (let xx = gx - 1; xx <= gx + 1; xx++) {
    if (xx < 0 || yy < 0 || xx >= C.gw || yy >= C.gh) continue;
    for (const i of C.cells[yy * C.gw + xx]) { if (i < i0 || i > i1) continue; const dx = x - C.x[i], dy = y - C.y[i], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } }
  }
  if (best >= 0) for (const j of [best - 1, best + 1]) if (j >= i0 && j <= i1 && j < C.n) { const dx = x - C.x[j], dy = y - C.y[j], d = dx * dx + dy * dy; if (d < bd) { bd = d; best = j; } }
  return best;
}
// the overpass whose deck the upper-run position s is on, or null
function deckAt(C, s) { for (const o of C.over) if (s > o.sU0 && s < o.sU1) return o; return null; }
// the overpass the lower-run position s passes under, or null
function underAt(C, s) { for (const o of C.over) if (s > o.sL0 && s < o.sL1) return o; return null; }

// ----- crevasses and secret lanes -----
// a crevasse's uphill edge at lat: skewed, and jagged so it reads as a crack rather than a ditch
function crackEdge(c, lat) { return c.s + c.sk * lat + 6 * Math.sin(lat * 0.045 + c.s * 0.01) + 3 * Math.sin(lat * 0.13 + 1.7) + 1.2 * Math.sin(lat * 0.41); }
// could (s, lat) be between a and b down the run from the edge? Cheap (the jags are 10.2 at most), so the painter, which
// asks for every pixel, only works the edge out where it matters
function crackNear(c, s, lat, a, b) { const d = s - c.s - c.sk * lat; return d > a - 10.3 && d < b + 10.3; }
// the crevasse under (s, lat), or null; how far inside it is (for painting) goes in crackAt.d
function crackAt(C, s, lat) {
  const L = C.F.crack;
  for (let j = 0; j < L.length; j++) {
    const c = L[j];
    if (lat < c.l0 || lat > c.l1 || !crackNear(c, s, lat, 0, c.w)) continue;
    const e = crackEdge(c, lat);
    if (s > e && s < e + c.w) { crackAt.d = Math.min(s - e, e + c.w - s, lat - c.l0, c.l1 - lat); crackAt.u = (s - e) / c.w; crackAt.e = Math.min(lat - c.l0, c.l1 - lat); return c; }
  }
  return null;
}
crackAt.d = 0; crackAt.u = 0; crackAt.e = 0;
// a secret lane's middle at s: eases out from the piste edge, holds, eases back in
function secretLat(q, s) {
  const u = s - q.s0, v = q.s1 - s;
  return u < q.E ? lerp(q.lat0, q.lat, smooth(u / q.E)) : v < q.E ? lerp(q.lat1, q.lat, smooth(v / q.E)) : q.lat;
}
function secretAt(C, s, lat) {
  const L = C.F.secret;
  for (let j = 0; j < L.length; j++) { const q = L[j]; if (s > q.s0 && s < q.s1 && Math.abs(lat - secretLat(q, s)) < q.hw) return q; }
  return null;
}
// ----- braids (t<len>:<surf>@lat0,lat1): lanes of their own surface -----
// a lane's edges sway together a little, so the split reads as snow rather than a ruled line
const laneWob = (L, s) => 5 * Math.sin(s * 0.011 + L.l0 * 0.13) + 2 * Math.sin(s * 0.037 + 1.7);
// the surface (SURF_ID index) at s, lat: the run's own, unless a lane covers it
function surfAt(C, s, lat, i) {
  const L = C.F.lane;
  if (C.mbWall) { const w = wallSurf(C, s, lat); if (w >= 0) return w; } // a rampart's top (48_lantern_0_wall.js)
  for (let j = 0; j < L.length; j++) { const q = L[j]; if (s >= q.s0 && s <= q.s1) { const w = laneWob(q, s); if (lat >= q.l0 + w && lat <= q.l1 + w) return q.sf; } }
  return C.sf[i];
}
// ----- corner cuts (A): a kicker whose flight skips a stretch of the run -----
// in the air off a corner cut's kicker: the landing stretch, if this point is over it (else null)
function gapOver(C, g, x, y) {
  const q = locate(C, x, y, g.li);
  return q.s > g.ls - 220 && q.s < g.ls + g.len + 320 && Math.abs(q.lat) < C.hw[q.i] + 20 ? q : null;
}
// ----- ledges (E): the run along a shelf with a sheer drop off one side -----
// The drop's near edge, measured out from the centre line on the ledge's side: just past the piste edge,
// wandering a little, and swinging out to the far edge over the ends so the hole closes round. The far edge
// sits wd further out. Between the two is the canyon (ledgeAt); you fall if you go in.
function ledgeNear(C, q, s) {
  const hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)], E = Math.min(200, (q.s1 - q.s0) / 4), u = Math.min(s - q.s0, q.s1 - s);
  return hw + q.inset + 4 + 4 * Math.sin(s * 0.031 + q.s0) + 2.5 * Math.sin(s * 0.11 + 1.3) + (u < E ? (1 - smooth(Math.max(0, u) / E)) * q.wd : 0);
}
function ledgeFar(C, q, s) {
  const hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)];
  return hw + q.inset + 4 + q.wd + 10 * Math.sin(s * 0.017 + 2) + 4 * Math.sin(s * 0.07);
}
function ledgeAt(C, s, lat) {
  const L = C.F.ledge;
  for (let j = 0; j < L.length; j++) {
    const q = L[j];
    if (s <= q.s0 || s >= q.s1) continue;
    const d = lat * q.side;
    if (d > ledgeNear(C, q, s) && d < ledgeFar(C, q, s)) return q;
  }
  return null;
}
// ----- rock and ice: tors (T) and gorge walls (G) -----
// a tor's outline: radius at angle a (in course coordinates, a = 0 down the run), lumpy so it reads as rock
function torR(q, a) { return q.r * 0.5 * (1 + 0.16 * Math.sin(3 * a + q.s * 0.01) + 0.09 * Math.sin(5 * a + q.lat * 0.03 + 1) + 0.05 * Math.sin(9 * a)); }
// the tor whose outline (grown by pad) holds (s, lat), or null
function torAt(C, s, lat, pad) {
  const L = C.F.tor;
  for (let j = 0; j < L.length; j++) {
    const q = L[j], ds = s - q.s, dl = lat - q.lat;
    if (Math.abs(ds) > q.r + pad || Math.abs(dl) > q.r + pad) continue;
    if (Math.hypot(ds, dl) < torR(q, Math.atan2(dl, ds)) + (pad || 0)) return q;
  }
  return null;
}
// a gorge wall's foot, out from the centre line on its side: at the piste edge, wandering, swinging out at the ends
function gorgeLine(C, q, s) {
  const hw = C.hw[clamp(Math.round(s / STEP), 0, C.n - 1)], E = Math.min(260, (q.s1 - q.s0) / 4), u = Math.min(s - q.s0, q.s1 - s);
  let b = 0;
  if (q.amp) { // benches: the wall steps in sharply (a face toward the rider) then eases back out
    const P = 560, f = ((s - q.s0) / P + (q.side > 0 ? 0.5 : 0)) % 1;
    b = q.amp * (f < 0.14 ? smooth(f / 0.14) : 1 - smooth((f - 0.14) / 0.86)) * smooth(clamp(u / E, 0, 1));
  }
  return hw + q.inset - b + 5 * Math.sin(s * 0.023 + q.s0) + 2.5 * Math.sin(s * 0.09) + (u < E ? (1 - smooth(Math.max(0, u) / E)) * 90 : 0);
}
function gorgeAt(C, s, lat) {
  const L = C.F.gorge;
  for (let j = 0; j < L.length; j++) { const q = L[j]; if (s > q.s0 && s < q.s1 && lat * q.side > gorgeLine(C, q, s)) return q; }
  return null;
}

// a deep hole (canyon, pit or ledge) under (s, lat), or null: nothing stands or is painted in one
function holeAt(C, s, lat) {
  const c = C.F.crack.length ? crackAt(C, s, lat) : null;
  if (c && c.deep) return c;
  if (C.F.ledge.length && ledgeAt(C, s, lat)) return ledgeAt(C, s, lat);
  // (rock counts too: no tree grows inside a tor or a gorge wall)
  return (C.F.tor.length && torAt(C, s, lat, 4)) || (C.F.gorge.length && gorgeAt(C, s, lat)) || null;
}

// A plank bridge (the gap between two Y at the same spot) has a rope rail along each edge, low enough to ride
// straight onto: grind it across, or ride the planks between them
// Boulders framing a canyon where it runs out past the piste: a couple of snow-capped rocks on each lip, just off the
// run on both sides, so the chasm reads at the edges of the view. Real tors (solid), added once when the course is built.
function canyonRims(C) {
  const F = C.F;
  if (F.rimDone) return; F.rimDone = true;
  const hsh = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (const c of F.crack) {
    if (!c.deep) continue;
    for (const side of [-1, 1]) {
      const i = clamp(Math.round(c.s / STEP), 0, C.n - 1), hw = C.hw[i];
      for (let j = 0; j < 2; j++) {
        const sd = hsh((c.s | 0) + side * 7, 81 + j), r = 26 + 22 * sd, lat = side * (hw + 14 + r * 0.5 + j * 46 + 10 * hsh(c.s | 0, 85 + j));
        if (lat < c.l0 + r * 0.5 || lat > c.l1 - r * 0.5) continue;
        const e = crackEdge(c, lat);
        F.tor.push({ s: e - 14 - r * 0.5 - 14 * hsh(c.s | 0, 87 + j + side), r, lat, h: Math.round(r * (0.6 + 0.5 * sd)), ice: false, rim: true });
        if (j === 0 || hsh(c.s | 0, 89 + side) < 0.6) F.tor.push({ s: e + c.w + 14 + r * 0.5 + 10 * hsh(c.s | 0, 91 + j), r: r * 0.9, lat: lat + side * 8, h: Math.round(r * (0.7 + 0.4 * sd)), ice: false, rim: true });
      }
    }
  }
}
function bridgeRails(C) {
  const deep = C.F.crack.filter(c => c.deep);
  for (const a of deep) for (const b of deep) {
    if (a === b || Math.abs(a.s - b.s) > 1 || b.l0 <= a.l1 || b.l0 - a.l1 < 36) continue;
    if (deep.some(c => c !== a && c !== b && Math.abs(c.s - a.s) < 1 && c.l0 > a.l1 && c.l0 < b.l0)) continue;
    const e = crackEdge(a, (a.l1 + b.l0) / 2);
    // a room that builds its bridges in stone (deck: 'stone') gets gold balustrade rails instead of rope
    const rm = (C.F.room || []).filter(r => r.s <= a.s + 1).pop(), rd = rm && C.def.rooms && C.def.rooms[rm.name], stone = !!(rd && rd.deck === 'stone');
    // a room's bridgeItems (R token ~ lists, e.g. 'tok260,bar560') go on the edge rails of its long bridges, so a
    // long balustrade grind asks something of you (Matt's rail rule: no rail over ~2 s without an event)
    // bridgeItems { min: shortest bridge to dress, a: the left rail's list, b: the right rail's (staggered, to transfer between) }
    const bi = rd && rd.bridgeItems && a.w + 28 >= rd.bridgeItems.min ? rd.bridgeItems : null;
    for (const [l, it] of [[a.l1 + 3, bi && bi.a], [b.l0 - 3, bi && (bi.b || bi.a)]]) C.F.rail.push({ s: e - 14, len: a.w + 28, lats: [l], hs: [3, 5, 5, 3], lat: l, mat: stone ? 'gold' : 'wood', bar: true, guard: true, items: it ? railItems(it, 'bridgeItems') : null }); // guard: no rail speed-up (50_sim), so a bridge's run-in stays the speed its jump was built for
  }
}

// ----- terrain: height across and along the run (on top of the base slope) -----
// Cross-section kinds. Each sample has one, with a signed amplitude (tan of the wall angle, eased in
// and out at the ends of its section) and, for walls, how much of the half-width the wall takes.
const XK_WALL = 1, XK_PIPE = 2, XK_V = 3, XK_TILT = 4;
function bakeTerrain(C) {
  const n = C.n;
  C.xk = new Uint8Array(n); C.xa = new Float32Array(n); C.xw = new Float32Array(n); C.gz = new Float32Array(n);
  // berms first (they come from turns), then explicit sections, so a pipe can override a berm
  const secs = C.F.sec.slice().sort((p, q) => (p.k === XK_WALL && p.wf > 0.7 || p.k === XK_TILT ? 0 : 1) - (q.k === XK_WALL && q.wf > 0.7 || q.k === XK_TILT ? 0 : 1));
  // C.dk: the snow level just off the piste on each side (left at 2i, right at 2i+1). Raised snow
  // eases in and out along the run more slowly than the wall itself, starting before the section
  // and ending after it, so its ends are gentle slopes rather than ramps across an off-piste line.
  C.dk = new Float32Array(n * 2);
  for (const sc of secs) {
    const E = Math.min(140, (sc.s1 - sc.s0) / 3), A = Math.tan(sc.deg * Math.PI / 180);
    for (let i = Math.max(0, Math.ceil(sc.s0 / STEP)); i <= Math.min(n - 1, Math.floor(sc.s1 / STEP)); i++) {
      const s = i * STEP, e = smooth(clamp(Math.min(s - sc.s0, sc.s1 - s) / E, 0, 1));
      C.xk[i] = sc.k; C.xa[i] = sc.side * A * e; C.xw[i] = sc.wf || 1;
    }
    for (const sd of [-1, 1]) {
      const z = sc.k === XK_TILT ? sc.side * sd * A : sc.k === XK_WALL && sd !== sc.side ? 0 : A * (sc.wf || 1);
      if (!z) continue;
      // full height where the wall reaches it; raised snow starts X before the section (lowered
      // snow just follows the lip)
      const H = z * C.hw[clamp(Math.round((sc.s0 + sc.s1) / 2 / STEP), 0, n - 1)], ED = H > 0 ? Math.max(E, H * 7) : E, X = ED - E;
      for (let i = Math.max(0, Math.ceil((sc.s0 - X) / STEP)); i <= Math.min(n - 1, Math.floor((sc.s1 + X) / STEP)); i++) {
        const s = i * STEP, h = z * C.hw[i] * smooth(clamp((Math.min(s - sc.s0, sc.s1 - s) + X) / ED, 0, 1)), k = i * 2 + (sd > 0 ? 1 : 0);
        if (Math.abs(h) > Math.abs(C.dk[k])) C.dk[k] = h;
      }
    }
  }
  // drops: a cliff (or a convex roll-over) with the ground before it eased up by its height
  // A partial cliff bakes its ride-around ramp (Lr) into gz; dropX takes the cliff span down from that.
  // H (bridges): the ground holds at full height for H before the edge, after a lead-in R long
  for (const d of C.F.drop) {
    const R = d.R || Math.max(300, d.h * 12), H = d.H || 0, L = d.part ? d.Lr : d.L;
    for (let i = Math.max(0, Math.ceil((d.s - H - R) / STEP)); i < n; i++) {
      const s = i * STEP;
      if (s < d.s - H) C.gz[i] += d.h * smooth((s - d.s + H + R) / R);
      else if (s < d.s) C.gz[i] += d.h;
      else if (s < d.s + L) C.gz[i] += d.h * 0.5 * (1 + Math.cos(Math.PI * (s - d.s) / L));
      else break;
    }
    // the last sample still on top: ground is blended between samples, so the cliff face spans one STEP
    d.R = R; d.e = (Math.ceil(d.s / STEP) - 1) * STEP;
  }
  C.pd = C.F.drop.filter(d => d.part);
}
// a partial cliff's edge wanders down the run by 0..18 units across its span, so it reads as broken rock
// rather than a ruled line; dropE is the last sample still on top (the lip) at lat
function dropJag(d, lat) { return d.arc ? d.arc - Math.sqrt(Math.max(0, d.arc * d.arc - lat * lat)) : d.part ? 9 + 6 * Math.sin(lat * 0.07 + d.s * 0.013) + 3 * Math.sin(lat * 0.19 + 1.3) : 0; }
function dropE(d, lat) { return d.part ? (Math.ceil((d.s + dropJag(d, lat)) / STEP) - 1) * STEP : d.e; }
// how much of a partial cliff's drop applies at lat: all of it across its span, easing to none over DPB
const DPB = 20;
function dropW(d, lat) {
  const o = lat < d.l0 ? d.l0 - lat : lat > d.l1 ? lat - d.l1 : 0;
  return o <= 0 ? 1 : o >= DPB ? 0 : 1 - smooth(o / DPB);
}
// the cliff span of partial drops, below the ride-around ramp baked into gz, at fractional sample f.
// Sampled on the course grid and blended like gz, so the cliff face spans one STEP as a full drop does
function dropX(C, f, lat) {
  let z = 0;
  for (const d of C.pd) {
    const j = Math.floor(f), s0 = j * STEP;
    if (s0 + STEP < d.s || s0 > d.s + d.Lr) continue;
    const w = dropW(d, lat);
    if (!w) continue;
    const e = d.s + dropJag(d, lat);
    const at = (s) => s < d.s ? 0 : (s < e ? d.h : d.L ? d.h * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, (s - e) / d.L))) : 0) - d.h * 0.5 * (1 + Math.cos(Math.PI * Math.min(1, (s - d.s) / d.Lr)));
    z += w * lerp(at(s0), at(s0 + STEP), f - j);
  }
  return z;
}
// height across the run at sample i, lateral offset lat; also its slope d(z)/d(lat).
// Past the piste edge the lip blends over at least DKB units into the off-piste snow level C.dk.
const _xs = { z: 0, sl: 0 }, DKB = 24;
function crossAt(C, i, lat) {
  const k = C.xk[i], A = C.xa[i], hw = C.hw[i], al = Math.abs(lat), sg = lat < 0 ? -1 : 1;
  _xs.z = 0; _xs.sl = 0;
  let ze = 0; // height at the piste edge (the lip)
  if (k && A) {
    if (k === XK_TILT) { // a plane tipped about the centre line
      if (al < hw) { _xs.z = A * lat; _xs.sl = A; return _xs; }
      ze = A * hw * sg;
    } else if (k === XK_V) {
      if (al < hw) { _xs.z = A * al; _xs.sl = A * sg; return _xs; }
      ze = A * hw;
    } else { // a flat floor, then a wall curving up to a lip at the piste edge
      const ww = hw * C.xw[i], side = k === XK_PIPE ? sg : Math.sign(A), a = Math.abs(A);
      const d = lat * side - (hw - ww);
      if (d > 0 && d < ww) { _xs.z = a * d * d / ww; _xs.sl = 2 * a * d / ww * side; return _xs; }
      if (d >= ww) ze = a * ww;
    }
  }
  if (al < hw) return _xs;
  // the band widens where the two differ (near a section's ends), so it stays a gentle bank
  const dk = C.dk[i * 2 + (sg > 0 ? 1 : 0)], B = DKB + Math.abs(dk - ze) * 3, u = Math.min(1, (al - hw) / B);
  _xs.z = ze + (dk - ze) * smooth(u); _xs.sl = (dk - ze) * 6 * u * (1 - u) / B * sg;
  return _xs;
}
// the same, blended between samples along the run so the ground has no steps in it
const _xf = { z: 0, sl: 0 };
function crossF(C, f, lat) {
  const j = Math.floor(f), t = f - j;
  crossAt(C, j, lat); const z0 = _xs.z, s0 = _xs.sl;
  crossAt(C, Math.min(C.n - 1, j + 1), lat);
  _xf.z = z0 + (_xs.z - z0) * t; _xf.sl = s0 + (_xs.sl - s0) * t;
  return _xf;
}
// the lip height of a wall section at sample i on the given side (0 if there is no wall there)
function lipAt(C, i, side) {
  const k = C.xk[i], A = C.xa[i];
  if (!A || (k !== XK_PIPE && (k !== XK_WALL || Math.sign(A) !== side))) return 0;
  return Math.abs(A) * C.hw[i] * C.xw[i];
}
// terrain height (no rollers or kickers) at course position s, lat
function terrainSL(C, s, lat) {
  const f = clamp(s / STEP, 0, C.n - 1.001), j = Math.floor(f);
  return lerp(C.gz[j], C.gz[j + 1], f - j) + crossF(C, f, lat).z + (C.pd.length ? dropX(C, f, lat) : 0) + (C.mb ? moundZ(C, s, lat) : 0);
}
// ----- U spoil mounds: round heaps in the run, part of the terrain (so they draw lifted and the rider rides
// over them). Looked up through buckets of MB units along the run. The outline is lumpy (moundR) so a heap
// reads as tipped rock, not a dome; the profile is a smooth cap, steeper on its uphill face.
const MB = 256;
function bakeMounds(C) {
  C.mb = null; C.mbWall = false; C.mbPipe = false;
  if (!C.F.mound.length) return;
  C.mb = [];
  for (const q of C.F.mound) {
    if (q.wall) { wallBake(q); C.mbWall = true; }
    else if (q.pipe) C.mbPipe = true;
    else q.R = q.r / 2 + 6;
    const a = q.wall || q.pipe ? q.s - 8 : q.s - q.R, b1 = q.wall || q.pipe ? q.s1 + 8 : q.s + q.R;
    for (let b = Math.floor(a / MB); b <= Math.floor(b1 / MB); b++) (C.mb[b] || (C.mb[b] = [])).push(q);
  }
  C.mk = new Uint8Array(C.n);
  for (const q of C.F.mound) for (let i = Math.max(0, Math.floor((q.wall || q.pipe ? q.s - 8 : q.s - q.R) / STEP)); i <= Math.min(C.n - 1, Math.ceil((q.wall || q.pipe ? q.s1 + 8 : q.s + q.R) / STEP)); i++) C.mk[i] = 1;
}
// a pipe in a span (H/Q with @lat0,lat1): height at s, lat. pipeZ.u is 0 on the floor rising to 1 at a lip, 1..2 down the
// outer face (PIPE_FACE wide). A half-pipe's middle 30% is flat floor; a quarter's wall takes its whole span. Both ease
// in and out over the first and last stretch (E) so you ride in and out of their ends
// A room may taper a pipe's ends (q.ta, q.tb: over that far from its top and bottom end its span narrows to nothing,
// toward its middle, or toward the lip for a quarter): a hull's bow and stern (48_town_hulls.js)
const PIPE_FACE = 16, PIPE_LOOKS = {};
// A room may also skew one (q.sk, lat per unit of s about its middle): the span drifts across the run, a hull lying at an
// angle to the fall line
function pipeSpan(q, s) {
  const f = Math.min(1, q.ta ? (s - q.s) / q.ta : 1, q.tb ? (q.s1 - s) / q.tb : 1), k = f >= 1 ? 1 : Math.sqrt(Math.max(0, f));
  const o = q.sk ? q.sk * (s - (q.s + q.s1) / 2) : 0;
  if (q.side > 0) { _ps[0] = q.l1 - (q.l1 - q.l0) * k + o; _ps[1] = q.l1 + o; }
  else if (q.side < 0) { _ps[0] = q.l0 + o; _ps[1] = q.l0 + (q.l1 - q.l0) * k + o; }
  else { const hw = (q.l1 - q.l0) / 2 * k; _ps[0] = q.lat - hw + o; _ps[1] = q.lat + hw + o; }
  return _ps;
}
const _ps = [0, 0];
function pipeZ(q, s, lat) {
  pipeZ.u = 0;
  if (s < q.s || s > q.s1) return 0;
  const E = Math.min(90, (q.s1 - q.s) / 4), e = smooth(clamp(Math.min(s - q.s, q.s1 - s) / E, 0, 1));
  const [l0, l1] = pipeSpan(q, s);
  if (l1 - l0 < 2) return 0;
  let u;
  if (q.side) {
    const t = q.side > 0 ? (lat - l0) / (l1 - l0) : (l1 - lat) / (l1 - l0), o = q.side > 0 ? lat - l1 : l0 - lat;
    if (t <= 0) return 0;
    u = o > 0 ? 1 + o / PIPE_FACE : t;
  } else {
    const hw = (l1 - l0) / 2, d = Math.abs(lat - (l0 + l1) / 2), o = d - hw;
    u = o > 0 ? 1 + o / PIPE_FACE : Math.max(0, (d - hw * 0.3) / (hw * 0.7));
  }
  if (u >= 2) return 0;
  pipeZ.u = u;
  return e * (q.h * (u <= 1 ? u * u : 2 - u) + 0.3); // (+0.3: the floor is part of it, so it is painted as the pipe's)
}
// the lip side (-1 left, +1 right) of a span pipe crossed going from lat0 to lat1 at s, or 0 (50_sim terrainAir)
function pipeLip(C, s, lat0, lat1) {
  const L = C.mb[Math.floor(s / MB)];
  if (!L) return 0;
  for (let k = 0; k < L.length; k++) {
    const q = L[k];
    if (!q.pipe || s < q.s + 40 || s > q.s1 - 40) continue;
    const [l0, l1] = pipeSpan(q, s);
    for (const sd of q.side ? [q.side] : [-1, 1]) { const l = sd > 0 ? l1 : l0; if ((lat0 - l) * sd < 0 && (lat1 - l) * sd >= 0) return sd; }
  }
  return 0;
}
const moundR = (q, a) => q.r / 2 * (0.86 + 0.1 * Math.sin(a * 3 + q.s * 0.01) + 0.06 * Math.sin(a * 7 + q.lat * 0.1));
// height of the mounds at s, lat (0 off them); moundZ.q is the tallest one there, moundZ.u how far out (0 top, 1 foot)
// the colossus's half width along it (1 = the shoulders): feet, legs, hips, chest, neck, head
const giantW = (t) => t < 0.08 ? 0.5 + t * 3 : t < 0.36 ? 0.7 + (t - 0.08) * 0.6 : t < 0.7 ? 0.88 + Math.min(0.12, (t - 0.36) * 0.5) : t < 0.78 ? 0.38 : 0.62 * Math.sqrt(Math.max(0, 1 - ((t - 0.88) / 0.1) ** 2));
function moundZ(C, s, lat) {
  const L = C.mb[Math.floor(s / MB)];
  moundZ.q = null;
  if (!L) return 0;
  let z = 0;
  for (let k = 0; k < L.length; k++) {
    const q = L[k];
    if (q.wall) { const h = wallZ(q, s, lat); if (h > z) { z = h; moundZ.q = q; moundZ.u = wallZ.u; } continue; }
    if (q.pipe) { const h = pipeZ(q, s, lat); if (h > z) { z = h; moundZ.q = q; moundZ.u = pipeZ.u; } continue; }
    const ds = s - q.s, dl = lat - q.lat;
    if (ds > q.R || ds < -q.R || dl > q.R || dl < -q.R) continue;
    if (q.giant) { // the colossus: a long low body, rising from the feet to the chest, then the head falling away fast
      const t = (ds + q.r / 2) / q.r, hwG = q.r * 0.225 * giantW(t); // 0 at the feet, 1 at the crown
      if (t < 0 || t > 0.98 || Math.abs(dl) > hwG) continue;
      const side = Math.min(1, (hwG - Math.abs(dl)) / 7), up = t < 0.72 ? Math.min(1, t / 0.6) : t < 0.8 ? 1 : Math.max(0, 1 - (t - 0.8) / 0.07);
      const h = q.h * up * (0.35 + 0.65 * side);
      if (h > z) { z = h; moundZ.q = q; moundZ.u = t; }
      continue;
    }
    // a log deck is a squared heap (a superellipse) with a flat top and short sides; a spoil heap a lumpy dome
    const d = q.log ? Math.pow(ds ** 4 + dl ** 4, 0.25) : q.zig ? Math.pow(ds ** 6 + dl ** 6, 1 / 6) : Math.hypot(ds, dl), rr = q.log || q.zig ? q.r / 2 : moundR(q, Math.atan2(dl, ds));
    if (d >= rr) continue;
    const u = d / rr;
    // a temple mound: the grand stair up the middle of its uphill face climbs from the foot to the top (u 0.3); the
    // flanks and the back rise in 30% of its half width, steep enough to launch you off the top
    const h = q.zig ? q.h * Math.min(1, ds < 0 && Math.abs(dl) < rr * 0.32 ? (1 - u) / 0.7 : (1 - u) / 0.3)
      : q.log ? q.h * Math.min(1, (1 - u) * 4.5) : q.h * (1 - u * u) * (1 - u * u) * (ds < 0 ? 1 : 0.85 + 0.15 * (1 - u));
    if (h > z) { z = h; moundZ.q = q; moundZ.u = u; }
  }
  return z;
}
function terrainAt(C, x, y) { const q = locateAny(C, x, y); return q.i < 0 ? 0 : terrainSL(C, q.s, q.lat); }

// height of the ground (above the base slope) at a world point; also reports a kicker under it.
// tz is the terrain part alone (drops, banks, pipes), sl its slope across the run, j the sample.
const _g = { z: 0, slope: 0, kick: null, u: 0, tz: 0, sl: 0, lat: 0, j: 0 };
function groundAt(C, x, y, i, kicks) {
  _g.z = C.rz[i] || 0; _g.slope = 0; _g.kick = null; _g.u = 0;
  // roller slope along the run, used for small natural pops
  const i2 = Math.min(C.n - 1, i + 1);
  _g.slope = (C.rz[i2] - C.rz[i]) / STEP;
  // terrain: interpolate along the run from sample i, which may be a step or two behind
  const a = C.a[i], dx = x - C.x[i], dy = y - C.y[i], ca = Math.cos(a), sa = Math.sin(a);
  const f = clamp(i + (dx * ca + dy * sa) / STEP, 0, C.n - 1.001), j = Math.floor(f);
  const lat = -dx * sa + dy * ca, X = crossF(C, f, lat);
  _g.tz = lerp(C.gz[j], C.gz[j + 1], f - j) + X.z + (C.pd.length ? dropX(C, f, lat) : 0); _g.sl = X.sl; _g.lat = lat; _g.j = Math.round(f);
  if (C.mb) {
    const ms = f * STEP, mz = moundZ(C, ms, lat);
    if (mz) { _g.tz += mz; _g.slope += (moundZ(C, ms + 2, lat) - moundZ(C, ms - 2, lat)) / 4; _g.sl += (moundZ(C, ms, lat + 2) - moundZ(C, ms, lat - 2)) / 4; }
  }
  _g.z += _g.tz;
  for (const k of kicks) {
    const dx = x - k.x, dy = y - k.y;
    const u = dx * k.cs + dy * k.sn, v = -dx * k.sn + dy * k.cs;
    if (u > 0 && u < k.k.L && Math.abs(v) < k.k.W / 2) {
      const z = k.z0 + kickProfile(u, k.k);
      if (z >= _g.z) { _g.z = z; _g.slope = kickSlope(u, k.k); _g.kick = k; _g.u = u; }
    }
  }
  return _g;
}

// ----- the three courses -----
// Pacing follows the beat-strip rules: something every 2-3 s, no quiet stretch past the cap,
// big airs saved for the back half, flats bridged by rails or kickers. ~300 units/s cruising.
// a script from events [ds, tokens], placed by distance from where it starts (for rooms written as a plan)
function scriptSeq(ev) {
  let at = 0, out = '';
  for (const [d, t] of ev.slice().sort((a, b) => a[0] - b[0])) { if (d > at) out += ' s' + (d - at); at = Math.max(at, d); if (t) out += ' ' + t; }
  return out.trim();
}
// Glasswing's Glass Caves (63_cave.js, docs/courses/glass_caves.md, mock identity/glass_caves_mock.png), shared
// with the lab course #lab=ice. Three openings in the snout, three lines through the hall: the colonnade (rails
// between ice columns, left), the meltwater (fast glass, icicles drop on it, middle), the grotto (small kickers
// under the low roof, right); the skylight's big air; the arch run; out through the window on the K3
const GLASS_CAVE_ROOM = { windK: 0.08, col: '#9ec4e8', tint: 0.55, pat: 'ice', amb: '#4a5aa0', light: '#40e0f0', lightLats: [-0.97, 0.97], lightStep: 260, lightA: 0.55, clear: true,
  lanes: [{ l0: -30, l1: 34, pat: 'glass', boost: 0.06, ds1: 1500 }],
  cave: { h: 64, ah: 52, wh: 120, ds1: 3560, sky: [[1460, 2150]], arches: [2280, 2530, 2780, 3030, 3280], window: 3500,
    piers: [[-56, 52], [60, 52]], melt: [-30, 34], drips: [300, 520, 760, 980, 1240],
    lines: { at: [[-140, -84], [-24, 26], [86, 140]], end: 1420 } },
  edge: [{ m: ['serac', 'seracglow', 'serac'], d0: 10, rows: 2, gap: 20, skip: 0.2 }] };
const GLASS_CAVE_SCRIPT = scriptSeq([
  [0, 'Zcave t:pack T52@-56^64:ice T52@60^64:ice'], [30, 'G3530l^64:ice G3530r^64:ice'], // walls start behind the snout's face
  ...[150, 320, 490, 660, 830, 1000, 1170, 1340].map(d => [d, 'T15@-56^64:ice T15@58^64:ice']),
  [250, 'R260@-110:wood'], [800, 'R260@-110:wood'], [330, 'K1@110'], [720, 'K1@110'], [1100, 'K1@110'],
  [1420, 't:ice'], [1520, 'K2@0'], [2400, 'K1@-40'], [2650, 'T20@90^50:ice'], [2660, 'T20@-95^44:ice'], [2900, 'K1@40'], [3150, 'R240@0'], [3440, 'K3@0'], [3560, ''],
]);
const COURSES = [
  {
    id: 'first', name: 'First Tracks', diff: 'Beginner', tod: 'day', seed: 11, cap: 8, cruise: 270,
    blurb: 'Wide, groomed and forgiving. Learn to load a jump and land it straight.',
    // opening morning at a family resort (docs/courses/first.md): the chairlift runs beside the box line, the sun
    // climbs from low gold at the summit to clear daylight at the village. Every room has its own ground and kit
    rooms: {
      summit: { col: '#fbf8f4', tint: 0.2, pat: 'cord', amb: '#fff0e2', scatter: [{ m: ['snowdrift'], per: 3, w: 0.9 }], rows: [{ m: ['parkflag', 'parkflag2'], step: 80, lats: ['L', 'R'], d: 16, ds1: 2700 }] },
      alley: { col: '#f4f8ff', tint: 0.2, pat: 'half', amb: '#fff6ec', threshold: 'snowspruce2', scatter: [{ m: ['snowdrift', 'snowdrift', 'parkflag2'], per: 5, w: 0.9 }],
        edge: [{ m: ['snowdrift', 'snowdrift', 'woodpile', 'snowrock0'], d0: 6, rows: 1, gap: 34, skip: 0.5, jit: 24 }] },
      woods: { col: '#e4eeff', tint: 0.3, amb: '#e8eefc', threshold: 'snowspruce1', scatter: [{ m: ['snowdrift'], per: 4, w: 0.9 }], edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine'], d0: 16, rows: 2, gap: 18, skip: 0.3 }] },
      meadow: { col: '#fffaf0', tint: 0.25, pat: 'powder', amb: '#fff8ea', clear: true, threshold: 'snowpine',
        scatter: [{ m: ['snowdrift', 'snowdrift', 'snowman'], per: 9, w: 0.8 }], edge: [{ m: ['snowpine', 'snowdrift', 'snowrock1'], d0: 20, rows: 2, gap: 40, rowGap: 30, skip: 0.45, jit: 30 }],
        // a farm on the rims of the pit and the mesas: cabins, a lodge, woodpiles and spruce stands just off the run
        objs: [[2380, -190, 'snowspruce1'], [2440, -218, 'cottage_snow', 1.57], [2500, -188, 'woodpile'], [2560, -238, 'snowpine'], [2620, -198, 'snowspruce0'],
          [2430, 196, 'snowspruce1'], [2480, 222, 'snowspruce0'], [2560, 240, 'lodge', -1.57], [2640, 196, 'snowpine'], [2700, 214, 'woodpile'],
          [3100, 222, 'cottage_blue', -1.57], [3150, 192, 'snowpine'], [3120, -196, 'snowspruce1'], [3180, -216, 'snowspruce0'], [3230, -190, 'snowpine']].map(([ds, lat, m, rot]) => ({ m, ds, lat, rot: rot || 0 })) },
      logger: { col: '#eef2fa', tint: 0.25, pat: 'powder', amb: '#e4eaf6', threshold: 'woodpile', scatter: [{ m: ['snowdrift'], per: 5, w: 0.9 }], edge: [{ m: ['snowspruce0', 'snowspruce2', 'snowspruce0'], d0: 10, rows: 2, gap: 22, skip: 0.35 }, { m: ['woodpile'], d0: 22, rows: 1, gap: 90, skip: 0.3, jit: 20 }] },
      race: { col: '#f6faff', tint: 0.2, pat: 'race', amb: '#fffcf4', threshold: 'parkflag2', rows: [{ m: ['parkflag2', 'parkflag'], step: 70, lats: ['L', 'R'], d: 14 }] },
      creek: { col: '#e4f0fc', tint: 0.35, amb: '#f6faff', threshold: 'snowrock2', edge: [{ m: ['snowdrift', 'snowrock0', 'snowrock1'], d0: 6, rows: 1, gap: 30, skip: 0.45, jit: 24 }] },
      // the grown village (47_rooms.js villageGrow, spec identity/village_readable.png): streets 40-48 wide, branches
      // 24-32, pitched houses everywhere, one wobbly line of flat rideable roofs joined by plank bridges
      village: { col: '#fffaf2', tint: 0.25, pat: 'cord', clear: true, threshold: 'cottage_blue', scatter: [{ m: ['snowdrift', 'snowman'], per: 4, w: 0.9, ds1: 1700 }],
        village: { ds0: 1800, ds1: 4060, seed: 11, cores: [[220, -95], [900, 135], [1670, -40]], streets: [[-10, 48], [-175, 40], [165, 36]], roof: { ds0: 160, ds1: 1970, lat: 55 } },
        rows: [{ m: ['cottage_snow', 'cottage_blue'], step: 48, lats: ['L', 'R'], d: 22, rot: Math.PI / 2, ds0: 1600, ds1: 4200 }, { m: ['parkflag'], step: 96, lats: ['L', 'R'], d: 4, ds0: 1620, ds1: 4200 }],
        edge: [{ m: ['cottage_blue', 'lodge', 'cottage_blue', 'woodpile'], d0: 44, rows: 1, gap: 70, skip: 0.15, jit: 24 }, { m: ['snowdrift', 'snowman'], d0: 6, rows: 1, gap: 50, skip: 0.5, jit: 16 }] },
    },
    // the first 30 seconds teach one thing at a time (docs/courses/first.md "The opener"): open snow to steer on, a jump,
    // a jump to trick off, clear snow to boost on, then the groomer. The box line is a side line under the lift
    script: `Zsummit w250 g0.18 Pstand@-215:-1 Pstand@215 s250 x s150 h s100 Ptop@-235:-1 M12:1300 Plift@-140:5 s100
      g0.24 R700@-104,-96,-104^b s800 R700@-104,-96,-104 s450 K1@15 s350 R700@-96,-104^b s400 Pcarpet@85:3 s750 K1 s400 Pstairs@-96 s450 Zalley h Pcat@165:20 s450 o7 s250 K1@20 s520
      bl40:650 Pgroomer@-88:300 s450 br30:750 s250 B s150 b-12l25:600 s350 Ppipe@0:2 s450 K1 s550
      c Zwoods Ptank@-190 l18:900 w300 s100 Pchev@-30:-1 Pchev@30:1 s150 i2700@0:50 s150 Pfence@-100:3 K1@100 s450 Plog@-100 s300 B@100 s350 Pfence@-100:3 s400 K1@100 s450 B@95 s400 o8 s150 J1@-115 s150 w200 Ppipe@-86:2 Ppipe@86:2 s250 K3 s500 Pyuki@0 s500 o6 s200 Pgroomer@40:400 s300 Zmeadow l15:900 w400 s300 i680@40:28 R650@112,112,108,94,62^b s900 Pwall@0 s650 o6 s120 R560@0,0,-45,-85,-85,-85,-85^3,4,6,7,7,6,5:gold R560@0,0,45,85,85,85,85^3,4,7,9,9,7,5:gold s180 w320 s100 Y140:120@-60,60 s60 T48@-135^22 T56@140^18 s80 J1@-135 J2@140 s520 T36@-40^20 T36@70^26 s70 J1@-40 s430 w250 s300 Phoops@0
      s400 Zlogger t:pow w220 t1870:pack@-75,-45 t1870:pack@45,75 r30:800 Psign@-140 S1900@-280:38 Pfence@-60:4 s450 R260@-280^b s320 K1@-20 s500 K1@-280 Plog@20 s300 t:pack w260 K2@-20 s350 Pwrap@0:-1 s450
      c Zrace bl35:600 s100 Ppipe@0:2 s250 br35:600 s250 B s150 bl30:600 s200 Pfence@0:3 s300 K1 s550
      c Pstand@-205:-1 Pstand@205 x s150 R220@-30,30^b s450 K1 s300 Pslalom@0:5 s400 Pover@94:1 s450 Zcreek g0.3 Plift@170:4 Pliftx@0 s100 K2@0 s690 R420@-110,-100,-70,-40,-20,-20^3,10,18,18,10,4:gold s90 Pchev@-95:1 Pchev@95:-1 s120 X45@-300,-30 X45@30,300 s350 Ppipe@-30:2 s350 K1@-20 s800 K2 s800 Pfence@-30:3 s300 Pfoot@0 s200 Pdeck@0:250 D20 s300 Pcamp@-110:-1 l22:900 s200 Pdock@40:1 s300
      Zvillage g0.32 r30:900 s250 Pstation@-60 s250 K2@40 s500 w560 s300 s40 Pstilts@-175 s2400 w220 s300 V800 s200 Pstand@205 s100 Pskijump@0:-1 Plane@0:300 s1270 g0.2 x Pstand@-205:-1 s900`,
  },
  {
    id: 'glass', name: 'Glasswing Ridge', diff: 'Intermediate', tod: 'dusk', seed: 23, cap: 6,
    blurb: 'Race the sunset down an ice ridge: wallride the glass wings, drop the spillway, launch the finale.',
    // seven rooms (docs/courses/glass.md): the light walks gold to violet down the run
    rooms: {
      crest: { col: '#f6eaf0', tint: 0.5, pat: 'sastrugi', amb: '#ffe6dc', clear: true,
        // the fastest line hugs the cornice on the right; hold it too long and it goes (rule: risk)
        cornice: { side: 1, w: 26, hold: 1.1, boost: 0.1 }, scatter: [{ m: ['iceplate0', 'iceplate1', 'iceplate2', 'snowdrift'], per: 9 }],
        edge: [{ m: ['snowrock0', 'snowrock1', 'snowrock2', 'snowrock1', 'snowdrift'], d0: 24, rows: 2, gap: 26, rowGap: 22, skip: 0.45, jit: 24, sides: [-1] },
          { m: ['snowdrift', 'snowdrift', 'snowbank'], d0: 2, rows: 2, gap: 22, skip: 0.4, jit: 20, sides: [1] }],
        rows: [{ m: ['parkflag'], step: 60, lats: ['L', 'R'], d: 4, ds1: 1500 }] },
      fins: { col: '#f0e0ea', tint: 0.5, pat: 'sastrugi', wallPat: 'glass', amb: '#ffd8d4', clear: true, threshold: 'wing',
        scatter: [{ m: ['iceplate0', 'iceplate1', 'iceplate2'], per: 7, w: 0.45 }],
        edge: [{ m: ['serac', 'snowrock1', 'serac', 'snowspruce0'], d0: 40, rows: 3, gap: 14, skip: 0.35 }, { m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 4, rows: 1, gap: 30, skip: 0.5, jit: 26 }] },
      icefall: { col: '#c8dce6', tint: 0.6, pat: 'ice', amb: '#f8b8b0', clear: true, threshold: 'serac',
        scatter: [{ m: ['iceplate0', 'iceplate1', 'iceplate2', 'snowdrift'], per: 9, ds0: 4200 }],
        edge: [{ m: ['serac', 'serac', 'snowrock2'], d0: 12, rows: 3, gap: 14, rowGap: 18, skip: 0.15, ds1: 4200 },
          { m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 10, rows: 2, gap: 28, skip: 0.45, jit: 24, ds0: 4200 }, { m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 4, rows: 1, gap: 30, skip: 0.5, jit: 26 }],
        rows: [] },
      timber: { col: '#e8bca8', tint: 0.5, pat: 'cord', amb: '#f0b0b0', light: '#ffb060', lightStep: 390, lightA: 0.6, threshold: 'snowspruce2',
        edge: [{ m: ['snowspruce1', 'snowpine', 'snowspruce0'], d0: 14, rows: 2, gap: 16, skip: 0.25 }, { m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 4, rows: 1, gap: 30, skip: 0.5, jit: 26 }] },
      spill: { col: '#d8b0b8', tint: 0.5, pat: 'sastrugi', amb: '#e0a8c0', threshold: 'snowrock2', scatter: [{ m: ['iceplate0', 'iceplate1', 'iceplate2', 'snowdrift'], per: 6 }],
        edge: [{ m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 4, rows: 1, gap: 30, skip: 0.5, jit: 26 }] },
      // Glass Caves (63_cave.js): into the glacier through a torn snout, out through its window
      cave: GLASS_CAVE_ROOM,
      pipe: { col: '#a8c8e8', tint: 0.6, pat: 'glass', amb: '#c8a8d8', clear: true, threshold: 'serac',
        scatter: [{ m: ['iceplate0', 'iceplate1', 'iceplate2', 'snowdrift'], per: 10, ds1: 2200 }],
        edge: [{ m: ['serac', 'serac', 'snowrock1'], d0: 30, rows: 2, gap: 14, skip: 0.3, ds0: 1200, ds1: 3800 }, { m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 22, rows: 1, gap: 30, skip: 0.5, jit: 26 },
          { m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 10, rows: 2, gap: 28, skip: 0.45, jit: 24, ds0: 3800 }],
        rows: [{ m: ['parkflag2'], step: 140, lats: ['L', 'R'], d: 2, ds0: 2200, ds1: 3600 }] },
      wing: { col: '#c0b0e0', tint: 0.55, pat: 'powder', wallPat: 'glass', amb: '#b8a0e0', clear: true, threshold: 'wing', wingLaunch: true,
        // Wingspan (identity/play_rooms.png): glass wings stand in the run as a slalom. Each is a glass face set at an
        // angle with a blade on its outer end: ride up it on a diagonal and launch off its lip, then the next
        wingRamps: [{ ds: 1500, lat: 70 }, { ds: 1850, lat: 40 }, { ds: 2250, lat: -40 }, { ds: 2700, lat: -20 }],
        rows: [{ m: ['wing'], step: 150, lats: ['L', 'R'], d: 4, ds0: 1100, ds1: 3400 }], scatter: [{ m: ['iceplate0', 'iceplate1', 'iceplate2', 'snowdrift'], per: 8 }],
        edge: [{ m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 30, rows: 2, gap: 34, skip: 0.45, jit: 24 }, { m: ['snowdrift', 'snowdrift', 'snowrock0'], d0: 4, rows: 1, gap: 30, skip: 0.5, jit: 26 }] },
    },
    script: `Zcrest w240 g0.3 Pstand@-225:-1 Pstand@225 s300 x s50 Pwings@0:224 s190 M8:1400 Pwings@0:156 K3 s300 E700r:180 s600 Pgroomer@-40:500 s700 bl35:600 s100 R120@0^b s250 br35:600 s100 Ppipe@-20:2 s250 bl30:600 s200 K2 s500 E700l:200 s250 T44@-88^26 T24@-58^46:ice s40 T18@-40^30:ice s60 J1@-56 s350 E700r:200 s50 T50@92^22 T26@66^50:ice s40 T16@48^34:ice s70 J2@56 s540
      Zfins w280 s200 Q320l:45 s160 Pwingwall@-160:-1 s240 Q320r:45 s160 Pwingwall@160:1 s240 Q320l:45 s160 Pwingwall@-160:-1 s240 Q320r:45 s160 Pwingwall@160:1 s240 K2 s800 w260 s300 br30:650 s450 Pfin@0 s400 K2 s800
      c Zicefall t:ice g0.28 Plift@-175:3 s250 K1@-30 w200 s260 Ppylon@-60:2 s990 X50/0.2 s250 K2@-30 s800 w240 R140@0^k s450 K2@-20 s650 R140@-10^k s450 K2@10 s170 X80 s130 R1020@0,10,0,-25,-20,20,40,25,10,10^3,4,5,5,5,5,5,4,3,3:gold s170 T28@-60^56:ice s60 J1@-60 s200 T32@40^64:ice s260 T26@-20^50:ice s260 T30@70^60:ice s300 o9 s300 t:pack br30:650 s200 h s200
      c Ztimber w300 Ptrestle@0 i3200@0:60 s200 Pfence@-95:4 K1@95 s650 s600 Pflume@-104:3 K2@100 s700 R180@-90:wood s800 Pfence@-95:3 s300 Premnant@100 s550 Plean@0 s300 w260 Pfence@95:3 s250 bl30:700 s300 K3 A970:220 s100 w180 br85:110 s90 bl170:110 s90 br85:110 w260 s280 Pfence@-100:3 s100 Pramp@40:180 s180 J1@-115 s300 w320 s100 i1100@-40:28 R650@-112^b s1100 l12:900 w260 s500
      c Zspill Ptank@-200 Pstand@225 x s300 Ppower@0 g0.32 Psign@-138 S2000@-265:40 s500 R300@-265 s350 K1 s500 K2@-265 R160@-30,30,-30:wood s1050 Pweir@0:300 Psluice@0 s60 D30 w200 s400 R160@-45 s100 Ppump@45 s350 K1@-40 s800 R180@-45,-10,10,12^d s400 R160@0 s400 K1 s120 Ptram@0 s380 w260 o8 s250 Pgroomer@30:500 s750 g0.4 b30r135:420 b36r135:420 s700 r90:380 w320 s700 ${GLASS_CAVE_SCRIPT}
      w260 Zpipe g0.3 s1200
      c g0.36 K1 s700 w200 s300 H1400:30 s1400 Pwrap@0:1 s500 w260 r25:900 s100 K2@-30 s700 Q700r s150 R140@-50 s550 Zwing l20:900 s300 K3 s1000
      c w400 Pstand@250 r20:1000 s1000 Q500l:45 Q500r:45 s240 Pwingsbig@0:380 s260 K4 s260 X110 s1000 K3@20 s1000 g0.2 x Pstand@-225:-1 s900`,
  },
  {
    id: 'couloir', name: 'Neon Couloir', diff: 'Expert', tod: 'night', seed: 37, cap: 5, crack: 'rock',
    blurb: 'Steep, narrow and lit up. Ice-powder flips, a three-way split and a big-air finale.',
    // night shift above a mining town: every room has its own light, and every pool of light comes from a lamp,
    // a flood mast, a neon sign or a lit window you can see (47_rooms.js LIGHT_SRC). Room plan: docs/courses/couloir.md
    rooms: {
      // the line is read from the lamps at the berm apexes; tight walls of trees and string lights across the run every 450
      lantern: { col: '#d8d0f4', tint: 0.25, amb: '#4e5292', bermLamps: 'lamppost', lamps: [{ m: ['lamppost'], step: 700, d: 22 }], clear: true,
        edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowspruce2', 'snowpine'], d0: 2, rows: 3, gap: 10, skip: 0.15, ds0: 300, ds1: 6700 }],
        strings: { step: 450, off: 600, ds1: 6700 } },
      lift: { col: '#d0d8f4', tint: 0.25, pat: 'cord', amb: '#56629e', lamps: [{ m: ['lamppost', 'lamppost_w'], step: 380, d: 22 }] },
      // the Ore Line (original): two mine tracks come out of portals at the edges and run in to the middle, the
      // tipple track climbs to 15 and ends in the air over a spoil heap, then two tracks run back out into the rock.
      // Ride the tracks (they grind), weave the carts on the siding, or take the kickers between the lines
      mine: { col: '#b0acc8', tint: 0.3, pat: 'ore', amb: '#4a4a88', clear: true, threshold: 'spoilheap', oreTrack: true,
        lamps: [{ m: ['lamppost_s'], step: 340, d: 24, both: true, off: 120 }],
        edge: [{ m: ['spoilheap', 'spoilheap', 'snowrock1', 'woodpile', 'snowspruce1'], d0: 34, rows: 2, gap: 34, skip: 0.35, jit: 30 }],
        objs: [{ m: 'orebin', ds: 1450, lat: 190, rot: Math.PI }, { m: 'orecart', ds: 1180, lat: 112 }, { m: 'orecart', ds: 1200, lat: 112 },
          { m: 'orecart', ds: 1220, lat: 112 }, { m: 'orecart', ds: 2100, lat: -100 }, { m: 'orecart', ds: 2120, lat: -100 }, { m: 'spoilheap', ds: 900, lat: -185 }, { m: 'spoilheap', ds: 1650, lat: 175 }] },
      pipe: { col: '#d8e4ff', tint: 0.3, amb: '#5c6aa8', threshold: 'floodmast', lamps: [{ m: ['floodmast'], step: 600, d: 24, both: true, off: 200 }, { m: ['neon_c'], step: 900, d: 40, off: 500 }] },
      gully: { col: '#b8d0ec', tint: 0.4, pat: 'ice', amb: '#4e5a94', lamps: [{ m: ['beacon_r'], step: 240, d: 21 }, { m: ['beacon_t'], step: 700, d: 30, off: 400 }] },
      trident: { col: '#d8ccf4', tint: 0.3, amb: '#5a5aa2', light: ['#ff50c8', '#ffb050', '#a070ff'], lightLats: [-0.7, 0, 0.7], lightByLane: true, lightStep: 390, lightA: 0.5,
        // three lanes, three disciplines: magenta rails (left), amber big air (middle), violet bare ice, fastest (right)
        lanes: [{ l0: 108, l1: 400, pat: 'ice', boost: 0.07, ds1: 3000 }],
        lamps: [{ m: ['neon_m'], step: 520, d: 24, both: true, off: 260 }],
        // a neon gantry over each lane in its colour, three times down the split
        gantries: [300, 1300, 2300].flatMap(ds => [{ ds, l0: -184, l1: -114, c: 'm' }, { ds, l0: -36, l1: 36, c: 'a' }, { ds, l0: 114, l1: 184, c: 'v' }]) },
      mill: { botLanes: [-110, 0, 110], col: '#e0d0d8', tint: 0.25, pat: 'yard', amb: '#4c4a86', blockHouses: ['roofshed2', 'woodpile', 'roofshed', 'woodpile'], roofSheds: ['roofshed3', 'roofshed2', 'roofshed3'], roofStep: 62,
        // the log yard (identity/mill_row_crazy.png): roof line, floor line and flume line swap sides at log bridges every ~1300 u
        logs: { per: 90, w: 0.9, ds1: 5600, jib: 0.4, skip: [[1430, -110], [4298, -110], [4321, -110], [4577, 125], [4983, 37]], long: { per: 9, ang: 0.26 }, jams: { per: 14, n: 3, lats: [-62, 62], keep: [[0, 38], [-114, 28], [114, 28]] } }, // fallen logs: solid across the run, grindable down it (47_logyard.js)
        scatter: [{ m: ['woodpile'], per: 18, w: 0.95, ds1: 5600, loose: true, keep: [[0, 36], [-118, 26], [118, 26], [-60, 12], [60, 12]] }],
        edge: [{ m: ['prop_sawmill', 'prop_millbarn', 'prop_logpile', 'prop_millbarn', 'prop_millshed', 'prop_logstack'], d0: 44, rows: 1, gap: 100, skip: 0.1, jit: 14, ds0: 240, ds1: 5600 },
          { m: ['prop_logpile', 'woodpile'], d0: 6, rows: 1, gap: 70, skip: 0.3, jit: 10, ds1: 5600 }],
        lamps: [{ m: ['lamppost_s'], step: 320, d: 22, both: true }],
        // the floor line's crib decks (U...:log in the script) and, beside them, trunks crossed and stacked three high
        objs: [{ m: 'prop_logstack', ds: 1044, lat: 45, rot: 0.3 }, { m: 'prop_logstack', ds: 720, lat: -30, rot: 1.9 }, { m: 'prop_logstack', ds: 2200, lat: 50, rot: 0.6 }, { m: 'prop_logstack', ds: 3080, lat: -84, rot: 2.4 }, { m: 'prop_logstack', ds: 1864, lat: -60, rot: 1.2 }, { m: 'prop_logstack', ds: 2524, lat: -45, rot: 2.1 },
          { m: 'prop_logstack', ds: 3404, lat: 60, rot: 0.8 }, { m: 'prop_logstack', ds: 4044, lat: 40, rot: 2.6 }] },
      icefall: { col: '#a8c4ec', tint: 0.45, pat: 'ice', amb: '#48528e', crackLights: 'beacon_t', edge: [{ m: ['seracglow', 'serac', 'serac'], d0: 16, rows: 1, gap: 70, skip: 0.3, jit: 20 }],
        // spruce stands on the canyon rims beyond the bridge, so the chasm reads as cut through a forest
        objs: [[2200, -150, 'snowspruce1'], [2230, -185, 'snowspruce0'], [2190, 160, 'snowspruce0'], [2240, 196, 'snowspruce1'], [2420, -160, 'snowspruce0'], [2440, 150, 'snowspruce1'], [2460, 190, 'snowpine']].map(([ds, lat, m]) => ({ m, ds, lat })),
        lamps: [{ m: ['beacon_r'], step: 420, d: 21 }] },
      mouth: { col: '#dcd0f8', tint: 0.3, amb: '#625ea8', threshold: 'neon_m', lamps: [{ m: ['neon_m', 'neon_c', 'neon_v', 'neon_a'], step: 260, d: 24, both: true }, { m: ['floodmast'], step: 1400, d: 40, both: true, off: 900 }] },
    },
    script: `Zlantern w220 g0.34 Pstand@-210:-1 Pstand@210 s380 x s200 M9:1300 bl35:520 K1 s300 br40:520 s200 K1@30 bl40:500 s300 br35:500 K2 s350 Ppylon@-66:2 s450
      w300 s100 Pchev@-30:-1 Pchev@30:1 s150 i1500@0:40 R160@-95 K1@95 s450 o9 s250 K1@95 s830 Pfest@0 s500 w220 s252 Pburied@0:1 s120 l20:800 s250 K1@-40 s100 Proad@0:240 s300 K2 s250 J1@80 s98
      Zlift Plift@150:3 s200 R140@-30 s400 K1@-30 s300 Pliftx@0 s250 br30:600 s150 Pfence@45:3 s500 Pwires@0:-1 o9 s250 K2 s450 Pxing@0 s350
      c Pgondola@-150:4 w240 g0.26 s300 K1 s350 Pgroomer@0:600 s950
      c Zmine w300 g0.3 s100 Phead s100 R800@-125,-125,-80,-30^3,3,3,3~run120:2 R800@125,125,80,30^3,3,3,3~run105:3 s148 U64@-20^8 s152 U46@40^6 s100 U58@-45^8 U50@50^7 s148 U40@0^6 s152 U66@5^9 s148 K1@0 s200 R400@0^3,8,15,15,15 s100 U80@-62^10 s152 U56@68^8 s200 o9 s100 Pcarts s200 R700@-20,-60,-120,-125^3,3,3,3 R700@20,60,120,125^3,3,3,3 s148 U60@0^8 s152 K2@0 s148 U40@-20^5 s50 U60@-55^8 U60@55^8 s204 Zpipe w200 g0.18 s300 H1300:30 g0.32 s1300 R140@0 s450 r30:700 s250 K2@30 s800 t:ice o8 s300 o8 s300 t:pack bl30:600 s200 R200@-40,10,-40^t s400 K3 s1000
      c Zgully g0.32 G1500l^130~60 R400@80,60,20,-10,20,60,80^3,4,5,6,5,4,3:gold s200 T24@40^60 s400 Ppylon@-50:3 s300 T30@-20^44 s60 J1@-20 s240 T22@60^70 s60 J2@60 s240 Psign@124 M0 S2200@240:44 K2@-30 s800 t:ice R140@0^k R300@240^t s450 K2@20 R240@244,234:wood s1000 Pfin@-15 s400 M9:1300 t:pack s200 Pwrap@0:1 s450 br30:700 s300
      c Ztrident w380 t3000:pow@-200,-110 t3000:ice@110,200 i3000@-75:35 i3000@75:35 s200 R240@-140 K4@0 s1200 R200@-140 o9 s700 R180@-140:wood K1@0 s1000 w300 g0.4 l15:1000 w320 s100 i1100@-40:28 R650@-112^b:wood s1100 s400 w260 K1 s550
      c Zmill w340 g0.32 Pstand@220 s200 Pmill@-225:-1 s300 i780@-110:48:v s40 R640@-110^2,12,12,12,12,12,4:belt Pflume@110:14 s120 K1@0 Pshed@156 s120 Pshed@55 s120 Plog@-15 s100 Pgantry@110 U70@-20^7:log s120 K1@10 s200 R140@0:wood Pshed@156 s200 R300@-100,100^4,8,8,4:wood s364 U80^7:log s88 i780@110:48:v s40 R640@110^2,12,12,12,12,12,4:belt Pflume@-110:14 s120 K1@0 Pshed@-156 s120 Pshed@-55 s120 Plog@15 s100 Pgantry@-110 U70@20^7:log s120 Pcrane@-150:1 K1@-10 s200 R140@0:wood Pshed@-156 s200 R300@100,-100^4,8,8,4:wood s364 U80^7:log s88 i780@-110:48:v s40 R640@-110^2,12,12,12,12,12,4:belt Pflume@110:14 s120 Plog@0 Pshed@156 s120 Pshed@74 s130 Pstilts@0 s148 Pgantry@110 U70@-20^7:log s152 K2@0 Pshed@156 s300 R160@0:wood s100 Pmill@225:1 s400 w260 s300 g0.42 b40l140:240 s50 b40r160:230 s50 b40l140:240 g0.32 s300
      c Zicefall w220 g0.34 D40@-200,15 t:ice s300 o8 s300 t:pow K2 s350 Pcrane@-72:1 s450 t:ice br30:560 s300 t:pack s70 R420@-80,-80,-72,-70,-70,-70^3,10,18,18,18,6:gold s110 Pchev@-50:1 Pchev@50:-1 s120 Y90:200@-600,-30/0.3 Y90:200@30,600/0.3 s200 t:ice o9 s150 h s150 t:pow s350 t:pack bl35:560 s250 K2 s400 Picicle@0:1 s400
      c t:ice s300 Pfin@0 s350 l15:900 s300 t:pow s150 Pbridge@0:240 s350 D30 s300 t:pack br35:520 s80 b-14l25:520 s80 br35:520 s80 b-14l25:520 s80 bl35:520 s150 R200@-35,35^b s550
      c Zmouth g0.44 Pstand@-210:-1 K4 s250 X120 s500 Pcave@72:54 s500 K3@-30 s700 D80:240 s400 b-10r15:900 s100 K3 s1000 g0.22 Pstand@210 x s250 Ppad@-55:1 s550`,
  },
];
