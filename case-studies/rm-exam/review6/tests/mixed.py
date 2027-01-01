import collections.abc
from pptx import Presentation
from pptx.util import Inches as inch
from pptx.enum.shapes import MSO_SHAPE
from pathlib import Path
from io import BytesIO
from PIL import Image

p=Presentation();p.core_properties.author='Synthetic'
def slide(title, data):
    s=p.slides.add_slide(p.slide_layouts[6])
    s.shapes.add_textbox(0,0,inch(9),inch(1)).text=title
    t=s.shapes.add_table(len(data),len(data[0]),0,inch(1),inch(10),inch(3)).table
    for r,row in enumerate(data):
        for c,x in enumerate(row):
            t.cell(r,c).text=x
    return s
h=['項目名','満点','満点基準','部分点','0点基準']
slide('旧版　架空物流',[h,['運賃','5','前年と比較','金額のみ','記載なし']])
s=slide('改訂版　架空物流　合計６点',[['観点','満点条件','配点','０点','部分点','備考'],['運賃','単価を比較','３点','記載なし','1点 金額のみ','遠隔地は別扱い'],['合計','','4','','','']])
s.shapes.add_shape(MSO_SHAPE.RECTANGLE,inch(1),inch(5),inch(8),inch(1)).text='脚注 ※例外　船便も認める'
png=BytesIO()
Image.new('RGB',(8,8),'navy').save(png,'PNG')
png.seek(0)
s.shapes.add_picture(png,inch(1),inch(6),inch(.4),inch(.4))
slide('追補',[h,['燃費','1','改善策','', '無回答'],['未定','未定','調整中','','']])
slide('参考',[['番号','補足'],['1','積載率も参考']])
p.save(str(Path(__file__).with_suffix('.pptx')))
