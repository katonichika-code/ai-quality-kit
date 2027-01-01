
const $=id=>document.getElementById(id),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),clone=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const icons=['M5 3h10l4 4v14H5z M9 11h6M9 15h4','M4 7h16l-4-4M20 17H4l4 4','M4 3h15v9M4 3v18h8M8 8h7M8 12h4M14 18l3 3 5-7','M3 20h18M5 16v-5M11 16V4M17 16V8','M12 5v14M5 12h14','M9 5l7 7-7 7','M4 12l5 5L20 6','M4 16v5h16v-5M12 3v13l-5-5m5 5 5-5']
const icon=i=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[i]}"/></svg>`
const btn=(s,f,c='',i)=>`<button class="${c}" onclick="${esc(f)}">${i==null?'':icon(i)}${s}</button>`,pill=s=>`<span class="pill ${['適合','確定','確認済'].includes(s)?'green':['不備','矛盾','読取失敗','処理失敗'].includes(s)?'red':['再鑑待ち','対象外'].includes(s)?'blue':'gold'}">${esc(s)}</span>`
const input=(id,title,v='')=>`<label>${title}<input id="${id}" value="${esc(v)}"></label>`
const options=(arr,v)=>arr.map(t=>`<option ${t===v?'selected':''}>${esc(t)}</option>`).join('')
let timer
function toast(t){clearTimeout(timer);$('msg').textContent=t;timer=setTimeout(()=>$('msg').textContent='',3600)}
function modal(title,body){$('dlg').style.width='';$('dlg').innerHTML=`<div class=row><h2>${esc(title)}</h2>${btn('閉じる','closeBox()','push link')}</div>${body}<div class=err id=err role=alert></div>`;$('dlg').showModal()}
function closeBox(){$('dlg').close()}
function error(t){if($('dlg').open)$('err').textContent=t;else toast(t)}
const now=()=>new Date().toLocaleString('ja-JP'),key='sashie-1'
let c,db,rev,volatile=false
try{rev=localStorage.getItem(key);db=JSON.parse(rev)}catch{}
const soft=r=>r.auto.status==='適合'&&!r.rule.important
const pending=r=>!r.human&&!soft(r),final=r=>r.human?.value||r.auto.status
const issues=c=>c.rows.filter(r=>pending(r)||final(r)==='不備')
const state=c=>c.lock||(!c.rows.length?'未実行':c.dirty?'再実行待ち':issues(c).length?'確認中':'確定可能')
function log(c,t){c.log.unshift(now()+'　'+t)}
function save(){
 if(c?.runs.length)c.runs.at(-1).rows=clone(c.rows);if(volatile)return
 try{if(localStorage.getItem(key)!==rev)throw Error();let s=JSON.stringify(db);localStorage.setItem(key,s);rev=s}
 catch{if(!rev){volatile=true;document.querySelector('header small').textContent='保存不可・再読込で消去されます';alert('端末保存不可。再読込で初期化されます');return}alert('他タブでの変更または容量不足のため、最後の保存状態に戻します。');location.reload();throw Error('storage')}
}
function compute(rule,docs){
 try{let r=judge(rule,docs);if(r.evidence.some(e=>!docs.some(d=>d.name===e.name&&d.text.includes(e.quote)))||r.status==='適合'&&!r.evidence.length)throw Error();return r}
 catch{return {status:'処理失敗',reason:'原文と処理結果を確認できません。再試行してください',evidence:[]}}
}
function run(c,retry=false){
 let prev=c.runs.at(-1),n=0
 if(prev)prev.rows=clone(c.rows)
 c.rows=c.rules.map(rule=>{
 let old=c.rows.find(r=>r.rule.id===rule.id)
 if(retry&&old&&old.auto.status!=='処理失敗')return old
 let auto=compute(rule,c.docs),same=old&&eq(old.rule,rule)&&eq(old.auto,auto)
 let safe=same&&(!old.human||old.human.value===auto.status||eq(prev.docs,c.docs))&&auto.evidence.length&&(rule.type==='照合'&&rule.a.includes('#')&&rule.b.includes('#')||auto.evidence.every(e=>prev.docs.find(d=>d.name===e.name)?.text===c.docs.find(d=>d.name===e.name)?.text))&&(!['条項','含む'].includes(rule.type)||eq(prev.docs,c.docs))
 let human=safe?old.human:null
 if(human)n++
 return {rule,auto,human,changed:!!prev&&(!same||!!old?.human&&!safe),before:old?final(old):''}
 })
 c.dirty=false;c.runs.push(clone({at:now(),docs:c.docs,rows:c.rows,v:c.v}));log(c,'実行 #'+c.runs.length+' ／ 基準 v'+c.v+' ／ 判断継承 '+n+'件')
}
function make(t,title,owner,docs=[]){
 let c={tid:t.id,title,owner,docs:docs.map(d=>({...d,v:1})),v:t.v,rules:clone(t.rules),rows:[],runs:[],log:[],lock:''}
 log(c,'受付　'+owner);if(docs.length)run(c);return c
}
if(!db){
 let ts=samples().map((s,id)=>({id,name:s.name,v:1,rules:s.rules}))
 db={ts,cs:samples().map((s,i)=>make(ts[i],s.title,['佐藤','田中','山田','佐藤'][i],s.docs)),page:0};save()
}
let tab=0,filter=0,selected=0,q='',draft,docs,editing
function navBar(n){document.body.classList.remove('flow');$('nav').innerHTML=btn('受付に戻る','lobby()')+['案件一覧','チェック基準'].map((a,i)=>btn(a,'home('+i+')',n===i?'on':'')).join('')}
function home(n=0){window.scrollTo(0,0);
 db.page=n;delete db.open;save();navBar(n);c=null
 $('main').innerHTML=`<div class=row><h1>${n?'チェック基準':'案件一覧'}</h1><span class=muted>${(n?db.ts:db.cs).length} 件</span>${btn(n?'業務を作成':'案件を作成',n?'editor()':'createCase()','primary push',4)}</div>
 <div class=panel><div class="row tight" style="margin:0"><input type=search placeholder="${n?'業務名':'案件名・担当者・業務名'}で検索" oninput="searchTable(this.value)"> ${n?'':`<select id=phase onchange="searchTable(document.querySelector('input[type=search]').value)">${options(['すべての状態',...new Set(db.cs.map(state))])}</select><span class="push muted">未判断 ${db.cs.reduce((v,x)=>v+(x.dirty?0:x.rows.filter(pending).length),0)} 項目</span>`}</div>
 <div class=scroll><table><thead><tr>${(n?['業務名','最新版','項目数','利用案件','']:['案件名 / 業務','状態','未判断','チェック結果','担当者','']).map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>
 ${(n?db.ts:db.cs).map((x,i)=>{
 let t=n?x:db.ts[x.tid],a=n&&t.locked?'openCase('+db.cs.findIndex(k=>k.tid===t.id)+')':n?'editor('+i+')':'openCase('+i+')',k=n?0:x.rows.filter(pending).length
 return `<tr onclick="${a}" data-phase="${n?'':state(x)}"><td><div class=row style="margin:0"><span class="tile c${t.id%4}">${icon(t.id%4)}</span><div><b>${esc(n?t.name:x.title)}</b><small>${n?'':esc(t.name)}</small></div></div></td>${n?`<td>v${t.v}</td><td>${t.rules.length}</td><td>${db.cs.filter(y=>y.tid===i).length} 件</td>`:`<td>${pill(state(x))}</td><td>${x.dirty?'更新待ち':x.rows.length?k+' 件':'—'}</td><td>${x.rows.length&&!x.dirty?`${x.rows.length-k} / ${x.rules.length} 項目<progress max="${x.rules.length}" value="${x.rows.length-k}"></progress>`:'—'}</td><td>${esc(x.owner)}</td>`}<td>${btn(n&&!t.locked?'編集':'開く',a+';event.stopPropagation()','link',5)}</td></tr>`
 }).join('')}</tbody></table></div><p id=empty hidden class=pad>該当する項目がありません</p></div>
 <p class=muted style="margin-top:18px">${volatile?'一時利用・保存不可':'このブラウザに自動保存'}　・　合成データでお試しください。外部送信はありません。${n?'':'通常の適合は自動で集計し、重要項目は人が確認します。'}</p>`
}
function searchTable(v){let count=0;document.querySelectorAll('tbody tr').forEach(r=>{r.hidden=!r.innerText.includes(v)&&!r.textContent.includes(v)||!!$('phase')?.selectedIndex&&r.dataset.phase!==$('phase').value;if(!r.hidden)count++});$('empty').hidden=!!count}
function createCase(t=0){modal('案件を作成',`<label>使用するチェック基準<select id=tid>${db.ts.map((x,i)=>`<option ${t===i?'selected':''}>${esc(x.name)}　v${x.v}</option>`).join('')}</select></label>${input('title','案件名')+input('owner','担当者','自分')+btn('作成して書類を追加','addCase()','primary')}`)}
function val(id){return $(id).value.trim()}
function addCase(){if(!val('title')||!val('owner'))return error('案件名と担当者を入力してください');db.cs.unshift(make(db.ts[$('tid').selectedIndex],val('title'),val('owner')));closeBox();openCase(0)}


