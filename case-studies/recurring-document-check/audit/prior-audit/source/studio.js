
const rowMethods=['列必須','列上限','列形式','列重複','列計算','台帳照合']
types.push('手動',...rowMethods)
const isTable=t=>t.rules.some(r=>rowMethods.includes(r.type))
function tableExample(){
 let lines=['伝票ID,取引先,計上日,請求番号,数量,単価,請求額'],orders=['発注ID,発注額']
 for(let i=1;i<=36;i++){
 let k='AP-'+String(i).padStart(3,'0'),n=i*1200
 lines.push([k,i===8?'':'北浜商会','2026-09-'+(i===15?'31':10+i%18),'N'+(i===25?4:i),i,1200,i===12?n+100:n].join(','))
 if(i!==27)orders.push(k+','+(i===18?n+480:n))
 }
 return {category:'購買・経理',name:'請求明細の一括照合',title:'9月分の支払明細',description:'伝票IDで2表を結合。請求番号の重複、数量×単価、発注額との差を行ごとに確認。',config:{file:'請求.csv',key:'伝票ID',other:'発注.csv',otherKey:'発注ID'},docs:[{name:'請求.csv',text:lines.join('\n')},{name:'発注.csv',text:orders.join('\n')}],rules:[['取引先の記載','列必須','@取引先'],['計上日の形式','列形式','@計上日','日付'],['請求番号の一意性','列重複','@請求番号'],['請求額の計算','列計算','@請求額','@数量×@単価'],['発注額との一致','台帳照合','@請求額','@発注額'],['支払い上限','列上限','@請求額','40000']].map(([label,type,a,b=''],i)=>({id:'P'+(i+1),label,type,a,b,important:false}))}
}
function tableExample2(){
 const docs=[{name:'測定記録.csv',text:'製造番号,担当者,測定日,誤差,製品番号\nA01,山本,2026-06-02,0.02,X12\nA02,小林,2026-06-02,0.05,X28\nA03,,2026-06-03,0.09,X28'}]
 return {name:'測定記録の全数検査',title:'部品ロット A',category:'品質管理',description:'ロット内の全測定行を対象に、許容値超過と製品番号の重複を指摘事項として残す。',config:{file:docs[0].name,key:'製造番号'},docs,report:true,rules:[['担当者の署名','列必須','@担当者'],['許容誤差','列上限','@誤差','0.05'],['製品番号の一意性','列重複','@製品番号']].map(([label,type,a,b=''],i)=>({id:'Q'+(i+1),label,type,a,b,important:false}))}
}
let examples=libraryExamples()
examples=[examples[1],tableExample(),examples[2],examples[3],tableExample2(),examples[0],...examples.slice(4)]
const methods=t=>unique(t.rules.map(r=>r.type))
const layout=t=>isTable(t)?'行ごとの検査':t.rules.some(r=>r.type==='照合')?'書類間照合':methods(t).some(a=>['条項','手動'].includes(a))?'内容審査':'単票チェック'
const tabs=['チェックを始める','案件一覧','保存した基準','資料の受付']
function topNav(i){
 $('msg').textContent=''
 document.body.classList.remove('flow')
 $('nav').innerHTML=tabs.map((n,j)=>btn(n,['hub()','home(0)','home(1)','lobby()'][j],i===j?'on':'')).join('')
}
let genre='すべて',word=''
function hub(){
 c=null;delete db.open;delete db.inFlow;save();topNav(0);window.scrollTo(0,0)
 $('main').innerHTML=`<div class=hero><div><h1>チェックを始める</h1><p>手元のチェックリストを取り込むか、業務の例を選んで編集できます。</p></div><div class=row>${btn('空白から作成','editor()','',4)}${btn('チェックリストを取り込む','newImport()','primary',0)}</div></div>
 ${pendingDrafts()}<div class=tools id=genres></div><div class=tiles id=tiles></div>`
 renderGenres()
}
function renderGenres(){
 $('genres').innerHTML=['すべて','単票チェック','書類間照合','行ごとの検査','内容審査'].map(s=>btn(s+' '+examples.filter(t=>s==='すべて'||s===layout(t)).length,"genre='"+s+"';renderGenres()",genre===s?'sel':'')).join('')+`<input type=search class=push value="${esc(word)}" placeholder="業務名・確認項目を検索" oninput="word=this.value;paintCards()">`
 paintCards()
}
function paintCards(){
 $('tiles').innerHTML=examples.map((t,i)=>{
 if(genre!=='すべて'&&genre!==layout(t)||word&&!JSON.stringify(t).toLowerCase().includes(word.toLowerCase()))return ''
 let k=isTable(t)?3:t.rules.length>100?3:layout(t)==='内容審査'?2:t.docs.length>1?1:0
 let count=isTable(t)?t.rules.length+' 基準 × '+(t.docs[0].text.split('\n').length-1)+' 行':t.rules.length+' 項目'
 return `<article class=card><div class=line><span class="tile c${i%6}">${icon(k)}</span><small>${esc(t.category)}</small><span class="push badge">${count}</span></div><div><h2>${esc(t.name)}</h2><small>${layout(t)}　·　資料 ${t.docs.length} 点</small></div><p>${esc(t.description)}</p><footer>${btn('例を試す','demo('+i+')','link',5)}${btn('この基準を使う','copyExample('+i+')','push')}</footer></article>`
 }).join('')||'<div class="panel pad">該当する業務例がありません。'+btn('自分の表を取り込む','newImport()','link')+'</div>'
}
function newImport(){editor();importRules()}
function copyExample(i){
 editor();Object.assign(draft,clone(examples[i]));delete draft.docs
 docs=clone(examples[i].docs);$('work').value=draft.name;drawRules()
}
function demo(i){
 let t=examples[i],idx=db.cs.findIndex(u=>u.example===t.name||u.title===t.title&&eq(u.base||u.rules,t.rules))
 if(idx>=0)return openCase(idx)
 let j=db.ts.length,source={...clone(t),id:j,v:1};delete source.docs
 db.ts.push(source)
 let next=make(source,t.title,'自分',t.docs);next.example=t.name;db.cs.unshift(next);openCase(0)
}
function requiredFiles(rules){
 let a=[]
 for(let r of rules){
 if(['書類','手動'].includes(r.type))a.push(r.a)
 else if(['条項','含む'].includes(r.type))a.push(r.b)
 else for(let s of [r.a,...(r.type==='合計'?r.b.split('+'):[r.b])])if(s.includes('#'))a.push(s.split('#')[0])
 }
 return unique(a.filter(Boolean))
}
function displayRules(c){return c.base||c.rules}
function buildRules(t,docs){
 let base=displayRules(t)
 let all=expandTable(base,docs,t.config||{})
 for(let k of caseFlags(t))if(![1,2].includes(t.answers?.[k]))throw Error('適用条件「'+k+'」を選択してください')
 all=all.map(r=>r.when?{...r,applicable:t.answers[r.when]===1}:r)
 if(!all.length||new Set(all.map(r=>r.id)).size!==all.length)throw Error('検査対象が空、または項目IDが重複しています')
 return all
}
function computeExtra(rule,docs){
 if(rule.applicable===false)return {status:'対象外',reason:rule.when+' に該当しないため対象外',evidence:[]};if(rule.cellResult)return rule.cellResult
 if(rule.type==='手動'){
 let ds=docs.filter(d=>!rule.a||d.name===rule.a)
 if(!ds.length)return {status:'資料不足',reason:'指定した資料を追加してください',evidence:[]}
 if(ds.some(d=>!d.text.trim()||d.text.includes('�')))return {status:'読取失敗',reason:'読めない資料があります',evidence:[]}
 return {status:'専門判断',reason:rule.b||'原文を確認し、該当する箇所を引用して判断してください。',evidence:[]}
 }
 return judge(rule,docs)
}
function readyForReview(o){
 return !!o.rows.length&&!o.dirty&&o.rows.every(r=>!pending(r)&&(!['不備'].includes(final(r))||o.report&&r.human?.note)&&!['基準不明','資料不足','処理失敗','読取失敗'].includes(r.auto.status))
}
function checkInputs(o){
 let snapshot=o.runs.at(-1)
 if(!snapshot||!eq(snapshot.answers,o.answers)||snapshot.v!==o.v||!eq(snapshot.docs,o.docs))return false
 if(snapshot.base&&(!eq(snapshot.base,displayRules(o))||!eq(snapshot.config,o.config)||!!snapshot.report!==!!o.report))return false
 try{return eq(buildRules(o,o.docs),o.rules)}catch{return false}
}
function quoteTargets(rule,docs){
 let names=requiredFiles([rule])
 return docs.filter(d=>!names.length||names.includes(d.name))
}
function manualBox(r){
 if(r.auto.status!=='根拠不足'&&r.auto.evidence.length)return ''
 const ds=quoteTargets(r.rule,c.docs)
 return `<label>根拠となる資料${selectFrom(ds.map(d=>d.name),'srcDoc',0,'updateSource()')}</label><pre id=fulltext>${esc(ds[0]?.text)}</pre><label>根拠の原文（本文から選択するか貼り付け）<input id=citation></label>${btn('本文の選択範囲を引用','pickQuote()','link')}`
}
function updateSource(){let d=quoteTargets(c.rows[selected].rule,c.docs)[+$('srcDoc').value];$('fulltext').textContent=d.text;$('citation').value=''}
function pickQuote(){let text=window.getSelection().toString().trim();if(text&&$('fulltext').textContent.includes(text))$('citation').value=text;else toast('上の本文を選択してください')}
function checkQuote(r){
 let h=r.human
 if(!h||!['適合','不備'].includes(h.value)||r.auto.evidence.length&&r.auto.status!=='根拠不足')return true
 return !!h.note&&!!h.citation?.quote?.trim()&&quoteTargets(r.rule,c.docs).some(d=>d.name===h.citation.name&&d.text.includes(h.citation.quote))
}
function settingPanel(){
 const src=displayRules(c),a=requiredFiles(src),list=c.docs.map(d=>d.name)
 let html=''
 if(a.length&&list.length&&!c.lock){
 let missing=a.filter(n=>!list.includes(n))
 if(missing.length)html+=`<div class=notice><b>資料名が基準と異なる場合</b><p>受領した資料を指定の役割に割り当てます。</p>${missing.map((n,i)=>`<label>${esc(n)}${selectFrom(['未割当',...list],'alias'+i)}</label>`).join('')}${btn('資料名を対応づける','bindFiles()')}</div>`
 }
 if(isTable({rules:src})&&!c.lock)html+=`<div class=box><h3>台帳の対応</h3><small>主台帳のデータ行ごとに検査します。照合先だけの行は対象外です。</small>${tableFields(c,c.docs)}</div>`
 return (c.lock?'':flagFields(c))+html
}
function bindFiles(){
 let list=c.docs.map(d=>d.name),ms=requiredFiles(displayRules(c)).filter(n=>!list.includes(n)),next=clone(c.docs),changed=[]
 for(let [i,n] of ms.entries()){
 let j=+$('alias'+i).value-1
 if(j<0)continue
 let d=next[j]
 if(d.name!==list[j]||requiredFiles(displayRules(c)).includes(d.name))return error('同じ資料を複数の名前には割り当てられません')
 d.original=d.original||d.name;changed.push(d.name+' → '+n);d.name=n
 }
 if(!changed.length)return toast('資料を選択してください')
 c.docs=next;c.dirty=true;log(c,'対応付け '+changed.join('、'));save();show(1)
}
function tableFields(t,docs){
 let cfg=t.config||{},all=docs.map(d=>d.name),lookup=displayRules(t).some(r=>r.type==='台帳照合')
 return (lookup?['file','other']:['file']).map((f,i)=>`<div class=group><label>${i?'照合先':'主台帳'}${selectFrom(['選択してください',...all],f,1+all.indexOf(cfg[f]),'tableChange()')}</label><label>行を識別するキー列<div id="${f}SelectBox"></div></label></div>`).join('')
}
function tableChange(initialize=false){
 let inTest=$('dlg').open,items=inTest?docs:c.docs,t=inTest?draft:c
 for(let [f,k] of [['file','key'],['other','otherKey']])if($(f)){
 let d=items[+$(f).value-1]
 try{let list=d?tableColumns(d.text):[]
 $(f+'SelectBox').innerHTML=selectFrom(['選択してください',...list],k,1+list.indexOf(t.config?.[k]),'rememberConfig()')
 }catch(e){$(f+'SelectBox').innerHTML=esc(e.message)}
 }
 if(!initialize)rememberConfig()
}
function rememberConfig(){
 let inTest=$('dlg').open,t=inTest?draft:c,items=inTest?docs:c.docs
 let config={}
 for(let [f,k] of [['file','key'],['other','otherKey']])if($(f)){
 config[f]=items[+$(f).value-1]?.name||'';config[k]=$(k)?.selectedIndex?$(k).selectedOptions[0].textContent:''
 }
 if(!eq(t.config,config)){t.config=config;if(inTest)keepDraft();if(!inTest){t.dirty=true;save();show(1)}}
}


