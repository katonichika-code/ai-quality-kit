// Synthetic labelled corpus. No case text is added to the training set.
const clauseHint=(()=>{
  const corpus={
    '例外・免除':[
      'ただし、緊急のときはこの限りでない','災害がある場合を除く','相手方が承認した場合を除き対象とする',
      'ただし、既存取引には適用しない','少額の取引については報告を要しない','手数料の支払を免除する',
      '本人の同意がある場合は例外とする','やむを得ない事情があれば届出は不要とする'
    ],
    '期限・期間':[
      '受領後十日以内に返答する','開始日から三年間効力を有する','発見から48時間以内に連絡する',
      '速やかに取引先へ報告する','解約後も五年間存続する','申請期限は毎月末日までとする',
      '直ちに所管部署に申し出る','発生後は遅滞なく報告する'
    ],
    '義務・禁止':[
      '実施前に事前の許可を得る','乙は安全を確保しなければならない','目的外利用を禁止する',
      '外部に開示してはならない','文書による承認を得るものとする','受託者は適切な措置を講じる義務を負う',
      '口頭での依頼は認めない','担当者は必ず書面で申請する'
    ],
    '許可・裁量':[
      '甲は記録を閲覧できる','必要に応じて契約を解除することができる','申出により変更を認める',
      '本人の裁量により決定できる','事業者は任意に選択してよい','その使用を許可する',
      '確認を省略してもよい','支払方法の変更を可能とする'
    ]
  };
  const grams=s=>{
    const text=s.normalize('NFKC').replace(/[\s、。，「」]/gu,'').replace(/[0-9]+/g,'#');
    const g=new Set();
    for(let i=0;i<text.length-1;i++)for(let n=2;n<=3&&i+n<=text.length;n++)g.add(text.slice(i,i+n));
    return g;
  };
  const train=Object.entries(corpus).flatMap(([label,rows])=>rows.map(s=>[label,grams(s)]));
  const df=new Map();
  for(const [,g] of train)for(const w of g)df.set(w,(df.get(w)||0)+1);
  const weight=w=>(1+Math.log((train.length+1)/(1+(df.get(w)||0))))**2;
  const norm=g=>Math.sqrt([...g].reduce((s,w)=>s+weight(w),0));
  const model=train.map(([label,g])=>[label,g,norm(g)]);
  function predict(s){
    const q=grams(s), z=norm(q), scores=new Map();
    if(!z)return '';
    for(const [label,g,v] of model){
      let dot=0,matches=0;
      for(const w of g)if(q.has(w)){dot+=weight(w);matches++}
      if(matches>=2)scores.set(label,Math.max(scores.get(label)||0,dot/(z*v)));
    }
    const [[label,score],other]=[...scores].sort((a,b)=>b[1]-a[1]).concat([['',0],['',0]]);
    return score>=.095&&score-other[1]>=.02?label:'';
  }
  return function clauseHint(text){
    const tags=new Set(String(text).split(/[。！？\n]/).filter(s=>s.trim()).map(predict).filter(Boolean));
    return tags.size?[...tags].join(' ／ '):'分類保留';
  };
})();
if(typeof module!=='undefined'&&module.exports)module.exports=clauseHint;
