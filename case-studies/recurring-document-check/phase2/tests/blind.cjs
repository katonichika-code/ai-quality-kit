// Black-box outcome assertions for a new synthetic museum handover, separate from product fixtures.
// Run from any directory with node phase2/tests/blind.cjs. No app source is edited.
const fs=require('fs'), path=require('path'), crypto=require('crypto'), vm=require('vm')
const js=['legacy','core'].map(k=>fs.readFileSync(path.join(__dirname,'../app',k+'.js'),'utf8')).join('\n')
const api=vm.runInNewContext(js+'\n;({makeRule,documentOf,caseOf,run,counts,verify,matrix,external,assess,decide,pending})',{crypto,structuredClone})
const {makeRule:R,documentOf:D,caseOf:C,run,counts,verify,matrix,external,assess,decide,pending}=api
const book={id:'貸出手続',v:1,report:false,rules:[
 R('BR-23','貸出点数と到着点数の一致','照合','貸出票#点数','到着票#受入数','点',true),
 R('BR-02','受領期日は開幕前','期限','到着票#到着日','2027-04-14'),
 R('BR-84','展示に必要な承諾','含む','承諾済','貸出票'),
 R('BR-51','受領者が実名か','必須','到着票#受領者'),
 R('BR-41','屋外展示許可の添付','書類','屋外許可','','',false,'屋外展示'),
 R('BR-13','受入記録が存在','書類','到着票')
]}
const docs=[D('貸出票','作品群：静物画\n点数：4\n単位：点\n展示承諾済の記載なし'),D('到着票','到着日：2027-04-12\n受入数：4\n単位：点\n作品群：静物画\n受領者：記入予定'),D('別紙','額装分：22\n取扱条件：別紙の作品のみ。')]
function create(rule=book.rules[0], input=docs){
 let c=C('市立美術館・春季企画展',{...book,rules:[rule]},input,'実証担当')
 run(c);return c
}
const record=(source='貸出票',quote='点数：4')=>({value:'適合',note:'両票の作品数と単位を照合した',by:'実証担当',source,quote,at:'2027-01-01'})
const trial=[]
function check(id,want,task){
 let result
 try{result=task()}catch(e){result='EXCEPTION '+e.message}
 const pass=JSON.stringify(result)===JSON.stringify(want)
 trial.push(pass)
 console.log(JSON.stringify({id,pass,want,result}))
}
console.log('source SHA256',crypto.createHash('sha256').update(js).digest('hex'))
const a=C('市立美術館・春季企画展',book,docs,'実証担当')
run(a)
check('M1 全IDの保持',book.rules.map(r=>r.id),()=>a.rows.map(r=>r.id))
check('M2 条件未選択で確定不可',false,()=>verify(a))
a.answers['屋外展示']='対象外'
run(a)
check('M3 日付・否定・仮名・対象外・受領',['適合','要確認','要確認','対象外','適合'],()=>a.rows.slice(1).map(x=>x.auto.status))
check('M4 未判断を外部依頼に入れない','',()=>external(a))
check('M5 明示的不備の外部用文言だけ',true,()=>{
 a.rows[3].human={...record('到着票','受領者：記入予定'),value:'不備',note:'内部手続に要注意',external:'担当者の氏名をお知らせください'}
 return external(a).includes('担当者の氏名')&&!external(a).includes('内部手続')&&!external(a).includes('承諾')
})
check('M6 重要項目は人の確認待ち',true,()=>pending(a,a.rows[0]))
check('M7 数量照合の確認後に通過',true,()=>{let c=create(); c.rows[0].human=record();return verify(c)})
check('M8 単位変更で人判断失効・確定不可',[false,false],()=>{
 let c=create(); c.rows[0].human=record();c.docs[1].text=c.docs[1].text.replace('単位：点','単位：箱');c.docs[1].v++;run(c);return [!!c.rows[0].human,verify(c)]
})
check('M9 他案件へ誤結合した行は確定不可',false,()=>{let c=create(); c.rows[0].human=record(); c.id='異なる案件'; return verify(c)})
check('M10 別紙の無関係な根拠で確定不可',false,()=>{let c=create();c.rows[0].human=record('別紙','額装分：22');return verify(c)})
check('M11 参照根拠を別紙から消したら判断再利用不可',false,()=>{let c=create();c.rows[0].human=record('別紙','額装分：22');c.docs[2].text='修正版';c.docs[2].v++;run(c);return !!c.rows[0].human})
check('M12 未知の対象識別欄が異なる場合は自動完了しない',false,()=>{let d=structuredClone(docs);d[1].text=d[1].text.replace('静物画','人物画');let c=create({...book.rules[0],important:false},d);return verify(c)})
check('M13 回帰評価で新たな誤適合の発生を検知','誤適合',()=>{let r=R('同一','温度は許容上限以下','上限','記録#室温','20');let b={...book,rules:[r]};return assess(b,{...b,v:2,rules:[{...r,b:'30'}]},[{name:'展示室',docs:[D('記録','室温：22')],answers:{},truth:{'同一':'不備'}}])[0].b})
check('M14 両版から消えた裁定済み必須IDも比較に登場',true,()=>{let b={...book,rules:book.rules.slice(0,1)};return assess(b,{...b,v:2},[{name:'保全',docs,answers:{},truth:{'BR-23':'適合','消失':'不備'}}]).some(x=>x.id==='消失')})
check('M15 照合した両値が記入予定なら自動確定しない',false,()=>{let d=structuredClone(docs);d[0].text=d[0].text.replace('点数：4','点数：記入予定');d[1].text=d[1].text.replace('受入数：4','受入数：記入予定');return verify(create({...book.rules[0],important:false},d))})
console.log('RESULT',trial.filter(Boolean).length,'/',trial.length)
if(!trial.every(Boolean))process.exitCode=1
