"""Synthetic authoring exercise. Python 3.10+, no model or network."""
from copy import deepcopy
import json

question = {
    "id":"Q1", "version":1,
    "case":"前期・今期の月商は各100百万円、期末売掛金は順に100、150百万円。",
    "prompt":"各期の期末売掛金を月商で割り、月単位で両期の値と変化を説明せよ。",
    "example":"1か月から1.5か月に延びた。",
    "rubric":{
        "N":{"label":"計算","levels":["両方誤り又は値なし","一方のみ正解","前期1か月・今期1.5か月の両方が正解。単位は共通でもよい"]},
        "D":{"label":"方向","levels":["方向が不明、逆、または数値の列挙のみ","長期化を言葉または矢印で明示。計算の誤りは別に評価"]}},
    "review":"数値だけの答案をどこまで認めるか合議する。"
}


def render(q):
    lines=[f"# {q['id']} / v{q['version']}", q['case'], q['prompt'],
           "## 解答例（他の正答も認める）",q['example']]
    for key, row in q['rubric'].items():
        lines.append(f"## {key} {row['label']}")
        lines.extend(f"- {i}点　{t}" for i,t in enumerate(row['levels']))
    return '\n'.join(lines)+'\n'


def impacted(old, new):
    if old['id'] != new['id']:
        raise ValueError("different question")
    keys=set(old['rubric'])|set(new['rubric'])
    if any(old[k]!=new[k] for k in ('case','prompt','example')):
        return keys
    return {k for k in keys if old['rubric'].get(k)!=new['rubric'].get(k)}


def exercise():
    draft=deepcopy(question)
    draft['review']='担当者が確認済み'
    assert not impacted(question,draft) and render(question)==render(draft)
    draft['version']=2
    draft['rubric']['D']['levels']=[
        '長期化の明示も両期の正しい値の明記もない、または短縮と記載',
        '長期化を言葉・矢印で示すか、前期と今期を明記し正しい値を順に列挙。ただし短縮と記載した場合は0点。計算の誤りは別に評価']
    assert impacted(question,draft)=={'D'}
    changed=deepcopy(draft)
    changed['case']+='追加資料あり。'
    assert impacted(draft,changed)=={'D','N'}
    # Scripted marks for the exercise, never operational decisions.
    old={'01':(2,1),'02':(2,1),'03':(2,1),'04':(1,1),'05':(0,1),'06':(2,0)}
    revised={**old,'06':(2,1)}
    assert all(old[k][0]==revised[k][0] for k in old)
    print(json.dumps({'review_candidates':len(old),'different_totals':
        [k for k in old if sum(old[k])!=sum(revised[k])]}))
    print(render(draft),end='')


if __name__=='__main__':
    exercise()
