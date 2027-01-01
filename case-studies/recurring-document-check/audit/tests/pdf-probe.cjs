// Replay unchanged production readDoc() in Node, with the bundled PDF.js.
// Not browser UI, no OCR, test only synthetic files.
const fs=require('fs'),vm=require('vm'),path=require('path')
const root=path.resolve(__dirname,'..'),src=path.join(root,'prior-audit/source');
const pdfjsLib=require(path.join(src,'vendor/pdf.min.js'));
pdfjsLib.GlobalWorkerOptions.workerSrc=path.join(src,'vendor/pdf.worker.min.js');
const s=fs.readFileSync(path.join(src,'app.js'),'utf8');
const readDoc=s.slice(s.indexOf('async function readDoc('),s.indexOf('async function sheet('));
const judge=require(path.join(src,'engine.js')).judge;
const ctx=vm.createContext({pdfjsLib,console});
vm.runInContext(readDoc,ctx);
async function main(){
 for(const name of ['blue-strike.pdf','scan.pdf']){
  const raw=fs.readFileSync(path.join(root,'inputs',name));
  // Exact bytes supplied to production's PDF.getDocument; browser File shim.
  const text=await ctx.readDoc({name,size:raw.length,arrayBuffer:async()=>raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)});
  const result=judge({type:'上限',a:name+'#Quantity',b:'100'},[{name,text}]);
  console.log(JSON.stringify({name,text,result},null,2));
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
