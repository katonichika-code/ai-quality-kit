const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
global.window=global
require('../dist/cases');require('../dist/probes')
const rows=require('./order.json'),e=[require('./gradeA.json'),require('./gradeB.json')]
const data=rows.map(({id,k,i,text})=>{
 const p=probes[k][i]
 assert.equal(text,p.text)
 const ab=e.map(bundle=>{
  let t=bundle.items.find(r=>r.id===id)
  assert(t&&t.scores.length===4&&t.quotes.length===4&&t.reasons.length===4)
  t.scores.forEach((v,h)=>{assert([0,1,2].includes(v));assert(!v||t.quotes[h].trim());assert(text.includes(t.quotes[h]));assert(t.reasons[h].trim())})
  return t
 })
 return {id,k,i,text,kind:p.kind,expected:p.scores,ab}
}).sort((a,b)=>a.k-b.k||a.i-b.i)
assert.equal(new Set(data.map(t=>t.k+'_'+t.i)).size,16)
for(let z=0;z<2;z++){
 let n=data.flatMap(r=>r.expected.filter((s,i)=>s===r.ab[z].scores[i])).length
 console.log(z?'B':'A',n,'/64','全観点一致',data.filter(r=>r.expected.join()==r.ab[z].scores.join()).length)
}
console.log('引用の完全一致件数',data.flatMap(r=>r.ab[0].quotes.filter((q,i)=>q&&q===r.ab[1].quotes[i])).length,'/',data.flatMap(r=>r.ab[0].quotes.filter(Boolean)).length)
fs.writeFileSync(path.resolve(__dirname,'../dist/observed.js'),'window.observed='+JSON.stringify(data,null,2)+';\n')

