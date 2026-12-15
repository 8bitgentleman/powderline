// ==== 48_hoodoo_9_course.js ====
// The Hoodoo course: every Hoodoo room (48_hoodoo_<n>_<id>.js) in file order, one after the other. Added to COURSES in
// 49_lab.js after Pocket Peak. Medal times are ridden at build time like the others (tools/pars.js).
const HOODOO_COURSE = (() => {
  const rooms = {};
  const script = hoodooScript(HOODOO_ORDER, rooms);
  return { id: 'hoodoo', name: 'Hoodoo', diff: 'Advanced', tod: 'day', seed: 97, cap: 8, rooms, script: script + ' s300',
    blurb: 'High noon in red-rock country: drop a sandstone cliff band, braid the glades, race the frozen creek, launch the turquoise slot.' };
})();
