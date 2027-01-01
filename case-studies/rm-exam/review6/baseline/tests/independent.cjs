// Independent acceptance probes. Frozen assertions before first execution.
// Real IndexedDB concurrency belongs to browser testing. The stub below isolates guard logic only.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const src=n=>fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8')
const D=Function(src('domain')+';return Domain')()
const Q={id:'port',v:1,title:'輸入会社',info:'四半期売上 88 → 110',prompt:'増減率',model:'25%増',criteria:[{id:'rate',name:'増減率',levels:[{points:0,text:'誤り'},{points:10,text:'25%増'}]}]}
function exam(){
 const e={id:'X',rev:2,qs:[structuredClone(Q)],people:[],answers:[],history:[],runs:[]}
 D.roster(e,['001','002'],[['001','売上が25%増加した。'],['002','25%の増加です。']],['port'])
 return e
}
function dispatch(e,subset){e.job=D.job(e,subset);e.rev++;return {...e.job,model:'synthetic',items:e.answers.filter(a=>e.job.ids.includes(a.id)).map(a=>({id:a.id,v:a.v,qid:a.qid,qv:a.qv,marks:[{cid:'rate',points:10,quote:'25%',reason:'比率',uncertain:false}]}))}}
let n=0
async function check(name,run){try{await run();console.log('PASS',name)}catch(x){console.log('FAIL',name,x.message.slice(0,110));n++}}
;(async()=>{
for(let [field,value] of [['examId','A'],['rev',1],['jobId','stale']])await check('late '+field,()=>{let e=exam(),o=dispatch(e),before=structuredClone(e);o[field]=value;assert.throws(()=>D.apply(e,o));assert.deepEqual(e,before)})
for(let [label,mutate] of [['lost',o=>o.items.pop()],['version',o=>o.items[1].v++],['quote',o=>o.items[1].marks[0].quote='15%'],['duplicate',o=>o.items.push(o.items[1])]])await check(label+' then retry one',()=>{let e=exam(),o=dispatch(e);mutate(o);D.apply(e,o);assert.equal(e.runs[0].report[1].status,label==='lost'?'未処理':'失敗');let first=structuredClone(e.answers[0]);let retry=dispatch(e,[e.answers[1].id]);D.apply(e,retry);assert.deepEqual(e.answers[0],first);assert.equal(e.runs[1].report[1].status,'成功')})
await check('unrelated trial editor',()=>{let e=exam(),before=structuredClone(e);assert.throws(()=>D.revise(e,{examId:'Y',qid:'port',rev:2,original:true,base:1,question:Q}));assert.deepEqual(e,before)})
await check('incomplete roster',()=>{let e=exam();e.answers.pop();assert.throws(()=>D.release(e))})
await check('blank sentinel with whitespace',()=>{let e=exam();let a=e.answers[0];a.text=' ［白紙］\n';a.memo='点検済';a.marks=[{cid:'rate',points:10,quote:'白紙',reason:'該当'}];assert.throws(()=>D.approve(a,Q))})
await check('changed text, retained quote, original version',()=>{let e=exam();D.apply(e,dispatch(e));for(let a of e.answers)D.approve(a,Q);e.answers[0].text='25%ではなく5%の減少です。';assert.throws(()=>D.release(e))})
await check('new batch must not erase pending manual correction',()=>{let e=exam();D.apply(e,dispatch(e));let a=e.answers[0];a.marks[0].points=0;a.memo='別解検討中';let before=structuredClone(a);try{D.apply(e,dispatch(e))}catch{}assert.deepEqual(a,before)})
// Storage protocol double uses transaction serialization only, not a concurrency simulator.
let db=new Map()
const indexedDB={open(){let r={result:{transaction(){const t={objectStore:()=>({get(id){let req={result:structuredClone(db.get(id))};queueMicrotask(()=>req.onsuccess());return req},put(candidate){db.set(candidate.id,structuredClone(candidate));queueMicrotask(()=>t.oncomplete())}}),abort(){queueMicrotask(()=>t.onabort())}};return t}}};queueMicrotask(()=>r.onsuccess());return r}}
const S=Function('indexedDB','location',src('storage')+';return Store')(indexedDB,{search:''})
await check('store read-only & optimistic locking, synthetic tx',async()=>{let a=await S.put({id:'A'},0);let b=await S.put({id:'B'},0);assert.deepEqual(await S.read('A'),a);await S.put({...a,x:1},1);await assert.rejects(()=>S.put({...a,x:2},1));await assert.rejects(()=>S.put({...b,x:2},1,()=>false));assert.equal((await S.read('A')).x,1);assert.deepEqual(await S.read('B'),b)})
process.exitCode=n?1:0
})()
