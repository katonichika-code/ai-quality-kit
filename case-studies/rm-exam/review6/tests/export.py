"""Independent oracle fixed before executing the Node export tests."""
from pathlib import Path
import openpyxl, json, subprocess

root=Path(__file__).resolve().parents[1]
folder=root/'evidence'
gold=['22122212','22212122','12012211','22222222','21122202','21211121','00000001','22112211','22212112','11111111','22222221','12222221']
totals=[14,14,10,16,12,11,1,12,13,8,15,14]
raw=json.loads(subprocess.check_output(['node','-e','global.window=global;require("./src/cases");console.log(JSON.stringify(fixture))'],cwd=root))

def rows(name):
    w=openpyxl.load_workbook(folder/(name+'.xlsx'),read_only=True)
    assert w.sheetnames==['得点','明細']
    s=list(w['得点'].values)
    d=list(w['明細'].values)
    w.close()
    return s,d[1:]

s,d=rows('sample24')
assert len(s)==13 and len(d)==96
ans=set()
for i,x in enumerate(gold):
    y=list(map(int,x))
    assert s[i+1]==(f'R-{i+1:03d}',sum(y[:4]),sum(y[4:]),totals[i],16)
    for j,p in enumerate(y):
        row=d[i*8+j]
        ans.add(row[5])
        assert row[:3]==('EX-12',3,s[i+1][0])
        assert row[4]==1 and row[6]==1 and row[7]==raw['people'][i]['texts'][j//4]
        assert row[9:12]==(raw['qs'][j//4]['cs'][j%4]['skill'],p,2)
        assert (row[12] or '')==raw['people'][i]['evidence'][j//4][j%4]
        assert row[14]==(2 if (i,j)==(0,2) else p)
assert len(ans)==24
print('PASS 12 participants, 24 unique answers, full scores, versions, 96 marks & quotes, original proposal and correction')

s,d=rows('shipping500')
assert len(s)==501 and len(d)==2500
assert s[0]==('受験番号','運賃改定','燃料費','稼働率','合計','満点')
ans=set()
for i in range(500):
    pid=f'{i+1:05d}'
    points=[i%4,i%2*2,(i%6)*2,(i+1)%2,(i+2)%3]
    assert s[i+1]==(pid,points[0],sum(points[1:3]),sum(points[3:]),sum(points),18)
    for j,p in enumerate(points):
        r=d[5*i+j]
        _,_,person,qid,v,aid,av,t,cid,title,x,cap,z,*_=r
        ans.add(aid)
        assert r[:3]==('EX-500',8,pid) and av==1 and aid
        assert qid==['fee','fuel','fuel','fleet','fleet'][j] and v==(2 if qid=='fuel' else 1)
        assert t==f'{qid}　回答 {pid}\n① 仕入単価\t20%上昇。\n\n② 月次の走行距離と単価を比較する。\n'+'運賃改定前後を便別に分け、交渉状況を確認する。'*12
        assert cid==['a','b','c','d','e'][j] and x==p and cap==[3,2,10,1,2][j]
        assert z==('仕入単価' if j in (0,2,3) else '走行距離')
        if j==2:
            assert title=='変動の計算'
assert len(ans)==1500
print('PASS 500 participants, leading zeros, 1500 answers, multiline/tab preservation, 2500 marks, 3 questions (reordered), 6 levels, version and all totals')
