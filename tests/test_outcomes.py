import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / '.claude/skills/app-quality/scripts/compare_outcomes.py'
PILOT = ROOT / 'docs/trial/pilot'


class Outcomes(unittest.TestCase):
    def check(self, expected, actual, code):
        with tempfile.TemporaryDirectory() as tmp:
            paths = [Path(tmp) / name for name in ('expected', 'actual')]
            for path, data in zip(paths, [expected, actual]):
                path.write_text(data if isinstance(data, str) else json.dumps(data))
            result = subprocess.run([sys.executable, SCRIPT, *paths], capture_output=True)
            self.assertEqual(result.returncode, code, result.stderr)
            if code != 2:
                return json.loads(result.stdout)

    def test_pilot(self):
        self.assertEqual(self.check(*[(PILOT / f'{name}.json').read_text()
                                     for name in ('expected', 'actual')], 1),
                         dict(scenarios=0, missing=1, extra=0, duplicate=1, outcome=1, revision=2))

    def test_order_and_none(self):
        rows = [['a','ok','v1'],['b','ok','v2']]
        self.check({'zero':[], 'two':rows}, {'two':rows[::-1], 'zero':[]}, 0)
        self.check({'zero':[]}, {'other':[]}, 1)

    def test_unseen_warehouse(self):
        a = ['shelf1/bin1','pick','v2']
        b = ['shelf2/bin1','hold','v3']
        self.check({'move':[a,b]}, {'move':[a,a]}, 1)
        self.check({'move':[a,b]}, {'move':[a,b[:-1]+['v4']]}, 1)
        self.check({'move':[a]}, {'move':[a,b]}, 1)

    def test_invalid(self):
        for data in ({}, '{"s":[],"s":[]}', {'s':[['','a','1']]},
                     {'s':[['x','a','1']]*2}, {'s':[['x', True, '1']]}):
            self.check(data, {'s':[]}, 2)
