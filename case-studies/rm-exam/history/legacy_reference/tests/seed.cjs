const assert=require('node:assert/strict');
global.window={};
require('../dist/engine.js');
require('../dist/seed.js');
const s=window.seed;
for(const q of s.qs)assert.deepEqual(window.grade(q,q.model).map(c=>c.score),q.criteria.map(c=>c.max));
const total=row=>row.texts.flatMap((a,i)=>window.grade(s.qs[i],a)).reduce((t,a)=>t+a.score,0);
const baseline=s.rows.map(total);
console.log('基準点',s.cut,'仮点スコア順は元ファイル順',baseline.join(' / '));
console.log('合格点±1',s.rows.filter((r,i)=>Math.abs(baseline[i]-s.cut)<=1).map(r=>r.id));
const start=performance.now();
for(let i=0;i<10000;i++) {
 const n=i%s.rows.length;
 assert.equal(total(s.rows[n]),baseline[n]);
}
console.log('合成延べ10,000名 反復処理時間(ms)',(performance.now()-start).toFixed(0));
