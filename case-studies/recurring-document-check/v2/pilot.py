"""Matched case workload comparison. No customer data required."""
import csv, sys, math, statistics as stats
from pathlib import Path
cols=['匿名ペアID','方式','受付実働分','再確認実働分','転記実働分','再鑑実働分','顧客実働分','経過時間分','追加照会回数','過剰依頼点数','重大誤通過','誤送付','後続受入']
def blank(path):
 with Path(path).open('x',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(cols)
  for i in range(1,31):
   for t in ['代替','提案']:w.writerow([f'T{i:02}',t]+['']*11)
def score(path):
 with Path(path).open(encoding='utf-8-sig') as f:
  rr=csv.reader(f)
  if next(rr)!=cols: raise ValueError('列を確認')
  pairs={}
  for row in rr:
   if len(row)!=len(cols):raise ValueError('列数を確認')
   k,t,*data=row
   if not k or t not in ['代替','提案'] or t in pairs.setdefault(k,{}):raise ValueError('IDか方式が不正・重複')
   vals=list(map(float,data))
   if any(not math.isfinite(x) or x<0 for x in vals) or any(not x.is_integer() for x in vals[6:]) or vals[-1]>1:raise ValueError('負数・非数・件数・受入フラグを確認')
   pairs[k][t]=vals
 if not pairs or any(len(v)!=2 for v in pairs.values()):raise ValueError('比較ペア不足')
 for t in ['代替','提案']:
  rows=[p[t] for p in pairs.values()]
  durations=sorted(r[5] for r in rows if r[-1])
  print(t,'対象',len(rows),'受入',len(durations),'受入済みの経過分 中央値・P90', (stats.median(durations),durations[math.ceil(len(durations)*.9)-1]) if durations else 'なし')
  print('全件の平均実働分',stats.mean(sum(r[:4]) for r in rows),'平均顧客分',stats.mean(r[4] for r in rows),'追加照会計',sum(r[6] for r in rows),'過剰点数計',sum(r[7] for r in rows))
  if any(r[8] or r[9] for r in rows):print('停止・調査が必要　重大誤通過または誤送付あり')
 if any(not v[-1] for p in pairs.values() for v in p.values()):print('未完了あり。短い処理時間を削減効果とみなさない')
def roi(n,minutes=5,adoption=.8,wage=6000,reuse=.6,per=30,fixed=40000):
 return round(n*adoption*(minutes*wage/60*reuse-per)-fixed)
if __name__=='__main__':
 if len(sys.argv)>1:score(sys.argv[1])
 else:
  for n in [1,10,100,200,500]:print(n,[roi(n,m) for m in [2,5,10]])