function marked(d,e){
 if(!e.line)return esc(d.text).replace(esc(e.quote),()=>'<mark>'+esc(e.quote)+'</mark>')
 return d.text.split(/\r\n?|\n/).map((s,i)=>i+1===e.line?'<mark>'+esc(s)+'</mark>':esc(s)).join('\n')
}
let activeFile,rawRows=[],sourceTab='',mapped=[],searchRule='',onlyManual=false
function editor(i=-1){
 if(db.ts[i]?.locked)return error('受領記録の基準は編集できません')
 topNav(2);c=null;delete db.open
 editing=i;docs=[];draft=clone(db.ts[i]||{name:'',v:0,id:db.ts.length,rules:[]});draft.token='draft'+Date.now();searchRule='';onlyManual=false
 $('main').innerHTML=`<div class=hero><div><h1>${i<0?'チェック基準を作成':'チェック基準を編集'}</h1><p>資料に合わせて調整し、保存前に判定結果を試せます。</p></div><div class=row>${btn('テスト実行','testRules()')+btn('v'+(draft.v+1)+' を保存','publish()','primary',6)}</div></div>
 <div class=studio><section class=panel><div class=pad>${input('work','業務名',draft.name)}
 <div class=row><h2 id=count></h2>${btn('表を取り込む','importRules()','push')+btn('台帳の列から作成','wizard()')+btn('項目を追加','ruleForm()','action',4)}</div>
 <div class=line><input id=ruleQ type=search style="width:55%" placeholder="番号・項目名・方法を検索" oninput="searchRule=this.value;drawRules()">${btn('手動のみ','onlyManual=!onlyManual;drawRules()','mini')}<small id=found></small></div></div>
 <div class=scroll id=rules></div></section><aside id=preferences></aside></div>`
 drawRules()
}
function drawRules(){
 $('work').onchange=keepDraft;keepDraft()
 const list=draft.rules
 $('count').textContent='確認項目　'+list.length+' 件'
 let n=0
 $('rules').innerHTML=list.length?`<table class=wide><thead><tr><th>ID</th><th>確認項目・条件</th><th>方法</th><th></th></tr></thead><tbody id=ruleBody>${list.map((r,i)=>{
 if(onlyManual&&r.type!=='手動'||!(r.id+r.label+r.type+r.a+r.b).includes(searchRule))return ''
 n++
 return `<tr><td>${esc(r.id)}${r.important?'<small class=err>重要</small>':''}</td><td class=label><b>${esc(r.label)}</b><small>${esc([r.a,r.b,r.when?'適用時：'+r.when:''].filter(Boolean).join(' ／ '))}</small>${r.source?'<small>元表 '+r.source+' 行目</small>':''}</td><td><span class="badge ${r.type==='手動'?'unresolved':''}">${esc(r.type)}</span></td><td><div class=btnrow>${btn('編集','ruleForm('+i+')','mini')+btn('削除','dropRule('+i+')','link')}</div></td></tr>`
 }).join('')}</tbody></table>`:'<div class=pad><div class=paperclip>チェックリストの Excel・CSV または文章を取り込んでください。1項目ずつ追加することもできます。</div></div>'
 $('found').textContent=(onlyManual?'手動 ':'')+n+' 件'
 $('preferences').innerHTML=`<div class="panel pad"><h3>完了条件</h3><select class=wide onchange="draft.report=!!this.selectedIndex;drawRules()">${options(['不備をすべて解消','不備を指摘事項として報告'],draft.report?'不備を指摘事項として報告':'不備をすべて解消')}</select><p class=muted style="margin-top:8px">${draft.report?'判断理由を添えて不備を残せます。監査や検査報告に適しています。':'不備が残っている間は確定できません。申請や精算に適しています。'}</p><hr><h3>判定方法の内訳</h3>${methods(draft).map(m=>`<div class=line style="padding:3px 0"><span>${m}</span><b class=push>${list.filter(r=>r.type===m).length}</b></div>`).join('')}
 ${list.some(r=>r.type==='手動')?'<div class=notice>手動は全文と根拠の引用を見て担当者が判断します。</div>':''}
 <hr><h3>必要な資料</h3><small>${esc(requiredFiles(list).join('、')||'実行時に選択')}</small>${isTable(draft)?'<p>台帳のキー列はテスト時または案件で指定します。</p>':''}
 ${draft.origin?'<div class=notice>'+esc(draft.origin)+'</div>':''}
 ${btn(list.length?'この基準を Excel 保存':'Excel 雛形','template()','wide',7)}</div>`
}
function guide(){
 let info=['A は項目名。値が空なら不備。','A は拡張子を含むファイル名。','A は項目名、B は日付・メール・電話・郵便番号・数値。','A と B は比較する項目。例　発注.txt#金額 と 請求.txt#金額','A は項目名。B 以下なら適合。','A は項目名。B 以上なら適合。','A は提出日等。B の日付以前なら適合（YYYY-MM-DD）。','A は総額欄、B は本体+税額のように指定。','A は文字列、B は書類名（任意）。意味の審査には条項を選択。','A は候補語（例　秘密|守秘）、B は任意の書類名。人が判断。','A は資料名（任意）。B に確認観点を記入。原文を引用して判断。','A は必須列名。例　@宛名','A は数値列、B は上限。例　@請求額 と 100000','A は列名、B は日付・メール・電話・郵便番号・数値。','A は重複を調べる列。例　@請求番号','A は金額列、B は @数量×@単価 の形式。','A は主台帳の列、B は照合先の列。行キーは実行時に指定。']
 $('hint').textContent=info[$('type').selectedIndex]+($('type').selectedIndex<10?'　書類を限定する項目は「資料名#項目名」。':'')
}
function applyRule(i,id){
 let r={id,label:val('label'),type:val('type'),a:val('a'),b:val('b'),important:!!$('important').selectedIndex}
 if(!r.label||!completeRule(r))return error('項目名・対象・比較条件を確認してください')
 if(val('ruleWhen'))r.when=val('ruleWhen');if(i>=0&&draft.rules[i].source)r.source=draft.rules[i].source
 draft.rules[i<0?draft.rules.length:i]=r;closeBox();drawRules()
}
function completeRule(r){
 return types.includes(r.type)&&(r.type==='手動'||r.a&&(!['形式','照合','上限','下限','期限','合計','列上限','列形式','列計算','台帳照合'].includes(r.type)||r.b))
}
function template(){
 let rs=draft.rules.length?draft.rules:samples()[0].rules
 download('チェック基準.xlsx',book([['ID','確認項目','方法','対象','条件','重要度','適用条件'],...rs.map(r=>[r.id,r.label,r.type,r.a,r.b,r.important?'重要':'通常',r.when||''])]))
}
function publish(){
 let name=val('work')
 if(!name||!draft.rules.length)return error('業務名と項目が必要です')
 if(db.drafts)delete db.drafts[draft.token];let t=clone(draft);delete t.token;delete t.answers;t.name=name;t.v++;if(editing<0)t.id=db.ts.length;db.ts[t.id]=t;save();home(1)
 modal('基準を保存しました','<p>既存案件は旧版のままです。案件画面から新版へ更新できます。</p>'+btn('この基準で案件を作成','createCase('+t.id+')','primary'))
}
function testRules(){
 if(!draft.rules.length)return error('項目を追加してください')
 modal('テスト実行',`<p>テスト用資料だけを使用します。判定や書類は案件に保存されません。</p><label>資料を選択（複数可）<input id=testfile multiple type=file onchange="readTrial(this)"></label><label>または既存案件から選択${selectFrom(['選択してください',...db.cs.map(o=>o.title)],'source',0,'useTest()')}</label><div id=testcfg></div>${btn('試す','tryRules()','primary')}<div id=trial></div>`)
 trialFields()
}
function useTest(){docs=clone(db.cs[+$('source').value-1]?.docs||[]);$('testfile').value='';trialFields()}
async function readTrial(el){
 try{docs=await Promise.all([...el.files].map(async f=>({name:f.name,text:await readDoc(f)})));$('source').selectedIndex=0;trialFields()}catch(e){error(e.message)}
}
function trialFields(){
 $('trial').innerHTML='';$('err').textContent=''
 $('testcfg').innerHTML='<p>'+esc(docs.map(d=>d.name).join('、')||'資料なし')+'</p>'+flagFields(draft,true)+(isTable(draft)?tableFields(draft,docs):'')
 if(isTable(draft))tableChange(true)
}
function tryRules(){
 try{
 if(!docs.length)return error('テスト資料を選択してください')
 if(isTable(draft))rememberConfig()
 let results=buildRules(draft,docs).map(r=>({r,a:compute(r,docs)}))
 $('err').textContent=''
 $('trial').innerHTML=`<div class=notice>${results.length} 項目中　適合 ${results.filter(x=>x.a.status==='適合').length} 件</div>`+results.map(({r,a})=>`<div class=box>${pill(a.status)}　${esc(r.label)}<small>${esc(a.reason)}</small></div>`).join('')
 }catch(e){$('trial').innerHTML='';error(e.message)}
}
function importRules(){
 modal('チェックリストを取り込む',`<p>Excel・CSV の列名や順序はそのまま使えます。文章は1行を1項目として読み込みます。</p><label class=paperclip>Excel / CSV / TSV<input type=file id=criteria accept=".xlsx,.csv,.tsv" onchange="readChecklist(this)"></label><label>または項目を貼り付け<textarea id=plain placeholder="住所は記入されているか&#10;総額が100000以下&#10;例外を認める根拠があるか"></textarea></label>${btn('貼り付けた内容を確認','pasteRules()','primary')}`)
}
function pasteRules(){
 let s=val('plain');if(!s)return error('項目を貼り付けてください')
 let a=s.split(/\r?\n/).map(r=>r.split('\t'))
 if(!s.includes('\t'))a.unshift(['確認項目'])
 activeFile=null;sourceTab='貼り付け';rawRows=a;mappingDialog()
}
async function readChecklist(b){
 let f=b.files[0];if(!f)return
 try{
 if(f.size>5000000)throw Error('5MB以内の表を選択してください')
 let binary=/\.xlsx$/i.test(f.name)
 activeFile=XLSX.read(binary?await f.arrayBuffer():await f.text(),{type:binary?'array':'string',raw:true})
 if(!b.isConnected||!$('dlg').open)return
 loadSheet(0)
 }catch(e){error(e.message)}
}
function loadSheet(i){
 sourceTab=activeFile.SheetNames[i]
 rawRows=XLSX.utils.sheet_to_json(activeFile.Sheets[sourceTab],{header:1,raw:false,defval:'',blankrows:true,range:0})
 mappingDialog(i)
}
const mapLabels=['管理番号','確認項目（必須）','判定方法','対象 A','条件 B','重要度','適用条件']
const synonyms=[/^(id|no\.?|番号|項番|チェックid|管理番号|確認番号|項目番号|連番|項目id)$/i,/^(label|確認項目|項目名|確認事項|チェックリスト|チェック項目|設問|項目|内容|点検内容|確認内容|チェック内容|質問|点検項目|検査項目)$/i,/^(type|判定方法|方式|チェック方法|検査区分|方法|判定種別|判定タイプ|種類)$/i,/^(a|対象|対象a|対象欄|対象項目|対象列|参照項目|対象資料)$/i,/^(b|条件|条件b|比較対象|比較値|条件式|判定条件|基準値|基準)$/i,/^(important|重要|重要度|優先度|リスク)$/i,/^(when|適用条件|該当条件)$/i]
function mappingDialog(index=0){
 if(!rawRows.length){rawRows=[[]]}
 let scores=rawRows.slice(0,80).map(row=>row.reduce((s,v)=>s+synonyms.filter(rx=>rx.test(String(v).trim())).length,0)),indexH=scores.indexOf(Math.max(...scores))
 modal('元表と項目の対応を確認',`<div class=group>${activeFile?'<label>シート'+selectFrom(activeFile.SheetNames,'whichSheet',index,'loadSheet(+this.value)')+'</label>':''}<label>見出しの行（先頭は1）<input type=number min=1 max="${rawRows.length}" id=headerRow value="${indexH+1}" onchange="columnsUI()"></label></div><div id=columns class=group></div><div id=mapPreview></div><hr><div class=row>${btn('選び直す','importRules()')+btn('この対応で取り込む','acceptMapping()','primary push')}</div>`)
 $('dlg').style.width='840px';columnsUI()
}
function columnsUI(){
 let i=+$('headerRow').value-1,head=rawRows[i]
 if(!head){$('columns').innerHTML='';$('mapPreview').innerHTML='';mapped=[];return error('見出し行を確認してください')}
 let list=['指定なし',...head.map((v,j)=>XLSX.utils.encode_col(j)+'　'+(v||'（空欄）'))]
 $('columns').innerHTML=mapLabels.map((l,k)=>'<label>'+l+selectFrom(list,'m'+k,1+head.findIndex(v=>synonyms[k].test(String(v).trim())),'readMapping()')+'</label>').join('')
 readMapping()
}
function infer(label){
 let v=label.replace(/[。？?]$/,'').trim(),m=v.match(/^(.+?)(?:が|は|を)?(?:必須|が必須|記入されているか|の記入)$/)
 if(m)return ['必須',m[1],'']
 m=v.match(/^(.+?)(?:が|は)?\s*([0-9]+(?:\.[0-9]+)?)\s*(以下|以上)$/)
 if(m)return [m[3]==='以下'?'上限':'下限',m[1].trim(),m[2]]
 return ['手動','',label]
}
function readMapping(){
 let start=+$('headerRow').value,ids=new Set(),m=mapLabels.map((_,i)=>+$('m'+i).value-1),chosen=m.filter(k=>k>=0)
 $('err').textContent='';mapped=[];$('mapPreview').innerHTML=''
 if(m[1]<0)return error('確認項目の列を選択してください。見出しがない場合は文章で貼り付けてください')
 if(new Set(chosen).size!==chosen.length)return error('異なる列を選択してください')
 let skipped=0,result=[],proposals=0
 for(let i=start;i<rawRows.length;i++){
 let row=rawRows[i]
 if(!row.some(v=>String(v).trim())){skipped++;continue}
 let [id,label,type,a,b,imp,when]=m.map(j=>String(row[j]??'').trim())
 if(m[0]<0)id=String(i-start+1).padStart(3,'0')
 if(!id||ids.has(id)||!label)return error((i+1)+'行目の番号重複・番号空欄・項目空欄を確認してください。元の基準は変更していません')
 ids.add(id)
 let original=type
 if(!type&&!a&&!b){[type,a,b]=infer(label);if(type!=='手動')proposals++}
 if(!completeRule({type,a,b})){b=[original,a,b].filter(Boolean).join(' ／ ')||label;type='手動';a=''}
 let important=imp!==''&&!/^(通常|低|一般|中|0|false|いいえ|なし|任意)$/i.test(imp)
 result.push({id,label,type,a,b,important,source:i+1,...(when?{when}:{})})
 }
 if(!result.length)return error('対象行がありません')
 mapped=result
 $('mapPreview').innerHTML=`<div class=notice>${mapped.length} 項目　／　手動 ${mapped.filter(r=>r.type==='手動').length}　／　文章からの推定 ${proposals}　／　空行 ${skipped}<br>未対応の方式は手動に変換します。推定した方法と対象を保存前に確認してください。指定外の列は取り込みません。</div><div class=scroll><table><tr><th>行</th><th>ID</th><th>確認項目</th><th>方法</th><th>対象・条件</th></tr>${mapped.map(r=>`<tr><td>${r.source}</td><td>${esc(r.id)}</td><td>${esc(r.label)}</td><td>${r.type}</td><td>${esc(r.a+' '+r.b)}</td></tr>`).join('')}</table></div>`
}
function acceptMapping(){
 if($('columns').children.length)readMapping();if(!mapped.length)return error('対応を確認してください')
 if(draft.rules.length&&!confirm('編集中のチェック項目を置き換えますか？'))return
 draft.rules=mapped;draft.origin=sourceTab+' ／ 見出し '+$('headerRow').value+' 行目';delete draft.config
 if(!val('work'))$('work').value=sourceTab==='貼り付け'?'新規チェック':sourceTab
 searchRule='';$('ruleQ').value='';onlyManual=false;closeBox();drawRules()
}



