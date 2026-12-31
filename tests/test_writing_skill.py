import tempfile
import unittest
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from stage_skills import stage

SKILL = Path(".claude/skills/japanese-writing-review/SKILL.md")


class WritingSkillAssets(unittest.TestCase):
    def test_distribution_and_references(self):
        source = (ROOT / SKILL).read_bytes()
        self.assertIn(b"name: japanese-writing-review", source)
        for name in ("app-quality", "quality-review"):
            parent = ROOT / ".claude/skills" / name / "SKILL.md"
            self.assertIn("/japanese-writing-review", parent.read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory)
            self.assertEqual(stage(target)["copied"], 0)
            self.assertFalse((target / SKILL).exists())
            result = stage(target, True)
            self.assertEqual(result["conflicts"], 0)
            self.assertEqual((target / SKILL).read_bytes(), source)
            self.assertEqual(stage(target, True)["copied"], 0)

    def test_existing_writing_rule_is_preserved(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory)
            dest = target / SKILL
            dest.parent.mkdir(parents=True)
            dest.write_text("existing approved rule", encoding="utf-8")
            result = stage(target, True)
            self.assertEqual(result["conflicts"], 1)
            self.assertEqual(result["copied"], 0)
            self.assertEqual(dest.read_text(encoding="utf-8"), "existing approved rule")


if __name__ == "__main__":
    unittest.main()
