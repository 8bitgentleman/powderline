// Side-on voxel scenes, one per course, made of that course's own models.   node tools/thumbs.js [id ...]
// They were the pictures on the course cards until v0.67.0, when the mountain (77_mtn.js) replaced the cards.
// Each scene is a script in tools/thumbs/scenes/<course id>.js that builds a voxel world (ground, the course's props,
// Kiko doing that course's move) and renders it with the side-on camera in tools/thumbs/render.js, to build/thumbs/
// (<id>.png at 1x, <id>@4x.png to look at).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PNG = path.join(ROOT, 'build/thumbs');
const { png, A } = require('./thumbs/render.js');
const lib = require('./thumbs/lib.js');
const only = process.argv.slice(2);
fs.mkdirSync(PNG, { recursive: true });
const ids = A.COURSES.map(c => c.id);
for (const id of ids) {
  const f = path.join(__dirname, 'thumbs/scenes', id + '.js');
  if (!fs.existsSync(f)) { console.log(id + ': no scene'); continue; }
  if (only.length && !only.includes(id)) continue;
  const t = Date.now(); lib.last = null; require(f);
  const img = lib.last; if (!img) throw new Error(id + ': the scene rendered nothing');
  png(path.join(PNG, id + '@4x.png'), img, 4); png(path.join(PNG, id + '.png'), img, 1);
  console.log(id + ': ' + img.w + 'x' + img.h + ', ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
}
