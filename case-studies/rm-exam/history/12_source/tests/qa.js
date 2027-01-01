(async()=>{
 let results=[],out,initial
 const ok=(v,label)=>{if(!v)throw Error(label);results.push('OK '+label)}
 const reject=async(f,match)=>{try{await f()}catch(ex){if(ex.message.includes(match))return;throw ex}throw Error('Not rejected '+match)}
 const set=(id,v)=>$(id).value=v
 const fill=s=>s.forEach((v,i)=>{jump(i);choose(v);if(v)useQuote(assessment.text)})
 const click=label=>{
  const b=[...($('dialog').open?$('dialog'):$('app')).querySelectorAll('button')].find(b=>b.textContent===label)
  if(!b)throw Error('missing '+label);b.click()
 }
 try{
  initial=await initStore()
  e=sample();state={user:'研修担当',rev:initial?.rev||0,list:[e],index:0}
  download=(name,blob)=>{out=blob}
  await save()
  ok(tally(e).map(a=>a.targets.length).join()==='2,3,6,5','Excel対照と4能力一致')
  click('根拠');ok($('dialog').querySelectorAll('mark').length===2,'2件の引用');closePop()
  click('対象者を選んで計画');$('person0').checked=true;set('owner','営業店指導者');set('due','2027-02-12');$('read').checked=true
  await addPlan();handout(0,0);let data=await readBook(out)
  ok(data[1][0]==='R-001'&&data.length===2&&!JSON.stringify(data).includes('R-002'),'個票再読')
  follow(0,0);set('outcome','3');set('memo','面談延期');await storeFollow(0,0)
  ok($('main').innerText.includes('再確認 0 / 1'),'観察機会なしを完了に含めない')
  examHealth();set('issue0','単位を確認');await toggleIssue(0)
  await reject(resultBook,'疑義');await reject(()=>handout(0,0),'再確認')
  examHealth();set('issue0','単位明記を確認');await toggleIssue(0)
  await resultBook();data=await readBook(out)
  ok(data.length===13&&data[1].at(-1)==='合格'&&data[1].at(-4)==='14','確定Excel再読')
  go('ai');await makeJob();let job=JSON.parse(await out.text())
  ok(job.items.length===24&&!JSON.stringify(job).includes('R-001'),'匿名ID比較パック')
  let reply={token:job.token,model:'mock',items:job.items.map(t=>({id:t.id,scores:[0,0,0,0],quotes:['','','',''],reasons:Array(4).fill('合成試験')}))}
  await reject(()=>acceptAI(new Blob([JSON.stringify({...reply,token:'stale'})])),'依頼番号')
  await acceptAI(new Blob([JSON.stringify(reply)]))
  ok(markTotal(e.people[0])===14,'比較値で認定点不変')
  go('exam');editor(true);set('part0','片期の数値のみ');set('why','部分点の見直し');await storeQuestion()
  ok(!ready(e)&&e.v===2&&e.archive[0].plans.length===1&&!e.plans.length&&!e.ai,'改版・旧計画退避')
  newExam();set('newName','合成試験');set('mode',1);await createExam()
  editor(false);let q=fixture.qs[0]
  set('t',q.title);for(let a of ['info','model','prompt'])set(a,q[a])
  q.cs.forEach((c,i)=>Object.entries(c).forEach(([a,v])=>set(a+i,v)))
  await storeQuestion()
  ruleBook();await loadRule(out);await storeQuestion()
  ok(e.qs[0].prompt===q.prompt,'新規作問・基準表の往復')
  go('trial');await reject(lockExam,'試行')
  addProbe(q.model);set('expected','2222');await storeProbe();probeEntry(0)
  ok(!$('dialog').innerText.includes('2222'),'試行の想定点非表示')
  fill([2,2,1,2]);await submitMark()
  ok($('dialog').innerText.includes('前版')&&e.probes[0][0].result.scores[2]===1,'試行差')
  closePop();go('exam');editor(false);set('full2','比較資料と方法の組合せを明記');await storeQuestion()
  go('trial');probeEntry(0);fill([2,2,2,2]);await submitMark();ok(e.probes[0][0].previous[2]===1,'同一答案で修正前後を保持')
  closePop();attest();set('decision','比較方法の条件を明示');await attested();await lockExam()
  let sheet=book({答案:[columns(),['001','西',q.model]]})
  set('roster','001\n002');await reject(()=>readAnswers(sheet),'提出者名簿')
  set('roster','001');await readAnswers(sheet);await receive()
  ok(e.people[0].id==='001','名簿欠落の拒否・先頭ゼロ保持')
  showMark(0,0);fill([2,2,1,1]);useQuote('本文と違う引用')
  await reject(submitMark,'原文');useQuote(q.model);set('reason','資料の確認');await holdMark()
  await resumeMark();ok(assessment.a.scores.join()==='2,2,1,1','保留から再開');await submitMark()
  showMark(0,0);ok(!$('dialog').querySelector('table'),'二次の先行評点を非表示')
  fill([2,2,2,1]);await reject(submitMark,'異なる');state.user='二次担当';await submitMark()
  showMark(0,0);set('reason','第三者が裁定');await reject(submitMark,'第三者')
  state.user='責任者';await submitMark()
  ok(release(e)[0].at(-1)==='合格','境界同点を第三者が確定')
  await resultBook();data=await readBook(out)
  ok(data[1][2]==='001'&&data[1].at(-4)==='6','新規試験Excel')
  let persisted=await initStore()
  ok(persisted.list[1].people[0].gs[0].final.by==='責任者','IndexedDB再読')
  let start=performance.now()
  e.people=incoming(e,times(1000,i=>['Q'+i,'地区',q.model]))
  filter=0;query='';go('marks');query='Q999';refreshList()
  ok($('scripts').innerText.includes('Q999'),'1000件一覧検索 '+Math.round(performance.now()-start)+'ms')
  e=sample();state.list[state.index]=e;go('ai');click('合否条件を試す')
  ok($('simResult').innerText.includes('12 / 16')&&$('simResult').innerText.includes('保留'),'反転答案2件の総点と保留')
  closePop()
  let rr=e.people[0]
  rr.gs.forEach((g,i)=>{let t=observed.find(x=>x.k===i&&x.i===2);rr.texts[i]=t.text;Object.assign(g.final,t.ab[0])})
  await reject(resultBook,'総点基準');go('result');click('責任者確認');set('basis','総点ルールを適用する合成テスト')
  state.user='見本責任者';await reject(()=>authorize(0),'採点していない')
  state.user='別責任者';await authorize(0);ok(ready(e),'重大観点を別名で確認後に解除')
  e=sample();state.list[state.index]=e;k=0;query='';filter=0
  e.people.forEach(r=>r.gs[0].final=null)
  go('marks');click('一致分を確認')
  let boxes=[...document.querySelectorAll('[data-batch]')]
  ok(boxes.length>1&&boxes.every(x=>!boundary(e,e.people[+x.dataset.batch])),'一致分から境界を除外')
  await reject(batchFinish,'対象者');boxes[0].checked=true;set('batchNote','両採点と引用を確認')
  await batchFinish();ok(e.people.filter(r=>r.gs[0].final).length===1,'選択した1件のみ確定')
  results.push('PASS')
 }catch(err){results.push(err.stack)}
 closePop();document.body.innerText=results.join('\n')
})()
