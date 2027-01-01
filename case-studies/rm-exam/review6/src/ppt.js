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
  const textOf=el=>all(el,'p').map(p=>Array.from(p.getElementsByTagNameNS('*','*'))
    .map(t=>t.localName==='t'?t.textContent:t.localName==='br'?'\n':'').join('')).join('\n').trim()
  const norm=x=>(x||'').normalize('NFKC').replace(/\s/g,'')
  const seen=new Map()
  for(const [i,s] of slides.entries()){
    const target=lookup.get(s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id'))
    check(target&&/^(?:\/ppt\/)?slides\/slide\d+\.xml$/.test(target))
    const path=target.startsWith('/')?target.slice(1):'ppt/'+target
    const slide=await parse(path)
    const n=i+1,prefix='スライド'+n+'　'
    const shapes=all(slide,'sp').map(textOf)
    const old=shapes.some(x=>/^(?:【|\[)?(?:旧版|旧資料|改訂前|廃止版|使用禁止)/.test(norm(x)))
    const hidden=/^(0|false)$/.test(slide.documentElement.getAttribute('show'))
    if(old||hidden)warnings.push(prefix+(old?'旧版の可能性':'非表示')+'。表は未取込。原文から採用版を確認してください。')
    else if(shapes.some(x=>/改訂|新版|変更後/.test(x)))warnings.push(prefix+'改訂の記載あり。採用版を確認してください。')
    const totals=[]
    for(const [k,txt] of shapes.entries()){
      if(!txt)continue
      const loc=prefix+'図形'+(k+1)+'　'
      notes.push(loc+txt)
      if(/脚注|例外|別解|但し|ただし|※|除外|認める/.test(txt))warnings.push(loc+'脚注・例外の適用範囲を確認してください。')
      for(const m of norm(txt).matchAll(/(?:総配点|総計|合計|満点)[:=]?(\d+)点/g))totals.push([loc,Number(m[1])])
    }
    if(shapes.some(Boolean))warnings.push(prefix+'図形の文字は原文のみ保存。採点項目には未反映です。')
    if(['pic','chart','oleObj','relIds','blip','graphicData'].some(tag=>all(slide,tag).some(el=>tag!=='graphicData'||!all(el,'tbl').length)))warnings.push(prefix+'画像・グラフ・埋込データは読み取れません。元資料を照合してください。')
    let slideSum=0
    for(const [tableIndex,tbl] of all(slide,'tbl').entries()){
      const place=prefix+'表'+(tableIndex+1)+'　'
      const data=all(tbl,'tr').map(tr=>all(tr,'tc').map(textOf))
      data.forEach((r,j)=>notes.push(place+(j+1)+'行目　'+r.join(' ｜ ')))
      if(old||hidden)continue
      const [head=[],...lines]=data
      const patterns=[/^(項目名|採点項目|項目|評価項目|観点)$/, /^(満点|配点|点数)(\(点\))?$/, /^(満点(の)?基準|満点条件|満点時の基準)$/, /^部分点((の)?基準|条件)?$/, /^(0|零)点((の)?基準|条件)?$/]
      const map=patterns.map(re=>head.flatMap((x,k)=>re.test(norm(x))?[k]:[]))
      if(map.some((m,k)=>m.length>1||k<3&&!m.length)||!lines.length){
        warnings.push(place+'未対応の書式・列重複・空表のため未取込。項目名・満点・満点基準を確認してください。')
        continue
      }
      const indices=map.flat()
      head.forEach((x,k)=>{if(!indices.includes(k))warnings.push(place+(k+1)+'列目「'+x+'」は未対応。原文を確認してください。')})
      let sum=0
      const sums=[]
      for(const [j,cols] of lines.entries()){
        const loc=place+(j+2)+'行目　'
        const [name,points,full,part,zero]=map.map(([k])=>cols[k]||'')
        const val=points.normalize('NFKC').replace(/\s*点$/,'').trim()
        const max=/^\d+$/.test(val)?Number(val):NaN
        if(cols.some(x=>/例外|脚注|別解|※|ただし/.test(x)))warnings.push(loc+'脚注・例外を原文と照合してください。')
        if(/^(合計|総計|計|総配点|小計)$/.test(norm(name))){
          if(norm(name)==='小計'||!Number.isSafeInteger(max))warnings.push(loc+'小計または合計を手動で照合してください。')
          else sums.push([loc,max])
          continue
        }
        if(cols.length!==head.length||!name||!full||!Number.isSafeInteger(max)||max<1||max>10000){
          warnings.push(loc+'列数・項目・満点・基準を確認できず未取込。')
          continue
        }
        if(seen.has(norm(name)))warnings.push(loc+name+' は '+seen.get(norm(name))+'と重複。改訂前後の二重計上を確認してください。')
        else seen.set(norm(name),loc)
        rows.push([name,max,full,part,zero,n,tableIndex+1,j+2])
        sum+=max
        if(!zero||(max>1&&!part))warnings.push(loc+name+'の未記載の水準を補ってください。')
        if(part)warnings.push(loc+(max===1?'部分点は未反映です。':'部分点の点数を確認してください。'))
      }
      slideSum+=sum
      for(const [loc,value] of sums)if(value!==sum)warnings.push(loc+'合計不一致。記載 '+value+'点、表の取込分 '+sum+'点。')
    }
    for(const [loc,value] of totals)if(value!==slideSum)warnings.push(loc+'合計不一致。記載 '+value+'点、スライドの取込分 '+slideSum+'点。')
  }
  warnings.push('発表者ノート・マスター上の文字・図の内容は対象外です。脚注と例外は元スライドと照合してください。')
  if(!rows.length)throw Error(warnings.join(' ')+' 取り込める採点項目がありません。')
  return {rows,notes:notes.join('\n'),warnings}
}
})();
