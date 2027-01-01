const modes={one:'答案ごと',inspect:'基準と照合',pair:'2名を比較',item:'項目ごと',risk:'要確認を優先'}
function risk(a){return !settled(a)&&(Domain.missing(a,E.qs.find(q=>q.id===a.qid)).length||Domain.flags(a).length||a.state==='保留')?1:0}
function rosterView(){let r=E.answers.filter(a=>a.qid===V.qid&&(!V.search||a.person.toLowerCase().includes(V.search.toLowerCase()))&&(!V.filter||V.filter==='全件'||a.state===V.filter))
 if(V.mode==='risk')r.sort((a,b)=>risk(b)-risk(a));return r}
function chooseMode(m){V.mode=m;if(m==='risk')V.aid=null;render()}
function locate(s){V.search=s;V.aid=null;render();$('find').focus();$('find').setSelectionRange(s.length,s.length)}
function pageBy(dir){let r=rosterView(),n=Math.max(0,r.findIndex(a=>a.id===V.aid)),step=V.mode==='pair'?2:V.mode==='item'?5:1;V.aid=r[Math.min(r.length-1,Math.max(0,n+dir*step))]?.id;render()}
function setMark(id,cid,f,x){let a=stage(id);if(cid){let m=a.marks.find(m=>m.cid===cid);m[f]=x;if(f==='points'&&x===0)m.quote='';if(f==='points'||f==='quote')delete m.support}else a.memo=x;a.state='編集中';dirty()}
function pick(id,cid,n){setMark(id,cid,'points',n);let other=V.mode==='item'&&!!document.getElementById('more'+id+cid);if(!other)V.cid=cid;render();if(other)return openRest(id,cid);document.getElementById('m'+id+cid)?.querySelector('.selected')?.focus({preventScroll:true})}
function quote(id,cid,field='quote'){let t=String(getSelection());check(t&&getA(id).text.includes(t),'引用する箇所を答案から選択してください');setMark(id,cid,field,t);V.cid=cid;render()}
function criterion(a,c,expanded=false){let m=a.marks.find(x=>x.cid===c.id),p=a.proposal?.find(x=>x.cid===c.id),l=c.levels.find(x=>x.points===m.points),args="'"+a.id+"','"+c.id+"'"
return '<div class="criterion" id="'+(expanded?'more':'m')+a.id+c.id+'"><div class="row"><strong>'+esc(c.name)+'</strong><div class="row push scale">'+c.levels.map(x=>btn(x.points+'点','pick('+args+','+x.points+')',m.points===x.points?'selected':'')).join('')+'</div></div><div class="condition">'+esc(l?.text||'点数を選択してください')+'</div>'+(p?'<div class="muted">案 '+p.points+'点　'+(p.uncertain?'要確認　':'')+(p.reason===l?.text?'':esc(p.reason))+(m.quote!==p.quote?'　元の引用　'+esc(p.quote):'')+'</div>':'')+'<details class="levels"><summary>全水準の条件</summary>'+c.levels.map(s=>'<p><b>'+s.points+'点</b>　'+esc(s.text)+'</p>').join('')+'</details><div class="row"><textarea rows="1" aria-label="'+esc(c.name)+'の引用" placeholder="加点の根拠を引用" oninput="setMark('+args+',\'quote\',this.value)">'+esc(m.quote)+'</textarea>'+btn('選択文を引用','quote('+args+')','link')+'</div>'+proofBox(a,c,m,args)+'</div>'}
function paper(a,q){let z=a.marks.find(m=>m.cid===V.cid)?.quote||a.marks.find(m=>m.quote)?.quote,t=esc(a.text);if(z&&a.text.includes(z)){let i=a.text.indexOf(z);t=esc(a.text.slice(0,i))+'<mark>'+esc(z)+'</mark>'+esc(a.text.slice(i+z.length))}
 return '<div class="row"><h2>'+esc(a.person)+'</h2>'+pill(a.state)+'<strong class="push points">'+score(a)+' / '+cap(q)+'</strong></div><p class="answer">'+t+'</p>'+(Domain.flags(a).length?'<div class="warn">'+Domain.flags(a).join('、')+'　'+esc(q.criteria.filter(c=>a.marks.some(m=>m.cid===c.id&&m.uncertain)).map(c=>c.name).join('、'))+'。根拠と条件を照合してください。</div>':'')+'<input aria-label="判断理由" placeholder="修正・確認・保留の理由" value="'+esc(a.memo)+'" oninput="setMark(\''+a.id+'\',null,null,this.value)"><details><summary>再採点・原文の差し替え・過去の採点</summary><div class="row">'+btn('この1問を再採点',"reopenMark('"+a.id+"',false)")+btn('この人の全問を再採点',"reopenMark('"+a.id+"',true)")+''+btn('原文を差し替える',"replaceAnswer('"+a.id+"')")+'</div>'+E.history.flatMap(t=>t.answers||[t.answer]).filter(b=>b?.id===a.id).map(b=>'<p>答案 第'+b.v+'版　基準 第'+b.qv+'版　'+score(b)+'点\n'+esc(b.text)+'\n'+esc(b.marks.map(m=>m.quote).join('／'))+'</p>').join('')+'</details>'}
