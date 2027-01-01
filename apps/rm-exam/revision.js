// A prior sitting is an immutable reference for the new sitting.
// Neither responses nor model runs cross the sitting boundary.
globalThis.Revision=(()=>{
 const fields={subject:'科目',title:'設問名',caseText:'事例・資料',prompt:'問題文',example:'解答例'}
 function carry(old,name){
  const next=RM.start(name.trim())
  if(!old)return next
  next.source={id:old.id,name:old.name,questions:RM.clone(old.questions)}
  for(const q of old.questions) {
   const {agreement,note,at,...content}=q
   RM.approve(next,{...content,version:0},'前回 v'+q.version+' を継承')
  }
  return next
 }
 function diff(old,q){
  if(!old)return [['新規設問','',q.title]]
  const changes=[]
  const add=(key,a,b)=>{if(a!==b)changes.push([key,a??'—',b??'—'])}
  for(const [k,name] of Object.entries(fields))add(name,old[k],q[k])
  const ids=new Set([...old.criteria,...q.criteria].map(c=>c.id))
  for(const id of ids){
   const a=old.criteria.find(c=>c.id===id),b=q.criteria.find(c=>c.id===id)
   add('項目名',a?.name,b?.name)
   for(let i=0;i<Math.max(a?.levels.length||0,b?.levels.length||0);i++)
    add((b||a).name+'・'+i+'点',a?.levels[i],b?.levels[i])
  }
  const anchor=a=>a?.text+' / '+a?.expected?.join(',')+' / '+(a?.note||'')
  for(let i=0;i<Math.max(old.anchors?.length||0,q.anchors?.length||0);i++)
   add('試行答案 '+(i+1),old.anchors?.[i]?anchor(old.anchors[i]):'',q.anchors?.[i]?anchor(q.anchors[i]):'')
  return changes
 }
 function previous(x,q){return x.source?.questions.find(r=>r.id===q.id)}
 function report(x){
  return [['比較元','設問ID','科目','設問名','前回版','今回版','変更箇所','前回','今回','合意内容'],...x.questions.flatMap(q=>{
   const old=previous(x,q),changes=diff(old,q)
   return (changes.length?changes:[['継承','','']]).map(row=>[x.source?.name||'',q.id,q.subject,q.title,old?.version||'',q.version,...row,q.note])
  })]
 }
 function related(x,q){
  const old=previous(x,q)
  if(!old||old.caseText===q.caseText)return []
  return x.source.questions.filter(r=>r.id!==q.id&&r.caseText===old.caseText&&RM.question(x,r.id)?.caseText!==q.caseText)
 }
 function training(){
  const x=RM.start('前回演習 ｜ 製造業の大口受注')
  const caseText='金属加工会社が1,200万円の追加受注を検討中。4月に原材料費等900万円を一括で払い、5月に納品し同月に売上を計上する。入金は7月末。4月初の現金は400万円。ほかの入出金、税、金利は考慮しない。通常の月間生産能力は1,000個、既存案件は月800個。追加分は4月と5月の合計で500個。'
  const tasks=[
   ['事業計画','納期と生産余力','納期どおりに生産できるか。2か月分の余力を示し、対応策を一つ提案してください。','余力は月200個で2か月400個。100個不足するので、外注先の能力と費用を確認する。','能力の検算','2か月の余力400個と不足100個を示す','対応の具体性','納期に間に合う外注や納期交渉など、不足分に対応する行動を示す','合計400個の余力しかなく100個足りない。慎重に進める。'],
   ['事業分析','受注採算の見極め','明示された費用だけを引いた採算と、それを悪化させる要因、確認先を挙げてください。','差額は300万円。能力不足で外注費が増えうる。工場長に外注の見積額が900万円に含まれるかを確認する。','採算','差額300万円を示す','追加費用の検証','追加費用が生じる理由と検証方法を示す','差額は300万円。受注すべきだ。'],
   ['経営管理','納期遅延の予防','受注後の進捗を誰が何と比べ、遅れたとき何をするかを示してください。','製造責任者が毎週、累計完成数を工程計画と比較し、遅れた場合は外注枠の確保を前倒しする。','モニタリング','役割と実績を照らす計画・指標が具体的','是正行動','遅延に応じた具体的な行動を示す','工場長が毎週、完成数と予定数を比較する。'],
   ['財務分析','利益と現金のずれ','原材料費等を全額5月に費用計上するとき、5月末までの本件の損益と入出金の差を説明してください。','損益は300万円の黒字。代金未回収のため累計の現金収支は900万円の赤字。差額は売掛金1,200万円。','損益','利益300万円を示す','現金化','支出超過900万円と代金未回収の関係を説明','利益は300万円なので資金に余裕がある。'],
   ['資金繰り分析','不足額と必要時期','資金が最初に足りなくなる月と不足額を示し、いつまで資金を確保するか説明してください。','4月支払時に900−400＝500万円不足。7月末の入金を確認するまで確保する。','資金不足','4月に500万円不足と明示','必要期間','売上計上時でなく7月末の入金までと説明','4月に500万円必要で、5月の売上計上時に返す。'],
   ['コーポレートファイナンス分析','運転資金の調達手段','前受金交渉と短期借入を比較し、入金が遅れた場合も踏まえて調達方針を述べてください。','前受金なら借入を抑えられるが取引先の同意が必要。難しければ短期借入とし、売掛金の回収を返済原資に、遅延時の期限延長可否を事前に確認する。','選択理由','二案の違いを踏まえて選ぶ','返済条件','返済原資と入金遅延時の手当てを示す','前受金なら借入が減るが先方の合意が必要。難しければ短期借入を使う。']
  ]
  tasks.forEach(([subject,title,prompt,example,n1,c1,n2,c2,text],i)=>{
   RM.approve(x,{id:'demo'+i,caseText,subject,title,prompt,example,criteria:[{id:'a',name:n1,levels:['条件を満たさない',c1]},{id:'b',name:n2,levels:['条件を満たさない',c2]}],anchors:[{text,expected:[1,0],note:'前半の加点と後半の不足を区別する。別解も検討する。'}]},'合成教材')
  })
  return x
 }
 return {carry,diff,previous,report,related,training}
})()
