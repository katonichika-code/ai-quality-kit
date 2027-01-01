"""python check.py (openpyxl, xlsxwriter)"""
import json,re
from pathlib import Path
import openpyxl as xl
import xlsxwriter as xw
P=Path(__file__).resolve().parent
def read(f):
    return (P.parent/f).read_text(encoding='utf8')
data=json.loads(read('tests/review.json'))
blind={a:[int(b),int(c)] for a,b,c in re.findall(r'^\| ([A-F]) \| [^|]+ \| [^|]+ \| (\d)・(\d) \|',read('evidence/blind.md'),re.M)}
records=[[a,t,i,j,*blind[a]] for a,t,i,j in data['答案と案']]
assert len(records)==len(blind)==6
def make(improved):
    file=P/('improved.xlsx' if improved else 'plain.xlsx')
    w=xw.Workbook(str(file))
    s=w.add_worksheet('採点')
    def fmt(bg,fg='#16354D',bold=False):
        return w.add_format(dict(font_name='Yu Gothic',font_size=11,bg_color=bg,font_color=fg,bold=bold,valign='vcenter',text_wrap=True,align='left'))
    head=fmt('#153951','#FFFFFF',True)
    base=fmt('#F0F5F8')
    inp=fmt('#E8F3FF','#145BA3')
    warn=fmt('#FFEAB9','#743800',True)
    bad=fmt('#FDDDDD','#901E22',True)
    for j,width in enumerate([9,52,13,13,13,13,12,12,14,15,15][:8+3*improved]):
        s.set_column(j,j,width)
    end=7+3*improved
    s.merge_range(0,0,0,end,'燃料費率の採点比較　｜　'+('改善表' if improved else '従来表'),head)
    s.set_row(0,32)
    for k,label in enumerate(['事例','問い','基準'],1):
        s.merge_range(k,0,k,end,label+'　'+data[label],base)
        s.set_row(k,42)
    s.merge_range(4,0,4,end,'青字は盲検評点。'+('差は盲検合計から候補合計を引いた値。　変更は各項目で判定。範囲外、空白、文字、小数は要確認。' if improved else ''),base)
    s.set_row(4,35)
    s.write_row(5,0,['答案','記述','候補 費率','候補 検証','盲検 費率','盲検 検証','候補計','盲検計']+(['差','費率判定','検証判定'] if improved else []),head)
    s.set_row(5,32)
    for n,row in enumerate(records,7):
        s.set_row(n-1,54)
        s.write_row(n-1,0,row[:4],base)
        s.write_row(n-1,4,row[4:],inp)
        a,b=sum(row[2:4]),sum(row[4:])
        for j,(f,res) in enumerate([(f'SUM(C{n}:D{n})',a),(f'SUM(E{n}:F{n})',b),(f'H{n}-G{n}',b-a)],6):
            if not improved and j==8: continue
            if improved and j>6: f=f'IF(COUNTIF(J{n}:K{n},"要確認")>0,"",'+f+')'
            s.write_formula(n-1,j,'='+f,base,res)
        if improved:
            for j,(old,new) in enumerate(['CE','DF']):
                x=new+str(n)
                f=f'=IFERROR(IF(AND(ISNUMBER({x}),{x}=INT({x}),{x}>=0,{x}<=2),IF({x}={old}{n},"一致","変更"),"要確認"),"要確認")'
                s.write_formula(n-1,9+j,f,base,'一致' if row[2+j]==row[4+j] else '変更')
    if improved:
        s.data_validation('E7:F12',dict(validate='integer',criteria='between',minimum=0,maximum=2,ignore_blank=False,error_type='stop',error_message='0、1、2 の整数を入力してください。'))
        for label,style in [('変更',warn),('要確認',bad)]:
            s.conditional_format('J7:K12',dict(type='cell',criteria='==',value='"'+label+'"',format=style))
    s.freeze_panes(6,1)
    s.set_landscape()
    s.fit_to_pages(1,1)
    w.close()
    return file
results={}
for mode in [False,True]:
    path=make(mode)
    s=xl.load_workbook(path).active
    values=xl.load_workbook(path,data_only=True).active
    delta=[]
    for n,row in enumerate(records,7):
        actual=list(values.values)[n-1]
        assert list(actual[:6])==row
        a,b=sum(row[2:4]),sum(row[4:])
        assert actual[6:8]==(a,b)
        if mode: assert actual[8]==b-a
        for j in (0,1):
            change=row[j+2]!=row[j+4]
            if change: delta.append([row[0],['費率','検証'][j],row[j+4]-row[j+2]])
            if mode: assert actual[j+9]==('変更' if change else '一致')
    rules=s.data_validations.dataValidation
    assert len(rules)==int(mode)
    if mode:
        r=rules[0]
        assert (r.type,r.formula1,r.formula2,r.showErrorMessage,r.allowBlank)==('whole','0','2',True,False)
        assert all(f'{x}{n}' in r for x in 'EF' for n in range(7,13))
        assert len(s.conditional_formatting)==1
    results[path.name]=dict(changes=delta,validation_cells=12*len(rules),item_flags=sum(c.data_type=='f' for row in s['J7:K12'] for c in row))
assert results['plain.xlsx']['changes']==results['improved.xlsx']['changes']
expected=json.loads(read('tests/expected.json'))
assert len(expected)==len(records)
results['blind_matches']=sum(a[4:]==b for a,b in zip(records,expected))
results['candidate_matches']=sum(a[2:4]==b for a,b in zip(records,expected))
(P/'checks.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print(results)
