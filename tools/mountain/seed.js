// The images are a jumping-off point: everything is rebuilt as Powderline voxel models, not traced.
// First guesses for the mountain board (tools/mountain/board.html): every lane, area, object and open question,
// read by eye off the four reference images. `node tools/mountain/seed.js` writes docs/courses/mountain/board.json
// and refuses to overwrite one that exists (Matt's corrections live there); --force starts over.
// Coordinates below are pixels in each image; the board stores them in stitched-board pixels.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../docs/courses/mountain/board.json');

// Stacked top to bottom: start (3), plaza (2), canyon run (1), finish (4). The empty bands are the joins to invent.
const panels = [
  { id: 3, name: 'Start', x: 0, y: 0, w: 864, h: 1152 },
  { id: 2, name: 'Plaza', x: 16, y: 1152, w: 832, h: 1248 },
  { id: 1, name: 'Canyon run', x: 16, y: 2640, w: 832, h: 1248 },
  { id: 4, name: 'Finish', x: 0, y: 4128, w: 864, h: 1152 },
];
const at = (p, x, y) => { const o = panels.find(q => q.id === p); return [x + o.x, y + o.y]; };
const items = []; let n = 0;
const add = (it) => items.push({ id: it.type[0] + (++n), status: 'guess', note: '', ...it });

// ---------- lanes: [panel, x, y] points, in riding order (downhill is down the board) ----------
const lane = (name, color, pts, note) => add({ type: 'lane', name, color, pts: pts.map(p => at(...p)), note: note || '' });
lane('Main line', '#ff4d6d', [[3,424,255],[3,424,380],[3,500,440],[3,545,510],[3,530,580],[3,460,625],[3,370,690],[3,230,715],[3,150,770],[3,160,850],[3,250,920],[3,370,990],[3,420,1060],[3,425,1152],
  [2,412,120],[2,412,500],[2,400,800],[2,310,900],[2,305,1060],[2,310,1248],[1,400,-60],[1,440,60],[1,370,170],[1,270,250],[1,245,340],[1,300,420],[1,430,480],[1,550,560],[1,570,640],[1,480,720],[1,390,800],[1,360,900],[1,390,1050],[1,400,1248],
  [4,480,-100],[4,470,0],[4,400,60],[4,340,120],[4,400,180],[4,500,230],[4,500,290],[4,400,350],[4,420,420],[4,560,480],[4,520,580],[4,460,700],[4,430,940],[4,430,1140]]);
lane('Start, left lane', '#ff9f1c', [[3,345,255],[3,315,340],[3,230,430],[3,165,490],[3,150,560],[3,185,585],[3,215,690]], 'Seems to stop at the cliff under the left ice wall. Drawn as a drop to the shelf below.');
lane('Start, right lane', '#2ec4b6', [[3,505,255],[3,560,350],[3,650,440],[3,725,540],[3,705,630],[3,625,710],[3,570,800],[3,490,860],[3,425,930],[3,410,1010]]);
lane('Ice bowl loop', '#ff9f1c', [[2,430,330],[2,570,420],[2,670,500],[2,690,570],[2,640,660],[2,540,740],[2,440,810]]);
lane('Coaster rail line', '#c77dff', [[2,330,400],[2,200,480],[2,190,600],[2,192,780],[2,192,960],[2,192,1110],[2,280,1200]]);
lane('Right bridge', '#2ec4b6', [[2,410,790],[2,530,880],[2,560,1010],[2,590,1120],[2,560,1248],[1,520,-90],[1,490,60]]);
lane('Purple trestle loop', '#c77dff', [[1,440,110],[1,490,205],[1,560,245],[1,590,290],[1,550,335],[1,490,345],[1,430,320],[1,380,290],[1,300,330]], 'A U-turn over the pit. Read as a side route off the main line.');
lane('Village trestle', '#ff9f1c', [[1,110,600],[1,160,620],[1,380,620],[1,435,645],[1,500,690]], 'Where riders would get on is unclear.');

