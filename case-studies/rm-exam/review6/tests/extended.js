async function extended(w,ok){
 const e=()=>w.api.e,d=()=>w.api.d,$=s=>w.document.querySelector(s)
 await w.home();await w.create(2);w.edit()
 let workbook=w.problemBook(d().question)
 const first=d().question.criteria[0].id
 await w.importProblem(workbook)
 ok(d().question.criteria[0].id!==first&&d().question.info===e().qs[0].info,'R6 workbook reset ids / preserve content')
 w.finishEdit();await w.commit()
 w.change({page:1})
 const run=async (x,y)=>{
 for(const c of e().qs[0].criteria){$('#x'+c.id).value=x;$('#y'+c.id).value=y}
 await w.trialSave()
 }
 $('#sample').value='当期の粗利率は約25.5%。'
 await run(1,0)
 w.edit();d().question.criteria[0].levels[1].text='当期のみの正確な計算も認める';w.finishEdit();await w.commit();w.replay(0)
 await run(1,1);ok(e().trials[0].diff.includes('0→1'),'R6 trial replay / older marks')
 w.change({page:0});w.edit();w.download=()=>{};w.exportAuthor('架空の会社');let j=d().job
 await w.importAuthor({text:async()=>JSON.stringify({...j,question:{...e().qs[0],title:'新しい題'},model:'test',warnings:['要確認']})})
 ok(d().question.title==='新しい題'&&e().qs[0].title!=='新しい題','AI author stub remains draft')
 await w.home();await w.create(1);await w.newRun()
 let mock=w.api.Demo.output(e());mock.items[0].marks[0].quote='捏造';mock.items.pop()
 const ingest=out=>w.incomingAI({text:async()=>JSON.stringify(out)})
 await ingest(mock);let last=e().runs.at(-1)
 ok(last.report.filter(x=>x.status==='成功').length===22&&$('.batch').open,'R3 mixed batch')
 await w.newRun(true);ok(e().job.ids.length===2,'R3 retry count');await ingest(w.api.Demo.output(e()))
 ok(e().answers.every(a=>a.state==='確認待ち'),'R3 retry matched')
 w.chooseMode('item');let b=$('.item footer details');b.open=true;b.querySelector('button').click()
 ok($('.item footer details').open,'R8 inline review stays open')
 await w.home();await w.create(2);w.edit();let file=await (await fetch('unseen.pptx')).blob()
 await w.importPpt(file);ok(d().question.source.includes('未対応')&&d().question.source.includes('例外')&&d().question.criteria[0].source.includes('スライド 2'),'R6 unseen PPT unsupported / note / provenance')
 w.cancelEdit()
 await w.home();await w.create(1);await w.newRun(false,true)
 const [a,second]=e().answers,others=JSON.stringify(e().answers.slice(2))
 w.confirm=()=>false;await w.reopenMark(a.id,true)
 ok(e().answers[0].state==='確認待ち','R9 cancel reset')
 w.confirm=()=>true;await w.reopenMark(a.id,false)
 ok(e().answers[0].state==='未採点'&&JSON.stringify(e().answers[1])===JSON.stringify(second)&&e().history.at(-1).answers[0].text===a.text,'R9 single answer')
 await w.newRun(false,true);await w.reopenMark(a.id,true)
 ok(e().answers.slice(0,2).every(x=>x.state==='未採点')&&JSON.stringify(e().answers.slice(2))===others,'R9 all for one person, others intact')
}
