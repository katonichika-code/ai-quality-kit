from openpyxl import load_workbook
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import check_output
import sys
def rows(v):
 return list(load_workbook('proof/work6/06-v%d.xlsx'%v,data_only=True)['明細'].values)[1:]
old,new=rows(1),rows(2)
assert len(old)==len(new)==24
for a,b in zip(old,new):
 assert a[5:9]==b[5:9] and a[4]==1 and b[4]==2
 assert b[20:25]==(1,a[14],a[16],a[13],a[17]),(a,b)
print('PASS previous version/model/memo/proposed score and citation',len(new))
with TemporaryDirectory() as d:
 p=Path(d)/'job.json'
 check_output([sys.executable,'lab/live.py','build',str(p)])
 for m in ['model-A','model-B']:
  t=check_output([sys.executable,'ai/run.py',str(p),'--model',m]).decode()
  assert '通信なし' in t
  sys.path.insert(0,'ai')
  import run
  calls=[]
  def fake(body):
   calls.append(body['model'])
   return {}
  out,counts=run.process(run.load(p.read_bytes()),m,fake)
  assert calls==[m]*12 and counts['model']==out['model']==m
  print('model dry-run',m)
