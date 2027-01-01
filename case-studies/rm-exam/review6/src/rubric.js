// A portable problem workbook. All ids are assigned locally on import.
const rubricHeader=['項目番号','項目名','得点','条件','出典','満点時の確認']
function problemBook(q){
 const rows=[['設問名','能力','事例資料','問題文','模範解答','資料・脚注'],
 [q.title,q.skill,q.info,q.prompt,q.model,q.source],rubricHeader]
 q.criteria.forEach((c,i)=>c.levels.forEach(l=>rows.push([i+1,c.name,l.points,l.text,c.source||'',c.proof||''])))
 return book({問題と基準:rows})
}
async function importProblem(file){
 const valid=guard(),rows=await readBook(file)
 check(valid(),'編集先が変わりました')
 const q=copy(D.question),matches=(row,fields)=>fields.every((x,i)=>row?.[i]===x)&&fields.length===row.length
 if(matches(rows[0],['項目名','配点','満点','部分点','0点','共通集計コード'])){
   q.criteria=rows.slice(1).map(([name,max,full,part,zero,map],i)=>({
    id:uid(),name,source:file.name+' '+(i+2)+'行目 '+(map||''),
    levels:[{points:0,text:zero||''},...(part?[{points:null,text:part}]:[]),{points:Number(max),text:full||''}]
   }))
   check(q.criteria.length,'採点表が空です')
 }else{
   check(matches(rows[0],['設問名','能力','事例資料','問題文','模範解答','資料・脚注'])&&(matches(rows[2],rubricHeader)||matches(rows[2],rubricHeader.slice(0,5)))&&rows[1].length<=6,'問題と基準のExcelを使用してください')
   const [title,skill,info,prompt,model,source='']=rows[1]
   const items=new Map()
   for(const row of rows.slice(3)){
     const [key,name,points,text,origin='',proof='']=row
     check(row.length<=6&&textOK(key)&&/^\d+$/.test(points),'項目番号・得点・列数を確認してください')
     if(!items.has(key))items.set(key,{id:uid(),name,source:origin,proof,levels:[]})
     const c=items.get(key)
     check(c.name===name&&c.source===origin&&c.proof===proof,'同じ番号に異なる項目や出典があります')
     c.levels.push({points:Number(points),text})
   }
   Object.assign(q,{title,skill,info,prompt,model,source,criteria:[...items.values()]})
   Domain.question(q)
 }
 if(!confirm('下書きを取り込んだ内容で置き換えますか？ 項目は新規扱いです。'))return
 dirty();D.question=q;render();notify('取込後の下書きです。出典と各得点を確認して保存してください。')
}
function replay(index){
 const t=E.trials[index];$('sample').value=t.text
 for(const m of t.marks){
   const x=$('x'+m.cid);if(x)x.value=m.x
   const y=$('y'+m.cid);if(y)y.value=''
 }
 $('sample').focus()
}
function oldTrial(q,text,marks){
 const prev=E.trials.find(t=>t.qid===q.id&&t.text===text&&t.v!==q.v)
 if(!prev)return ''
 const diff=marks.map(m=>{
   const p=prev.marks.find(x=>x.cid===m.cid)
   return m.name+' '+(p?p.y:'新規')+'→'+m.y
 })
 return '\n第'+prev.v+'版との比較　'+diff.join('、')
}
