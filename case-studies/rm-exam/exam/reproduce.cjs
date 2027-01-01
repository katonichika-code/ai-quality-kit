global.window=global
const read=n=>require('fs').readFileSync('before/dist/'+n+'.js','utf8')
Function(['cases','probes','domain','assessment'].map(read).join('\n')+`
let e=sample(),j=0,page,query,filter,val=()=> '確認',save=()=>{};
console.log('secondary',e.people.flatMap(p=>p.gs).filter(g=>g.b).length)
validateMark(e.people[0].texts[0],{scores:[2,2,2,2],quotes:Array(4).fill('粗')});console.log('粗 accepted')
let d=clone(e);d.cut=10;d.qs.forEach((q,i)=>q.cs=q.cs.slice(0,3-i).map(({skill,full,zero,part})=>({skill,full,zero,part})));try{validate(d)}catch(err){console.log('3+2 rejected',err.message,'cap',cap(d))}
e.ai={results:[1,2]};e.plans=[{entries:e.people.slice(0,2).map(p=>({id:p.id}))}];restartPerson().then(()=>console.log('after',e.people[0].gs,e.plans,e.ai))`)()
