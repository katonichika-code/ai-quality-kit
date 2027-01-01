// Render a single decision from a detached view model. All updates go to actions.
function decisionView(q,a,selected){
 const c=q.criteria.find(x=>x.id===selected)||q.criteria[0]
 const m=a.marks.find(x=>x.cid===c.id)
 const proposal=a.proposal?.find(x=>x.cid===c.id)
 const tabs=q.criteria.map(k=>{
   const mark=a.marks.find(x=>x.cid===k.id)
   const need=Domain.missing(a,q).includes(k)
   return '<button data-task="focus" data-id="'+k.id+'" aria-pressed="'+(k.id===c.id)+'">'+esc(k.name)+'　'+(mark.points??'未入力')+' / '+maxOf(k)+(need?'　根拠未確認':'')+'</button>'
 }).join('')
 const choices=c.levels.slice().sort((a,b)=>b.points-a.points).map(l=>'<button data-task="score" data-id="'+c.id+'" data-score="'+l.points+'" aria-pressed="'+(m.points===l.points)+'"><b>'+l.points+'点</b><span>'+esc(l.text)+'</span></button>').join('')
 const args="'"+a.id+"','"+c.id+"'"
 const brief=proposal?'<div class="proposal"><b>採点案　'+proposal.points+'点</b>　'+esc(proposal.reason)+'<div>引用　'+esc(proposal.quote||'なし')+'</div></div>':''
 return '<div class="tasks">'+tabs+'</div><div class="inspect" data-answer="'+a.id+'"><section class="panel read"><p class="question">'+esc(q.prompt)+'</p>'+promptInfo(q)+paper(a,q)+'</section><section class="panel grade"><div class="row"><h2>'+esc(c.name)+'</h2><small class="push">'+esc(a.model||'手動採点')+'</small></div>'+brief+'<div class="choices">'+choices+'</div><div class="row"><textarea rows="2" data-field="quote" data-id="'+c.id+'" aria-label="採点の引用" placeholder="加点の根拠を答案から引用">'+esc(m.quote)+'</textarea>'+btn('選択文を引用','quote('+args+')','link')+'</div>'+proofBox(a,c,m,args)+decide(a)+'</section></div>'
}
document.addEventListener('input',ev=>{
 const el=ev.target.closest('[data-field="quote"]')
 if(el)setMark(el.closest('.inspect').dataset.answer,el.dataset.id,'quote',el.value)
})
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-task]')
 if(!el||busy||!E)return
 const id=el.dataset.id
 if(el.dataset.task==='score')pick(V.aid,id,Number(el.dataset.score))
 else{V.cid=id;render()}
 document.querySelector('[data-task="'+el.dataset.task+'"][data-id="'+id+'"][aria-pressed=true]')?.focus({preventScroll:true})
})
document.addEventListener('keydown',ev=>{
 if(!E||V.page!==3||V.mode!=='inspect'||ev.target.matches('input,textarea,select')||ev.ctrlKey||ev.metaKey)return
 if(ev.altKey&&['ArrowDown','ArrowUp'].includes(ev.key)){
  const tabs=[...document.querySelectorAll('.tasks button')]
  const idx=tabs.findIndex(t=>t.getAttribute('aria-pressed')==='true')
  tabs[idx+(ev.key==='ArrowDown'?1:-1)]?.click();ev.preventDefault()
 }
})
