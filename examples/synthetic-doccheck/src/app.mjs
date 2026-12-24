import { getRows, canExport, evidenceMatches, confirm, createCsv } from './domain.mjs';
const data = await (await fetch('./data/cases.json')).json();
const rows = getRows(data);
const $=id=>document.getElementById(id);
const selected=new Set();
let current=rows[0];
function list(){
  $('list').hidden=false;$('detail').hidden=true;
  render();
}
function render(){
  $('stats').innerHTML = ['受付件数 '+rows.length,'受付確認 '+rows.length,'確認済み '+rows.filter(r=>r.reviewed).length].map(s=>'<div class="stat">'+s+'</div>').join('');
  $('rows').innerHTML = rows.map(r=>`<article class="case" data-id="${r.id}"><h3>${r.name}</h3><div>受付番号 ${r.id}</div><div class="status">${r.decision}</div><div>AI判定：${r.decision}</div><p>${r.reviewed?'確認済み':'未確認'}</p><label><input type="checkbox" aria-label="${r.id} を選択" ${selected.has(r.id)?'checked':''}> 選択</label> <button class="open" aria-label="${r.id} の根拠確認">根拠確認</button></article>`).join('');
  for (const el of $('rows').children) {
    const r=rows.find(r=>r.id===el.dataset.id);
    el.querySelector('input').onchange=e=>e.target.checked?selected.add(r.id):selected.delete(r.id);
    el.querySelector('.open').onclick=()=>{current=r;detail()};
  }
}
function detail(){
  $('list').hidden=true;$('detail').hidden=false;
  $('detail').innerHTML=`<h2>根拠のご確認</h2><p>内容をご確認の上で確認ボタンを押してください。</p><div class="case"><h3>判定：${current.decision}</h3><p>${current.evidence?.quote??'根拠なし'}</p><p>${evidenceMatches(current,data)?'原本あり':'原本なし'}</p></div><div class="case"><h3>原本</h3>${data.documents[current.id].map((s,i)=>`<p>ページ ${i+1}：${s}</p>`).join('')}</div><button id="confirm">確認済みにする</button> <button id="back">一覧へ戻る</button>`;
  $('confirm').onclick=()=>{confirm(current,data);$('notice').textContent='確認を保存しました';list()};
  $('back').onclick=list;
}
$('listMode').onclick=list;
$('detailsMode').onclick=detail;
$('export').onclick=()=>{
 const picked=rows.filter(r=>selected.has(r.id));
 const csv=createCsv(picked);
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.download='results.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 $('notice').textContent='出力しました';
};
list();