function caseFlags(t){
 return unique(displayRules(t).map(r=>r.when).filter(Boolean))
}
function flagFields(t,inTest=false){
 let flags=caseFlags(t)
 if(!flags.length)return ''
 return `<div class=box><h3>適用条件</h3><p class=muted>該当しない基準も対象外として記録します。</p>${flags.map((k,i)=>`<label>${esc(k)}${selectFrom(['選択してください','該当する','該当しない'],'condition'+i,t.answers?.[k]||0,'setCondition('+i+','+inTest+')')}</label>`).join('')}</div>`
}
function setCondition(i,inTest){
 let t=inTest?draft:c,key=caseFlags(t)[i],a=+$('condition'+i).value
 t.answers={...t.answers,[key]:a}
 if(!inTest){t.dirty=true;log(c,'適用条件　'+key+'　'+$('condition'+i).selectedOptions[0].textContent);save();show(1)}
}
function tableReview(){
 let showAll=$('entire')?.checked||false
 let lines=new Map(),rules=displayRules(c).filter(r=>rowMethods.includes(r.type))
 c.rows.forEach((r,i)=>{
 if(!r.rule.templateId)return
 let n=r.rule.cellResult.evidence[0].line
 if(!lines.has(n))lines.set(n,{key:r.rule.rowKey,items:new Map()})
 lines.get(n).items.set(r.rule.templateId,{r,i})
 })
 let visible=Array.from(lines.entries()).filter(([,l])=>showAll||[...l.items.values()].some(({r})=>pending(r)||final(r)==='不備'))
 $('body').innerHTML=`<div class=panel><div class=pad><div class=row><h2>台帳の検査結果</h2><small>${visible.length} / ${lines.size} 行　·　${rules.length} 基準</small><label class=push style="margin-bottom:0"><input style="display:inline-block;vertical-align:middle;margin:0" type=checkbox id=entire ${showAll?'checked':''} onchange="tableReview()"> 全行を表示</label></div>
 <small>主台帳　${esc(c.config.file)}　／　キー　${esc(c.config.key)}　　判定を選ぶと該当行の根拠を確認できます。</small></div>
 <div class="scroll ledger"><table class=wide><thead><tr><th>行 / キー</th>${rules.map(r=>'<th>'+esc(r.label)+'</th>').join('')}</tr></thead><tbody>
 ${visible.map(([n,l])=>`<tr><th>${n}　${esc(l.key||'空欄')}</th>${rules.map(r=>{
 let cell=l.items.get(r.id)
 if(!cell)return '<td>—</td>'
 return `<td><button class=mini onclick="filter=1;q='';selected=${cell.i};show(0)">${pill(final(cell.r))}${cell.r.human?'済':''}</button></td>`
 }).join('')}</tr>`).join('')}</tbody></table>${visible.length?'':'<p class=pad>未判断・不備の行はありません。</p>'}</div></div>`
}
function cellProof(r,e,d){
 if(!r.rule.templateId||!e.line)return ''
 let heads=tableColumns(d.text),values=splitRow(e.quote,d.text.split('\n')[0].includes('\t')?'\t':',',e.line)
 return `<div class="scroll"><table>${heads.map((v,i)=>`<tr><td>${esc(v)}</td><td>${esc(values[i]||'（空欄）')}</td></tr>`).join('')}</table></div>`
}


