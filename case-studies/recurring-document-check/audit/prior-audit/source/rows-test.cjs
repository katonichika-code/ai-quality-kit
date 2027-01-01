const assert=require('node:assert/strict')
const {expandTable,tableColumns}=require(process.argv[2]||'./rows.js')
const cfg={file:'請求.csv',key:'伝票ID',other:'発注.tsv',otherKey:'注文ID'}
const header='伝票ID,宛名,日付,受付番号,数量,単価,合計'
const ledger=[
  header,
  '001,"青葉,商会",2024-02-29,0001,0.1,0.2,0.02',
  '1,乙,2025-02-29,0002,2,3,5',
  '003,,2026-02-28,0002,0,19,0',
  '004,丁,2025-01-01,0004,2,"1,500","3,000"',
  '005,戊,2025-01-01,0005,1,1.00,1'
].join('\r\n')
const refs='注文ID\t金額\n1\t6\n001\t0.02\n003\t0\n004\t3000\n004\t3000'
const docs=(text=ledger,other=refs)=>[{name:cfg.file,text},{name:cfg.other,text:other}]
const rules=[['列必須','@宛名',''],['列上限','@合計','5'],['列形式','@日付','日付'],['列重複','@受付番号',''],['列計算','@合計','@数量×@単価'],['台帳照合','@合計','@金額']].map(([type,a,b],i)=>({id:'R'+i,type,a,b,label:type,important:i===5}))
const run=(r=rules,d=docs(),c=cfg)=>expandTable(r,d,c)
const statuses=x=>x.map(y=>y.cellResult.status)
const all=run()
assert.equal(all.length,30)
assert.equal(new Set(all.map(r=>r.id)).size,30)
assert.deepEqual(statuses(all),[
  '適合','適合','不備','適合','適合',
  '適合','適合','適合','不備','適合',
  '適合','不備','適合','適合','適合',
  '適合','矛盾','矛盾','適合','適合',
  '適合','不備','適合','適合','適合',
  '適合','矛盾','適合','矛盾','根拠不足'
])
let n=0
for(const item of all)for(const e of item.cellResult.evidence){
   assert.equal(docs().find(d=>d.name===e.name).text.split(/\r?\n/)[e.line-1],e.quote)
   n++
}
assert.deepEqual(tableColumns('\uFEFFa,b'),['a','b'])
assert.deepEqual(tableColumns('"x,y","a""b"'),['x,y','a"b'])
assert.throws(()=>tableColumns('a,a'))
assert.throws(()=>tableColumns('a,'))
assert.throws(()=>run(rules,docs(header)))
assert.throws(()=>run(rules,docs(header+'\n1,2,3')))
assert.throws(()=>run(rules,docs(ledger.replace('001,"','001,"\n'))))
assert.throws(()=>run(rules,docs().slice(0,1)))
assert.throws(()=>run(rules,docs().concat(docs()[0])))
assert.throws(()=>run(rules,docs(),{...cfg,key:'不明'}))
assert.throws(()=>run(rules,docs(),{...cfg,other:cfg.file}))
assert.throws(()=>run(rules,docs(),{...cfg,otherKey:'なし'}))
assert.throws(()=>run(rules.concat(rules[0])))
assert.throws(()=>run(all,docs()))
assert.throws(()=>run([{...rules[1],b:'なし'}]))
assert.throws(()=>run([{...rules[4],b:'@数量×@合計'}]))
const duplicate=run([rules[0]],docs(ledger.replace('001,','1,').replace('004,',',')))
assert.deepEqual(statuses(duplicate),['矛盾','矛盾','不備','根拠不足','適合'])
assert.equal(new Set(duplicate.map(r=>r.id)).size,5)
const revised=run(rules,docs(ledger.replace('2,3,5','2,3,6')))
assert.equal(revised.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(all[i])).length,7) // 6 direct evidence lines plus the duplicate reference from row 003
assert.equal(revised.find(r=>r.id==='R4/1').cellResult.status,'適合')
const mixed=run([{id:'single',type:'必須',a:'氏名'},...rules])
assert.equal(mixed.length,31)
assert.equal(mixed[0].type,'必須')
const many=run([rules[0]],docs([header,...Array.from({length:202},(_,i)=>[i,'A','2026-01-02',i,0,1,0].join(','))].join('\n')))
assert.equal(many.length,202)
assert(many.every(r=>r.cellResult.status==='適合'))
console.log('PASS: 6 modes x 5 records, '+n+' exact evidence lines, missing/duplicate IDs, formats, revisions, mixed rules, 202 rows.')
