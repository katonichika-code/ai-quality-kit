const hint=require('./clause.js'), assert=require('node:assert/strict');
const evaluation={
  '例外・免除':['ただし、関連会社はこの限りでない','支店の認可を要しない','未成年者を除く','同意があっても例外とはしない場合を除く'],
  '期限・期間':['検知後24時間以内に届け出る','終了後も二年間有効とする','障害を認識次第すぐ知らせる','原則として遅滞なく公表する'],
  '義務・禁止':['乙は秘密を漏らしてはならない','個人情報の転用を禁止する','立会いを省略できるものではない','再委託をする前に書面承諾を得る'],
  '許可・裁量':['会員は資料を閲覧できる','乙は再審査を請求することができる','希望者には返送を認める','代理人を立てるのは自由である'],
  '分類保留':['甲の住所は東町である','契約番号 AB123','本書は二通である','当事者の定義']
};
let ok=0,wrong=0,held=0,out=0;
for(const [label,docs] of Object.entries(evaluation)){
  for(const text of docs){
    const pred=hint(text); assert.equal(hint(text),pred);
    console.log(label,pred,text);
    if(label==='分類保留'){if(pred!=='分類保留')out++}
    else if(pred===label)ok++;
    else if(pred==='分類保留')held++;
    else wrong++;
  }
}
console.log({ok,wrong,held,out});
