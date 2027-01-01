"""Offline evaluation for the frozen bus question. No network entry point."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'ai'))
import run


def read(path):
    return run.load(Path(path).read_text(encoding='utf-8-sig'))


def build():
    q = read(HERE / 'q.json')
    q.update(id='bus', title='青葉観光の増車判断', v=1)
    for i, c in enumerate(q['criteria'], 1):
        c.update(id=f'c{i}', levels=[dict(points=j, text=t) for j,t in enumerate(c['levels'])])
    answers = [dict(id=f'a{i:02}', v=1, qid=q['id'], text=t)
               for i,t in enumerate(read(HERE / 'answers.json'), 1)]
    b = dict(mode='grade', examId='bus-lab', rev=1, questions=[q], answers=answers)
    b['jobId'] = hashlib.sha256(json.dumps(b, sort_keys=True).encode()).hexdigest()
    run.validate(b)
    return b


def assess(b, result):
    run.need(all(result[k] == b[k] for k in ('examId','rev','jobId'))
             and run.integer(result['rev']) and run.text(result['model']), '対象・版・モデル不正')
    ans = {a['id']:a for a in b['answers']}
    q = b['questions'][0]
    ids = [c['id'] for c in q['criteria']]
    refs = read(HERE / 'A.json')
    run.need(len(refs)==len(ans) and all(len(r['p'])==len(ids) for r in refs), '参照長不一致')
    ref = dict(zip(ans, (r['p'] for r in refs)))
    seen, valid, errors, flags = set(), {}, {}, set()
    quotes = hits = 0
    run.need(type(result['items']) is list, 'items形式')
    for item in result['items']:
        key = item['id']
        run.need(key in ans and key not in seen, '未知または重複答案ID')
        seen.add(key)
        a = ans[key]
        run.need(item['qid']==a['qid'] and all(run.integer(item[k]) and item[k]==v
                 for k,v in [('v',a['v']),('qv',q['v'])]), '対応または版不一致')
        if 'error' in item:
            errors[key] = 'error'
            continue
        try:
            for m in item['marks']:
                z = m['quote']
                if z or m['points']:
                    quotes += 1
                    hits += int(run.text(z) and z in a['text'])
            run.check_marks(q,a,{'marks':item['marks']})
        except (ValueError, KeyError, TypeError) as e:
            errors[key] = str(e)
            continue
        marks = {m['cid']:m for m in item['marks']}
        valid[key] = [marks[c]['points'] for c in ids]
        if any(m['uncertain'] for m in marks.values()):
            flags.add(key)
    bad = {k for k in valid if valid[k]!=ref[k]}
    delta = [x-y for k in valid for x,y in zip(valid[k],ref[k])]
    mae = sum(abs(sum(v)-sum(ref[k])) for k,v in valid.items())
    report = dict(model=result['model'], expected=len(ans), valid=len(valid),
                  missing=sorted(ans.keys()-seen), invalid=errors,
                  agreement=[delta.count(0),len(delta)], over=sum(d>0 for d in delta),
                  under=sum(d<0 for d in delta), major=sum(abs(d)>=2 for d in delta),
                  totalMAE=mae/len(valid) if valid else None, quotes=[hits,quotes],
                  detected=[len(bad & flags),len(bad)], extraFlags=sorted(flags-bad),
                  missed=sorted(bad-flags), differences={k:valid[k] for k in sorted(bad)})
    return report, valid


def metrics(path, model):
    meta = Path(str(path)+'.metrics.json')
    if not meta.exists():
        return None
    m = read(meta)
    run.need(m['model']==model, '計測モデル不一致')
    calls = m['calls']
    def total(values):
        return sum(values) if values and all(map(run.integer,values)) else None
    return dict(version=m['promptVersion'], calls=len(calls),
                served=sorted({c.get('servedModel','') for c in calls}),
                ms=total([c.get('elapsedMs') for c in calls]),
                **{k:total([c.get('usage',{}).get(k) for c in calls])
                   for k in ('prompt_tokens','completion_tokens','total_tokens')})


def variation(a,b):
    common = sorted(a.keys() & b.keys())
    ds = [abs(x-y) for k in common for x,y in zip(a[k],b[k])]
    return dict(paired=len(common), changed=[k for k in common if a[k]!=b[k]],
                itemChanges=[sum(d!=0 for d in ds),len(ds)],
                totalMAE=sum(abs(sum(a[k])-sum(b[k])) for k in common)/len(common) if common else None)


def selftest(b):
    rows = iter(read(HERE / 'B.json'))
    def fake(_):
        r = next(rows)
        marks = [dict(cid=c['id'],points=r['p'][i],quote=r['z'][i],
                      reason=r['r'][i],uncertain=r['u'])
                 for i,c in enumerate(b['questions'][0]['criteria'])]
        return dict(choices=[dict(finish_reason='stop', message=dict(content=json.dumps(dict(marks=marks))))])
    out, _ = run.process(b,'B-offline',fake)
    report, a = assess(b,out)
    assert len(a)==12 and next(rows,None) is None
    print('B replay only',json.dumps(report))
    items = out['items']
    for invalid in (items+[items[0]], [dict(items[0],id='unknown')], [dict(items[0],qv=2)]):
        try:
            assess(b,dict(out,items=invalid))
        except ValueError:
            continue
        raise AssertionError('ID/版検査失敗')
    items.pop()
    items[0]['marks'][0]['quote']='不正引用'
    items[1]['marks'][0]['points']=2
    items[1]['marks'][0]['quote']=b['answers'][1]['text']
    report, other = assess(b,out)
    assert report['missing']==['a12'] and 'a01' in report['invalid']
    assert variation(a,other)['itemChanges']==[1,20]
    print('PASS duplicate, unknown, version, missing, quote, simulated drift')


def main():
    parser = argparse.ArgumentParser()
    cmds = parser.add_subparsers(dest='cmd',required=True)
    cmds.add_parser('build').add_argument('path',type=Path)
    cmds.add_parser('score').add_argument('results',type=Path,nargs='+')
    cmds.add_parser('selftest')
    args = parser.parse_args()
    b = build()
    if args.cmd=='build':
        with args.path.open('x',encoding='utf8') as f:
            json.dump(b,f,ensure_ascii=False,indent=2)
    elif args.cmd=='selftest':
        selftest(b)
    else:
        first = None
        incomplete = False
        for path in args.results:
            report, scores = assess(b,read(path))
            report['metrics'] = metrics(path,report['model'])
            if first is None:
                first = scores
            else:
                report['vsFirst'] = variation(first,scores)
            print(path,json.dumps(report,ensure_ascii=False))
            incomplete |= len(scores)!=len(b['answers'])
        return 2 if incomplete else 0


if __name__=='__main__':
    sys.exit(main())
