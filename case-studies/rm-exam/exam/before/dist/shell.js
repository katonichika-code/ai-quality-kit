function returnCall(s){let i=s.lastIndexOf(';')+1;return s.slice(0,i)+'return '+s.slice(i)}
const $=id=>document.getElementById(id), val=id=>$(id).value
const esc=t=>String(t??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const paths={
 review:'M3 3v18h18M8 16v-4m5 4V6m5 10V9',plan:'M4 4h16v17H4zM8 2v5m8-5v5M4 10h16m-12 5 3 3 5-5',
 exam:'M3 4h12v4M3 4v16h16v-7M9 16l1-4 9-9 3 3-9 9z',trial:'M8 3h8M10 3v7l-6 10h16l-6-10V3M8 14h8',
 upload:'M12 15V3M7 8l5-5 5 5M4 14v6h16v-6',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 marks:'M8 4H4v17h16V4h-4M8 3h8v4H8zM8 14l3 3 5-6',result:'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11',
 log:'M4 11a8.5 8.5 0 1 1 2 7M4 5v6h6m2-4v6l4 2',ai:'M3 5h7v14H3zM14 5h7v14h-7zM6 10h1m10 4h1',
 plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18 18 6',check:'M4 12l5 5 11-11',right:'M9 5l7 7-7 7',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3v.1',
 ok:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
 s0:'M5 3h14v18H5zM8 7h8M9 12h.5m5 0h.5M9 16h.5m5 0h.5',
 s1:'M9 17h6v-2a7 7 0 1 0-6 0zM10 21h4',s2:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0m-2 5 6 6M7 10l2 2 4-4',
 s3:'M3 4h18v13H9l-5 4v-4H3zM7 9h10m-10 4h6'}
const icon=i=>i?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>':''
const btn=(label,fn,cls='',ic='')=>'<button class="'+cls+'" onclick="act(()=>{'+esc(returnCall(fn))+'})">'+icon(ic)+esc(label)+'</button>'
const chip=(text,cls='')=>'<span class="chip '+cls+'">'+esc(text)+'</span>'
const rating=n=>'<span class="rating r'+n+'">'+(n??'–')+'</span>'
const field=(id,label,value='',type='text')=>'<label>'+esc(label)+'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'"></label>'
const area=(id,label,value='',n=3)=>'<label>'+esc(label)+'<textarea id="'+id+'" rows="'+n+'">'+esc(value)+'</textarea></label>'
const options=(a,i)=>a.map((s,h)=>'<option value="'+h+'" '+(i===h?'selected':'')+'>'+esc(s)+'</option>').join('')
const select=(id,a,i,fn='')=>'<select aria-label="'+id+'" id="'+id+'" onchange="act(()=>{'+esc(returnCall(fn))+'})">'+options(a,i)+'</select>'
const table=(heads,rows,cl='')=>'<div class="table"><table class="'+cl+'"><thead><tr>'+heads.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const title=(name,note='',buttons='')=>'<div class="title"><div><h1>'+esc(name)+'</h1><p class="soft">'+esc(note)+'</p></div><div class="flow">'+buttons+'</div></div>'
const blank=(name,txt,b)=>'<div class="card placeholder">'+icon('marks')+'<h2>'+esc(name)+'</h2><p class="soft">'+esc(txt)+'</p>'+b+'</div>'
const foot=b=>'<div class="foot flow end">'+b+'</div>'
const qname=i=>'第'+(i+1)+'問　'+e.qs[i].title
function pop(t,content,wide=false){
 let d=$('dialog')
 d.className=wide?'wide':''
 d.innerHTML='<div class="between dialogHead"><h2>'+esc(t)+'</h2>'+btn('閉じる','closePop()','quiet','close')+'</div><div id="error"></div>'+content
 d.showModal();d.scrollTop=0
}
function closePop(){$('dialog').close()}
let timer
function tip(t){clearTimeout(timer);$('notice').textContent=t;timer=setTimeout(()=>$('notice').textContent='',3600)}
function fail(err){
 if($('dialog').open){$('error').innerHTML='<div class="band red">'+esc(err.message)+'</div>';$('dialog').scrollTop=0}
 else tip(err.message)
}
async function act(fn){try{await fn()}catch(err){fail(err)}}
let db,state,e,page='review',h=2,k=0,j=0,group=0,query='',filter=0,pending=false
const menu={review:'育成レビュー',plan:'実践フォロー',exam:'出題・基準',trial:'試行採点',upload:'答案受付',marks:'採点・裁定',result:'認定結果',ai:'AI比較検証',log:'版・操作履歴'}
function initStore(){
 return new Promise((resolve,reject)=>{
  let open=indexedDB.open(location.pathname.includes('qa.html')?'rm-field-test':'rm-field-v2',1)
  open.onupgradeneeded=()=>open.result.createObjectStore('data')
  open.onerror=()=>reject(open.error)
  open.onsuccess=()=>{
    db=open.result
    const get=db.transaction('data').objectStore('data').get(1)
    get.onerror=()=>reject(get.error)
    get.onsuccess=()=>resolve(get.result)
  }
 })
}
async function save(event,detail='',redraw=true){
 requireOK(!pending,'保存中です')
 pending=true
 if(event)e.logs.unshift({event,detail,at:new Date().toISOString(),by:state.user,v:e.v})
 const rev=state.rev
 state.rev++
 try{
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('data','readwrite'),s=tx.objectStore('data'),get=s.get(1)
   get.onsuccess=()=>{if((get.result?.rev??0)!==rev)tx.abort();else s.put(state,1)}
   tx.oncomplete=resolve
   tx.onabort=()=>reject(Error('保存できません。別タブの更新または端末容量を確認し、再読込してください'))
  })
 }catch(err){document.body.innerText=err.message;throw err}
 finally{pending=false}
 if(redraw){closePop();draw()}
}
function go(p){if(pending)return;closePop();page=p;draw();window.scrollTo(0,0)}
function draw(){
 $('app').innerHTML=`<header><div class="brand"><svg viewBox="0 0 32 32"><path fill="#006e62" d="M1 4l13 6v19L1 22z"/><path fill="#12a58a" d="M17 10l14-7v19l-14 7z"/><path fill="#80d3bc" d="M17 10L29 1l-4 14-8 4z"/></svg>RM育成室</div>
 <select class="cycle" aria-label="試験を切替" onchange="act(()=>switchTo(+this.value))">${options(state.list.map(x=>x.name),state.index)}</select>
 ${chip('第'+e.v+'版')} ${btn('試験作成','newExam()','quiet','plus')}<div class="grow"></div>
 <span class="row save">${icon('ok')}端末に保存</span><span class="sep"></span>
 <button class="quiet account" onclick="setUser()"><span class="who">${esc(state.user[0])}</span><span><b>${esc(state.user)}</b><small>人材開発部</small></span></button></header>
 <nav>${Object.keys(menu).map((id,i)=>([0,2,7].includes(i)?'<div class="group">'+({0:'法人営業人材の育成',2:'認定試験',7:'品質管理'})[i]+'</div>':'')+btn(menu[id],"go('"+id+"')",page===id?'active':'',id)).join('')}<div class="grow"></div>
 ${btn('使い方・資料','guide()','','help')}<div class="navfoot">潮見丘銀行 ・ 検証環境<br>合成データ専用</div></nav>
 <main id="main"></main>`
 $('main').innerHTML=({review,plan,exam,trial,upload,marks,result,ai,log:journal})[page]()
 if(innerWidth<=780){let active=document.querySelector('nav .active');if(active)active.parentElement.scrollLeft=Math.max(0,active.offsetLeft-20)}
}
function guide(){pop('検証の進め方',`<div class="padded stack">
 <p>潮見丘銀行は架空です。実在する行員や取引先の情報は入力しないでください。データはこの端末のブラウザに保存されます。</p>
 <h3>人材開発部として</h3><p>「育成レビュー」で同じ観点が2事例にわたって部分点以下だった人を確認します。「根拠」から両答案を読み、研修や営業店での再確認を計画できます。</p>
 <h3>出題者・採点者として</h3><p>試験作成で設問と見本答案を複製できます。試行採点後に基準を固定し、受付・採点・確定へ。境界と抽出対象では画面右上の担当名を替えて二次採点を体験できます。本人認証はありません。</p>
 <p>初期の採点者・裁定はすべて合成例です。AI連携はファイル経由で明示的に実行し、認定には反映しません。</p>
 <a href="RM-Fieldwork.zip" download>ソース・調査・試験記録一式</a><a href="Control.xlsx" download>Excel単独運用の比較用ブック</a></div>`)}
function setUser(){pop('担当者名の切替','<div class="padded stack">'+field('operator','記録する表示名',state.user)+'<p class="soft">合成演習用。別名への変更は本人確認や権限分離にはなりません。</p></div>'+foot(btn('切り替える','updateUser()','primary')))}
async function updateUser(){let t=val('operator').trim();requireOK(t&&t.length<=14,'1〜14文字で入力してください');state.user=t;await save('担当名変更')}
async function switchTo(i){state.index=i;e=state.list[i];page=e.locked?(ready(e)?'review':'marks'):'exam';k=j=group=filter=0;h=2;query='';await save();window.scrollTo(0,0)}
function download(file,blob){
 let a=document.createElement('a');a.download=file;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const excel=(name,sheets)=>download(name+'.xlsx',book(sheets))
