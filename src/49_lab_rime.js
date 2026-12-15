// ==== 49_lab_rime.js ====
// Rime Temple (lab only: #lab=rime): the Antarctica-inspired course, its eight rooms (48_town_rt_*.js) in a row with a
// checkpoint at each door and no links between them. Midnight sun outside, dark cavern and lab inside. The board:
// project files refcourses/board_rime_temple.jpg; the design: docs/courses/rime.md. Not on the course list until Matt
// says so.
const RIME_ROOMS = ['rt_shelf', 'rt_steps', 'rt_hall', 'rt_drop', 'rt_cave', 'rt_sump', 'rt_lab', 'rt_run'];
function rimeCourse() {
  const rooms = {}, parts = [];
  for (const id of RIME_ROOMS) {
    const p = TOWN[id], b = p.build();
    rooms[id] = b.room;
    parts.push(`w${p.w || 260} s120 ${parts.length ? 'c ' : ''}Z${id} ` + scriptSeq([...b.ev, [p.len, '']]));
  }
  return { id: 'lab_rime', name: 'Rime Temple', diff: 'Expert', tod: 'day', seed: 83, cap: 8, rooms,
    blurb: 'Midnight sun over a temple in the ice: its steps and pillar hall, the drop into the dig, the causeway over the dark, the broken sump, the dead lab, out down the runway.',
    script: parts.join(' ') + ' w300 s600' };
}
LAB.rime = rimeCourse();
if (typeof location !== 'undefined' && /lab=rime\b/.test(location.hash || '')) COURSES.push(LAB.rime);
