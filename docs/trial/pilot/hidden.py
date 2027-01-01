import subprocess, json,tempfile,pathlib
p={'none':[],'two':[['1','go','r'],['2','go','r']]}
for script in ['a.py','b.py']:
 with tempfile.TemporaryDirectory() as d:
  def run(e,x):
   f=pathlib.Path(d)/'e.json';g=f.with_name('x.json')
   f.write_text(json.dumps(e));g.write_text(json.dumps(x))
   return subprocess.run(['python',script,str(f),str(g)],capture_output=True).returncode
  print(script,[run(e,x) for e,x in [(p,p),(p,dict(p,two=p['two'][::-1])),(p,{'two':p['two']}),(p,dict(p,two=p['two'][:1]*2)),(p,dict(p,two=[['1','go','r2'],p['two'][1]])),({'x':[]},{'x':[]}),({},{}),({'x':[['','a','r']]},{'x':[['','a','r']]}),({'x':[['1','go','r']]*2},{'x':[['1','go','r']]*2})]])
