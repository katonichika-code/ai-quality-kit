const $=id=>document.getElementById(id), e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths=['M4 4h12v16H4z M8 9h5M8 13h4M20 6v12','M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5','M5 4h14v16H5zM8 12l3 3 5-6','M4 19h16M6 15V9m6 6V4m6 11v-4','M12 5v14M5 12h14','M5 12h14m-6-6 6 6-6 6','M5 12l4 4L19 6']
const icon=n=>'<svg width="18" height="18" viewBox="0 0 24 24"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" fill="none" d="'+paths[n]+'"/></svg>'
const btn=(label,act,cls='',off=false)=>'<button class="'+cls+'" data-act="'+act+'" '+(off?'disabled':'')+'>'+label+'</button>'
const field=(label,key,val='',rows=0,off=false)=>'<label>'+label+(rows?'<textarea rows="'+rows+'" id="'+key+'" '+(off?'disabled':'')+'>'+e(val)+'</textarea>':'<input id="'+key+'" value="'+e(val)+'" '+(off?'disabled':'')+'>')+'</label>'
const options=(items,selected)=>items.map(([k,t])=>'<option value="'+e(k)+'" '+(k===selected?'selected':'')+'>'+e(t)+'</option>').join('')
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+e(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+e(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const pages=['設問・基準','答案受付','採点・確認','集計・履歴']
let db,state,rev=0,page=2,aid,filter='全件',search='',qid='',draft,grid,dirty=false,busy=false,timer
const s=()=>state.exams.find(x=>x.id===state.active), current=()=>s().answers.find(a=>a.id===aid), qOf=a=>RM.question(s(),a.qid)
function toast(m){const target=$('modal').open?$('modal'):document.body;target.append($('toast'));clearTimeout(timer);$('toast').textContent=m;timer=setTimeout(()=>$('toast').textContent='',4500)}
function modal(title,body){document.body.append($('toast'));$('modal').innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('×','close','clear')+'</div>'+body;$('modal').showModal()}
function file(act,accept){const i=document.createElement('input');i.type='file';i.accept=accept;const version=rev,exam=state.active;i.onchange=async()=>{try{const f=i.files[0];if(!f)return;const buf=await f.arrayBuffer();RM.check(rev===version&&exam===state.active,'試験を開き直してください');await act(buf)}catch(x){toast(x.message)}};i.click()}
function download(data,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
const json=(x,name)=>download(JSON.stringify(x,null,2),name+'.json')
async function save(){
 return new Promise((ok,no)=>{
 const t=db.transaction('store','readwrite'),st=t.objectStore('store'),r=st.get(1)
 r.onsuccess=()=>{if((r.result?.rev||0)!==rev)return t.abort();st.put({rev:rev+1,state},1)}
 t.oncomplete=()=>{rev++;dirty=false;ok()};t.onabort=()=>{$('modal').close();$('app').innerHTML='<article>保存できません。他のタブの変更または空き容量を確認し、再読込してください。</article>';no(Error('保存に失敗しました'))}
 })
}
async function init(){
 const r=indexedDB.open('rm-exam-lab-v1',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('store')
 r.onerror=()=>toast('ブラウザの保存領域を有効にしてください')
 r.onsuccess=()=>{db=r.result;const g=db.transaction('store').objectStore('store').get(1);g.onsuccess=async()=>{
 if(g.result){state=g.result.state;rev=g.result.rev}else{const x=Revision.carry(Revision.training(),'法人RM資格試験　改訂演習');state={exams:[x,sample()],active:x.id,by:'演習担当'};await save()}
 page=s().answers.length?2:0;render()}}
}
function render(){
 const x=s(),n=x.answers.filter(a=>a.final).length
 $('app').innerHTML='<aside><div class="brand"><b>R</b> RM試験室</div><small>試験の運営</small>'+pages.map((p,i)=>btn(icon(i)+p,'page:'+i,page===i?'active':'')).join('')+'<div class="end">'+btn('使い方と制約','help')+btn('担当者　'+e(state.by),'who')+'<small>合成データ専用 · 端末内保存</small></div></aside><main><header><select id="exam" aria-label="試験">'+options(state.exams.map(a=>[a.id,a.name]),x.id)+'</select>'+btn(icon(4)+'前回から準備','new')+'</header><section class="wrap"><div class="row title"><h1>'+pages[page]+'</h1><div class="actions">'+(page===2?'<span>確定 <strong>'+n+'</strong> / '+x.answers.length+' 件</span><progress max="'+(x.answers.length||1)+'" value="'+n+'"></progress>':'')+'</div></div><div id="body"></div></section></main>'
 ;[author,intake,review,summary][page]()
}
function list(){
 const x=s(),rows=x.answers.filter(a=>(!qid||a.qid===qid)&&a.person.toLowerCase().includes(search.toLowerCase())&&(filter==='全件'||filter===a.state||filter==='疑義あり'&&a.proposal?.marks.some(m=>m.uncertain)))
 if(!rows.some(a=>a.id===aid))aid=rows[0]?.id
 const i=rows.findIndex(a=>a.id===aid),start=Math.floor(Math.max(i,0)/30)*30
 $('queue').innerHTML='<div class="row"><b>答案 '+rows.length+'件</b>'+btn('‹','prev','tiny',i<=0)+btn('›','next','tiny',i<0||i===rows.length-1)+'</div>'+rows.slice(start,start+30).map(a=>btn('<span><strong>'+e(a.person)+'</strong><small>'+e(qOf(a).title)+'</small></span><em class="'+(a.final?'green':a.state==='保留'?'orange':'')+'">'+(a.final?RM.sum(a.final.marks)+'点':a.state)+'</em>','pick:'+a.id,aid===a.id?'selected':'')).join('')
 return rows
}
function review(){
 if(!s().answers.length)return $('body').innerHTML='<article>答案の受付後に採点できます。'+btn('答案受付へ','page:1')+'</article>'
 $('body').innerHTML='<div class="tools"><select id="subject" aria-label="設問">'+options([['','全設問'],...s().questions.map(q=>[q.id,q.title])],qid)+'</select><select id="filter" aria-label="状態">'+options(['全件','未採点','確認待ち','疑義あり','保留','確定'].map(x=>[x,x]),filter)+'</select><input id="search" placeholder="受験番号で検索" value="'+e(search)+'">'+btn('AI採点の連携','jobs')+'</div><div class="work"><article id="queue"></article><div id="case"></div></div>'
 list();card()
}
function card(){
 const a=current(),box=$('case')
 if(!a)return box.innerHTML='<article>該当する答案がありません。</article>'
 const q=qOf(a),f=a.final,ms=f?.marks||a.working||a.proposal?.marks||[]
 box.innerHTML='<article class="answer"><div class="row"><h2>'+e(a.person)+'</h2><em>'+e(q.subject)+'　v'+q.version+'</em></div><details><summary>'+e(q.title)+'　／　問題を確認</summary><p>'+e(q.caseText)+'\n'+e(q.prompt)+'</p><b>解答例</b><p>'+e(q.example)+'</p></details><h3>答案原文</h3><p id="original">'+e(a.text)+'</p>'+(a.error?'<p class="warn">'+e(a.error)+'</p>':'')+(a.hold?'<p class="warn">保留理由　'+e(a.hold)+'</p>':'')+'<small>原文を選択し、項目の「引用」を押すと根拠を差し替えられます。</small>'+(a.history.length?'<details><summary>以前の判断 '+a.history.length+'件</summary>'+a.history.map(h=>'<p>v'+h.version+' '+e(h.why)+'　'+(h.final?RM.sum(h.final.marks)+'点 '+e(h.final.memo):h.state)+'</p>').join('')+'</details>':'')+'</article><article class="marks"><div class="row"><h2>'+(f?'確定結果':'項目別の確認')+'</h2><strong class="score"><span id="total"></span> / '+RM.max(q)+'点</strong></div><small>'+e(a.proposal?.model||'手動採点')+(a.proposal?.model==='固定教材'?' ・ 意図的な誤案を含みます':'')+'</small>'+q.criteria.map((c,i)=>{
 const p=a.proposal?.marks[i],m=ms[i]
 return '<div class="criterion"><div class="row"><b>'+e(c.name)+'</b><select aria-label="'+e(c.name)+'" id="score'+i+'" '+(f?'disabled':'')+'>'+options([['','未選択'],...c.levels.map((l,k)=>[k,k+'点'])],m?.score??'')+'</select></div><div class="rule" id="rule'+i+'"></div>'+(p?'<div class="why">'+(p.uncertain?'<em class="orange">要確認</em> ':'')+'案 '+p.score+'点　'+e(p.reason)+' '+e(p.alternative)+'</div>':'')+'<div class="inline"><input aria-label="引用 '+(i+1)+'" id="quote'+i+'" value="'+e(m?.quote||'')+'" placeholder="加点時は原文を引用" '+(f?'disabled':'')+'>'+btn('引用','cite:'+i,'tiny',!!f)+'</div></div>'
 }).join('')+field('判断メモ','memo',f?.memo||a.hold||'',2,!!f)+'<div class="actions foot">'+(f?btn('再採点する','reset'):btn('保留','hold')+btn('確定して次へ '+icon(5),'confirm','primary'))+'</div></article>'
 total()
}
function total(){const q=qOf(current());let n=0,missing=0;q.criteria.forEach((c,i)=>{const v=$('score'+i).value;if(v==='')missing++;else n+=+v;$('rule'+i).textContent=c.levels[v]||c.levels.map((x,i)=>i+'点 '+x).join(' ／ ')});$('total').textContent=missing?'—':n}

function fresh(){return {id:RM.id(),version:0,subject:'',title:'',caseText:'',prompt:'',example:'',criteria:[{id:RM.id(),name:'',levels:['','']}],anchors:[]}}
function ratings(q){return (s().ratings||[]).filter(r=>r.qid===q.id&&r.version===q.version)}
function calibrate(i){
 const q=s().questions[i],all=ratings(q),did=all.some(t=>t.by===state.by),compare=all.length>=2
 let body='<p>'+e(q.prompt)+'</p><p>'+e(q.caseText)+'</p><small>同じ端末で担当を交代し、2人の入力後に参照点と照合します。実際の認証はありません。</small>'
 q.anchors.forEach((a,j)=>{
 body+='<h3>試行答案 '+(j+1)+'</h3><p>'+e(a.text)+'</p>'
 if(compare){
 const split=q.criteria.map((c,h)=>new Set(all.map(r=>r.values[j][h])).size>1)
 body+='<b>担当間の不一致 '+split.filter(Boolean).length+'項目</b>'+table(['項目',...all.map(r=>r.by),'参照案'],q.criteria.map((c,h)=>[(split[h]?'△ ':'')+c.name,...all.map(r=>r.values[j][h]),a.expected[h]]))+'<p>'+e(a.note)+'</p>'
 }else if(!did)body+=q.criteria.map((c,h)=>'<label>'+e(c.name)+'<select id="r'+j+'_'+h+'">'+options([['','点を選択'],...c.levels.map((l,k)=>[k,k+'点 '+l])],'')+'</select></label>').join('')
 })
 body+=compare?'<p>合意した変更は「確認・改訂」から記録してください。</p>':did?'<p>保存しました。担当表示名を変更して次の方が採点してください。</p>':btn(e(state.by)+' の判断を保存','rate:'+i,'primary')
 modal('目線合わせ ・ v'+q.version,body)
}
function author(){
 const x=s(),locked=x.roster.length>0
 if(!draft){$('body').innerHTML=listing(x,locked);return}
 const d=draft
 $('body').innerHTML='<div class="edit"><article><div class="row"><h2>出題内容</h2>'+btn('下書き保存','draftSave')+btn('一覧に戻る','cancel')+'</div>'+field('科目','subjectName',d.subject,0,locked)+field('設問名','title',d.title,0,locked)+field('事例・資料','caseText',d.caseText,5,locked)+field('問題文','prompt',d.prompt,4,locked)+field('解答例（出題用には含みません）','example',d.example,4)+'<h3>目線合わせ</h3><small>境界となる答案を使い、項目順に点数をカンマ区切りで入力します。</small>'+d.anchors.map((a,i)=>'<div class="line">'+field('試行答案','text'+i,a.text,3)+field('項目別の参照点','expected'+i,a.expected.join(','))+field('判断が分かれる理由','note'+i,a.note,2)+btn('試行答案を外す','dropAnchor:'+i)+'</div>').join('')+btn('試行答案を追加','anchor')+'</article><article><h2>採点基準</h2><small>各点の条件はそのまま採点依頼に入ります。</small>'+d.criteria.map((c,i)=>'<div class="line">'+field('項目 '+(i+1),'name'+i,c.name)+c.levels.map((l,k)=>field(k+'点','l'+i+'_'+k,l,2)).join('')+'<div class="actions">'+btn('段階＋','more:'+i)+btn('段階−','less:'+i,'',c.levels.length<=2)+btn('項目を外す','drop:'+i,'',d.criteria.length<=1)+'</div></div>').join('')+btn('採点項目を追加','criterion')+field('合意内容・改訂理由','agreement',d.agreement||'',2)+(locked?'<p class="warn">承認すると、この設問の全答案を再採点に戻します。変更前の判断は履歴に残ります。</p>':'')+btn('差分を確認','diff')+' '+btn('基準を承認','approve','primary')+'</article></div>'
}
function collect(){
 const d=draft;d.subject=$('subjectName').value
 for(let k of ['title','caseText','prompt','example','agreement'])d[k]=$(k).value
 d.criteria.forEach((c,i)=>{c.name=$('name'+i).value;c.levels=c.levels.map((_,k)=>$('l'+i+'_'+k).value)})
 d.anchors.forEach((a,i)=>{a.text=$('text'+i).value;a.note=$('note'+i).value;a.expected=$('expected'+i).value.split(/[,、，]/).map(v=>v.trim()===''?'':Number(v))})
}
function intake(){
 const x=s()
 if(x.roster.length){$('body').innerHTML='<article><h2>'+x.roster.length+'名の答案を受付済み</h2><p>'+x.questions.length+'問・'+x.answers.length+'答案。別の試験回は「前回から準備」から開始できます。</p>'+btn('採点・確認へ','page:2','primary')+table(['受験番号','選択点'],x.roster.map(p=>[p.person,p.choice]))+'</article>';return}
 const select=(name,label,guess)=>'<label>'+label+'<select id="'+name+'">'+options([[-1,name==='choice'?'なし（0点）':'列を選択'],...grid[0].map((h,i)=>[i,(i+1)+'　'+h])],grid[0].findIndex(h=>h===guess))+'</select></label>'
 $('body').innerHTML='<article><h2>試験システムからの出力を取り込む</h2><p>合成データ専用。先頭行が見出し、1人1行のExcelまたはUTF-8 CSVを選択します。数式は値に変換し、白紙答案は［白紙］と明記してください。</p>'+(!x.questions.length?btn('先に設問を登録','page:0'):'<div class="actions">'+btn('ファイルを選択','upload','primary')+btn('ひな型を取得','template')+'</div>')+(grid?'<h3>列の対応　'+(grid.length-1)+'行</h3>'+table(grid[0],grid.slice(1,3))+select('person','受験番号','受験番号')+select('choice','選択式の合計','選択点')+x.questions.map((q,i)=>select('q'+i,e(q.title),q.title)).join('')+field('照合用の受験予定人数','count')+btn('内容を確認して受付','accept','primary'):'')+'</article>'
}
function summary(){
 const x=s(),all=x.answers,n=all.filter(a=>a.final).length,done=n>0&&n===all.length
 $('body').innerHTML='<div class="tools">'+btn('結果Excelを保存','results','primary',!done)+btn('採点・確認へ','page:2')+'</div><article><h2>確定 '+n+' / '+all.length+' 件</h2><p>'+(done?'選択点は受験者ごとに一度だけ合算します。':'全答案の確定後に結果を出力できます。')+'</p>'+table(['設問','版','確定数','平均点','案から点を修正','保留'],x.questions.map(q=>{
 const aa=all.filter(a=>a.qid===q.id),ff=aa.filter(a=>a.final)
 return [q.title,q.version,ff.length,ff.length?(ff.reduce((t,a)=>t+RM.sum(a.final.marks),0)/ff.length).toFixed(2):'—',ff.filter(a=>a.proposal&&a.final.marks.some((m,i)=>m.score!==a.proposal.marks[i].score)).length,aa.filter(a=>a.state==='保留').length]
 }))+ '<h3>項目ごとの見直し</h3>'+table(['設問','項目','引上げ','引下げ','案付き確定'],x.questions.flatMap(q=>{const ff=all.filter(a=>a.qid===q.id&&a.final&&a.proposal);return q.criteria.map((c,i)=>{const dif=ff.map(a=>a.final.marks[i].score-a.proposal.marks[i].score);return [q.title,c.name,dif.filter(d=>d>0).length,dif.filter(d=>d<0).length,ff.length]})}))+'</article><article><h2>操作履歴</h2>'+table(['日時','処理','内容'],x.events.slice(-100).reverse().map(x=>[new Date(x.at).toLocaleString('ja-JP'),x.type,x.detail]))+'</article>'
}
function leave(){return !dirty||confirm('未保存の入力を破棄しますか？')}
function clearUI(){draft=grid=aid=null;filter='全件';qid=search='';dirty=false}
const localAI=document.body.dataset.local==='live'
function aiDialog(author){
 modal(author?'AI作問の連携':'AI採点の連携','<p>合成データのみ。依頼ファイルを保存し、別途提供するPython接続ツールで処理後、結果JSONを読み込みます。ファイル出力だけでは外部AIに送信しません。</p>'+(author?field('測りたい能力・科目・出題条件','brief','',4):'<p>対象は未採点の答案のみです。失敗した答案は再依頼できます。</p>')+(localAI?'<p>ローカル接続が有効です。直接実行はOpenAI APIへ合成データを送信します。</p>'+btn(author?'AIで作問する':'未採点の先頭10件までを採点','direct','primary'):'')+'<div class="actions">'+btn('依頼JSONを保存',author?'briefOut':'gradeOut','primary')+btn('結果を読み込む',author?'authorIn':'gradeIn')+'</div>')
}
async function action(code){
 const [k,arg]=code.split(':'),i=Number(arg),x=s(),a=current()
 if(['page','pick','prev','next','new','jobs','cancel','who'].includes(k)&&!leave())return
 if(k==='close')return $('modal').close()
 if(k==='help')return modal('RM試験室について','<p>架空の教材で作問から結果の照合まで試せます。改訂演習では6科目の前回例を修正できます。試験一覧の春期演習では固定採点案の確認を試せます。</p><p>新しい試験では、承認した設問を引き継ぐか、白紙から作成できます。採点の最終判断は人が行います。</p><p>保存はこのブラウザ内だけです。履歴は監査用の改変防止記録ではありません。実際の個人情報・試験情報は入力しないでください。</p>'+btn('閉じる','close'))
 if(k==='delta')return download(Sheets.write({改訂差分:Revision.report(x)}),'前回比較.xlsx')
 if(k==='diff')return previewDiff()
 if(k==='new')return startNext()
 if(k==='create'){
 const from=$('fromExam').value
 const name=$('newName').value.trim()
 RM.check(!state.exams.some(t=>t.name===name),'別の試験名にしてください')
 const y=Revision.carry(from==='six'?Revision.training():state.exams.find(t=>t.id===from),name)
 state.exams.push(y);state.active=y.id;await save();clearUI();page=0;$('modal').close();return render()}
 if(k==='who')return modal('担当者の表示名',field('演習用の表示名（本人認証なし）','by',state.by)+btn('変更','by','primary'))
 if(k==='by'){RM.check($('by').value.trim(),'担当者名を入力してください');state.by=$('by').value;await save();$('modal').close();return render()}
 if(k==='page'){clearUI();page=i;return render()}
 if(k==='jobs'||k==='authorAI')return aiDialog(k==='authorAI')
 if(k==='briefOut'){RM.check($('brief').value.trim(),'出題条件を指定してください');return json({mode:'author',brief:$('brief').value},'作問依頼')}
 if(k==='gradeOut'){const j=RM.job(x);await save();json(j,'採点依頼');$('modal').close();return render()}
 if(k==='authorIn'||k==='gradeIn'||k==='direct'){
 const writing=k==='authorIn'||(k==='direct'&&!!$('brief'))
 const put=async obj=>{
 if(writing){
 RM.check(obj.mode==='author','作問用の結果が必要です')
 const q=obj.question
 const d={id:RM.id(),version:0,subject:q.subject,title:q.title,caseText:q.caseText,prompt:q.prompt,example:q.example,criteria:q.criteria.map(c=>({name:c.name,levels:c.levels,id:RM.id()})),anchors:q.anchors||[]}
 RM.validate(d);draft=d;dirty=true
 }else{const r=RM.apply(x,obj);await save();toast('取込 '+r.accepted+'件　対象外 '+r.stale+'件　失敗 '+r.failed+'件')}
 $('modal').close();render()
 }
 if(k!=='direct')return file(buf=>put(JSON.parse(new TextDecoder().decode(buf))),'.json')
 RM.check(localAI,'ローカル接続が必要です')
 const todo=x.answers.filter(a=>a.state==='未採点').slice(0,10)
 RM.check(writing?$('brief').value.trim():todo.length,'出題条件または未採点の答案が必要です')
 if(!confirm((writing?'出題条件':todo.length+'件の答案と設問・基準')+'をOpenAI APIへ送信します。合成データのみ。API料金が発生します。実行しますか？'))return
 const data=writing?{mode:'author',brief:$('brief').value}:RM.job(x,10)
 if(!writing)await save()
 const button=$('modal').querySelector('.primary');button.disabled=true;button.textContent='実行中…'
 try{
 const r=await fetch('/api/rm',{method:'POST',headers:{'Content-Type':'application/json','X-RM-Consent':'synthetic-only'},body:JSON.stringify(data)})
 const out=await r.json();RM.check(r.ok,out.error||'接続を確認してください');await put(out)
 }finally{button.disabled=false;button.textContent='再実行'}
 return}
 if(k==='cal')return calibrate(i)
 if(k==='rate'){
 const q=x.questions[i],all=ratings(q)
 RM.check(!all.some(t=>t.by===state.by),'既に入力済みです。担当者を切り替えてください')
 const values=q.anchors.map((a,j)=>q.criteria.map((c,h)=>{
 const v=$('r'+j+'_'+h).value;RM.check(v!=='','すべての項目を採点してください');return Number(v)
 }))
 x.ratings??=[];x.ratings.push({qid:q.id,version:q.version,by:state.by,values})
 RM.event(x,'試行採点',q.title+' '+state.by);await save();$('modal').close();return calibrate(i)
 }
 if(k==='add'||k==='edit'){draft=k==='add'?fresh():RM.clone(x.questions[i]);draft.agreement='';author();return}
 if(k==='draftLoad'){draft=RM.clone(x.draft);return author()}
 if(k==='draftSave'){collect();if(x.draft&&x.draft.id!==draft.id&&!confirm('保存済みの下書き1件を置き換えますか？'))return;x.draft=RM.clone(draft);await save();return toast('下書きを保存しました')}
 if(k==='cancel'){draft=null;dirty=false;return author()}
 if(k==='public')return download(Sheets.csv([['科目','設問ID','設問名','事例','問題文'],...x.questions.map(q=>[q.subject,q.id,q.title,q.caseText,q.prompt])]),'出題用.csv')
 if(k==='md')return download(x.questions.map(q=>'# '+q.title+' v'+q.version+'\n'+q.caseText+'\n'+q.prompt+'\n解答例 '+q.example+'\n'+q.criteria.map(c=>'## '+c.name+'\n'+c.levels.map((v,i)=>'- '+i+'点 '+v).join('\n')).join('\n')).join('\n\n'),'採点基準.md')
 if(draft){
 collect();const d=draft,c=d.criteria[i];dirty=true
 if(k==='criterion')d.criteria.push(fresh().criteria[0])
 if(k==='anchor')d.anchors.push({text:'',expected:[],note:''})
 if(k==='dropAnchor')d.anchors.splice(i,1)
 if(k==='more')c.levels.push('')
 if(k==='less')c.levels.pop()
 if(k==='drop')d.criteria.splice(i,1)
 if(k==='approve'){RM.validate(d);RM.check(d.agreement.trim(),'合意内容を入力してください');if(x.answers.length&&!confirm('この設問の全答案を再採点に戻しますか？'))return;RM.approve(x,d,state.by+'　'+d.agreement.trim());if(x.draft?.id===d.id)delete x.draft;await save();draft=null;toast('承認しました')}
 return author()
 }
 if(k==='template')return download(Sheets.write({答案:[['受験番号','選択点',...x.questions.map(q=>q.title)]]}),'答案ひな型.xlsx')
 if(k==='upload')return file(buf=>{const g=Sheets.read(buf);RM.check(g.length>1,'答案がありません');grid=g;intake()},'.csv,.xlsx')
 if(k==='accept'){
 const rows=Sheets.parse(grid,{person:+$('person').value,choice:+$('choice').value,questions:Object.fromEntries(x.questions.map((q,i)=>[q.id,+$('q'+i).value]))},x.questions)
 RM.check(rows.length===Number($('count').value),'予定人数と一致しません')
 RM.intake(x,rows);await save();clearUI();page=2;return render()}
 if(k==='results')return download(Sheets.write(RM.release(x)),'試験結果.xlsx')
 if(k==='pick'){aid=arg;dirty=false;return review()}
 if(k==='prev'||k==='next'){let rows=list();aid=rows[rows.indexOf(a)+(k==='next'?1:-1)]?.id;dirty=false;return review()}
 if(k==='cite'){const sel=getSelection();RM.check($('original').contains(sel.anchorNode)&&sel.toString()&&a.text.includes(sel.toString()),'答案原文を先に選択してください');$('quote'+i).value=sel.toString();dirty=true;return}
 if(k==='reset'){const reason=prompt('再採点する理由');if(!reason)return;RM.archive(a,reason);RM.event(x,'再採点',a.person+' '+reason);filter='全件';await save();return review()}
 if(k==='confirm'||k==='hold'){
 const note=$('memo').value.trim(),rows=list(),pos=rows.indexOf(a)
 if(k==='hold'){RM.check(note,'保留理由を記入してください');a.working=qOf(a).criteria.map((c,i)=>({cid:c.id,score:$('score'+i).value===''?null:+$('score'+i).value,quote:$('quote'+i).value}));a.state='保留';a.hold=note;RM.event(x,'保留',a.person+' '+note)}
 else RM.decide(x,a,qOf(a).criteria.map((c,i)=>({cid:c.id,score:$('score'+i).value===''?null:+$('score'+i).value,quote:$('quote'+i).value})),note,state.by)
 await save();aid=rows.slice(pos+1).concat(rows.slice(0,pos)).find(r=>!r.final&&r.state!=='保留')?.id||a.id;review();toast(k==='hold'?'保留しました':'確定しました')
 }
}
document.onclick=async ev=>{const b=ev.target.closest('button');if(!b||busy)return;busy=true;try{await action(b.dataset.act)}catch(x){toast(x.message)}finally{busy=false}}
document.onmousedown=ev=>{if(ev.target.closest('[data-act^="cite:"]'))ev.preventDefault()}
document.oninput=ev=>{
 const k=ev.target.id
 if(k==='search'){if(!leave()){ev.target.value=search;return}dirty=false;search=ev.target.value;list();card();return}
 if(ev.target.closest('.edit,.marks'))dirty=true
 if(k.startsWith('score'))total()
}
document.onchange=async ev=>{
 const el=ev.target,k=el.id
 if(!['exam','subject','filter'].includes(k))return
 if(!leave()){el.value=k==='exam'?state.active:k==='subject'?qid:filter;return}
 dirty=false
 if(k==='exam'){state.active=el.value;clearUI();page=s().answers.length?2:0;render()}
 else {if(k==='subject')qid=el.value;else filter=el.value;review()}
}
window.onbeforeunload=ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}}
init()
