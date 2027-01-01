// Office Open XML, browser-only. Shared ZIP checks from excel.js.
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
function check(ok,message='PowerPoint の形式を確認してください。標準の .pptx ファイルのみ取り込めます。'){
  if(!ok)throw Error(message);
}
const all=(el,tag)=>Array.from(el.getElementsByTagNameNS('*',tag));
window.readPpt=async function readPpt(file){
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
    check(v(h)===0x04034b50&&len<8*1024*1024&&(budget-=len)>=0&&(method===0||method===8)&&!(u(p+8)&1));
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
  let budget=32*1024*1024
  const rows=[], notes=[], warnings=[]
  const order=await parse('ppt/presentation.xml')
  const rels=await parse('ppt/_rels/presentation.xml.rels')
  const lookup=new Map(all(rels,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]))
  const slides=all(order,'sldId')
  check(slides.length && slides.length<=100,'1〜100枚のスライドを指定してください。')
  const textOf=el=>all(el,'p').map(p=>all(p,'t').map(t=>t.textContent).join('')).filter(Boolean).join('\n').trim()
  for(const [i,s] of slides.entries()){
    const target=lookup.get(s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id'))
    check(target&&/^(?:\/ppt\/)?slides\/slide\d+\.xml$/.test(target))
    const path=target.startsWith('/')?target.slice(1):'ppt/'+target
    const slide=await parse(path)
    const n=i+1,prefix='スライド'+n+'　'
    for(const el of all(slide,'sp')){
      const txt=textOf(el)
      if(txt) notes.push(prefix+txt)
    }
    if(['pic','chart','oleObj','relIds','blip'].some(tag=>all(slide,tag).length))warnings.push(prefix+'画像・グラフ・埋込データは読み取れません。元資料を照合してください。')
    for(const [tableIndex,tbl] of all(slide,'tbl').entries()){
      const [head,...lines]=all(tbl,'tr').map(tr=>all(tr,'tc').map(textOf))
      if(!head||!/^項目名$|^採点項目$|^項目$/.test(head[0])||!/^満点$|^配点$/.test(head[1])||!/^満点(の)?基準$/.test(head[2])){
        warnings.push(prefix+'表の先頭3列が「項目名・満点・満点基準」と一致しないため未取込。')
        continue
      }
      const partial=head.findIndex(x=>/部分点/.test(x)),zero=head.findIndex(x=>/[0０]点/.test(x))
      if(head.length>3+Number(partial>=0)+Number(zero>=0))warnings.push(prefix+'未対応の列があります。原表を確認してください。')
      for(const [j,cols] of lines.entries()){
        const [name,points,full]=cols
        const max=Number(points?.normalize('NFKC').replace(/点$/,''))
        if(!name||!full||!Number.isSafeInteger(max)||max<1){
          warnings.push(prefix+'表の'+(j+2)+'行目は項目・満点・基準を確認できず未取込。')
          continue
        }
        rows.push([name,max,full,cols[partial]||'',cols[zero]||'',n,tableIndex+1,j+2])
        if(!cols[zero]||(max>1&&!cols[partial]))warnings.push(prefix+name+'の未記載の水準を補ってください。')
      }
    }
  }
  warnings.push('発表者ノート・マスター上の文字・図の内容は対象外です。脚注と例外は元スライドと照合してください。')
  if(!rows.length)throw Error(warnings.join(' ')+' 取り込める採点項目がありません。')
  return {rows,notes:notes.join('\n'),warnings}
}
})();
