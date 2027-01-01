
const unique=a=>[...new Set(a)]
let flow=db.flow||{cases:seeds().map(seedProof),index:0,models:models(),serial:4},x,view=0,z,docIndex=0
if(!db.flow){db.flow=flow;flow.cases.forEach((o,i)=>{o.key='F-'+String(1048-i);o.events=[{at:now(),label:'合成資料で受付開始',owner:o.owner}];for(const d of o.docs)if(d.state==='候補')d.suggest=rankKinds(d.text,unique(o.needs.flatMap(n=>n.options)))[0].kind});save()}
function commit(label,tab=0){
 x.events.unshift({label,at:now(),owner:x.owner});save();closeBox();lobby(flow.index,tab)
}
const tag=s=>`<span class="chip ${s==='資料確認'?'purple':s==='引渡し可'||s==='採用'||s==='引渡し済み'?'green':s==='回答待ち'?'blue':'gold'}">${esc(s)}</span>`
function flowHeader(i){
 document.body.classList.add('flow')
 $('nav').innerHTML=['受付','必要資料の設定','検証記録','詳細チェック'].map((t,k)=>btn(t,['lobby()','policies()','metrics()','home(0)'][k],k===i?'on':'')).join('')
}
function selectFrom(list,id,v=0,change=''){return `<select class=wide id="${id}" onchange="${change}">${list.map((t,i)=>`<option value="${i}" ${i===v?'selected':''}>${esc(t)}</option>`).join('')}</select>`}
function lobby(idx=flow.index,t=0){window.scrollTo(0,0);
 delete db.open;c=null;flow.index=idx;x=flow.cases[idx];auditProof(x);z=analyze(x);view=t;save();flowHeader(0)
 const {active,known,open,preview,waiting}=z
 let a=known.covered.length,b=preview.covered.length-a
 $('main').innerHTML=`<div class=rail><section class="side panel"><div class=pad><div class=row><h2>受付案件</h2><small>${flow.cases.length} 件</small>${btn('新規','begin()','push primary',4)}</div>
 <input class=wide style="width:100%" type=search placeholder="案件名・受付番号を検索" oninput="document.querySelectorAll('.case').forEach(b=>b.hidden=!b.textContent.includes(this.value))"></div>
 <div style="max-height:68vh;overflow:auto">${flow.cases.map((o,i)=>`<button class="case ${idx===i?'current':''}" onclick="lobby(${i})"><span class=line><span class=meta>${o.key}</span><span class=push>${tag(analyze(o).stage)}</span></span><b>${esc(o.title)}</b><small>${esc(o.name)}</small></button>`).join('')}</div></section>
 <div class=desk><div class=compact><div class="pair" style="display:flex;margin-bottom:18px">${selectFrom(flow.cases.map(o=>o.title),'mobilecase',idx,'lobby(+this.value)')}${btn('新規','begin()','primary',4)}</div></div>
 <div class=row><div><small>${x.key}　/　${esc(x.name)}　v${x.v}</small><h1>${esc(x.title)}</h1></div><div class=push></div>${!x.done?btn('受付条件','conditions()')+btn('資料を追加','receive()','action',4):btn('記録を保存','record()','',7)}</div>
 <div class="summary panel"><div class=stat><small>確認した要件</small><div class=line><span><b>${a}</b>/ ${active.length}</span><div class=meter>${Array.from({length:Math.min(24,active.length)},(_,i)=>`<i class="${i<a?'y':i<a+b?'p':''}"></i>`).join('')}</div></div></div><div class=stat><small>手元の候補資料</small><b>${open.length}</b>点</div><div class=stat><small>${open.length?'採用後の不足見込':'未充足の資料'}</small><b>${preview.requests.length}</b>点</div></div>
 <div class=tabs>${['次の対応','資料 '+x.docs.length,'要件 '+x.needs.length,'依頼・履歴'].map((s,i)=>btn(s,'lobby(flow.index,'+i+')',t===i?'on':'')).join('')}</div><div id=stage></div>
 <div class=foot>担当　${esc(x.owner)}　 ·　合成資料専用　 ·　このブラウザのみ保存　 ·　外部送信なし</div></div></div>`
 if(t===0)$('stage').innerHTML=`<div class=workspace><div class="panel pad">${next()}</div><div class="panel pad">${aside()}</div></div>`
 if(t===1)$('stage').innerHTML=`<div class="panel pad"><h2>受領した資料</h2>${x.docs.map((d,i)=>`<div class=chain><div class=line><div><b>${esc(d.person)}　${esc(d.kind)}</b><small>${esc(d.name)}　v${d.v}</small></div><span class=push>${tag(d.state)}</span></div><details><summary>本文と採用状況</summary><pre>${esc(d.text)}</pre>${esc(d.reason)}${!x.done&&d.state!=='旧版'?btn(d.valid?'採用を取り消す':'資料を確認','inspect('+i+')','link'):''}</details></div>`).join('')||'まだ資料がありません'}</div>`
 if(t===2)$('stage').innerHTML=`<div class="panel"><div class=pad><h2>適用条件と根拠</h2><small>候補のうち、いずれか1点で各要件を満たします。条件外も記録に残します。</small></div><div class=scroll><table><thead><tr><th>要件</th><th>対象</th><th>有効な資料候補</th><th>採用した資料</th></tr></thead><tbody>${mapping().map(arr=>'<tr>'+arr.map(a=>'<td>'+esc(a)+'</td>').join('')+'</tr>').join('')}</tbody></table></div></div>`
 if(t===3)$('stage').innerHTML=`<div class="panel pad"><div class=row><h2>依頼と操作履歴</h2>${btn('記録を保存','record()','push',7)}</div>${x.batches.map((b,i)=>`<details class=box><summary>第 ${i+1} 回　${b.at}　${b.items.length} 点</summary>${b.letters.map(l=>'<pre>'+esc(l)+'</pre>').join('')}${b.items.map(w=>`<p>${esc(w.person+'　'+w.kind)}　${w.cancel?'取消':w.received?'回答あり':'回答待ち'}</p>`).join('')}</details>`).join('')}${x.events.map(e=>`<div class=chain><small>${esc(e.at)}　${esc(e.owner)}</small>${esc(e.label)}</div>`).join('')}</div>`
}
function mapping(){return x.needs.map(n=>{
 const d=x.docs.find(d=>d.person===n.person&&d.valid&&n.options.includes(d.kind))
 return [n.id+' '+n.label,n.person,n.options.join(' / '),z.known.excluded.includes(n.id)?'対象外：'+n.when:d?d.name+' v'+d.v+'　'+d.proofs[n.id]:'不足']
})}
function aside(){
 return `<h3>資料の準備状況</h3><small>同じ対象者の資料を要件間で再利用</small>${unique(z.active.map(n=>n.person)).map(p=>`<div class=chain><b>${esc(p)}</b>${[...x.docs.filter(d=>d.person===p&&(d.valid||z.open.includes(d))),...z.preview.requests.filter(r=>r.person===p)].map(d=>`<div class=line style="margin:13px 0">${icon(d.valid?6:0)}<span>${esc(d.kind)}</span><span class=push>${tag(d.valid?'採用':d.state?'候補':z.waiting.some(w=>w.kind===d.kind&&w.person===p)?'回答待ち':'不足')}</span></div>`).join('')}</div>`).join('')}${btn('要件と資料の対応を見る','lobby(flow.index,2)','link',5)}`
}
function paper(d){
 return `<div class=paper><div class=line>${icon(0)}<b>${esc(d.name)}</b><small class=push>v${d.v}</small></div><pre>${esc(d.text)||'本文を取得できません'}</pre></div>`
}
function next(){
 const {open,todo,waiting,stale,known,preview}=z
 if(x.done)return '<h2>詳細チェックに引き渡しました</h2><p>詳細チェックで項目別の根拠と再鑑を確認できます。</p>'+btn('詳細チェックを開く','resumeDesk()','primary',5)
 if(open.length){
 let d=open[0],i=x.docs.indexOf(d),imp=z.active.filter(n=>n.person===d.person&&n.options.includes(d.kind)&&known.missing.includes(n.id))
 return `<div class=row><span class=symbol>${icon(1)}</span><h2>手元の資料を確認</h2><small class=push>残り ${open.length} 点</small></div><p>${esc(d.person)}の「${esc(d.kind)}」を採用すると、${imp.length} 件の要件を確認できます。</p><div class=tags>${imp.map(n=>'<span class=tag>'+esc(n.label)+'</span>').join('')}</div>${paper(d)}${proofPanel(d)}
 <small>${d.suggest?'AI の分類候補　'+esc(d.suggest)+'　／　':''}対象者・対象期・内容・利用可否を原文で確認してください。</small><hr>
 <div class=row style="margin:0">${btn('確認して採用','acceptDoc('+i+')','primary',6)+btn('使わない','rejectDoc('+i+')')+btn('分類を修正','reclass('+i+')','link')}</div>`
 }
 if(stale.length)return '<h2>不要になった依頼があります</h2><p>条件や資料が変わりました。連絡済みの場合は相手に取消を伝えてください。</p>'+waitingList(stale)
 if(todo.length)return `<h2>不足分だけをまとめて依頼</h2><p>依頼先ごとに分けて文面を作ります。${known.exact?'':'資料点数は概算です。'}</p>${requests(todo)}${btn('依頼文を確認','letters()','primary',5)}${waiting.length?waitingList(waiting):''}`
 if(waiting.length)return '<h2>回答を受け付けています</h2><p>未回答の資料は、新たな依頼から除いています。</p>'+waitingList(waiting)
 if(!z.active.length)return '<p>該当要件がありません。受付条件を確認してください。</p>'+btn('条件を変更','conditions()');return '<h2>必要な資料が揃いました</h2><p>資料と要件の対応を確認し、詳細チェックに引き渡してください。審査判断はまだ完了していません。</p>'+btn('引渡し内容を確認','handoff()','primary',5)
}
function requests(rs){return rs.map(r=>`<div class=box><b>${esc(r.person)}　${esc(r.kind)}</b><small>${esc(x.needs.filter(n=>r.ids.includes(n.id)).map(n=>n.label).join('、'))}</small></div>`).join('')}
function conditions(){
 modal('受付条件',input('who','担当者',x.owner)+Object.keys(x.flags).map((k,i)=>`<label><input type=checkbox id="f${i}" ${x.flags[k]?'checked':''}>${esc(k)}</label>`).join('')+'<small>適用要件と依頼内容を再計算します。未使用の資料も履歴に残ります。</small><hr>'+btn('変更を反映','changeFlags()','primary'))
}
function changeFlags(){
 if(!val('who'))return error('担当者を入力してください')
 let old=x.owner;x.owner=val('who');Object.keys(x.flags).forEach((k,i)=>x.flags[k]=$('f'+i).checked)
 commit('受付条件を更新　'+old+' → '+x.owner+'　'+JSON.stringify(x.flags))
}
function acceptDoc(i){
 let d=x.docs[i]
 if(!d.text.trim()||d.text.includes('�'))return toast('本文を読み取れません。使わないを選び再提出を依頼してください。')
 if(d.text.split(/\r?\n/).some(l=>/^対象[：:]/.test(l)&&l.slice(3).trim()!==d.person))return toast('本文の対象と一致しません。分類を修正してください。')
 if(!capture(d))return toast("各要件に該当する原文の行を指定してください")
 if(x.docs.some(v=>v!==d&&v.valid&&d.kind===v.kind&&d.person===v.person))return toast('採用済みの同じ種類があります。先に採用を取り消してください。')
 d.state='採用';d.valid=true;d.checkedBy=x.owner;d.checkedAt=now();commit(d.person+' '+d.kind+' v'+d.v+' を確認・採用')
}
function rejectDoc(i){
 modal('採用しない理由',input('why','例　有効期限切れ、対象者違い')+btn('記録する','rejectNow('+i+')','primary'))
}
function rejectNow(i){
 if(!val('why'))return error('理由が必要です')
 let d=x.docs[i];d.state='不採用';d.valid=false;d.reason=val('why');commit(d.kind+' 不採用　'+d.reason)
}
function inspect(i){let d=x.docs[i];modal(d.kind,paper(d)+(d.valid?btn('採用を取り消す','rejectDoc('+i+')'):btn('候補に戻す',"x.docs["+i+"].state='候補';commit('資料を再確認')")))}


