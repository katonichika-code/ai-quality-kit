"""Python 3 + openpyxl + Node 24. Pass case-studies/rm-exam as argv[1]."""
from pathlib import Path
import io, re, subprocess, sys, base64
from openpyxl import load_workbook

html = (Path(sys.argv[1]) / "review6" / "RM-Review6.html").read_text(encoding="utf8")
scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
parts = ["window.fixture", "window.book=", "const Domain=", "const Demo=", "function resultBook(", "const workshop=", "const Pilot="]
src = ["global.window=global; const assert=require('node:assert/strict')"]
for tag in parts:
    (body,) = [s for s in scripts if tag in s]
    src.append(body)
src.append(r"""
const D=Domain, fresh=qs=>({id:uid(),qs,people:[],answers:[],runs:[],history:[],rev:0})
const revise=(e,change)=>{
 const q=copy(e.qs[0]); change(q)
 D.revise(e,{question:q,examId:e.id,rev:e.rev,qid:q.id,original:true,base:q.v}); e.rev++
}
const e=fresh([Pilot.question()]); Pilot.prepare(e)
const attempted=copy(e.answers[0])

assert.throws(()=>D.approve(attempted,e.qs[0]))
attempted.marks[1].support='。'
D.approve(attempted,e.qs[0])
console.error(attempted.state,attempted.marks.reduce((s,x)=>s+x.points,0))
const lower=a=>Object.assign(a.marks[1],{points:0,quote:''})
const base=copy(e.answers[0]); lower(base)
assert.throws(()=>D.approve(base,e.qs[0]),/修正理由/)
e.answers[0].memo='比較方法の記載を再確認';e.answers[0].state='保留'
const old=copy(e.answers)
revise(e,q=>q.criteria[1].name='仮説の検証')
assert.deepEqual(old.map(a=>a.marks),e.answers.map(a=>a.marks))
assert(e.answers.every(a=>a.state==='再確認'&&!a.proposal))
const a=e.answers[0]; lower(a); D.approve(a,e.qs[0]); assert.equal(a.memo,'')
console.error('rename: 12/12 carried, proposal removed, 2->0 accepted without memo')
const control=fresh(Demo.questions())
D.roster(control,fixture.people.map(p=>p.id),fixture.people.map(p=>[p.id,...p.texts]),control.qs.map(q=>q.id))
control.job=D.job(control); control.rev++
const out=Demo.output(control)
const seeded=copy(control), injected=copy(out)
Object.assign(injected.items[0].marks[2],{uncertain:false,reason:'検証方法まで明記されている'})
D.apply(seeded,injected)
const high=seeded.answers[0]
assert.throws(()=>D.approve(high,seeded.qs[0]),/満点条件/)
high.marks[2].support='。'
D.approve(high,seeded.qs[0])
console.error('punctuation',high.state,high.marks.reduce((s,x)=>s+x.points,0))
revise(control,q=>q.criteria[0].levels[0].text+='（追記）')
const before=copy(control.answers)
D.apply(control,out)
const report=control.runs.at(-1).report
assert.equal(report.filter(x=>x.status==='成功').length,12)
for(const [i,x] of control.answers.entries()){
 if(x.qid===control.qs[0].id){assert.deepEqual(x,before[i]);assert.equal(report[i].status,'変更済み')}
 else assert.equal(report[i].status,'成功')
}
console.error('in-flight rubric change: 12 unchanged, 12 applied')
function zeros(a){
 for(const m of a.marks) Object.assign(m,{points:0,quote:''})
 a.memo='合成試験の出力確認'; D.approve(a,e.qs[0])
}
assert.throws(()=>D.release(e))
e.answers.slice(1).forEach(zeros)
async function dump(){console.log(Buffer.from(await resultBook(e).arrayBuffer()).toString('base64'))}
;(async()=>{
 await dump()
 const other=copy(e.answers.slice(1))
 D.reset(e,a.id,false);e.rev++
 Object.assign(e.answers[0].marks[0],{points:a.marks[0].points,quote:a.marks[0].quote})
 lower(e.answers[0]); D.approve(e.answers[0],e.qs[0])
 assert.deepEqual(other,e.answers.slice(1))
 assert.equal(e.history[0].answers[0].proposal[1].points,2)
 await dump()
})()
""")
result = subprocess.run(["node", "-"],input="\n;\n".join(src),text=True,stdout=subprocess.PIPE,check=True)
def detail(encoded):
    wb=load_workbook(io.BytesIO(base64.b64decode(encoded)))
    data=list(wb["明細"].values)
    return [dict(zip(data[0], row)) for row in data[1:]]
before, after = map(detail,result.stdout.splitlines())
cols=['直前の基準版','前版の案','前版の引用（案）','前版の判断メモ','前版のモデル']
assert before[1]['評点']==0 and before[1]['採点方式・モデル']=='手動'
assert before[1]['直前の基準版']==1 and before[1]['前版の案']==2
assert all(before[1][c] for c in cols) and all(not after[1][c] for c in cols)
assert [r['評点'] for r in before]==[r['評点'] for r in after]
assert after[3]['直前の基準版']==1
for rows in [before,after]:
    print({c:rows[1][c] for c in ['受験番号','基準版',*cols]})
