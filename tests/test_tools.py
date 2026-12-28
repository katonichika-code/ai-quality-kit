import unittest,tempfile,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from repo_map import inventory
from browser_probe import local, allowed_request, parse_widths
class Tests(unittest.TestCase):
 def test_inventory(self):
    with tempfile.TemporaryDirectory() as d:
      p=Path(d)
      for name in ['app.py','credential.json','.env','a.txt','app.mjs']: (p/name).touch()
      (p/'node_modules').mkdir();(p/'node_modules/x.js').touch()
      (p/'link.py').symlink_to(p/'app.py')
      self.assertEqual(inventory(p)['files'],['a.txt','app.mjs','app.py'])
      self.assertTrue(inventory(p,1)['truncated'])
 def test_request(self):
    self.assertFalse(allowed_request('http://localhost:8000','POST'))
    self.assertTrue(allowed_request('http://localhost:8000','GET'))
    self.assertFalse(allowed_request('https://example.com','GET'))
 def test_widths(self):
    self.assertEqual(parse_widths('390,768,1280'),[390,768,1280])
    for widths in ['390,390','1','5000','abc','']:
      with self.assertRaises(ValueError): parse_widths(widths)
 def test_url(self):
    for u in ['https://example.com','file:///tmp/a','http://localhost.example.com','http://u@localhost','http://127.0.0.1@evil.com']: self.assertFalse(local(u))
    for u in ['http://localhost:1234','http://127.0.0.1:8000','http://[::1]:8000']: self.assertTrue(local(u))
if __name__=='__main__':unittest.main()
