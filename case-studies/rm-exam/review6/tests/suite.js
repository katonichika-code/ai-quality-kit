const log=x=>document.querySelector('pre').textContent+=x+'\n',ok=(x,t)=>{if(!x)throw Error(t);log('PASS '+t)},reject=async f=>{try{await f();return false}catch{return true}}
let key='?test='+crypto.randomUUID()
async function openApp(f=document.createElement('iframe')){
 f.width=1366;f.height=768;document.querySelector('#frames').append(f)
 await new Promise(resolve=>{f.onload=resolve;f.src='host.html'+key})
 let w=f.contentWindow;await w.ready;w.confirm=()=>true;return w
}
async function test(){
 let w=await openApp(),e=()=>w.api.e,d=()=>w.api.d,v=()=>w.api.v,$=s=>w.document.querySelector(s),click=t=>{let b=[...w.document.querySelectorAll('button')].find(x=>x.textContent===t);if(!b)throw Error(t);b.click()}
 await w.create(2);let A=e().id;w.edit();d().question.title='試験A改訂';w.finishEdit();let stale=structuredClone(d()),valid=w.guard()
 await w.home();await w.create(2);let B=e().id
 ok(!valid()&&!d()&&await reject(()=>w.commit())&&await reject(()=>w.api.Domain.revise(e(),stale))&&e().rev===1,'R1 A preview → B rejected')
 await w.home();$('#name').value='空の試験';await w.create(0);ok(!d()&&await reject(()=>w.commit())&&e().qs.length===0,'R1 empty exam')
 await w.enter(A);w.edit();let finish;let later=w.importAuthor({text:()=>new Promise(r=>finish=r)});await w.home();await w.enter(B);finish('{}');ok(await reject(()=>later)&&!d(),'R1 late file')
 let t=await openApp();await t.enter(B);w.render();t.render();ok((await w.api.Store.read(B)).rev===1,'R2 read-only in two browser contexts')
 await w.moveQ(1);ok(await reject(()=>t.moveQ(1))&&t.api.e.rev===1&&t.document.querySelector('#saveState').textContent==='未保存','R2 conflict refused')
 await t.enter(A);await t.moveQ(1);ok((await w.api.Store.read(B)).rev===2,'R2 independent exam')
 const put=w.api.Store.put;w.api.Store.put=()=>Promise.reject(Error('容量不足'));ok(await reject(()=>w.moveQ(1))&&e().rev===2,'R2 simulated failure');w.api.Store.put=put
 await w.home();await w.create(1);let id=e().answers[0].id
 await w.newRun(false,true);ok(e().runs[0].report.filter(x=>x.status==='成功').length===24,'R3 24 proposals')
 for(let mode of ['one','pair','item','risk']){
 w.chooseMode(mode);v().aid=id;w.render();let first=$('.answer').textContent;let b=[...w.document.querySelectorAll('.criterion button')].find(x=>x.textContent==='1点');b.click()
 ok($('.answer').textContent===first&&$('.criterion .selected').textContent==='1点'&&$('.criterion .selected')===w.document.activeElement,'R8 '+mode+' edit and focus')
 b=$('.criterion .scale button:last-child');b.click()
 }
 w.chooseMode('one');w.change({page:3,aid:id});let a=e().answers[0]
 ok(await reject(()=>w.saveMark(id,'確定')),'R4 suspect proposal blocked pending reason')
 w.pick(id,a.marks[2].cid,1);w.setMark(id,null,'memo','資料名のみ');await w.saveMark(id,'保留')
 ok(await reject(()=>w.resultBook(e())),'R7 hold blocked')
 let f=w.frameElement;w=await openApp(f);ok(e().answers[0].state==='保留'&&e().answers[0].marks[2].points===1&&v().exam===e().id,'R8 reload hold')
 for(let x of e().answers){w.change({qid:x.qid,aid:x.id});if(x.marks[2].points===2&&x.person!=='R-001')w.setMark(x.id,x.marks[2].cid,'support',x.marks[2].quote);if(x.marks[2].points===2&&x.person!=='R-001')w.setMark(x.id,null,'memo','同一文中に資料名と比較方法がある');await w.saveMark(x.id,'確定')}
 let r=await w.readBook(w.resultBook(e()));log(JSON.stringify(r.map(x=>x.at(-2))))
 ok(r.length===13&&e().answers.every(x=>x.state==='確定'),'R7 12 persons XLSX readback')
 w.change({page:4});$('.panel details button').click();ok(v().page===3&&$('.answer'),'R7 drill-through')
 w.change({page:0});w.edit();let file=await (await fetch('../src/sample.pptx')).blob();await w.importPpt(file);ok(d().question.criteria[0].source.includes('スライド'),'R6 PPT source')
 await w.home();await w.create(2);w.change({page:2})
 let ids=Array.from({length:500},(_,i)=>String(i+1).padStart(4,'0')),txt='燃料費率が増加した。\n\n・単価\t'+('長期の取引条件を確認する。'.repeat(35))
 $('#roster').value=ids.join('\n')
 let blob=w.book({答案:[['受験番号',...e().qs.map(q=>q.title)],['設問ID',...e().qs.map(w.keyFor)],...ids.map(p=>[p,txt,'［白紙］'])]})
 await w.receive(blob);ok(e().answers.length===1000&&e().answers.every((a,i)=>a.text===(i%2?'［白紙］':txt)),'R5 500 multiline direct XLSX')
 for(let width of [1920,1366,1024,951,950,768,640]){
 f.width=width;f.height=width===1920?1080:768;w.locate('049');w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',altKey:true}))
 let checks=[]
 for(let m of ['one','pair','item','risk']){w.chooseMode(m);checks.push(w.document.documentElement.scrollWidth<=w.innerWidth&&!!$('.answer'))}
 ok(checks.every(Boolean)&&w.innerWidth===width,'R8 width '+width+' 4 modes')
 }
 w.locate('0500');ok($('.read h2').textContent==='0500'&&w.document.activeElement===$('#find'),'R8 direct search')
 w.change({page:0});w.edit();w.api.Author.cmd('focus');ok(!!$('.au-context'),'R6 focused rubric')
 w.api.Author.cmd('split');w.api.Author.cmd('move',0,1);d().question.title='改訂';w.finishEdit();await w.commit();ok(e().answers[0].text===txt&&e().history.at(-1).answers.length===500&&e().answers[1].qv===1,'R6 revision history')
 await w.home();await w.create(1);w.prompt=()=>txt;await w.replaceAnswer(e().answers[0].id);await w.newRun(false,true);ok($('.batch').textContent.includes('未処理 1')&&$('.batch').open&&e().answers[0].v===2,'R3 changed one visible omission')
 await extended(w,ok);await custom(w,ok);await pptcheck(w,ok);await inspectTest(w,ok,log);log('DONE')
}
test().catch(x=>log('FAIL '+x.message+' '+x.stack))
