function test(title,cond){assert.ok(cond,title);console.log('PASS',title)}
const R=makeRule,D=documentOf
const create=(rs,ds)=>caseOf('異業種試験',{id:'T',v:1,rules:rs},ds)
let a=create([R('1','数量','照合','甲#数量','乙#数量','箱',true)],[D('甲','数量：3\n単位：箱'),D('乙','数量：3\n単位：箱')])
run(a);a.rows[0].human={by:'担当甲',value:'適合',note:'同じ箱単位',source:'甲',quote:'数量：3'}
test('human decision is valid',verify(a))
a.docs[1].text='数量：3\n単位：個';a.docs[1].v++;run(a)
test('R1,2 unit conflict revokes and blocks',!a.rows[0].human&&a.rows[0].changed&&a.rows[0].auto.status!=='適合'&&!verify(a))
for(let [k,v] of [['通貨','USD'],['対象者','資料乙社']]){
 a.docs[0].text='数量：3\n単位：箱\n'+k+'：X';a.docs[1].text='数量：3\n単位：箱\n'+k+'：'+v;run(a)
 test('context '+k,a.rows[0].auto.status==='要確認')
}
for(let [type,k,t] of [['含む','承認済','承認済の記載なし'],['含む','有効','無効（旧版では有効）'],['必須','氏名','氏名：記入予定'],['条項','不可','持出不可。\n例外：管理者は可']]){
 let x=create([R('03','意味',type,k)],[D('甲',t)]);run(x)
 test('R3 '+t,x.rows[0].auto.status==='要確認'&&!verify(x)&&!external(x))
}
let z=create([R('01','受領','書類','甲'),R('02','許可','書類','乙','','',false,'例外')],[D('甲','記録')])
z.answers={'例外':'対象外'};run(z)
test('R4 counts',counts(z).auto===1&&counts(z).out===1&&verify(z))
for(let mutate of [x=>x.rows.pop(),x=>x.rows[1]=x.rows[0],x=>x.book.v++,x=>x.id='another',x=>x.docs[0].v++]){
 let t=copy(z);mutate(t);test('R4 reject '+mutate,!verify(t))
}
let w=XLSX.utils.book_new()
for(let val of ['100','110'])XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([['金額',val]]),'表'+val)
let parts=extractBook(workbook(XLSX.write(w,{type:'array',bookType:'xlsx'})))
test('R5 two sheets',parts[0].text.includes('100')&&parts[1].text.includes('110'))
let raw=create([R('1','金額','上限','明細#金額','105')],[{...D('明細',parts.map(p=>p.text).join('\n')),raw:true,parts}]);run(raw);test('R5 conflicting amount not cleared',!verify(raw))
raw.docs[0].parts[1].empty=true;run(raw);test('R5 partial unread',raw.rows[0].auto.status==='読取失敗'&&!verify(raw))
test('R8 proposal',propose('稟議書に記載された融資額が申込書の希望額と一致すること','1').b==='申込書#希望額')
let l=lab(),b=copy(l);b.rules[0].b='110';let comp=assess(l,b,l.past)
test('R9 improve and regress',comp[0].change==='改善'&&comp[1].change==='悪化'&&comp[1].b==='誤適合')
let m=mixed(),expected=Array.from({length:202},(_,i)=>'Q'+String(i+1).padStart(3,'0'))
test('R10 independent ordered IDs',same(expected,m.rows.map(x=>x.id)))
let mismatch=[],hist={}
for(let x of m.rows){
 let n=Number(x.id.slice(1))
 let wanted=[1,32,65,91].includes(n)?'不備':(n<=30?n%3===0?'適合':'要確認':n<=75?'適合':n<=110?'適合':n<=135?n%2?'対象外':'適合':'要確認')
 if(wanted!==x.auto.status)mismatch.push([x.id,wanted,x.auto.status])
 hist[x.auto.status]=(hist[x.auto.status]||0)+1
}
console.log('202 actual',hist,'business expectation mismatches',mismatch.length,JSON.stringify(mismatch))
test('4 injected deficiencies detected',m.rows.filter(x=>x.auto.status==='不備').map(x=>x.id).join()==='Q001,Q032,Q065,Q091')
let proof=m.rows.flatMap(x=>x.auto.evidence)
test('all '+proof.length+' evidence snippets exist in named source',proof.every(e=>m.docs.some(d=>d.name===e.name&&d.text.split('\n').includes(e.quote))))
let ts=[gridHeaders,...m.book.rules.map(gridRow)].map(r=>r.join('\t')).join('\n')
test('202 TSV round trip',same(parseGrid(ts.split('\n').map(l=>l.split('\t'))),m.book.rules))
fs.writeFileSync('fixtures/mixed.tsv',ts)
for(let d of m.docs)fs.writeFileSync('fixtures/'+d.name+'.txt',d.text)
fs.writeFileSync('fixtures/conditions.json',JSON.stringify(m.answers,null,2))
fs.writeFileSync('proof/mixed-rows.json',JSON.stringify(m.rows.map(({dep,...r})=>r),null,2))
for(let mutation of [x=>x.rows.pop(),x=>x.rows[5]=x.rows[4]]){let x=copy(m);mutation(x);test('202 blocked damaged set',!verify(x))}
run(m,false,(r,c)=>{if(r.id==='Q091')throw Error('injected');return decide(r,c)})
test('failure explicitly recorded',m.rows.filter(x=>x.auto.status==='処理失敗').length===1&&!verify(m))
let calls=0;run(m,true,(r,c)=>{calls++;return decide(r,c)});test('only retry failure',calls===1&&m.rows.length===202)
let br=JSON.parse(fs.readFileSync('proof/p2-record.json'))
test('browser snapshot final matches matrix',verify(br)&&same(matrix(br),br.final))
let wb=workbook(fs.readFileSync('proof/p2-result.xlsx'));test('browser Excel read back',same(sheetGrid(wb,wb.SheetNames[0]),br.final))
test('R10 no business mismatch',mismatch.length===0)
let scoped=copy(m);scoped.docs[0].raw=true;test('raw original cannot auto-fit even when scoped',decide(scoped.book.rules[75],scoped).status==='要確認')
let reduced=copy(m);reduced.docs[1].text=reduced.docs[1].text.replace('対象者：合成研究所','対象者：別対象');test('identity field conflict',decide(reduced.book.rules[75],reduced).status==='要確認')
let stable=create([R('x','期日','期限','甲#期限','2027-02-01','',true)],[D('甲','期限：2027-01-01'),D('乙','単位：個')]);run(stable);stable.rows[0].human={value:'適合',source:'甲',quote:'期限：2027-01-01',note:'原本確認済',by:'試験'};stable.docs[1].v++;run(stable);test('unchanged source retains review',!!stable.rows[0].human);stable.book.v++;run(stable);test('new rule version revokes review',!stable.rows[0].human)