let incoming,rec=-1,match=-1,people,kinds
function receive(w=-1){
 match=w;rec=-1;incoming=null
 modal('資料の受領',`<label>ファイルを選択（PDF・TXT・CSV・XLSX）<input id=upload type=file></label><p>または合成資料の本文を入力</p><textarea id=manual placeholder="対象：申込者"></textarea><hr>`+btn('本文を確認','readIncoming(this)','primary'))
}
async function readIncoming(b){
 let f=$('upload').files[0],s=val('manual')
 if((!f&&!s)||(f&&s))return error('ファイルか本文のどちらかを指定してください')
 b.disabled=true
 try{
 let text=f?await readDoc(f):s
 if(!b.isConnected)return
 if(!text.trim()||text.includes('�'))return error('読み取れません。文字付きの資料をご用意ください')
 if(x.docs.some(d=>d.text.trim()===text.trim()))return error('同一の本文をすでに受領しています')
 incoming={name:f?.name||'直接入力.txt',text,v:1,state:'候補',valid:false}
 chooseKind()
 }catch(e){error('形式かサイズを確認してください')}finally{b.disabled=false}
}
function reclass(i){rec=i;match=-1;incoming=clone(x.docs[i]);chooseKind()}
function chooseKind(){
 const list=z.active
 people=unique(list.map(n=>n.person));kinds=unique(list.flatMap(n=>n.options))
 let proposed=propose(incoming.text,kinds,x.docs.filter(d=>d.valid))
 
 incoming.suggest=proposed||'保留'
 let w=z.waiting[match],subject=incoming.text.match(/^対象[：:]([^\n]+)/m)?.[1].trim()
 modal('対象者と資料を確認',paper(incoming)+`<small>AI の分類候補　${esc(incoming.suggest)}　／　原文を優先してください</small><hr><label>対象者${selectFrom(['選択してください',...people],'person',1+people.indexOf(w?.person||subject||incoming.person))}</label><label>資料の種類${selectFrom(['選択してください',...kinds],'kind',1+kinds.indexOf(w?.kind||incoming.kind||proposed))}</label>`+btn('候補として登録','saveIncoming()','primary'))
}
function saveIncoming(){
 let person=people[+$('person').value-1],kind=kinds[+$('kind').value-1]
 if(!z.active.some(n=>n.person===person&&n.options.includes(kind)))return error('対象者と種類の組み合わせを確認してください')
 if(incoming.text.split(/\r?\n/).some(l=>/^対象[：:]/.test(l)&&l.slice(3).trim()!==person))return error('原文の対象者が異なります。対象者を確認してください')
 if(match>=0&&(z.waiting[match].person!==person||z.waiting[match].kind!==kind))return error('回答先の依頼と異なります。別資料は「資料を追加」から受領してください')
 insert({...incoming,person,kind},rec)
}
function insert(d,i=-1){
 let older=x.docs.filter((v,j)=>j!==i&&v.person===d.person&&v.kind===d.kind)
 if(older.some(v=>v.valid||v.state==='候補')&&!confirm('同じ対象・種類の既存版を旧版に変更します。続けますか？'))return
 older.forEach(v=>{v.valid=false;v.state='旧版'})
 d.v=1+Math.max(0,...older.map(v=>v.v))
 if(i>=0)x.docs[i]=d;else x.docs.unshift(d)
 z.waiting.forEach(w=>{if(w.person===d.person&&w.kind===d.kind)w.received=now()})
 commit(d.person+' '+d.kind+' v'+d.v+' を候補登録　'+d.name)
}
function waitingList(items){
 return items.map(w=>{let i=z.waiting.indexOf(w)
 return `<div class=box><b>${esc(w.person+'　'+w.kind)}</b><div class=tags>${z.stale.includes(w)?'':btn('回答を取り込む','receive('+i+')')+btn('合成回答で試す','simulate('+i+')','link')}${btn('依頼取消','cancelItem('+i+')','link')}</div></div>`}).join('')
}
function simulate(i){
 let w=z.waiting[i],body=z.active.filter(n=>n.person===w.person&&n.options.includes(w.kind)).map(n=>n.label+'：サンプル値').join('\n')
 let d=specimen(w.person,w.kind,body)
 d.text+='\n受付回：'+x.batches.length
 insert(d)
}
function cancelItem(i){
 if(confirm('この依頼を取り消します。実際に相手へ通知は行いません。')){
 let w=z.waiting[i];w.cancel=now();commit(w.person+' '+w.kind+' の依頼取消')
 }
}
let destinations
function letters(){
 destinations=unique(z.todo.map(r=>r.person))
 modal('依頼先ごとに文面を確認','<p>検証用の記録です。外部への送信はありません。</p>'+destinations.map((p,i)=>`<label>${esc(p)} 宛て<textarea style="height:160px" id="letter${i}">${esc(p+' 様\n\nお手続きに必要な次の資料をご用意ください。\n'+z.todo.filter(r=>r.person===p).map(r=>'・'+r.kind).join('\n')+'\n\nすでに提出された場合は、提出日をお知らせください。')}</textarea></label>`).join('')+btn('依頼済みとして記録','sent()','primary'))
}
function sent(){
 let a=destinations.map((p,i)=>val('letter'+i))
 if(destinations.some((p,i)=>z.todo.some(r=>r.person===p&&!a[i].includes(r.kind))))return error('対象の資料名を文面に含めてください')
 if(destinations.some((p,i)=>destinations.some(other=>other!==p&&a[i].includes(other)&&!p.includes(other))))return error('異なる宛先の名称が混在しています')
 x.batches.push({at:now(),items:clone(z.todo),letters:a})
 commit('依頼 '+destinations.length+' 宛先　'+z.todo.length+' 点（模擬）')
}
function record(){download(x.key+'.json',JSON.stringify({case:x,mapping:mapping(),plan:z.known},null,2))}
function handoff(){
 if(!z.active.length)return toast('適用する要件がありません。条件を見直してください。')
 modal('引渡し内容の確認',`<p>必要な資料だけを詳細チェックに複写します。受領確認の後、再鑑を行います。</p>${mapping().map(m=>`<p>${esc(m[0]+'　'+m[1])}<small>${esc(m[3])}</small></p>`).join('')}<hr>`+btn('詳細チェックへ引き渡す','passOn()','primary'))
}
function passOn(){
 if(x.done||z.stage!=='引渡し可'||!z.active.length)return error('受付状況を確認してください')
 let files=new Map()
 let rules=z.active.map(n=>{
 let d=x.docs.find(d=>d.valid&&d.person===n.person&&n.options.includes(d.kind))
 if(!files.has(d))files.set(d,(files.size+1)+'_'+d.person+'_'+d.kind+'_v'+d.v+'.txt')
 return {id:n.id,label:n.person+'｜'+n.label+' の根拠照合',type:'含む',a:d.proofs[n.id],b:files.get(d),important:false}
 })
 let t={name:'受領記録 '+x.key,id:db.ts.length,v:1,rules,locked:true}
 db.ts.push(t)
 let case2=make(t,x.key+'　'+x.title,x.owner,[...files.entries()].map(([d,name])=>({name,text:d.text})))
 case2.source=x.key;db.cs.unshift(case2)
 x.done=now();commit('受領記録を詳細チェックへ複写　'+files.size+' 点')
 resumeDesk()
}
function resumeDesk(){openCase(db.cs.findIndex(k=>k.source===x.key));show(3)}
function begin(i=0){
 modal('案件の受付',`<label>業務${selectFrom(flow.models.map(m=>m.name+' v'+(m.v||1)),'service',i,'setupFlags()')}</label>`+input('subject','案件名')+input('handler','担当者','佐藤')+'<div id=flags></div>'+btn('受付を開始','startIntake()','primary'))
 setupFlags()
}
function setupFlags(){
 let m=flow.models[+$('service').value]
 $('flags').innerHTML=Object.keys(m.flags).map((k,i)=>`<label>${esc(k)}${selectFrom(['選択してください','該当','該当しない'],'flag'+i)}</label>`).join('')
}
function startIntake(){
 if(!val('subject')||!val('handler'))return error('案件名と担当者が必要です')
 let m=clone(flow.models[+$('service').value])
 for(let [i,k] of Object.keys(m.flags).entries()){
 let j=+$('flag'+i).value;if(!j)return error('条件をすべて選択してください');m.flags[k]=j===1
 }
 x=intake(m,val('subject'),[],val('handler'));x.v=m.v||1
 if(!analyze(x).active.length)return error('適用要件がありません')
 x.key='F-'+(1045+flow.serial++);flow.cases.unshift(x);flow.index=0;commit('新規受付　'+JSON.stringify(x.flags))
}
function policies(){
 flowHeader(1)
 $('main').innerHTML=`<div class=row><h1>必要資料の設定</h1>${btn('業務を追加','editService()','primary push',4)}</div><p>必要な事実と、それを証明できる資料を定義します。変更後の版は新規受付から適用します。</p><div class=panel>${flow.models.map((m,i)=>`<div class="line pad" style="border-bottom:1px solid #eee"><div><b>${esc(m.name)}</b><small>v${m.v||1}　${m.needs.length} 要件</small></div>${btn('編集','editService('+i+')','push')+btn('案件作成','begin('+i+')','action')}</div>`).join('')}</div>`
}
let working
function editService(i=-1){
 working=i
 let m=flow.models[i]||{name:'',needs:[]}
 modal('必要資料の設定',input('serviceName','業務名',m.name)+`<p>1行に1要件。対象者、必要な事実、資料、条件（任意）の順にカンマで区切ります。代替できる資料は | でつなぎます。</p><textarea style="height:235px" id=lines placeholder="申込者,住所,住所証明|本人確認票&#10;代理人,委任の確認,委任状,代理申請">${esc(m.needs.map(n=>[n.person,n.label,n.options.join('|'),n.when].join(',')).join('\n'))}</textarea><div class=row>${btn('表を読み込む',"$('tableInput').click()")+btn('雛形を保存','getTable()','link')+btn('設定を保存','storeService()','primary push')}</div><input hidden type=file id=tableInput onchange="loadTable(this)">`)
}
function getTable(){download('必要資料.xlsx',book([['対象者','要件','資料','条件'],...models()[0].needs.map(n=>[n.person,n.label,n.options.join('|'),n.when])]))}
async function loadTable(b){
 try{let [h,...a]=await sheet(b.files[0]);if(h.join()!=='対象者,要件,資料,条件')throw Error()
 $('lines').value=a.map(r=>r.join(',')).join('\n')}catch{error('雛形の列名と順序を確認してください')}
}
function storeService(){
 try{
 let rows=val('lines').split(/\r?\n/).map(l=>l.split(',').map(w=>w.trim()))
 if(!val('serviceName')||rows.some(r=>!r[0]||!r[1]||!r[2]||r.length>4)||new Set(rows.map(r=>JSON.stringify(r.slice(0,2)))).size!==rows.length)throw Error('業務名、必須3列、対象者ごとの要件の重複を確認してください')
 let m=service(val('serviceName'),rows,Object.fromEntries(rows.filter(r=>r[3]).map(r=>[r[3],false])))
 plan({...m,docs:[]})
 m.v=working<0?1:(flow.models[working].v||1)+1
 flow.models[working<0?flow.models.length:working]=m;save();closeBox();policies()
 }catch(e){error(e.message)}
}
function metrics(){
 flowHeader(2)
 $('main').innerHTML=`<div class=row><h1>受付の検証記録</h1>${btn('Excel 出力','logBook()','push',7)}</div><div class=panel><div class=scroll><table>${logRows().map((row,i)=>'<tr>'+row.map(v=>i?'<td>'+esc(v)+'</td>':'<th>'+v+'</th>').join('')+'</tr>').join('')}</table></div></div><div class="panel pad"><h2>どの段階で負担が増えたか</h2><p>初回に集める資料を減らせても、再依頼が増えると効果は薄れます。採用した資料数と、依頼した回数・宛先数・点数を分けて比較してください。</p><small>合成案件の操作記録です。取消も依頼時点の点数に含みます。実際の送信、顧客待ち時間、工数削減額を表していません。</small></div>`
}
function logRows(){return [['番号','業務','状態','充足要件','採用資料','依頼回数','延べ宛先','依頼点数','取消点数'],...flow.cases.map(o=>[o.key,o.name,analyze(o).stage,analyze(o).known.covered.length,o.docs.filter(d=>d.valid).length,o.batches.length,o.batches.flatMap(b=>b.letters).length,o.batches.flatMap(b=>b.items).length,o.batches.flatMap(b=>b.items).filter(w=>w.cancel).length])]}
function logBook(){download('検証記録.xlsx',book(logRows()))}
if(db.open!=null&&db.cs[db.open])openCase(db.open);else lobby()

function proofPanel(d){
 return relevant(x,d).map((n,i)=>{
 let q=guessLine(d,n)
 return q?'<small>'+esc(n.label)+'　→　'+esc(q)+'</small>':input('proof'+i,esc(n.label)+' の根拠行を原文から貼り付け')
 }).join('')
}
function capture(d){
 let proofs={}
 for(let [i,n] of relevant(x,d).entries()){
 let line=guessLine(d,n)||$('proof'+i)?.value.trim()
 if(!line||!d.text.split(/\r?\n/).some(s=>s.trim()===line.trim())||line.trim().length<3||/^(対象[：:]|【合成】)/.test(line)||/[：:]\s*$/.test(line))return false
 proofs[n.id]=line
 }
 d.proofs=proofs
 return true
}
