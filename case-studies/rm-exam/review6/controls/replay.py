"""Python fixture replay. Run with the project requirements installed."""
import json, csv
from pathlib import Path
import xlsxwriter
import openpyxl

root = Path(__file__).resolve().parent
def read(name):
    return json.loads((root.parent/'lab'/f'{name}.json').read_text(encoding='utf8'))
q, texts, A, B = map(read, ('q', 'answers', 'A', 'B'))
assert len(texts)==len(A)==len(B)==12
B[0]['p'][1]=2
B[0]['z'][1]='配車表を見て営業部長に最近の受注状況を聞く。'
B[0]['r'][1]='比較方法と聞き取りがともに具体的。'
B[0]['u']=False
(root/'input.json').write_text(json.dumps(B,ensure_ascii=False,indent=2),encoding='utf8')
diff=[sum(a['p'])-sum(b['p']) for a,b in zip(A,B)]
total=sum(sum(a['p']) for a in A)
assert diff==[-2]+11*[0]
for i,b in enumerate(B):
    assert all(z in texts[i] for z in b['z'])
def build(mode,name):
    path=root/f'{name}.xlsx'
    book=xlsxwriter.Workbook(path,{'strings_to_formulas':False})
    def style(color,bg='#FFFFFF',bold=False):
        return book.add_format(dict(font_name='Yu Gothic',font_size=10,font_color=color,bg_color=bg,bold=bold,text_wrap=True,valign='vcenter'))
    head=style('#FFFFFF','#16324E',True)
    ink=style('#122435','#F1F6FA')
    entry=style('#124CAD')
    calc=style('#00665B','#E6F6F1')
    alert=style('#972D12','#FFEBCC',True)
    def sheet(label,headers,widths):
        s=book.add_worksheet(label)
        s.hide_gridlines(2)
        s.set_landscape()
        s.fit_to_pages(1,0)
        s.freeze_panes(1,1)
        s.repeat_rows(0)
        s.write_row(0,0,headers.split(),head)
        s.set_row(0,32)
        for j,w in enumerate(widths):s.set_column(j,j,w)
        return s
    out=sheet('結果','答案ID 版 状態 採算 検証 得点 案合計 差（確定−案）',[12,9,14,10,10,10,12,20])
    guide=sheet('資料','区分 内容',[28,96])
    rows=[('方式',name+' ／ 架空答案。確定は参照評定Aの再現。青字は固定入力、緑は計算。'),('与件',q['info']),('設問',q['prompt']),('解答例',q['model'])]
    for c in q['criteria']:
        rows.extend((c['name']+f' ／ {k}点',level) for k,level in enumerate(c['levels']))
    rows.extend([('第2版・採算2点への追記','9.5万円は9万5千円と同義。'),('次回の改善メモ','答案1の「最近の受注状況」では比較対象が分からない。次回は記録の比較軸、相手、質問内容を分けて確認する。'),('試行・第1版','答案1の検証で2点の案を保留。原文引用の一致だけでは過大評価を検出できない。案の疑義は答案単位。空引用は該当記載なし。')])
    for r,(k,v) in enumerate(rows,1):
        guide.write(r,0,k,ink);guide.write(r,1,v,entry);guide.set_row(r,42+16*(len(v)//43))
    source=sheet('原案','答案ID 項目 原文 案点 案引用 案理由 疑義',[10,10,56,9,42,42,10])
    for i,(ans,b) in enumerate(zip(texts,B)):
        for j in range(2):
            r=2*i+j+1
            source.write_row(r,0,[i+1,j+1,ans,b['p'][j],b['z'][j],b['r'][j],int(b['u'])],entry)
            source.set_row(r,206)
    for ver in (1,2):
        s=sheet(f'第{ver}版','答案ID 項目 案点 案引用 案理由 疑義 初期状態 確定点 差 確定理由（答案全体） 状態 引用照合',[10,9,9,36,38,9,14,10,8,42,10,15])
        if mode:
            s.autofilter('A1:L25')
            s.data_validation('H2:H25',dict(validate='integer',criteria='between',minimum=0,maximum=2,error_type='stop'))
            s.conditional_format('I2:I25',dict(type='cell',criteria='!=',value=0,format=alert))
        for i,(a,b) in enumerate(zip(A,B)):
            for j in range(2):
                r=2*i+j+1;n=r+1
                s.set_row(r,145)
                data=[i+1,j+1,b['p'][j],b['z'][j],b['r'][j],int(b['u'])]
                for col,(src,val) in enumerate(zip('ABDEFG',data)):
                    if mode==2:
                        f=f"'原案'!{src}{n}"
                        s.write_formula(r,col,f'=IF({f}="","",{f})' if src=='E' else '='+f,calc,val)
                    else:s.write(r,col,val,entry)
                s.write(r,6,('再確認' if ver==2 else ('保留' if i==0 else '未確定')),alert if i==0 and ver==1 else ink)
                s.write(r,7,a['p'][j],entry)
                s.write_formula(r,8,f'=H{n}-C{n}',calc,a['p'][j]-b['p'][j])
                s.write(r,9,a['r'],entry)
                s.write(r,10,'確定',entry)
                z='一致' if data[3] else '記載なし'
                if mode:s.write_formula(r,11,f'=IF(D{n}="","記載なし",IF(ISNUMBER(FIND(D{n},\'原案\'!C{n})),"一致","不一致"))',calc,z)
                else:s.write(r,11,z,entry)
    for i,(a,b) in enumerate(zip(A,B)):
        r=i+1;n=r+1;k=2*r
        out.set_row(r,27)
        out.write_row(r,0,[r,2],ink)
        forms=[f'COUNTIF(\'第2版\'!K{k}:K{k+1},"確定")',f"'第2版'!H{k}",f"'第2版'!H{k+1}",f'SUM(D{n}:E{n})',f"SUM('第2版'!C{k}:C{k+1})",f'F{n}-G{n}']
        forms[0]=f'IF({forms[0]}=2,"確定","保留")'
        for c,(f,v) in enumerate(zip(forms,['確定',*a['p'],sum(a['p']),sum(b['p']),diff[i]]),2):
            out.write_formula(r,c,'='+f,calc,v)
    out.write(13,0,'合計',head)
    for c,l in enumerate('FGH',5):
        out.write_formula(13,c,f'=SUM({l}2:{l}13)',calc,[total,total-sum(diff),sum(diff)][c-5])
    out.set_row(13,30)
    book.close()
    wb=openpyxl.load_workbook(path,data_only=True)
    records=list(wb['結果'].values)
    assert records[-1][5:]==(total,total+2,-2)
    for i,(a,b) in enumerate(zip(A,B)):
        assert records[i+1]==(i+1,2,'確定',*a['p'],sum(a['p']),sum(b['p']),diff[i])
        for ver in (1,2):
            for j in range(2):
                row=[x.value for x in wb[f'第{ver}版'][2*i+j+2]]
                assert row[:3]==[i+1,j+1,b['p'][j]] and (row[3] or '')==b['z'][j]
                assert row[4:6]==[b['r'][j],int(b['u'])]
                assert row[7:11]==[a['p'][j],a['p'][j]-b['p'][j],a['r'],'確定']
                if ver==1 and not i: assert row[6]=='保留'
                if ver==2: assert row[6]=='再確認'
    with path.with_suffix('.csv').open('w',encoding='utf-8-sig',newline='') as file:
        csv.writer(file).writerows(records)
    print(name,records[-1][5:],sum(c.data_type=='f' for s in openpyxl.load_workbook(path) for line in s for c in line))
for mode,name in enumerate(('01_Excel想定','02_Excel改善','03_同一案Excel')):
    build(mode,name)
