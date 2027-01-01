const fs=require('fs'),assert=require('assert/strict')
global.window={addEventListener(){}}
const old=process.argv.includes('--old')
const files=['cases','domain','demo','application','exchange','pages']
const body=files.map(n=>fs.readFileSync((old?'baseline/':'')+'src/'+n+'.js','utf8')).join('\n;').replace('window.fixture=','const fixture=window.fixture=')
const harness=Function('sessionStorage','location','Store','$','notify',body+`
render=()=>{};download=()=>{}
return async function(memo){
 E={id:uid(),rev:2,qs:Demo.questions(),people:[],answers:[],runs:[],notes:[],logs:[],history:[]}
 Domain.roster(E,fixture.people.map(p=>p.id),fixture.people.map(p=>[p.id,...p.texts]),E.qs.map(q=>q.id))
 temp=null;V.qid=E.qs[0].id
 await newRun()
 let out=Demo.output(E),m=out.items[0].marks[2]
 m.uncertain=false;m.reason='検証方法まで明記されている'
 if(memo)await noteSave()
 try{await incomingAI({text:async()=>JSON.stringify(out)})}catch(x){return {error:x.message}}
 let a=E.answers[0],blocked=false
 try{await saveMark(a.id,'確定')}catch(x){blocked=true}
 return {score:score(a),quote:m.quote,flags:Domain.flags(a),blocked,accepted:E.answers.filter(a=>a.proposal).length}
}`)({getItem:()=>null},{search:''},{put:async a=>{a.rev++;return a}},()=>({value:'次年度は別解を明示'}),()=>{})
;(async()=>{let a=await harness(false),b=await harness(true);console.log({a,b});assert.equal(a.blocked,!old);assert.equal(old?!!b.error:b.accepted===24,true)})()
