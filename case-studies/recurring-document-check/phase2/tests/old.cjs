// Isolated VM, extracts unchanged production functions by top-level names.
// No browser, no production state changes. Expectations declared below before invocation.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../audit'), src=path.join(root,'prior-audit/source');
const read=n=>fs.readFileSync(path.join(src,n),'utf8');
const extract=(file,name)=>{let s=read(file),i=s.indexOf('function '+name+'(');if(i<0)throw Error(name);let end=s.indexOf('\nfunction ',i+1);let x=s.slice(i,end<0?undefined:end); // find close at start of line
let k=x.indexOf('\n}'); if(k>=0)return x.slice(0,k+2);return x.split('\n')[0]};
let ctx=vm.createContext({structuredClone,console});
let code=read('engine.js')+'\n'+read('rows.js')+'\n'+
'const clone=structuredClone,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),unique=a=>[...new Set(a)],now=()=>"audit",soft=r=>r.auto.status==="適合"&&!r.rule.important,pending=r=>!r.human&&!soft(r)&&r.auto.status!=="対象外",final=r=>r.human?.value||r.auto.status;let c;\n'+
['compute','run','log','valid'].map(n=>extract('app.js',n)).join('\n')+'\n'+
['displayRules','buildRules','computeExtra','readyForReview','checkInputs','caseFlags','checkQuote','quoteTargets','requiredFiles'].map(n=>extract('studio.js',n)).join('\n');
vm.runInContext(code,ctx);
let sample=JSON.parse(fs.readFileSync(path.join(root,'evidence/B-record.json'),'utf8'));
const XLSX=require(path.join(src,'vendor/xlsx.js'))
Object.assign(ctx,{XLSX,unique:xs=>[...new Set(xs)],modal:(t,b)=>console.log(t,b.replace(/<[^>]+>/g,'')),btn:()=>'',esc:x=>x})
let s=read('app.js')
vm.runInContext([extract('app.js','make'),extract('app.js','submitCase'),extract('app.js','requestFix'),s.slice(s.indexOf('async function sheet'),s.indexOf('async function ingest'))].join('\n'),ctx)
vm.runInContext(`
const issues=c=>c.rows.filter(r=>pending(r)||final(r)==='不備')
let match={id:'M',label:'数量',type:'照合',a:'A#数量',b:'B#数量',important:true}
c=make({id:12,rules:[match],v:1},'数量','担当',[{name:'A',text:'数量：3\\n単位：箱'},{name:'B',text:'数量：3\\n単位：箱'}])
c.rows[0].human={value:'適合',note:'同じ箱単位',who:'担当'}
c.docs[1].text='数量：3\\n単位：個';c.docs[1].v++;run(c);console.log('1,2',JSON.stringify(c.rows),valid())
for(let [type,a,text] of [['含む','承認済','承認済の記載なし'],['含む','有効','無効（旧版では有効）'],['必須','氏名','氏名：記入予定']]){let auto=compute({type,a},[{name:'A',text}]);console.log(3,text,auto.status,pending({rule:{},auto}))}
c=make({id:3,v:1,rules:[{id:'1',type:'必須',a:'氏名'},{id:'2',type:'書類',a:'添付',when:'代理'}]},'受付','一次')
c.docs=[{name:'A',text:'氏名：合成'}];c.answers={'代理':2};run(c);console.log(4,c.rows.map(r=>r.auto.status));submitCase()
let w=XLSX.utils.book_new();for(let n of [100,110])XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet([['金額',n]]),'金額'+n);sheet({name:'x.xlsx',arrayBuffer:()=>XLSX.write(w,{type:'array',bookType:'xlsx'})}).then(x=>console.log(5,x))
c=make({id:2,v:1,rules:[{id:'Z',label:'規程',type:'条項',a:'例外',b:'A'},{id:'Y',label:'画像',type:'必須',a:'X#氏名'}]},'例','一次',[{name:'A',text:'例外'},{name:'X',text:''}]);requestFix()
`,ctx)
console.log('7 previous browser',fs.readFileSync(path.join(root,'evidence/tab-conflict.txt'),'utf8'))
console.log('8',sample.base.length,new Set(sample.base.map(r=>[r.type,r.b,r.important,r.when].join(' '))))
console.log('9 source calls', ['engine.js','app.js','clause.js','studio.js','flow.js'].map(n=>[n,/fetch|XMLHttpRequest|tesseract/.test(read(n))]))
