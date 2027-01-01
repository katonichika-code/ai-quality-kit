async function inspectTest(w,ok,log){
 const doc=w.document,el=s=>doc.querySelector(s),e=()=>w.api.e
 await w.home();await w.create(3)
 const a=e().answers[0],other=JSON.stringify(e().answers.slice(1)),frame=w.frameElement
 frame.width=1366;frame.height=768
 for(let mode of ['one','inspect']){
   w.chooseMode(mode)
   const target=mode==='one'?doc.querySelectorAll('.criterion')[1]:el('.choices')
   let pos=target.getBoundingClientRect()
   log(JSON.stringify({mode,top:pos.top,bottom:pos.bottom,proofTop:el('.proof').getBoundingClientRect().top,viewport:w.innerHeight}))
 }
 ok(el('.proof')&&el('.read h2').textContent==='1','B03 unflagged high score requires evidence')
 for(const width of [1366,1024,951,950,768,640]){
   frame.width=width
   ok(doc.documentElement.scrollWidth<=w.innerWidth,'inspect width '+width)
 }
 frame.width=1366
 doc.documentElement.style.zoom='1.5'
 ok(doc.documentElement.scrollWidth<=w.innerWidth,'150% CSS zoom')
 doc.documentElement.style.zoom=''
 doc.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowUp',altKey:true,bubbles:true}))
 ok(el('.tasks [aria-pressed=true]').textContent.includes('採算'),'keyboard previous criterion')
 doc.body.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowDown',altKey:true,bubbles:true}))
 el('[data-score="0"]').click()
 w.setMark(a.id,null,'memo','記録だけ。比較方法がない。')
 await w.saveMark(a.id,'確定')
 ok(JSON.stringify(e().answers.slice(1))===other&&e().answers[0].marks[1].points===0,'B03 targeted change')
 w.change({page:4,results:'changes'})
 ok(doc.body.innerText.includes('引下げ 1件'),'B06 reduction')
 el('table summary').click();el('.finding button').click()
 ok(el('.read h2').textContent==='1','B06 drill')
 await w.home();await w.create(1);w.download=()=>{}
 await w.newRun();let out=w.api.Demo.output(e())
 w.change({page:4});el('#note').value='次年度の修正';await w.noteSave()
 w.change({page:3});await w.incomingAI({text:async()=>JSON.stringify(out)})
 ok(e().answers.every(x=>x.state==='確認待ち')&&e().notes.length===1,'B02 memo plus 24 imported')
}
