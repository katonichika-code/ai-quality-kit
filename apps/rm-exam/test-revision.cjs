const test=require('node:test'), assert=require('node:assert/strict')
global.XLSX=require('./vendor/xlsx.js')
require('./io.js');require('./engine.js');require('./revision.js');require('./sample.js')
test('copy only approved content; keep former sitting and comparison unchanged',()=>{
 const x=sample(), a=x.answers[0]
 RM.decide(x,a,a.proposal.marks,'確認済み','担当')
 x.ratings=[{by:'演習'}];x.draft={title:'未承認'}
 const y=Revision.carry(x,'次回')
 assert.deepEqual([y.roster,y.jobs,y.answers,y.ratings,y.draft],[[],[],[],undefined,undefined])
 assert.notEqual(y.id,x.id)
 const q=structuredClone(y.questions[0])
 q.criteria[1].levels[1]='正しい数値の列挙も可'
 RM.approve(y,q,'条件の追加')
 assert.equal(Revision.report(y)[1][6],'変化の解釈・1点')
 assert.equal(x.questions[0].version,1)
 assert.equal(x.answers[0].state,'確定')
 x.questions[0].title='後日変更'
 assert.notEqual(y.source.questions[0].title,x.questions[0].title)
})
test('six subject revision and exact XLSX readback',()=>{
 const x=Revision.training(), y=Revision.carry(x,'今回')
 assert.equal(new Set(y.questions.map(q=>q.subject)).size,6)
 const q=structuredClone(y.questions[4])
 q.caseText=q.caseText.replace('7月末','8月末')
 q.example=q.example.replace('7月末','8月末')
 q.criteria[1].levels[1]=q.criteria[1].levels[1].replace('7月末','8月末')
 RM.approve(y,q,'入金月を修正')
 assert.equal(Revision.related(y,q).length,5)
 const report=Revision.report(y)
 assert.deepEqual(report.slice(1).filter(r=>r[6]!=='継承').map(r=>r[6]),['事例・資料','解答例','必要期間・1点'])
 assert.equal(report.filter(r=>r[6]==='継承').length,5)
 const bytes=Sheets.write({差分:report})
 const grid=Sheets.read(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 assert.deepEqual(grid,report.map(r=>r.map(String)))
 const z=Revision.carry(y,'次々回')
 assert.equal(Revision.report(z).filter(r=>r[6]==='継承').length,6)
})
test('all subjects – file mapping through release; choice once',()=>{
 const y=Revision.carry(Revision.training(),'第2回')
 const grid=[['受験番号','選択点',...y.questions.map(q=>q.title)],['001','10',...y.questions.map(q=>q.example)]]
 RM.intake(y,Sheets.parse(grid,{person:0,choice:1,questions:Object.fromEntries(y.questions.map((q,i)=>[q.id,i+2]))},y.questions))
 const job=RM.job(y)
 assert.equal(job.questions.length,6)
 for(const a of y.answers){
  const q=RM.question(y,a.qid)
  RM.decide(y,a,q.criteria.map(c=>({cid:c.id,score:1,quote:a.text})),'合成データで集計を検算','演習')
 }
 const result=RM.release(y)
 assert.deepEqual(result.得点[1],['001',10,2,2,2,2,2,2,12,22])
 assert.equal(result.明細.length,13)
})
