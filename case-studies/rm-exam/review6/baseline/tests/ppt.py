import collections.abc
from pptx import Presentation
from pptx.util import Inches
from pathlib import Path
p=Presentation();p.core_properties.author='Synthetic'
for i in (1,2):
 s=p.slides.add_slide(p.slide_layouts[6])
 s.shapes.add_textbox(0,0,Inches(9),Inches(1)).text='架空運輸　例外　リース料も認める'
 t=s.shapes.add_table(2,5,0,Inches(2),Inches(9),Inches(2)).table
 for j,row in enumerate([['項目名' if i==2 else '旧様式','配点','満点基準','0点','注記'],['車両調達', '3点','月次支払額を試算','記述なし','例外あり']]):
  for k,x in enumerate(row):t.cell(j,k).text=x
p.save(str(Path(__file__).with_name('unseen.pptx')))
