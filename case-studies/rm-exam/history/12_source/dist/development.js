function review(){
 if(!e.people.length)return title('育成レビュー')+blank('認定結果から再確認の候補を抽出します','試験の準備を進めてください',btn('試験を確認',"go('exam')",'primary'))
 let a=tally(e),d=a[h],n=d.all.length,m=e.people.length,sk=skills(e),c=e.qs[0].cs[h],ok=ready(e)&&e.qs.length>1
 let rows=d.groups[group],users=rows.map(r=>e.people.indexOf(r)),agree=d.all.flatMap(r=>r.gs.filter(g=>g.b&&g.a)),diff=agree.filter(g=>g.a.scores[h]!==g.b.scores[h]).length
 let names=['複数問','1問のみ','全問満点']
 return title('育成レビュー','全問確定 '+n+' / '+m+'名　・　'+e.qs.length+'事例の答案から、実践で確かめたい行動を選びます。',btn('集計を出力','matrixBook()','','download'))+
 `<div class="stack">${ok?'':'<div class="band gold">暫定集計です。全問確定、疑義解消、総点基準の確認、2問以上の評価がそろうまで新規の育成計画を保留します。'+btn('認定結果を確認',"go(\'result\')",'link')+'</div>'}
 <section class="card">
 <div class="head between"><h2>能力別の到達状況</h2><div class="legend">${['複数問で部分点以下','1問だけ部分点以下','全問満点'].map((x,i)=>'<span><i class="dot series'+i+'"></i>'+x+'</span>').join('')}</div></div>
 <div class="metric labels"><strong>評価する能力</strong><span class="graphLabel" style="text-align:left">該当者の内訳</span>${names.map(t=>'<span>'+t+'</span>').join('')}<span></span></div>
 ${a.map((d,i)=>`<button class="metric ${h===i?'sel':''}" aria-pressed="${h===i}" onclick="h=${i};group=0;draw()"><strong>${icon('s'+i)}${esc(sk[i])}</strong><div class="bar">${d.groups.map((g,b)=>g.length?'<i class="series'+b+'" style="flex:'+g.length+'"></i>':'').join('')}</div>${d.groups.map((g,b)=>'<span class="'+(b===0?'count':'')+'">'+g.length+' 名</span>').join('')}${icon('right')}</button>`).join('')}</section>
 <div class="split">
 <section class="card"><div class="head between"><h2>${esc(sk[h])} <span class="soft">　${rows.length} 名</span></h2>${select('内訳',names,group,'group=+val("内訳");draw()')}</div>
 ${rows.length?table(['受験番号','地域',...e.qs.map((_,i)=>'第'+(i+1)+'問'),'合計',''],rows.map((r,i)=>['<b>'+esc(r.id)+'</b>',esc(r.unit),...r.gs.map(g=>rating(g.final.scores[h])),markTotal(r)+' / '+cap(e),btn('根拠','evidence('+users[i]+')','link tiny')]),'compact'):'<p class="padded soft">該当者はいません。</p>'}
 <div class="foot soft">各問の観点は2点満点。0点と1点を部分点以下として集計します。</div></section>
 <section class="card padded"><div class="between"><h2>次の実践課題</h2>${chip('演習案','green')}</div>
 <p class="soft spaced">演習内容</p><p class="planText">${esc(c.task)}</p>
 <p class="soft">営業店での観察ポイント</p><p class="planText">${esc(c.observe)}</p>
 <div class="flow">${group===0&&ok&&d.targets.length?btn('対象者を選んで計画','makePlan()','primary','plus'):''}${btn('設問を点検','examHealth()','link')}</div>
 <hr><p class="soft">採点者間の相違　${diff} / ${agree.length} 件（両者が採点した設問）</p><p class="soft gap">答案だけで実務能力は断定できません。採点基準や設問にも原因がないか確認します。</p>
 </section></div></div>`
}
function evidence(index){
 let r=e.people[index]
 pop(r.id+'　'+skills(e)[h]+' の根拠',`<div class="padded stack">${r.gs.map((g,i)=>{
 const a=g.final,c=e.qs[i].cs[h],x=a.scores[h]
 return '<section class="shade"><div class="between"><h3>'+esc(qname(i))+'</h3>'+chip(x+' / 2 点',x===2?'green':'gold')+'</div><p class="excerpt gap">'+highlight(r.texts[i],a.quotes[h])+'</p><p class="soft">適用した基準　'+esc([c.zero,c.part,c.full][x])+'</p><p class="soft">確定理由　'+esc(a.note)+'</p></section>'}).join('')}</div>`+foot(btn('採点記録を見る','showMark('+index+',0)')),true)
}
function highlight(t,q){
 let i=t.indexOf(q)
 return !q||i<0?esc(t):esc(t.slice(0,i))+'<mark>'+esc(q)+'</mark>'+esc(t.slice(i+q.length))
}
function pickCase(i){let c=e.qs[i].cs[h];$('task').value=c.task;$('observe').value=c.observe}
function makePlan(){
 let d=diagnose(e,h),c=e.qs[0].cs[h]
 requireOK(d.targets.length,'対象者がいません')
 pop(skills(e)[h]+' の実践計画',`<div class="padded stack"><p class="soft">2問以上で部分点以下の人から、根拠を確認した人だけを選択します。</p>
 <div class="flow">${d.targets.map((r,i)=>'<label class="inline"><input type="checkbox" id="person'+i+'">'+esc(r.id)+'　'+esc(r.unit)+'</label>').join('')}</div>
 <label>題材にする事例${select('case',e.qs.map(q=>q.title),0,'pickCase(+val("case"))')}</label><label>実践方法${select('method',['営業店OJT','集合研修','個別の再演習'],0)}</label>
 ${area('task','実践課題',c.task,2)+area('observe','観察する行動',c.observe,2)}
 <div class="two">${field('owner','指導担当')+field('due','再確認日','','date')}</div>
 <label class="inline"><input type="checkbox" id="read">両答案と設問・基準の妥当性を確認した</label></div>`+foot(btn('計画に登録','addPlan()','primary')))
}
async function addPlan(){
 let ids=diagnose(e,h).targets.filter((_,i)=>$('person'+i).checked).map(r=>r.id)
 let p={h,task:val('task'),observe:val('observe'),owner:val('owner'),due:val('due'),method:$('method').selectedOptions[0].text,entries:ids.map(id=>({id}))}
 requireOK(ids.length&&$('read').checked&&[p.task,p.observe,p.owner,p.due].every(present),'対象者・全項目・確認チェックが必要です')
 requireOK(!e.plans.some(x=>x.h===h&&x.entries.some(t=>ids.includes(t.id)&&(!t.outcome||t.outcome==='観察機会なし'))),'同じ能力で未完了の計画があります')
 e.plans.unshift(p);page='plan';await save('実践計画を登録',skills(e)[h]+' '+ids.join('、'))
}
function plan(){
 return title('実践フォロー','指導担当に渡す内容と、再確認の結果を分けて管理します。',btn('候補を確認',"go('review')",'','review'))+
 (!e.plans.length?blank('実践計画はまだありません','能力別に両答案を読み、指導する行動を選びます。',btn('育成レビューへ',"go('review')",'primary')):'<div class="stack">'+(!ready(e)?'<div class="band gold">認定結果を再点検中のため、配布と記録を停止しています。</div>':'')+e.plans.map((p,i)=>`<section class="card">
 <div class="head between"><h2>${esc(skills(e)[p.h])}　${chip(p.method,'green')}</h2><span class="soft">再確認 ${p.entries.filter(x=>x.outcome&&x.outcome!=="観察機会なし").length} / ${p.entries.length} 名</span></div>
 <div class="padded"><div class="two"><div><small>実践課題</small><p>${esc(p.task)}</p></div><div><small>観察する行動</small><p>${esc(p.observe)}</p></div></div>
 <div class="soft spaced">担当　${esc(p.owner)}　　 再確認日　${esc(p.due)}</div></div>
 ${table(['対象者','実践の結果','観察記録','指導者用',''],p.entries.map((t,z)=>[esc(t.id),chip(t.outcome||'未確認',t.outcome?'green':'gold'),esc(t.memo||'—'),btn('個別票','handout('+i+','+z+')','link','download'),btn('記録','follow('+i+','+z+')','tiny')]))}</section>`).join('')+'</div>')
}
function follow(i,z){
 requireOK(ready(e),'認定の再確認が必要です')
 let t=e.plans[i].entries[z]
 pop(t.id+'　実践記録','<div class="padded stack"><label>観察結果'+select('outcome',['選択してください','行動を確認','再演習が必要','観察機会なし'],0)+'</label>'+area('memo','確認した行動と次の対応',t.memo)+'</div>'+foot(btn('保存','storeFollow('+i+','+z+')','primary')))
}
async function storeFollow(i,z){
 let t=e.plans[i].entries[z]
 requireOK(+val('outcome')&&present(val('memo')),'観察結果と記録を入力してください')
 t.outcome=$('outcome').selectedOptions[0].text;t.memo=val('memo')
 await save('実践記録',t.id+' '+t.outcome+' '+t.memo)
}
function handout(i,z){
 requireOK(ready(e),'認定の再確認が必要です')
 let p=e.plans[i],t=p.entries[z]
 excel('個別実践票-'+t.id,{指導用:[['対象番号','担当','再確認日','能力','方法','課題','観察する行動'],[t.id,p.owner,p.due,skills(e)[p.h],p.method,p.task,p.observe]]})
}
function matrixBook(){
 let rows=e.people.filter(finalised)
 requireOK(ready(e),'全問確定・疑義解消後に出力できます')
 excel('育成レビュー',{能力別:[['試験','版','観点','複数問で部分点以下','1問のみ','全問満点'],...tally(e).map((d,i)=>[e.name,e.v,skills(e)[i],...d.groups.map(g=>g.length)])],人材開発部用:[['番号','地域',...skills(e).map(s=>s+'（部分点以下の問数）')],...rows.map(r=>[r.id,r.unit,...skills(e).map((_,i)=>r.gs.filter(g=>g.final.scores[i]<2).length)])]})
}
