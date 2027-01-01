"""Run with python test_excel.py. Requires playwright, xlsxwriter, openpyxl, Chromium."""
import base64
import io
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import openpyxl
import xlsxwriter
from playwright.sync_api import sync_playwright, Error

with TemporaryDirectory() as tmp, sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page()
    page.set_content('<input type=file />')
    page.add_script_tag(path=str(Path(__file__).parent/'dist'/'excel.js'))
    sample = [['受験番号','答案','得点'],['001','',0]]
    sample[1][1]='納期 & <売上>\n=0'
    sample.append(['002','=5+1',4])
    raw = page.evaluate("""async sample=>{
        let file=book({結果:sample,履歴:[['項目'],['テスト']]});
        const data=await readBook(file);
        if(data[2][2]!=='4'||data[1][1]!==sample[1][1]) throw Error(JSON.stringify(data));
        return btoa(String.fromCharCode(...new Uint8Array(await file.arrayBuffer())));
    }""",sample)
    wb = openpyxl.load_workbook(io.BytesIO(base64.b64decode(raw)))
    assert wb.sheetnames==['結果','履歴']
    assert list(wb.active.values)==list(map(tuple,sample))
    assert wb.active['B3'].data_type=='s'
    print('PASS browser export, round trip, openpyxl verification')
    for target in ('shared', 'inline', 'formula'):
        f=Path(tmp)/(target+'.xlsx')
        if target=='inline':
            wb=openpyxl.Workbook()
            wb.active.append(sample[0])
            wb.active.append(sample[1])
            wb.save(f)
        else:
            with xlsxwriter.Workbook(f) as wb:
                sheet=wb.add_worksheet()
                sheet.write_row(0,0,sample[0])
                sheet.write_row(1,0,sample[1])
                if target=='formula':
                    sheet.write_formula(2,1,'=3+2')
        page.locator('input').set_input_files(str(f))
        try:
            rows=page.evaluate("async()=>readBook(document.querySelector('input').files[0])")
            assert target!='formula' and rows==[sample[0],list(map(str,sample[1]))], rows
        except Error as e:
            assert target=='formula' and '数式' in str(e), e
        print('PASS', target)
    browser.close()
