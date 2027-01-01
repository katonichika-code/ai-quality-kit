from pathlib import Path
import json,subprocess,tempfile,openpyxl
root=Path(__file__).resolve().parents[1]
refs=json.loads(subprocess.check_output(['node','-e','global.window={};require("./app/cases.js");console.log(JSON.stringify(window.fixture.people.slice(0,3)))'],cwd=root))
ai=json.loads((root/'ai.json').read_text())
def flat(x):return sum(x,[])
def check(path):
 w=openpyxl.load_workbook(path)
 s=w['採点台帳']
 out={}
 for i,p in enumerate(refs,7):
  row=[c.value for c in s[i]]
  assert row[1]==p['id'] and row[12].startswith('=IF') and row[13].startswith('=IF')
  if row[2:4]!=['確定']*2 or None in row[4:12]:continue
  assert row[4:12]==flat(p['marks']) and json.loads(row[15])==p['evidence']
  out[p['id']]=row[4:12]
 assert all(s.cell(i,2).value is None for i in range(10,107))
 return out
report=['# 同じ6答案を2通りで台帳に転記','',
'架空の3人のみ。数値・仮説・検証・提案の順。手入力相当は教材の想定値をセル単位で再入力する対照で、人による独立採点ではない。汎用AIは設問・模範解答・基準・原文のみを先に読んで採点し、ai.json に保存後、教材と比較した。再実行時はこの結果を使う。','',
'|方式|評点一致|原文引用一致|該当記述なし|要修正 点／引用|途中の未完人数→最終|合計 R-001／002／003|両問1点以下の人数（4観点順）|','|---|---|---|---|---|---|---|---|']
for label,src in [('手入力相当',refs),('汎用AI転記',ai)]:
 w=openpyxl.load_workbook(root/'before/対照業務.xlsx')
 s=w['採点台帳']
 for i in range(7,107):
  for j in [*range(2,13),*range(15,20)]:s.cell(i,j).value=None
 dm=de=quotes=0
 with tempfile.TemporaryDirectory() as d:
  path=Path(d)/'test.xlsx'
  for i,(a,p) in enumerate(zip(src,refs,strict=True),7):
   assert a['id']==p['id']==w['原文'].cell(i+4,2).value
   assert p['texts']==[w['原文'].cell(i+4,j).value for j in (3,4)]
   s.cell(i,2,a['id'])
   for j,(x,y) in enumerate(zip(flat(a['marks']),flat(p['marks']),strict=True)):
    dm+=x!=y
    s.cell(i,j+5,x)
   for j,(x,y) in enumerate(zip(flat(a['evidence']),flat(p['evidence']),strict=True)):
    de+=x!=y
    if x:
     assert x in p['texts'][j//4]
     quotes+=1
   s.cell(i,16,json.dumps(a['evidence'],ensure_ascii=False))
   s.cell(i,15,label)
   s.cell(i,3,'確定')
   if i!=9:s.cell(i,4,'確定')
  w.save(path)
  pre=check(path)
  assert list(pre)==['R-001','R-002']
  s.cell(9,4,'確定')
  w.save(path)
  out=check(path)
  assert len(out)==3
  totals='／'.join(str(sum(x)) for x in out.values())
  weak='／'.join(str(sum(x[j]<=1 and x[j+4]<=1 for x in out.values())) for j in range(4))
  report.append(f'|{label}|{24-dm}/24|{quotes-de}/{quotes}|{24-quotes}|{dm}／{de}|{3-len(pre)}→{3-len(out)}|{totals}|{weak}|')
report+=['','## 再読込後の内容','']
for id,x in out.items():report.append(f"- {id}　問1 {x[:4]}　問2 {x[4:]}　計{sum(x)}")
report+=['','R-003の問1検証は記述なしで0点。引用欄は空文字。検証で両問1点以下はR-001とR-003。','',
'## 検証範囲','',
'python proof/excel.py で再実行（Node.js と openpyxl が必要）。既存台帳の入力欄をクリアし、点をE〜L列、引用をP列に記録。一時xlsxを保存・再読込し、R-003の問2状態を意図的に空欄にした段階と確定後を照合した。未完は自然発生したミスではない。要修正は教材との差分数。個別の引用は ai.json 参照。','',
'Excel本体の操作、再計算、表示、所要時間は未検証。M・N列の式の存在を確認し、対象抽出・合計・弱点人数は再読込したセルからPythonで別計算した。Excelの計算結果との一致までは確認していない。3人の教材上の一致から実務精度・時間短縮・製品優位は推定できない。']
Path(__file__).with_name('Excel.md').write_text('\n'.join(report)+'\n')
