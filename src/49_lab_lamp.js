// ==== 49_lab_lamp.js ====
// Lampline (48_town_lp_*.js): the seven rooms in a row as one course, joined without links, a checkpoint at each
// room's door after the first. Lab only for now (#lab=lampline): it joins COURSES when Matt says so.
const LAMPLINE = (() => {
  const rooms = {}, parts = [];
  LP_ORDER.forEach((id, k) => {
    const p = TOWN[id], b = p.build();
    rooms[id] = b.room;
    parts.push((k ? 'c ' : '') + 'Z' + id + ' ' + scriptSeq([...b.ev, [p.len, '']]));
  });
  return { id: 'lab_lampline', name: 'Lampline', diff: 'Intermediate', tod: 'night', seed: 41, cap: 8, rooms,
    blurb: 'Blue hour down a lamp-lit groove: carve the trench, shoot the slot gorge, leap the frozen falls into a village lighting up for the night.',
    script: parts.join(' ') };
})();
LAB.lampline = LAMPLINE;
if (typeof location !== 'undefined' && /lab=lampline\b/.test(location.hash || '')) COURSES.push(LAMPLINE);
