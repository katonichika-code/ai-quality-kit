import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from check_redesign_evidence import check

class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        (self.root / "test.json").write_text('{"fixture":true}')
        self.contract = {"version":1,"checks":[{"id":"save","required":True,"kind":"e2e","expected":"correct saved value"},{"id":"narrow","required":False,"kind":"visual","expected":"no clipping"}]}
        self.report = {"version":1,"results":[{"id":"save","status":"pass","operation":"fixture test","observed":"correct value","artifacts":["test.json"]},{"id":"narrow","status":"not_run","reason":"outside test scope"}]}
        self.freeze()
    def freeze(self):
        self.raw = json.dumps(self.contract).encode()
        self.report["contract_sha256"] = hashlib.sha256(self.raw).hexdigest()
    def runcheck(self):
        return check(self.raw,self.report,self.root)
    def test_pass(self):
        self.assertEqual(self.runcheck(), [])
    def test_required_not_run(self):
        self.report["results"][0] = {"id":"save","status":"not_run","reason":"not available"}
        self.assertEqual(self.runcheck(), ["save"])
    def test_required_fail(self):
        self.report["results"][0]["status"] = "fail"
        self.assertEqual(self.runcheck(), ["save"])
    def test_hash_changed(self):
        self.report["contract_sha256"] = "bad"
        with self.assertRaises(ValueError): self.runcheck()
    def test_missing_or_extra(self):
        self.report["results"].pop()
        with self.assertRaises(ValueError): self.runcheck()
    def test_duplicate(self):
        self.report["results"].append(self.report["results"][0])
        with self.assertRaises(ValueError): self.runcheck()
    def test_missing_empty_evidence(self):
        for name in ["missing.json","empty.json"]:
            (self.root / "empty.json").touch()
            self.report["results"][0]["artifacts"]=[name]
            with self.assertRaises(ValueError): self.runcheck()
    def test_traversal(self):
        self.report["results"][0]["artifacts"]=["../test.json"]
        with self.assertRaises(ValueError): self.runcheck()
    def test_symlink_outside(self):
        with tempfile.TemporaryDirectory() as d:
            target=Path(d)/"outside.json"
            target.write_text("external")
            (self.root/"link.json").symlink_to(target)
            self.report["results"][0]["artifacts"]=["link.json"]
            with self.assertRaises(ValueError): self.runcheck()
    def test_no_required(self):
        self.contract["checks"][0]["required"]=False
        self.freeze()
        with self.assertRaises(ValueError): self.runcheck()
    def test_unobserved_pass(self):
        self.report["results"][0]["observed"] = ""
        with self.assertRaises(ValueError): self.runcheck()
    def test_no_reason(self):
        self.report["results"][1].pop("reason")
        with self.assertRaises(ValueError): self.runcheck()
if __name__ == "__main__":
    unittest.main()
