"""Synthetic only. Python 3.10+. Compare independently keyed exam records."""
from statistics import mean

CAPS = (2, 1, 1, 2)


def indexed(rows, width):
    out = {}
    for run, person, question, version, scores in rows:
        key = (run, person, question, version)
        if not all(type(x) is str and x and x.strip() == x for x in key):
            raise ValueError("invalid key")
        if key in out:
            raise ValueError("duplicate")
        if len(scores) != width or any(type(x) is not int or x < 0 for x in scores):
            raise ValueError("missing or invalid score")
        if width == len(CAPS) and any(x > m for x, m in zip(scores, CAPS)):
            raise ValueError("out of range")
        out[key] = tuple(scores)
    if not out:
        raise ValueError("empty")
    return out


def audit(roster, first, second, final, choice, ledger):
    # One question in this exercise. Roster is fixed independently of the results.
    expected = set(roster)
    if not expected or len(expected) != len(roster):
        raise ValueError("roster")
    a, b, f, mc, table = [indexed(rows, width) for rows, width in
                           [(first,4),(second,4),(final,4),(choice,1),(ledger,1)]]
    if any(set(data) != expected for data in (a,b,f,mc,table)):
        raise ValueError("missing, unexpected or wrong version")
    gaps = [abs(sum(a[k])-sum(b[k])) for k in expected]
    return dict(n=len(expected), total_agree=gaps.count(0),
                mean_absolute_gap=mean(gaps),
                hidden=sum(a[k]!=b[k] and sum(a[k])==sum(b[k]) for k in expected),
                by_item=[sum(a[k][i]!=b[k][i] for k in expected) for i in range(4)],
                corrected_from_first=sum(a[k]!=f[k] for k in expected),
                wrong_total=sorted(k[1] for k in expected if sum(f[k])+mc[k][0]!=table[k][0]))


if __name__ == "__main__":
    roster=[('demo', f'{n:02}', 'Q1', 'v1') for n in range(1,7)]
    def rows(values):
        return [(*k,v) for k,v in zip(roster,values,strict=True)]
    final=rows([(2,1,1,2),(2,1,0,2),(2,1,1,2),(1,1,1,1),(0,1,0,0),(2,0,1,1)])
    a=final.copy()
    a[1]=(*roster[1],(2,1,1,1))
    b=final.copy()
    b[5]=(*roster[5],(2,1,1,1))
    mc=rows([(31,),(34,),(35,),(30,),(36,),(33,)])
    ledger=rows([(37,),(39,),(41,),(34,),(37,),(37,)])
    def run(sheet):
        return audit(roster,a,b,final,mc,sheet)
    ok=run(ledger[::-1])
    assert ok==dict(n=6,total_agree=5,mean_absolute_gap=1/6,hidden=1,
                    by_item=[0,1,1,1],corrected_from_first=1,wrong_total=[])
    swapped=rows([(39,),(37,),(41,),(34,),(37,),(37,)])
    assert run(swapped)['wrong_total']==['01','02']
    for broken in [ledger[:-1],ledger[:-1]+[ledger[0]],
                   [('other','01','Q1','v1',(37,))]+ledger[1:],
                   [('demo','01','Q1','v2',(37,))]+ledger[1:],
                   [(*roster[0],(None,))]+ledger[1:]]:
        try:
            run(broken)
        except ValueError:
            continue
        raise AssertionError('invalid input accepted')
    print(ok)
    print('swapped totals:',run(swapped)['wrong_total'])
    print('missing / duplicate / other run / version mismatch / blank rejected')
