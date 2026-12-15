// ==== 48_lantern_9_course.js ====
// Lantern Rampart, the course: its rooms (48_lantern_<n>_*.js) in order, top to bottom. Lab only for now:
// #lab=lantern rides it, #lab=lr_<id> one room alone (49_lab.js).
const LR_ORDER = ['chasm', 'rampart', 'hall', 'yards', 'rings', 'fair'];
function lanternCourse() {
  return lrCourse(LR_ORDER.filter(id => LR[id]), { id: 'lantern', name: 'Lantern Rampart', diff: 'Expert', tod: 'night', seed: 88,
    blurb: 'Festival night: ride the old wall over the peaks, through its gatehouse, down to the lantern fair on the frozen lake.' });
}
