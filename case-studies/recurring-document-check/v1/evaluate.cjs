const {judge,samples}=require('./engine.js'), fs=require('node:fs'), assert=require('node:assert/strict');
const write=process.argv.includes('--fixtures');
const expected=[
  {2:'不備',3:'不備',6:'資料不足'},
  {3:'矛盾',4:'矛盾',5:'矛盾',6:'不備',7:'不備'},
  {1:'専門判断',2:'専門判断',3:'専門判断',4:'根拠不足'},
  {3:'矛盾',32:'矛盾',81:'矛盾',99:'根拠不足',125:'矛盾',194:'不備',201:'不備'}
];
const semantic=['不備：関係会社に例外','適合：3年間継続','不備：24時間以内の明示なし','適合：破棄を消去と扱う（演習仮定）'];
const csv=rows=>'\uFEFF'+rows.map(row=>row.map(v=>/[",\n]/.test(v)?'"'+String(v).replaceAll('"','""')+'"':v).join(',')).join('\r\n');
let quotes=0,important=0,ok=0,exceptions=0,elapsed=0;
const data=samples();
for(const [i,s] of data.entries()){
  const folder='fixtures/'+(i+1)+'/';
  assert.equal(s.rules.length,[6,7,4,202][i]);
  assert.equal(new Set(s.rules.map(x=>x.id)).size,s.rules.length);
  const output=[['id','期待状態','重要','最終判断例']];
  if(write){
    fs.mkdirSync(folder+'原本',{recursive:true});
    s.docs.forEach(d=>fs.writeFileSync(folder+'原本/'+d.name,d.text));
    const keys=['id','label','type','a','b','important'];
    fs.writeFileSync(folder+'基準.csv',csv([keys,...s.rules.map(r=>keys.map(k=>r[k]))]));
  }
  const start=performance.now(), results=s.rules.map(r=>judge(r,s.docs)), ms=performance.now()-start;
  elapsed+=ms;
  for(const [j,r] of s.rules.entries()){
    const status=expected[i][j+1]||'適合', res=results[j];
    assert.equal(r.id,String(j+1).padStart(3,'0'));
    assert.equal(res.status,status,s.name+' '+r.id);
    assert.deepEqual(res,judge(r,s.docs));
    if(status==='適合')ok++;else {exceptions++;if(r.important)important++}
    if(!['資料不足','根拠不足'].includes(status))assert(res.evidence.length);
    for(const ev of res.evidence){
      assert(ev.quote&&s.docs.some(d=>d.name===ev.name&&d.text.split('\n').includes(ev.quote)));
      quotes++;
    }
    output.push([r.id,status,r.important,i===2?semantic[j]:status]);
  }
  if(write)fs.writeFileSync(folder+'期待.csv',csv(output));
  console.log(s.name,s.rules.length,ms.toFixed(2)+'ms');
}
const fixed=[{name:'申込書.txt',text:data[0].docs[0].text.replace('住所：','住所：合成市東町2').replace('123-456','123-4567')},{name:'本人確認.txt',text:'本人確認用資料（合成）\n氏名：小野 葵'}];
assert(data[0].rules.every(r=>judge(r,fixed).status==='適合'));
if(write){
  fs.mkdirSync('fixtures/1/修正版',{recursive:true});
  fixed.forEach(d=>fs.writeFileSync('fixtures/1/修正版/'+d.name,d.text));
}
console.log({quotes,important,ok,exceptions,elapsed});
const vectors=[
 ['必須','X','','','読取失敗'],
 ['必須','X','','X：�','読取失敗'],
 ['必須','X','','X：1\nX：2','矛盾'],
 ['必須','X','','Y：1','根拠不足'],
 ['照合','X','Y','X：01\nY：1','矛盾'],
 ['照合','X','d#X','X：1','基準不明'],
 ['形式','X','日付','X：2026-02-29','不備'],
 ['形式','X','日付','X：2024-02-29','適合'],
 ['期限','X','2026-06-01','X：2026-06-01','適合'],
 ['上限','X','1','X：1.00','適合'],
 ['上限','X','0','X：-0.01','適合'],
 ['下限','X','10','X：1,00','根拠不足'],
 ['合計','X','A+B','X：0.3\nA：0.1\nB：0.2','適合'],
 ['合計','X','A+A','X：2\nA：1','基準不明'],
 ['含む','確認済','','未確認','不備'],
 ['条項','禁止','','禁止しない','専門判断'],
 ['書類','missing','','test','資料不足'],
 ['照合','X','Y','X：1\nY：','不備'],
 ['不明','X','','X：1','基準不明']
];
for(const [type,a,b,text,status] of vectors)assert.equal(judge({type,a,b},[{name:'d',text}]).status,status);
console.log(vectors.length+' boundary cases passed');
// Counterexamples to the claim that a valid rule guarantees a valid business decision.
const challenge=[
  ['含む','承諾済','','承諾済ではない','不備','専門判断'],
  ['必須','住所','','住所：未記入','不備','根拠不足'],
  ['照合','甲','乙','甲：１２３\n乙：123','適合','矛盾'],
  ['形式','電話','電話','電話：09012345678','適合','不備'],
  ['条項','削除|消去','','契約終了時に全件を破棄する','適合','根拠不足'],
  ['条項','再委託','','再委託は禁止しない','不備','専門判断']
];
for(const [type,a,b,text,truth,expectedStatus] of challenge){
  const actual=judge({type,a,b},[{name:'d',text}]).status;
  assert.equal(actual,expectedStatus);
  console.log(type,text.replaceAll('\n',' / '),'business',truth,'engine',actual);
}
