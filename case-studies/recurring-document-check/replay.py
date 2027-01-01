"""Public replay. Never rewrite the archived sources or results."""
from pathlib import Path
import tempfile,shutil,subprocess,sys,json,re,hashlib
base=Path(__file__).resolve().parent
def run(d,*args,expected=0):
 p=subprocess.run(args,cwd=d,capture_output=True,text=True)
 out=p.stdout+p.stderr
 print(d.name, *args, 'exit',p.returncode,flush=True)
 if p.returncode!=expected:raise RuntimeError(out)
 return out
def validate():
 for p in base.parent.rglob('*.md'):
  for x in re.findall(r'\]\(([^)]+)\)',p.read_text()):
   if x.startswith(('http:','https:','#')):continue
   if not (p.parent/x.split('#')[0]).exists():raise ValueError((p,x))
 for line in (base/'SHA256SUMS').read_text().splitlines():
  h,f=line.split('  ',1)
  if hashlib.sha256((base/f).read_bytes()).hexdigest()!=h:raise ValueError(f)
 print('Relative links and checksums OK')
if (base/'SHA256SUMS').exists():validate()
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp)/'archive'
 shutil.copytree(base,root)
 a=root/'audit'; b=root/'phase2'
 for d in (root/'v1',root/'v2',a/'prior-audit/source'):
  f=d/('Sashie.html' if d.name=='v1' else 'SashieFlow.html')
  old=f.read_bytes()
  run(d,sys.executable,'build.py')
  assert f.read_bytes()==old,d
  for f in sorted(d.glob('*-test.cjs')):run(d,'node',f.name)
 for t in ('faults','pdf-probe'):run(a,'node','tests/'+t+'.cjs')
 print(run(a,sys.executable,'tests/verify.py')[-300:])
 print(run(b,'node','tests/old.cjs')[:600])
 print(run(b,'node','tests/check.cjs'))
 print(run(b,sys.executable,'-B','tests/test_bridge.py'))
 for first in (False,True):
  if first:shutil.copyfile(b/'proof/core-first.txt',b/'app/core.js')
  result=run(b,'node','tests/blind.cjs',expected=int(first))
  print(result)
  gold=(b/'proof'/('blind.log' if first else 'blind-after.log')).read_text()
  assert result.strip()==gold.strip()
 print('Replay complete, including expected historical failures')
