// Run only against the reviewed synthetic Review6 bundle. No browser or API calls.
const fs=require('node:fs'), assert=require('node:assert/strict')
const file=process.argv[2]||'case-studies/rm-exam/review6/RM-Review6.html'
const scripts=[...fs.readFileSync(file,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
function part(mark){
  const hits=scripts.filter(s=>s.includes(mark))
  assert.equal(hits.length,1)
  return hits[0]
}
const run=Function('window','assert',part('const Domain=')+'\n;'+part('function resultBook(')+'\n;return ('+test.toString()+')()')
async function test(){
  const full='売上債権の回収が遅くなったことを数値とともに説明'
  const extra='売上が横ばいであることにも触れる'
  const items=[['C1','回収状況','2',full,'債権増加に言及','記述なし']]
  // readPpt returns [name,max,full,part,zero,slide,table,row].
  let D={question:{}},render=()=>{},dirty=()=>{},notify=()=>{},guard=()=>()=>true
  const readPpt=async()=>({rows:items.map(([,name,p,f,m,z])=>[name,+p,f,m,z,1,1,2]),notes:'※'+extra,warnings:['脚注を確認']})
  const ingest=Function('D','readPpt','render','dirty','notify','guard','uid','check','return '+importPpt.toString())(D,readPpt,render,dirty,notify,guard,uid,check)
  await ingest({name:'synthetic.pptx'})
  const q=Object.assign(D.question,{id:'Q1',v:1,title:'運転資金',info:'月商100、売掛金100→150。月末残高÷月商で比較する。',prompt:'回収期間の変化を説明してください。',model:'回収期間は1か月から1.5か月に延びた。'})
  assert.throws(()=>Domain.question(q))
  const c=q.criteria[0]
  assert.equal(c.levels[1].points,null)
  c.levels[1].points=1
  c.proof=extra
  Domain.question(q)
  const e={id:'exam',rev:1,qs:[q],people:[],answers:[],runs:[],history:[]}
  const rows=[['01','回収期間は1か月から1.5か月に延びた。'],['02','月商は一定で、回収に要する月数が1から1.5に増えた。']]
  const receiveRows=Function('E','readBook','guard','$','write','Domain','check','keyFor','return '+receive.toString())(e,async x=>x,guard,()=>({value:'01\n02'}),(_,fn)=>fn(e),Domain,check,()=>[e.id,q.id,q.v].join('@'))
  const head=['受験番号',q.title]
  await assert.rejects(receiveRows([head,...rows]),/ひな型/)
  await receiveRows([head,['設問ID','exam@Q1@1'],...rows])
  assert.equal(e.answers.length,2)
  e.job=Domain.job(e)
  const request=()=>JSON.stringify(Domain.request(e).questions)
  const before=request()
  assert(!before.includes(extra))
  c.proof='売上が横ばいであることを明示しなくても可'
  assert.equal(before,request())
  c.levels[2].text=full+'。'+extra
  assert.notEqual(before,request())
  assert(request().includes(extra))
  console.log('partial score unset → blocked until supplied')
  console.log('one header → rejected; header + exam key → 2 accepted')
  console.log('footnote in source, proof only → absent from grading question')
  console.log('proof-only edit → identical question payload')
  console.log('explicit level edit → different question payload')
}
run({},assert).catch(e=>{console.error(e);process.exitCode=1})
