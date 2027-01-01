(async()=>{
let log=[],ok=(a,s)=>{if(!a)throw Error(s);log.push(s)},click=t=>{let b=[...document.querySelectorAll('button')].find(x=>x.textContent===t);if(!b)throw Error('missing '+t);b.click()},fill=(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'))}
window.alert=t=>log.push('通知 '+t);window.confirm=()=>true
try{
localStorage.removeItem(key);db=init();e=db.list[0];go(2,true)
ok(document.querySelectorAll('mark').length>0,'原文対応')
click('＋ 試験');$('name').value='QA試験';click('作成して問題を編集');click('＋ 設問を追加')
let inputs=[...document.querySelectorAll('.box input,.box textarea')]
;['資金','2','資金需要を示せ','資料','売上増','変化','増収','売上'].forEach((v,i)=>fill(inputs[i],v))
click('試行採点へ');click('模範解答を1件目へ');click('採点して比較');ok($('compare').innerText.includes('下書き 1'),'半点')
click('基準を編集');fill(document.querySelectorAll('.formline input')[1],'増収|売上増');click('試行採点へ');click('採点して比較');ok($('compare').innerText.includes('下書き 2'),'別解追加')
click('基準を保存');click('保存して採点レビューへ');imports();$('paste').value='001\t売上増\n001\t増収';parsePaste();ok($('preview').innerText.includes('重複'),'重複拒否')
await loadX(book({答案:[heads(),['001','売上増'],['002','売上']]}));click('取り込む');click('未採点をすべて採点');ok(score(e.rows[0])===2&&score(e.rows[1])===1,'Excel読込と採点')
exportX();ok($('toast').innerText.includes('全員'),'未確定出力阻止')
click('確定して次へ');document.querySelectorAll('.points button')[2].click();approve();ok(!done(e.rows[1]),'理由必須');fill(document.querySelector('section textarea'),'別解と認定');approve();ok(JSON.parse(localStorage.getItem(key)).list[1].rows.every(done),'保存')
let out;download=(n,s)=>out=book(s);exportX();let a=await readBook(out);ok(a[2][2]==='002'&&a[2][4]==='2'&&a[2].at(-1)==='合格','Excel再読');go(3);ok($('work').innerText.includes('合格 2 名'),'分析')
go(0);draft.qs[0].criteria[0].full='増収';commit();click('保存して全件再採点');ok(e.v===2&&e.old[0].rows.every(done)&&!results().length,'版更新')
let start=performance.now();e.rows=Array.from({length:1000},(_,i)=>({id:'X'+i,texts:['増収']}));run();search='X999';filtered();ok(j===999,'1000名検索 '+Math.round(performance.now()-start)+'ms')
go(0);rulesBox();await readRules(book({基準:[ruleHeads,['増加','増収','売上',4]]}));ok(draft.qs[0].criteria[0].max===4,'基準Excel');switchExam(0);selectRow(8);click('試行答案に追加');ok(draft.trials[0].includes(e.rows[8].texts[0]),'別解の試行追加');check()
log.push('PASS')
}catch(err){log.push(err.stack)}
document.body.innerText=log.join('\n')
})()
