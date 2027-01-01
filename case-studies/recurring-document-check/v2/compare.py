"""Offline comparison using only synthetic fixtures. Python 3.9+, Node for E."""
import csv, json, sys, subprocess
from pathlib import Path
from decimal import Decimal
from collections import Counter

base = Path(__file__).resolve().parent
fixtures = base / 'fixtures'
def read(path):
    with path.open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))

def key(item):
    return item['case'],item['id']

def score(pred, case):
    gold = {k:v for k,v in expected.items() if k[0]==case}
    cnt = Counter(key(row) for row in pred if row['case']==case)
    result = {key(row):row['status'] for row in pred if row['case']==case}
    ok = {'適合'}
    flagged = {'不備','矛盾'}
    valid = ok | flagged | {'資料不足','読取失敗','基準不明','専門判断','対象外','根拠不足','エラー'}
    risky = {k for k,v in gold.items() if v['重要']=='true' and v['期待状態'] in flagged}
    normal = {k for k,v in gold.items() if v['期待状態'] in ok}
    def got(k):
        return result[k] if cnt[k]==1 else ''
    print('case',case,'rows',len(gold),'once_nonblank',sum(bool(got(k)) for k in gold),
          'invalid_or_absent',sum(got(k) not in valid for k in gold),
          'extra',sum(cnt[k] for k in cnt if k not in gold),
          'duplicate_ids',sum(v>1 for v in cnt.values()),
          'exact',sum(got(k)==v['期待状態'] for k,v in gold.items()),
          'critical_pass',sum(got(k) in ok for k in risky),'of',len(risky),
          'critical_unflagged',sum(got(k) not in flagged for k in risky),'of',len(risky),
          'false_alarm',sum(got(k) in flagged for k in normal),'of',len(normal))

def simple_table(folder):
    # Purpose-built comparison for unique, flat, labelled values only.
    docs={}
    for file in (folder/'原本').glob('*.txt'):
        fields={}
        for line in file.read_text(encoding='utf8').splitlines():
            name, sep, value=line.partition('：')
            if sep:
                if name in fields:
                    raise ValueError('Nonunique key '+name)
                fields[name]=value
        docs[file.name]=fields
    def lookup(ref):
        file,name=ref.split('#',1)
        return docs[file].get(name)
    for r in read(folder/'基準.csv'):
        a,b=r['a'],r['b']
        if r['type']=='照合':
            x,y=lookup(a),lookup(b)
            status=('根拠不足' if None in (x,y) else '不備' if '' in (x,y)
                    else '適合' if x==y else '矛盾')
        elif r['type'] in ['上限','下限']:
            x,y=Decimal(docs['月次報告.txt'][a]),Decimal(b)
            status='適合' if (x<=y if r['type']=='上限' else x>=y) else '不備'
        else:
            raise ValueError(r['type'])
        yield dict(case='4',id=r['id'],status=status)

cases=['1','2','3','4']
expected={(i,r['id']):r for i in cases for r in read(fixtures/i/'期待.csv')}
if len(sys.argv)>1:
    pred=read(Path(sys.argv[1]))
    if any(row['case'] not in cases for row in pred):
        raise ValueError('Unknown case')
    for i in cases:
        score(pred,i)
else:
    print('Structured baseline, case 4 only')
    score(list(simple_table(fixtures/'4')),'4')
    print('E local engine')
    script="""const {judge}=require('./engine.js'), fs=require('node:fs');
    let data=JSON.parse(fs.readFileSync(0,'utf8'));
    console.log(JSON.stringify(data.flatMap(({i,rules,docs})=>rules.map(r=>({
       case:i,id:r.id,status:judge(r,docs).status
    })))));"""
    jobs=[dict(i=i,rules=read(fixtures/i/'基準.csv'),
               docs=[dict(name=p.name,text=p.read_text(encoding='utf8'))
                     for p in sorted((fixtures/i/'原本').glob('*.txt'))]) for i in cases]
    pred=json.loads(subprocess.check_output(['node','-e',script],input=json.dumps(jobs).encode(),cwd=base))
    for i in cases:
        score(pred,i)
