function newExam(){
 pop('試験を作成','<div class="padded stack">'+field('newName','試験名')+'<label>開始方法'+select('mode',['今回の問題・評価基準をコピー','空の試験から作成','合成2問と12人の未採点答案で練習'],0)+'</label><p class="soft">評点や認定結果、実践計画は引き継ぎません。1問につき共通4能力を各0〜2点で評価します。</p></div>'+foot(btn('作成','createExam()','primary')))
}
function emptyQuestion(names){
 return {title:'',info:'',prompt:'',model:'',cs:names.map(skill=>({skill,full:'',part:'',zero:'',task:'',observe:''}))}
}
async function createExam(){
 let name=val('newName').trim(),mode=+val('mode')
 requireOK(name&&!state.list.some(x=>norm(x.name)===norm(name)),'重複しない試験名を入力してください')
 let x=mode===1?base(name,[emptyQuestion(skills(fixture))],6):mode===2?base(name,clone(fixture.qs),fixture.cut):base(name,clone(e.qs),e.cut)
 if(mode!==1)x.probes=(mode===2?probes:e.probes).map(arr=>arr.map(p=>({kind:p.kind,text:p.text,...(p.scores?{scores:clone(p.scores)}:{})})))
 if(mode===2)x.people=incoming(x,fixture.people.map(r=>[r.id,r.unit,...r.texts]))
 state.list.push(x);await switchTo(state.list.length-1)
}
function qtabs(){
 return '<div class="tabs">'+e.qs.map((q,i)=>btn('第'+(i+1)+'問　'+(q.title||'未入力'),'k='+i+';draw()',k===i?'sel':'')).join('')+'</div>'
}
function exam(){
 let q=e.qs[k]
 return title('出題・基準',e.qs.length+'問　'+cap(e)+'点満点　合格点 '+e.cut+'点　・　'+(e.locked?'確定版':'準備中'),
 (e.locked?btn('基準を改訂','editor(true)'):btn('設問を追加','addQuestion()','','plus'))+btn('試行採点',"go('trial')",'primary','trial'))+
 '<div class="card">'+qtabs()+'<div class="padded stack"><div class="between"><h2>'+esc(q.title||'設問を登録してください')+'</h2>'+
 (e.locked?btn('設問の疑義を管理','examHealth()'):btn('設問・基準を編集','editor(false)','primary'))+'</div>'+
 '<div class="two"><div class="shade"><h3>事例・財務資料</h3><p class="pre gap">'+esc(q.info)+'</p></div><div><h3>問い</h3><p class="pre gap">'+esc(q.prompt)+'</p><details><summary>模範解答を見る</summary><p>'+esc(q.model)+'</p></details></div></div></div>'+
 table(['能力','2点の条件','1点の条件','0点の条件'],q.cs.map(c=>[esc(c.skill),esc(c.full),esc(c.part),esc(c.zero)]))+
 foot((!e.locked&&e.qs.length>1?btn('この設問を削除','dropQuestion()','quiet danger'):'')+btn('基準Excelを取得','ruleBook()','','download')+btn('基準Excelを取込','ruleDialog()','','upload'))+'</div>'
}
async function addQuestion(){
 requireOK(!e.locked&&!e.people.length,'答案受領後の設問追加はできません')
 e.qs.push(emptyQuestion(skills(e)));e.probes.push([]);k=e.qs.length-1;await save('設問追加');editor(false)
}
async function dropQuestion(){
 requireOK(!e.locked&&!e.people.length&&e.qs.length>1,'削除できません')
 if(!confirm('この設問と試行答案を削除しますか？'))return
 e.qs.splice(k,1);e.probes.splice(k,1);e.reviewed=[];e.cut=Math.min(e.cut,cap(e));k=0;await save('設問を削除')
}
function editor(revision,replacement){
 let q=clone(e.qs[k]),frozen=e.locked||e.people.length
 if(replacement)q.cs=replacement
 pop(revision?'基準を改訂　影響 '+e.people.length+'名':'問題・行動基準の編集',`<div class="padded stack">
 ${revision?'<div class="band gold">旧版の全答案・確定根拠・実践計画を保管し、全問の評価をやり直します。試行例の想定点も再設定が必要です。</div>':''}
 ${field('cut','試験全体の合格点（'+cap(e)+'点満点）',e.cut,'number')}
 ${frozen?'<h2>'+esc(q.title)+'</h2><p>'+esc(q.prompt)+'</p>':field('t','設問名',q.title)+area('info','事例・財務資料（単位を明記）',q.info,4)+area('prompt','問い',q.prompt)}
 ${area('model','模範解答',q.model)}
 ${q.cs.map((c,i)=>'<div class="shade stack">'+(frozen?'<h3>'+esc(c.skill)+'</h3>':field('skill'+i,'能力 '+(i+1)+'（全問で共通）',c.skill))+
 area('full'+i,'2点　何をどこまで説明できればよいか',c.full,2)+'<div class="two">'+area('part'+i,'1点　部分的に認める条件',c.part,2)+area('zero'+i,'0点　不足・矛盾の条件',c.zero,2)+area('task'+i,'低得点時の演習候補',c.task,2)+area('observe'+i,'実践で観察する行動',c.observe,2)+'</div></div>').join('')}
 ${revision?area('why','改訂理由と影響の確認内容','',2):''}</div>`+
 foot(btn(revision?'新版を作成し全問を再評価':'保存する','storeQuestion()','primary')),true)
}
async function storeQuestion(){
 let qs=clone(e.qs),q=qs[k],cut=+val('cut')
 if($('t'))for(const [a,b] of [['title','t'],['info','info'],['prompt','prompt']])q[a]=val(b).trim()
 q.model=val('model').trim()
 q.cs.forEach((c,i)=>{
  if($('skill'+i))qs.forEach(t=>t.cs[i].skill=val('skill'+i).trim())
  for(let a of ['full','part','zero','task','observe'])c[a]=val(a+i).trim()
 })
 validate({name:e.name,qs:[q],cut:1})
 requireOK(cut>0&&cut<=cap(e)&&Number.isInteger(cut),'合格点を満点以内の整数にしてください')
 let message=q.title
 if(e.locked){
  requireOK(JSON.stringify(qs)!==JSON.stringify(e.qs)||cut!==e.cut,'変更がありません')
  message+=' '+val('why')
  revise(e,qs,cut,val('why'))
 }else{
  if(JSON.stringify(q)!==JSON.stringify(e.qs[k])){
   e.probes[k]=e.probes[k].map(p=>({kind:p.kind,text:p.text,previous:p.result?.scores||p.scores||p.previous}))
  }
  e.qs=qs;e.cut=cut;e.reviewed=[]
 }
 await save('問題・基準を保存',message)
}
const ruleKeys=['skill','full','part','zero','task','observe'],ruleHeader=['能力','2点','1点','0点','演習','観察条件']
function ruleBook(){excel('第'+(k+1)+'問-基準',{評価基準:[ruleHeader,...e.qs[k].cs.map(c=>ruleKeys.map(a=>c[a]))]})}
function ruleDialog(){pop('基準Excelの取込','<div class="padded stack"><p>この設問から出力した表を使用します。4行の能力名と順序を維持してください。</p><input type="file" accept=".xlsx" onchange="act(()=>loadRule(this.files[0]))"></div>')}
async function loadRule(f){
 let rows=await readBook(f)
 requireOK(JSON.stringify(rows.shift())===JSON.stringify(ruleHeader)&&rows.length===4&&rows.every((r,i)=>r[0]===skills(e)[i]&&r.length===6),'列名・項目数・能力名を確認してください')
 editor(e.locked,rows.map(r=>Object.fromEntries(ruleKeys.map((a,i)=>[a,r[i]]))))
}
function examHealth(){
 pop('設問・評価基準の点検','<div class="padded stack"><p>出題情報の不足や採点条件の曖昧さが疑われる場合、認定結果と育成資料の出力を一時停止します。</p>'+
 e.qs.map((q,i)=>{
  let z=e.issues.find(x=>x.k===i)
  return '<div class="shade stack"><h3>'+esc(qname(i))+'</h3>'+(z?'<p>'+esc(z.reason)+'</p>':'')+area('issue'+i,z?'解除の理由（改訂不要の場合）':'疑義の内容','',2)+btn(z?'解決を記録':'保留にする','toggleIssue('+i+')')+'</div>'
 }).join('')+'</div>')
}
async function toggleIssue(i){
 let reason=val('issue'+i).trim()
 requireOK(reason,'理由を入力してください')
 let exists=e.issues.some(x=>x.k===i)
 if(exists)e.issues=e.issues.filter(x=>x.k!==i)
 else e.issues.push({k:i,reason})
 await save(exists?'疑義の解除':'設問保留',qname(i)+' '+reason)
}
function trial(){
 let list=e.probes[k],done=list.filter(p=>p.result).length
 return title('試行採点','想定点を伏せて評価し、別解や矛盾で基準がぶれないか確認します。',
 btn('試行答案を追加','addProbe()','','plus')+(e.locked?btn('基準を改訂','editor(true)'):btn('基準を固定','lockExam()','primary')))+
 '<div class="card">'+qtabs()+'<div class="head between"><h2>採点済み '+done+' / '+list.length+' 件</h2>'+chip(e.reviewed[k]?'点検済み':'確認前',e.reviewed[k]?'green':'')+'</div>'+
 table(['試行答案','想定点','今回','観点差',''],list.map((p,i)=>['<div style="max-width:520px">'+esc(p.text.slice(0,70))+(p.text.length>70?'…':'')+'</div>',p.result&&p.scores?sum(p.scores):'—',p.result?sum(p.result.scores):'—',p.result&&p.scores?p.scores.filter((s,h)=>s!==p.result.scores[h]).length:'—',btn(p.result?'比較':'採点する',p.result?'compareProbe('+i+')':'probeEntry('+i+')','tiny')]))+
 foot(btn('点検結果を記録','attest()','primary'))+'</div><div class="notice spaced">固定には設問ごとに1件以上の試行採点と点検記録が必要です。これは操作演習上の下限です。少数の試行では基準の妥当性を保証できません。</div>'
}
function addProbe(text=''){
 pop('試行用の答案','<div class="padded stack">'+field('kind','検証の意図','別解の確認')+area('testText','答案',text,5)+field('expected','想定点（任意・順に半角4桁、例 2120）')+'</div>'+foot(btn('登録','storeProbe()','primary')))
}
async function storeProbe(){
 let p={text:val('testText'),kind:val('kind')},s=val('expected')
 requireOK(present(p.text)&&(!s||/^[012]{4}$/.test(s)),'答案と想定点を確認してください')
 if(s)p.scores=[...s].map(Number)
 e.probes[k].push(p);e.reviewed[k]=false;page='trial';await save('試行追加',qname(k))
}
function compareProbe(i){
 let p=e.probes[k][i]
 pop(p.kind,'<div class="padded stack"><p class="pre">'+esc(p.text)+'</p>'+table(['観点','前版','想定','今回','引用'],skills(e).map((s,b)=>[esc(s),p.previous?.[b]??'—',p.scores?.[b]??'—',rating(p.result.scores[b]),esc(p.result.quotes[b])]))+'<p>判定理由　'+esc(p.result.note)+'</p></div>'+foot(btn('再試行','probeEntry('+i+')')+btn('基準を確認',"go('exam')",'primary')),true)
}
function attest(){
 requireOK(e.probes[k].some(p=>p.result),'この設問の試行答案を採点してください')
 pop('点検結果の記録','<div class="padded stack">'+area('decision','判断が割れた点と、基準を採用する理由')+'</div>'+foot(btn('点検済みにする','attested()','primary')))
}
async function attested(){
 requireOK(present(val('decision')),'点検結果を入力してください')
 e.reviewed[k]=true;await save('試行点検',qname(k)+' '+val('decision'))
}
async function lockExam(){
 validate(e)
 requireOK(!e.issues.length&&e.qs.every((_,i)=>e.reviewed[i]),'全設問の試行点検と疑義解消が必要です')
 e.locked=true;page='upload';await save('基準を固定')
}
