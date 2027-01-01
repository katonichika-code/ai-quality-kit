// Synthetic, isolated state. Pure rules only, no browser accounts, no network.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path')
global.window=global
const src=['cases','probes','domain'].map(f=>fs.readFileSync(path.join(__dirname,'../dist',f+'.js'),'utf8')).join('\n')
const t=Function(src+'\nreturn {sample,base,validate,fresh,diagnose,stage,ready,record,release,revise,checkAI,incoming,markTotal,needB,requestSecond}')()
let pass=0,fail=0
function check(name,run){try{run();pass++;console.log('OK '+name)}catch(err){fail++;console.warn('NG '+name+' '+err.message)}}
function prepare(){
 const e=t.sample();e.archive=[];e.people=e.people.slice(0,2)
 const r=e.people[1];r.gs=[t.fresh(),t.fresh()]
 function mark(k,scores=[2,2,2,2],by='甲'){
 return {scores,quotes:scores.map((s,j)=>s?fixture.people[1].evidence[k][j]:''),note:'合成の検査記録',by}
 }
 return {e,r,mark}
}
check('C1 無採点の語句列や反転答案をそのまま出力できない',()=>{
 const e=t.sample();e.people=t.incoming(e,[['001','東',probes[0][2].text,probes[1][2].text],['002','東',probes[0][3].text,probes[1][3].text]])
 assert.throws(()=>t.release(e));assert.equal(e.people[0].gs[0].final,null)
})
check('C2 同義別解は不合格扱いせず一次採点待ち',()=>{
 const e=t.sample(),[r]=t.incoming(e,[['001','東',probes[0][1].text,probes[1][1].text]])
 assert.equal(t.stage(e,r,r.gs[0]),'一次採点');assert.equal(r.gs[0].final,null)
})
check('C3 重複・欠落・空欄を拒否し番号は保存',()=>{
 const e=t.sample(),v=['001','東','A','B']
 assert.throws(()=>t.incoming(e,[v,['００１','西','C','D']]))
 assert.throws(()=>t.incoming(e,[v.slice(0,3)]));assert.throws(()=>t.incoming(e,[['002','東','A',' ']]))
 assert.deepEqual(t.incoming(e,[v,['1','西','C','D']]).map(r=>r.id),['001','1'])
})
check('C3 明示白紙への人手加点を却下',()=>{
 const {e,r,mark}=prepare();r.texts[0]='［白紙］';let a=mark(0);a.quotes.fill('白紙')
 assert.throws(()=>t.record(e,r,0,'a',a))
})
check('C3 受験者の一部だけ採点済みなら未確定扱い',()=>{
 const {e,r,mark}=prepare();t.record(e,r,0,'a',mark(0));assert.throws(()=>t.release(e));assert.equal(t.diagnose(e,0).all.length,1)
})
check('C4 理由なし変更と問題の差替えを拒否',()=>{
 const e=t.sample(),qs=structuredClone(e.qs);qs[0].prompt+='別設問';assert.throws(()=>t.revise(e,e.qs,11,' '));assert.throws(()=>t.revise(e,qs,11,'一部改訂'));assert.equal(e.v,1)
})
check('C4 同点変更を含む全件の再審査と旧版履歴',()=>{
 const e=t.sample(),qs=structuredClone(e.qs);e.plans.push({id:'x'});e.job={token:'架空'};e.ai=['架空'];qs[0].cs[0].full+='。単位確認';t.revise(e,qs,11,'条件を明示')
 assert.equal(e.archive[0].plans.length,1);assert.equal(e.archive[0].people.length,12);assert.ok(e.archive[0].people.every(r=>r.gs.every(g=>g.final)))
 assert.ok(e.people.every(r=>r.gs.every(g=>!g.a&&!g.b&&!g.final)));assert.equal(e.plans.length,0);assert.equal(e.job,null);assert.equal(e.ai,null)
 assert.throws(()=>t.release(e));assert.equal(t.diagnose(e,0).targets.length,0)
})
check('C5 設問の疑義を残した試験は配布と演習対象の選定を保留',()=>{
 const e=t.sample();e.issues.push('事例に根拠なし');assert.throws(()=>t.release(e));assert.equal(t.diagnose(e,2).targets.length,0)
})
check('C6 Excelと照合可能な共通集計',()=>{
 const e=t.sample();assert.deepEqual([0,1,2,3].map(h=>t.diagnose(e,h).targets.length),[2,3,6,5])
})
check('C6 総点同一でも2問で繰り返した課題を区別',()=>{
 const e=t.sample();e.people.forEach((r,i)=>r.gs.forEach(g=>{g.final.scores=i===0?[1,2,2,2]:[2,1,2,2]}))
 assert.equal(t.markTotal(e.people[0]),t.markTotal(e.people[1]))
 assert.deepEqual(t.diagnose(e,0).targets.map(r=>r.id),['R-001']);assert.equal(t.diagnose(e,1).targets.length,11)
})
check('C8 合計12点は二次必須、同名と利害のある裁定を拒否',()=>{
 const {e,r,mark}=prepare()
 for(let i of [0,1])t.record(e,r,i,'a',mark(i,[2,2,1,1]))
 assert.equal(t.stage(e,r,r.gs[0]),'二次採点')
 assert.throws(()=>t.record(e,r,0,'b',mark(0,undefined,' 甲 ')))
 t.record(e,r,0,'b',mark(0,undefined,'乙'))
 assert.throws(()=>t.record(e,r,0,'final',mark(0)))
})
check('C8 一次合計16から二次なしで最終12に下げ確定させない',()=>{
 const {e,r,mark}=prepare();for(let i of [0,1])t.record(e,r,i,'a',mark(i))
 assert.equal(t.needB(e,r),false)
 assert.throws(()=>t.record(e,r,0,'final',mark(0,[2,2,1,1],'責任者')),/二次採点/)
 assert.throws(()=>t.release(e))
})
check('C8 誤ったAI引用と項目欠落を拒否',()=>{
 const {e,r,mark}=prepare();e.job={token:'架空',refs:[{id:'T1',j:1,k:0}]}
 const item={id:'T1',...mark(0),reasons:Array(4).fill('仮理由')},data={token:'架空',model:'仮モデル',items:[item]}
 assert.equal(t.checkAI(e,data).length,1);item.quotes[0]='答案にない語';assert.throws(()=>t.checkAI(e,data));data.items=[];assert.throws(()=>t.checkAI(e,data))
})
check('C7 個票出力の引数に他者番号・答案・評定・指導記録を含めない',()=>{
 const e=t.sample()
 const p={h:0,owner:'支店担当',due:'2027-03-01',method:'集合研修',task:'演習',observe:'数値の確認',entries:[{id:'R-001',memo:'内部記録'},{id:'R-002'}]}
 e.plans=[p]
 const ui=fs.readFileSync(path.join(__dirname,'../dist/development.js'),'utf8')
 let sheets
 const run=Function('e','excel',src+'\n'+ui+'\nreturn handout')(e,(_name,x)=>{sheets=x})
 run(0,0)
 assert.equal(Object.keys(sheets).length,1);assert.equal(sheets.指導用.length,2)
 assert.deepEqual(sheets.指導用[1],['R-001',p.owner,p.due,'数値の解釈',p.method,p.task,p.observe])
 e.issues.push('解消前');assert.throws(()=>run(0,0))
})
check('C8 二次依頼で旧確定を退避。二者同点からの変更には第三者を要求',()=>{
 const {e,r,mark}=prepare()
 assert.throws(()=>t.requestSecond(r,'未採点'))
 for(let k of [0,1])t.record(e,r,k,'a',mark(k))
 t.record(e,r,0,'final',mark(0));assert.throws(()=>t.requestSecond(r,' '))
 t.requestSecond(r,'新しい解釈を確認')
 assert.deepEqual(r.prior[0].finals[0].scores,[2,2,2,2]);assert.equal(r.prior[0].finals[1],null)
 assert.throws(()=>t.requestSecond(r,'重複'))
 for(let k of [0,1]){
   assert.equal(t.stage(e,r,r.gs[k]),'二次採点')
   t.record(e,r,k,'b',mark(k,undefined,'乙'))
   for(const by of ['甲','乙']) assert.throws(()=>t.record(e,r,k,'final',mark(k,[2,2,1,1],by)),/第三者/)
   t.record(e,r,k,'final',mark(k,[2,2,1,1],'丙'))
 }
 assert.equal(t.markTotal(r),12);assert.equal(t.release(e)[1].at(-1),'合格')
 t.revise(e,structuredClone(e.qs),11,'変更');assert.ok(!r.secondRequest&&!r.prior);assert.equal(e.archive[0].people[1].prior[0].why,'新しい解釈を確認')
})
console.log({pass,fail});if(fail)process.exitCode=1
