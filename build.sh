#!/bin/sh
# Concatenate the engine and game modules into the HTML shell: index.html is the whole game.
set -e
cd "$(dirname "$0")"
mkdir -p build
cat vendor/*.js src/*.js > build/bundle.js
node --check build/bundle.js
python3 - <<'PY'
shell = open('src/shell.html').read()
js = open('build/bundle.js').read()
assert '/*@@JS@@*/' in shell
open('index.html', 'w').write(shell.replace('/*@@JS@@*/', js))
PY
echo "built index.html ($(wc -c < index.html) bytes)"
