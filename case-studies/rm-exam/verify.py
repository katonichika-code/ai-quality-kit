"""Offline integrity and link checks, deliberately no HTTP requests."""
from pathlib import Path
import hashlib, re, json, zipfile
from urllib.parse import unquote,urlparse
case=Path(__file__).resolve().parent
repo=case.parents[1]
n=web=0
for f in (case.parent).rglob('*'):
 if not f.is_file() or (case not in f.parents and f.parent!=case.parent and f.name!='rm-exam.md'): continue
 if f.suffix in ('.xlsx','.pptx'):
  with zipfile.ZipFile(f) as z:
   assert not z.testzip(), f
   assert not any(b'TargetMode="External"' in z.read(k) for k in z.namelist() if k.endswith('.rels')),f
 if f.suffix=='.json': json.loads(f.read_text())
 if f.suffix not in ('.md','.html'): continue
 s=f.read_text()
 links=re.findall(r'\]\(([^ )]+)\)',s) if f.suffix=='.md' else re.findall(r'<(?:script|link|img) [^>]*?(?:href|src)="([^"]+)"',s)
 for href in links:
  if href.startswith(('http://','https://')):
   assert urlparse(href).netloc,href
   web+=1;continue
  if href.startswith(('#','data:')):continue
  prefix='../src/' if f.name=='host.html' and '<base href="../src/">' in s else ''
  if f.name=='baseline.html' and href=='start.js':prefix='before/dist/'
  if f.name=='qa.html' and not (f.parent/href).exists():prefix='../dist/'
  p=(f.parent/prefix/unquote(href.split('#')[0].split('?')[0])).resolve()
  assert p.is_relative_to(repo) and p.exists(),(f,href)
  n+=1
for line in (case/'SHA256SUMS').read_text().splitlines():
 digest,p=line.split('  ',1)
 assert hashlib.sha256((case/p).read_bytes()).hexdigest()==digest,p
print('OK local paths',n,'external URL syntax only',web,'checksums and OOXML')

for item in json.loads((case.parent/'manifest.json').read_text())['cases']:
 if item['id']!='rm-exam':continue
 for key,v in item.items():
  if key not in ('title','id','status'):
   for path in (v if isinstance(v,list) else [v]):assert (case.parent/path).exists(),path
