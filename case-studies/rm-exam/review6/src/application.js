const pages=['問題と採点基準','試行採点','答案の取込','採点','結果と分析']
const vkey='rm6-view'+location.search
let E=null,V=JSON.parse(sessionStorage.getItem(vkey)||'{}'),D=null,busy=false,epoch=0,preview=false,library=[],temp=null
const currentQ=()=>E.qs.find(x=>x.id===V.qid)||E.qs[0],getA=id=>E.answers.find(a=>a.id===id),countLeft=e=>e.answers.filter(a=>!settled(a)).length
function guard(){let token=epoch,id=E?.id,rev=E?.rev,d=D;return ()=>epoch===token&&E?.id===id&&E?.rev===rev&&D===d}
function dirty(){epoch++;if(D)D.job=null;$('saveState').textContent='未保存の下書き'}
function allowed(){return !busy&&(!(D||temp&&Object.keys(temp).length)||confirm('編集中の内容を破棄して移動しますか？'))}
function change(fields){if(!allowed()){let el=document.querySelector('select[aria-label=設問]');if(el)el.value=V.qid;return}D=temp=null;preview=false;epoch++;Object.assign(V,fields);render();window.scrollTo(0,0)}
async function home(){if(!allowed())return;let t=++epoch;D=E=temp=null;V={};preview=false;library=await Store.read();if(t===epoch)render()}
async function enter(id,resume=false){if(busy||!resume&&!allowed())return;let t=++epoch,a=await Store.read(id);if(t!==epoch)return;check(a,'試験が見つかりません');E=a;D=temp=null;preview=false;if(!resume)V=JSON.parse(sessionStorage.getItem(vkey+id)||'{}');V.exam=id;V.mode||='one';V.page??=E.answers.length?3:0;render()}
async function write(event,fn,after=()=>{},valid=guard()){
 check(valid()&&!busy,'対象が変わったか、保存中です');busy=true;if(typeof document!=='undefined')$('root').inert=true;$('saveState').textContent='保存中…'
 try{let a=copy(E);fn(a);a.logs.push({event,at:new Date().toISOString(),rev:a.rev+1})
 let pending=E.job;E=await Store.put(a,E.rev,valid);epoch++;after();render();if(pending&&event==='採点依頼')notify('前の依頼を取り消し、新たに依頼しました。')}
 catch(x){$('saveState').textContent='未保存';notify(x.message);throw x}finally{busy=false;if(typeof document!=='undefined')$('root').inert=false}
}
async function create(mode,idx){
 if(busy)return
 const old=library[idx],name=mode===3?'貸切バス事業　採点演習 '+(library.length+1):mode===4?'貸切バス事業　改訂案 '+(library.length+1):old?old.name+' のコピー':mode?'法人営業RM資格試験　演習 '+(library.length+1):$('name').value.trim()
 check(name,'試験名を入力してください')
 let qs=mode>=3?[Pilot.question(mode===4)]:old?copy(old.qs).map(q=>({...q,id:uid(),v:1,criteria:q.criteria.map(c=>({...c,id:uid()}))})):mode?Demo.questions():[]
 let a={id:uid(),name,rev:0,qs,answers:[],people:[],history:[],logs:[],runs:[],trials:[],notes:[]}
 if(mode===3)Pilot.prepare(a)
 if(mode===1)Domain.roster(a,fixture.people.map(p=>p.id),fixture.people.map(p=>[p.id,...p.texts]),qs.map(q=>q.id))
 busy=true;try{await Store.put(a,0)}finally{busy=false}await enter(a.id);if(mode===3){V.mode='inspect';V.cid=E.qs[0].criteria[1].id;render()}
}
function edit(add=false){let q=add?{id:uid(),v:1,skill:'',title:'',prompt:'',info:'',model:'',source:'',criteria:[]}:currentQ();D={examId:E.id,rev:E.rev,qid:q.id,base:q.v,original:add?null:q,question:copy(q)};epoch++;render()}
function cancelEdit(){change({})}
function finishEdit(){Domain.question(D.question);preview=true;epoch++;render()}
function commit(){let d=D;check(d&&preview,'変更内容を先に確認してください');return write('基準変更 '+d.qid,a=>Domain.revise(a,d),()=>{V.qid=d.qid;D=null;preview=false;V.cid=null})}
function moveQ(delta){let id=currentQ().id;return write('設問順の変更',a=>{let n=a.qs.findIndex(q=>q.id===id);check(a.qs[n+delta],'移動できません');a.qs.splice(n+delta,0,...a.qs.splice(n,1))})}
function newRun(retry=false,fixtureMode=false){
 const last=E.runs.at(-1),ids=retry?last.report.filter(r=>['失敗','未処理'].includes(r.status)).map(r=>r.id):E.answers.filter(a=>a.state==='未採点').map(a=>a.id)
 check(!temp||!Object.keys(temp).length,'編集中の答案を途中保存してください');if(E.job&&!confirm('結果待ちの依頼を取り消して再依頼しますか？'))return;return write('採点依頼',a=>{a.job=Domain.job(a,ids);if(fixtureMode){a.rev++;Domain.apply(a,Demo.output(a));a.rev--}},()=>{V.report=true;if(!fixtureMode)jsonOut(Domain.request(E),'採点依頼')})
}
function stage(id){let a=getA(id);check(a,'対象外');if(!temp)temp={};return temp[id]??=copy(a)}
function saveMark(id,state){
 let a=copy(stage(id)),q=currentQ();check(a.qid===q.id,'設問が異なります')
 if(state==='確定')Domain.approve(a,q);else{a.state=state;delete a.confirmed}
 return write(state+' '+id,x=>{let j=x.answers.findIndex(z=>z.id===id);check(j>=0&&x.answers[j].v===a.v,'答案が更新されています');x.history.push({answer:x.answers[j]});x.answers[j]=a},()=>{
 delete temp[id];if(V.mode==='one'||V.mode==='risk'||V.mode==='inspect'){let r=E.answers.filter(b=>b.qid===q.id&&!settled(b)&&b.state!=='保留'&&b.id!==id);if(V.mode==='risk')r.sort((b,c)=>risk(c)-risk(b));V.aid=r[0]?.id||id;V.filter='全件';V.search=''}V.report=false;if(V.mode==='one'||V.mode==='risk'||V.mode==='inspect')globalThis.scrollTo?.(0,0)})
}
function replaceAnswer(id){let a=getA(id),s=prompt('この答案だけを差し替え、旧版を保管します。',a.text);if(!s||s===a.text)return;check(!temp?.[id],'変更を途中保存してください');check(textOK(s),'答案が空です')
 return write('答案差替 '+id,x=>{let j=x.answers.findIndex(t=>t.id===id);x.history.push({answer:x.answers[j]});x.answers[j]=Domain.fresh(currentQ(),a.person,s,id,a.v+1)},()=>{if(temp)delete temp[id]})}
