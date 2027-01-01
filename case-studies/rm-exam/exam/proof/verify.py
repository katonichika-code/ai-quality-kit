import json,subprocess,openpyxl
p=json.loads(subprocess.check_output(['node','-e',"global.window=global;require('./app/cases');console.log(JSON.stringify(fixture.people))"]))
book=openpyxl.load_workbook('proof/result.xlsx',data_only=True)
r=list(book.worksheets[0].values)[1:]
d=list(book.worksheets[1].values)[1:]
assert len(r)==12 and len(d)==96
for j,u in enumerate(p):
 totals=list(map(sum,u['marks']))
 assert tuple(r[j])==(u['id'],*totals,sum(totals),16)
 for k,m in enumerate(u['marks']):
  for n,x in enumerate(m):
   rid,q,v,label,score,cap,z,memo=d[j*8+k*4+n]
   assert (rid,q,v,score,cap,z or '')==(u['id'],k+1,1,x,2,u['evidence'][k][n])
print('PASS 12 IDs, 24 totals, 96 items, versions, points, quotes; 12 full totals')
