#!/bin/sh
set -eu
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -R history exam review6 "$work/"
cd "$work"
export PYTHONDONTWRITEBYTECODE=1
echo "Studio"
(cd history/legacy_reference; node tests/engine.cjs; node tests/limits.cjs)
echo "Fieldwork"
(cd history/12_source; node tests/adversarial.cjs; node check-cases.cjs; node tests/compare-agents.cjs; python3 tests/check_compare.py; node tests/excel.cjs)
echo "Exam"
(cd exam; node reproduce.cjs; python3 proof/verify.py)
echo "Office"
cp -R review6/baseline office
(cd office; sh check.sh)
echo "Review6"
(cd review6; sh check.sh)
echo "All replay commands exited successfully"
