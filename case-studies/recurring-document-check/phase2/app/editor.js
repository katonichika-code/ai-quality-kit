let sampleDocs=[],qualityIndex=0,baseBook,candidate,trialHistory
async function library(){
 await refresh();topbar(1)
 $('main').innerHTML='<section class="wide"><div class="row wrap"><h1>チェック基準</h1>'+btn('基準を作成','editBook(-1)','primary push','plus')+'</div><div class="panel">'+table(['業務名','版','確認項目','完了条件','操作'],books.map((b,i)=>['<b>'+esc(b.name)+'</b>','v'+b.v,b.rules.length,b.report?'指摘を報告':'不備を解消',btn('編集・テスト','editBook('+i+')','link')+' '+btn('案件を作成','createCase('+i+')')]))+'</div></section>'
}
function editBook(i){
 draft=i<0?{id:uid(),v:0,name:'',rules:[],past:[]}:copy(books[i])
 sampleDocs=copy(cases.find(k=>k.book.id===draft.id)?.docs||draft.past?.[0]?.docs||[])
 editing=true;drawEditor()
}
function drawEditor(){
 topbar(1)
 $('main').innerHTML='<section class="wide"><div class="row wrap">'+btn('基準一覧','leaveEditor()','link')+'<h1>基準を'+(draft.v?'編集':'作成')+'</h1>'+pill('未保存')+btn('テスト実行','trial()','push')+btn('品質を比較','compareDraft()')+btn('v'+(draft.v+1)+' を保存','publish()','primary')+'</div><div class="panel pad"><div class="row wrap"><label class="stretch">業務名<input id="work" value="'+esc(draft.name)+'" placeholder="例　発注書と納品書の照合" oninput="draft.name=this.value"></label><label>完了条件<select onchange="draft.report=this.selectedIndex===1">'+opt(['不備をすべて解消','不備を指摘として報告'],draft.report?'不備を指摘として報告':'不備をすべて解消')+'</select></label></div><hr><div class="row wrap"><h2>'+draft.rules.length+' 項目</h2>'+btn('表を取り込む','importDialog()','push','grid')+btn('文章から提案','natural()','','book')+btn('書類から選ぶ','fromDocument()','','file')+btn('項目を追加','addRule()','primary','plus')+'</div><p class="meta">照合は「書類名#欄名」を左右に指定。条項は検索語と書類名を入力し、人が判断します。照合の「対象識別欄」と単位を指定すると、対象者等と比較欄に範囲を絞ります。重要項目は適合でも確認します。</p><div class="scroll" style="max-height:55vh">'+(draft.rules.length?table([...gridHeaders,''],draft.rules.map((r,i)=>['id','label','type','a','b','unit','important','when','identity'].map((k,j)=>{
 let change='draft.rules['+i+'].'+k+'='+(j===6?'this.selectedIndex===1':'this.value')
 return [2,6].includes(j)?'<select aria-label="'+gridHeaders[j]+'" onchange="'+change+'">'+(j===2?opt(methods,r.type):opt(['通常','重要'],r.important?'重要':'通常'))+'</select>':'<input class="'+([1,3,4].includes(j)?'long':'')+'" aria-label="'+gridHeaders[j]+'" value="'+esc(r[k])+'" oninput="'+change+'">'
 }).concat(btn('削除','removeRule('+i+')','flat'))),'compact'):'<p class="hint">既存のチェックリスト、規程の文章、見本書類のいずれかから始めます。</p>')+'</div>'+btn('基準をExcelで保存','downloadRules()','link','download')+'</div></section>'
}
function leaveEditor(){if(confirm('未保存の変更を破棄しますか？')){editing=false;return library()}}
function downloadRules(){exportFile('チェック基準.xlsx',excel([gridHeaders,...draft.rules.map(gridRow)]))}
function nextId(){let i=draft.rules.length+1;while(draft.rules.some(x=>x.id==='N'+i))i++;return 'N'+i}
function addRule(){draft.rules.push(makeRule(nextId(),'','必須',''));drawEditor();let el=document.querySelector('.compact tbody tr:last-child input');el?.scrollIntoView()}
function removeRule(i){if(confirm('編集中の項目を削除しますか？')){draft.rules.splice(i,1);drawEditor()}}
function importDialog(){modal('チェックリストを取り込む','<p>'+gridHeaders.join(' ／ ')+'</p><label>Excel・CSV・TSV<input id="gridFile" type="file" accept=".xlsx,.csv,.tsv" onchange="act(readSheets)"></label><div id="sheetList"></div><label>または表を貼り付け<textarea id="pasted" rows="5" placeholder="ID　項目　方法　対象　条件"></textarea></label><p>未対応の判定方法は専門判断にします。現在の編集表を置き換えます。</p>'+btn('編集表に読み込む','applyGrid()','primary'))}
let gridBook
async function readSheets(){gridBook=workbook(await $('gridFile').files[0].arrayBuffer());$('sheetList').innerHTML='<label>読み込むシート（全 '+gridBook.SheetNames.length+' 枚のうち1枚）<select id="gridSheet">'+opt(gridBook.SheetNames)+'</select></label>'}
async function applyGrid(){
 let g=value('pasted')?value('pasted').split(/\r?\n/).map(l=>l.split('\t')):$('gridSheet')?sheetGrid(gridBook,value('gridSheet')):[]
 if(!g.length)throw Error('表を指定してください')
 let rs=parseGrid(g);validate(rs);draft.rules=rs;closeDlg();drawEditor();toast(rs.length+' 件を読み込みました。専門判断 '+rs.filter(x=>x.type==='専門判断').length+' 件')
}
function natural(){modal('文章から確認項目を提案','<p>1行1項目。明確な照合と上下限を抽出します。その他は専門判断として残します。</p><textarea rows="5" id="sentence" placeholder="稟議書に記載された融資額が申込書の希望額と一致すること"></textarea><div class="buttons">'+btn('ルールで候補を作成','suggest()','primary')+(connected?btn('外部AIに相談','aiRule()'):'')+'</div><div id="recommend"></div>')}
async function aiRule(){if(!value('sentence'))throw Error('文章を入力してください');if(!confirm('入力した文章を外部AIに送信しますか？ 合成資料専用です。'))return
 let a=await bridge('ai',{purpose:'rule',text:value('sentence')});$('recommend').innerHTML='<p>'+esc(a.model)+'（参考）</p><pre>'+esc(a.suggestion)+'</pre>'}
