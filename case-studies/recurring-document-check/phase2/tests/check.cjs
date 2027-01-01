const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),assert=require('node:assert/strict'),XLSX=require('../app/vendor/xlsx.js')
const code=['legacy','core','data','io'].map(k=>fs.readFileSync('app/'+k+'.js','utf8')).join('\n')
vm.runInNewContext(code+'\n'+fs.readFileSync('tests/scenarios.js','utf8'),{fs,crypto,structuredClone,XLSX,assert,console})
