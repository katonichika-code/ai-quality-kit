'use strict';
// Run with Node 24. Synthetic data only. No network, browser, or model.
const test = require('node:test');
const assert = require('node:assert/strict');
require('./engine.js');
const E = globalThis.RM;
const draft = i => ({
  id:'q'+i, title:'問'+(i+1), subject:'理科', caseText:'氷を温める。',
  prompt:'変化を説明せよ。', example:'氷が溶けて水になる。',
  criteria:[
    {id:'change',name:'融解',levels:['記載なし','溶けると説明']},
    {id:'result',name:'生成物',levels:['記載なし','液体と説明','水と明記']}
  ],anchors:[{text:'水になる。',expected:[0,2]}]
});
function exam(n=1) {
  const s=E.start('公開用サンプル');
  for(let i=0;i<n;i++) E.approve(s,draft(i),'初回合意');
  return s;
}
function row(s,i=0) {
  return {person:String(i+1).padStart(6,'0'),choice:i%11,
    texts:Object.fromEntries(s.questions.map((q,j)=>[q.id,(i+j)%2?'氷が溶ける。':'氷が溶けて水になる。']))};
}
function response(j) {
  return {job:j.job,mode:'grade',model:'synthetic',results:j.answers.map(({id,text})=>{
    const mark=(cid,quote,score)=>({cid,quote,score,uncertain:false,alternative:'',reason:quote?'記述あり':'記述なし'});
    return {id,marks:[text.includes('水')?mark('result','水',2):mark('result','',0),mark('change','溶け',1)]};
  }).reverse()};
}
const finish=(s,a)=>E.decide(s,a,a.proposal.marks,'記述を確認','担当A');
test('200 × 20, reordered IDs and criteria, export only after all decisions',()=>{
  const s=exam(20);
  E.intake(s,Array.from({length:200},(_,i)=>row(s,i)));
  const j=E.job(s);
  assert.equal(j.answers.length,4000);
  assert.equal(j.questions.length,20);
  assert.ok(j.answers.every(a=>!('person' in a)&&!('choice' in a)));
  assert.deepEqual(E.apply(s,response(j)),{accepted:4000,failed:0,stale:0});
  assert.throws(()=>E.release(s));
  for(const a of s.answers.slice(1))finish(s,a);
  assert.throws(()=>E.release(s));
  finish(s,s.answers[0]);
  const out=E.release(s);
  assert.equal(out.明細.length,8001);
  assert.equal(out.履歴.length,1);
  assert.equal(out.基準.length,101);
  assert.equal(out.得点.length,201);
  s.roster.forEach(({person,choice},i)=>{
    assert.deepEqual(out.得点[i+1],[person,choice,...Array.from({length:20},(_,j)=>(i+j)%2?1:3),40,40+choice]);
  });
  s.answers[0].text+='変更';
  assert.throws(()=>E.release(s));
});
test('revision invalidates only affected answers, replay cannot overwrite, same-version regrade retains history',()=>{
  const s=exam(2);
  E.intake(s,[row(s)]);
  const before=response(E.job(s)), [a,b]=s.answers;
  const q=E.clone(s.questions[0]);
  q.criteria[1].levels[2]='水になると明記';
  E.approve(s,q,'条件明確化');
  assert.throws(()=>E.approve(s,q,'競合'));
  assert.deepEqual(E.apply(s,before),{accepted:1,failed:0,stale:1});
  assert.equal(a.proposal,null);
  finish(s,b);
  const after=response(E.job(s));
  assert.equal(after.results.length,1);
  assert.equal(E.apply(s,after).accepted,1);
  finish(s,a);
  assert.equal(E.apply(s,after).stale,1);
  assert.equal(E.release(s).得点[1].at(-1),4);
  E.archive(a,'個別再採点');
  assert.equal(E.apply(s,after).stale,1);
  assert.throws(()=>E.release(s));
  assert.equal(E.apply(s,response(E.job(s))).accepted,1);
  assert.throws(()=>E.decide(s,a,a.proposal.marks,'','担当B'));
  const revised=E.clone(a.proposal.marks);
  revised[1].score=1;
  E.decide(s,a,revised,'部分点を適用','担当B');
  assert.equal(a.history.at(-1).final.marks[1].score,2);
  const out=E.release(s);
  assert.equal(out.得点[1].at(-1),3);
  assert.ok(out.履歴.some(r=>r[2]===2&&r[3]==='個別再採点'&&r[5]==='result'&&r[6]===2&&r[7]===2&&r[11]==='担当A'));
  const next=E.clone(s.questions[0]);
  next.example='水になる。';
  E.approve(s,next,'例を改訂');
  assert.throws(()=>E.release(s));
  assert.equal(b.state,'確定');
  assert.equal(a.history.at(-1).final.by,'担当B');
});
test('validation before intake or approval is atomic',()=>{
  const s=exam();
  for(const mutate of [q=>q.criteria[1].id='change',q=>q.criteria[1].name=' 融解',q=>q.criteria[0].levels[0]='溶けると説明 ',q=>q.anchors[0].expected=[1,3],q=>q.prompt=' ']){
    const q=draft(1);
    mutate(q);
    assert.throws(()=>E.approve(s,q,'試行'));
  }
  assert.equal(s.versions.length,1);
  for(const bad of [{person:'０００００１ '},{choice:NaN},{choice:Infinity},{choice:-1},{texts:{q0:'　'}}]){
    assert.throws(()=>E.intake(s,[row(s),{...row(s,1),...bad}]));
    assert.equal(s.answers.length+s.roster.length,0);
  }
  E.intake(s,[row(s)]);
  assert.throws(()=>E.approve(s,{...s.questions[0],prompt:'別の問題'},'変更'));
});
test('invalid results are isolated, malformed batches rejected, uncertainty requires memo',()=>{
  const s=exam();
  E.intake(s,[row(s),row(s,1)]);
  const j=E.job(s), out=response(j);
  for(const extra of [out.results[0],{id:'foreign'}]){
    assert.throws(()=>E.apply(s,{...out,results:[...out.results,extra]}));
    assert.ok(s.answers.every(a=>!a.proposal));
  }
  for(const bad of [{score:-1},{score:1.5},{score:3},{quote:'捏造'},{quote:''},{cid:'change'},{reason:''},{uncertain:'no'}]){
    const r=E.clone(out.results[1]);
    Object.assign(r.marks[0],bad);
    assert.equal(E.apply(s,{...out,results:[r]}).failed,2);
  }
  out.results[1].marks[0].uncertain=true;
  out.results[0].marks=[];
  assert.deepEqual(E.apply(s,out),{accepted:1,failed:1,stale:0});
  const a=s.answers[0];
  assert.throws(()=>E.decide(s,a,a.proposal.marks,'','担当A'));
  finish(s,a);
  assert.throws(()=>finish(s,a));
  assert.equal(E.job(s).answers.length,1);
});
test('explicit blank is zero only and manual decisions require attribution and reasons',()=>{
  const s=exam();
  E.intake(s,[{...row(s),texts:{q0:'［白紙］'}}]);
  const a=s.answers[0], marks=s.questions[0].criteria.map(c=>({cid:c.id,quote:'',score:0}));
  assert.throws(()=>E.decide(s,a,[{...marks[0],quote:'白紙',score:1},marks[1]],'加点','担当'));
  assert.throws(()=>E.decide(s,a,marks,'','担当'));
  assert.throws(()=>E.decide(s,a,marks,'白紙',''));
  E.decide(s,a,marks,'白紙','担当');
  assert.equal(E.release(s).得点[1].at(-1),0);
});
