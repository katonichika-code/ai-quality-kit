import json,re
from pathlib import Path
b=Path('baseline/tests')
data=json.loads((b/'review.json').read_text())
exp=json.loads((b/'expected.json').read_text())
ans=data['答案と案']
for (id,s,*marks),gold in zip(ans,exp):
 if marks!=gold:print(id,marks,gold,s)
print('candidate matches',sum(x==y for (*_,a,b),g in zip(ans,exp) for x,y in zip([a,b],g)), '/12')
