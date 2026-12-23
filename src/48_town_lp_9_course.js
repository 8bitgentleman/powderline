// ==== 48_town_lp_9_course.js ====
// Lampline (48_town_lp_*.js): the seven rooms in a row as one course, joined without links, a checkpoint at each
// room's door after the first. The sixth course (Matt, 2026-12-15): added to COURSES in 49_lab.js after Hoodoo, and
// still found as #lab=lampline. Medal times are ridden at build time like the others (tools/pars.js).
const LAMPLINE = (() => {
  const rooms = {}, parts = [];
  LP_ORDER.forEach((id, k) => {
    const p = TOWN[id], b = p.build();
    rooms[id] = b.room; b.room.title = p.name;
    parts.push((k ? 'c ' : '') + 'Z' + id + ' ' + scriptSeq([...b.ev, [p.len, '']]));
  });
  return { id: 'lampline', name: 'Lampline', diff: 'Intermediate', tod: 'night', seed: 41, cap: 8, rooms,
    nudge: [[35648, 33, -26], [35713, 18, -26]], // two houses in the street under the roof line's last kick
    blurb: 'Blue hour down a lamp-lit groove: carve the trench, shoot the slot gorge, leap the frozen falls into a village lighting up for the night.',
    script: parts.join(' ') };
})();
