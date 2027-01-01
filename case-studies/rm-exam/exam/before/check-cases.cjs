const assert=require('node:assert/strict');global.window={};require('./dist/cases.js');
const {qs,people,cut}=window.fixture;
assert.equal(qs.length,2);assert.equal(people.length,12);assert.equal(new Set(people.map(p=>p.id)).size,12);
for (let q of qs) {
  assert.deepEqual(q.cs.map(c=>c.skill),['数値の解釈','課題の仮説','検証の設計','条件付き提案']);
  for(let c of q.cs)for(let k of ['full','part','zero','task','observe'])assert(c[k].length);
}
assert.equal(new Set(people.map(p=>p.unit)).size,3);
for (let p of people) {
  assert.equal(people.filter(r=>r.unit===p.unit).length,4);
  for(let k of ['marks','texts','evidence'])assert.equal(p[k].length,2);
  for(let [i,m] of p.marks.entries()){
    assert.equal(m.length,4);assert.equal(p.evidence[i].length,4);
    for(let [j,v] of m.entries()){
      assert([0,1,2].includes(v));let s=p.evidence[i][j];assert(v?s&&p.texts[i].includes(s):s==='');
    }
  }
}
const totals=people.map(p=>p.marks.flat().reduce((x,y)=>x+y));const low=qs[0].cs.map((_,k)=>people.filter(r=>r.marks.every(m=>m[k]<=1)).length);
assert(low[2]>=4);assert(totals.includes(cut));console.log('PASS',totals,'両問で1以下',low,'基準点以上',totals.filter(n=>n>=cut).length);
