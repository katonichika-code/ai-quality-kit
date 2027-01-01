"""Offline fixtures only. No requests are sent."""
import sys
import json
from pathlib import Path
from copy import deepcopy
from unittest.mock import patch

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
import ai

data=ai.clean(ai.parse((here/'input.json').read_bytes()))
response=ai.parse((here/'response.json').read_bytes())
with patch('ai.build_opener',side_effect=AssertionError('network forbidden')):
    assert [r['score'] for r in ai.evaluate(data,response)]==[4,1]
    body=ai.request_body(data)
    assert body['store'] is False and body['response_format']['json_schema']['strict']
    assert json.loads(body['messages'][1]['content'])==data
    print('PASS 正常応答・送信予定データ')
    def blocked(name,func):
        try:
            func()
        except ValueError:
            print('PASS 拒否',name)
        else:
            raise AssertionError(name)
    for name,change in [
        ('観点不足',lambda r:r.pop()),
        ('観点過剰',lambda r:r.append(r[0])),
        ('順序違い',lambda r:r.reverse()),
        ('重複',lambda r:r[1].update(index=0)),
        ('偽引用',lambda r:r[0].update(quote='本文にはない')),
        ('加点時の空引用',lambda r:r[0].update(quote='')),
        ('引用の再利用',lambda r:r[0].update(quote='入金予定')),
        ('範囲外',lambda r:r[0].update(level=3)),
        ('真偽値',lambda r:r[0].update(level=True)),
        ('理由なし',lambda r:r[0].update(reason=' ')),
        ('余計な点数',lambda r:r[0].update(score=5)),
    ]:
        bad=deepcopy(response)
        msg=bad['choices'][0]['message']
        content=ai.parse(msg['content'])
        change(content['items'])
        msg['content']=json.dumps(content)
        blocked(name,lambda:ai.evaluate(data,bad))
    for name,change in [('応答の途中終了',{'finish_reason':'length'}),('拒否応答',{'message':{'refusal':'refused'}})]:
        bad=deepcopy(response)
        bad['choices'][0].update(change)
        blocked(name,lambda:ai.evaluate(data,bad))
    blocked('JSON重複キー',lambda:ai.parse('{"key":1,"key":2}'))
    blocked('無回答',lambda:ai.clean(dict(data,text=' ')))
    bad=deepcopy(data)
    bad['q']['criteria'][1]['max']=1
    blocked('不正配点',lambda:ai.clean(bad))
