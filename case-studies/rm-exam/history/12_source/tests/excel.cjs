// Run with Node 22+ and Python (openpyxl, xlsxwriter).
// Node lacks a DOM parser. minidom supplies only the DOM calls used in the XLSX reader.
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'rm-xlsx-'));
global.window=global;
global.DOMParser=class {
 parseFromString(value){
   const tree=JSON.parse(execFileSync('python',['-c',`
from xml.dom import minidom
import sys,json
def node(n):
    return dict(localName=n.localName,attrs=dict(n.attributes.items()),textContent=''.join(t.data for t in n.childNodes if t.nodeType==3),children=[node(t) for t in n.childNodes if t.nodeType==1])
print(json.dumps(node(minidom.parseString(sys.stdin.read()).documentElement)))`],{input:value}));
   function fill(t,parent){
     t.parentNode=parent;
     t.getAttribute=k=>t.attrs[k];
     t.getAttributeNS=(ns,k)=>t.attrs['r:'+k];
     t.getElementsByTagNameNS=(ns,k)=>t.children.flatMap(c=>[...(c.localName===k?[c]:[]),...c.getElementsByTagNameNS(ns,k)]);
     t.children.forEach(c=>fill(c,t));
     return t;
   }
   return fill(tree);
 }
};
require('../dist/excel.js');
(async()=>{
 const sample=[['受験番号','答案','得点'],['001','納期 & <売上>\n=0',0],['002','=5+1',4]];
 const file=book({結果:sample,履歴:[['項目'],['テスト']]});
 fs.writeFileSync(path.join(tmp,'result.xlsx'),Buffer.from(await file.arrayBuffer()));
 assert.deepEqual(await readBook(file),sample.map(r=>r.map(String)));
 execFileSync('python',['-c',`
import openpyxl,xlsxwriter,sys,json
sample=json.load(sys.stdin)
w=openpyxl.load_workbook('result.xlsx')
assert w.sheetnames==['結果','履歴']
assert w.active['B3'].data_type=='s'
assert list(w.active.values)==list(map(tuple,sample))
wb=openpyxl.Workbook()
for r in sample[:2]:wb.active.append(r)
wb.save('inline.xlsx')
for name in ['shared','formula']:
 with xlsxwriter.Workbook(name+'.xlsx') as w:
  s=w.add_worksheet()
  for i,r in enumerate(sample[:2]):s.write_row(i,0,r)
  if name=='formula':s.write_formula(2,1,'=5+1')
`],{input:JSON.stringify(sample),cwd:tmp});
 console.log('PASS XLSX round trip, openpyxl verification');
 const read=name=>readBook(new Blob([fs.readFileSync(path.join(tmp,name+'.xlsx'))]));
 for(const name of ['inline','shared']){
   assert.deepEqual(await read(name),sample.slice(0,2).map(r=>r.map(String)));
   console.log('PASS',name);
 }
 await assert.rejects(()=>read('formula'),/数式/);
 await assert.rejects(()=>readBook(new Blob(['damaged'])),/Excel/);
 console.log('PASS formula rejection and invalid file');
})().finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));