function suggest(){let lines=value('sentence').split('\n').filter(s=>s.trim());if(!lines.length)throw Error('文章を入力してください');for(let line of lines)draft.rules.push(propose(line,nextId()));closeDlg();drawEditor();toast('仮の条件と単位を確認し、テストしてください')}
function fromDocument(){modal('見本書類から欄を選ぶ','<label>見本の書類名<input id="docName" value="申込書"></label><label>本文<textarea id="example" rows="5" placeholder="希望額：3000000"></textarea></label>'+btn('欄を抽出','fields()','primary')+'<div id="fields"></div>')}
function fields(){
 let d=documentOf(value('docName'),value('example'))
 if(!d.name||!d.text)throw Error('書類名と本文を入力してください')
 sampleDocs=sampleDocs.filter(x=>x.name!==d.name).concat(d)
 $('fields').innerHTML='<p>必須欄として追加する項目を選んでください。</p>'+d.text.split('\n').filter(x=>/[:：]/.test(x)).map(x=>'<div><input type="checkbox" class="pick" value="'+esc(x.split(/[:：]/)[0])+'"> '+esc(x)+'</div>').join('')+btn('選択した欄を追加','fieldsDone()')
}
function fieldsDone(){for(let el of document.querySelectorAll('.pick:checked'))draft.rules.push(makeRule(nextId(),el.value+' の記載','必須',sampleDocs.at(-1).name+'#'+el.value));closeDlg();drawEditor()}
function trial(){
 validate(draft.rules)
 modal('見本でテスト','<p>使用中の見本　'+esc(sampleDocs.map(d=>d.name).join('、')||'なし')+'</p><label>別の書類で試す（複数可）<input type="file" multiple id="testDocs"></label>'+btn('試す','testDraft()','primary')+'<div id="trialResult"></div>')
}
async function testDraft(){if($('testDocs').files.length)sampleDocs=await Promise.all([...$('testDocs').files].map(ingestFile))
 let t=caseOf('試行',draft,sampleDocs);run(t);$('trialResult').innerHTML=table(['項目','結果','理由'],t.rows.map(x=>[esc(x.id),pill(x.auto.status),esc(x.auto.reason)]))}
