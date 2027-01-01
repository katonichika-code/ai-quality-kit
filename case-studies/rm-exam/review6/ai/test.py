import json
import copy
import run
from pathlib import Path

q=dict(id='qid',v=3,title='運送業',info='運送費が6から12へ。',prompt='増加率を求め、追加資料を説明。',model='100％増。運賃表・輸送量の変化で要因を分ける。',
       criteria=[dict(id='calc',name='計算',levels=[dict(points=n,text=f'達成段階{n}') for n in range(0,11,2)]),
                 dict(id='ask',name='説明',levels=[dict(points=0,text='なし'),dict(points=1,text='あり')])])
a=dict(id='answersecret',qid='qid',v=4,text='100％増。\n運賃表\tを確認。')
b=dict(examId='examsecret',jobId='jobsecret',rev=8,mode='grade',questions=[q],answers=[a],brief='ignored')
m=[dict(cid='ask',points=1,quote='運賃表',reason='資料あり',uncertain=True),
   dict(cid='calc',points=10,quote='100％増。',reason='計算一致',uncertain=False)]
def response(value):
    return dict(choices=[dict(finish_reason='stop',message=dict(content=json.dumps(value)))],
                usage={'prompt_tokens':34,'completion_tokens':12})
def simulate(b, value):
    def send(req):
        assert req['model']=='TEST'
        assert not any(s in json.dumps(req) for s in ['examsecret','answersecret','jobsecret'])
        return response(value)
    return run.process(b,'TEST',send)
r, stats=simulate(b,{'marks':m})
i=r['items'][0]
assert i['marks']==m and i['qv']==3 and i['v']==4 and i['id']==a['id']
print('PASS variable ID order, 0/2/4/6/8/10, quotes, binding, key exclusion')
for label, marks in [('missing',m[:1]),('duplicate',m+m[:1]),('wrong ID',[m[0],dict(m[1],cid='Q')]),
                     ('bool',[m[0],dict(m[1],points=True)]),('gap',[m[0],dict(m[1],points=3)]),
                     ('bad quote',[m[0],dict(m[1],quote='10％増')]),('absent quote',[m[0],dict(m[1],quote='')]),
                     ('no reason',[m[0],dict(m[1],reason=' ')]),('wrong flag',[m[0],dict(m[1],uncertain=1)]),
                     ('other fields',[m[0],dict(m[1],exam='evil')])]:
    row=simulate(b,{'marks':marks})[0]['items'][0]
    assert 'error' in row and 'marks' not in row,label
    print('PASS rejected',label)
for label, bad in [('duplicate answer',dict(b,answers=[a,a])),('bad version',dict(b,answers=[dict(a,v=0)])),
                   ('wrong qid',dict(b,answers=[dict(a,qid='other')])),('dup criteria',dict(b,questions=[dict(q,criteria=q['criteria']*2)]))]:
    try:
        run.validate(bad)
        raise AssertionError(label)
    except ValueError:
        print('PASS rejected',label)

def fault(req):
    if '回答2' in req['messages'][1]['content']:
        raise TimeoutError
    return response({'marks':m})
out,stats=run.process(dict(b,answers=[a,dict(a,id='b',text='回答2'),dict(a,id='c',text='［白紙］')]),'TEST',fault)
assert len(stats['calls'])==2 and stats['errors']==2 and 'marks' in out['items'][0]
print('PASS mixed batch and blank exclusion')
draft=copy.deepcopy(q)
for k in ['id','v']: del draft[k]
for c in draft['criteria']:del c['id']
author=dict(b,mode='author',brief='試験案')
assert simulate(author,dict(question=draft,warnings=[]))[0]['question']==draft
print('PASS author')
draft['criteria'][0]['levels'][0]['points']=2
try:
    simulate(author,dict(question=draft,warnings=[]))
    raise AssertionError('duplicate levels')
except ValueError:
    print('PASS rejected duplicate levels')
for bad in ['{"x":1,"x":2}','{"x":NaN}']:
    try:
        run.load(bad)
        raise AssertionError('bad json')
    except ValueError:
        print('PASS invalid JSON')
