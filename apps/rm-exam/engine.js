// Domain boundaries. No DOM, storage or model dependencies.
globalThis.RM=(()=>{
const id=()=>crypto.randomUUID(), clone=structuredClone, now=()=>new Date().toISOString()
const has=x=>typeof x==='string'&&x.trim().length>0
function check(ok,msg){if(!ok)throw Error(msg)}
const sum=ms=>ms.reduce((n,m)=>n+m.score,0), max=q=>q.criteria.reduce((n,c)=>n+c.levels.length-1,0)
const question=(s,qid)=>s.questions.find(q=>q.id===qid)
function start(name){check(has(name),'試験名を入力してください');return {id:id(),name,questions:[],versions:[],roster:[],answers:[],events:[],jobs:[],created:now()}}
function event(s,type,detail){s.events.push({at:now(),type,detail})}
function validate(q){
 check(has(q.id),'設問IDが必要です')
 check([q.subject,q.title,q.caseText,q.prompt,q.example].every(has),'科目、設問名、事例、問題文、解答例を入力してください')
 check(q.criteria.length&&new Set(q.criteria.map(c=>c.id)).size===q.criteria.length,'項目IDが重複しています')
 for(let c of q.criteria)check(has(c.id)&&has(c.name)&&c.levels.length>=2&&c.levels.every(has)&&new Set(c.levels.map(x=>x.trim())).size===c.levels.length,'項目名と各点の異なる条件を入力してください')
 check(new Set(q.criteria.map(c=>c.name.trim())).size===q.criteria.length,'採点項目名が重複しています')
 for(let a of q.anchors||[])check(has(a.text)&&a.expected.length===q.criteria.length&&a.expected.every((p,i)=>Number.isInteger(p)&&p>=0&&p<q.criteria[i].levels.length),'試行答案と項目別の点数を確認してください')
}
function archive(a,why){
 check(has(why),'変更理由が必要です')
 a.history.push(clone({at:now(),version:a.version,why,proposal:a.proposal,final:a.final,state:a.state,hold:a.hold}))
 delete a.working;a.generation++;a.proposal=null;a.final=null;a.hold='';a.state='未採点';delete a.error
}
function approve(s,d,note){
 const q=clone(d),old=question(s,q.id)
 validate(q);check(has(note),'合意内容を記録してください')
 check(!s.questions.some(x=>x.id!==q.id&&x.title.trim()===q.title.trim()),'設問名は試験内で一意にしてください')
 check(old?old.version===q.version:!q.version,'元の設問版が変わりました')
 if(s.roster.length)check(old&&['caseText','prompt','subject','title'].every(k=>q[k]===old[k]),'受付後の出題変更は新しい試験で行ってください')
 const diff=old&&JSON.stringify([old.criteria,old.example])!==JSON.stringify([q.criteria,q.example])
 if(old&&s.roster.length)check(diff,'採点条件の変更がありません')
 q.version=(old?.version||0)+1;q.note=note;q.at=now()
 if(old)s.questions[s.questions.indexOf(old)]=q;else s.questions.push(q)
 s.versions.push(clone(q))
 for(let a of s.answers.filter(a=>a.qid===q.id)){archive(a,note);a.version=q.version}
 event(s,'基準承認',q.title+' v'+q.version+'　'+note)
}
function intake(s,rows){
 check(!s.roster.length&&s.questions.length&&rows.length,'空の試験か受付済みです')
 const key=p=>p.normalize('NFKC').trim().toUpperCase()
 check(rows.every(r=>has(r.person)&&Number.isFinite(r.choice)&&r.choice>=0)&&new Set(rows.map(r=>key(r.person))).size===rows.length,'受験番号の重複・選択点を確認してください')
 const answers=rows.flatMap(r=>s.questions.map(q=>{
 const text=r.texts[q.id];check(has(text),'空欄があります。白紙は［白紙］と指定してください')
 return {id:id(),person:r.person,text,qid:q.id,version:q.version,state:'未採点',generation:0,history:[]}
 }))
 s.roster=rows.map(({person,choice})=>({person,choice}));s.answers=answers;event(s,'受付',rows.length+'名')
}
function job(s,limit=Infinity){
 const todo=s.answers.filter(a=>a.state==='未採点').slice(0,limit)
 check(todo.length,'未採点の答案がありません')
 const job=id(),answers=todo.map(({id,qid,text})=>({id,qid,text}))
 const questions=s.questions.filter(q=>todo.some(a=>a.qid===q.id)).map(({id,version,subject,title,caseText,prompt,example,criteria})=>clone({id,version,subject,title,caseText,prompt,example,criteria}))
 s.jobs.push({job,at:now(),inputs:Object.fromEntries(todo.map(a=>[a.id,[a.generation,a.version,a.text]]))})
 event(s,'採点依頼',answers.length+'件');return {mode:'grade',job,questions,answers}
}
function validMarks(q,a,ms,ai=false){
 check(Array.isArray(ms)&&ms.length===q.criteria.length,'採点項目数が違います')
 return q.criteria.map(c=>{
 const m=ms.find(m=>m.cid===c.id)
 check(m&&Number.isInteger(m.score)&&m.score>=0&&m.score<c.levels.length,'項目または点数が範囲外です')
 const blank=a.text.trim()==='［白紙］'
 check(!blank||m.score===0,'白紙には加点できません')
 check(typeof m.quote==='string'&&(!m.quote||a.text.includes(m.quote))&&(!m.score||/[\p{L}\p{N}]/u.test(m.quote)),'加点根拠を答案の原文から引用してください')
 if(ai)check(has(m.reason)&&typeof m.uncertain==='boolean'&&typeof m.alternative==='string','理由・疑義・別解欄の不足')
 return clone(m)
 })
}
function apply(s,out){
 let j=s.jobs.find(x=>x.job===out.job)
 check(j&&out.mode==='grade'&&has(out.model)&&Array.isArray(out.results),'依頼と一致しません')
 let results=new Map()
 for(let r of out.results){check(Object.hasOwn(j.inputs,r.id)&&!results.has(r.id),'対象外または重複した答案です');results.set(r.id,r)}
 let counts={accepted:0,stale:0,failed:0}
 for(let a of s.answers){
 let input=j.inputs[a.id];if(!input)continue
 if(a.state!=='未採点'||input[0]!==a.generation||input[1]!==a.version||input[2]!==a.text){counts.stale++;continue}
 try{
 const r=results.get(a.id);check(r&&!r.error,r?.error||'応答なし')
 const marks=validMarks(question(s,a.qid),a,r.marks,true)
 a.proposal={job:j.job,model:out.model,marks};a.state='確認待ち';delete a.error;counts.accepted++
 }catch(e){a.error=e.message;counts.failed++}
 }
 event(s,'案の照合',JSON.stringify(counts));return counts
}
function decide(s,a,marks,memo,by){
 check(s.answers.includes(a)&&!a.final&&has(by),'確定状態または担当を確認してください')
 const q=question(s,a.qid);check(q.version===a.version,'版が異なります')
 const ms=validMarks(q,a,marks)
 const changed=ms.some((m,i)=>m.score!==a.proposal?.marks[i].score||m.quote!==a.proposal?.marks[i].quote||a.proposal?.marks[i].uncertain)
 if(changed||a.history.length||a.hold)check(has(memo)&&/[\p{L}\p{N}]/u.test(memo),'手動・修正・疑義・再採点の判断理由を記入してください')
 delete a.working;a.final={marks:ms,memo,by,at:now(),version:q.version,generation:a.generation,text:a.text};a.state='確定'
 event(s,'確定',a.person+' '+q.title+' / '+by)
}
function release(s){
 const {questions:qs,answers:as,roster}=s
 const count=roster.length*qs.length
 const idx=new Map(as.map(a=>[JSON.stringify([a.person,a.qid]),a]))
 check(count&&count===as.length&&idx.size===count&&new Set(as.map(a=>a.id)).size===count,'対象件数の不一致')
 const totals=[['受験番号','選択点',...qs.map(q=>q.title),'記述計','総合点']]
 const detail=[['受験番号','設問','版','答案ID','原文','項目ID','項目','得点','引用','判断理由','担当','確定日時','モデル','案','理由','別解','疑義']]
 const history=[['受験番号','設問','版','処理理由','状態','項目ID','旧案','旧確定点','旧引用','旧判断','モデル','旧担当','旧案理由','旧案引用','旧疑義','旧別解','旧確定日時']]
 for(let p of roster){
 let scores=qs.map(q=>{
 const a=idx.get(JSON.stringify([p.person,q.id])),f=a?.final
 check(f&&a.state==='確定'&&q.version===a.version&&f.version===a.version&&a.generation===f.generation&&a.text===f.text,'未確定または古い評点があります')
 validMarks(q,a,f.marks).forEach((m,i)=>{
 const r=a.proposal?.marks[i];detail.push([a.person,q.title,q.version,a.id,a.text,m.cid,q.criteria[i].name,m.score,m.quote,f.memo,f.by,f.at,a.proposal?.model||'手動',r?.score??'',r?.reason||'',r?.alternative||'',r?.uncertain?'有':''])
 })
 for(let h of a.history){
 const old=s.versions.find(v=>v.id===a.qid&&v.version===h.version)
 for(let c of old.criteria){
 const r=h.proposal?.marks.find(m=>m.cid===c.id),m=h.final?.marks.find(m=>m.cid===c.id)
 history.push([a.person,q.title,h.version,h.why,h.state,c.id,r?.score??'',m?.score??'',m?.quote||'',h.final?.memo||'',h.proposal?.model||'',h.final?.by||'',r?.reason||'',r?.quote||'',r?.uncertain?'有':'',r?.alternative||'',h.final?.at||''])
 }}
 return sum(f.marks)
 })
 const written=scores.reduce((x,y)=>x+y,0);totals.push([p.person,p.choice,...scores,written,written+p.choice])
 }
 return {得点:totals,明細:detail,履歴:history,基準:[['設問ID','設問','版','項目ID','項目','点','条件','合意内容'],...s.versions.flatMap(q=>q.criteria.flatMap(c=>c.levels.map((l,i)=>[q.id,q.title,q.version,c.id,c.name,i,l,q.note])))]}
}
return {id,clone,start,approve,intake,job,apply,decide,archive,release,validate,max,sum,question,check,event}
})()
