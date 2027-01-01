// Actual request and response adapters. The model transport returns scripted answers.
const fs=require('node:fs'),assert=require('node:assert/strict')
global.window=global
const {D,Demo}=Function(['cases','domain','demo'].map(f=>fs.readFileSync('src/'+f+'.js','utf8')).join('\n;')+';return {D:Domain,Demo}')()
const e={id:'bridge',rev:1,qs:Demo.questions(),answers:[],people:[],runs:[]}
D.roster(e,fixture.people.map(p=>p.id),fixture.people.map(p=>[p.id,...p.texts]),e.qs.map(q=>q.id))
e.job=D.job(e);e.rev++
const packet=D.request(e)
assert(!JSON.stringify(packet).includes('R-001'))
const reply=require('node:child_process').execFileSync('python3',['-B','-c',`
import sys,json
from ai import run
req=json.load(sys.stdin)
def fake(payload):
    p=json.loads(payload['messages'][1]['content'])
    assert 'jobId' not in p and 'answer' in p
    marks=[dict(cid=c['id'],points=0,quote='',reason='接続検査用の0点',uncertain=True) for c in p['criteria']]
    return dict(choices=[dict(finish_reason='stop',message=dict(content=json.dumps({'marks':marks})))])
out,metrics=run.process(req,'接続検査用の模擬応答',fake)
print(json.dumps(out))
`],{input:JSON.stringify(packet)})
D.apply(e,JSON.parse(reply))
for(let a of e.answers){
 if(a.text.trim()==='［白紙］')assert.equal(a.state,'未採点')
 else {assert.equal(a.state,'確認待ち');assert.throws(()=>D.approve(a,e.qs.find(q=>q.id===a.qid)))}
}
assert.throws(()=>D.release(e))
console.log('PASS JS → Python mock transport → JS, manual decision required',e.answers.length)
