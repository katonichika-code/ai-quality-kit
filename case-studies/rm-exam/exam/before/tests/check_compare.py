"""Offline protocol and error tests, no model invocation."""
from copy import deepcopy
from pathlib import Path
import json
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import compare as c

labels = ["数値","仮説","検証","提案"]
item = dict(id="synthetic-001", text="利益率が下がった。", q=dict(
    title="例", info="参考", prompt="読み取れる点は？", model="低下",
    cs=[dict(skill=k,full="完全",part="一部",zero="なし",task="課題SECRET",observe="観察SECRET")
        for k in labels]))
data = {"token":"token-SECRET","items":[item]}
base = [dict(skill=k, score=1, quote="利益率", reason="試験用の仮の理由") for k in labels]
def wrap(value):
    return {"choices":[{"finish_reason":"stop","message":{"content":json.dumps(value,ensure_ascii=False)}}]}

calls = []
def no_api(body):
    assert "SECRET" not in json.dumps(body,ensure_ascii=False) and item["id"] not in str(body)
    calls.append(body)
    if len(calls)<=2:
        rows = deepcopy(base)
        if len(calls)==2:
            rows[0]["score"],rows[1]["score"]=2,0
        return wrap(dict(ratings=rows))
    return wrap(dict(score=5,quote="下がった",reason="仮評価"))

ui, report = c.assess(data, "offline", 2, no_api)
assert len(calls)==4
assert ui == {"token":data["token"],"model":"offline","items":[dict(id=item["id"],
             scores=[1]*4,quotes=["利益率"]*4,reasons=["試験用の仮の理由"]*4)]}
r = report["items"][0]
assert r["analytic"]["spread"]==0 and r["unstableSkills"]==labels[:2] and r["meanDifference"]==-1
blank = deepcopy(data)
blank["items"][0]["text"]="［白紙］"
assert c.assess(blank, "offline",2,no_api)[0]["items"][0]["scores"]==[0]*4 and len(calls)==4
print("PASS 1回目返却・合計不変の観点差・総合差・ID等除外・白紙通信なし")

fails = []
def reject(label, f):
    try:
        f()
    except (TypeError, KeyError, ValueError):
        fails.append(label)
    else:
        raise AssertionError(label)

for change in (dict(score=3),dict(score=-1),dict(score=1.0),dict(score=True),dict(score="1"),
               dict(quote="利益が下がった"),dict(quote=""),dict(reason=" "),dict(skill="提案"),dict(extra=1)):
    rows=deepcopy(base)
    rows[0].update(change)
    reject(str(change),lambda:c.parse(item,"analytic",wrap(dict(ratings=rows))))
reject("観点欠落",lambda:c.parse(item,"analytic",wrap(dict(ratings=base[:-1]))))
reject("総合超過",lambda:c.parse(item,"holistic",wrap(dict(score=9,quote="利益率",reason="仮"))))
reject("重複キー",lambda:c.load('{"score":0,"score":1}'))
reject("キー不足",lambda:c.validate({"token":"x"}))
reject("ID重複",lambda:c.validate(dict(data,items=[item,item])))
reject("余剰キー",lambda:c.validate(dict(data,extra=1)))
reject("件数不足",lambda:c.validate(dict(data,items=[])))
reject("反復不足",lambda:c.assess(data,"offline",1,no_api))
reject("非有限",lambda:c.load('{"a":NaN}'))
response=wrap(dict(ratings=base))
response["choices"][0]["finish_reason"]="length"
reject("中断",lambda:c.parse(item,"analytic",response))
assert len(calls)==4
print("PASS 異常拒否",len(fails),"件")
