function service(name,rows,flags={}){
 return {name,flags,needs:rows.map(([person,label,opts,when=''],i)=>({id:String(i+1).padStart(3,'0'),person,label,options:opts.split('|'),when}))}
}
function models(){
 const customer='申込者',partner='合算者'
 return [
 service('住宅ローンの事前受付',[
 [customer,'本人の氏名','本人確認票'],[customer,'現住所','住所証明|本人確認票'],[customer,'給与収入','給与明細|年収証明'],[customer,'勤務先','在籍証明|年収証明'],[customer,'物件の売買価格','売買契約書'],[customer,'物件の所在地','物件概要書|売買契約書'],[partner,'本人の氏名','本人確認票','収入合算'],[partner,'給与収入','給与明細|年収証明','収入合算'],[customer,'既存ローンの残高','残高証明','借り換え']
 ],{'収入合算':true,'借り換え':false}),
 service('法人の変更受付',[['届出法人','新しい商号','登記事項証明書'],['届出法人','本店の所在地','所在地届|登記事項証明書'],['届出法人','代表者の変更','代表者届|登記事項証明書','代表交代'],['代理人','手続きの権限','委任状','代理申請']],{'代表交代':true,'代理申請':false}),
 service('仕入先の支払準備',[['仕入先','請求額','請求書'],['仕入先','請求先名','請求書'],['購買部','契約金額','発注書|購買台帳'],['購買部','検収日','検収票|購買台帳'],['仕入先','口座の確認','口座確認票','振込先変更']],{'振込先変更':false}),
 service('設備補助の申請受付',[['申請企業','購入機種','見積書|比較表'],['申請企業','本体価格','見積書|比較表'],['申請企業','比較先と金額','比較表'],['販売会社','使用履歴','使用履歴票','中古品']],{'中古品':true})
 ]
}
function specimen(person,kind,body=''){
 const data={
 '本人確認票':'氏名：青井 そら\n現住所：見本市北町 2-5',
 '年収証明':'勤務先：見本産業株式会社\n給与収入：5,200,000円\n対象期間：2025年度',
 '売買契約書':'物件の所在地：見本市南町 4-7\n売買価格：32,000,000円',
 '給与明細':'給与収入：320,000円（月額）',
 '登記事項証明書':'新しい商号：サンプル物流株式会社\n本店の所在地：見本市東町\n代表者の変更：変更済み',
 '請求書':'請求先名：青葉製造株式会社\n請求額：880,000円',
 '購買台帳':'検収日：2026-10-01\n契約金額：880,000円',
 '比較表':'購入機種：A型\n本体価格：2,000,000円\n比較先と金額：B社 2,500,000円'}
 let text='【合成】 '+kind+'\n対象：'+person+'\n'+(body||data[kind]||'内容：検証用').replace('青井 そら',person==='合算者'?'青井 みどり':'青井 そら')
 return {person,kind,text,name:person+'_'+kind+'.txt',valid:false,state:'候補',v:1}
}
function intake(m,title,docs=[],owner='佐藤'){
 return {...structuredClone(m),title,docs,owner,events:[],batches:[],v:1,created:Date.now()}
}
function seeds(){
 let [a,b,c,d]=models(),sample=specimen,yes=(...v)=>({...sample(...v),state:'採用',valid:true}),one=intake(a,'青井様邸 購入資金',[
 sample('申込者','年収証明'),yes('申込者','本人確認票'),yes('申込者','売買契約書'),yes('合算者','本人確認票')])
 return [one,intake(b,'サンプル物流株式会社',[sample('届出法人','登記事項証明書')],'田中'),intake(c,'青葉製造 設備代金',[yes('仕入先','請求書')]),intake(d,'光洋工房 加工設備',[yes('申請企業','比較表')],'伊藤')]
}
function analyze(x){
 const active=x.needs.filter(n=>!n.when||x.flags[n.when])
 const open=x.docs.filter(d=>d.state==='候補'&&active.some(n=>d.person===n.person&&n.options.includes(d.kind)))
 const known=plan(x),preview=plan({...x,docs:x.docs.map(d=>({...d,valid:d.valid||open.includes(d)}))})
 const waiting=x.batches.flatMap(b=>b.items.filter(t=>!t.cancel&&!t.received))
 const todo=known.requests.filter(r=>!waiting.some(w=>w.person===r.person&&w.kind===r.kind))
 const stale=waiting.filter(w=>!known.requests.some(r=>r.person===w.person&&r.kind===w.kind))
 return {open,known,preview,active,waiting,todo,stale,stage:x.done?'引渡し済み':open.length?'資料確認':stale.length?'依頼見直し':todo.length?'依頼準備':waiting.length?'回答待ち':'引渡し可'}
}
// Sparse character bigram nearest-neighbour, always return a proposal, never evidence.
function rankKinds(text,candidates,examples=[]){
 const gram=s=>{let a=new Set(),t=s.normalize('NFKC').replace(/[\s\d、。:・【】]/g,'')
 for(let i=1;i<t.length;i++)a.add(t.slice(i-1,i+1));return a}
 const s=gram(text),sim=other=>{const t=gram(other);return [...s].filter(g=>t.has(g)).length/Math.sqrt(s.size*t.size||1)}
 return candidates.map(kind=>({kind,score:Math.max(sim(kind),...examples.filter(e=>e.kind===kind).map(e=>sim(e.text)))})).sort((a,b)=>b.score-a.score)
}
if(typeof module!=='undefined')module.exports={analyze,seeds,rankKinds,models}

function supports(d,n){
 return d.person===n.person&&n.options.includes(d.kind)
}
function relevant(o,d){
 return o.needs.filter(n=>supports(d,n)&&(!n.when||o.flags[n.when]))
}
function guessLine(d,n){
 const label=n.label.replace(/^本人の|^物件の|^本店の/,'')
 const matches=d.text.split(/\r?\n/).filter(l=>l.includes(label)&&/[：:]\s*\S/.test(l)&&!/[：:]\s*(不明|未記入|未定|[-ー]+)\s*$/.test(l))
 return matches.length===1?matches[0]:''
}
function seedProof(o){
 for(let d of o.docs.filter(d=>d.valid)){
 d.proofs=Object.fromEntries(relevant(o,d).map(n=>[n.id,guessLine(d,n)]))
 if(Object.values(d.proofs).some(v=>!v)){d.valid=false;d.state='候補'}
 }
 return o
}
function auditProof(o){
 for(let d of o.docs.filter(d=>d.valid)){
 if(relevant(o,d).some(n=>!d.proofs?.[n.id]||!d.text.includes(d.proofs[n.id]))){
 d.valid=false;d.state='候補'
 }
 }
}
function propose(text,kinds,examples=[]){
 const [a,b]=rankKinds(text,kinds,examples)
 if(!a||a.score<.30||a.score-(b?.score||0)<.08)return null
 if(/(?:含みません|不要|不足|提出依頼|送付依頼|未提出|ご案内|提出してください)/.test(text))return null
 return a.kind
}
if(typeof module!=='undefined')module.exports.propose=propose
