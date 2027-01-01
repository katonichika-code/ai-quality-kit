"""Run with Python 3 and Node 18+. Optional --browser requires Playwright + Chromium."""
import argparse
import json
import pathlib
import shutil
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('case', type=pathlib.Path)
parser.add_argument('--browser', action='store_true')
args = parser.parse_args()
src = '\n'.join((args.case/'phase2'/'app'/f'{f}.js').read_text(encoding='utf-8')
                for f in ('legacy','core','io','data','actions'))
tests = r"""
async function start(){}
let c,index=0;
const notes=new Map(),cases=[],noop=()=>{},locate=noop,render=noop,openCase=noop,toast=noop,closeDlg=noop;
documents=noop;
const $=k=>k==='file'?{files:[]}:null,saveCase=async n=>{c=n};
const value=k=>({why:'数量と単位を確認',src:'出荷票',quote:'数量：10',dn:'検品票',
 text:doc('検品票','A','個').text,who:'再鑑担当'}[k]||'');
const out=[];
const D=documentOf;
const doc=(name,id='A',unit='箱',qty='10',date='2027-01-01')=>
 D(name,'種別：'+name+'\n識別：'+id+'\n単位：'+unit+'\n数量：'+qty+'\n適用日：'+date);
function create(b,docs,type='照合',important=false){
 const rules=parseGrid([gridHeaders,['1','出荷数量',type,'出荷票#数量',b,'箱',important?'重要':'通常','','識別']]);
 const x=caseOf('架空出荷',{id:'S',v:1,rules},docs);
 run(x);return x
}
function capture(test,x){
 const row=x.rows[0];
 out.push({test,refs:sourcesFor(x.book.rules[0],x.docs).map(d=>d.name),auto:row.auto.status,
   changed:row.changed,human:row.human?.value??null,verify:verify(x)});
}
for(const gap of ['',' ']){
 const ref='検品票'+gap+'#数量';
 capture('異なる識別 '+ref,create(ref,[doc('出荷票'),doc('検品票','B')]));
 capture('異なる単位 '+ref,create(ref,[doc('出荷票'),doc('検品票','A','個')]));
 capture('合計 +空白'+gap.length,create('内訳#数量+'+gap+'検品票#数量',
   [doc('出荷票'),doc('内訳','A','箱','7'),doc('検品票','A','個','3')],'合計'));
 c=create(ref,[doc('出荷票'),doc('検品票')],'照合',true);
 await saveJudgment(0);
 if(!verify(c))throw Error('初回の人手確認に失敗');
 await attach(1);await execute();
 capture('重要項目・単位差替 '+ref,c);
 if(verify(c)){await transition(1);await transition(2);}
 out.at(-1).phase=c.phase;
 out.at(-1).final=c.final?.[1][9]??null;
}
for(const id of ['A','未定','TBD','-'])capture('識別 '+id,create('検品票#数量',[doc('出荷票',id),doc('検品票',id)]));
capture('桁区切り',create('検品票#数量',[doc('出荷票','A','箱','1,000'),doc('検品票','A','箱','1000')]));
capture('適用日相違',create('検品票#数量',[doc('出荷票'),doc('検品票','A','箱','10','2027-01-02')]));
const iso=create('検品票#数量',[doc('出荷票'),doc('検品票'),D('別紙','有効')],'照合',true);
iso.rows[0].human={by:'担当',note:'確認済み',value:'適合',source:'出荷票',quote:'数量：10'};
iso.docs[2].v++;iso.docs[2].text='取消';run(iso);capture('未指定の別紙',iso);
const pair=caseOf('架空出荷',{id:'P',v:1,rules:['甲','乙'].map(id=>makeRule(id,'数量','照合',id+'出荷#数量',id+'検品#数量','箱',true,'','識別'))},
 ['甲出荷','甲検品','乙出荷','乙検品'].map(k=>doc(k)));
run(pair);
for(const row of pair.rows)row.human={by:'担当',value:'適合',note:'確認済み',source:row.id+'出荷',quote:'数量：10'};
pair.runs.at(-1).rows=copy(pair.rows);
pair.docs[1].v++;pair.docs[1].text=doc('甲検品','A','個').text;
run(pair);
out.push({test:'独立した二組・甲だけ単位変更',rows:pair.rows.map(r=>[r.id,r.auto.status,r.changed,r.human?.value??null])});
for(const raw of [false,true]){
 const m=mixed();
 if(raw){
   for(const d of m.docs){d.raw=new ArrayBuffer(1);d.parts=[{name:'1',text:d.text,empty:false}];}
   m.rows=[];m.runs=[];run(m);
 }
 const hist={};
 for(const r of m.rows)hist[r.auto.status]=(hist[r.auto.status]||0)+1;
 out.push({test:'mixed',raw,unique:new Set(m.rows.map(r=>r.id)).size,hist,counts:counts(m),
 bad:m.rows.filter(r=>r.auto.status==='不備').map(r=>r.id)});
}
return out
"""
body = 'async ()=>{\n'+src+'\n'+tests+'\n}'
node = 'const crypto=require("node:crypto");('+body+')().then(x=>console.log(JSON.stringify(x)))'
results = json.loads(subprocess.check_output(['node'],input=node.encode()))
for record in results:
    print(json.dumps(record,ensure_ascii=False))
if args.browser:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        page = browser.new_page()
        page.route('**/*', lambda r: r.fulfill(status=200,content_type='text/html',body='<title>test</title>'))
        page.goto('http://localhost/')
        assert page.evaluate(body) == results
        print('Chromium',browser.version,'matches Node')
        browser.close()
