from pathlib import Path
import json
def load(n):return json.loads(Path('lab/'+n+'.json').read_text())
A,B,C,D,E,X,T=map(load,['A','B','C','D','E','common','answers'])
assert X==json.loads(Path('controls/input.json').read_text())
def compare(name,est,ref=A):
 assert len(est)==len(ref)==12
 delta=[a-b for s,r in zip(est,ref) for a,b in zip(s['p'],r['p'])]
 print(name,'item',delta.count(0),'/24','MAE',round(sum(abs(sum(a['p'])-sum(b['p'])) for a,b in zip(est,ref))/12,3),'over',sum(d>0 for d in delta),'under',sum(d<0 for d in delta),'major',sum(abs(d)==2 for d in delta))
 if all('z' in u for u in est):
  quotes=[z in t for x,t in zip(est,T) for z in x['z'] if z]
  print('nonempty quotes',sum(quotes),'/',len(quotes))
def flag(name,x,flags):
 bad={i for i,(a,b) in enumerate(zip(A,x)) if a['p']!=b['p']}
 match=len(bad&flags)
 print(name,'flagged',len(flags),'detected',match,'/',len(bad),'extra',len(flags)-match,'/',len(flags))
for n,x in [('A',A),('B',B),('B_with_control',X),('C',C),('D_control_review',D),('E_repeat',E)]:compare(n,x)
compare('B-E',B,E)
for x in [B,X]:
 flags={i for i,s in enumerate(x) if s['u']}
 flag('self',x,flags)
 flag('independent disagreement',x,{i for i,(s,r) in enumerate(zip(x,E)) if s['p']!=r['p']})
 if x==X:compare('F_control',[D[i] if i in flags else s for i,s in enumerate(x)])
print('reviewer accepts reasons on controlled set',sum(sum(x['valid']) for x in D),'/24')
if Path('lab/R.json').exists():
 print('rubric revision (not accuracy)',[(i+1,a['p'],b['p']) for i,(a,b) in enumerate(zip(A,load('R'))) if a['p']!=b['p']])
