const fs=require('fs'),vm=require('vm'),assert=require('assert/strict')
let raw,dom={}
function tab(){let c=vm.createContext({structuredClone,window:{},location:{search:''},document:{addEventListener(){},getElementById(id){return dom[id]??={}}},localStorage:{getItem(){return raw},setItem(k,v){raw=v}},scrollTo(){},setTimeout,clearTimeout});return s=>vm.runInContext(s,c)}
let src=['cases','main'].map(n=>fs.readFileSync('old/app/'+n+'.js','utf8')).join('\n').replace('window.fixture=','const fixture=window.fixture=').replace('window.fixture.people','fixture.people')
;(async()=>{
let run=tab();run(src);run('create(2);create(2);openExam(0);draft()')
let a=JSON.parse(raw).list[0].qs[0]
for(let f of ['title','info','prompt','model','src'])dom[f]={value:f==='title'?'A変更':a[f]}
a.cs.forEach((c,n)=>{for(let f of ['name','max','full','part','zero','map','slide'])dom[f+n]={value:String(c[f]||'')}})
run('diff();home();openExam(1);commit()');console.log('P0-1 expected B unchanged; actual B',JSON.parse(raw).list[1].qs[0].title,run('q.v'))
run('create(1)');let b=tab();b(src);try{run('propose()')}catch(x){console.log('P0-2 expected no conflict; actual',x.message)}
b("e.people[0].texts[0]+='別解';propose()");console.log('P0-3 expected exception list; actual pending',b('left(e)'),b('all(e).filter(x=>x.state==="未採点").length'),dom.error.textContent)
console.log('P0-4 expected no warning; actual',b("flags({s:[1],z:['増収']},'売上が増加した。増収です')"))
try{await b("globalThis.readBook=async()=>[head(),['001','段落１\\n段落２','a\\tb']];incoming({})")}catch(x){console.log('P0-5 expected intact; actual',x.message)}
})()
