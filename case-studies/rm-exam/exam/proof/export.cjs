const fs=require('fs')
global.scrollTo=()=>{}
global.fs=fs
global.window=global
global.location={search:'?test'}
let saved
global.localStorage={getItem:()=>saved,setItem:(key,v)=>saved=v}
global.document={addEventListener(){},getElementById(){return {}},querySelector(){return null}}
require('../app/cases.js')
require('../app/excel.js')
Function(fs.readFileSync('app/main.js','utf8')+`
create(1);propose()
pick(0,2,1);set(0,2,'z',fixture.people[0].evidence[0][2])
for(let n=0;n<2;n++){go(3,n,0,0);for(let j=0;j<12;j++)confirmOne(j)}
download=async b=>requireFS.writeFileSync('proof/result.xlsx',Buffer.from(await b.arrayBuffer()))
exportResult()
`.replace('requireFS','global.fs'))()
