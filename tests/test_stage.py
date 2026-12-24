import sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from stage_skills import stage
class StageTest(unittest.TestCase):
 def test_preview_apply_preserve(self):
    with tempfile.TemporaryDirectory() as td:
      p=Path(td);(p/'CLAUDE.md').write_text('existing')
      self.assertEqual(stage(p)['copied'],0)
      self.assertFalse((p/'.claude').exists())
      report=stage(p,True,True);self.assertGreater(report['copied'],4)
      self.assertEqual(stage(p,True,True)['copied'],0)
      self.assertEqual((p/'CLAUDE.md').read_text(),'existing')
      target=p/'.claude/skills/app-quality/SKILL.md';target.write_text('existing customized')
      self.assertEqual(stage(p,True)['conflicts'],1)
      self.assertEqual(target.read_text(),'existing customized')
 def test_symlink(self):
    with tempfile.TemporaryDirectory() as td:
      p=Path(td);(p/'.claude').symlink_to(p)
      with self.assertRaises(ValueError):stage(p,True)
if __name__=='__main__':unittest.main()
