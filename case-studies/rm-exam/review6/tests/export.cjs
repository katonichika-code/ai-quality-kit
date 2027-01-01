// Execute actual business logic, output adapter and XLSX serializer without a DOM.
const fs=require('fs'),path=require('path'),assert=require('assert/strict')
global.window=global
const code=['cases','domain','demo','excel','exchange'].map(n=>fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8')).join('\n;\n')
const {Domain:D,Demo,resultBook}=Function(code+';return {Domain,Demo,resultBook}')()
const write=async(e,n)=>fs.writeFileSync(path.join(__dirname,'../evidence',n+'.xlsx'),Buffer.from(await resultBook(e).arrayBuffer()))
const base=(id,qs)=>({id,rev:2,qs,people:[],answers:[],history:[],runs:[]})
async function test(){
 let e=base('EX-12',Demo.questions())
 D.roster(e,fixture.people.map(x=>x.id),fixture.people.map(x=>[x.id,...x.texts]),e.qs.map(q=>q.id))
 e.job=D.job(e);e.rev++;D.apply(e,Demo.output(e))
 assert.equal(e.runs[0].report.filter(r=>r.status==='成功').length,24)
 let a=e.answers[0]
 assert.equal(a.marks[2].points,2)
 assert.throws(()=>D.approve(a,e.qs[0]))
 a.marks[2].points=1;a.memo='資料名のみで比較方法の記述なし';a.state='保留'
 for(let x of e.answers.slice(1)){if(x.marks[2].points===2)x.marks[2].support=x.marks[2].quote;if(x.marks[2].support)x.memo='同一文中に資料名と比較方法がある';D.approve(x,e.qs.find(q=>q.id===x.qid))}
 assert.throws(()=>resultBook(e));D.approve(a,e.qs[0])
 await write(e,'sample24')
 console.log('PASS sample hold and correction, 24 approvals')
 const C=(id,name,n,step=1)=>({id,name,levels:Array.from({length:n+1},(_,i)=>({points:i*step,text:name+'の要素'+i+'件'}))})
 const Q=(id,title,criteria)=>({id,title,v:1,criteria,info:'運送業者。仕入単価100円から120円。保有台数は変わらず。',prompt:title+'への影響を示し、追加資料を具体化してください。',model:'便別の運賃、燃料単価と走行距離の前年差を比較して試算する。'})
 e=base('EX-500',[Q('fuel','燃料費',[C('c','計算',2,2),C('b','資料',1,2)]),Q('fleet','稼働率',[C('d','仮説',1),C('e','確認',2)]),Q('fee','運賃改定',[C('a','提案',3)])])
 e.qs.forEach(D.question)
 const ids=Array.from({length:500},(_,i)=>('00000'+(i+1)).slice(-5)),order=['fleet','fee','fuel']
 function T(q,p){return q+'　回答 '+p+'\n① 仕入単価\t20%上昇。\n\n② 月次の走行距離と単価を比較する。\n'+'運賃改定前後を便別に分け、交渉状況を確認する。'.repeat(12)}
 D.roster(e,ids,ids.map(p=>[p,...order.map(q=>T(q,p))]),order)
 for(let a of e.answers){
   let i=Number(a.person)-1
   for(let m of a.marks){
     m.points={a:i%4,b:i%2*2,c:i%3*2,d:(i+1)%2,e:(i+2)%3}[m.cid]
     m.quote=['a','c','d'].includes(m.cid)?'仕入単価':'走行距離'
   }
   D.approve(a,e.qs.find(q=>q.id===a.qid))
 }
 const old=structuredClone(e)
 const changed=structuredClone(e.qs[0]);changed.criteria.reverse();changed.criteria[1]=C('c','変動の計算',5,2)
 D.revise(e,{examId:e.id,qid:'fuel',original:old.qs[0],rev:e.rev,base:1,question:changed})
 assert.throws(()=>resultBook(e))
 e.qs.unshift(e.qs.pop());e.rev=8
 for(let [n,a] of e.answers.entries()){
   if(a.qid!=='fuel'){assert.deepEqual(a,old.answers[n]);continue}
   assert.equal(a.id,old.answers[n].id);assert.equal(a.text,old.answers[n].text)
   assert.equal(a.marks[1].points,null);assert.deepEqual(a.marks[0],old.answers[n].marks[1])
   a.marks[1].points=((Number(a.person)-1)%6)*2;a.marks[1].quote='仕入単価'
   D.approve(a,e.qs[1])
 }
 assert.deepEqual(e.history[0],{q:old.qs[0],answers:old.answers.filter(a=>a.qid==='fuel')})
 console.log('PASS 500 old versions retained, 1000 unaffected answers identical, modified criterion cleared, unmodified marks retained by ID, release blocked until reapproval')
 await write(e,'shipping500')
}
test().catch(e=>{console.error(e);process.exitCode=1})
