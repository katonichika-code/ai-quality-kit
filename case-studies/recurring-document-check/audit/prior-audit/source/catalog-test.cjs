// Run from the source package, or supply its directory as argv[2].
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const dir=process.argv[2]||__dirname
const globals={}
for(const p of ['engine.js','catalog.js'])vm.runInNewContext(readFileSync(join(dir,p),'utf8'),globals,{filename:p})
const lib=globals.libraryExamples()
const M='手動', P='適合', X='矛盾', F='不備', D='資料不足', S='専門判断', E='根拠不足'
const expected=[
 [P,F,F,P,P,D],
 [P,P,X,X,X,F,F],
 [S,S,S,E],
 Array.from({length:202},(_,i)=>({3:X,32:X,81:X,99:E,125:X,194:F,201:F}[i+1]||P)),
 [P,P,P,P,P,X,P,M],
 [P,P,P,X,P,P,X,S],
 [P,P,P,P,P,F,M,P],
 [P,P,P,P,F,F,F,D,M],
 [P,P,X,P,P,P,F,P,M],
 [P,P,P,X,P,X,D,M],
 [P,P,P,F,P,P,D,M],
 [P,P,P,P,P,P,X,P,S]
]
const names=new Set(lib.map(s=>s.name))
assert.equal(lib.length,12)
assert.equal(names.size,lib.length)
let tested=0,manual=0,quotes=0
for(const [i,s] of lib.entries()){
  assert.ok(s.category&&s.title&&s.description&&s.name)
  assert.equal(s.rules.length,expected[i].length,s.name)
  assert.equal(new Set(s.rules.map(r=>r.id)).size,s.rules.length)
  assert.equal(new Set(s.docs.map(d=>d.name)).size,s.docs.length)
  for(const [j,r] of s.rules.entries()){
    const target=expected[i][j],args=s.name+' '+r.id
    assert.ok(r.label&&r.id&&r.type&&r.a&&typeof r.b==='string'&&typeof r.important==='boolean',args)
    if(target===M){
      assert.ok(r.type==='手動'&&r.b&&r.important&&s.docs.some(d=>d.name===r.a&&d.text),args)
      manual++
      continue
    }
    const out=globals.judge(r,s.docs)
    assert.equal(out.status,target,args)
    if(target===P)assert.ok(out.evidence.length,args)
    for(const {name,quote} of out.evidence){
      assert.ok(quote&&s.docs.some(d=>d.name===name&&d.text.includes(quote)),args)
      quotes++
    }
    tested++
  }
  console.log('PASS',s.name,s.rules.length)
}
const edited=lib[11].docs.map(d=>({...d,text:d.text.replace('仕上材：内装材B','仕上材：内装材A')}))
assert.equal(globals.judge(lib[11].rules[6],edited).status,P)
assert.equal(globals.judge(lib[11].rules[6],lib[11].docs).status,X)
assert.equal(globals.judge(lib[11].rules[6],edited.slice(1)).status,D)
console.log({tested,manualDefinitions:manual,quotes,revisionChecks:3})
