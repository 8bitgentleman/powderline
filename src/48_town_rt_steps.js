// ==== 48_town_rt_steps.js ====
// Temple Steps (Rime Temple room 2, rule 'levels'). The temple's terraces under snow, in a low midnight sun.
// The idea from the reference: the white stepped temple you ride over before the jump into the cavern. Ours:
//   Four terraces down the room. Each ends in a stair flight (a D roll-over, stone steps on it) that takes only part
//   of the width, and the flight swaps side every terrace (left, right, middle, then the grand stair across the whole
//   run). The flight is the fast way down and it carries rails: a gold handrail inside each cheek wall, curling in
//   toward the middle at the foot so it never throws you off the run, and on the middle flight a down-rail.
//   The rest of the width is the ride-around: the snow ramp that eases down the same step over 300 units, slower,
//   past stone lanterns you weave.
//   On the terraces between: an octagon inlay in the paving with a curved gold rail round it, lantern slaloms, a
//   toppled column to grind, a kicker and a wind lip off a snowed-in stump.
// Models (tn_rt_steps_*): step<w> (a stone step w wide), land<w> (the paved landing at a flight's top). Shared ones
// (tn_rt_pillar*, stump*, lantern, cheek, fallen*) are in 48_town_rt_0.js.

const RTS_LEN = 5600, RTS_W = 320;
// the terraces: [ds of the lip, lat0, lat1 of the flight, h, roll length, flight kind]
const RTS_T = [
  [1250, -152, -12, 24, 64, 'side'],
  [2550, 12, 152, 26, 72, 'side'],
  [3850, -72, 72, 26, 64, 'mid'],
  [5150, -200, 200, 30, 80, 'grand'],
];
function rtsStepModels(w) {
  const h = Math.round(w), st = 'tn_rt_steps_step' + h, la = 'tn_rt_steps_land' + h;
  if (!MODEL_DEFS[st]) { def(st, { N: 32, outline: 'soft', shadow: false }, () => vRtStep(h, h % 7)); def(la, { N: 32, outline: 'soft', shadow: false }, () => vRtLanding(h)); }
  return [st, la];
}
function rtsBuild() {
  const hw = RTS_W / 2, objs = [], put = (m, ds, lat, rot, o) => objs.push(Object.assign({ m, ds, lat, rot: rot || 0 }, o));
  const NC = OB_NOCOL, rnd = mulberry32(211);
  const ev = [[0, `w${RTS_W} g0.3 t:pack`]];
  // ---- the flights ----
  for (const [d, a, b, h, L, kind] of RTS_T) {
    const span = kind === 'grand' ? [-hw + 4, hw - 4] : [a, b], w = span[1] - span[0], halves = Math.ceil(w / 80), hwid = w / halves;
    ev.push([d, kind === 'grand' ? `D${h}:${L}` : `D${h}:${L}@${a},${b}`]);
    const [st, la] = rtsStepModels(hwid);
    for (let k = 0; k < halves; k++) {
      const lat = span[0] + hwid * (k + 0.5);
      put(la, d - 14, lat, 0, { fl: NC, low: true });
      for (let i = 0; i < Math.round(L / 8); i++) put(st, d + 4 + i * 8, lat, 0, { fl: NC, low: true });
    }
    if (kind === 'grand') {
      // the grand stair: cheek blocks part it into three flights, a handrail at each inner lane edge, a lantern on
      // each cheek's top, the middle down-rail
      for (const cl of [-56, 56]) for (let dd = -16; dd < L + 8; dd += 8) put('tn_rt_cheek', d + dd + 4, cl, 0);
      for (const cl of [-56, 56]) put('tn_rt_lantern', d - 26, cl);
      ev.push([d - 34, `R${L + 70}@-44,-44,-42,-36,-28^3,8,8,8,7,5:gold`], [d - 34, `R${L + 70}@44,44,42,36,28^3,8,8,8,7,5:gold`]);
      ev.push([d - 6, `R${L + 40}@0,0,0,0^10,10,9,7`]);
      continue;
    }
    // cheek walls each side of the flight (solid), lanterns on the top corners
    for (const cl of [span[0] - 3, span[1] + 3]) {
      if (Math.abs(cl) > hw - 4) continue;
      for (let dd = -24; dd < L + 8; dd += 8) put('tn_rt_cheek', d + dd + 4, cl, 0);
      put('tn_rt_lantern', d - 34, cl + Math.sign(cl) * 6);
    }
    // handrails inside the cheeks: on at the landing, 8 over the steps, curling in toward the run's middle at the foot
    const inA = span[0] + 12, inB = span[1] - 12, mid = (span[0] + span[1]) / 2, curl = (l, f) => Math.round(l + (mid - l) * f);
    if (Math.abs(span[0]) < hw - 4) ev.push([d - 34, `R${L + 90}@${inA},${inA},${inA},${inA},${curl(inA, 0.15)},${curl(inA, 0.4)}^3,8,8,8,7,5:gold`]);
    if (Math.abs(span[1]) < hw - 4) ev.push([d - 34, `R${L + 90}@${inB},${inB},${inB},${inB},${curl(inB, 0.15)},${curl(inB, 0.4)}^3,8,8,8,7,5:gold`]);
    if (kind === 'mid') ev.push([d - 6, `R${L + 30}@0,0,0,0^10,10,9,7`]);
    // the ride-around side: lanterns in a slalom down the ramp
    const ra = kind === 'mid' ? null : span[0] < 0 ? [span[1] + 24, hw - 18] : [-hw + 18, span[0] - 24];
    if (ra) for (let k = 0; k < 4; k++) { const l = lerp(ra[0], ra[1], (k & 1) ? 0.72 : 0.28); put('tn_rt_lantern', d + 40 + k * 70, l); }
    else for (let k = 0; k < 3; k++) for (const sd of [-1, 1]) put('tn_rt_lantern', d + 40 + k * 80, sd * (k & 1 ? 120 : 96));
  }
  // a gateway of columns and lintels across the run before every flight but the grand one: thread the gaps
  rtGateway(put, 1100, [-174, -80, -10, 60, 174]);
  rtGateway(put, 2400, [-174, -60, 10, 80, 174]);
  rtGateway(put, 3560, [-174, -85, 85, 174]);
  rtGateway(put, 4860, [-174, -76, 76, 174], 'tn_rt_pillar1');
  // ---- the terraces between ----
  // terrace 1 (0..1250): the doorway, two tall columns; lanterns in pairs; an octagon inlay with a gold rail round it;
  // a toppled column to grind on the right; a kicker
  for (const sd of [-1, 1]) put('tn_rt_pillar1', 60, sd * (hw - 14));
  for (const d of [240, 420]) for (const sd of [-1, 1]) put('tn_rt_lantern', d, sd * 70);
  ev.push([560, 'R240@-30,-74,-92,-74,-30^b:gold']); // round the inlay at 680, -60
  rtFallenJib(put, ev, 430, 96, 3, 0);
  ev.push([860, 'K1@25']);
  // terrace 2 (1330..2550): a lantern slalom, a stump with a wind lip in its lee, a kicker, a long toppled column
  for (const [d, l] of [[1500, -60], [1600, 30], [1700, -30], [1800, 60]]) put('tn_rt_lantern', d, l);
  put('tn_rt_stump0', 1950, -96); ev.push([1975, 'J1@-80']);
  ev.push([1640, 'K2@-110']);
  rtFallenJib(put, ev, 2150, 90, 4, 1);
  // terrace 3 (2630..3850): the octagon court: a big inlay ringed by four columns, the gold ring rail round its right
  for (const [dl, ll] of [[-80, -70], [-80, 70], [80, -70], [80, 70]]) put('tn_rt_pillar2', 3100 + dl, ll * 1.3);
  ev.push([2960, 'R280@36,92,110,92,36^b:gold'], [2800, 'K1@-60']);
  rtFallenJib(put, ev, 3300, -100, 3, 0);
  put('tn_rt_stump1', 3420, 110); ev.push([3445, 'J2@96']);
  // terrace 4 (3930..5150): the broken colonnade, columns in two rows; the lanes between them lead to the grand stair
  for (let d = 4050; d < 5050; d += 72) for (const l of [-104, 104]) put((d / 72 | 0) % 3 === 0 ? 'tn_rt_stump' + ((d / 72 | 0) & 1) : 'tn_rt_pillar0', d, l);
  // a shrine on the colonnade's axis: ride up its stair and off its top, or round it either side
  ev.push([4360, 'U150@0^20:zig']);
  rtFallenJib(put, ev, 4600, -40, 2, 1); rtFallenJib(put, ev, 4640, 40, 2, 0);
  // ---- the edges: a balustrade along both sides with a column every 96, rubble and snowed-in blocks beyond ----
  for (const sd of [-1, 1]) {
    for (let d = 0; d < RTS_LEN + 120; d += 16) put('tn_rt_balust', d, sd * (hw + 6), Math.PI / 2, { fl: NC });
    for (let d = 48; d < RTS_LEN + 120; d += 96) put('tn_rt_pillar' + ((d / 96 | 0) % 3), d, sd * (hw + 14));
    for (let d = 20; d < RTS_LEN + 200; d += 40 + rnd() * 30) {
      const q = rnd(), l = sd * (hw + 40 + rnd() * 120);
      put(q < 0.3 ? 'tn_rt_stump' + ((rnd() * 2) | 0) : q < 0.5 ? 'tn_rt_lantern' : q < 0.8 ? 'snowrock' + ((rnd() * 3) | 0) : 'tn_rt_cheek', d, l, rnd() * TAU);
    }
  }
  // the inlays: octagons of bronze and verdigris set in the paving (painted), with their rails round them
  const INL = [[680, -60, 36], [3100, 0, 56]];
  const paint = (ds, lat, cs) => {
    for (const [d, l, r] of INL) {
      const dx = Math.abs(ds - d), dy = Math.abs(lat - l), oct = Math.max(dx, dy, (dx + dy) / 1.42);
      if (oct < r) {
        const ring = oct > r - 5, ring2 = oct > r * 0.45 && oct < r * 0.45 + 3, snowy = hashf(Math.floor(ds / 3), Math.floor(lat / 3), 52) < 0.3;
        if (snowy && !ring) return;
        const c = ring || ring2 ? RT.bronze[(oct | 0) % 3] : RT.verd[((ds / 6 | 0) + (lat / 6 | 0)) % 3];
        cs[0] = (c >> 16) & 255; cs[1] = (c >> 8) & 255; cs[2] = c & 255; return;
      }
    }
    // the paving shows through the snow only where the wind swept it: patches, flags 24 square with dark joints
    const qd = Math.floor(ds / 3) * 3, ql = Math.floor(lat / 3) * 3, n = vnoise(qd * 0.01, ql * 0.018, 51) + (hashf(qd, ql, 54) - 0.5) * 0.06; // ragged 3 u cells
    if (n < RT_PAL.pave) return;
    const gi = Math.floor(ds / 24), gj = Math.floor((lat + 600) / 24), c = rtPick(RT.stone, gi * 7 + gj, 53), k = n > RT_PAL.pave + 0.06 ? 0.85 : 0.4;
    if (((ds % 24) + 24) % 24 < 1.2 || ((lat + 600) % 24) < 1.2) { cs[0] -= 70 * k; cs[1] -= 70 * k; cs[2] -= 60 * k; return; }
    cs[0] += (((c >> 16) & 255) - cs[0]) * k; cs[1] += (((c >> 8) & 255) - cs[1]) * k; cs[2] += ((c & 255) - cs[2]) * k;
  };
  return { ev, room: rtLook({ col: '#fffaf4', tint: 0.2, pat: 'powder', offTint: 0.25, amb: '#fff0e2', clear: true, objs, paint, botSolids: rtBotSolids(objs, hw) }) };
}
townPiece({
  id: 'rt_steps', name: 'Temple Steps', rule: 'levels', len: RTS_LEN, w: RTS_W, tod: 'day',
  what: 'Four snowed-in temple terraces. Each ends in a stair flight on one side (rails down it, the fast way); the rest of the width eases down the same step around stone lanterns. The flight swaps side each terrace, then a grand stair across the whole run.',
  build: rtsBuild,
});
