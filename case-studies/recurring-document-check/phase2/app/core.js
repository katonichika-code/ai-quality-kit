const copy=structuredClone,uid=()=>crypto.randomUUID(),stamp=()=>new Date().toISOString(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const methods=['照合','必須','書類','上限','下限','形式','期限','合計','条項','含む','目視','専門判断']
function makeRule(id,label,type,a,b='',unit='',important=false,when='',identity=''){return {id,label,type,a,b,unit,important,when,...(identity?{identity}:{})}}
function validate(rs){
 if(!rs.length||new Set(rs.map(r=>r.id)).size!==rs.length)throw Error('項目IDが空か重複しています')
 for(let r of rs)if(!r.id?.trim()||!r.label?.trim()||!methods.includes(r.type)||!r.a?.trim()||(['照合','形式','期限','上限','下限','合計'].includes(r.type)&&!r.b?.trim()))throw Error((r.id||'空欄')+' の項目名・判定方法・参照先・条件を確認してください')
}
function documentOf(name,text){return {name,text,id:uid(),v:1}}
function caseOf(name,book,docs,owner='佐藤',id=uid()){
 return {id,name,owner,book:copy(book),docs:copy(docs),answers:{},rows:[],runs:[],rev:0,phase:'受付',log:[]}
}
function sourcesFor(r,docs){
 if(['条項','含む','専門判断','目視','必須'].includes(r.type)||r.when)return docs
 let names=r.type==='書類'?[r.a]:[r.a,...(r.type==='照合'?[r.b]:r.type==='合計'?r.b.split('+'):[])].map(x=>x.includes('#')?x.split('#')[0]:'')
 return names.includes('')?docs:docs.filter(d=>names.includes(d.name))
}
function decide(r,c){
 const ds=sourcesFor(r,c.docs), result=(status,reason,evidence=[])=>({status,reason,evidence})
 if(r.when){
 let answer=c.answers[r.when]
 if(answer==='対象外')return result('対象外',r.when+' に該当しません')
 if(answer!=='対象')return result('条件未選択',r.when+' の適用有無を選択してください')
 }
 if(ds.some(d=>d.parts?.some(p=>p.empty)))return result('読取失敗','未読のページ・シートがあります。原本を確認して差し替えてください。')
 const manual=['条項','含む','目視','専門判断'].includes(r.type)
 let q=judge(manual?{type:'条項',a:r.a,b:r.b}:r,c.docs)
 if(['資料不足','読取失敗','処理失敗','基準不明'].includes(q.status))return q
 if(manual)return result('要確認','候補の前後、例外と適用日を原本で確認してください。',q.evidence)
 if(r.type==='必須'&&q.status==='適合')return result('要確認','記載があります。仮の値や無効な記載でないか確認してください。',q.evidence)
 if(['照合','上限','下限','合計'].includes(r.type)&&['適合','不備','矛盾'].includes(q.status)){
 let ev=q.evidence.slice(), context=Object.create(null), uncertain=false
 for(let d of ds){
 for(let field of new Set(['単位','通貨','対象者','法人名','会社名','年度','基準日',r.identity].filter(Boolean))){
 let hits=d.text.split('\n').filter(l=>l.split(/[:：,\t]/)[0].trim()===field&&/[:：,\t]/.test(l))
 if(!hits.length)continue
 if(hits.length!==1)uncertain=true
 const value=hits[0].replace(/^[^:：,\t]+[:：,\t]/,'').trim()
 if(!value)uncertain=true
 if(!ev.some(e=>e.name===d.name&&e.quote===hits[0]))ev.push({name:d.name,quote:hits[0]})
 ;(context[field]??=[]).push(value)
 }}
 for(let [key,v] of Object.entries(context)){
 if(new Set(v).size>1)return result('要確認',key+' が異なります。'+v.join(' ／ '),ev)
 if(v.length!==ds.length)uncertain=true
 }
 if(r.identity&&!Object.hasOwn(context,r.identity))uncertain=true
 if(r.unit||/数量|金額|融資額|希望額|単価|積載数/.test(r.a+' '+r.b)){
 if(!r.unit&&!context.単位&&!context.通貨)uncertain=true
 if(r.unit&&!['単位','通貨'].some(k=>context[k]?.length===ds.length&&context[k].every(x=>x===r.unit)))uncertain=true
 }
 if(uncertain)return result('要確認','単位・通貨または対象の対応を確認できません。',ev)
 q.evidence=ev
 }
 if(r.type==='照合'&&q.status==='適合'){
 const value=q.evidence[0].quote.replace(/^[^:：,\t]+[:：,\t]/,'').trim()
 if(!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value)&&(r.unit||/予定|未定|仮置|不明|未記|なし|未確定/.test(value)))return result('要確認','比較値の有効性を確認してください。',q.evidence)
 if(r.identity&&r.unit&&ds.length===2&&!ds.some(d=>d.raw))return q
 let keys=new Map()
 for(let d of ds)for(let line of d.text.split('\n')){
 let m=line.match(/^([^:：,\t]+)[:：,\t](.*)$/)
 if(!m)continue
 let k=m[1].trim()
 if(keys.has(k)&&keys.get(k)!==m[2])return result('要確認','関連する「'+k+'」が異なります。対象を確認してください。',q.evidence)
 keys.set(k,m[2])
 }
 }
 if(q.status==='矛盾'&&q.reason.includes('複数'))q.status='要確認'
 if(ds.some(d=>d.raw)&&q.status==='適合')return result('要確認','原本の追記・シート・抽出範囲を確認してください。',q.evidence)
 if(q.status==='矛盾')q.status='不備'
 return q
}
function dependency(c,r){return JSON.stringify([c.id,c.book.id,c.book.v,r,c.answers,sourcesFor(r,c.docs).map(d=>[d.id,d.v,d.name,d.text])])}
function citation(c,r,h){return !h||!!(h.note?.trim()&&h.by&&sourcesFor(r,c.docs).some(d=>d.name===h.source&&h.quote?.trim()&&d.text.includes(h.quote)))}
function run(c,retry=false,fn=decide){
 if(c.phase==='確定'||c.phase==='再鑑待ち')throw Error('確定済み、または再鑑中です')
 validate(c.book.rules)
 if(new Set(c.docs.map(d=>d.name)).size!==c.docs.length)throw Error('同じ書類名が複数あります')
 const previous=c.rows
 c.rows=c.book.rules.map(r=>{
 let dep=dependency(c,r)
 const old=previous.find(x=>x.id===r.id)
 if(retry&&citation(c,r,old?.human)&&old?.dep===dep&&old.auto.status!=='処理失敗')return old
 let auto
 try{auto=fn(r,c);if(!auto?.status||!auto.evidence.every(e=>c.docs.some(d=>d.name===e.name&&d.text.includes(e.quote))))throw Error()}catch{auto={status:'処理失敗',reason:'処理を再試行してください',evidence:[]}}
 const keep=citation(c,r,old?.human)&&old?.dep===dep&&same(old.auto,auto)
 return {id:r.id,dep,auto,human:keep?old.human:null,changed:!!previous.length&&!keep,prior:old?verdict(old):''}
 })
 c.phase='確認中';c.runs.push(copy({at:stamp(),rows:c.rows,book:c.book,answers:c.answers,docs:c.docs.map(({raw,...d})=>d)}))
}
const verdict=x=>x.human?.value||x.auto.status
const blocked=x=>['処理失敗','読取失敗','資料不足','基準不明','条件未選択'].includes(x.auto.status)
function pending(c,x){return blocked(x)||x.human?.value==='保留'||(!x.human&&x.auto.status!=='対象外'&&(x.auto.status!=='適合'||c.book.rules.find(r=>r.id===x.id)?.important))}
function counts(c){return {auto:c.rows.filter(x=>!x.human&&x.auto.status==='適合').length,out:c.rows.filter(x=>verdict(x)==='対象外').length,wait:c.rows.filter(x=>pending(c,x)).length,bad:c.rows.filter(x=>verdict(x)==='不備').length}}
function verify(c){
 validate(c.book.rules)
 const snap=c.runs.at(-1)
 if(!snap||!same(snap.book,c.book)||!same(c.answers,snap.answers)||!same(c.docs.map(({raw,...d})=>d),snap.docs)||!same(c.rows.map(x=>x.id),c.book.rules.map(r=>r.id)))return false
 return c.rows.every((x,i)=>citation(c,c.book.rules[i],x.human)&&x.dep===dependency(c,c.book.rules[i])&&x.dep===snap.rows[i]?.dep&&same(x.auto,decide(c.book.rules[i],c))&&!pending(c,x)&&(['適合','対象外'].includes(verdict(x))||c.book.report&&verdict(x)==='不備'&&x.human?.note)&&(!x.human||x.human.note?.trim()&&x.human.by&&c.docs.some(d=>d.name===x.human.source&&x.human.quote&&d.text.includes(x.human.quote))))
}
function external(c){return c.rows.filter(x=>verdict(x)==='不備'&&x.human?.external&&!blocked(x)).map(x=>x.id+' '+c.book.rules.find(r=>r.id===x.id).label+'　'+x.human.external).join('\n')}
function matrix(c){
 return [['案件ID','案件','基準ID','版','実行','項目ID','項目','方式','自動','結果','担当','理由','根拠','資料ID・版','再鑑者','日時'],...c.rows.map((x,i)=>[c.id,c.name,c.book.id,c.book.v,c.runs.length,x.id,c.book.rules[i].label,c.book.rules[i].type,x.auto.status,verdict(x),x.human?.by||'ルール',x.human?.note||x.auto.reason,[...x.auto.evidence,...(x.human?[{name:x.human.source,quote:x.human.quote}]:[])].map(e=>e.name+'　'+e.quote).join('\n'),c.docs.map(d=>d.name+' '+d.id+' v'+d.v).join('\n'),c.checker||'',x.human?.at||''].map(String))]}
function assess(oldBook,newBook,past){
 return past.flatMap(p=>[...new Set([...oldBook.rules,...newBook.rules].map(r=>r.id).concat(Object.keys(p.truth)))].map(id=>{
 let truth=p.truth[id], judgeOne=b=>{let rule=b.rules.find(r=>r.id===id);if(!rule)return '項目なし';let x=decide(rule,p);return x.status}
 let before=judgeOne(oldBook),after=judgeOne(newBook)
 let category=v=>!['適合','不備','対象外'].includes(truth)?'裁定待ち':v==='項目なし'?'項目なし':v===truth?'一致':v==='適合'?'誤適合':v==='不備'?'誤検知':v==='対象外'?'除外相違':'要確認'
 let a=category(before),b=category(after)
 return {name:p.name,id,truth:truth||'未裁定',before,after,a,b,change:before===after?'同じ':a==='一致'?'悪化':b==='一致'&&a!=='項目なし'?'改善':'差異'}
 }))
}
