document.addEventListener('input',ev=>{
 if(['roster','paste'].includes(ev.target.id)){batch=[];$('preview').innerHTML=''}
})
async function start(){
 state=await initStore()
 if(!state){
   state={rev:0,user:'研修担当',index:0,list:[sample()]};e=state.list[0];await save(null,'',false)
 }
 e=state.list[state.index];page=e.locked?(ready(e)?'review':'marks'):'exam'
 draw()
}
start().catch(err=>{$('app').textContent='保存領域を初期化できません。'+err.message})
