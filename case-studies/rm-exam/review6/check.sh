set -eu
cd "$(dirname "$0")"
(cd baseline;sha256sum -c ../proof/frozen.sha256 >/dev/null)
python3 build.py
for f in src/*.js tests/*.js;do node --check "$f";done
node tests/ab.cjs --old
node tests/ab.cjs
for f in scope independent recheck bridge export;do node tests/$f.cjs;done
python3 tests/export.py
(cd ai;python3 -B test.py)
python3 lab/metrics.py
python3 -B lab/live.py selftest
python3 controls/replay.py
node tests/work6.cjs

node tests/change.cjs
python3 tests/change.py
