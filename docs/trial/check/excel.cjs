const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(process.argv[2],'phase2/app')
const XLSX=require(path.join(dir,'vendor/xlsx.js'))
const src=['legacy','core','io','data'].map(f=>fs.readFileSync(path.join(dir,f+'.js'),'utf8')).join('\n')
const runTest=new Function('XLSX','assert','crypto',src+'\nreturn (async()=>{'+String.raw`
for(const change of ['order','qty','condition']){
 const c=mixed(),d=c.docs[0],prev=c.rows
 if(change==='condition')c.answers['追加検査111']='対象'
 else {d.v++;d.text=change==='qty'?d.text.replace('項目76：30','項目76：29'):d.text.split('\n').reverse().join('\n')}
 run(c)
 console.log(change,'status changed',c.rows.filter((r,i)=>r.auto.status!==prev[i].auto.status).length,'marked',c.rows.filter(r=>r.changed).length)
}
const m=mixed()
function show(){
 console.log(counts(m))
}
show()
for(const d of m.docs){
 const wb=XLSX.utils.book_new()
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(d.text.split('\n').map(x=>[x])),'data')
 const bytes=XLSX.write(wb,{type:'array',bookType:'xlsx'})
 const next=await ingestFile({name:d.name+'.xlsx',size:bytes.byteLength,arrayBuffer:async()=>bytes})
 assert.equal(d.text,next.text)
 Object.assign(d,next)
}
m.rows=[];m.runs=[];run(m);show()
const item=m.docs.find(d=>d.text.includes('\n'))
item.text=item.text.split('\n').reverse().join('\n');item.v++
run(m);console.log('reorder one document',m.rows.filter(r=>r.changed).length)
`+'})()')
runTest(XLSX,assert,require('node:crypto')).catch(e=>{console.error(e);process.exitCode=1})
