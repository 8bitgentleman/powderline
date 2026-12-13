// Fail the build when two files define the same global name.
// Every file shares one global scope, so a second `function foo` or `var foo` silently replaces the first
// (node --check can't see it: it is legal JS), and a second def('model') silently replaces a model.
// Example that slipped through: vGatePole in 30_models and 38_props_over, so the start, split and finish
// gates were built with the slalom pole. const/let clashes are already syntax errors, so they aren't checked.
// Usage: node tools/check-globals.js [file ...]   (build.sh passes vendor/*.js src/*.js)
'use strict';
const fs = require('fs');
const files = process.argv.slice(2);
const seen = { name: new Map(), model: new Map() }, dups = [];
const note = (kind, key, where) => {
  const m = seen[kind];
  if (m.has(key)) dups.push(`${kind === 'model' ? "def('" + key + "')" : key}: ${m.get(key)} and ${where}`);
  else m.set(key, where);
};
for (const f of files) {
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const where = `${f}:${i + 1}`;
    // top-level declarations start in column 0 by house style
    const d = /^(?:async\s+)?(?:function\*?|var|class)\s+([A-Za-z_$][\w$]*)/.exec(line);
    if (d) note('name', d[1], where);
    for (const m of line.matchAll(/\bdef\(\s*'([^']+)'/g)) note('model', m[1], where);
  });
}
if (dups.length) {
  console.error('duplicate globals (one silently replaces the other; rename one):\n  ' + dups.join('\n  '));
  process.exit(1);
}
