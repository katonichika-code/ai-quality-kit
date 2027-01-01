function startNext(){
 const candidates=state.exams.filter(x=>x.questions.length)
 const sources=[...candidates.map(x=>[x.id,x.name+'（'+x.questions.length+'問）']),['six','6科目の前回演習（製造業・6問）'],['','白紙から始める']]
 modal('前回から次の試験を準備','<label>引き継ぐ試験<select id="fromExam">'+options(sources,s().questions.length?s().id:'six')+'</select></label>'+field('今回の試験名','newName')+'<p>設問・解答例・採点基準・試行答案を複製します。受験者情報、採点結果、担当者の評定は引き継ぎません。</p>'+btn('今回の試験を作成','create','primary'))
}
function listing(x,locked){
 const base=x.source
 const changed=x.questions.filter(q=>Revision.diff(Revision.previous(x,q),q).length)
 const list=x.questions.map((q,i)=>{
  const old=Revision.previous(x,q),changes=Revision.diff(old,q),siblings=Revision.related(x,q)
  const badge=base?(old?changes.length?'変更 '+changes.length+'か所':'継承':'追加'):'v'+q.version
  return '<div class="line examline"><div class="row"><div class="itemTitle"><small>'+e(q.subject)+'　／　'+RM.max(q)+'点</small><b>'+e(q.title)+'</b></div><em class="'+(base&&changes.length?'orange':'green')+'">'+badge+'</em><div class="actions">'+(q.anchors?.length?btn('目線合わせ','cal:'+i):'')+btn('確認・改訂','edit:'+i)+'</div></div>'+
   (base&&changes.length?'<details><summary>前回との差分 ・ '+e(q.note)+'</summary>'+table(['変更箇所','前回','今回'],changes)+'</details>':'')+
   (siblings.length?'<p class="warn">前回と同じ事例を使う他の設問も確認してください。内容は自動変更しません。<br>'+e(siblings.map(r=>r.title).join('、'))+'</p>':'')+'</div>'
 }).join('')
 return '<div class="tools">'+(x.draft?btn('下書きを再開','draftLoad','primary'):'')+(locked?btn('次回の試験を準備','new','primary'):btn(icon(4)+'設問の追加','add')+btn('AI作問の連携','authorAI'))+(base?btn('差分Excel','delta'):'')+btn('出題用CSV','public','',!x.questions.length)+btn('採点基準MD','md','',!x.questions.length)+'</div>'+
 (base?'<article class="base"><small>比較元　'+e(base.name)+'</small><h2>全'+x.questions.length+'問のうち、変更・追加 '+changed.length+'問</h2>前回の試験は保存されています。変更する設問だけ「確認・改訂」から修正できます。</article>':'')+
 '<article><h2>設問一覧　'+x.questions.length+'問</h2>'+(list||'<p>設問を追加するか、AIが作成した下書きを取り込みます。</p>')+'</article>'
}
function previewDiff(){
 collect()
 const q=draft,x=s(),old=Revision.previous(x,q)||RM.question(x,q.id),diff=Revision.diff(old,q),others=Revision.related(x,q)
 modal('変更点を確認',diff.length?table(['変更箇所','元の内容','編集中'],diff)+(others.length?'<p class="warn">共通事例の見直し候補　'+e(others.map(r=>r.title).join('、'))+'</p>':'')+'<p>計算例・配点・試行答案への影響を確認してください。</p>':'<p>設問と採点条件に差はありません。</p>')
}
