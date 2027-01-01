const uid=()=>crypto.randomUUID(), copy=structuredClone, check=(b,m)=>{if(!b)throw Error(m)}, textOK=x=>typeof x==='string'&&x.trim().length>0, distinct=a=>new Set(a).size===a.length, total=a=>a.reduce((s,x)=>s+x,0)
const maxOf=c=>Math.max(...c.levels.map(l=>l.points)), cap=q=>total(q.criteria.map(maxOf)), score=a=>total(a.marks.map(m=>m.points||0)), settled=a=>a.state==='確定'
const Domain=(()=>{
 function question(q){
 check([q.title,q.info,q.prompt,q.model].every(textOK),'設問名・事例・問題文・解答例を入力してください')
 check(q.criteria.length&&distinct(q.criteria.map(c=>c.id)),'採点項目の不足または重複')
 for(let c of q.criteria){let p=c.levels.map(l=>l.points)
 check(textOK(c.name)&&textOK(c.id)&&p.length>1&&p.includes(0)&&distinct(p)&&p.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=10000)&&c.levels.every(l=>textOK(l.text))&&distinct(c.levels.map(l=>l.text.trim())),c.name+' の得点と条件を確認してください。0点を含む異なる2段階以上が必要です')}
 }
 function fresh(q,person,text,id=uid(),v=1){return {id,v,qid:q.id,qv:q.v,person,text,state:'未採点',marks:q.criteria.map(c=>({cid:c.id,points:null,quote:'',reason:''})),memo:''}}
 function roster(e,ids,rows,order){
 const norm=x=>x.normalize('NFKC').trim().toUpperCase()
 check(ids.length&&distinct([...ids,...e.people].map(norm))&&distinct(rows.map(r=>r[0]))&&ids.length===rows.length&&ids.every(x=>textOK(x)&&x===x.trim()),'名簿の番号が空欄・重複または件数不一致です')
 check(distinct(order)&&order.length===e.qs.length&&e.qs.every(q=>order.includes(q.id)),'設問IDが一致しません。ひな型を再取得してください')
 let answers=rows.flatMap(([person,...ts])=>{check(ids.includes(person)&&ts.length===order.length&&ts.every(textOK),'番号または答案に漏れがあります。空欄は［白紙］と明記してください')
 return e.qs.map(q=>fresh(q,person,ts[order.indexOf(q.id)]))})
 e.people.push(...ids);e.answers.push(...answers);e.job=null
 }
 function revise(e,d){
 let q=copy(d.question),old=e.qs.find(x=>x.id===q.id)
 check(e.id===d.examId&&e.rev===d.rev&&q.id===d.qid&&(d.original?old&&old.v===d.base:!old&&!e.people.length),'編集先または元の版が変わりました')
 question(q)
 if(!old){q.v=1;e.qs.push(q);return}
 check(!e.people.length||['info','prompt','model'].every(x=>q[x]===old[x]),'受付済みです。問題や資料の変更は試験を複製して行ってください')
 e.history.push({q:old,answers:e.answers.filter(a=>a.qid===q.id)})
 q.v=old.v+1;delete q.seed;e.qs[e.qs.indexOf(old)]=q;e.job=null
 e.answers=e.answers.map(a=>{if(a.qid!==q.id)return a
 let b=fresh(q,a.person,a.text,a.id,a.v);b.marks=b.marks.map(m=>{let c=q.criteria.find(x=>x.id===m.cid),o=old.criteria.find(x=>x.id===m.cid)
 return o&&JSON.stringify(c.levels)===JSON.stringify(o.levels)?copy(a.marks.find(x=>x.cid===m.cid)):m})
 if(b.marks.some(m=>m.points!==null))b.state='再確認';return b})
 }
 function validate(a,q,ms,ai=false){
 check(a.qid===q.id&&a.qv===q.v&&Array.isArray(ms)&&ms.length===q.criteria.length&&distinct(ms.map(m=>m.cid)),'版・項目数・重複を確認してください')
 for(let c of q.criteria){let m=ms.find(m=>m.cid===c.id)
 check(m&&c.levels.some(l=>l.points===m.points),c.name+' の点数を選んでください')
 check(typeof m.quote==='string'&&a.text.includes(m.quote)&&(!m.points||textOK(m.quote)),c.name+' の引用を原文と照合してください')
 check(a.text.trim()!=='［白紙］'||!m.points,'白紙に加点できません')
 if(ai)check(textOK(m.reason)&&typeof m.uncertain==='boolean','理由または要確認の指定がありません')}
 }
 function flags(a){
 let z=a.marks.map(x=>x.quote).filter(Boolean),r=[]
 if(z.some(t=>t.trim().length<=1))r.push('短い引用')
 if(!distinct(z))r.push('同じ引用')
 if(z.includes(a.text))r.push('全文引用')
 if(a.marks.some(m=>m.uncertain))r.push('採点案に疑義')
 return r
 }
 function approve(a,q){validate(a,q,a.marks);if(flags(a).length||a.proposal&&a.marks.some(m=>m.points!==a.proposal.find(x=>x.cid===m.cid)?.points))check(textOK(a.memo),'確認箇所または修正理由を記録してください');a.state='確定';a.confirmed={basis:JSON.stringify(q),text:a.text,id:a.id,v:a.v,qid:q.id,qv:q.v,person:a.person,marks:copy(a.marks)}}
 function release(e){
 check(e.people.length&&e.qs.length&&distinct(e.people)&&distinct(e.qs.map(q=>q.id))&&distinct(e.answers.map(a=>a.id))&&e.answers.length===e.people.length*e.qs.length,'対象者・設問・答案件数が一致しません')
 let map=new Map(e.answers.map(a=>[JSON.stringify([a.person,a.qid]),a]))
 return e.people.map(id=>e.qs.map(q=>{let a=map.get(JSON.stringify([id,q.id])),c=a?.confirmed;check(a&&settled(a)&&c&&c.basis===JSON.stringify(q)&&c.text===a.text&&c.id===a.id&&c.qid===q.id&&c.qv===q.v&&c.person===id&&c.v===a.v&&JSON.stringify(c.marks)===JSON.stringify(a.marks),'未確定・版違い・確認記録の不一致があります');validate(a,q,a.marks);return a}))
 }
 function job(e,subset,mode='grade',brief=''){
 let ids=e.answers.filter(a=>a.state==='未採点'&&(!subset||subset.includes(a.id))).map(a=>a.id)
 if(mode==='grade')check(ids.length,'処理対象がありません')
 return {jobId:uid(),examId:e.id,rev:e.rev+1,mode,brief,ids:mode==='grade'?ids:[]}
 }
 function request(e){let j=e.job;return {...j,questions:e.qs.map(({id,v,title,info,prompt,model,criteria})=>({id,v,title,info,prompt,model,criteria:criteria.map(({id,name,levels})=>({id,name,levels}))})),answers:e.answers.filter(a=>j.ids.includes(a.id)).map(({id,v,qid,text})=>({id,v,qid,text}))}}
 function apply(e,out){
 let j=e.job;check(j&&j.mode==='grade'&&j.jobId===out.jobId&&e.id===out.examId&&out.rev===j.rev&&e.rev===j.rev&&textOK(out.model)&&Array.isArray(out.items),'採点依頼または版が一致しません')
 let ids=new Set(j.ids),map=new Map();for(let x of out.items){check(ids.has(x.id),'依頼にない答案です');map.set(x.id,map.has(x.id)?{error:'応答重複'}:x)}
 let report=e.answers.map(a=>{let x=map.get(a.id),q=e.qs.find(q=>q.id===a.qid),r={id:a.id,person:a.person,qid:a.qid}
 if(!ids.has(a.id))return {...r,status:a.state==='保留'?'保留':'対象外'}
 if(!x)return {...r,status:'未処理',error:'応答なし'}
 try{check(!x.error&&a.id===x.id&&x.v===a.v&&x.qid===a.qid&&x.qv===q.v,x.error||'版が異なります');validate(a,q,x.marks,true)
 a.proposal=copy(x.marks);a.marks=copy(x.marks);a.model=out.model;a.state='確認待ち';return {...r,status:'成功'}}
 catch(ex){return {...r,status:'失敗',error:ex.message}}})
 check(report.filter(r=>ids.has(r.id)).length===ids.size,'対象件数不一致')
 e.runs.push({job:j,model:out.model,report});e.job=null
 }
 function reset(e,answerId,allQuestions){
   const chosen=e.answers.find(a=>a.id===answerId)
   check(chosen,'答案が見つかりません')
   const affected=e.answers.filter(a=>allQuestions?a.person===chosen.person:a.id===answerId)
   check(affected.length===(allQuestions?e.qs.length:1),'再採点対象を特定できません')
   e.history.push({answers:affected})
   e.answers=e.answers.map(a=>{
     if(!affected.includes(a))return a
     const q=e.qs.find(x=>x.id===a.qid)
     return fresh(q,a.person,a.text,a.id,a.v)
   })
   e.job=null
 }
 return {reset,question,fresh,roster,revise,validate,flags,approve,release,job,request,apply}
})()
