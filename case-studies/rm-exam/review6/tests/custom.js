// Single integrated workflow. Non-demo inputs. The numeric oracle is fixed below.
async function custom(w,ok){
 const e=()=>w.api.e,$=s=>w.document.querySelector(s)
 await w.home();$('#name').value='水産加工業・新規試験';await w.create(0);w.edit(true)
 const q={title:'原料価格の変動',info:'鮮魚の仕入単価は500円から600円へ。販売数量は一定。',skill:'収益構造の理解',prompt:'仕入上昇率と検証方法を答える。',model:'20%上昇。販売明細で転嫁状況を確認。',criteria:[
 {name:'増減率と根拠',levels:['記載なし','方向','片期単価','両期単価と方向','正しい上昇率','正しい上昇率と算式'].map((text,i)=>({text,points:i*2}))},
 {name:'確認方法',levels:[{points:0,text:'確認方法なし'},{points:5,text:'資料と目的を示す'}]}]}
 await w.importProblem(w.problemBook(q));w.finishEdit();await w.commit()
 w.change({page:1});$('#sample').value='20%上昇'
 for(let c of e().qs[0].criteria){$('#x'+c.id).value=0;$('#y'+c.id).value=0}
 await w.trialSave()
 let file;w.download=b=>file=b;w.change({page:2});w.template()
 const text='仕入単価は20%上昇。\n\n・販売明細\tで価格転嫁を確認。'
 const rows=await w.readBook(file);$('#roster').value='0008'
 await w.receive(w.book({答案:[...rows,['0008',text]]}))
 let a=e().answers[0];w.pick(a.id,a.marks[0].cid,8);w.setMark(a.id,a.marks[0].cid,'quote','20%上昇')
 w.pick(a.id,a.marks[1].cid,5);w.setMark(a.id,a.marks[1].cid,'quote','販売明細\tで価格転嫁を確認')
 await w.saveMark(a.id,'保留');w.change({page:0});w.edit()
 w.api.d.question.criteria[0].name='計算の正確さ';w.finishEdit();await w.commit()
 w.change({page:3});await w.saveMark(a.id,'確定');w.change({page:4});await w.output()
 const totals=await w.readBook(file)
 ok(totals[1].join('|')==='0008|13|13|15'&&e().answers[0].text===text&&e().answers[0].qv===2&&e().history.at(-2).answers[0].state==='保留','R5/R6/R7 new fishery exam, 6 levels + 5, Excel → hold → revise → approve → Excel')
}
