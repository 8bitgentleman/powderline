// ==== 48_lantern_9_course.js ====
// Lantern Rampart, the course: its rooms (48_lantern_<n>_*.js) in order, top to bottom. On the course list (seventh,
// after Lampline; 49_lab.js); #lab=lantern finds it there, #lab=lr_<id> rides one room alone.
const LR_ORDER = ['chasm', 'rampart', 'hall', 'yards', 'rings', 'fair'];
function lanternCourse() {
  return lrCourse(LR_ORDER.filter(id => LR[id]), { id: 'lantern', name: 'Lantern Rampart', diff: 'Expert', tod: 'night', seed: 88,
    blurb: 'Festival night: ride the old wall over the peaks, through its gatehouse, down to the lantern fair on the frozen lake.' });
}
