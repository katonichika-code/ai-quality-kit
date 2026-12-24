import {receipts,initial,eligible,change,exportCsv} from './domain.mjs';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let state=initial(), selected=receipts[0].id, filter='すべて';
const drafts=new Map();
const klass=s=>['一致','確認済み'].includes(s)?'ok':['差異あり','要確認','保留'].includes(s)?'warn':s==='未処理'?'bad':'';
function render(){
 const text=$('search').value.trim().toLowerCase();
 const visible=receipts.filter(r=>(filter==='すべて'||state.get(r.id).status===filter)&& (r.id+' '+r.name).toLowerCase().includes(text));
 if(!visible.some(r=>r.id===selected))selected=visible[0]?.id??null;
 $('summary').textContent=receipts.length+'件の受付 · '+[...state.values()].filter(x=>x.status==='未確認').length+'件未確認';
 $('rows').innerHTML=visible.map(r=>{const d=state.get(r.id);return '<tr class="'+(r.id===selected?'active':'')+'"><td><button class="select-row" data-id="'+r.id+'" '+(r.id===selected?'aria-current="true"':'')+'>'+esc(r.id)+'<span class="sub">'+esc(r.name)+'　'+esc(r.received)+'</span></button></td><td class="state '+klass(r.ai)+'">'+esc(r.ai)+'</td><td class="state '+klass(d.status)+'">'+d.status+'</td></tr>'}).join('');
 $('empty').hidden=visible.length>0;
 $('rows').querySelectorAll('button').forEach(b=>b.onclick=()=>{selected=b.dataset.id;render();if(matchMedia('(max-width: 720px)').matches){$('detail-heading')?.focus()}else{[...$('rows').querySelectorAll('button')].find(x=>x.dataset.id===selected)?.focus()}});
 $('export').disabled=![...state.values()].some(x=>x.status==='確認済み');
 const r=receipts.find(x=>x.id===selected); if(!r){$('detail').innerHTML='<h2>書類を選択してください</h2><p>検索条件を変更すると書類を表示できます。</p>';return;} const d=state.get(r.id);
 $('detail').innerHTML='<div class="detail-top"><div><p class="detail-meta">'+r.id+' / '+esc(r.document)+'</p><h2 id="detail-heading" tabindex="-1">'+esc(r.name)+'</h2><p class="detail-meta">受付 '+r.received+'</p></div><span class="state '+klass(d.status)+'">'+d.status+'</span></div><div class="columns"><div><h3>確認依頼</h3><p class="requested">確認金額 '+esc(r.requested)+'</p><h3 style="margin-top:18px">提出書類の記載</h3><div class="paper">'+esc(r.source)+'</div><p class="rule">合成原本 · 1ページ</p></div><div><h3>AIの照合結果</h3><p class="state '+klass(r.ai)+'">'+esc(r.ai)+'</p><p class="muted">'+esc(r.note)+'</p>'+(r.quote?'<blockquote class="evidence">'+esc(r.quote)+'</blockquote>':'')+'</div></div><div class="actions"><h3>担当者の確認</h3><p class="muted">'+(eligible(r)?'依頼金額と原本を照合して確認を記録します。差異解消や後工程の承認は別途行います。':'確認に必要な情報が揃っていません。保留できます。')+'</p><div style="margin-top:12px"><label for="reason">保留理由（保留時のみ必須）</label><textarea id="reason" placeholder="確認が必要な点を記録">'+esc(drafts.get(r.id)??d.reason)+'</textarea></div><div class="action-row"><button class="primary" id="confirm" '+(!eligible(r)||d.status==='確認済み'?'disabled':'')+'>確認済みにする</button><button class="secondary" id="hold">保留する</button>'+(d.status!=='未確認'?'<button class="secondary" id="undo">確認を取り消す</button>':'')+'</div></div>';
 $('reason').oninput=()=>drafts.set(r.id,$('reason').value);
 const set=(status)=>{try{state=change(state,selected,status,$('reason').value);drafts.delete(r.id);$('notice').textContent=r.id+' を'+status+'にしました。';render();($('detail-heading')||$('search')).focus()}catch(e){$('notice').textContent=e.message;$('reason').focus()}};
 $('confirm').onclick=()=>set('確認済み'); $('hold').onclick=()=>set('保留');if($('undo'))$('undo').onclick=()=>set('未確認');
}
$('search').oninput=render;
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',x===b));render()});
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([exportCsv(state)],{type:'text/csv;charset=utf-8'}));a.download='confirmed.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);$('notice').textContent='確認済みの書類を出力しました。'};
render();
