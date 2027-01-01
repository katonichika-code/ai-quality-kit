const Demo={
 questions:()=>fixture.qs.map((x,n)=>({id:uid(),v:1,title:x.title,info:x.info,prompt:x.prompt,model:x.model,skill:'法人営業の事例分析',seed:n,source:'合成教材',criteria:x.cs.map(c=>({id:uid(),name:c.skill,proof:c.proof||'',levels:[c.zero,c.part,c.full].map((text,points)=>({points,text}))}))})),
 output(e){let j=e.job,items=[]
 for(let a of e.answers.filter(a=>j.ids.includes(a.id))){let q=e.qs.find(q=>q.id===a.qid),n=q.seed,p=fixture.people.find(p=>p.id===a.person&&p.texts[n]===a.text)
 if(!p)continue
 let marks=q.criteria.map((c,i)=>{let points=p.marks[n][i],quote=p.evidence[n][i],uncertain=false
 if(n===0&&p.id==='R-001'&&i===2){points=2;uncertain=true}
 return {cid:c.id,points,quote,uncertain,reason:uncertain?'資料名の記載を十分と仮定。比較方法の有無を要確認。':c.levels.find(l=>l.points===points).text}})
 items.push({id:a.id,v:a.v,qid:q.id,qv:q.v,marks})}
 return {...j,model:'固定教材（誤案を含む）',items}}
}
