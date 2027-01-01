const assert = require('node:assert/strict')
const {plan} = require('./planner.js')
const need = (id, person, options, when='') => ({id, label: String(id), person, options, when})
const doc = (person,kind,valid=true) => ({person,kind,valid})
const make = (options,docs=[]) => ({needs:options.map((o,i)=>need(i,'甲',o)),docs,flags:{}})
const trap = make([['A','B'],['A','B'],['A','C'],['A','C'],['B','D'],['C','E']])
const portfolio = make(Array.from({length:202},(_,i)=>['明細'+i,'証明'+Math.floor(i/10)]))
const example = {
  flags:{合算:true,借換:false},
  needs:[
    need('1','甲',['年収票','所得証明']), need('2','甲',['所得証明','課税証明']),
    need('3','甲',['現住所証明','登録票']),need('4','甲',['登録票','世帯票']),
    need('5','乙',['所得証明','年収票'],'合算'),need('6','乙',['課税証明','所得証明'],'合算'),
    need('7','甲',['返済表'],'借換')
  ],
  docs:[doc('甲','所得証明'),doc('甲','登録票',false),doc('丙','登録票')]
}
const expected = {
  covered:['1','2'],excluded:['7'],missing:['3','4','5','6'],
  requests:[{person:'甲',kind:'登録票',ids:['3','4']},{person:'乙',kind:'所得証明',ids:['5','6']}],exact:true
}
assert.deepEqual(plan(example),expected)
const update = structuredClone(example)
update.docs.push(doc('甲','登録票'))
assert.deepEqual(plan(update).requests,[expected.requests[1]])
update.flags.合算=false
assert.deepEqual(plan(update).requests,[])
update.flags.借換=true
assert.deepEqual(plan(update).requests,[{person:'甲',kind:'返済表',ids:['7']}])
assert.deepEqual(plan(make([['A','B'],['B','A']])).requests,[{person:'甲',kind:'A',ids:[0,1]}])
assert.deepEqual(plan(trap).requests.map(r=>r.kind),['B','C'])
assert.equal(plan(portfolio).requests.length,21)
assert.equal(plan(portfolio).exact,true)
const largeTrap = structuredClone(trap)
largeTrap.needs[0].options.push(...Array.from({length:18},(_,i)=>'extra'+i))
assert.equal(plan(largeTrap).exact,false)
assert.deepEqual(plan(make([])).requests,[])
for(const bad of [
  {...example, flags:{}}, {...example, flags:{合算:'false'}},
  {...example,needs:[...example.needs,example.needs[0]]},
  {...example, docs:[doc('甲','登録票',1)]},make([[]]),make([[' ']])
]) assert.throws(()=>plan(bad))
function compare(m) {
  const applicable = m.needs.filter(n=>!n.when||m.flags[n.when])
  const remaining = applicable.filter(n=>!m.docs.some(d=>d.person===n.person && d.valid && n.options.includes(d.kind)))
  let primary=0,greedy=0
  for(const person of new Set(remaining.map(r=>r.person))){
    let todo=remaining.filter(r=>r.person===person)
    primary+=new Set(todo.map(r=>r.options[0])).size
    while(todo.length){
      const choices = [...new Set(todo.flatMap(r=>r.options))]
      const score=k=>todo.filter(r=>r.options.includes(k)).length
      const winner=choices.sort((a,b)=>score(b)-score(a))[0]
      todo=todo.filter(n=>!n.options.includes(winner))
      greedy++
    }
  }
  const result=plan(m)
  assert.deepEqual(result.missing,remaining.map(r=>r.id))
  assert.deepEqual(result.requests.flatMap(r=>r.ids).sort(),remaining.map(r=>r.id).sort())
  for(const r of result.requests)for(const id of r.ids){
    const n=remaining.find(n=>n.id===id)
    assert.equal(n.person,r.person)
    assert.ok(n.options.includes(r.kind))
  }
  return {perRow:remaining.length,primary,greedy,planned:result.requests.length,exact:result.exact}
}
const tests={example,trap,portfolio,simple:make([['A'],['B'],['C']]),largeTrap}
console.table(Object.fromEntries(Object.entries(tests).map(([k,m])=>[k,compare(m)])))
let seed=11666
const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
const totals={perRow:0,primary:0,greedy:0,planned:0}
let wins=0
for(let t=0;t<1000;t++){
  const kinds=Array.from({length:2+rand(7)},(_,i)=>String(i))
  const m=make(Array.from({length:1+rand(12)},()=>{
    const options=kinds.filter(()=>rand(100)<40)
    return options.length ? options : [kinds[rand(kinds.length)]]
  }))
  const a=compare(m)
  for(const k in totals)totals[k]+=a[k]
  if(a.greedy>a.planned)wins++
  let optimal=Infinity
  for(let i=0;i<2**kinds.length;i++){
    const subset=kinds.filter((_,j)=>i&(1<<j))
    if(m.needs.every(n=>subset.some(k=>n.options.includes(k))))optimal=Math.min(optimal,subset.length)
  }
  assert.equal(a.exact,true)
  assert.equal(a.planned,optimal)
}
console.log({totals,wins})
