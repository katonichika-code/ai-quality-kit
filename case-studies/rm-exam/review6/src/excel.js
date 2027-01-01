// Offline XLSX exchange: single input worksheet, plain text or finite numbers only.
(() => {
'use strict';
const enc = new TextEncoder(), dec = new TextDecoder('utf-8', {fatal:true});
const table = Uint32Array.from({length:256},(_,v)=>{
  for(let n=0;n<8;n++) v=(v>>>1)^((v&1)?0xedb88320:0);
  return v;
});
function crc(bytes){
  let c=-1;
  for(const b of bytes)c=table[(c^b)&255]^(c>>>8);
  return (~c)>>>0;
}
function check(ok,message='Excel の形式を確認してください。標準の .xlsx ファイルのみ取り込めます。'){
  if(!ok)throw Error(message);
}
function zip(parts){
  const dir=[],out=[];
  let pos=0,central=0;
  for(const [path,content] of Object.entries(parts)){
    const name=enc.encode(path),bytes=enc.encode(content);
    const local=new DataView(new ArrayBuffer(30));
    local.setUint32(0,0x04034b50,true);
    local.setUint16(4,20,true);
    local.setUint16(12,33,true);
    local.setUint32(14,crc(bytes),true);
    local.setUint32(18,bytes.length,true);
    local.setUint32(22,bytes.length,true);
    local.setUint16(26,name.length,true);
    const record=new DataView(new ArrayBuffer(46));
    record.setUint32(0,0x02014b50,true);
    record.setUint16(4,20,true);
    new Uint8Array(record.buffer).set(new Uint8Array(local.buffer,4),6);
    record.setUint32(42,pos,true);
    out.push(local,name,bytes);
    dir.push(record,name);
    pos+=30+name.length+bytes.length;
    central+=46+name.length;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);
  end.setUint16(8,dir.length/2,true);
  end.setUint16(10,dir.length/2,true);
  end.setUint32(12,central,true);
  end.setUint32(16,pos,true);
  return new Blob([...out,...dir,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg='http://schemas.openxmlformats.org/package/2006/';
const types='application/vnd.openxmlformats-officedocument.spreadsheetml.';
const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll('\r','&#13;');
function col(n){return (n>26?col(Math.floor((n-1)/26)):'')+String.fromCharCode(65+(n-1)%26)}
function cell(value,ref,style){
  if(typeof value==='number'&&Number.isFinite(value))return '<c r="'+ref+'" s="'+style+'"><v>'+value+'</v></c>';
  const s=String(value??'');
  check(s.length<=32767&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s),'Excel に保存できない文字または長すぎる文字列があります。');
  return '<c r="'+ref+'" t="inlineStr" s="'+style+'"><is><t xml:space="preserve">'+xml(s)+'</t></is></c>';
}
window.book=sheets=>{
  const entries=Object.entries(sheets);
  check(entries.length);
  const parts={};
  let overrides='',links='',names='';
  entries.forEach(([name,rows],i)=>{
    check(name.length&&name.length<=31&&!/[\\/?*:\[\]]/.test(name),'シート名を確認してください。');
    const id=i+1,path='worksheets/sheet'+id+'.xml';
    names+='<sheet name="'+xml(name)+'" sheetId="'+id+'" r:id="r'+id+'"/>';
    links+='<Relationship Id="r'+id+'" Type="'+rel+'/worksheet" Target="'+path+'"/>';
    overrides+='<Override PartName="/xl/'+path+'" ContentType="'+types+'worksheet+xml"/>';
    const widths=[];
    const data=rows.map((row,r)=>{
      const cells=row.map((v,c)=>{
        widths[c]=Math.min(66,Math.max(widths[c]||12,String(v??'').replace(/[^ -~]/g,'xx').length+4));
        return cell(v,col(c+1)+(r+1),r?0:1);
      });
      return '<row r="'+(r+1)+'">'+cells.join('')+'</row>';
    }).join('');
    const columns=widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('');
    parts['xl/'+path]='<worksheet xmlns="'+main+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+(columns?'<cols>'+columns+'</cols>':'')+'<sheetData>'+data+'</sheetData>'+(widths.length&&rows.length>1?'<autoFilter ref="A1:'+col(widths.length)+rows.length+'"/>':'')+'</worksheet>';
  });
  parts['[Content_Types].xml']='<Types xmlns="'+pkg+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+types+'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="'+types+'styles+xml"/>'+overrides+'</Types>';
  parts['_rels/.rels']='<Relationships xmlns="'+pkg+'relationships"><Relationship Id="r1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  parts['xl/workbook.xml']='<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+names+'</sheets></workbook>';
  parts['xl/_rels/workbook.xml.rels']='<Relationships xmlns="'+pkg+'relationships">'+links+'<Relationship Id="styles" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>';
  parts['xl/styles.xml']='<styleSheet xmlns="'+main+'"><fonts count="2"><font><sz val="11"/><name val="Yu Gothic"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Yu Gothic"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF184E59"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return zip(parts);
};
const all=(el,tag)=>Array.from(el.getElementsByTagNameNS('*',tag));
const texts=el=>all(el,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
window.readBook=async file=>{
  check(file.size<=16*1024*1024,'ファイルは16MB以内に分割してください。');
  const buf=await file.arrayBuffer(),d=new DataView(buf);
  const u=i=>d.getUint16(i,true),v=i=>d.getUint32(i,true);
  let e=buf.byteLength-22;
  while(e>=0&&v(e)!==0x06054b50)e--;
  check(e>=0&&u(e+10)<2000);
  const paths=new Map();
  for(let i=0,p=v(e+16);i<u(e+10);i++){
    check(v(p)===0x02014b50);
    const path=dec.decode(new Uint8Array(buf,p+46,u(p+28)));
    check(!paths.has(path));
    paths.set(path,p);
    p+=46+u(p+28)+u(p+30)+u(p+32);
  }
  async function parse(path){
    const p=paths.get(path);
    check(p!==undefined);
    const h=v(p+42),len=v(p+24),method=u(p+10);
    check(v(h)===0x04034b50&&len<32*1024*1024&&(method===0||method===8)&&!(u(p+8)&1));
    let bytes=new Uint8Array(buf,h+30+u(h+26)+u(h+28),v(p+20));
    if(method===8){
      const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      bytes=new Uint8Array(len);
      let at=0;
      while(true){
        const {value,done}=await reader.read();
        if(done)break;
        check(at+value.length<=len);
        bytes.set(value,at);at+=value.length;
      }
      check(at===len);
    }
    check(bytes.length===len&&crc(bytes)===v(p+16));
    const s=dec.decode(bytes);
    check(!/<!DOCTYPE/i.test(s));
    const doc=new DOMParser().parseFromString(s,'application/xml');
    check(!all(doc,'parsererror').length);
    return doc;
  }
  const first=all(await parse('xl/workbook.xml'),'sheet')[0];
  check(first&&(!first.getAttribute('state')||first.getAttribute('state')==='visible'),'先頭に表示状態の答案シートを置いてください。');
  const id=first.getAttributeNS(rel,'id')||first.getAttribute('r:id');
  const link=all(await parse('xl/_rels/workbook.xml.rels'),'Relationship').find(t=>t.getAttribute('Id')===id);
  check(link&&link.getAttribute('Type').endsWith('/worksheet'));
  const target=link.getAttribute('Target');
  const sheet=await parse(target.startsWith('/')?target.slice(1):'xl/'+target);
  check(!all(sheet,'f').length,'数式のあるシートは読み込めません。値のみ貼り付けてください。');
  const strings=paths.has('xl/sharedStrings.xml')?all(await parse('xl/sharedStrings.xml'),'si').map(texts):[];
  const rows=[];
  for(const row of all(sheet,'row')){
    const values=[],seen=new Set();
    for(const c of all(row,'c')){
      const ref=c.getAttribute('r')?.match(/^([A-Z]{1,3})([1-9]\d*)$/);
      check(ref&&(!row.hasAttribute('r')||ref[2]===row.getAttribute('r')),'セルの位置を特定できません。');
      const index=ref?[...ref[1]].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0)-1:values.length;
      const type=c.getAttribute('t'),v=all(c,'v')[0]?.textContent??'';
      check(!seen.has(index),'同じ位置のセルが重複しています');seen.add(index);
      check(type!=='s'||/^\d+$/.test(v),'文字列の参照が壊れています');
      check(type!=='e','セルのエラーを解消してください。');
      let val=type==='s'?strings[Number(v)]:type==='inlineStr'?texts(c):v;
      check(val!==undefined);
      if(!val)continue;
      check(index<512&&values[index]===undefined);
      values[index]=val;
    }
    if(values.length)rows.push(Array.from(values,x=>x??''));
  }
  return rows;
};
})();
