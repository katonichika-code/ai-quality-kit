// Run from any directory with Node 22+. Real application logic, stub storage and XLSX row boundary.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const code=['domain','application','exchange'].map(n=>fs.readFileSync(path.join(root,'src',n+'.js'),'utf8')).join('\n')
const make=Function('location','sessionStorage','Store','$','book','readBook','notify',code+`
let captured
download=data=>captured=data
render=()=>{}
return {use(e){E=e;epoch++},get:()=>E,template(){template();return structuredClone(captured.答案)},receive,incomingAI,Domain,resultBook,saveMark,stage}
`)
const H=make({}, {getItem:()=>null},{put:async a=>{a.rev++;return a}},()=>({value:'0007'}),s=>s,async f=>f,()=>{})
const D=H.Domain
function base(id='X'){
 return {id,rev:1,logs:[],history:[],people:[],answers:[],runs:[],qs:['a','b'].map(i=>({id:i,v:1,title:'同名',info:'資料',prompt:'設問'+i,model:'答',criteria:[{id:'C'+i,name:'判定',levels:[{points:0,text:'無'},{points:3,text:'有'}]}]}))}
}
function load(){
 let e=base()
 D.roster(e,['0007'],[['0007','甲の回答','乙の回答']],['a','b'])
 return e
}
function reply(e){
 e.job=D.job(e);e.rev++
 return {...e.job,model:'test',items:e.answers.map(a=>({id:a.id,v:a.v,qid:a.qid,qv:a.qv,marks:[{cid:'C'+a.qid,points:3,quote:'回答',reason:'根拠',uncertain:false}]}))}
}
function done(){
 let e=load();D.apply(e,reply(e))
 e.answers.forEach((a,i)=>D.approve(a,e.qs[i],e));H.resultBook(e);return e
}
function draft(e){return {examId:e.id,rev:e.rev,qid:'a',base:1,original:e.qs[0],question:{...structuredClone(e.qs[0]),prompt:'新設問'}}}
let failures=0,n=0
async function test(name,fn){n++;try{await fn();console.log('PASS',name)}catch(x){failures++;console.log('FAIL',name,x.message.slice(0,140))}}
;(async()=>{
 await test('legacy overwrite reproduced',()=>{
 const out=require('node:child_process').execFileSync(process.execPath,['tests/before.cjs'],{cwd:path.join(root,'baseline'),encoding:'utf8'})
 assert.match(out,/actual B A変更 2/)
 })
 for(const [name,mutate] of [['other exam',d=>d.examId='Y'],['old exam rev',d=>d.rev--],['old question',d=>d.base--]])await test(name,()=>{
 const e=base(),before=structuredClone(e),d=draft(e);mutate(d);assert.throws(()=>D.revise(e,d));assert.deepEqual(e,before)
 })
 await test('old template after same-title prompt revision',async()=>{
 let e=base();H.use(e);let rows=H.template();D.revise(e,draft(e));e.rev++
 await assert.rejects(H.receive([...rows,['0007','甲','乙']]));assert.deepEqual(H.get().answers,[])
 })
 await test('equal titles reordered by ID, leading zero and multiline',async()=>{
 H.use(base());let rows=H.template().map(([a,b,c])=>[a,c,b]);await H.receive([...rows,['0007','乙','甲\n\t続']])
 assert.deepEqual(H.get().answers.map(a=>[a.person,a.qid,a.text]),[['0007','a','甲\n\t続'],['0007','b','乙']])
 })
 await test('duplicate template key rejected',async()=>{
 H.use(base());let rows=H.template();rows[1][2]=rows[1][1];await assert.rejects(H.receive([...rows,['0007','甲','乙']]));assert.deepEqual(H.get().answers,[])
 })
 await test('file in flight across exam change',async()=>{
 let e=load(),o=reply(e);H.use(e);let pending=H.incomingAI({text:async()=>JSON.stringify(o)})
 H.use(base('Y'));await assert.rejects(pending);assert.deepEqual(H.get(),base('Y'))
 })
 await test('manual save excludes only changed answer',async()=>{
 let e=load(),o=reply(e);H.use(e);let id=e.answers[0].id;H.stage(id).memo='再読';await H.saveMark(id,'保留')
 let before=structuredClone(H.get());await H.incomingAI({text:async()=>JSON.stringify(o)});assert.deepEqual(H.get().answers[0],before.answers[0]);assert.equal(H.get().answers[1].state,'確認待ち')
 })
 for(const [name,mutate] of [['answer version',e=>e.answers[0].v++],['question version',e=>e.qs[0].v++],['text',e=>e.answers[0].text+='増'],['marks',e=>e.answers[0].marks[0].points=0],['missing',e=>e.answers.pop()],['duplicate',e=>e.answers[1]=e.answers[0]],['rubric same version',e=>e.qs[0].criteria[0].levels[1].text='条件変更']])await test('block export after corruption '+name,()=>{
 let e=done();mutate(e);assert.throws(()=>H.resultBook(e))
 })
 console.log(n-failures+'/'+n);process.exitCode=failures?1:0
})()
