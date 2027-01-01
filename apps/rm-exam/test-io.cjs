'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
global.XLSX = require(process.env.XLSX_PATH ? path.resolve(process.env.XLSX_PATH) : './vendor/xlsx.js');
require('./io.js');
const {read,write,parse,csv} = global.Sheets;
const encode = s => new TextEncoder().encode(s).buffer;
const qs = Array.from({length:20}, (_,i) => ({id:'q'+i,title:'記述'+(i+1)}));
const map = {person:0,choice:1,questions:Object.fromEntries(qs.map(({id},i)=>[id,i+2]))};
const grid = [['受験者ID','得点',...qs.map(q=>q.title)]];
for (let i=1;i<=200;i++) grid.push([String(i).padStart(6,'0'),String(i%10),...qs.map((q,j)=>j===1?'［白紙］': '  '+i+'人目,「'+q.title+'」\n"例"  ')]);
const bytes = write({'答案':grid,'次のシート':[['参照しない']]});
assert.ok(bytes instanceof Uint8Array);
assert.equal(XLSX.read(bytes,{type:'array'}).SheetNames.length,2);
for(const g of [read(bytes.buffer), read(encode(csv(grid)))]) {
  assert.deepEqual(g,grid);
  const a = parse(g,map,qs);
  assert.equal(a.length,200);
  for (let i=0;i<a.length;i++) {
    assert.equal(a[i].person,grid[i+1][0]);
    assert.equal(a[i].choice,Number(grid[i+1][1]));
    assert.deepEqual(Object.values(a[i].texts),grid[i+1].slice(2));
  }
}
const validate = (row,m=map) => parse([grid[0],row],m,qs)[0];
assert.equal(validate(grid[1],{...map,choice:-1}).choice,0);
assert.equal(validate(grid[1].with(1,'２．５')).choice,2.5);
assert.throws(()=>validate(grid[1].with(0,'')),/ID/);
assert.throws(()=>parse([grid[0],grid[1],grid[1]],map,qs),/重複/);
assert.throws(()=>validate(grid[1].with(4,'　')),/白紙/);
assert.throws(()=>validate(grid[1],{...map,choice:0}),/重複/);
assert.throws(()=>validate(grid[1],{...map,questions:{}}),/指定/);
for (const v of ['-1','','NaN','１２abc']) assert.throws(()=>validate(grid[1].with(1,v)),/得点/);
assert.throws(()=>read(encode('ID,値\n001,"=NOW()"')),/数式/);
assert.throws(()=>read(encode('ID,値\n001,"abc')),/引用符/);
assert.throws(()=>read(Uint8Array.of(255,255)),/UTF-8/);
assert.equal(csv([['例']]).charCodeAt(0),0xfeff);
for(const v of ['=1',' +X','@foo','-2+5','\t1']) assert.equal(read(encode(csv([[v]])))[0][0],"'"+v);
const w = XLSX.utils.book_new(), sheet = XLSX.utils.aoa_to_sheet([['ID'],[12]]);
sheet.A2.z='00000';
XLSX.utils.book_append_sheet(w,sheet,'テスト');
const load = ()=>read(XLSX.write(w,{type:'array',bookType:'xlsx'}));
assert.equal(load()[1][0],'00012');
sheet.A2.f='6+6';
assert.throws(load,/数式/);
delete sheet.A2.v;
assert.throws(load,/数式/);
console.log('OK: XLSX + CSV 200 × 20, validation, formula rejection, CSV escaping');
