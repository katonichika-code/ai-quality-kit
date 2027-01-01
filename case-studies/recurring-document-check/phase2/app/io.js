const gridHeaders=['ID','項目','方法','対象','条件','単位','重要度','適用条件','対象識別欄']
const gridRow=r=>[r.id,r.label,r.type,r.a,r.b,r.unit,r.important?'重要':'通常',r.when,r.identity||'']
function parseGrid(grid){
 let [head,...body]=grid
 let mapped=gridHeaders.map((s,i)=>head.findIndex(x=>[s,...(['項目ID','確認項目','判定方法','対象 A','条件 B','想定単位','重要','該当条件','識別欄'][i]||'').split('|')].includes(String(x).trim())))
 if(mapped[1]<0)throw Error('「項目」または「確認項目」列が必要です')
 return body.filter(a=>a.some(x=>String(x).trim())).map((row,i)=>{
 let [id,label,type,a,b,u,imp,w,identity]=mapped.map(k=>String(row[k]??'').trim())
 if(!methods.includes(type))return makeRule(id||'I'+(i+1),label,'専門判断',label,'','',true,w)
 return makeRule(id||'I'+(i+1),label,type,a,b,u,['重要','高','1'].includes(imp),w,identity)
 })
}
function propose(line,id){
 let m=line.match(/^(.+?)に記載された(.+?)が(.+?)の(.+?)と一致/)
 if(m)return makeRule(id,line,'照合',m[1]+'#'+m[2],m[3]+'#'+m[4],/額/.test(line)?'円':'',true)
 m=line.match(/^(.+?)の(.+?)(?:が|は)([\d.]+)(以下|以上)/)
 return m?makeRule(id,line,m[4]==='以下'?'上限':'下限',m[1]+'#'+m[2],m[3]):makeRule(id,line,'専門判断',line,'','',true)
}
const workbook=b=>XLSX.read(b,{type:'array'}), sheetGrid=(w,n)=>XLSX.utils.sheet_to_json(w.Sheets[n],{header:1,raw:false,defval:''})
function extractBook(w){
 return w.SheetNames.map(n=>{let sh=w.Sheets[n],g=sheetGrid(w,n);return {name:n,text:g.map(x=>x.join('\t')).join('\n'),merges:sh['!merges']?.length||0,empty:!g.flat().some(x=>String(x).trim())}})
}
async function ingestFile(f){
 if(f.size>12000000)throw Error('12 MB 以下のファイルを指定してください')
 let raw=await f.arrayBuffer(),name=f.name.replace(/\.[^.]+$/,''),parts=[],kind=f.name.split('.').pop().toLowerCase()
 if(kind==='pdf'){
 let pdf=await pdfjsLib.getDocument({data:new Uint8Array(raw.slice(0)),isEvalSupported:false}).promise
 for(let i=1;i<=pdf.numPages;i++){
 let p=await pdf.getPage(i),z=await p.getTextContent(),text=z.items.map(x=>x.str+(x.hasEOL?'\n':'')).join('')
 parts.push({name:i+' ページ',text,empty:!text.trim(),boxes:z.items.map(x=>[x.str,x.transform[4],x.transform[5],x.width,x.height])})
 }
 }else if(kind==='xlsx')parts=extractBook(workbook(raw))
 else if(['png','jpeg','jpg'].includes(kind))parts=[{name:'画像',empty:true,text:''}]
 else if(['txt','csv','tsv','md'].includes(kind))return {...documentOf(name,new TextDecoder('utf-8',{fatal:true}).decode(raw)),original:raw,kind}
 else throw Error('未対応の形式です')
 return {...documentOf(name,parts.map(x=>x.text).join('\n')),raw,kind,parts}
}
function exportFile(name,content){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function excel(rows,template){
 let w=template||XLSX.utils.book_new()
 if(template){
 let sh=w.Sheets[w.SheetNames[0]],g=sheetGrid(w,w.SheetNames[0])
 if(g[0]?.length!==rows[0].length||new Set(g[0]).size!==rows[0].length||!g[0].every(k=>rows[0].includes(k))||g.length>1)throw Error('先頭シートは出力と同じ見出しのみで用意してください。列順は任意です。')
 XLSX.utils.sheet_add_aoa(sh,rows.slice(1).map(r=>g[0].map(k=>r[rows[0].indexOf(k)])),{origin:'A2'})
 }else XLSX.utils.book_append_sheet(w,XLSX.utils.aoa_to_sheet(rows),'確認結果')
 return XLSX.write(w,{type:'array',bookType:'xlsx'})
}
async function bridge(action,payload){
 if(!['127.0.0.1','localhost'].includes(location.hostname))throw Error('接続版は同梱の bridge.py を起動してご利用ください。外部送信していません。')
 let res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('専用の接続サーバーを起動してください')
 let ans=await res.json();if(!res.ok)throw Error(ans.error);return ans
}
