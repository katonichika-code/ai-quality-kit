// Pure rules. Approved scripts alone are eligible for cohort recommendations.
const clone=structuredClone, sum=a=>a.reduce((x,y)=>x+y,0)
const uid=()=>crypto.randomUUID()
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
function requireOK(condition,message){if(!condition)throw new Error(message)}
const present=t=>typeof t==='string' && !!t.trim()
const norm=t=>String(t).normalize('NFKC').toLowerCase().replace(/\s/g,'')
const unique=a=>new Set(a.map(norm)).size===a.length
const cap=e=>e.qs.length*8
const skills=e=>e.qs[0].cs.map(c=>c.skill)
function validate(e){
  requireOK(present(e.name)&&e.qs.length,'試験名と設問を登録してください')
  requireOK(Number.isInteger(e.cut)&&e.cut>=1&&e.cut<=cap(e),'合格点は1〜'+cap(e)+'点の整数にしてください')
  requireOK(unique(e.qs.map(q=>q.title)),'設問名が重複しています')
  requireOK(unique(skills(e)),'能力名が重複しています')
  e.qs.forEach((q,i)=>{
    let msg='第'+(i+1)+'問　'
    requireOK([q.title,q.info,q.prompt,q.model].every(present),msg+'設問名・資料・問題・模範解答が必要です')
    requireOK(q.cs.length===4&&q.cs.every((c,h)=>c.skill===skills(e)[h]),msg+'共通の4能力が必要です')
    q.cs.forEach(c=>{
      requireOK([c.skill,c.full,c.part,c.zero,c.task,c.observe].every(present),msg+'評価基準と演習・観察条件を入力してください')
      requireOK(unique([c.full,c.part,c.zero]),msg+c.skill+' の水準記述が同じです')
    })
  })
}
function validateMark(text,a){
  requireOK(a&&Array.isArray(a.scores)&&a.scores.length===4&&a.scores.every(s=>[0,1,2].includes(s)),'4観点を0〜2点で評価してください')
  requireOK(Array.isArray(a.quotes)&&a.quotes.length===4&&a.quotes.every((t,h)=>typeof t==='string'&&(!a.scores[h]||present(t))&&text.includes(t)),'加点した観点には答案原文の引用が必要です')
}
function fresh(){return {a:null,b:null,final:null,hold:false}}
function base(name,qs,cut){
 return {id:uid(),name,qs,cut,v:1,probes:qs.map(()=>[]),people:[],issues:[],plans:[],logs:[],locked:false,archive:[],reviewed:[],ai:null}
}
function sample(){
 const s=clone(fixture),e=base(s.name,s.qs,s.cut)
 validate(e)
 e.people=s.people.map((p,i)=>{
   let gs=e.qs.map((q,k)=>{
     let a={scores:p.marks[k],quotes:p.evidence[k],by:'見本A',note:'合成評定'}
     validateMark(p.texts[k],a)
     let b={...clone(a),by:'見本B'}
     if((i+2*k)%4===1){
       let h=b.scores.findIndex(x=>x>0)
       if(h>=0){b.scores[h]--;if(!b.scores[h])b.quotes[h]=''}
     }
     return {a,b,final:{...clone(a),by:'見本責任者',note:'合成データの基準点を使用'},hold:false}
   })
   return {id:p.id,unit:p.unit,texts:p.texts,gs}
 })
 e.probes=clone(probes);e.locked=true;e.reviewed=e.qs.map(()=>true)
 e.logs=[{at:new Date().toISOString(),by:'見本',v:1,event:'架空の決裁済み評定を読込',detail:'独立採点の実測ではありません'}]
 return e
}
const finalised=r=>!!r.gs.length&&r.gs.every(g=>g.final&&!g.hold)
const markTotal=(r,slot='final')=>sum(r.gs.map(g=>g[slot]?sum(g[slot].scores):0))
const mismatch=g=>g.a&&g.b&&g.a.scores.some((s,i)=>s!==g.b.scores[i])
const boundary=(e,r)=>r.gs.every(g=>g.a)&&Math.abs(markTotal(r,'a')-e.cut)<=1
const sampled=(e,r)=>e.people.indexOf(r)%5===0
const needB=(e,r)=>!!r.secondRequest||boundary(e,r)||sampled(e,r)||r.gs.some(g=>g.b||g.a?.doubt)
function requestSecond(r,why){
 requireOK(present(why),'二次採点の依頼理由を記入してください')
 requireOK(!r.secondRequest&&r.gs.length&&r.gs.every(g=>g.a&&!g.b),'全問の一次採点後、二次採点の開始前に依頼してください')
 r.prior??=[]
 r.prior.push({at:new Date().toISOString(),why,finals:clone(r.gs.map(g=>g.final))})
 r.secondRequest=why
 r.gs.forEach(g=>{g.final=null})
}
function stage(e,r,g){
 if(g.final)return '確定'
 if(g.hold)return '保留'
 if(!g.a)return '一次採点'
 if(!r.gs.every(x=>x.a))return '他問待ち'
 if(needB(e,r)&&!g.b)return '二次採点'
 if(mismatch(g))return '要裁定'
 return '確認待ち'
}
function exceptions(e){
 return e.people.filter(r=>finalised(r)&&markTotal(r)>=e.cut&&!r.exception&&skills(e).some((_,i)=>r.gs.filter(g=>g.final.scores[i]===0).length>=2))
}
function ready(e){
 return e.locked&&e.people.length>0&&e.people.every(finalised)&&!e.issues.length&&!exceptions(e).length
}
function release(e){
 requireOK(ready(e),'未確定の答案、設問の疑義、または総点基準の確認が残っています。確定結果は出力できません')
 return e.people.map(r=>[e.name,e.v,r.id,r.unit,...r.gs.map(g=>sum(g.final.scores)),markTotal(r),cap(e),e.cut,markTotal(r)>=e.cut?'合格':'不合格'])
}
function diagnose(e,h){
 const all=e.people.filter(finalised),groups=[[],[],[]],parts=e.qs.map(()=>[])
 for(let r of all){
   let scores=r.gs.map(g=>g.final.scores[h])
   scores.forEach((s,i)=>parts[i].push(s))
   let low=scores.filter(x=>x<=1).length
   groups[low>=2?0:low?1:2].push(r)
 }
 return {all,parts,groups,targets:ready(e)&&e.qs.length>=2?groups[0]:[]}
}
function tally(e){
 return skills(e).map((_,i)=>diagnose(e,i))
}
function checkAI(e,data){
 const job=e.job
 requireOK(job&&data.token===job.token&&present(data.model)&&Array.isArray(data.items)&&data.items.length===job.refs.length,'依頼番号・モデル・件数を照合できません')
 let lookup=new Map(data.items.map(x=>[x.id,x]))
 return job.refs.map(({id,j,k})=>{
   let a=lookup.get(id)
   requireOK(a&&Array.isArray(a.reasons)&&a.reasons.length===4&&a.reasons.every(present),'重複・欠損または理由未入力')
   validateMark(e.people[j].texts[k],a)
   return {j,k,scores:a.scores,quotes:a.quotes,reasons:a.reasons}
 })
}
function incoming(e,rows){
 requireOK(rows.length,'答案がありません')
 let ids=new Set(e.people.map(r=>norm(r.id)))
 return rows.map((row,n)=>{
   let [id,unit,...texts]=row,msg=(n+1)+'件目　'
   requireOK(present(id)&&id.trim()===id&&id.length<=40&&!ids.has(norm(id)),msg+'番号が空欄・重複・形式不正です')
   ids.add(norm(id))
   requireOK(present(unit)&&texts.length===e.qs.length&&texts.every(present),msg+'地域・全問が必要です。白紙は「［白紙］」と明記してください')
   return {id,unit,texts,gs:texts.map(fresh)}
 })
}
function revise(e,qs,cut,why){
 requireOK(present(why),'変更理由が必要です')
 validate({...e,qs,cut})
 requireOK(e.qs.length===qs.length&&qs.every((q,i)=>['title','prompt','info'].every(a=>q[a]===e.qs[i][a])),'出題の変更は別の試験で行ってください')
 e.archive.unshift(clone({v:e.v,qs:e.qs,cut:e.cut,people:e.people,plans:e.plans,issues:e.issues,probes:e.probes,ai:e.ai,why}))
 e.v++;e.qs=qs;e.cut=cut;e.plans=[];e.issues=[];e.ai=e.job=null
 e.people.forEach(r=>{r.gs=e.qs.map(fresh);delete r.prior;delete r.exception;delete r.secondRequest})
 e.probes=e.probes.map(list=>list.map(p=>({kind:p.kind,text:p.text})))
 e.reviewed=[];e.locked=false
}
function record(e,r,k,slot,a){
 const g=r.gs[k],s=stage(e,r,g)
 requireOK(!g.hold&&!g.final,'保留解除または版の更新が必要です')
 validateMark(r.texts[k],a)
 requireOK(present(a.by),'担当者が必要です')
 if(slot==='a')requireOK(s==='一次採点','一次採点済みです')
 if(slot==='b')requireOK(s==='二次採点'&&norm(a.by)!==norm(g.a.by),'一次と異なる採点者を指定してください')
 if(slot==='final'){
   requireOK(['確認待ち','要裁定'].includes(s),'必要な採点が残っています')
   requireOK(present(a.note),'確定の根拠を記録してください')
   const changed=a.scores.some((x,i)=>x!==g.a.scores[i])
   requireOK(!changed||g.b,'点数の変更には先に二次採点を依頼してください')
   if(mismatch(g)||changed)requireOK(![g.a.by,g.b.by].map(norm).includes(norm(a.by)),'不一致・点数変更は第三者の担当名で裁定してください')
 }
 if(norm(r.texts[k])==='[白紙]')requireOK(!sum(a.scores),'白紙は加点できません')
 g[slot]=clone(a)
}
