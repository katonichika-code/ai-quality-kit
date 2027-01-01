"""Read back actual browser downloads; independent inputs (not self-derived expectations)."""
import csv,json,pathlib,openpyxl
root=pathlib.Path(__file__).resolve().parents[1]; e=root/'evidence'
def j(n):return json.loads((e/n).read_text())
def expect(q,msg):
 print(('PASS' if q else 'FAIL')+' '+msg)
 if not q: failures.append(msg)
failures=[]
ids=[r['ID'] for r in csv.DictReader((root/'inputs/202.tsv').open(),delimiter='\t')]
before=j('B-initial.json')[1:]; after=j('B-final.json')[1:]
for name,x in [('initial',before),('final',after)]:
 expect(len(x)==len(ids)==202 and len({r[0] for r in x})==202 and {r[0] for r in x}==set(ids),name+' independent IDs 202/202, unique')
expect([(r[0],r[3]) for r in before if r[3]!='適合']==[('S-489','不備')],'initial only S-489 non-fit')
expect(all(r[3]==r[4]=='適合' for r in after),'final 202 fit')
expect([r[0] for r,s in zip(before,after) if r[3]!=s[3]]==['S-489'],'only expected verdict changed')
wb=openpyxl.load_workbook(root/'outputs/B-final.xlsx')
x=[[str(v) if v is not None else '' for v in r] for r in wb.active.values]
dom=j('B-final.json')
expect(x==dom,f'Excel = DOM all {len(dom)-1} x {len(dom[0])} cells (empty normalized)')
rec=j('B-record.json')
expect(len(rec['runs'])==2 and rec['lock']=='確定' and rec['title']=='追加監査B','JSON case/2 runs/finalized')
expect([r['rule']['id'] for r in rec['rows']]==[r[0] for r in after],'JSON ID sequence matches DOM')
for i,row in enumerate(rec['rows']):
 d=after[i]; a=row['auto']
 assert a['status']==d[3] and a['reason']==d[7]
 assert '\n'.join(v['name']+' v'+str(next(z['v'] for z in rec['docs'] if z['name']==v['name']))+'　'+v['quote'] for v in a['evidence'])==d[8]
 expectval=95 if row['rule']['id']=='S-489' else 80
 assert str(expectval) in a['evidence'][0]['quote']
 assert rec['v']==1 and d[9:] == ['v1','追加監査B','2','監査再鑑者','']
print('PASS 202 JSON values, quotes, docs v2, basis v1, case title, run 2, approver')
a=j('A-initial.json')[1:]; a2=j('A-revised.json')[1:]
expect(dict((r[0],r[3]) for r in a)=={'K-81':'不備','K-02':'矛盾','K-99':'矛盾','M-70':'適合','Z-06':'対象外','Z-11':'資料不足','P-42':'専門判断'},'A initial configured outcomes')
expect(dict((r[0],r[3]) for r in a2)=={'K-81':'適合','K-02':'適合','K-99':'適合','M-70':'適合','Z-06':'対象外','Z-11':'適合','P-42':'専門判断'},'A revised expected configured outcomes')
expect(j('A-revised.json')==j('A-after-B.json'),'A unchanged after B finalized and switch')
if failures:raise SystemExit(1)
