import tempfile
import unittest
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from stage_skills import stage


class DesignSystemAssets(unittest.TestCase):
    def test_on_demand_reference_and_distribution(self):
        path = ".claude/skills/app-quality/references/design-system.md"
        root_skill = (ROOT / ".claude/skills/app-quality/SKILL.md").read_text(encoding="utf-8")
        ux = (ROOT / ".claude/skills/app-quality/references/ux-playbook.md").read_text(encoding="utf-8")
        self.assertIn("(references/design-system.md)", root_skill)
        self.assertIn("(design-system.md)", ux)
        reference = (ROOT / path).read_bytes()
        with tempfile.TemporaryDirectory() as directory:
            result = stage(Path(directory), True, True)
            self.assertEqual(result["conflicts"], 0)
            self.assertEqual((Path(directory) / path).read_bytes(), reference)
            self.assertEqual(stage(Path(directory), True, True)["copied"], 0)

    def test_conflicting_existing_design_reference_preserved(self):
        relative = Path(".claude/skills/app-quality/references/design-system.md")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            target = root / relative
            target.parent.mkdir(parents=True)
            target.write_text("existing approved project standard", encoding="utf-8")
            result = stage(root, True)
            self.assertEqual(result["conflicts"], 1)
            self.assertEqual(result["copied"], 0)
            self.assertEqual(target.read_text(encoding="utf-8"), "existing approved project standard")

if __name__ == "__main__":
    unittest.main()
