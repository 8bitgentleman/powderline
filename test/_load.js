// Shared loader for the headless tests and tools: the game's sim-side files in one vm sandbox.
//   const LOAD = require('./_load.js');            (from tools/: require('../test/_load.js'))
//   const sandbox = LOAD.sandbox({ EXTRA: 1 });     a vm context with a stub canvas, plus any globals you pass
//   let code = LOAD.simCode();                      vendor/*.js + src/*.js in build order, minus the page-only files
//   code += `...test helpers...`; vm.runInContext(code, sandbox);
// "Page-only" = renderer, audio, voice data, UI, touch and main loop (60, 70, 72, 74-78, 80, 85, 90): they touch the DOM
// as they load. Keep a file the sim, bots or world builder need out of those numbers, or the tests can't see it.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const PAGE_ONLY = /^(60|70|72|74|75|76|77|78|80|85|86|90)_/;

// repo-relative paths, in the same order build.sh concatenates them
function simFiles() {
  const ls = (d, keep) => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.js') && keep(f)).sort().map(f => d + '/' + f);
  return ls('vendor', () => true).concat(ls('src', f => !PAGE_ONLY.test(f)));
}
const simCode = () => simFiles().map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');

// a canvas 2D context that accepts every call; getImageData/createImageData return real buffers
const noop = () => {};
const ctx2d = new Proxy({}, { get: (t, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray((w || x) * (h || y) * 4 || 4) }) : k === 'createRadialGradient' ? () => ({ addColorStop: noop }) : noop, set: () => true });
function sandbox(extra) {
  const sb = Object.assign({ console, process, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) } }, extra);
  vm.createContext(sb);
  return sb;
}

module.exports = { ROOT, PAGE_ONLY, simFiles, simCode, sandbox, ctx2d };