// ---------- areas: level = rough height, 0 is the finish, 12 the summit ----------
const area = (name, kind, level, p, pts, note) => add({ type: 'area', name, kind, level, pts: pts.map(q => at(p, ...q)), note: note || '' });
area('Summit plateau', 'ground', 12, 3, [[170,220],[320,180],[330,110],[480,100],[600,80],[690,110],[640,180],[640,250],[560,270],[520,250],[330,250],[250,275],[165,260]]);
area('Left shelf', 'ground', 9, 3, [[0,400],[250,330],[340,390],[300,460],[210,510],[230,560],[270,600],[180,620],[100,580],[60,500],[0,480]]);
area('Spectator island', 'ground', 9, 3, [[330,520],[400,480],[460,480],[480,540],[440,600],[350,570]]);
area('Right shelf', 'ground', 9, 3, [[600,370],[790,430],[800,680],[780,745],[600,720],[560,680],[600,620],[600,470]]);
area('Lower left shelf', 'ground', 7, 3, [[60,720],[210,650],[340,690],[350,740],[250,790],[250,840],[330,900],[430,930],[440,960],[200,940],[50,920],[50,800]]);
area('Gorge', 'gorge', 3, 3, [[240,520],[370,475],[330,520],[350,570],[430,600],[480,640],[560,640],[600,700],[620,900],[560,920],[440,880],[300,850],[250,790],[370,720],[380,620],[280,600]]);
area('Waterfall and river', 'water', 3, 3, [[570,590],[600,600],[570,660],[555,830],[590,900],[560,930],[430,850],[410,790],[500,820],[515,680]]);
area('Bottom of the start', 'ground', 6, 3, [[300,940],[440,940],[560,1010],[598,1152],[246,1152]]);
area('Plaza', 'ground', 5, 2, [[0,290],[590,290],[700,600],[680,880],[500,920],[300,930],[0,940]]);
area('Chasm', 'gorge', 2, 2, [[0,950],[260,925],[450,920],[620,895],[832,890],[832,970],[620,1010],[500,1045],[350,1060],[130,1070],[0,1085]]);
area('Far side of the chasm', 'ground', 5, 2, [[0,1090],[350,1062],[610,1025],[740,1010],[690,1248],[100,1248]]);
area('Upper canyon run', 'ground', 4, 1, [[290,0],[560,0],[560,130],[420,260],[340,340],[480,420],[640,560],[600,640],[400,520],[230,440],[180,320],[290,180]]);
area('Pit under the trestle', 'gorge', 2, 1, [[375,330],[440,290],[560,260],[600,300],[610,400],[440,400],[385,370]]);
area('Village shelf', 'ground', 4, 1, [[0,460],[150,470],[215,570],[180,610],[0,640]]);
area('Left gorge', 'gorge', 1, 1, [[200,580],[230,500],[400,540],[465,580],[430,630],[200,740],[180,800],[0,815],[0,670],[160,640]]);
area('Jump field', 'ground', 3, 1, [[300,680],[600,660],[520,800],[570,1000],[590,1248],[230,1248],[160,950],[220,780]]);
area('Village slope', 'ground', 2, 4, [[280,90],[560,60],[640,300],[740,430],[660,560],[590,700],[250,700],[240,400]]);
area('Finish arena', 'ground', 0, 4, [[180,740],[690,740],[700,1152],[100,1152]]);

