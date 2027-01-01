function observedSection(){
 return `<section class="card spaced"><div class="head between"><h2>合成答案16件の採点実験</h2>${chip('固定教材・実測記録','info')}</div>
 <div class="padded stack"><p>想定点を見せずに、同じ系列のAIを別々の会話で2回使用しました。各回とも作例の想定点と64観点で一致しました。加点の引用まで同じだったのは36件中31件です。行員や専門家による正解との一致率は不明です。</p>
 <div class="band gold"><strong>両問とも計算の結論が逆でも、合計は12 / 16点</strong><p>増減の反転と返済不足の見落としが各0点でも、残りが満点なら仮の合格点に届きます。下の比較で、それぞれの引用と判定理由を確認できます。</p></div>
 <div class="flow">${btn('合否条件を試す','simulate()','primary')}${btn('引用の違いを見る','firstDifferent()')}</div>
 <p class="soft">この教材は初期の2問に対する記録で、現在選択中の試験の推定値ではありません。</p></div>
 ${table(['事例','反証の条件','想定','AI①','AI②',''],observed.map((r,i)=>['第'+(r.k+1)+'問',esc(r.kind),sum(r.expected),sum(r.ab[0].scores),sum(r.ab[1].scores),btn('比較','inspectStudy('+i+')','link')]))}
 </section>`
}
function firstDifferent(){inspectStudy(observed.findIndex(r=>r.ab[0].quotes.join()!==r.ab[1].quotes.join()))}
function inspectStudy(i){
 let r=observed[i],q=fixture.qs[r.k]
 pop(q.title+'　'+r.kind,`<div class="padded stack"><p class="pre">${esc(q.prompt)}</p><p class="shade excerpt">${esc(r.text)}</p>
 ${table(['能力','想定','AI①　引用と理由','AI②　引用と理由'],q.cs.map((c,h)=>[esc(c.skill),rating(r.expected[h]),...r.ab.map(a=>rating(a.scores[h])+' '+esc(a.quotes[h])+'<p class="soft">'+esc(a.reasons[h])+'</p>')]))}
 <details><summary>財務資料と模範解答</summary><p>${esc(q.info)}<br><br>${esc(q.model)}</p></details></div>`,true)
}
function simulate(){
 pop('総点と重要な観点を切り分ける',`<div class="padded stack"><p class="soft">2答案を組み合わせた架空の受験者を想定します。計算にはAI①の実験記録を使い、試験設定や認定記録には保存しません。</p>
 <div class="two">${[0,1].map(i=>'<label>第'+(i+1)+'問'+select('sim'+i,observed.filter(x=>x.k===i).map(x=>x.kind),2,'redrawSim()')+'</label>').join('')}</div>
 <label>合格点<input type="number" id="simCut" min="1" max="16" value="12" oninput="redrawSim()"></label><div id="simResult"></div></div>`,true)
 redrawSim()
}
function redrawSim(){
 let pair=[0,1].map(i=>observed.filter(x=>x.k===i)[+val('sim'+i)]),cut=+val('simCut'),score=sum(pair.map(r=>sum(r.ab[0].scores)))
 let risk=pair.every(r=>r.ab[0].scores[0]===0)
 $('simResult').innerHTML=table(['事例',...skills(fixture),''],pair.map((r,i)=>['第'+(i+1)+'問',...r.ab[0].scores.map(rating),btn('根拠','inspectStudy('+observed.indexOf(r)+')','link')]))+
 '<p class="spaced"><strong>'+score+' / 16 点</strong>　'+(!Number.isInteger(cut)||cut<1||cut>16?'1〜16点に設定してください':score<cut?'総点が基準未満':risk?'総点は到達。数値の解釈が両問0点のため、確認を保留':'総点は到達。数値の解釈が両問0点の条件には該当しません')+'</p><p class="hint">この反例を受け、アプリでは合格点以上でも同一能力が2問以上で0点なら、責任者の理由記録まで出力を保留します。合格基準自体は銀行と決める必要があります。</p>'
}
function caution(e){
 let a=exceptions(e)
 if(!a.length)return ''
 return '<section class="card padded stack"><h2>総点で補われた0点の再確認</h2>'+a.map(r=>'<div class="between">'+esc(r.id)+'　'+esc(skills(e).filter((_,i)=>r.gs.filter(g=>g.final.scores[i]===0).length>=2).join('、'))+btn('責任者確認','decide('+e.people.indexOf(r)+')','tiny')+'</div>').join('')+'</section>'
}
function decide(index){
 let r=e.people[index]
 pop('総点基準での判定を確認　'+r.id,'<div class="padded stack">'+r.gs.map((g,i)=>'<div class="shade"><h3>'+esc(qname(i))+'</h3><p class="gap">'+esc(r.texts[i])+'</p>'+skills(e).map((s,h)=>esc(s)+' '+rating(g.final.scores[h])).join('　')+'</div>').join('')+area('basis','担当責任者として総点基準を適用できる理由')+'</div>'+foot(btn('疑義を登録','examHealth()')+btn('総点の適用を記録','authorize('+index+')','primary')),true)
}
async function authorize(index){
 let r=e.people[index]
 requireOK(present(val('basis')),'適用理由が必要です')
 requireOK(!r.gs.some(g=>[g.a.by,g.b?.by,g.final.by].some(x=>x&&norm(x)===norm(state.user))),'この受験者を採点していない担当名で確認してください')
 r.exception={by:state.user,note:val('basis')}
 await save('総点基準の適用を確認',r.id+' '+r.exception.note)
}