function openCase(i){window.scrollTo(0,0);
 db.open=i;c=db.cs[i];save();navBar(0);filter=0;q='';selected=-1;show(c.dirty||!c.rows.length?1:0)
}
function show(t=tab){
 tab=t;let x=db.ts[c.tid],k=c.rows.filter(pending).length
 $('main').innerHTML=`<div class=row>${btn('‹　案件一覧','home()','link')}<span class=muted>/　${esc(x.name)}　v${c.v}</span>${c.v!==x.v&&!c.lock?btn('v'+x.v+' に更新','upgrade()'):''}${btn('担当　'+esc(c.owner),'assign()','push')}</div>
 <div class=row><h1>${esc(c.title)}</h1>${pill(state(c))}<div class=push></div>${!c.lock&&issues(c).some(r=>final(r)!=='適合')&&!c.dirty?btn('修正依頼を作成','requestFix()'):''}${c.lock==='確定'?btn('Excel 出力','output()','primary',7):c.lock?btn('再鑑する','approve()','primary'):!c.rows.length||c.dirty?btn('チェック実行','execute()','primary',6):!issues(c).length?btn('再鑑へ進む','submitCase()','primary',6):`<b>未判断 ${k} / ${c.rows.length}</b>`}</div>
 <div class=tabs>${['チェック結果','書類 '+c.docs.length,'差分・履歴','集計・出力'].map((s,i)=>btn(s,'show('+i+')',i===t?'on':'')).join('')}</div><div id=body></div>`
 if(t===1)return documents()
 if(t===2)return historyView()
 if(t===3)return totals()
 if(!c.rows.length||c.dirty){$('body').innerHTML='<div class="panel pad">書類・基準の最新版でチェックを実行してください。'+btn('書類を確認','show(1)','link')+'</div>';return}
 $('body').innerHTML=`<div class=grid><div class=panel><div class=tight><div class=row style="margin-bottom:10px"><select id=flt onchange="filter=this.selectedIndex;selected=-1;listView()">${['未判断','すべて','重要','不備・矛盾','変更あり','判断済み','読取・処理失敗','自動判定の例外'].map((s,i)=>`<option ${i===filter?'selected':''}>${s} (${c.rows.filter(r=>matches(r,i)).length})</option>`).join('')}</select><input type=search id=q style="width:110px;flex:1" placeholder="番号・項目名" value="${esc(q)}" oninput="q=this.value;selected=-1;listView()"></div>${!c.lock&&c.rows.some(r=>pending(r)&&r.rule.type==='照合'&&r.auto.status==='適合')?btn('一致した項目を表で確認','matrix()','link'):''}<small>例外・重要順　・　通常の適合は自動集計</small></div><div id=list class=list></div></div><div id=detail class="panel pad"></div></div>`
 listView()
}
function matches(r,i){return [pending(r),true,r.rule.important,['不備','矛盾'].includes(final(r)),r.changed,!!r.human,['読取失敗','処理失敗'].includes(r.auto.status),r.auto.status!=='適合'][i]}
function listView(){
 let a=c.rows.map((r,i)=>({...r,i})).filter(r=>matches(r,filter)&&(r.rule.id+r.rule.label).includes(q)).sort((a,b)=>Number(b.auto.status!=='適合')-Number(a.auto.status!=='適合')||Number(b.rule.important)-Number(a.rule.important))
 if(!a.some(r=>r.i===selected))selected=a[0]?.i??-1
 $('list').innerHTML=a.map(({i,rule,human,auto})=>`<div role=button tabindex=0 onkeydown="if(event.key==='Enter')choose(${i})" onclick="choose(${i})" class="pick ${selected===i?'active':''}"><div><small>${esc(rule.id)} ${rule.important?'　<span class=err>重要</span>':''} ${human?'　判断済み':''}</small><b>${esc(rule.label)}</b></div><div class=push>${pill(human?.value||auto.status)}</div></div>`).join('')||'<p class=pad>該当なし</p>'
 let active=$('list').querySelector('.active');if(active)$('list').scrollTop=active.getBoundingClientRect().top-$('list').getBoundingClientRect().top+$('list').scrollTop-100; if(selected<0){$('detail').innerHTML='<h2>該当する項目はありません</h2>'+btn('全項目を表示',"filter=1;q='';show()");return}
 let r=c.rows[selected],{rule,auto,human}=r,blocked=['資料不足','読取失敗','処理失敗','基準不明'].includes(auto.status)
 $('detail').innerHTML=`<div class=row><small>項目 ${esc(rule.id)}　/　${esc(rule.type)}</small>${r.changed?pill('変更あり'):''}<div class=push></div>${pill(auto.status)}<small>自動判定</small></div><h2>${esc(rule.label)}</h2>
 <p>${esc(auto.reason)}</p><small>条件　${esc(rule.a)}　${esc(rule.b)}</small><hr><h3>判定の根拠</h3>
 ${auto.evidence.map(e=>{let d=c.docs.find(x=>x.name===e.name);return `<div class=quote><small>${esc(d.name)}　v${d.v}　・　${d.text.slice(0,d.text.indexOf(e.quote)).split('\n').length} 行目</small><b><mark>${esc(e.quote)}</mark></b>${rule.type==='条項'?'<p class=muted>AI 補助　'+esc(clauseHint(e.quote))+'</p>':''}<details ontoggle="if(this.open)this.querySelector('mark')?.scrollIntoView({block:'nearest'})"><summary>前後の原文を表示</summary><pre>${esc(d.text).replace(esc(e.quote),()=>'<mark>'+esc(e.quote)+'</mark>')}</pre></details></div>`}).join('')||'<div class=box>引用できる記載がありません。書類名と本文を確認してください。</div>'}
 ${rule.type==='条項'||!auto.evidence.length?c.docs.map(d=>`<details><summary>${esc(d.name)} 全文</summary><pre>${esc(d.text)}</pre></details>`).join(''):''}
 <hr><h3>担当者の判断</h3>${human?`<p>${pill(human.value)}　${esc(human.note)}</p><small>${esc(human.who)}　${human.at}</small>${c.lock?'':btn('判断を取り消す','decide()','link')}`:c.lock?'通常適合を自動集計':`<textarea id=note placeholder="判断理由・修正内容（自動判定と異なる場合は必須）"></textarea><div class=row>${blocked?btn('書類・基準を確認','show(1)','primary'):btn('適合',"decide('適合')",'primary',6)}${btn('不備',"decide('不備')")}${blocked?'':btn('対象外',"decide('対象外')")}</div>`}
 ${auto.status==='処理失敗'&&!c.lock?btn('失敗だけ再実行','execute(true)'):''}`
}
function choose(i){selected=i;listView();if(innerWidth<761)$('detail').scrollIntoView()}
function decide(value){
 let r=c.rows[selected],note=$('note')?.value.trim()
 if(value==='適合'&&r.auto.status==='根拠不足'&&!note)return error('原文を3文字以上引用し「｜」の後に理由を入力してください');if(value&&value!==r.auto.status&&!note)return error('理由を入力してください')
 if(value==='適合'&&(!r.auto.evidence.length||r.auto.status==='根拠不足')&&!c.docs.some(d=>note.length>2&&note.split('｜').some(s=>s.length>=3&&d.text.includes(s))))return error('根拠不足のため原文を3文字以上引用してください。理由とは「｜」で区切ります')
 r.human=value?{value,note,who:c.owner,at:now()}:null
 log(c,r.rule.id+' '+c.owner+' '+(value||'判断取消')+' '+(note||''));save()
 let old=selected;show();if(value)toast('判断を保存しました。判断済みから取消できます');if(innerWidth<761)window.scrollTo(0,0)
}
function assign(){modal('担当者の変更',input('newowner','担当者',c.owner)+btn('保存',"if(val('newowner')){c.owner=val('newowner');log(c,'担当変更 '+c.owner);save();closeBox();show()}",'primary'))}
function upgrade(){if(!confirm('新しい基準で再実行が必要です。旧版は履歴に残ります。'))return;let t=db.ts[c.tid];c.v=t.v;c.rules=clone(t.rules);c.dirty=true;log(c,'基準更新 v'+c.v);save();show(1)}
function execute(retry=false){run(c,retry);save();q='';filter=0;selected=-1;show(0);toast('チェック完了　'+c.rows.length+' 項目')}
function documents(){
 $('body').innerHTML=`<div class="panel pad"><div class=row><h2>受付書類</h2>${c.lock?'':btn('書類を追加・差し替え','upload()','primary push',4)}</div>
 ${!c.lock&&c.title===samples()[0].title&&eq(c.docs,samples()[0].docs.map(d=>({...d,v:1})))?'<div class=box>操作例　住所と郵便番号を修正し、本人確認資料を追加します。'+btn('サンプル修正版を取り込む','demoFix()','link')+'</div>':''}<p class=muted>指定された書類名　${esc([...new Set(c.rules.flatMap(r=>[r.type==='書類'?r.a:'',...['条項','含む'].includes(r.type)?[r.b]:[r.a,r.b].filter(v=>v.includes('#')).map(v=>v.split('#')[0])]))].filter(Boolean).join('、')||'指定なし')}</p>
 ${c.docs.map((d,i)=>`<div class=box><div class=row><b>${esc(d.name)}</b><small>v${d.v}　${d.text.length} 文字</small>${!d.text.trim()?pill('読取失敗'):''}${c.lock?'':btn('差し替え','upload('+i+')','push')+btn('除外','removeDoc('+i+')')}</div><details><summary>抽出した本文を確認</summary><pre>${esc(d.text)}</pre></details></div>`).join('')||'<div class=box>書類を追加してください。資料不足のまま実行することもできます。</div>'}</div>`
}
function removeDoc(i){if(confirm('対象から除外しますか？')){log(c,'除外 '+c.docs[i].name);c.docs.splice(i,1);c.dirty=true;save();show()}}
function upload(i=-1){modal(i<0?'書類の追加':'差し替え　'+c.docs[i].name,`<p>同名の書類は新版として登録します。${i>=0?'指定先の書類名を維持します。':''}</p><label>TXT・CSV・TSV・XLSX・文字付き PDF<input type=file id=files ${i<0?'multiple':''}></label><small>または直接入力（1行に1項目）</small>${i<0?input('filename','書類名','申込書.txt'):''}<textarea id=text placeholder="氏名：佐藤 花子&#10;金額：5000"></textarea>${btn('取り込む','ingest('+i+',this)','primary')}`)}
async function readDoc(f){
 if(f.size>5000000)throw Error('5MB以下の書類を選択してください')
 if(/\.pdf$/i.test(f.name)){
 let pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise,out=[]
 for(let i=1;i<=pdf.numPages;i++){
 let items=(await (await pdf.getPage(i)).getTextContent()).items
 let s=items.map(x=>x.str+(x.hasEOL?'\n':'')).join('')
 if(!s.trim())return ''
 out.push(s)}
 return out.join('\n')
 }
 if(/\.xlsx$/i.test(f.name))return (await sheet(f)).map(a=>a.join('\t')).join('\n')
 return /\.(txt|csv|tsv|md)$/i.test(f.name)?await f.text():''
}
async function sheet(f){let b=XLSX.read(/xlsx$/i.test(f.name)?await f.arrayBuffer():await f.text(),{type:/xlsx$/i.test(f.name)?'array':'string',raw:true});return XLSX.utils.sheet_to_json(b.Sheets[b.SheetNames[0]],{header:1,raw:false,defval:'',blankrows:false})}
async function ingest(i,b){
 b.disabled=true
 let ds=clone(c.docs),notes=[],files=[...$('files').files],seen=new Set(),current=c
 try{
 if(files.length&&val('text'))throw Error('ファイルと直接入力は別々に取り込んでください');if(!files.length&&!val('text'))throw Error('ファイルまたは本文を指定してください')
 for(let f of files.length?files:[null]){
 let name=i>=0?ds[i].name:f?f.name:val('filename'),text=f?await readDoc(f).catch(()=>''):val('text')
 if(!name||seen.has(name))throw Error('書類名の空欄・重複を確認してください')
 seen.add(name)
 let old=ds.find(d=>d.name===name),versions=c.runs.flatMap(r=>r.docs).filter(d=>d.name===name)
 if(text&&ds.some(d=>d.text===text))throw Error('重複する本文です　'+name)
 if(text&&old&&versions.some(d=>d.text===text))throw Error('過去版と同じ本文です　'+name)
 let v=Math.max(old?.v||0,...versions.map(d=>d.v))+1
 if(old&&!confirm(name+' を v'+v+' に差し替えますか？'+(!text?' 読取失敗のため本文は空です。':'')))return
 let d={name,text,v};if(old)Object.assign(old,d);else ds.push(d)
 notes.push(name+' v'+v)
 }
 if(c!==current||!$('dlg').open||!b.isConnected)return
 c.docs=ds;c.dirty=true;log(c,'取込 '+notes.join('、'));save();closeBox();show(1)
 }catch(e){error(e.message)}finally{b.disabled=false}
}