// ---------- objects: [name, model, x0, y0, x1, y1, does, engine] ----------
// does: ride grind jump bounce crash scenery. engine: reuse (we have it), adapt (close), new (build the voxel model)
const obj = (p, rows) => rows.forEach(([name, model, x0, y0, x1, y1, does, engine, note]) => {
  const a = at(p, x0, y0), b = at(p, x1, y1);
  add({ type: 'object', name, model, box: [a[0], a[1], b[0], b[1]], does: does || 'scenery', engine: engine || 'new', must: 'must', note: note || '' });
});
obj(3, [
  ['Start arch', 'start arch', 316, 65, 530, 258, 'scenery', 'new'],
  ['Start lights', 'start lights', 400, 160, 444, 190],
  ['Start gates', 'start gate', 336, 232, 510, 265, 'scenery', 'adapt'],
  ['Left chute wall', 'chute wall', 272, 250, 336, 365, 'crash'],
  ['Right chute wall', 'chute wall', 508, 248, 574, 364, 'crash'],
  ['Chute rock divider, left', 'rock divider', 350, 250, 402, 390, 'crash', 'adapt'],
  ['Chute rock divider, right', 'rock divider', 445, 250, 492, 390, 'crash', 'adapt'],
  ['DJ booth', 'dj booth', 184, 195, 264, 268],
  ['Speaker stack, left', 'speaker', 294, 220, 316, 258, 'scenery', 'reuse'],
  ['Speaker stack, right', 'speaker', 530, 220, 550, 258, 'scenery', 'reuse'],
  ['Gondola station', 'gondola station', 590, 38, 695, 100, 'scenery', 'adapt'],
  ['Helipad', 'helipad', 575, 92, 653, 132, 'scenery', 'adapt'],
  ['Gondola line, left', 'gondola line', 0, 130, 320, 300, 'scenery', 'adapt'],
  ['Gondola line, right', 'gondola line', 660, 60, 864, 225, 'scenery', 'adapt'],
  ['Front lift tower', 'lift tower', 12, 245, 102, 435, 'scenery', 'reuse'],
  ['Summit lodge', 'big lodge', 580, 180, 785, 375],
  ['Pop-up tent, teal', 'pop-up tent', 265, 153, 310, 195],
  ['Pop-up tent, orange', 'pop-up tent', 575, 170, 620, 210],
  ['Rope beanies', 'striped cairn', 378, 186, 398, 208],
  ['Small stand, left', 'small stand', 84, 305, 214, 420, 'scenery', 'adapt'],
  ['Small stand, lower right', 'small stand', 540, 920, 660, 1035, 'scenery', 'adapt'],
  ['Timing tower', 'timing tower', 299, 412, 362, 490, 'crash'],
  ['Cable across the start', 'overhead cable', 244, 325, 595, 402, 'scenery', 'adapt'],
  ['String lights', 'string lights', 500, 390, 588, 475, 'scenery', 'adapt'],
  ['Left ice wall', 'curved ice wall', 84, 440, 170, 600, 'ride', 'new'],
  ['Big ice bowl', 'curved ice wall', 655, 438, 795, 665, 'ride', 'new'],
  ['Inner ice wall', 'curved ice wall', 615, 518, 670, 645, 'ride', 'new'],
  ['Gold S rail', 'curved rail', 392, 410, 478, 540, 'grind', 'reuse'],
  ['Big screen', 'big screen', 714, 370, 830, 630],
  ['Net fence, timing tower', 'net fence', 207, 450, 302, 518, 'crash', 'adapt'],
  ['Net fence, centre lane', 'net fence', 500, 430, 582, 640, 'crash', 'adapt'],
  ['Net fence, right shelf', 'net fence', 596, 378, 712, 438, 'crash', 'adapt'],
  ['Big Air ramp', 'big air ramp', 235, 585, 385, 725, 'jump', 'adapt', 'Drawn facing uphill. Turn it to launch downhill.'],
  ['Broken trestle', 'broken trestle', 355, 590, 490, 840, 'ride', 'new'],
  ['Rideable trestle', 'curved trestle', 410, 702, 642, 945, 'ride', 'new'],
  ['Waterfall, big', 'waterfall', 500, 580, 600, 830],
  ['Waterfall, small', 'waterfall', 215, 600, 250, 675],
  ['Gold C rail', 'curved rail', 190, 744, 302, 910, 'grind', 'reuse'],
  ['Edge-rail quarter pipe', 'small quarter pipe', 114, 758, 148, 855, 'ride', 'new'],
  ['Sponsor boards, left bend', 'sponsor boards', 92, 690, 195, 870, 'crash', 'adapt'],
  ['Sponsor boards, lower', 'sponsor boards', 122, 875, 204, 950, 'crash', 'adapt'],
  ['Sponsor boards, left shelf', 'sponsor boards', 84, 370, 245, 500, 'crash', 'adapt'],
  ['Feather flags, start', 'feather flag', 316, 65, 530, 225, 'scenery', 'adapt'],
  ['Feather flags, lanes', 'feather flag', 350, 345, 502, 402, 'scenery', 'adapt'],
  ['Net fence, merge', 'net fence', 452, 943, 602, 1152, 'crash', 'adapt'],
  ['Wall ride wedge', 'wedge with rail', 310, 1040, 385, 1125, 'grind', 'new'],
  ['Low box', 'snow box', 400, 1093, 470, 1135, 'jump', 'adapt'],
  ['Crowd, summit', 'standing crowd', 235, 180, 300, 265, 'scenery', 'new'],
  ['Crowd, island', 'standing crowd', 385, 470, 455, 540, 'scenery', 'new'],
  ['Crowd, right shelf', 'standing crowd', 660, 680, 770, 745, 'scenery', 'new'],
  ['Crowd, left bend', 'standing crowd', 45, 705, 110, 905, 'scenery', 'new'],
  ['Cliffs, right', 'rock cliff', 600, 720, 864, 950, 'crash', 'adapt'],
  ['Pines, lower left', 'snowy pine', 115, 990, 250, 1152, 'crash', 'reuse'],
  ['Pines, lower right', 'snowy pine', 605, 880, 740, 1152, 'crash', 'reuse'],
]);
obj(2, [
  ['Steel footbridge', 'steel footbridge', 230, 95, 585, 260, 'scenery', 'adapt', 'Ride under it. Towers sit at the piste edge.'],
  ['Left lodge and deck', 'big lodge', 0, 0, 232, 345],
  ['Right lodge and deck', 'big lodge', 584, 15, 800, 318],
  ['Gondola line', 'gondola line', 215, 8, 600, 335, 'scenery', 'adapt'],
  ['Tube box, top', 'tube box', 306, 0, 336, 78, 'grind', 'adapt'],
  ['Tube box, right', 'tube box', 460, 317, 488, 420, 'grind', 'adapt'],
  ['Low box, top', 'snow box', 434, 28, 510, 52, 'jump', 'adapt'],
  ['Low box, left', 'snow box', 298, 341, 374, 360, 'jump', 'adapt'],
  ['Big billboard', 'billboard', 0, 280, 96, 405, 'scenery', 'new', 'Needs our own made-up sponsor.'],
  ['Pop-up tent, pink', 'pop-up tent', 95, 353, 152, 415],
  ['Pop-up tent, orange', 'pop-up tent', 77, 415, 124, 470],
  ['Pop-up tent, teal', 'pop-up tent', 70, 635, 117, 690],
  ['String lights, left', 'string lights', 147, 348, 255, 438, 'scenery', 'adapt'],
  ['String lights, right', 'string lights', 592, 825, 684, 888, 'scenery', 'adapt'],
  ['Net gate', 'snow fence panel', 178, 430, 235, 478, 'crash', 'adapt'],
  ['Open stand', 'small stand', 58, 468, 118, 630, 'scenery', 'adapt'],
  ['Roofed stand', 'roofed stand', 36, 650, 118, 855, 'scenery', 'adapt'],
  ['Painted pole rail, left', 'straight rail', 135, 430, 146, 905, 'grind', 'reuse'],
  ['Painted pole rail, right', 'straight rail', 232, 578, 252, 915, 'grind', 'reuse'],
  ['Short gold rails', 'straight rail', 154, 490, 236, 750, 'grind', 'reuse'],
  ['Coaster rail', 'coaster twin rail', 168, 545, 218, 1120, 'grind', 'new', 'Two steel rails that carry on over the chasm.'],
  ['Ice bowl', 'curved ice wall', 570, 392, 745, 698, 'ride', 'new'],
  ['Big screen', 'big screen', 648, 293, 795, 608],
  ['Big kicker', 'big air ramp', 370, 633, 475, 735, 'jump', 'reuse', 'Drawn facing uphill. Turn it to launch downhill.'],
  ['Net at the fork', 'net fence', 358, 862, 486, 910, 'crash', 'adapt'],
  ['Left plank bridge', 'plank bridge', 260, 885, 350, 1070, 'ride', 'adapt'],
  ['Right plank bridge', 'plank bridge', 492, 860, 612, 1045, 'ride', 'adapt'],
  ['Lower lodge', 'big lodge', 680, 600, 832, 862],
  ['Dark rock pile', 'rock pile', 598, 708, 682, 758, 'crash', 'adapt'],
  ['Crowd, right', 'standing crowd', 592, 750, 668, 835, 'scenery', 'new'],
  ['Crowd, left', 'standing crowd', 165, 340, 208, 385, 'scenery', 'new'],
  ['Feather flags', 'feather flag', 235, 30, 585, 390, 'scenery', 'adapt'],
  ['Rock between lanes', 'rock divider', 398, 1018, 525, 1212, 'crash', 'adapt'],
  ['Pines, left', 'snowy pine', 40, 820, 222, 1248, 'crash', 'reuse'],
  ['Pines, middle', 'snowy pine', 362, 1035, 460, 1248, 'crash', 'reuse'],
  ['Pines, right', 'snowy pine', 630, 972, 712, 1248, 'crash', 'reuse'],
]);
obj(1, [
  ['Chairlift line', 'chairlift line', 0, 0, 600, 260, 'scenery', 'reuse'],
  ['Snow fence panel', 'snow fence panel', 310, 35, 382, 80, 'crash', 'adapt'],
  ['Thin red rail', 'straight rail', 407, 22, 430, 115, 'grind', 'reuse'],
  ['Painted quarter pipe, left', 'painted curved wall', 170, 182, 308, 405, 'ride', 'new', 'Graffiti needs to be our own.'],
  ['Painted quarter pipe, right', 'painted curved wall', 494, 415, 652, 620, 'ride', 'new', 'Graffiti needs to be our own.'],
  ['Sponsor boards, left wall', 'sponsor boards', 178, 158, 275, 255, 'crash', 'adapt'],
  ['Sponsor boards, left edge', 'sponsor boards', 255, 440, 405, 528, 'crash', 'adapt'],
  ['Sponsor boards, right wall', 'sponsor boards', 528, 392, 638, 488, 'crash', 'adapt'],
  ['Purple steel trestle', 'curved trestle', 372, 188, 605, 422, 'ride', 'new'],
  ['Chequered flag boards', 'chequered flag', 230, 205, 430, 465, 'scenery', 'adapt'],
  ['Red S rail', 'curved rail', 308, 400, 428, 470, 'grind', 'reuse'],
  ['Ice patch, top', 'ice patch', 370, 200, 430, 245, 'ride', 'reuse'],
  ['Snow crater', 'snow crater', 496, 523, 558, 558, 'ride', 'new'],
  ['Right lodge and deck', 'big lodge', 655, 410, 832, 710],
  ['Satellite dish and mast', 'roof antennas', 705, 375, 768, 450, 'scenery', 'adapt'],
  ['Left village houses', 'red and blue cottages', 0, 465, 165, 625, 'scenery', 'adapt'],
  ['Flags on poles', 'pole flag', 28, 455, 150, 530, 'scenery', 'reuse'],
  ['Rock stairs', 'rock pile', 242, 490, 320, 580, 'crash', 'adapt'],
  ['Upper gold trestle', 'straight trestle', 152, 600, 438, 682, 'ride', 'adapt'],
  ['Lower gold trestle', 'curved trestle', 70, 640, 246, 808, 'ride', 'new'],
  ['Rail on a hip, left', 'curved rail', 285, 688, 410, 790, 'grind', 'adapt'],
  ['Purple up rail', 'curved rail', 464, 648, 552, 745, 'grind', 'reuse'],
  ['Small kicker', 'snow kicker', 208, 838, 295, 912, 'jump', 'reuse', 'Drawn facing uphill. Turn it to launch downhill.'],
  ['Huge kicker', 'big air ramp', 320, 825, 482, 965, 'jump', 'reuse', 'Drawn facing uphill. Turn it to launch downhill.'],
  ['Ice bank, right', 'ice quarter pipe', 485, 855, 582, 1005, 'ride', 'adapt'],
  ['Ice bank, left', 'ice quarter pipe', 172, 950, 282, 1118, 'ride', 'adapt'],
  ['Ice sheet', 'ice patch', 478, 1130, 585, 1212, 'ride', 'reuse'],
  ['Banner stack by the ice bank', 'sponsor boards', 550, 822, 620, 1008, 'crash', 'adapt'],
  ['Wedge with rail', 'wedge with rail', 300, 995, 360, 1118, 'grind', 'new'],
  ['Orange net, left', 'net fence', 160, 800, 240, 1205, 'crash', 'adapt'],
  ['Orange net, right', 'net fence', 530, 665, 622, 820, 'crash', 'adapt'],
  ['Ice block stacks', 'ice blocks', 605, 785, 715, 1030, 'crash', 'adapt'],
  ['Pines, upper left', 'snowy pine', 78, 0, 295, 440, 'crash', 'reuse'],
  ['Pines, upper right', 'snowy pine', 545, 0, 680, 195, 'crash', 'reuse'],
  ['Pines, right', 'snowy pine', 600, 350, 705, 465, 'crash', 'reuse'],
  ['Pines, lower right', 'snowy pine', 545, 660, 700, 1248, 'crash', 'reuse'],
  ['Pines, lower left', 'snowy pine', 75, 665, 240, 1248, 'crash', 'reuse'],
]);
obj(4, [
  ['Course nets, top left', 'net fence', 280, 0, 420, 195, 'crash', 'adapt'],
  ['Course nets, top right', 'net fence', 442, 103, 603, 308, 'crash', 'adapt'],
  ['Slalom gates', 'slalom gate', 325, 35, 566, 498, 'scenery', 'adapt', 'Five blue and five red, roughly alternating.'],
  ['Log bench rail, top', 'straight rail', 352, 84, 400, 113, 'grind', 'reuse'],
  ['Log bench rail, middle', 'straight rail', 462, 175, 537, 225, 'grind', 'reuse'],
  ['Log bench rail, lower', 'straight rail', 480, 535, 563, 605, 'grind', 'reuse'],
  ['Log cabin', 'small cabin', 217, 58, 274, 106, 'scenery', 'adapt'],
  ['Chalets, left', 'chalet', 20, 200, 265, 370, 'scenery', 'adapt'],
  ['Chalets, right', 'chalet', 620, 235, 864, 405, 'scenery', 'adapt'],
  ['Snowy wooden kicker', 'wooden kicker', 345, 200, 425, 247, 'jump', 'adapt'],
  ['Wooden kicker, right', 'wooden kicker', 480, 308, 570, 372, 'jump', 'adapt'],
  ['Wooden kicker, left', 'wooden kicker', 385, 450, 468, 515, 'jump', 'adapt'],
  ['Left ice wall', 'curved ice wall', 247, 278, 400, 450, 'ride', 'new'],
  ['Right ice wall', 'curved ice wall', 590, 370, 745, 560, 'ride', 'new'],
  ['Split-rail fences', 'wood fence', 235, 252, 655, 363, 'crash', 'reuse'],
  ['Snow kicker', 'snow kicker', 250, 655, 420, 745, 'jump', 'reuse'],
  ['Red inflatable arch', 'inflatable arch', 182, 623, 268, 698, 'ride'],
  ['Blue inflatable arch', 'inflatable arch', 608, 645, 695, 718, 'ride'],
  ['Sponsor boards', 'sponsor boards', 275, 530, 365, 636, 'crash', 'adapt'],
  ['Finish arch', 'finish arch', 228, 768, 637, 952, 'scenery', 'new'],
  ['Finish line', 'finish line', 280, 930, 583, 956, 'scenery', 'reuse'],
  ['Camera tower, left', 'camera tower', 105, 690, 168, 870],
  ['Camera tower, right', 'camera tower', 700, 702, 762, 870],
  ['Fireworks', 'fireworks', 185, 715, 652, 795, 'scenery', 'adapt'],
  ['Flame machines', 'flame machine', 178, 790, 690, 955, 'scenery', 'adapt'],
  ['Confetti', 'confetti', 250, 735, 620, 930, 'scenery', 'reuse'],
  ['Huge stand, left', 'packed stand', 0, 820, 180, 1152, 'scenery', 'adapt'],
  ['Huge stand, right', 'packed stand', 685, 820, 864, 1152, 'scenery', 'adapt'],
  ['Crowd and photographers, left', 'standing crowd', 130, 955, 250, 1152, 'scenery', 'new'],
  ['Crowd and photographers, right', 'standing crowd', 612, 955, 730, 1152, 'scenery', 'new'],
  ['Runout boards', 'sponsor boards', 222, 955, 645, 1152, 'crash', 'adapt'],
  ['Pines, left', 'snowy pine', 0, 150, 305, 470, 'crash', 'reuse'],
  ['Pines, right', 'snowy pine', 600, 190, 864, 515, 'crash', 'reuse'],
  ['Cliffs, left', 'rock cliff', 0, 420, 305, 610, 'crash', 'adapt'],
  ['Cliffs, right', 'rock cliff', 660, 490, 864, 690, 'crash', 'adapt'],
]);

