#!/bin/sh
# Concatenate the engine and game modules into the HTML shell: index.html is the whole game.
set -e
cd "$(dirname "$0")"
mkdir -p build
cat vendor/*.js src/*.js > build/bundle.js
node --check build/bundle.js
VER="$(cat VERSION)"
HASH="${BUILD_HASH:-$(git rev-parse --short HEAD 2>/dev/null || true)}"
export PL_VER="v$VER${HASH:+ · $HASH}"
python3 - <<'PY'
import os
shell = open('src/shell.html').read()
js = open('build/bundle.js').read()
assert '/*@@JS@@*/' in shell
js = js.replace('@@VERSION@@', os.environ['PL_VER'])
open('index.html', 'w').write(shell.replace('/*@@JS@@*/', js))
PY
echo "built index.html $PL_VER ($(wc -c < index.html) bytes)"
