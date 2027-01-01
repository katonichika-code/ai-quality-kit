const $=id=>document.getElementById(id),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;'),value=id=>$(id)?.value.trim()||''
const paths={folder:'M3 6V4h7l3 3h8v13H3z M3 10h18',list:'M9 6h12M9 12h12M9 18h12M3 5l1 1 2-2M3 11l1 1 2-2M3 17l1 1 2-2',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',chart:'M3 3v18h18M8 15v-4m5 4V5m5 10V8',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6',grid:'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',mail:'M2 5h20v14H2zM2 5l10 8L22 5',history:'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v6l4 2',plus:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19L19 5',right:'M9 5l7 7-7 7',check:'M4 12l5 5L20 6',download:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',minus:'M4 12h16',alert:'M12 8v5m0 3v.2M12 2L1 21h22z',layers:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5'}
const ic=n=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>'
const btn=(label,act,cls='',i='')=>'<button class="'+cls+'" onclick="act(()=>{return '+esc(act)+'})">'+(i?ic(i):'')+esc(label)+'</button>'
const opt=(ls,v)=>ls.map(a=>'<option '+(a===v?'selected':'')+'>'+esc(a)+'</option>').join('')
const input=(id,label,v='',pl='')=>'<label>'+esc(label)+'<input id="'+id+'" value="'+esc(v)+'" placeholder="'+esc(pl)+'"></label>'
const pill=s=>'<span class="pill '+(['適合','確定','改善','一致'].includes(s)?'green':['不備','処理失敗','読取失敗','誤適合','悪化'].includes(s)?'red':['要確認','資料不足','条件未選択','保留','重要'].includes(s)?'amber':s==='確認中'?'blue':'')+'">'+esc(s)+'</span>'
const table=(h,b,cl='')=>'<table class="data '+cl+'"><thead><tr>'+h.map(v=>'<th>'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+b.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const connected=['localhost','127.0.0.1'].includes(location.hostname)&&location.port!=='4173'
let focused='',c,books=[],cases=[],index=0,doc=0,page=0,mode=0,filter='すべて',query='',zoom=100,timer,draft,editing=false,busy=false,route='',notes=new Map()
function toast(t){$('notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',5500)}
function modal(t,html){$('dlg').innerHTML='<div class="row"><h2>'+esc(t)+'</h2>'+btn('閉じる','closeDlg()','push flat','close')+'</div>'+html+'<p class="error" id="err" role="alert"></p>';if(!$('dlg').open)$('dlg').showModal()}
function closeDlg(){$('dlg').close()}
async function act(fn){if(busy)return;busy=true;try{await fn()}catch(e){if($('dlg').open)$('err').textContent=e.message;else toast(e.message);console.warn(e.message)}finally{busy=false}}
function topbar(tab){
 route=tab
 $('head').innerHTML='<div class="brand"><svg viewBox="0 0 34 34"><path fill="#5adac5" d="M2 4h29L20 15H2z"/><path fill="#18aa9b" d="M2 4l18 11v15L2 18z"/><path fill="white" d="M3 30l11-11h18L21 30z"/></svg>Sashie Check</div><nav>'+['案件レビュー','チェック基準','品質比較'].map((t,i)=>btn(t,'navigate('+i+')',tab===i?'on':'',['folder','book','chart'][i])).join('')+'</nav><small class="push">合成資料専用 ・ 端末保存</small><span class="user">佐藤</span>'
}
async function refresh(){[books,cases]=await Promise.all([records('book'),records('case')])}
async function start(){
 await refresh()
 if(!books.length&&!cases.length){
 let first=lending(),many=mixed(),l=lab()
 for(let b of [first.book,many.book,l])await put('book',copy(b))
 for(let k of [first,many])await put('case',k)
 await refresh()
 }
 let id=sessionStorage.getItem('p2-release')
 if(id==='home')return home()
 openCase(Math.max(0,cases.findIndex(x=>x.id===(id||'LN-0248'))))
}
function openCase(i){c=cases[i];sessionStorage.setItem('p2-release',c.id);mode=0;filter=c.rows.length>40?'未判断':'すべて';query='';index=Math.max(0,c.rows.findIndex(x=>pending(c,x)));locate();render()}
function locate(){focused='';page=0;doc=Math.max(0,c.docs.findIndex(d=>d.name===c.rows[index]?.auto.evidence[0]?.name))}
async function saveCase(next,what){next.log.unshift(stamp()+'　'+what);await put('case',next);cases[cases.findIndex(x=>x.id===next.id)]=c=next}
async function home(){
 await refresh();topbar(0);sessionStorage.setItem('p2-release','home')
 $('main').innerHTML='<section class="wide"><div class="row"><h1>案件一覧</h1>'+btn('案件を作成','createCase()','primary push','plus')+'</div><div class="panel">'+table(['案件','適用基準','担当者','状況','未判断',''],cases.map((k,i)=>['<b>'+esc(k.name)+'</b><br><small>'+esc(k.id)+'</small>',esc(k.book.name)+' v'+k.book.v,esc(k.owner),pill(k.phase),counts(k).wait+' / '+k.book.rules.length,btn('開く','openCase('+i+')','link')]))+'</div></section>'
}
function render(){
 topbar(0)
 let n=counts(c),total=c.book.rules.length,done=c.rows.length-n.wait,locked=c.phase==='確定'||c.phase==='再鑑待ち'
 $('main').innerHTML='<section class="heading"><div class="row crumb">'+btn('案件一覧','home()','flat')+ic('right')+esc(c.book.name)+'　v'+c.book.v+'　/　'+esc(c.id)+'</div><div class="row"><h1>'+esc(c.name)+'</h1>'+pill(c.phase)+'<span class="push"></span>'+btn('資料 '+c.docs.length,'documents()','','folder')+btn('差分・履歴','historyPanel()','','history')+(locked?'':btn('修正依頼','requests()','','mail'))+(c.phase==='確定'?btn('Excel 出力','exportPanel()','primary','download'):c.phase==='再鑑待ち'?btn('再鑑する','signoff()','primary'):!c.rows.length?btn('チェック実行','execute()','primary'):n.wait?btn('未判断を確認','showPending()','primary','list'):btn('再鑑へ進む','submitReview()','primary','check'))+'</div><div class="row stats"><div class="stat"><b>'+done+' / '+total+'</b> 判断済 <div class="bar"><i style="width:'+100*done/total+'%"></i></div></div>'+[['未判断',c.rows.length?n.wait:total,'#cb7b0b'],['不備',n.bad,'#d65656'],['適合',c.rows.filter(x=>verdict(x)==='適合').length,'#009883'],['対象外',n.out,'#8a9cae']].map(([s,v,col])=>'<span class="stat"><i class="dot" style="color:'+col+'"></i>'+s+' <b>'+v+'</b></span>').join('')+'<div class="push tabs">'+['項目別','一覧表','原本中心'].map((t,i)=>btn(t,'switchMode('+i+')',mode===i?'on':'',['list','grid','file'][i])).join('')+'</div></section><section class="work '+['','tableMode','sourceMode'][mode]+'"><aside class="panel column"><div class="filters"><div class="row"><h2>確認項目</h2><select style="width:auto" class="push" onchange="filter=this.value;drawList()">'+opt(['すべて','未判断','不備','重要','変更あり','処理失敗','対象外','適合'],filter)+'</select></div><div class="search">'+ic('search')+'<input aria-label="項目を検索" placeholder="項目名・IDで検索" value="'+esc(query)+'" oninput="query=this.value;drawList()"></div></div><div id="list" class="scroll"></div></aside><article id="viewer" class="viewer panel"></article><aside class="panel pad review" id="review"></aside></section>'
 if(!c.rows.length){$('main').querySelector('.work').innerHTML='<div class="panel pad" style="grid-column:1/-1"><h2>チェックの準備</h2><p>基準の参照先と同じ名前で書類を登録してください。</p>'+btn('資料・適用条件を確認','documents()','primary')+'</div>';return}
 drawList();viewer();review()
}
function switchMode(i){mode=i;render()}
function drawList(){
 let ls=c.rows.map((x,i)=>({x,i,r:c.book.rules[i]})).filter(({x,i,r})=>(r.label+r.id).toLowerCase().includes(query.toLowerCase())&&(filter==='すべて'||(filter==='未判断'?pending(c,x):filter==='重要'?r.important:filter==='変更あり'?x.changed:filter===verdict(x))))
 let action=i=>'pick('+i+')',status=x=>pending(c,x)&&x.auto.status==='適合'&&!x.human?'要確認':verdict(x)
 $('list').innerHTML=!ls.length?'<p class="pad">該当する項目はありません。</p>':mode===1?table(['ID','確認項目','判定方法','自動判定','結果','理由',''],ls.map(({x,i,r})=>[esc(x.id),esc(r.label),esc(r.type),pill(x.auto.status),pill(status(x)),esc(x.human?.note||x.auto.reason),btn('原文を確認',action(i),'link')])):ls.map(({x,i,r})=>'<button class="item '+(index===i?'active':'')+'" onclick="if(!busy)pick('+i+')"><div class="stretch"><small>'+esc(x.id)+(r.important?'　重要':'')+(x.changed?'　変更':'')+'</small>'+esc(r.label)+'</div>'+pill(status(x))+'</button>').join('')
}
function pick(i){index=i;locate();if(mode===1){mode=0;render()}else{drawList();viewer();review()}}
function viewer(){
 let d=c.docs[doc],ev=c.rows[index]?.auto.evidence||[],v=$('viewer')
 if(!d){v.innerHTML='<div class="pad">書類がありません。</div>';return}
 let a=(d.kind==='xlsx'?d.parts[page].text:d.text).split('\n'),focus=l=>focused?l===focused:ev.find(e=>e.name===d.name)?.quote===l,paper=''
 if(d.raw&&d.kind!=='xlsx')paper='<canvas id="canvas"></canvas>'
 else if(c.book.id==='credit'&&!d.original&&d.v===1&&c.id==='LN-0248'){
 paper='<div class="paper" style="font-size:'+zoom+'%"><div class="row letter">東都みらい銀行　御中<span class="push">管理番号　LN-0248</span></div><h2>'+esc(d.name)+'</h2><div class="row letter"><span class="push">青葉精密工業株式会社</span><span class="seal">青葉<br>精密</span></div><table>'+a.map(l=>{let [k,...s]=l.split('：');return '<tr class="'+(focus(l)?'focus':'')+'"><td>'+esc(k)+'</td><td>'+(focus(l)?'<mark>':'')+esc(s.join('：'))+(/額$/.test(k)?' 円':'')+(focus(l)?'</mark>':'')+'</td></tr>'}).join('')+'</table><div class="letter">合成書類　／　1</div></div>'
 }else paper='<div class="paper" style="font-size:'+zoom+'%"><h3>'+esc(d.name)+'</h3><pre>'+a.map(l=>focus(l)?'<mark>'+esc(l)+'</mark>':esc(l)).join('\n')+'</pre></div>'
 v.innerHTML='<div class="toolbar row">'+ic('file')+'<select aria-label="書類を切替" onchange="doc=this.selectedIndex;page=0;focused=String();viewer()">'+opt(c.docs.map(z=>z.name),d.name)+'</select><small>v'+d.v+'</small><span class="push"></span>'+btn('縮小','scaleBy(-10)','flat','minus').replace('縮小</button>','</button>').replace('<button','<button aria-label="縮小"')+'<small>'+zoom+'%</small>'+btn('拡大','scaleBy(10)','flat','plus').replace('拡大</button>','</button>').replace('<button','<button aria-label="拡大"')+'</div>'+(d.parts?'<div class="pad meta">'+d.parts.map((p,i)=>btn(p.name+(p.empty?' 未読':''),'page='+i+';viewer() ',page===i?'primary':'')).join(' ')+' '+(d.kind==='xlsx'?'シート別の抽出結果':(connected&&c.phase==='確認中'?btn('このページをOCR','ocrPage()','link'):'原本を確認'))+'</div>':'')+'<div class="paperwrap">'+paper+'</div>'
 if($('canvas'))drawImage(d,page,$('canvas')).catch(e=>toast(e.message))
 let mark=v.querySelector('mark');if(mark&&mark.getBoundingClientRect().bottom>v.getBoundingClientRect().bottom-36)mark.parentElement.closest('.paperwrap').scrollTop=Math.max(0,mark.getBoundingClientRect().top-v.getBoundingClientRect().top-220)
}
function scaleBy(n){zoom=Math.min(180,Math.max(60,zoom+n));viewer()}
async function drawImage(d,num,canvas){
 if(d.kind==='pdf'){
 let p=await (await pdfjsLib.getDocument({data:new Uint8Array(d.raw.slice(0)),isEvalSupported:false}).promise).getPage(num+1),viewport=p.getViewport({scale:1.6})
 canvas.width=viewport.width;canvas.height=viewport.height;await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise
 }else{let img=await createImageBitmap(new Blob([d.raw]));canvas.width=img.width;canvas.height=img.height;canvas.getContext('2d').drawImage(img,0,0)}
 canvas.style.maxWidth='none';canvas.style.width=zoom+'%'
}
function review(){
 let x=c.rows[index],r=c.book.rules[index],ev=x.auto.evidence,locked=c.phase!=='確認中',bad=x.auto.status==='不備'
 let p=$('review')
 p.innerHTML=(mode===2?'<select style="width:100%" onchange="pick(this.selectedIndex)">'+opt(c.book.rules.map(k=>k.id+' '+k.label),r.id+' '+r.label)+'</select><hr>':'')+'<div class="row">'+pill(verdict(x))+'<small>'+esc(x.id)+'　'+esc(r.type)+'</small><span class="push"></span><small>'+(x.human?'担当者判断':'自動判定')+'</small></div><h2>'+esc(r.label)+'</h2><div class="reason '+(bad?'':'neutral')+'">'+esc(x.auto.reason)+'</div><hr><div class="row"><h3>判定の根拠</h3><small class="push">'+ev.length+' 件</small></div>'+ev.map((e,j)=>{let k=c.docs.findIndex(d=>d.name===e.name),d=c.docs[k];return (j===2?'<details><summary>関連する根拠（'+(ev.length-2)+' 件）</summary>':'')+'<button class="evidence '+(k===doc?'active':'')+'" onclick="selectEvidence('+j+')"><small class="row">'+ic('file')+esc(e.name)+'　v'+d.v+'　'+(d.text.split('\n').indexOf(e.quote)+1)+'行目<span class="push">'+ic('right')+'</span></small><strong>'+esc(e.quote)+'</strong></button>'}).join('')+(ev.length>2?'</details>':'')+'<details><summary>条件と参照範囲</summary>'+esc([r.a,r.b,r.unit,r.when].filter(Boolean).join(' ／ '))+'</details><hr><h3>担当者の判断</h3>'+(x.human?'<p>'+esc(x.human.by+'　'+x.human.note)+'</p>':'')+(locked?'':blocked(x)?btn('資料・条件を確認','documents()','primary')+(x.auto.status==='処理失敗'?btn('失敗のみ再試行','execute(true)'):''):x.auto.status==='対象外'?'<p>適用条件を変更する場合は「資料」を開いてください。</p>':'<textarea id="memo" rows="2" style="margin-top:10px" aria-label="判断理由" placeholder="判断理由を入力" oninput="notes.set(JSON.stringify([c.id,x.id,c.runs.length]),this.value)">'+esc(notes.get(JSON.stringify([c.id,x.id,c.runs.length]))??x.human?.note??'')+'</textarea><div class="buttons">'+btn('適合','recordDecision(0)','primary','check')+btn('不備','recordDecision(1)','danger')+btn('保留','recordDecision(2)')+'</div>'+(connected?btn('AI に原文の確認を依頼','aiHelp()','link'):''))+(x.human&&!locked?btn('判断を取り消す','undo()','flat'):'')
 p.scrollTop=0
}
