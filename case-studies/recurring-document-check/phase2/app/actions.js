function createCase(i=0){
 modal('案件を作成','<label>適用する基準<select id="bookChoice">'+opt(books.map(b=>b.name+' v'+b.v),books[i].name+' v'+books[i].v)+'</select></label>'+input('name','案件名')+input('owner','担当者','佐藤')+'<div class="buttons">'+btn('作成して資料を登録','newCase()','primary')+'</div>')
 $('bookChoice').selectedIndex=i
}
async function newCase(){
 if(!value('name')||!value('owner'))throw Error('案件名と担当者を入力してください')
 let {past,versions,...b}=books[$('bookChoice').selectedIndex],n=caseOf(value('name'),b,[],value('owner'))
 await put('case',n);cases.unshift(n);closeDlg();openCase(0);documents()
}
function documents(){
 let editable=c.phase!=='確定'&&c.phase!=='再鑑待ち',latest=books.find(b=>b.id===c.book.id),conditions=[...new Set(c.book.rules.map(r=>r.when).filter(Boolean))]
 modal('資料と適用条件','<div class="hint">'+esc(c.book.name)+' v'+c.book.v+'　'+esc([...new Set(c.book.rules.flatMap(r=>r.type==='書類'?[r.a]:[r.a,r.b].filter(k=>k.includes('#')).map(k=>k.split('#')[0])))].join(' ・ '))+'</div>'+c.docs.map((d,i)=>'<div class="row wrap"><b>'+esc(d.name)+'</b><small>v'+d.v+'</small><span class="push"></span>'+btn('原文','see('+i+')','link')+(editable?btn('差し替え','replaceDoc('+i+')'):'')+'</div><p class="meta">'+esc(d.parts?.map(p=>p.name+(p.empty?'（未読）':'')+(p.merges?' 結合'+p.merges+'件':'')).join(' / ')||d.text.length+' 文字')+'</p>').join('')+(editable?'<hr>'+btn('書類を追加','replaceDoc(-1)','','plus')+(latest?.v>c.book.v?btn('基準 v'+latest.v+' に切り替え','upgrade()'):'')+conditions.map((k,i)=>'<label>'+esc(k)+'<select id="flag'+i+'">'+opt(['未選択','対象','対象外'],c.answers[k])+'</select></label>').join('')+'<div class="buttons">'+btn('条件を反映してチェック','execute()','primary')+'</div><small>チェック前の条件変更は保存されません。</small>':''))
}
function see(i){if(c.rows.length){doc=i;page=0;mode=2;closeDlg();render()}else modal(c.docs[i].name,'<pre>'+esc(c.docs[i].text||'抽出できませんでした')+'</pre>'+btn('戻る','documents()'))}
function replaceDoc(i){
 let d=c.docs[i]
 modal(d?'書類を差し替え':'書類を追加','<label>PDF・Excel・画像・テキスト<input id="file" type="file" accept=".xlsx,.txt,.tsv,.csv,.pdf,.jpg,.jpeg,.png"></label>'+input('dn','基準での書類名',d?.name||'','未入力時は拡張子を除いたファイル名')+'<label>または本文を直接入力<textarea rows="8" id="text" placeholder="項目名：値">'+esc(d&&!d.raw&&!d.original?d.text:'')+'</textarea></label><small>ファイルを選択すると直接入力より優先します。</small><div class="buttons">'+btn('取り込む','attach('+i+')','primary')+'</div>')
 if(d)$('dn').disabled=true
}
function invalidate(n){n.rows=[];n.phase='受付';n.checker=''}
async function attach(i){
 let f=$('file').files[0],name=value('dn'),next=copy(c),old=next.docs[i]
 if(!f&&(!value('text')||!name))throw Error('書類名と本文、またはファイルを指定してください')
 let d=f?await ingestFile(f):documentOf(name,value('text'))
 d.name=name||d.name
 if(!d.name||d.name.includes('#')||next.docs.some((a,k)=>a.name===d.name&&i!==k))throw Error('書類名の空欄・重複・# を確認してください。既存書類には差し替えを使います。')
 if(!d.raw&&d.text&&next.docs.some(a=>a.text===d.text))throw Error('重複する本文です')
 if(old){
 ;(next.archive??=[]).push(copy(old))
 if(!d.raw&&next.runs.some(r=>r.docs.some(a=>a.name===d.name&&a.text===d.text)))throw Error('過去版と同じ本文です')
 d.id=old.id;d.v=old.v+1;next.docs[i]=d
 }else next.docs.push(d)
 invalidate(next);await saveCase(next,'受領 '+d.name+' v'+d.v);render();documents()
}
async function upgrade(){
 let {past,versions,...b}=books.find(b=>b.id===c.book.id)
 if(!confirm('基準を変更して全ての判断を再確認しますか？'))return
 let n=copy(c);n.book=copy(b);n.answers={};invalidate(n);await saveCase(n,'基準変更 v'+b.v);render();documents()
}
async function execute(retry=false){
 let n=copy(c)
 ;[...new Set(n.book.rules.map(r=>r.when).filter(Boolean))].forEach((k,i)=>{if($('flag'+i))n.answers[k]=value('flag'+i)})
 if(!n.rows.length&&n.runs.length)n.rows=copy(n.runs.at(-1).rows)
 run(n,retry)
 await saveCase(n,'実行 '+n.rows.length+' 件 ／ 未判断 '+counts(n).wait);closeDlg();openCase(cases.indexOf(c));toast('実行しました。未判断 '+counts(n).wait+' 件')
}
function recordDecision(k){
 let x=c.rows[index],r=c.book.rules[index],ls=sourcesFor(r,c.docs)
 if(!ls.length)throw Error('根拠書類がありません')
 let e=x.auto.evidence[0]
 modal(['適合','不備','保留'][k]+' を記録','<p>'+esc(r.label)+'</p><label>根拠書類<select id="src" onchange="sourceText()">'+opt(ls.map(d=>d.name),e?.name)+'</select></label><details><summary>原文を開く</summary><pre id="whole"></pre></details>'+input('quote','引用する原文',e?.quote||'')+'<label>内部の判断理由<textarea id="why">'+esc(value('memo'))+'</textarea></label>'+(k===1?input('outside','提出者への依頼内容（空欄なら内部のみ）'):'')+btn('判断を保存','saveJudgment('+k+')','primary'))
 $('whole').textContent=c.docs.find(d=>d.name===value('src')).text
}
function sourceText(){$('whole').textContent=c.docs.find(d=>d.name===value('src')).text;$('quote').value=''}
async function saveJudgment(k){
 let n=copy(c),x=n.rows[index],h={value:['適合','不備','保留'][k],by:n.owner,at:stamp(),source:value('src'),quote:value('quote'),note:value('why'),external:value('outside')}
 if(!citation(n,n.book.rules[index],h))throw Error('内部の判断理由と、選んだ書類に含まれる原文を入力してください')
 x.human=h;n.runs.at(-1).rows=copy(n.rows);await saveCase(n,x.id+' '+h.value);closeDlg();notes.delete(JSON.stringify([c.id,x.id,c.runs.length]))
 if(k!==2){let i=c.rows.findIndex(t=>pending(c,t));if(i>=0)index=i}
 locate();render()
}
async function undo(){let n=copy(c);n.rows[index].human=null;n.runs.at(-1).rows=copy(n.rows);await saveCase(n,'判断取消 '+n.rows[index].id);render()}
function requests(){
 let letter=external(c)
 modal('修正依頼','<h3>提出者への依頼</h3><p>不備として記録し、外部向けの内容を入力した項目だけを載せます。</p>'+(letter?'<pre>'+esc(letter)+'</pre>'+btn('依頼文を保存','downloadRequest()','primary','download'):'<p class="hint">外部向けの依頼はありません。</p>')+'<hr><h3>内部で確認（依頼文には含みません）</h3>'+c.rows.filter(x=>pending(c,x)||verdict(x)==='不備'&&!x.human?.external).map(x=>'<p>'+esc(x.id+'　'+(x.human?.note||x.auto.reason))+'</p>').join(''))
}
async function downloadRequest(){let s=external(c);await saveCase(copy(c),'修正依頼の作成 '+s);exportFile('修正依頼.txt',s);closeDlg()}
function historyPanel(){
 let prev=c.runs.at(-2),changes=c.rows.filter(x=>x.changed)
 modal('差分・履歴','<p>実行 '+c.runs.length+' 回　変更・再確認 '+changes.length+' 件</p>'+changes.map(x=>btn(x.id+'　'+x.prior+' → '+verdict(x),'jump('+c.rows.indexOf(x)+')','link')).join(' ')+(prev?c.docs.map(d=>{let a=prev.docs.find(o=>o.id===d.id);return a?.v===d.v?'':'<details open><summary>'+esc(d.name)+' v'+(a?.v||'—')+' → v'+d.v+'</summary><pre>'+esc(diffText(a?.text||'',d.text))+'</pre></details>'}).join(''):'')+'<hr>'+c.log.map(t=>'<p>'+esc(t)+'</p>').join('')+btn('記録を保存','downloadLog()','','download'))
}
function diffText(a,b){let x=a.split('\n'),y=b.split('\n');return Array.from({length:Math.max(x.length,y.length)},(_,i)=>x[i]===y[i]?'':'− '+(x[i]||'')+'\n＋ '+(y[i]||'')).filter(Boolean).join('\n')}
function jump(i){closeDlg();pick(i)}
function downloadLog(){exportFile('案件記録.json',JSON.stringify(c,(k,v)=>v instanceof ArrayBuffer?undefined:v,2))}
function submitReview(){
 let n=counts(c),ok=verify(c)
 modal('再鑑へ進む','<p>自動適合 '+n.auto+' 件 ・ 対象外 '+n.out+' 件 ・ 未判断 '+n.wait+' 件 ・ 不備 '+n.bad+' 件</p>'+(ok?btn('再鑑を依頼','transition(1)','primary'):'<p class="error">未判断、不備、処理結果または根拠を確認してください。現在は確定できません。</p>'+btn('未判断を表示','showPending()')))
}
function showPending(){filter='未判断';query='';mode=0;index=Math.max(0,c.rows.findIndex(x=>pending(c,x)));locate();closeDlg();render()}
function signoff(){modal('再鑑・確定',input('who','再鑑者名（一次担当者以外）')+input('return','差戻し理由')+'<div class="buttons">'+btn('差し戻す','transition(0)')+btn('結果を確定','transition(2)','primary')+'</div>')}
async function transition(k){
 let n=copy(c)
 if(k&&!verify(n))throw Error('全項目の整合性を確認できません')
 if(k!==1&&(!value('who')||value('who')===n.owner))throw Error('別の再鑑者名を入力してください')
 if(!k&&!value('return'))throw Error('差戻し理由が必要です')
 n.phase=['確認中','再鑑待ち','確定'][k];if(k===2){n.checker=value('who');n.final=matrix(n)}
 await saveCase(n,n.phase+' '+value('who')+' '+value('return'));closeDlg();render()
}
function exportPanel(){
 modal('確定結果の出力','<p>'+c.rows.length+' 項目 ・ 基準 v'+c.book.v+'</p><div class="scroll" style="max-height:38vh">'+table(c.final[0],c.final.slice(1).map(r=>r.map(esc)))+'</div><label>任意のExcel様式（先頭シートに同一見出しのみ、列順は自由）<input type="file" id="template" accept=".xlsx"></label><div class="buttons">'+btn('Excel を保存','output()','primary','download')+btn('記録を保存','downloadLog()')+'</div>')
}
async function output(){if(c.phase!=='確定'||!verify(c)||!same(matrix(c),c.final))throw Error('確定記録の不一致');let f=$('template').files[0];exportFile('確認結果.xlsx',excel(c.final,f?workbook(await f.arrayBuffer()):null))}
async function aiHelp(){
 let d=c.docs[doc],r=c.book.rules[index],img=$('canvas')?.toDataURL('image/png')
 if(!confirm('現在の書類本文・表示画像と確認項目を外部AIに送信します。合成資料のみ使用してください。送信しますか？'))return
 toast('AI に問い合わせています')
 let a=await bridge('ai',{purpose:'review',text:r.label+'\n'+d.text,...(img?{image:img}:{})})
 modal('AI の参考意見（未採用）','<small>'+esc(a.model)+'</small><p>'+esc(a.suggestion)+'</p><pre>'+esc(a.quote)+'</pre><p>'+(a.quote&&d.text.includes(a.quote)?'抽出本文内で引用を確認':'引用位置は未検証')+'</p>')
}
start().catch(e=>toast(e.message))
function selectEvidence(j){
 let e=c.rows[index].auto.evidence[j]
 focused=e.quote;doc=c.docs.findIndex(d=>d.name===e.name);page=Math.max(0,c.docs[doc].parts?.findIndex(p=>p.text.includes(e.quote))||0);viewer();review()
}
async function navigate(tab){
 if(editing&&!confirm('未保存の基準案を閉じますか？'))return
 editing=false
 if(tab===0)return home()
 if(tab===1)return library()
 await refresh();quality()
}
async function ocrPage(){
 const i=doc,p=page,el=$('canvas')
 if(!el||el.width===0)throw Error('原本を表示してください')
 toast('画像を読み取っています')
 const img=el.toDataURL('image/png'),a=await bridge('ocr',{image:img})
 modal('OCR の抽出候補','<pre>'+esc(a.text)+'</pre><p>原本と照合してください。採用すると書類版が更新され、再実行が必要です。</p><button id="ocrApply" class="primary">抽出結果を採用</button>')
 $('ocrApply').onclick=()=>act(async()=>{
 let next=copy(c),d=next.docs[i]
 ;(next.archive??=[]).push(copy(d));d.v++
 d.parts[p]={...d.parts[p],text:a.text,empty:!a.text.trim(),ocr:a}
 d.text=d.parts.map(z=>z.text).join('\n');invalidate(next);await saveCase(next,'OCR候補を採用 '+d.name+' p.'+(p+1));closeDlg();render();documents()
 })
}