function decide(a,item=false){return '<footer>'+btn('保留',"saveMark('"+a.id+"','保留')")+btn('途中保存',"saveMark('"+a.id+"','再確認')")+(item?'<details><summary>全項目を確認</summary>'+currentQ().criteria.filter(c=>c.id!==(V.cid||currentQ().criteria[0].id)).map(c=>criterion(a,c,true)).join(''):'')+btn('確定する',"saveMark('"+a.id+"','確定')",'primary')+(item?'</details>':'')+'</footer>'}
function batchPanel(){let last=E.runs.at(-1),r=last?.report||[],failed=r.filter(x=>['失敗','未処理'].includes(x.status))
const has=E.answers.filter(a=>a.state==='未採点').length
return (has||E.job?'<div class="row run">未採点 '+has+'件　'+btn('教材の採点案を表示','newRun(false,true)','',!E.qs.some(q=>q.seed!==undefined))+btn('AI依頼ファイルを保存','newRun()')+upload('結果を取込','incomingAI','.json')+'<small>外部実行用ファイル方式</small>'+(E.job?pill(E.job.ids.length+' 件の結果待ち'):'')+'</div>':'')+(last?'<details class="batch" '+(failed.length||r.some(x=>x.status==='変更済み')?'open':'')+'><summary>直近の処理　'+esc(last.model)+'　対象 '+last.job.ids.length+'件　'+['成功','未処理','失敗','変更済み','保留','対象外'].map(s=>s+' '+r.filter(x=>x.status===s).length).join('　')+'</summary>'+(failed.length?btn('失敗・未処理のみ再依頼','newRun(true)'):'')+r.filter(x=>x.error).map(x=>'<p>'+esc(x.person+'　'+E.qs.find(q=>q.id===x.qid)?.title+'　'+x.error)+'</p>').join('')+'</details>':'')}
function review(){
 if(!E.answers.length)return '<section class="panel">'+btn('答案を取り込む','change({page:2})')+'</section>'
 let q=currentQ(),r=rosterView(),mode=V.mode||'one',n=Math.max(0,r.findIndex(x=>x.id===V.aid));V.aid=r[n]?.id;let count=mode==='pair'?2:mode==='item'?5:1,as=r.slice(n,n+count).map(a=>temp?.[a.id]||a),c=q.criteria.find(c=>c.id===V.cid)||q.criteria[0]
 let top='<div class="row toolbar">'+switcher()+pill('基準 第'+q.v+'版')+'<div class="row push">'+Object.entries(modes).map(([key,t])=>btn(t,"chooseMode('"+key+"')",key===mode?'selected':'')).join('')+'</div></div>'+batchPanel()+'<div class="row toolbar"><input id="find" aria-label="番号検索" placeholder="受験番号を検索" value="'+esc(V.search)+'" oninput="locate(this.value)">'+select('状態',['全件','未採点','確認待ち','再確認','保留','確定'].map(x=>[x,x]),V.filter,"V.filter=this.value;V.aid=null;render()")+'<span role="status">'+(r.length?(n+1)+'–'+Math.min(n+count,r.length):0)+' / '+r.length+'件</span>'+btn('前へ','pageBy(-1)','',!n)+btn('次へ','pageBy(1)','',n+count>=r.length)+(mode==='item'?select('採点項目',q.criteria.map(c=>[c.id,c.name]),c.id,"V.cid=this.value;render()"):'')+'<small class="push">Alt ＋ ← → で移動</small></div>'
 if(!as.length)return top+'<section class="panel">該当する答案はありません。</section>'
 if(!E.answers.some(a=>a.qid===q.id&&!settled(a)))top+='<div class="complete row">この設問は全員確定しました。'+btn(countLeft(E)?'残りの答案へ':'結果と分析へ','nextUnfinished()','primary')+'</div>'
 if(mode==='inspect'){
   V.cid=c.id
   return top+decisionView(q,as[0],c.id)
 }
 let a=as[0],context='<p class="question">'+esc(q.prompt)+'</p>'+promptInfo(q)
 if(mode==='pair'||mode==='item')return top+context+'<div class="'+mode+'">'+as.map(x=>'<section class="panel"><div>'+paper(x,q)+'</div><div>'+(mode==='pair'?q.criteria:[c]).map(l=>criterion(x,l)).join('')+decide(x,mode==='item')+'</div></section>').join('')+'</div>'
 return top+'<div class="desk"><aside>'+r.slice(Math.max(0,n-5),n+16).map(x=>btn(x.person+'　'+(risk(x)?'要確認':x.state),"V.aid='"+x.id+"';render()",a.id===x.id?'selected':'')).join('')+'</aside><section class="panel read">'+context+paper(a,q)+'</section><section class="panel grade"><div class="row"><h2>採点基準</h2><small class="push">'+esc(a.model||'手動採点')+'</small></div>'+q.criteria.map(l=>criterion(a,l)).join('')+decide(a)+'</section></div>'
}
document.addEventListener('keydown',ev=>{if(E&&V.page===3&&ev.altKey&&['ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();pageBy(ev.key==='ArrowLeft'?-1:1);$('find')?.focus()}})
function nextUnfinished(){
 const left=E.answers.filter(a=>!settled(a))
 const a=left.find(a=>a.state!=='保留')||left[0]
 if(a)change({qid:a.qid,aid:a.id,cid:null,search:'',filter:'全件'})
 else change({page:4})
}
function openRest(id,cid){
 const el=document.getElementById('more'+id+cid)
 if(el){el.closest('details').open=true;el.querySelector('.selected')?.focus({preventScroll:true})}
}
function proofBox(a,c,m,args){
 if(!c.proof||m.points!==maxOf(c))return ''
 return '<div class="proof"><b>満点の根拠　'+esc(c.proof)+'</b><div class="row"><textarea rows="2" aria-label="満点の根拠" placeholder="該当箇所を答案から引用" oninput="setMark('+args+',\'support\',this.value)">'+esc(m.support)+'</textarea>'+btn('選択文を指定',"quote("+args+",'support')",'link')+'</div></div>'
}
