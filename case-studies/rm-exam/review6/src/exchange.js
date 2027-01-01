function download(blob,name){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
const jsonOut=(x,t)=>download(new Blob([JSON.stringify(x)],{type:'application/json'}),t+'.json')
function exportAuthor(brief){let job={examId:E.id,rev:E.rev,jobId:uid(),mode:'author',brief,questions:[D.question],answers:[]};D.job=job;jsonOut(job,'作問依頼')}
async function importAuthor(file){let valid=guard(),job=D.job,x=JSON.parse(await file.text());check(valid()&&job&&job===D.job&&job.jobId===x.jobId&&job.rev===x.rev&&job.examId===x.examId,'同じ編集で出した依頼のみ読み込めます')
 let a=x.question,b={...D.question,title:a.title,info:a.info,model:a.model,prompt:a.prompt,source:'AI案 '+x.model+'\n'+x.warnings.join('\n'),criteria:a.criteria.map(c=>({id:uid(),name:c.name,levels:c.levels.map(l=>({points:l.points,text:l.text}))}))}
 Domain.question(b);dirty();D.question=b;D.job=null;render()}
async function importPpt(file){let valid=guard(),r=await readPpt(file);check(valid(),'読込中に対象が変わりました');dirty();D.question.source=[file.name,r.notes,...r.warnings].join('\n');D.question.criteria=r.rows.map(([name,max,full,part,zero,n,t,row])=>({id:uid(),name,source:'スライド '+n+'　表 '+t+'　行 '+row+(part?'　部分点の点数は要確認':''),levels:[{points:0,text:zero},...(part&&max>1?[{points:null,text:part}]:[]),{points:max,text:full}]}));render();notify('原資料と脚注・部分点の点数を照合してください')}
async function incomingAI(file){let valid=guard(),x=JSON.parse(await file.text());check(!temp||!Object.keys(temp).length,'編集中の答案を途中保存してください');return write('採点結果の照合',a=>Domain.apply(a,x),()=>V.report=true,valid)}
function keyFor(q){return [E.id,q.id,q.v].join('@')}
function template(){download(book({答案:[['受験番号',...E.qs.map(q=>q.title)],['設問ID',...E.qs.map(keyFor)]]}),'答案ひな型.xlsx')}
async function receive(file){let valid=guard(),ids=$('roster').value.split(/\r?\n/).filter(Boolean),[head,keys,...rows]=await readBook(file)
 const qs=keys.slice(1).map(k=>E?.qs.find(q=>keyFor(q)===k))
 check(valid()&&head.length===keys.length&&head[0]==='受験番号'&&keys[0]==='設問ID'&&qs.every((q,i)=>q&&q.title===head[i+1]),'設問または試験が異なります。最新のひな型を使用してください')
 return write('答案受付 '+ids.length,a=>Domain.roster(a,ids,rows,qs.map(q=>q.id)),()=>{V.page=3;V.aid=null},valid)}
function resultBook(e){
 let rows=Domain.release(e),detail=[['試験ID','試験版','受験番号','設問ID','基準版','答案ID','答案版','答案原文','項目ID','項目名','評点','配点','引用','判断メモ','案','案の理由','案の引用','採点方式・モデル','満点時の確認','該当箇所','直前の基準版','前版の案','前版の引用（案）','前版の判断メモ','前版のモデル']],r=[['受験番号',...e.qs.map(q=>q.title),'合計','満点']]
 const prev=new Map()
 for(const h of e.history||[]) for(const a of h.answers||[]) prev.set(a.id,a)
 rows.forEach(as=>{r.push([as[0].person,...as.map(score),total(as.map(score)),total(e.qs.map(cap))]);as.forEach((a,n)=>e.qs[n].criteria.forEach(c=>{let m=a.marks.find(x=>x.cid===c.id),p=a.proposal?.find(x=>x.cid===c.id);const prior=prev.get(a.id),old=prior&&prior.qv===a.qv-1&&prior.v===a.v&&prior.text===a.text?prior:null,proposal=old?.proposal?.find(x=>x.cid===c.id);detail.push([e.id,e.rev,a.person,a.qid,a.qv,a.id,a.v,a.text,c.id,c.name,m.points,maxOf(c),m.quote,a.memo,p?.points??'',p?.reason??'',p?.quote??'',a.model||'手動',c.proof||'',m.support||'',old?.qv??'',proposal?.points??'',proposal?.quote??'',old?.memo??'',old?.model??''])}))})
 return book({得点:r,明細:detail})
}
async function output(){let valid=guard(),a=await Store.read(E.id);check(valid()&&a.rev===E.rev,'他の画面で変更されました');download(resultBook(a),'試験結果.xlsx')}
