const fs=require('fs'),assert=require('node:assert/strict')
const {Domain:D,differences}=Function(['domain','insights'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n')+';return {Domain,differences}')()
const rows=[0,2].map(points=>({state:'確定',marks:[{cid:'fact',points}],proposal:[{cid:'fact',points:1}]}))
const g=differences(rows,'fact')
assert.equal(g.up.length,1);assert.equal(g.down.length,1)
console.log('PASS equal opposite changes')
const q={id:'sea',v:1,title:'海運',info:'運賃単価は不変',prompt:'必要な資料は何か',model:'積載率の推移',criteria:[{id:'fact',name:'資料の妥当性',levels:[0,2,4,6,8,10].map(points=>({points,text:'条件'+points}))}]}
D.question(q)
const a=D.fresh(q,'001','船別の積載率の推移を確認する。')
a.marks[0].quote='積載率の推移'
a.marks[0].points=9
assert.throws(()=>D.approve(a,q))
function deduction(max,losses){return Math.max(0,max-losses.reduce((x,y)=>x+y,0))}
a.marks[0].points=deduction(10,[2,4])
D.approve(a,q)
assert.equal(a.confirmed.marks[0].points,4)
console.log('PASS six levels, invalid 9 refused, external deduction adapter 10-2-4=4')
