// Exercises use frozen responses. They cannot grade new texts.
const Pilot=(()=>{
 const numbers=()=>workshop.answers.map((_,n)=>String(n+1))
 function question(revised=false){
   const data=revised?workshop.revised:workshop.q
   return {id:uid(),title:'増車の相談と減益の要因',skill:'採算の分析と仮説の検証',info:data.info,prompt:data.prompt,model:data.model,v:1,source:'架空事例・貸切バス事業',criteria:data.criteria.map((c,i)=>({id:uid(),name:c.name,proof:i?'記録をどう比較するか':'',levels:c.levels.map((text,points)=>({text,points}))}))}
 }
 function prepare(e){
   const ids=numbers(),q=e.qs[0]
   Domain.roster(e,ids,ids.map((id,i)=>[id,workshop.answers[i]]),[q.id])
   e.job=Domain.job(e)
   e.rev++
   const items=e.answers.map((a,i)=>{
     const p=workshop.common[i]
     const marks=q.criteria.map((c,n)=>({cid:c.id,points:p.p[n],quote:p.z[n],reason:p.r[n],uncertain:p.u}))
     return {id:a.id,v:a.v,qid:q.id,qv:q.v,marks}
   })
   Domain.apply(e,{...e.job,items,model:'固定案・演習用'})
   e.rev--
 }
 return {prepare,question}
})()
