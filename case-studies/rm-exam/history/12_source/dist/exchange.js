const columns=()=>['受験番号','地域',...e.qs.map(q=>q.title)]
let batch=[]
function upload(){
 if(!e.locked)return title('答案受付')+blank('基準を固定してから受付を開始します','点検記録を残した後、試行採点画面で固定できます。',btn('試行採点へ',"go('trial')",'primary'))
 return title('答案受付','受験番号は文字列で管理。欠席者は採点から除外し、白紙と未提出を区別します。',btn('Excelひな形','template()','','download'))+
 '<div class="stack">'+(e.people.length?'<section class="card"><div class="head between"><h2>受付済み '+e.people.length+' 名</h2>'+btn('採点・裁定へ',"go('marks')",'primary')+'</div>'+table(['受験番号','地域',...e.qs.map((_,i)=>'第'+(i+1)+'問')],e.people.slice(0,15).map(r=>[esc(r.id),esc(r.unit),...r.texts.map(t=>norm(t)==='[白紙]'?'白紙':t.length+'字')]))+foot('<small>先頭15名まで表示</small>'+btn('受領一覧','receipt()','link','download'))+'</section>':'')+
 `<div class="card padded stack"><h2>提出者名簿と答案を照合</h2><p class="soft">正式な受付台帳から今回の提出者番号だけを貼り付けてください。欠席・未提出の判定は台帳側で行います。台帳にいない番号、重複、空欄の答案を含む取込は停止します。</p>
 ${area('roster','この追加分の提出者番号（1行1名）','',3)}
 <div class="two"><label>答案Excel（先頭シート）<input type="file" accept=".xlsx" onchange="act(()=>readAnswers(this.files[0]))"></label><div>${area('paste','または表から貼り付け（見出しなし、タブ区切り）','',3)}<p class="hint">${esc(columns().join(' ｜ '))}</p>${btn('貼付内容を照合','pasteAnswers()')}</div></div>
 <p class="soft">実際の白紙は ［白紙］ と記載します。追加前に空欄を照合してください。</p><div id="preview"></div></div></div>`
}
function template(){excel('答案取込',{答案:[columns()]})}
function receipt(){excel('受領一覧',{受領:[columns(),...e.people.map(r=>[r.id,r.unit,...r.texts])]})}
function previewBatch(rows){
 batch=[];$('preview').innerHTML=''
 let people=incoming(e,rows),ids=val('roster').replace(/\r/g,'').trimEnd().split('\n')
 requireOK(ids.length===people.length&&unique(ids)&&people.every(r=>ids.includes(r.id)),'提出者名簿と受験番号が一致しません。欠落・余分・重複・先頭ゼロを確認してください')
 batch=people
 $('preview').innerHTML='<h3>'+people.length+'名一致　白紙 '+people.flatMap(r=>r.texts).filter(t=>norm(t)==='[白紙]').length+' 件</h3>'+table(columns(),rows.slice(0,3).map(r=>r.map(esc)))+foot(btn('この内容を受け付ける','receive()','primary'))
}
function pasteAnswers(){previewBatch(val('paste').replace(/\r/g,'').replace(/\n+$/,'').split('\n').map(r=>r.split('\t')))}
async function readAnswers(f){
 batch=[];$('preview').innerHTML=''
 let rows=await readBook(f)
 requireOK(JSON.stringify(rows.shift())===JSON.stringify(columns()),'列見出しが異なります。現在の試験のひな形を使用してください')
 previewBatch(rows)
}
async function receive(){
 requireOK(batch.length,'照合してください')
 e.people.push(...batch);e.ai=e.job=null
 query='';filter=1;page='marks';k=0
 let n=batch.length;batch=[]
 await save('提出者番号照合・答案受付',n+'名')
}
function result(){
 let n=e.people.filter(finalised).length,yes=e.people.filter(r=>finalised(r)&&markTotal(r)>=e.cut).length
 if(!e.people.length)return title('認定結果')+blank('受験者がいません','登録後に確定状況を確認できます。',btn('答案受付へ',"go('upload')"))
 let readyRows=e.people.filter(finalised)
 let distribution=times(5,i=>readyRows.filter(r=>Math.min(4,Math.floor(5*markTotal(r)/cap(e)))===i).length)
 return title('認定結果','全問確定 '+n+' / '+e.people.length+'名　・　合格点 '+e.cut+' / '+cap(e)+'点',btn('疑義を管理','examHealth()')+btn('確定結果Excel','resultBook()','primary','download'))+`
 <div class="stack">${caution(e)}${ready(e)?'':'<div class="band gold">全体の決裁は保留中です。未確定 '+(e.people.length-n)+' 名　設問の疑義 '+e.issues.length+' 件。以下は暫定値です。</div>'}
 <div class="two">
 <div class="card padded"><h2>得点率の分布　<span class="teal">${yes} 名が合格点以上</span></h2>${distribution.map((v,i)=>'<div class="row gap"><span class="soft" style="width:82px">'+(20*i)+'–'+(i===4?'100%':'<'+(i+1)*20+'%')+'</span><div class="mini grow"><i style="width:'+100*v/(n||1)+'%"></i></div><b>'+v+'名</b></div>').join('')}</div>
 <div class="card padded"><h2>設問の点検</h2><p class="hint">得点率は全問確定者、相違は二次採点済みの答案が分母です。</p>
 ${table(['設問','得点率','観点相違あり',''],e.qs.map((q,i)=>{
 let paired=e.people.map(r=>r.gs[i]).filter(g=>g.b)
 return ['第'+(i+1)+'問',n?Math.round(100*sum(readyRows.map(r=>sum(r.gs[i].final.scores)))/(8*n))+'%':'—',paired.filter(mismatch).length+' / '+paired.length,btn('点検','k='+i+';go("exam")','link')]
 }),'compact')}</div></div>
 <div class="card"><div class="head between"><h2>受験者別</h2>${btn('担当者別の集計','operators()','link')}</div>${table(['番号',...e.qs.map((_,i)=>'第'+(i+1)+'問'),'合計','判定','版間の変化'],e.people.map((r,j)=>{
 let prev=e.archive[0],old=prev?.people.find(p=>p.id===r.id)
 let dif=old&&finalised(old)&&finalised(r)?markTotal(old)+' → '+markTotal(r)+((markTotal(old)>=prev.cut)!==(markTotal(r)>=e.cut)?' 合否反転':''):'—'
 return [esc(r.id),...r.gs.map((g,i)=>btn(g.final?sum(g.final.scores)+'点':stage(e,r,g),'showMark('+j+','+i+')','link')),finalised(r)?markTotal(r):'—',finalised(r)&&ready(e)?(markTotal(r)>=e.cut?chip('合格','green'):chip('不合格')):chip('保留','gold'),dif]
 }))}</div></div>`
}
function operators(){
 let m=new Map()
 e.people.forEach(r=>r.gs.forEach(g=>['a','b','final'].forEach((slot,h)=>{
 let a=g[slot];if(!a)return
 let v=m.get(a.by)||[0,0,0,0];v[h]++;if(h===2&&mismatch(g))v[3]++;m.set(a.by,v)
 })))
 pop('担当者別の作業件数',table(['担当','一次','二次','確定','不一致の裁定'],[...m].map(([n,v])=>[esc(n),...v]))+'<p class="padded soft">担当名は自己申告。件数を評価者の能力や精度と解釈しないでください。</p>')
}
async function resultBook(){
 let rows=release(e)
 excel(e.name+'-v'+e.v,{確定結果:[['試験','版',...columns(),'得点','満点','合格点','判定'],...rows],
 観点別:[['番号','設問','能力','一次','二次','確定','確定引用','理由','担当'],...e.people.flatMap(r=>r.gs.flatMap((g,i)=>g.final.scores.map((s,b)=>[r.id,qname(i),skills(e)[b],g.a.scores[b],g.b?.scores[b]??'',s,g.final.quotes[b],g.final.note,g.final.by])))],
 評価基準:[['設問',...ruleHeader],...e.qs.flatMap(q=>q.cs.map(c=>[q.title,...ruleKeys.map(a=>c[a])]))]})
 await save('確定結果を出力',rows.length+'名')
}
function journal(){
 return title('版・操作履歴','この端末上の記録です。改ざん防止や本人認証はありません。',btn('使い方・資料','guide()','','help'))+
 '<div class="stack">'+e.archive.map((x,i)=>'<div class="card padded between"><h2>第'+x.v+'版　'+x.people.length+' 名</h2><span>'+esc(x.why)+'</span>'+btn('旧版を見る','past('+i+')')+'</div>').join('')+
 (e.closed||[]).map((x,i)=>'<div class="card padded between"><h3>再審査前　'+esc(x.id)+'</h3>'+esc(x.why)+btn('旧評定を見る','prior('+i+')')+'</div>').join('')+
 '<section class="card">'+table(['日時','担当','版','操作','対象・理由'],e.logs.map(l=>[new Date(l.at).toLocaleString('ja-JP'),esc(l.by),l.v,esc(l.event),esc(l.detail)]))+'</section></div>'
}
function prior(i){let z=e.closed[i];pop('旧評定　'+z.id,'<div class="padded stack">'+z.gs.map(ratings).join('')+'<p>旧実践計画 '+z.plans.length+'件</p></div>',true)}
function past(i){
 let x=e.archive[i]
 pop('第'+x.v+'版　合格点 '+x.cut+' 点','<div class="padded stack">'+x.qs.map(q=>'<details><summary>'+esc(q.title)+'</summary>'+table(['能力','2点','1点','0点'],q.cs.map(c=>[c.skill,c.full,c.part,c.zero].map(esc)))+'</details>').join('')+'<h3>旧実践計画 '+x.plans.length+'件</h3>'+table(['番号','旧合計','旧確定理由・引用'],x.people.map(r=>[esc(r.id),finalised(r)?markTotal(r):'—',esc(r.gs.map(g=>g.final?g.final.note+' '+g.final.quotes.join(' / '):'未確定').join(' ｜ '))]))+'</div>',true)
}
function ai(){
 let html=title('AI比較検証','人の確定後、同じ答案へのモデル評定と比較します。比較結果は認定や実践候補に反映しません。')+
 '<div class="card padded stack"><h2>比較用ファイルの受け渡し</h2><p>外部通信は行いません。合成データを対象に、実行環境で「使い方・資料」の compare.py と AI.md を使用します。問題・資料・答案の本文は含まれます。受験番号と人の評点は含めません。</p>'+
 '<div class="flow">'+btn('比較用JSONを作成','makeJob()','primary','download')+btn('使い方・資料','guide()')+'</div>'+
 (e.job?'<label>対応する ui.json を読み込む<input type="file" accept=".json" onchange="act(()=>acceptAI(this.files[0]))"></label>':'')+'</div>'
 if(!e.ai)return html+observedSection()+'<div class="notice spaced">選択中の試験はモデル結果未取込です。全員の全問を確定し、設問の疑義を解消した後に比較できます。</div>'
 let a=e.ai.items,d=a.filter(t=>t.scores.some((s,h)=>s!==e.people[t.j].gs[t.k].final.scores[h]))
 return html+observedSection()+'<div class="card spaced"><div class="head"><h2>'+esc(e.ai.model)+'　観点相違 '+d.length+' / '+a.length+'件</h2><p class="hint">取込値の出所は未認証。合成評点と一致しても妥当性を証明しません。</p></div>'+table(['番号','設問','確定','モデル','観点差',''],a.map((t,i)=>{
 let r=e.people[t.j],s=r.gs[t.k].final.scores
 return [esc(r.id),t.k+1,sum(s),sum(t.scores),s.filter((x,b)=>x!==t.scores[b]).length,btn('根拠','aiDetail('+i+')','link')]
 }))+'</div>'
}
function aiDetail(i){
 let t=e.ai.items[i],r=e.people[t.j]
 pop('比較　'+r.id,'<div class="padded stack"><p>'+esc(r.texts[t.k])+'</p>'+table(['観点','確定','候補','モデルの引用','理由'],skills(e).map((s,h)=>[esc(s),r.gs[t.k].final.scores[h],t.scores[h],esc(t.quotes[h]),esc(t.reasons[h])]))+'</div>',true)
}
async function makeJob(){
 requireOK(ready(e),'全問確定し疑義を解消してください')
 let token=uid(),refs=[],items=[]
 e.people.forEach((p,j)=>p.texts.forEach((text,k)=>{let id=uid();refs.push({id,j,k});items.push({id,text,q:e.qs[k]})}))
 e.job={token,refs}
 await save('比較用JSON作成',refs.length+'件')
 download('input.json',new Blob([JSON.stringify({token,items})],{type:'application/json'}))
}
async function acceptAI(f){
 requireOK(ready(e),'認定再点検中は比較できません')
 let d=JSON.parse(await f.text())
 let items=checkAI(e,d)
 e.ai={model:d.model,items};e.job=null;await save('AI比較取込',d.model)
}