function keepDraft(){
 if(!$('work'))return
 draft.name=$('work').value
 if(!draft.rules.length&&!draft.name.trim())return
 if(editing>=0){let copy=clone(draft);delete copy.token;if(eq(copy,db.ts[editing]))return}
 db.drafts??={}
 db.drafts[draft.token]={model:clone(draft),at:now(),editing};save()
}
function pendingDrafts(){
 let list=Object.values(db.drafts||{})
 if(!list.length)return ''
 return `<details class=notice open><summary>作成途中の基準　${list.length} 件</summary>${list.map(({model,at},i)=>`<div class=line style="flex-wrap:wrap;margin:8px 0"><b>${esc(model.name||'名称未設定')}</b><small>${model.rules.length} 項目　${at}</small>${btn('編集を続ける','resumeDraft('+i+')','push mini')+btn('破棄','forgetDraft('+i+')','mini')}</div>`).join('')}</details>`
}
function resumeDraft(i){
 let {model,editing:id}=Object.values(db.drafts)[i]
 if(id>=0&&db.ts[id]?.v!==model.v){id=-1;toast('保存版の更新があるため、新しい基準として再開します')}
 editor(id);draft=clone(model);if(id<0){draft.id=db.ts.length;draft.v=0}
 $('work').value=draft.name;drawRules()
}
function forgetDraft(i){if(confirm('この下書きを破棄しますか？')){delete db.drafts[Object.keys(db.drafts)[i]];hub()}}


