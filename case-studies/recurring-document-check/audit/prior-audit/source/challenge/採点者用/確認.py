"""Judge-only fixture regression. Browser import mapping is a separate test."""
import csv,json,subprocess,sys
from pathlib import Path
import openpyxl
root=Path(__file__).resolve().parents[1]
wb=openpyxl.load_workbook(root/'受領確認票.xlsx',read_only=True,data_only=True)
rows=list(wb['確認表'].iter_rows(min_row=4,values_only=True))
rules=[dict(id=i,label=l,type=t,a=a,b=b or '',important=w=='重要') for i,l,w,t,a,b,_ in rows]
assert len(rules)==9==len(set(r['id'] for r in rules))
expected=list(csv.DictReader((root/'採点者用/期待値.csv').open(encoding='utf-8-sig')))
engine=Path(sys.argv[1] if len(sys.argv)>1 else 'engine.js').resolve()
docs={}
for step in ['初回','再提出']:
 for p in sorted((root/step).glob('*.txt')):
  docs[p.name]=p.read_text(encoding='utf-8')
 js="""const fs=require('node:fs'),{judge}=require(process.argv[1]);let {docs,rules}=JSON.parse(fs.readFileSync(0,'utf8'));console.log(JSON.stringify(rules.map(r=>judge(r,docs))))"""
 raw=json.dumps(dict(docs=[dict(name=k,text=v) for k,v in docs.items()],rules=rules))
 actual=json.loads(subprocess.check_output(['node','-e',js,str(engine)],input=raw,text=True))
 assert len(actual)==len(rules)==len(expected)
 for rule,result,row in zip(rules,actual,expected):
  assert rule['id']==row['番号']
  assert result['status']==row[step],(step,rule['id'],result)
  for e in result['evidence']: assert e['quote'] in docs[e['name']].splitlines()
 print(step,'9/9 direct judge', [r['status'] for r in actual])
