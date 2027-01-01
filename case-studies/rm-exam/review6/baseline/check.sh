#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha256sum -c evidence/original.sha256
python3 build.py
for f in src/*.js tests/*.js; do node --check "$f"; done
node tests/before.cjs
node tests/independent.cjs
node tests/recheck.cjs
node tests/bridge.cjs
(cd ai && python3 -B test.py)
node tests/export.cjs
python3 tests/export.py
(cd value && python3 check.py && node app.cjs)