async function publish(){
 if(!draft.name.trim())throw Error('業務名が必要です')
 validate(draft.rules)
 let b=copy(draft),prev=books.find(x=>x.id===b.id)
 if(prev){let {versions,past,...old}=prev;b.versions=[...(versions||[]),old]
 if(b.past?.length){let list=assess(prev,b,b.past);if(list.some(z=>z.change==='悪化'||z.after==='項目なし'||z.b==='誤適合'))throw Error('過去案件で悪化・項目消失または誤適合があります。品質比較で確認してください。')}}
 b.v++;await put('book',b);editing=false;closeDlg();await library();toast('v'+b.v+' を保存しました。既存案件の基準は維持されます。')
}
function compareDraft(){validate(draft.rules);let i=books.findIndex(b=>b.id===draft.id);if(i<0)throw Error('比較元になる初版を保存してください');quality(i,draft)}
function quality(i=books.findIndex(x=>x.id==='limit'),newDraft){
 topbar(2);qualityIndex=Math.max(i,0);baseBook=books[qualityIndex];candidate=copy(newDraft||baseBook);trialHistory=copy(candidate.past||[])
 if(!newDraft&&baseBook.id==='limit'&&baseBook.v===1)candidate.rules[0].b='110'
 drawQuality()
}
function drawQuality(){
 let rs=assess(baseBook,candidate,trialHistory),bad=rs.filter(x=>x.change==='悪化').length,good=rs.filter(x=>x.change==='改善').length
 $('main').innerHTML='<section class="wide"><div class="row wrap"><h1>品質比較</h1><select onchange="quality(this.selectedIndex)">'+opt(books.map(x=>x.name),baseBook.name)+'</select>'+btn('過去案件を登録','pastForm()','push','plus')+btn('候補を編集','editCandidate()','primary')+'</div><div class="panel pad"><div class="row wrap"><h2>現行 v'+baseBook.v+' と変更案</h2>'+pill('改善 '+good+' 件')+pill('悪化 '+bad+' 件')+'<small>'+trialHistory.length+' 案件 ・ '+rs.length+' 判定</small></div><p>'+esc(candidate.rules.filter((r,i)=>!same(r,baseBook.rules[i])).map(r=>r.id+' '+r.label+' '+(baseBook.rules.find(t=>t.id===r.id)?.b||'新規')+' → '+r.b).slice(0,8).join(' ／ ')||'現在の候補は現行と同じです')+'</p>'+(bad?'<p class="reason red pad">別の案件で悪化しています。適用対象・条件を見直してください。</p>':'')+'<p class="meta">人の判断は裁定済みのものだけを比較します。読取失敗や基準の曖昧さは原本で確認してください。</p><div class="scroll" style="max-height:55vh">'+table(['案件・様式','ID','裁定','現行','変更案','変更後の分類','変化'],rs.map(x=>[btn(x.name,'pastDetail('+trialHistory.findIndex(p=>p.name===x.name)+')','link'),esc(x.id),esc(x.truth),pill(x.before),pill(x.after),pill(x.b),pill(x.change)]))+'</div>'+(rs.length?'':'<p class="hint">過去の資料と裁定結果を登録して比較を始めます。</p>')+'</div></section>'
}
function editCandidate(){draft=copy(candidate);draft.past=trialHistory;sampleDocs=trialHistory[0]?.docs||[];editing=true;drawEditor()}
function pastDetail(i){let p=trialHistory[i];modal(p.name,p.docs.map(d=>'<h3>'+esc(d.name)+'</h3><pre>'+esc(d.text)+'</pre>').join('')+'<pre>'+esc(JSON.stringify(p.truth,null,2))+'</pre>')}
function pastForm(){let cs=cases.filter(k=>k.book.id===baseBook.id)
 modal('過去の資料と判定を登録',input('pastName','案件名・書式')+'<label>登録済み案件の資料<select id="pastCase">'+opt(['新しい資料',...cs.map(k=>k.name)])+'</select></label><label>または書類（複数可）<input type="file" multiple id="pastFiles"></label><label>人の判定（ID、判定をタブかカンマで区切る）<textarea rows="5" id="truth" placeholder="E01,不備"></textarea></label><label>判定の位置づけ<select id="adjudicate">'+opt(['未裁定','裁定済み'])+'</select></label>'+btn('登録・再評価','registerPast()','primary'))}
async function registerPast(){
 let cs=cases.filter(k=>k.book.id===baseBook.id),source=cs[$('pastCase').selectedIndex-1],docs=source?.docs||await Promise.all([...$('pastFiles').files].map(ingestFile)),truth=Object.create(null),name=value('pastName')
 if(!docs.length||!name||trialHistory.some(p=>p.name===name))throw Error('新しい案件名と資料を指定してください')
 for(let line of value('truth').split('\n')){let [id,v]=line.split(/[,\t]/).map(s=>s.trim());if(!id||!['適合','不備','対象外'].includes(v)||id in truth)throw Error('IDと判定を確認してください');truth[id]=value('adjudicate')==='裁定済み'?v:'未裁定（'+v+'）'}
 let next=copy(baseBook);next.past=[...trialHistory,{name,docs,truth,answers:source?.answers||{}}];await put('book',next);baseBook=books[qualityIndex]=next;candidate.rev=next.rev;trialHistory=copy(next.past);closeDlg();drawQuality()
}
