// ==== 48_town_0_kit.js ====
// Town set pieces: rooms built from ideas Matt picked out of two top-down maps of snow-racing levels (an ice coast
// and a winter capital). Ideas only: every layout, model and name is Powderline's own (board: project files
// city/ideas_from_maps.png). Each set piece is one reusable room in a file of its own (48_town_<id>.js) that registers
// itself here, so a lab course can ride it alone (#lab=town_<id>) or all of them in a row (#lab=town), and a course or
// the course generator can lay it down like Pocket Peak's plaza (48_mountain_plaza.js plazaBeats).
//
// A piece: townPiece({ id, name, rule, what, len, w, tod, build })
//   id      short lowercase name: the room's Z name, the lab key town_<id>, and the prefix of its models (tn_<id>_*)
//   rule    its play rule from docs/course_method.md (route, surface, jib, architecture, levels, mover, commit...)
//   what    one or two sentences: what the player does differently in it
//   len     its length along the run (ds 0..len); w the piste width it enters and leaves at (default 260)
//   tod     the time of day its lab course uses (default 'day'); rooms carry their own amb and light anyway
//   build() -> { room, ev }: room is a def.rooms entry (47_rooms.js: col, tint, pat, clear, edge, rows, objs, light...),
//           ev a list of [ds, 'tokens'] (40_course.js) laid with scriptSeq. Don't put the Z token in ev, the kit adds it.
const TOWN = {};
function townPiece(p) { if (TOWN[p.id]) throw new Error('town piece ' + p.id + ' twice'); TOWN[p.id] = p; }
// the shared palette, on top of MT (48_mountain_models.js, built later in file order: use it only inside builders)
const TN = {
  brick: [0x9a4a3a, 0x8a3f32, 0xa85646], stone: [0xb9b3c4, 0xa8a2b6, 0xc8c2d2], concrete: [0x8d8a98, 0x7f7c8c, 0x9a97a6],
  steel: [0x4a5466, 0x3e4858, 0x56627a], rust: [0xa85a32, 0x96502c, 0xb8683c], sea: 0x2a5a78, seaD: 0x1c3e58,
  ice: 0xbfe6f2, iceD: 0x8cc8e0, ink: 0x2a2436, lemon: 0xffd84a, tang: 0xff8a3c, cyan: 0x3cc4cc, rose: 0xe8507a,
  violet: 0x7a5ad8, snow: 0xf7faff, snowB: 0xdde8f6, glow: 0xffd27a,
};
// the snow between pieces in a lab run
const TOWN_LINK = { title: 'Opening Stretch', col: '#eef2fa', tint: 0.3, pat: 'cord', edge: [{ m: ['snowspruce0', 'snowspruce1', 'snowpine', 'snowrock1'], d0: 14, rows: 3, gap: 22, skip: 0.25 }], clear: true };
// solids a room places itself (objs) that bots must steer round: [s, lat, r] in course s. Seeds C.F.botSolid the way
// 51_bots.js does when it is still empty, so props elsewhere on the course keep theirs (48_town_hulls.js has the long form)
function tnBotSolids(C, list) {
  if (!C.F.botSolid) {
    C.F.botSolid = [];
    for (const p of C.F.prop) { const P = PROPS[p.kind]; if (P.botSolids) for (const q of P.botSolids(p.o)) C.F.botSolid.push({ s: p.s + q.ds, lat: p.lat + q.dl, r: q.r }); }
    // room.botSolids too, which 51_bots.js reads only when it seeds the list itself (48_town_gorge/crane list theirs there)
    for (const z of C.F.room || []) { const d = C.def.rooms && C.def.rooms[z.name]; for (const q of (d && d.botSolids) || []) C.F.botSolid.push({ s: z.s + q.ds, lat: q.lat, r: q.r, ride: q.ride, near: q.near, back: q.back }); }
    for (const isl of C.F.island) if (isl.stand) { const m = (isl.s0 + isl.s1) / 2; C.F.botSolid.push({ s: m, lat: isl.lat, r: isl.hw * 1.2 }, { s: m - 50, lat: isl.lat, r: isl.hw }, { s: m + 50, lat: isl.lat, r: isl.hw }); }
  }
  for (const [s, lat, r] of list) C.F.botSolid.push({ s, lat, r });
}
// the solid objs of a room inside the run (|lat| < hw(ds) + pad), as tnBotSolids takes them: radius from the model's col
function tnObjSolids(objs, s0, hw, pad = 6, test = null) {
  const out = [];
  for (const q of objs) {
    const d = MODEL_DEFS[q.m]; if (!d || !d.col || q.low || (q.fl & OB_NOCOL) || (test && !test(q))) continue;
    const r = typeof d.col === 'number' ? d.col : Math.max(d.col[0], d.col[1]) * 0.7;
    if (Math.abs(q.lat) - r < (typeof hw === 'function' ? hw(q.ds) : hw) + pad) out.push([s0 + q.ds, q.lat, r]);
  }
  return out;
}
// pieces in a row, each in its own room with a checkpoint at its door and a short link after it.
// opt: lead (snow before the first piece, default 700; or the lead's own script), link (snow between pieces, default 700; the next piece's width
// eases in over its last 240), first (true: no checkpoint at the first piece's door, as a course's opening room),
// links (per gap k, the script of the link after piece k in place of its plain snow; the 300 to the next door follows),
// sway ({ id: 'M<deg>:<wavelength>' }: a meander laid over that piece from its door, straightened again (M0) at its end,
// for open pieces whose set piece rides the same on a winding run; the M token eases in and out over ~600)
function townCourse(ids, def, opt = {}) {
  const lead = opt.lead != null ? opt.lead : 700, link = opt.link != null ? opt.link : 700;
  const rooms = { link: TOWN_LINK }, parts = [`Zlink w${(TOWN[ids[0]] && TOWN[ids[0]].w) || 260} g0.3 ` + (typeof lead === 'string' ? lead : `s${lead}`)];
  ids.forEach((id, k) => {
    const p = TOWN[id], b = p.build(), w = p.w || 260;
    rooms[id] = b.room; b.room.title = p.name;
    const sw = opt.sway && opt.sway[id];
    parts.push(`w${w} s${Math.min(300, link)} ${k || !opt.first ? 'c ' : ''}Z${id} ` + (sw ? sw + ' ' : '') + scriptSeq([...b.ev, [p.len, '']]) + (sw ? ' M0' : ''));
    if (k < ids.length - 1) parts.push(`Zlink w260 ` + (opt.links && opt.links[k] != null ? opt.links[k] : `s${Math.max(0, link - 300)}`));
  });
  return Object.assign({ diff: 'Test', tod: 'day', seed: 71, cap: 8, rooms, script: parts.join(' ') + ' Zlink w260 s700' }, def);
}
