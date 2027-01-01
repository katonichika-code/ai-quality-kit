// Run from rm6 with Node 22+ and Python with openpyxl. No external model calls.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..'),out=path.join(root,'proof/work6')
fs.mkdirSync(out,{recursive:true})
const save=(n,x)=>fs.writeFileSync(path.join(out,n),x)
const [q,texts,A,B]=['lab/q','lab/answers','lab/A','controls/input'].map(n=>require(path.join(root,n+'.json')))
const proof='具体的な比較方法',note='答案1の「最近の受注状況」では比較対象が分からない。次回は記録の比較軸、相手、質問内容を分けて確認する。'
const support={3:'両期の日報と請求明細を突合し、平日の短距離運行日の割合と日額を比べる。',5:'前期と当期の車番別日報を請求データに結び、同じ月、同じ曜日で朝夕両方を走った台日の割合と片方だけの日の売上を比較する。',8:'両期の契約書と日報で同じ車種・行程の料金を照合し、半日利用だけで終わる台日の構成比を比較する。',10:'両期の顧客別契約書と請求書を突き合わせ、同じ行程、同じ車種で実収額を比べたい。',11:'両期の日報と案件別収支表を継続分と新規分に分け、台日別の収支を比べる。'}
function setup(modern){
 const code=['domain','excel','exchange','application','pages','review'].map(n=>fs.readFileSync(path.join(root,modern?'src':'baseline/src',n+'.js'),'utf8')).join('\n;\n')
 // Substitute only the browser shell and persistence. Use the actual save/hold/note handlers.
 return Function('note',`
 const document={addEventListener(){}},window={addEventListener(){}},location={search:''},sessionStorage={getItem(){}}
 const $=()=>({value:note}),notify=()=>{},Store={put:async a=>{a.rev++;return structuredClone(a)}}
 `+code+`
 const book=window.book
 render=()=>{}
 V.qid='bus'
 E={id:'EX',rev:0,qs:[],people:[],answers:[],history:[],runs:[],notes:[],logs:[]}
 return {get e(){return E},Domain,resultBook,write,noteSave,setMark,saveMark,incomingAI}
 `)(note)
}
async function replay(mode){
 const modern=mode===6,ai=mode!==4,h=setup(modern),{Domain:D,write,setMark,saveMark}=h
 const question={...q,title:'青葉観光',id:'bus',v:1,criteria:q.criteria.map((c,i)=>({name:c.name,id:'c'+i,levels:c.levels.map((text,points)=>({points,text}))}))}
 if(modern)question.criteria[1].proof=proof
 await write('設問登録',e=>D.revise(e,{question,qid:'bus',rev:e.rev,examId:e.id}))
 const ids=texts.map((_,i)=>String(i+1))
 await write('受付',e=>D.roster(e,ids,texts.map((t,i)=>[ids[i],t]),['bus']))
 const log={mode,requests:0,reissued:0,initialMissing:[],rounds:[]}
 async function request(){
  await write('採点依頼',e=>{e.job=D.job(e)})
  const {jobId,examId,rev,answers}=D.request(h.e)
  log.requests+=answers.length
  return new Blob([JSON.stringify({jobId,examId,rev,model:'固定案',items:answers.map(({id,v,qid,text},i)=>{
   assert.equal(text,texts[i])
   return {id,v,qid,qv:1,marks:B[i].p.map((points,j)=>({cid:'c'+j,points,quote:B[i].z[j],reason:B[i].r[j],uncertain:B[i].u}))}
  })})])
 }
 if(ai){
  let file=await request()
  await h.noteSave()
  if(!modern){
   await assert.rejects(h.incomingAI(file),/採点依頼/)
   assert(h.e.answers.every(a=>a.state==='未採点'))
   file=await request();log.reissued=12
  }
  await h.incomingAI(file)
  assert.equal(h.e.runs[0].report.filter(x=>x.status==='成功').length,12)
  const first=structuredClone(h.e.answers[0])
  assert.deepEqual(D.flags(first),[])
  if(modern){
   log.initialMissing=h.e.answers.filter(a=>D.missing(a,question).length).map(a=>a.person)
   assert.throws(()=>D.approve(first,question),/具体的な比較方法/)
   first.marks[1].support=B[0].z[1]
   assert.throws(()=>D.approve(first,question),/同じ/)
   first.memo='両方の要件を満たすと判断'
   D.approve(first,question) // counterexample, isolated clone
  }else D.approve(first,question)
 }else await h.noteSave()
 const firstId=h.e.answers[0].id
 setMark(firstId,null,null,'比較方法と質問内容を再確認')
 await saveMark(firstId,'保留')
 assert.equal(h.e.answers[0].state,'保留')
 for(let ver of [1,2]){
  const r={ver,points:0,quotes:0,memos:0,support:0,approvals:0}
  if(ver===2){
   const revised=structuredClone(question)
   revised.criteria[0].levels[2].text+='9.5万円は9万5千円と同義。'
   const old=h.e.answers
   await write('改訂',e=>D.revise(e,{question:revised,original:question,base:1,rev:e.rev,examId:e.id,qid:'bus'}))
   assert.deepEqual(h.e.history.at(-1).answers,old)
   h.e.answers.forEach((a,i)=>{
    assert.equal(a.state,'再確認');assert.equal(a.marks[0].points,null);assert.equal(a.marks[0].quote,'')
    assert.deepEqual(a.marks[1],old[i].marks[1]);assert(!a.memo&&!a.proposal)
   })
   assert.throws(()=>h.resultBook(h.e),/未確定/)
  }
  for(let i of [...Array(11)].map((_,n)=>n+1).concat(0)){
   if(!i)assert.throws(()=>h.resultBook(h.e),/未確定/)
   const a=h.e.answers[i]
   for(let [j,m] of a.marks.entries()){
    let z=m.quote
    if(m.points!==A[i].p[j]){
     setMark(a.id,m.cid,'points',A[i].p[j]);r.points++
     if(!A[i].p[j])z=''
    }
    if(z!==B[i].z[j]){setMark(a.id,m.cid,'quote',B[i].z[j]);r.quotes++}
    if(modern&&j===1&&A[i].p[1]===2&&!m.support){
     setMark(a.id,m.cid,'support',support[i+1]);r.support++
    }
   }
   setMark(a.id,null,null,A[i].r);r.memos++
   await saveMark(a.id,'確定');r.approvals++
  }
  log.rounds.push(r)
  D.release(h.e).flat().forEach((a,i)=>{
   assert.equal(a.text,texts[i]);assert.equal(a.memo,A[i].r)
   assert.deepEqual(a.marks.map(m=>m.points),A[i].p);assert.deepEqual(a.marks.map(m=>m.quote),B[i].z)
   if(ai&&ver===1)assert.deepEqual(a.proposal.map(m=>m.uncertain),[B[i].u,B[i].u])
  })
  save('0'+mode+'-v'+ver+'.xlsx',Buffer.from(await h.resultBook(h.e).arrayBuffer()))
 }
 assert.deepEqual(h.e.notes,[{id:'bus',note}])
 save('0'+mode+'.json',JSON.stringify(h.e,null,2))
 return log
}
;(async()=>{
 const logs=[]
 for(let mode of [4,5,6])logs.push(await replay(mode))
 require('child_process').execFileSync('python',['-c',`
import json,openpyxl
from pathlib import Path
def read(n): return json.loads(Path(n+'.json').read_text(encoding='utf8'))
A,B,T=map(read,['lab/A','controls/input','lab/answers'])
assert len(A)==len(B)==len(T)==12
assert sum(sum(b['p']) for b in B)==20
for m in [4,5,6]:
 e=read(f'proof/work6/0{m}')
 for v in [1,2]:
  wb=openpyxl.load_workbook(f'proof/work6/0{m}-v{v}.xlsx',data_only=True)
  result=list(wb['得点'].values)[1:]
  rows=list(wb['明細'].values)[1:]
  assert len(rows)==24 and len(result)==12 and sum(r[2] for r in result)==18
  for i,(a,b,t) in enumerate(zip(A,B,T)):
   assert result[i]==(str(i+1),sum(a['p']),sum(a['p']),4)
   for j in [0,1]:
    r=rows[2*i+j]
    assert (r[2],r[4],r[5],r[7],r[8],r[10],r[12] or '',r[13])==(str(i+1),v,e['answers'][i]['id'],t,'c'+str(j),a['p'][j],b['z'][j],a['r'])
    if m!=4 and v==1: assert (r[14],r[15],r[16] or '',r[17])==(b['p'][j],b['r'][j],b['z'][j],'固定案')
    else: assert not any(r[14:17]) and r[17]=='手動'
    if m==6:
     assert (r[18] or '')==('具体的な比較方法' if j else '')
     assert bool(r[19])==(j==1 and a['p'][j]==2) and (r[19] or '') in t
print('PASS 6冊、得点72行・明細144行')
`],{cwd:root,stdio:'inherit'})
 save('metrics.json',JSON.stringify(logs,null,2));console.log(JSON.stringify(logs))
})().catch(err=>{console.error(err);process.exitCode=1})
