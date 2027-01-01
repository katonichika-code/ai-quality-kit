let assessment
const statusColor=t=>t==='確定'?'green':['保留','要裁定'].includes(t)?'gold':t==='二次採点'?'info':''
const stageNames=['すべて','未確定','一次採点','他問待ち','二次採点','要裁定','確認待ち','保留','確定']
function marks(){
 if(!e.locked||!e.people.length)return title('採点・裁定')+blank('採点準備が必要です',e.locked?'答案を取り込んでください':'試行採点を行い、基準を固定します',btn('準備を進める',e.locked?"go('upload')":"go('trial')",'primary'))
 return title('採点・裁定','一次採点後、合格点±1点・受付順の5名ごとの先頭・要再検討は二次採点へ。',btn('一致分を確認','batchDialog()')+btn('設問を点検','examHealth()')+btn('認定結果',"go('result')",'primary'))+
 '<section class="card">'+qtabs()+'<div class="head between"><div class="flow"><input aria-label="番号検索" id="search" placeholder="受験番号を検索" value="'+esc(query)+'" oninput="query=this.value;refreshList()">'+select('状態',stageNames,filter,'filter=+val("状態");refreshList()')+'</div><span class="soft">確定 '+e.people.filter(r=>r.gs[k].final).length+' / '+e.people.length+'件</span></div><div id="scripts">'+scriptRows()+'</div></section>'
}
function refreshList(){$('scripts').innerHTML=scriptRows()}
function scriptRows(limit=50){
 let matches=[]
 e.people.forEach((r,i)=>{
  let t=stage(e,r,r.gs[k])
  if(norm(r.id).includes(norm(query))&&(!filter||filter===1&&t!=='確定'||t===stageNames[filter]))matches.push([r,i,t])
 })
 return table(['受験番号','答案冒頭','状態','確定点',''],matches.slice(0,limit).map(([r,i,t])=>[
  '<b>'+esc(r.id)+'</b>','<div style="max-width:520px">'+esc(r.texts[k].slice(0,52))+(r.texts[k].length>52?'…':'')+'</div>',
  chip(t,statusColor(t)),r.gs[k].final?sum(r.gs[k].final.scores)+' / 8':'—',
  btn(t==='確定'?'記録を見る':t==='他問待ち'?'他問へ':'開く','showMark('+i+','+k+')','tiny')
 ]))+foot('<small>'+matches.length+' 件</small>'+(matches.length>limit?btn('さらに50件表示','moreRows('+(limit+50)+')'):''))
}
function moreRows(n){$('scripts').innerHTML=scriptRows(n)}
function probeEntry(i){
 let p=e.probes[k][i]
 begin('test',p.text,i)
}
function showMark(index,question){
 j=index;k=question;let r=e.people[j],g=r.gs[k],s=stage(e,r,g)
 if(s==='他問待ち')return showMark(j,r.gs.findIndex(t=>!t.a))
 if(g.hold)return pop('保留中　'+r.id,'<div class="padded stack"><p>'+esc(g.hold)+'</p><p>'+esc(r.texts[k])+'</p></div>'+foot(btn('保留を解除','resumeMark()')))
 if(g.final)return pop(r.id+'　'+qname(k),'<div class="padded stack"><p class="pre">'+esc(r.texts[k])+'</p>'+ratings(g)+
 table(['観点','確定点','原文引用'],g.final.scores.map((v,i)=>[esc(skills(e)[i]),rating(v),esc(g.final.quotes[i]||'—')]))+
 '<p>確定者　'+esc(g.final.by)+'　'+esc(g.final.note)+'</p></div>'+foot(btn('試行例に転記','addProbe(e.people[j].texts[k])')+btn('再審査を依頼','reopen()')),true)
 begin(s==='一次採点'?'a':s==='二次採点'?'b':'final',r.texts[k])
}
function ratings(g){
 return table(['段階','担当',...skills(e),'計'],['a','b','final'].filter(a=>g[a]).map(a=>[({a:'一次',b:'二次',final:'確定'})[a],esc(g[a].by),...g[a].scores.map(rating),sum(g[a].scores)]))
}
function begin(slot,text,i){
 let q=e.qs[k],r=e.people[j],g=r?.gs[k],last=slot==='final',test=slot==='test'
 assessment={slot,text,i,a:last?clone(g.a):{scores:Array(4).fill(null),quotes:Array(4).fill('')},pos:0}
 let label={a:'一次採点',b:'二次採点',final:'最終確認',test:'試行採点'}[slot]
 pop(label+'　'+(test?'':r.id+'　')+q.title,`<div class="review padded">
 <div class="stack"><p class="soft">担当　${esc(state.user)}　・　第${e.v}版</p><div><h3>問い</h3><p class="gap">${esc(q.prompt)}</p>
 <details><summary>事例・財務資料</summary><p>${esc(q.info)}</p></details><details><summary>模範解答</summary><p>${esc(q.model)}</p></details></div>
 <div class="shade"><h3>答案原文</h3><p id="original" class="excerpt gap">${esc(text)}</p><small>該当箇所を選択すると右側の引用欄に入ります。</small></div>
 ${last?ratings(g)+'<p class="soft">一次　'+esc(g.a.note)+'<br>二次　'+esc(g.b?.note||'—')+'</p>':''}
 ${!last&&!test?'<p class="soft">先行評点・他問の点・AI候補は、この画面には表示しません。</p>':''}
 </div>
 <section><div id="rubric"></div><div class="spaced stack">${area('reason',last?'確定理由（必須）':'判断メモ',last&&g.a.note&&!mismatch(g)?g.a.note:'',2)}
 ${slot==='a'?'<label class="inline"><input type="checkbox" id="doubt">別解・矛盾などで二次確認が必要</label>':''}</div></section>
 </div>`+foot((!last&&!test?btn('保留','holdMark()','quiet'):'')+
 (last&&!g.b?btn('二次採点を依頼','appeal()'):'')+
 btn(test?'想定点と比較':last?'この設問を確定':'評定を登録','submitMark()','primary','check')),true)
 $('original').addEventListener('mouseup',()=>{
   let sel=getSelection()
   if(sel.toString().trim()&&$('original').contains(sel.anchorNode)&&$('original').contains(sel.focusNode))useQuote(sel.toString())
 })
 renderRubric()
}
function useQuote(t){assessment.a.quotes[assessment.pos]=t;$('quote').value=t}
function renderRubric(){
 let {a,pos}=assessment,c=e.qs[k].cs[pos]
 $('rubric').innerHTML='<div class="between"><h3>評価基準</h3><strong>'+a.scores.filter(v=>v!==null).length+' / 4 観点</strong></div><div class="flow gap">'+a.scores.map((s,i)=>btn((i+1)+'　'+(s??'–')+'点','jump('+i+')',pos===i?'primary tiny':'tiny')).join('')+'</div><h2>'+esc(c.skill)+'</h2>'+
 [2,1,0].map(s=>'<button class="level '+(s===a.scores[pos]?'sel':'')+'" onclick="choose('+s+')"><b>'+s+'点</b><span>'+esc([c.zero,c.part,c.full][s])+'</span></button>').join('')+
 '<div class="gap">'+area('quote','原文の引用（加点時に必須）',a.quotes[pos],2)+'</div><div class="between">'+btn('全文を引用','useQuote(assessment.text)','link tiny')+btn('次の観点','jump('+(pos+1)%4+')','tiny')+'</div>'
 $('quote').oninput=()=>assessment.a.quotes[pos]=val('quote')
 $('original').innerHTML=highlight(assessment.text,a.quotes[pos])
}
function jump(i){assessment.pos=i;renderRubric()}
function choose(s){let {a,pos}=assessment;a.scores[pos]=s;if(!s)a.quotes[pos]='';renderRubric()}
async function submitMark(){
 let {a,text,slot,i}=assessment
 validateMark(text,a)
 Object.assign(a,{by:state.user,note:val('reason').trim(),doubt:!!$('doubt')?.checked,at:new Date().toISOString()})
 if(slot==='test'){
   let p=e.probes[k][i]
   if(p.result)p.previous=p.result.scores
   p.result=a;e.reviewed[k]=false
   await save('試行採点',qname(k)+' '+a.scores.join('/'));compareProbe(i);return
 }
 let r=e.people[j]
 record(e,r,k,slot,a)
 await save(({a:'一次採点',b:'二次採点',final:'確定'})[slot],r.id+' 第'+(k+1)+'問')
 tip('登録しました　'+r.id+' ・ '+stage(e,r,r.gs[k]))
}
async function holdMark(){
 let why=val('reason').trim();requireOK(why,'判断メモに保留理由を記入してください')
 let g=e.people[j].gs[k];g.hold=why
 g.pending={...clone(assessment.a),by:state.user,note:why}
 await save('保留',e.people[j].id+' '+why)
}
async function resumeMark(){
 let g=e.people[j].gs[k];g.hold=false
 let prev=g.pending;delete g.pending
 await save('保留解除',e.people[j].id)
 showMark(j,k)
 if(prev?.by===state.user&&$('rubric')){assessment.a=prev;renderRubric();$('reason').value=prev.note}
}
async function appeal(){
 let r=e.people[j],why=val('reason').trim()
 requestSecond(r,why);await save('二次採点を依頼',r.id+' '+why)
}
function reopen(){
 pop('再審査を依頼','<div class="padded stack"><p>この受験者の全問を初めから再採点します。旧評定を退避し、関連する実践計画を保管済みに移します。</p>'+area('appealWhy','理由')+'</div>'+foot(btn('全問を再審査','restartPerson()','primary')))
}
async function restartPerson(){
 let why=val('appealWhy').trim(),r=e.people[j]
 requireOK(why,'再審査理由を入力してください')
 let related=p=>p.entries.some(t=>t.id===r.id)
 ;(e.closed??=[]).unshift(clone({id:r.id,v:e.v,why,gs:r.gs,plans:e.plans.filter(related),ai:e.ai}))
 e.plans=e.plans.filter(p=>!related(p))
 r.gs=e.qs.map(fresh);delete r.exception;delete r.secondRequest
 e.job=e.ai=null
 page='marks';query=r.id;filter=0;await save('再審査',r.id+' '+why)
}

