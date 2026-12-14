#!/bin/sh
# Concatenate the engine and game modules into the HTML shell: index.html is the whole game.
set -e
cd "$(dirname "$0")"
mkdir -p build
cat vendor/*.js src/*.js > build/bundle.js
node --check build/bundle.js
node tools/check-globals.js vendor/*.js src/*.js   # two files defining one global name: the later one silently wins
VER="$(cat VERSION)"
HASH="${BUILD_HASH:-$(git rev-parse --short HEAD 2>/dev/null || true)}"
export PL_VER="v$VER${HASH:+ · $HASH}"
# medal times ridden at build time (tools/pars.js, cached in build/pars.json: ~5 s when sim code changes, else ~0.1 s).
# PL_PARS=0 skips them; the game then rides them on workers as it boots
PL_PARS_JSON=null
if [ "${PL_PARS:-1}" != 0 ]; then PL_PARS_JSON="$(node tools/pars.js)" || PL_PARS_JSON=null; fi
export PL_PARS_JSON
python3 - <<'PY'
import os
shell = open('src/shell.html').read()
js = open('build/bundle.js').read()
assert '/*@@JS@@*/' in shell
js = js.replace('@@VERSION@@', os.environ['PL_VER'])
assert '/*@@PARS@@*/null' in js
js = js.replace('/*@@PARS@@*/null', os.environ.get('PL_PARS_JSON') or 'null')
open('index.html', 'w').write(shell.replace('/*@@JS@@*/', js))
PY
echo "built index.html $PL_VER ($(wc -c < index.html) bytes)"
# full course maps: a PNG poster of every course in build/maps/ (tools/course-map.js). Opt-in, since a redraw takes
# ~45 s: PL_MAPS=1 ./build.sh, or run node tools/course-map.js on its own. Only changed courses are redrawn
if [ "${PL_MAPS:-0}" != 0 ]; then node tools/course-map.js || echo "course maps failed (index.html is built and fine)"; fi
