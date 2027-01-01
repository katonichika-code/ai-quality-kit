// Isolated VM, extracts unchanged production functions by top-level names.
// No browser, no production state changes. Expectations declared below before invocation.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'), src=path.join(root,'prior-audit/source');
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
ctx.sample=sample; ctx.fresh=()=>structuredClone(sample);
function test(name,expected,body){try{let actual=vm.runInContext(body,ctx);assert.equal(actual,expected);console.log('PASS',name,'expected=',expected,'actual=',actual)}catch(e){console.log('FAIL',name,e.message);process.exitCode=1}}
test('baseline 202 ready',true,'c=fresh();valid()');
test('one missing output',false,'c=fresh();c.rows.pop();valid()');
test('one duplicate output, same row count',false,'c=fresh();c.rows[201]=clone(c.rows[0]);valid()');
test('one missing output + rule',false,'c=fresh();c.rows.pop();c.rules.pop();valid()');
test('duplicate base ID refused',true,'c=fresh();c.base[201]=clone(c.base[0]);try{run(c);false}catch(e){true}');
test('one stale rule version',false,'c=fresh();c.v=2;valid()');
test('one stale file version',false,'c=fresh();c.docs[0].v=1;valid()');
test('coordinated tamper of base + results + snapshot (no independent immutable manifest)',true,'c=fresh();c.rows.pop();c.rules.pop();c.base.pop();c.runs.at(-1).rows.pop();c.runs.at(-1).base.pop();valid()');
test('inject one thrown processing error; explicit and no finalize',true,'c=fresh();let original=computeExtra;computeExtra=(r,d)=>{if(r.id==="S-489")throw Error("audit");return original(r,d)};run(c);c.rows.length===202&&c.rows.filter(r=>r.auto.status==="処理失敗").length===1&&!valid()');
test('retry only failed, no duplication',true,'computeExtra=original;run(c,true);c.rows.length===202&&new Set(c.rows.map(r=>r.rule.id)).size===202&&valid()');
test('reordered file lines preserve outcomes',true,'c=fresh();c.docs[0].text=c.docs[0].text.split("\\n").reverse().join("\\n");run(c);c.rows.length===202&&c.rows.every(r=>r.auto.status==="適合")');
test('duplicate field catches ambiguity',true,'c=fresh();c.docs[0].text+="\\n点137：95";run(c);c.rows.filter(r=>r.auto.status==="矛盾").length===1&&!valid()');
test('empty PDF text is read failure',true,'c=fresh();c.docs[0].text="";run(c);c.rows.every(r=>r.auto.status==="読取失敗")&&!valid()');