function wizard(){
 modal('台帳の列から基準を作る',`<p>先頭行に見出しがある表を選んでください。テスト用に読み込み、設定だけを保存します。</p><label>主台帳（Excel 先頭シート・CSV・TSV）<input type=file id=mainLedger accept=".xlsx,.csv,.tsv"></label><label>照合先（任意）<input type=file id=otherLedger accept=".xlsx,.csv,.tsv"></label>${btn('列を読み込む','inspectLedgers(this)','primary')}<div id=setupColumns></div>`)
}
let wd=[],headers=[]
async function inspectLedgers(b){
 $('err').textContent='';$('setupColumns').innerHTML=''
 if(!$('mainLedger').files[0])return error('主台帳を選択してください')
 b.disabled=true
 try{
 let files=[$('mainLedger').files[0],$('otherLedger').files[0]].filter(Boolean)
 if(files.length>1&&files[0].name===files[1].name)throw Error('ファイル名を区別してください')
 wd=await Promise.all(files.map(async f=>({name:f.name,text:await readDoc(f)})))
 if(!b.isConnected)return
 headers=wd.map(d=>tableColumns(d.text))
 $('setupColumns').innerHTML=`<hr><div class=group>${headers.map((h,i)=>'<label>'+esc(wd[i].name)+' のキー列'+selectFrom(h,'wk'+i)+'</label>').join('')}</div><label>確認方法${selectFrom(rowMethods.slice(0,wd.length===1?5:6),'wtype',0,'wizardInputs()')}</label><div id=wfields></div><div id=wadded></div><div class=row>${btn('基準に追加','wizardAdd()','primary',4)+btn('完了','closeBox()')}</div>`
 wizardInputs()
 }catch(e){error(e.message)}finally{b.disabled=false}
}
function wizardInputs(){
 let type=rowMethods[+$('wtype').value],h=headers[0]
 $('wfields').innerHTML='<label>検査する列'+selectFrom(h,'wc')+'</label>'+({
 '列上限':input('limit','上限値'),
 '列形式':'<label>必要な形式'+selectFrom(['日付','数値','電話','郵便番号','メール'],'fmt')+'</label>',
 '列計算':'<div class=group><label>掛ける列 1'+selectFrom(h,'factor1')+'</label><label>掛ける列 2'+selectFrom(h,'factor2')+'</label></div>',
 '台帳照合':'<label>比較する相手の列'+(headers[1]?selectFrom(headers[1],'target'):'')+'</label>'
 }[type]||'')+input('wlabel','項目名（空欄の場合は自動作成）')
}
function wizardAdd(){
 let type=rowMethods[+$('wtype').value],h=headers[0],k=h[+$('wc').value]
 const option=id=>$(id).selectedOptions[0].textContent
 let b=''
 if(type==='列形式')b=option('fmt')
 if(type==='列上限')b=val('limit')
 if(type==='台帳照合')b='@'+option('target')
 if(type==='列計算')b='@'+option('factor1')+'×@'+option('factor2')
 let n=1
 while(draft.rules.some(r=>r.id==='T'+n))n++
 let rule={id:'T'+n,type,a:'@'+k,b,label:val('wlabel')||k+' の'+type,important:false}
 let cfg={file:wd[0].name,key:option('wk0')}
 if(wd.length>1)Object.assign(cfg,{other:wd[1].name,otherKey:option('wk1')})
 try{
 if(draft.rules.some(r=>r.type===type&&r.a===rule.a&&r.b===b))throw Error('同じ基準が登録済みです')
 let results=expandTable([...draft.rules,rule],wd,cfg).filter(r=>r.templateId===rule.id)
 draft.rules.push(rule);draft.config=cfg;docs=clone(wd)
 if(!val('work'))$('work').value=cfg.file.replace(/\.[^.]+$/,'')+' の検査'
 $('wadded').innerHTML=`<div class=notice>${esc(rule.label)} を追加　${results.length} 行中、適合 ${results.filter(r=>r.cellResult.status==='適合').length} 行</div>`
 $('err').textContent='';$('wlabel').value='';drawRules()
 }catch(e){error(e.message)}
}


if(db.open!=null&&db.cs[db.open])openCase(db.open);else if(db.inFlow)lobby();else hub()