// Agreement on a score alone is insufficient for grouped confirmation.
function eligibleForBatch(r){
 let g=r.gs[k]
 return e.locked&&!e.issues.length&&g.a&&g.b&&stage(e,r,g)==='確認待ち'&&
   !r.secondRequest&&!boundary(e,r)&&!r.gs.some(x=>x.hold||x.a?.doubt||mismatch(x))&&
   g.a.scores.every((x,i)=>x>0&&x===g.b.scores[i]&&g.a.quotes[i]===g.b.quotes[i])&&
   ![g.a.by,g.b.by].some(b=>norm(b)===norm(state.user))&&norm(r.id).includes(norm(query))&&
   (filter<2||stageNames[filter]==='確認待ち')
}
function batchDialog(){
 const a=e.people.map((r,i)=>[r,i]).filter(([r])=>eligibleForBatch(r))
 pop('一致分の確認　'+qname(k),'<div class="padded stack"><p>現在の絞り込みで、別の2名の評点と引用が全観点で一致した答案を表示します。境界、0点、疑義、再確認依頼などは個別に確認してください。</p>'+
 (a.length?a.map(([r,i])=>'<section class="shade"><label class="inline"><input type="checkbox" data-batch="'+i+'">'+esc(r.id)+'　'+sum(r.gs[k].a.scores)+'点</label><p class="pre gap">'+esc(r.texts[k])+'</p>'+table(['能力','評点','引用'],skills(e).map((s,z)=>[esc(s),rating(r.gs[k].a.scores[z]),esc(r.gs[k].a.quotes[z])]))+'</section>').join('')+area('batchNote','選択した答案に共通する確認理由'):'<div class="notice">条件を満たす答案はありません。</div>')+'</div>'+(a.length?foot(btn('選択した答案を確定','batchFinish()','primary')):''),true)
}
async function batchFinish(){
 const rows=Array.from(document.querySelectorAll('[data-batch]:checked'),b=>e.people[+b.dataset.batch])
 const note=val('batchNote').trim()
 requireOK(rows.length&&note&&rows.every(eligibleForBatch),'対象者と確認理由を指定してください')
 const updated=rows.map(r=>{
  let tmp=clone(r),a={...clone(r.gs[k].a),by:state.user,note,at:new Date().toISOString()}
  record(e,tmp,k,'final',a)
  return tmp.gs[k].final
 })
 rows.forEach((r,i)=>r.gs[k].final=updated[i])
 await save('一致分を確定',qname(k)+' '+rows.map(r=>r.id).join('、')+' '+note)
}