// ---------- models: what each could start from in Powderline today; `art` overrides the guesses above ----------
const MODELS = {
  'big air ramp': { art: 'adapt', from: 'ski jump (skijump) or a kicker' },
  'big lodge': { art: 'adapt', from: 'lodge' },
  'broken trestle': { art: 'adapt', from: 'trestle (trestle) and its snapped end (prop_snapend)' },
  'camera tower': { art: 'adapt', from: 'scaffold (prop_scaffold)' },
  'chairlift line': { art: 'reuse', from: 'chairlift over the run (liftcross)' },
  'chalet': { art: 'adapt', from: 'cottages' },
  'chute wall': { art: 'adapt', from: 'netting or snowbank (snowbank)' },
  'coaster twin rail': { art: 'adapt', from: 'spline rails on trestle bents' },
  'confetti': { art: 'reuse', from: 'confetti from the overhanging stand' },
  'curved ice wall': { art: 'adapt', from: 'berm and quarter-pipe terrain' },
  'curved rail': { art: 'reuse', from: 'spline rails' },
  'curved trestle': { art: 'adapt', from: 'trestle (trestle), but it only goes straight today' },
  'feather flag': { art: 'adapt', from: 'park flag (parkflag)' },
  'finish arch': { art: 'new', from: 'log gantry girder (gantry) for the trusses' },
  'finish line': { art: 'reuse', from: 'finish line' },
  'gondola line': { art: 'reuse', from: 'gondola line (gondola)' },
  'gondola station': { art: 'adapt', from: 'top station (topstation)' },
  'helipad': { art: 'reuse', from: 'helipad' },
  'ice blocks': { art: 'adapt', from: 'serac' },
  'ice patch': { art: 'reuse', from: 'ice surface' },
  'ice quarter pipe': { art: 'reuse', from: 'quarter-pipe terrain' },
  'lift tower': { art: 'reuse', from: 'chairlift mast (lifttower)' },
  'net fence': { art: 'reuse', from: 'net fence (netfence)' },
  'overhead cable': { art: 'adapt', from: 'village wires (wires)' },
  'packed stand': { art: 'adapt', from: 'grandstand (bleachers)' },
  'painted curved wall': { art: 'adapt', from: 'berm terrain, plus painted graffiti' },
  'plank bridge': { art: 'reuse', from: 'plank bridge (creekdeck)' },
  'pole flag': { art: 'reuse', from: 'park flag (parkflag)' },
  'red and blue cottages': { art: 'adapt', from: 'cottages' },
  'rock cliff': { art: 'adapt', from: 'cliff terrain' },
  'rock divider': { art: 'adapt', from: 'rock slabs (ridgefin)' },
  'rock pile': { art: 'reuse', from: 'boulders (prop_boulder*)' },
  'roof antennas': { art: 'adapt', from: 'radio mast (prop_radiomast)' },
  'roofed stand': { art: 'adapt', from: 'grandstand (bleachers)' },
  'slalom gate': { art: 'adapt', from: 'gate flags (gateflags)' },
  'small cabin': { art: 'adapt', from: 'stone cabin (prop_stonecabin)' },
  'small quarter pipe': { art: 'adapt', from: 'quarter-pipe terrain' },
  'small stand': { art: 'reuse', from: 'grandstand (bleachers)' },
  'snow box': { art: 'reuse', from: 'boxes' },
  'snow fence panel': { art: 'adapt', from: 'net fence (netfence)' },
  'snow kicker': { art: 'reuse', from: 'kicker terrain' },
  'snowy pine': { art: 'reuse', from: 'pines' },
  'speaker': { art: 'reuse', from: 'speaker' },
  'sponsor boards': { art: 'adapt', from: 'chevron boards (chevron)' },
  'standing crowd': { art: 'adapt', from: 'the fans in the overhanging stand (overstand)' },
  'start arch': { art: 'new', from: 'log gantry girder (gantry) for the trusses' },
  'start gate': { art: 'adapt', from: 'start gate (gate_*)' },
  'steel footbridge': { art: 'adapt', from: 'truss bridge (trussbridge)' },
  'straight rail': { art: 'reuse', from: 'spline rails' },
  'straight trestle': { art: 'adapt', from: 'trestle (trestle)' },
  'string lights': { art: 'reuse', from: 'string lights (lstring)' },
  'timing tower': { art: 'adapt', from: 'judges tower (prop_judges)' },
  'tube box': { art: 'adapt', from: 'snow pipe (snowpipe)' },
  'waterfall': { art: 'adapt', from: 'creek water (prop_creek)' },
  'wood fence': { art: 'reuse', from: 'split-rail fence (fence)' },
  'wooden kicker': { art: 'adapt', from: 'timber ramp (trestleramp)' },
};
items.forEach(i => { if (MODELS[i.model]) i.engine = MODELS[i.model].art; });
const from = Object.fromEntries(Object.entries(MODELS).map(([k, m]) => [k, m.from]));

