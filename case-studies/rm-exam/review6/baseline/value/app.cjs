// node app.cjs — offline replay, Node 20+ and Python 3 with openpyxl
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
global.window=global
let seq=0
const {D,output}=Function('crypto',['domain','excel','exchange'].map(n=>read('src/'+n+'.js')).join('\n;\n')+
  '\nreturn {D:Domain,output:resultBook}')({randomUUID:()=>String(++seq)})
const input=JSON.parse(read('tests/review.json')), rows=input.答案と案
const decisions=Object.fromEntries([...read('evidence/blind.md').matchAll(/^\| ([A-F]) \| [^|]+ \| [^|]+ \| (\d)・(\d) \| \d \| (.+) \|$/gm)]
 .map(([,id,x,y,memo])=>[id,{points:[+x,+y],memo}]))
assert.deepEqual(rows.map(r=>r[0]),['A','B','C','D','E','F'])
const q={id:'fuel',v:1,title:'燃料費率',info:input.事例,prompt:input.問い,model:'20%から25%に上昇。単価上昇の仮説を請求書の両期単価で検証。',criteria:
 input.基準.split('。').filter(Boolean).map((s,i)=>({id:['rate','test'][i],name:s.slice(0,2),levels:
 s.slice(2).split('、').reverse().map((text,points)=>({text,points}))}))}
D.question(q)
// The fixture gives scores only. Supply explicit synthetic evidence to test the import contract.
function excerpt(text,i){return text.split('。')[i]||''}
const source=rows.map(r=>r.slice(2)), second=rows.map(([id])=>decisions[id].points)
const diffs=rows.flatMap(([id],i)=>source[i].flatMap((p,j)=>p===second[i][j]?[]:[[id,q.criteria[j].name,second[i][j]-p]]))
const verify=String.raw`
import io,sys,openpyxl,json
if len(sys.argv)>1:
 print(json.dumps([list(row[:8]) for row in list(openpyxl.load_workbook(sys.argv[1],data_only=True).active.values)[6:]]))
else:
 w=openpyxl.load_workbook(io.BytesIO(sys.stdin.buffer.read()),data_only=True)
 print(json.dumps([list(w[s].values)[1:] for s in ['得点','明細']]))
`
function parse(file,buffer){return JSON.parse(require('child_process').execFileSync('python3',['-c',verify,...file?[file]:[]],{cwd:__dirname,input:buffer}))}
const sum=ps=>ps.reduce((s,p)=>s+p,0)
const result={changes:diffs,methods:{}}
async function run(name,pre){
 const e={id:'case',rev:1,qs:[q],people:[],answers:[],history:[],runs:[]}
 D.roster(e,rows.map(r=>r[0]),rows.map(r=>r.slice(0,2)),[q.id])
 if(pre){
  e.job=D.job(e);e.rev++
  const req=D.request(e)
  D.apply(e,{...req,model:'fixture-'+name,items:req.answers.map(({id,v,qid,text},i)=>({id,v,qid,qv:q.v,
   marks:q.criteria.map(({id:cid},j)=>({cid,points:pre[i][j],quote:pre[i][j]?excerpt(text,j):'',
    reason:pre===source?'試験用の固定候補。理由は未提供':decisions[rows[i][0]].memo,uncertain:false}))}))})
  assert(e.runs[0].report.every(r=>r.status==='成功'))
 }
 assert.throws(()=>output(e))
 const counts={score:0,quote:0,autoClear:0,memo:0,approve:0}
 const flagged=e.answers.filter(a=>D.flags(a).length).map(a=>a.person)
 for(const a of e.answers){
  const d=decisions[a.person]
  a.marks.forEach((m,j)=>{
   const p=d.points[j]
   if(m.points!==p){counts.score++;m.points=p
    if(!p&&m.quote){m.quote='';counts.autoClear++}}
   if(p&&!m.quote){counts.quote++;m.quote=excerpt(a.text,j)}
  })
  try{D.approve(a,q)}catch(err){
   assert.match(err.message,/修正理由/)
   a.memo=d.memo;counts.memo++;D.approve(a,q)
  }
  counts.approve++
 }
 const [scores,detail]=parse(null,Buffer.from(await output(e).arrayBuffer()))
 assert.equal(detail.length,12);assert.equal(scores.length,6)
 const points=rows.map(([id,text],i)=>{
  const ps=q.criteria.map((c,j)=>{
   const r=detail[2*i+j]
   assert.deepEqual([r[2],r[7],r[8],r[9],r[11]],[id,text,c.id,c.name,2])
   assert.equal(r[12]||'',r[10]?excerpt(text,j):'')
   assert.equal(r[13]||'',e.answers[i].memo)
   assert.equal(r[14]??'',pre?pre[i][j]:'')
   return r[10]
  })
  assert.deepEqual(scores[i],[id,sum(ps),sum(ps),4])
  return ps
 })
 result.methods[name]={points,counts,flagged}
}
async function main(){
 for(const file of ['plain.xlsx','improved.xlsx']){
  const values=parse(file)
  assert.deepEqual(values,rows.map((r,i)=>[...r,...second[i],sum(source[i]),sum(second[i])]))
  result.methods[file]={points:values.map(r=>r.slice(4,6)),counts:{score:12,quote:0,memo:0,approve:0}}
 }
 await run('manual',null);await run('candidate',source);await run('second',second)
 // No expected scores used until all outputs have been read back.
 const expected=JSON.parse(read('tests/expected.json'))
 function matches(ps){return {items:ps.flat().filter((x,i)=>x===expected.flat()[i]).length,
  cases:ps.filter((p,i)=>p.every((x,j)=>x===expected[i][j])).length}}
 result.initial=matches(source)
 for(const m of Object.values(result.methods)){
  m.matches=matches(m.points)
  assert.deepEqual(m.points,expected)
 }
 fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify(result,null,2)+'\n')
 console.log(JSON.stringify(result))
}
main().catch(err=>{console.error(err);process.exitCode=1})