function render(){notify('');$('saveState').textContent=D||temp&&Object.keys(temp).length?'未保存の下書き':'端末に保存済み'
 let q=E&&currentQ();if(q)V.qid=q.id
 $('root').innerHTML=!E?listPage():'<main><div class="row"><h1>'+esc(E.name)+'</h1><span class="push muted">'+E.people.length+' 名　未確定 '+countLeft(E)+' 件　保留 '+E.answers.filter(a=>a.state==='保留').length+' 件</span></div><nav>'+pages.map((t,n)=>btn(t,'change({page:'+n+'})',V.page===n?'active':'')).join('')+'</nav>'+(D?(preview?difference():Author.view(D)):!q&&V.page!==0?'<div class="panel">先に問題を登録してください。</div>':([questions,trial,intake,review,analysis][V.page])())+'</main>'
 if(E)sessionStorage.setItem(vkey+E.id,JSON.stringify(V));sessionStorage.setItem(vkey,JSON.stringify(V))
}
if(typeof window!=='undefined')window.addEventListener('beforeunload',ev=>{if(D||temp&&Object.keys(temp).length){ev.preventDefault();ev.returnValue=true}})
function boot(){return V.exam?enter(V.exam,true):home()}

function reopenMark(id,allQuestions){
 const a=getA(id)
 check(a&&a.qid===currentQ().id,'対象の答案を選び直してください')
 check(!temp||!Object.keys(temp).length,'先に編集中の答案を途中保存してください')
 const label=a.person+' ／ '+(allQuestions?'全'+E.qs.length+'問':currentQ().title+' の1問')
 if(!confirm(label+'を未採点に戻しますか？ 点数・引用・採点案は過去の採点に保管します。原文と他の受験者は変更しません。'))return
 return write('再採点 '+label,x=>Domain.reset(x,id,allQuestions),()=>{
   V.aid=id;V.filter='全件';V.search=''
 })
}
