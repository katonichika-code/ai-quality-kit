const fs=require('fs'),assert=require('assert/strict')
global.window=global
let {D,F}=Function(['cases','domain','demo'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n;')+';return {D:Domain,F:Demo}')()
function start(){
 let e={id:'A',rev:2,people:[],answers:[],history:[],runs:[],qs:F.questions()}
 D.roster(e,fixture.people.map(p=>p.id),fixture.people.map(p=>[p.id,...p.texts]),e.qs.map(q=>q.id))
 e.job=D.job(e);e.rev++;return [e,F.output(e)]
}
for(let [name,count,fn] of [
 ['memo',24,e=>e.notes=['abc']],['order',24,e=>e.qs.reverse()],
 ['new rubric',12,e=>{let q=structuredClone(e.qs[0]);q.criteria.reverse();D.revise(e,{examId:e.id,rev:e.rev,qid:q.id,original:true,question:q,base:q.v})}],
 ['changed answer',23,e=>e.answers[2].text+='追加'],['reset',23,e=>D.reset(e,e.answers[2].id,false)],
 ['hold',23,e=>e.answers[2].state='保留'],['new question content',12,e=>e.qs[0].prompt+='別条件']
]){
 let [e,out]=start();fn(e);e.rev++
 const before=structuredClone(e.answers)
 D.apply(e,out)
 let r=e.runs[0].report
 assert.equal(r.filter(x=>x.status==='成功').length,count)
 r.forEach((x,i)=>{if(x.status!=='成功')assert.deepEqual(e.answers[i],before[i])})
 assert.throws(()=>D.apply(e,out))
 console.log(name,count,'of 24, untouched remainder, duplicate rejected')
}