function requestFix(){
 let items=issues(c).filter(r=>final(r)!=='適合')
 modal('修正依頼の下書き',`<p>未判断の候補を含みます。不要な記載を削除してご利用ください。</p><textarea id=letter style="height:330px">${esc(c.title+' のご確認をお願いします。\n\n'+items.map(r=>r.rule.id+' '+r.rule.label+'\n'+(r.human?.note||r.auto.reason)).join('\n\n')+'\n\n同じファイル名での再提出をお願いします。')}</textarea>`+btn('依頼文を保存',"log(c,'依頼文保存 '+val('letter'));save();download('修正依頼.txt',val('letter'));closeBox()",'primary'))
}
function download(name,s){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function historyView(){
 let prev=c.runs.at(-2),last=c.runs.at(-1),a=c.dirty?last:prev
 $('body').innerHTML=`<div class="panel pad"><h2>${c.dirty?'未実行の変更':'前回実行との差分'}</h2>
 ${!a?'比較対象がありません': [...new Set([...a.docs,...c.docs].map(d=>d.name))].map(n=>{
 let before=a.docs.find(d=>d.name===n),after=c.docs.find(d=>d.name===n)
 if(eq(before,after))return ''
 let l=before?.text.split('\n')||[],r=after?.text.split('\n')||[]
 return `<b>${esc(n)}　v${before?.v||'—'} → v${after?.v||'—'}</b><pre>${Array.from({length:Math.max(l.length,r.length)},(_,i)=>l[i]===r[i]?'':`<span class=red>− ${esc(l[i])}</span>\n<span class=green>＋ ${esc(r[i])}</span>\n`).join('')}</pre>`}).join('')||'書類の変更なし'}
 ${a&&!c.dirty?`<p>基準 v${a.v} → v${c.v}　／　変更・再確認 ${c.rows.filter(r=>r.changed).length} 件</p>${c.rows.map((r,i)=>r.changed?btn(esc(r.rule.label)+'　'+esc(r.before||'追加')+' → '+final(r),"filter=1;q='';selected="+i+";show(0)",'link'):'').join('')}${a.rows.filter(r=>!c.rules.some(v=>v.id===r.rule.id)).map(r=>'削除 '+esc(r.rule.label)).join('、')}`:''}</div>
 <div class="panel pad"><h2>実行記録</h2>${c.runs.map((r,i)=>`<details><summary>#${i+1}　${r.at}　基準 v${r.v}　${r.rows.length} 項目</summary><pre>${esc(JSON.stringify({...r,rows:i===c.runs.length-1?c.rows:r.rows},null,2))}</pre></details>`).join('')}<hr>${c.log.map(t=>'<p>'+esc(t)+'</p>').join('')}</div>`
}
function valid(){
 let rows=c.rows
 return !c.dirty&&rows.length&&rows.length===c.rules.length&&new Set(rows.map(r=>r.rule.id)).size===rows.length&&rows.every((r,i)=>eq(r.rule,c.rules[i])&&eq(r.auto,compute(r.rule,c.docs))&&!pending(r)&&['適合','対象外'].includes(final(r))&&!['基準不明','処理失敗','読取失敗','資料不足'].includes(r.auto.status))
}
function submitCase(){
 if(!valid())return error('未処理または判定の不一致があります')
 modal('再鑑に回す',`<p>担当者 ${esc(c.owner)} ／ 全 ${c.rows.length} 項目のうち通常適合 ${c.rows.filter(r=>!r.human).length} 件は自動集計です。</p>`+btn('再鑑待ちにする',"c.lock='再鑑待ち';c.submitter=c.owner;log(c,'再鑑申請 '+c.owner);save();closeBox();show(3)",'primary'))
}
function approve(){modal('再鑑・確定',input('checker','再鑑者名（担当者以外）')+`<textarea id=remarks placeholder="差戻し理由または確認メモ"></textarea><div class=row>`+btn('差し戻す','finish(false)')+btn('結果を確定','finish(true)','primary')+'</div>')}
function finish(ok){
 let who=val('checker')
 if(!who||who===c.submitter||c.rows.some(r=>r.human?.who===who))return error('一次判断者以外の名前を指定してください')
 if(!ok&&!val('remarks'))return error('差戻し理由を記載してください')
 if(ok&&!valid())return error('整合性エラー')
 c.lock=ok?'確定':'';c.approver=ok?who:'';log(c,(ok?'確定 ':'差戻し ')+who+' '+val('remarks'));save();closeBox();filter=1;show(ok?3:0);if(!ok)toast('差戻し理由を履歴に保存しました')
}
function data(){
 return [['ID','確認項目','重要','自動判定','結果','判断者','判断理由','自動判定の説明','根拠','基準版','案件','実行','再鑑者','判断日時'],...c.rows.map(r=>[r.rule.id,r.rule.label,r.rule.important?'重要':'通常',r.auto.status,final(r),r.human?.who||'自動',r.human?.note||'',r.auto.reason,r.auto.evidence.map(e=>e.name+' v'+c.docs.find(d=>d.name===e.name).v+'　'+e.quote).join('\n'),'v'+c.v,c.title,String(c.runs.length),c.approver||'',r.human?.at||''])]
}
function totals(){
 if(c.dirty||!c.rows.length){$('body').innerHTML='最新版で実行してください';return}
 let rows=data()
 $('body').innerHTML=`<div class=panel><div class="pad"><h2>出力プレビュー　${c.rows.length} 項目</h2><p>未判断 ${c.rows.filter(pending).length}　／　人の判断 ${c.rows.filter(r=>r.human).length}　／　判定変更 ${c.rows.filter(r=>r.human&&final(r)!==r.auto.status).length}</p>
 ${c.lock!=='確定'?'<small>未判断と不備を解消し、再鑑で確定すると Excel に出力できます。</small>':''}${btn('記録一式を保存（JSON）',"download('案件記録.json',JSON.stringify(c,null,2))",'link')}</div>
 <div class=scroll><table>${rows.map((r,i)=>'<tr>'+r.map(t=>i?'<td style="white-space:pre">'+esc(t)+'</td>':'<th>'+esc(t)+'</th>').join('')+'</tr>').join('')}</table></div></div>`
}
function book(rows){
 let b=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet(rows)
 s['!cols']=rows[0].map((_,i)=>({wch:[10,40,12,16,16,16,40,50,70][i]||24}))
 XLSX.utils.book_append_sheet(b,s,'台帳')
 return XLSX.write(b,{bookType:'xlsx',type:'array'})
}
function output(){
 if(!valid()||c.lock!=='確定')return error('整合性を確認できません')
 try{let rows=data(),bytes=book(rows),b=XLSX.read(bytes,{type:'array'})
 if(!eq(rows,XLSX.utils.sheet_to_json(b.Sheets['台帳'],{header:1,defval:''})))throw Error()
 log(c,'Excel 出力 '+c.rows.length+' 件');save();download('チェック結果.xlsx',bytes)}
 catch{error('Excel と画面の値が一致しないため出力を停止しました')}
}
const types=['必須','書類','形式','照合','上限','下限','期限','合計','含む','条項'],cols=['id','label','type','a','b','important']
function editor(i=-1){if(db.ts[i]?.locked)return toast('受領記録は受付で作成した固定の基準です')
 editing=i;draft=clone(db.ts[i]||{name:'',rules:[],v:0,id:db.ts.length});docs=[]
 $('main').innerHTML=`<div class=row>${btn('‹　チェック基準','home(1)','link')}<h1>${i<0?'業務を作成':'基準を編集'}</h1>${btn('テスト実行','testRules()','push')+btn('v'+(draft.v+1)+' を保存','publish()','primary',6)}</div>
 <div class="panel pad">${input('work','業務名',draft.name)}<div class=row><h2 id=count></h2>${btn('表を取り込む','importRules()','push')+btn('Excel 雛形','template()', '',7)+btn('項目を追加','ruleForm()','primary',4)}</div><div class=scroll id=rules></div></div>`
 drawRules()
}
function drawRules(){
 $('count').textContent='確認項目　'+draft.rules.length+' 件'
 $('rules').innerHTML='<table><thead><tr><th>ID</th><th>確認項目</th><th>方法</th><th>対象</th><th>条件</th><th></th></tr></thead>'+draft.rules.map((r,i)=>`<tr><td>${esc(r.id)}</td><td>${esc(r.label)} ${r.important?pill('重要'):''}</td><td>${esc(r.type)}</td><td>${esc(r.a)}</td><td>${esc(r.b)}</td><td><div class=row>${btn('編集','ruleForm('+i+')','link')+btn('削除','dropRule('+i+')','link')}</div></td></tr>`).join('')+'</table>'
}
function dropRule(i){if(confirm('この項目を編集中の版から削除しますか？')){draft.rules.splice(i,1);drawRules()}}
function ruleForm(i=-1){
 let id=draft.rules.length+1
 while(draft.rules.some(r=>r.id===String(id).padStart(3,'0')))id++
 let r=draft.rules[i]||{id:String(id).padStart(3,'0')}
 modal('確認項目　'+r.id,input('label','確認項目',r.label)+`<div class=pair><label>判定方法<select id=type onchange="guide()">${options(types,r.type)}</select></label><label>重要度<select id=important>${options(['通常','重要'],r.important?'重要':'通常')}</select></label></div><div class=box id=hint></div>`+input('a','対象 A',r.a)+input('b','条件 B',r.b)+btn('反映','applyRule('+i+','+JSON.stringify(r.id)+')','primary'))
 guide()
}
function guide(){
 $('hint').textContent=['A は項目名。空欄を検出します。','A は必要なファイル名（拡張子を含む）。','A は項目名、B は日付・メール・電話・郵便番号・数値のいずれか。','A と B に比較する項目を指定します。例　発注書.txt#金額 と 請求書.txt#金額','A は項目名、B は最大値（以下）。','A は項目名、B は最小値（以上）。','A は提出日など。B の日付以前なら適合（YYYY-MM-DD）。有効期限の下限には使えません。','A は総額欄、B は同じ資料の項目を + で連結。例　本体+税額','A は文字列、B はファイル名（任意）。意味や例外の確認には条項を使用。','A は検索語（例　承諾|許可）、B は任意のファイル名。原文から人が判断します。'][$('type').selectedIndex]+'　項目は「書類名#項目名」でも指定できます。'
}
function applyRule(i,id){
 let r={id,label:val('label'),type:val('type'),a:val('a'),b:val('b'),important:!!$('important').selectedIndex}
 if(!r.label||!r.a||types.slice(2,8).includes(r.type)&&!r.b)return error('項目と必要な条件を入力してください')
 draft.rules[i<0?draft.rules.length:i]=r;closeBox();drawRules()
}
function template(){download('基準.xlsx',book([cols,...(draft.rules.length?draft:samples()[0]).rules.map(r=>cols.map(k=>String(r[k])))]))}
function importRules(){modal('基準を取り込む',`<p>CSV または XLSX の先頭シートで編集中の表を置換します。列順は id, label, type, a, b, important です。重要は true とします。</p><input type=file id=criteria><hr>`+btn('表を読み込む','parseRules()','primary'))}
async function parseRules(){
 try{
 let [head,...rows]=await sheet($('criteria').files[0])
 if(!eq(head,cols)||!rows.length)throw Error('雛形と同じ見出しを使用してください')
 let arr=rows.map((row,i)=>{
 let [id,label,type,a,b,w]=row.map(v=>String(v).trim())
 if(!id||!label||!types.includes(type)||!a||types.slice(2,8).includes(type)&&!b||!/^(true|false)$/i.test(w)||row.length!==6)throw Error((i+2)+' 行目を確認してください')
 return {id,label,type,a,b,important:w.toLowerCase()==='true'}
 })
 if(new Set(arr.map(r=>r.id)).size!==arr.length)throw Error('ID が重複しています')
 draft.rules=arr;closeBox();drawRules()
 }catch(e){error(e.message)}
}
function testRules(){if(!draft.rules.length)return error('項目を追加してください')
 modal('基準をテスト',`<label>既存案件の書類<select id=source>${options(db.cs.map(x=>x.title))}</select></label><label>またはテスト用ファイル<input id=testfile type=file multiple></label>`+btn('試す','tryRules()','primary')+'<div id=trial></div>')}
async function tryRules(){
 let files=[...$('testfile').files]
 try{
 docs=files.length?await Promise.all(files.map(async f=>({name:f.name,text:await readDoc(f)}))):db.cs[$('source').selectedIndex].docs
 $('trial').innerHTML=draft.rules.map(r=>{let x=compute(r,docs);return `<div class=box>${pill(x.status)}　${esc(r.label)}<small>${esc(x.reason)}</small></div>`}).join('')
 }catch(e){error(e.message)}
}
function publish(){
 if(!val('work')||!draft.rules.length)return error('業務名と項目を登録してください')
 draft.name=val('work');draft.v++;db.ts[draft.id]=draft;save();home(1);modal('基準を保存しました','<p>既存案件は適用時の版を保持します。</p>'+btn('この基準で案件を作成','createCase('+draft.id+')','primary'))
}


function matrix(){
 let group=c.rows.map((r,i)=>({...r,i})).filter(r=>pending(r)&&r.rule.type==='照合'&&r.auto.status==='適合'&&r.auto.evidence.length===2).slice(0,10)
 modal('一致した項目を照合',`<p>両方の原文を確認した行だけ選択します。最大10件ずつ表示します。</p><div class=scroll><table><tr><th>確認</th><th>項目</th><th>原文 A</th><th>原文 B</th></tr>${group.map(r=>`<tr><td><input aria-label="${esc(r.rule.id)}" type=checkbox value="${r.i}"></td><td>${esc(r.rule.label)}</td>${r.auto.evidence.map(e=>`<td><small>${esc(e.name)}</small>${esc(e.quote)}</td>`).join('')}</tr>`).join('')}</table></div><hr>${btn('選択した行を適合にする','batch()','primary')}`)
 $('dlg').style.width='1060px'
}
function batch(){
 let items=[...$('dlg').querySelectorAll('input:checked')]
 if(!items.length)return error('確認した項目を選択してください')
 for(let el of items){
 let r=c.rows[Number(el.value)]
 r.human={value:'適合',who:c.owner,at:now(),note:'照合表で確認'}
 log(c,r.rule.id+' '+c.owner+' 照合表で確認')
 }
 save();closeBox();show();toast(items.length+' 件の判断を保存しました')
}

function demoFix(){if(!confirm('合成の申込書を差し替え、本人確認資料を追加しますか？'))return;c.docs=[{"name": "申込書.txt", "text": "口座開設申込書（架空）\n氏名：小野 葵\n住所：合成市東町2\n郵便番号：123-4567\n電話：03-0000-0000\n申込日：2026-04-10", "v": 2}, {"name": "本人確認.txt", "text": "本人確認用資料（合成）\n氏名：小野 葵", "v": 1}];c.dirty=true;log(c,'サンプル修正版を受領');save();show(2)}