// ---------- questions: the first option is my pick ----------
const ask = (p, x, y, name, why, options) => add({ type: 'question', name, why, options, answer: '', at: at(p, x, y) });
ask(3, 424, 300, 'Which way do we ride?', 'The images run down the screen. Powderline runs up it, with the camera turning behind the rider. Voxel models work either way.', ['Up the screen with a turning camera, like today', 'Down the screen with a fixed camera']);
ask(3, 424, 60, 'How does a small mountain last?', 'All of this is roughly 20 seconds of riding at today\'s speed and scale.', ['Several laps, with a new line open each time', 'Make everything bigger', 'Slow the riding down', 'One short run is fine']);
ask(3, 150, 590, 'Where does the left start lane go?', 'It runs out at the cliff under the ice wall.', ['Drops off the cliff to the shelf below', 'Curls back to the centre lane', 'Dead end, cut it']);
ask(3, 440, 625, 'Is the broken trestle a jump?', 'The centre lane runs straight onto it and the deck is broken.', ['Yes, jump the gap to the lower shelf', 'Mend it and ride across', 'Scenery only']);
ask(3, 310, 650, 'What is the Big Air ramp for?', 'It stands where the centre lane would land, pointing back uphill. We can turn it any way we like.', ['Move it to the gorge edge, facing downhill', 'Keep it as a side hit', 'Cut it']);
ask(2, 192, 860, 'Is the coaster rail one long grind?', 'It runs beside the plaza, then over the chasm.', ['Yes, a risky third way across', 'Grind it, but it stops at the chasm', 'Scenery only']);
ask(1, 420, -120, 'How do the two bridge lanes join up?', 'Image 2 ends with two lanes and image 1 starts with one.', ['The right lane feeds the purple trestle', 'They merge in the trees', 'Keep both lanes separate for longer']);
ask(1, 570, 330, 'Can you ride the purple trestle?', 'It makes a U-turn over the pit and points back at the run.', ['Yes, as a side route', 'Grind its handrail only', 'Scenery only']);
ask(1, 110, 690, 'What are the two gold trestles?', 'They start in the village, with no clear way for a rider to get there.', ['A hidden route through the village', 'Ride out and back from the main run', 'Scenery only']);
ask(1, 527, 540, 'What is this round dip?', 'It could be a crater, a hole or a landing mark.', ['A shallow bowl that pops you up', 'A hole to dodge', 'Nothing, leave it out']);
ask(4, 480, -120, 'How does the canyon run reach the finish?', 'Image 1 ends wide, and image 4 starts narrow and far away.', ['A narrow gully that opens onto the slalom', 'One big drop', 'Draw it wide the whole way']);
ask(4, 430, 530, 'Who are the other riders?', 'Powderline has ghosts and no rivals. Image 4 shows a race of eight.', ['Ghosts only, as now', 'Other riders as moving scenery', 'Real rivals']);
ask(2, 420, 30, 'What time of day is it?', 'Images 3 and 4 are blue daylight, 2 and 1 are pink dusk.', ['Day at the top, dusk by the finish', 'All daylight', 'All pink dusk']);
ask(2, 50, 340, 'What goes on the banners and graffiti?', 'The images use SSX and Tricky branding, which we can\'t.', ['Made-up Powderline sponsors', 'Plain colours and shapes']);

if (require.main === module) {
  if (fs.existsSync(OUT) && !process.argv.includes('--force')) { console.error('board.json already exists; --force throws away its corrections'); process.exit(1); }
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ version: 1, size: [864, 5280], panels, from, items }, null, 1) + '\n');
  const c = {}; items.forEach(i => c[i.type] = (c[i.type] || 0) + 1); console.log('wrote', OUT, c);
}
