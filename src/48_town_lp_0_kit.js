// ==== 48_town_lp_0_kit.js ====
// Lampline: a course of town pieces (48_town_0_kit.js), our own take on ideas from one reference map (an alpine
// valley ridden at blue hour). Ideas only: every layout, model, colour and name is Powderline's. Board of the reference
// against our rooms: project files refcourses/board_lampline.jpg; design doc docs/courses/lampline.md.
//
// Story: blue hour down a lamp-lit groove. Carve the trench, launch the rock gate, carve the berm valley, shoot the
// slot gorge, leap the frozen falls into a village lighting up for the night, and cut the pond to the finish.
// Motif: the lamps. Cold blue lamps stand on the trench lips at the top; the blue thins out down the gorge; at the falls
// the first warm lamps show below; the village strings warm lights across its streets; the pond is ringed with
// lanterns. The ambient deepens from blue hour to night down the run while the lamps get warmer and closer.
//
// Each room is a town piece of its own (48_town_lp_<n>_<name>.js, id lp_<name>), so #lab=town_lp_<name> rides it alone;
// the whole course is LAMPLINE (49_lab_lamp.js, #lab=lampline). Models of this course are named lp_*.
// This file: the palette, the lamps (lp_lamp blue, lp_lamp_w warm) and their light pools, the course's room order.

const LP = {
  dusk: '#7a8acc', blue: '#6e7ec0', deep: '#5c6ab0', night: '#4a5498', // ambient light down the run
  lampB: 0x7cc8ff, lampBD: 0x4a90e8, lampW: 0xffd27a, lampWD: 0xf0a850,
  post: 0x2e3448, postL: 0x485068, cap: 0xf2f6ff,
  rock: [0x4a4e66, 0x3e425a, 0x565a74], rockL: [0x6a6e8a, 0x5e627e],
  ice: [0xa8d4f0, 0x8cc0e8, 0xc4e4f8], iceD: [0x5a8ac8, 0x4a78b8],
};
// a lamp post: a slim dark post on a snow-capped stone foot, a lantern head on a short arm, its glass lit (flag 2)
function vLpLamp(glass, glassD) {
  const v = new Vox(9, 5, 30);
  v.box(0, 0, 0, 5, 5, 2, (x, y, z) => z === 1 ? LP.cap : mtPick(LP.rock, x + y * 3, 2));
  v.box(2, 2, 2, 3, 3, 25, LP.post);
  v.box(2, 1, 24, 8, 3, 25, LP.post);           // the arm
  v.box(5, 1, 18, 8, 4, 24, (x, y, z) => z === 23 ? LP.post : (x === 5 || x === 7) && y !== 2 ? LP.postL : z < 20 ? glassD : glass, 2);
  v.box(5, 1, 24, 8, 4, 25, LP.cap, 3);         // snow on the hood
  return v;
}
def('lp_lamp', { N: 16, col: 1.2 }, () => vLpLamp(LP.lampB, LP.lampBD));
def('lp_lamp_w', { N: 16, col: 1.2 }, () => vLpLamp(LP.lampW, LP.lampWD));
// a marker light set into the trench walls: a stone ring round a lit blue puck, flush with the snow
def('lp_marker', { N: 8, col: 0, shadow: false }, () => {
  const v = new Vox(5, 5, 2);
  v.box(0, 0, 0, 5, 5, 1, (x, y) => (x === 0 || x === 4) && (y === 0 || y === 4) ? LP.cap : LP.post);
  v.box(1, 1, 1, 4, 4, 2, (x, y) => x === 2 && y === 2 ? 0xe8f6ff : LP.lampB, 2);
  return v;
});
LIGHT_SRC.lp_marker = { c: '#60a8ff', dz: 2, sz: 0.4, a: 0.7 };
LIGHT_SRC.lp_lamp = { c: '#78b8ff', dz: 22, sz: 0.95, a: 0.8 };
LIGHT_SRC.lp_lamp_w = { c: '#ffbc6a', dz: 22, sz: 1, a: 0.85 };
// the rooms in the order they are ridden (each file registers its own piece)
const LP_ORDER = ['lp_groove', 'lp_gate', 'lp_berms', 'lp_slot', 'lp_falls', 'lp_village', 'lp_pond'];
