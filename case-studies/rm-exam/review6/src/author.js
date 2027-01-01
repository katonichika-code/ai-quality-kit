// The editor receives one detached draft. The owner validates and persists its identity/version.
const Author = (() => {
  const ui = new WeakMap();
  let current, generation=0;
  function state(d){
    if(!ui.has(d)) ui.set(d,{focusId:null,mode:'split',brief:'',review:false});
    return ui.get(d);
  }
  function question(){return current.question}
  function field(caption,ref,value,lines=0,hint=''){
    const attrs=`data-ref="${ref}" oninput="Author.write(this)" placeholder="${esc(hint)}"`;
    return `<label class="au-field"><span>${esc(caption)}</span>${lines
      ? '<textarea '+attrs+' rows="'+lines+'">'+esc(value??'')+'</textarea>'
      : '<input '+attrs+' value="'+esc(value??'')+'">'}</label>`;
  }
  const nonempty=s=>typeof s==='string'&&s.trim().length>0;
  const max=c=>Math.max(0,...c.levels.map(l=>Number.isFinite(l.points)?l.points:0));
  function notes(q) {
    let errors=[], checks=[];
    const missing=[['title','設問名'],['info','事例資料'],['prompt','問題文'],['model','模範解答']].filter(([k])=>!nonempty(q[k]));
    if(missing.length)errors.push(missing.map(x=>x[1]).join('、')+'を入力してください。');
    if(!q.criteria.length)errors.push('採点項目を追加してください。');
    q.criteria.forEach((c,i)=>{
      const tag='項目'+(i+1)+'　', pts=c.levels.map(l=>l.points);
      if(!nonempty(c.name))errors.push(tag+'項目名を入力してください。');
      if(c.levels.length<2||!pts.includes(0)||!max(c)||pts.some(x=>!Number.isSafeInteger(x)||x<0||x>10000))
        errors.push(tag+'0点と加点の水準が必要です。0〜10,000の整数を入力してください。');
      if(new Set(pts).size!==pts.length)errors.push(tag+'同じ点数が複数あります。');
      if(c.levels.some(l=>!nonempty(l.text)))errors.push(tag+'各点数の条件を入力してください。');
      const labels=c.levels.map(l=>(l.text||'').replace(/\s+/g,'')).filter(Boolean);
      if(new Set(labels).size!==labels.length)errors.push(tag+'異なる点数に同じ条件があります。');
      if(nonempty(c.name)&&q.criteria.slice(0,i).some(other=>String(other.name||'').trim()===c.name.trim()))checks.push(tag+'同名の項目があります。二重加点に注意してください。');
    });
    if(nonempty(q.prompt)&&q.prompt.trim()===q.model.trim()) checks.push('問題文と模範解答が同じ文章です。');
    const amounts=Array.from((q.model||'').matchAll(/\d+(?:\.\d+)?\s*(?:百万円|万円|千円|円|％|%)/g),x=>x[0]);
    const unseen=[...new Set(amounts.filter(n=>!(q.info||'').includes(n)&&!(q.prompt||'').includes(n)))];
    if(unseen.length)checks.push('資料と問題文に同じ表記がない数値です。計算結果や単位を確認してください。 '+unseen.join('、'));
    return {errors,checks};
  }
  function summary(q){
    const {errors,checks}=notes(q);
    return '<strong>'+q.criteria.length+'項目　'+q.criteria.reduce((a,c)=>a+max(c),0)+'点満点</strong><span class="'+(errors.length||checks.length?'au-caution':'muted')+'">未入力・形式の問題 '+errors.length+'件　確認候補 '+checks.length+'件</span>';
  }
  function report(q){
    const {errors,checks}=notes(q);
    const line=(msg,tag)=>'<li><b>'+tag+'</b> '+esc(msg)+'</li>';
    return '<ul>'+errors.map(x=>line(x,'要修正')).join('')+checks.map(x=>line(x,'要確認')).join('')+'</ul>'+
      '<p class="muted">点数・条件の重複と数値の表記を照合しています。問題文から答えられるか、別解を認めるかは作問者が確認します。</p>';
  }
  function update(){
    const q=question();
    const replace=(id,markup)=>{const n=document.getElementById(id);if(n)n.innerHTML=markup};
    replace('au-summary',summary(q)); replace('au-report',report(q));
    q.criteria.forEach((c,i)=>{replace('au-max-'+i,max(c)+'点');replace('au-label-'+i,esc(c.name||'項目 '+(i+1)))});
  }
  function write(node){
    if(!node.isConnected||Number(node.closest('.au')?.dataset.generation)!==generation)return;
    const [ref,i,j]=node.dataset.ref.split('.');
    const q=question(), val=node.value;
    if(ref==='brief'){state(current).brief=val;dirty();return}
    if(ref==='points') q.criteria[i].levels[j].points=val===''?null:Number(val);
    else if(ref==='text')q.criteria[i].levels[j].text=val;
    else if(ref==='proof')q.criteria[i].proof=val.trim();
    else if(ref==='name')q.criteria[i].name=val;
    else if(['title','info','prompt','model','source','skill'].includes(ref))q[ref]=val;
    else return;
    dirty(); update();
  }
  function redraw(ref){
    render();
    if(!ref)return;
    const node=document.querySelector('.au [data-ref="'+ref+'"]');
    if(node){node.focus({preventScroll:true});node.scrollIntoView({block:'nearest'})}
  }
  function cmd(op,i,j){
    const u=state(current), cs=question().criteria, c=cs[i];
    if(op==='split'||op==='focus'){u.mode=op;redraw();return}
    if(op==='select'){u.focusId=c.id;redraw('name.'+i);return}
    if(op==='ai'){
      const q=question();
      if(![u.brief,q.skill,q.info,q.prompt].some(nonempty))return notify('評価したい能力、資料、依頼内容のいずれかを入力してください。');
      return exportAuthor([u.brief,q.skill&&'評価する能力　'+q.skill,q.info&&'事例資料　'+q.info,q.prompt&&'問題案　'+q.prompt].filter(Boolean).join('\n'));
    }
    let focus;
    if(op==='add'){
      cs.push({id:uid(),name:'',levels:[{points:0,text:''},{points:1,text:''}]});
      u.focusId=cs.at(-1).id; focus='name.'+(cs.length-1);
    }else if(op==='remove'){
      if(!confirm('項目「'+c.name+'」と得点別の条件を下書きから削除しますか？'))return;
      cs.splice(i,1);u.focusId=cs[Math.min(i,cs.length-1)]?.id;
    }else if(op==='move'){
      if(!cs[i+j])return;
      [cs[i],cs[i+j]]=[cs[i+j],cs[i]];u.focusId=c.id;focus='name.'+(i+j);
    }else if(op==='level'){
      const used=new Set(c.levels.map(l=>l.points));
      let next=0;while(used.has(next)) next++;
      if(next>10000)return notify('追加できる得点がありません。');
      c.levels.push({points:next,text:''});focus='points.'+i+'.'+(c.levels.length-1);
    }else if(op==='drop'){
      if(c.levels.length<=2)return notify('0点と加点の条件を残してください。');
      if(c.levels[j].text&&!confirm('この得点の条件を下書きから削除しますか？'))return;
      c.levels.splice(j,1);focus='name.'+i;
    }else return;
    dirty();redraw(focus);
  }
  function button(label,op,i=0,j=0,disabled=false){
    return `<button type="button" onclick="Author.cmd('${op}',${i},${j})" ${disabled?'disabled':''}>${label}</button>`;
  }
  function criterion(c,i,total){
    return `<div class="au-rule">
      <div class="row"><b>採点項目 ${i+1}</b><span id="au-max-${i}" class="au-max">${max(c)}点</span>
        <div class="push row">${button('上へ','move',i,-1,!i)}${button('下へ','move',i,1,i===total-1)}${button('削除','remove',i)}</div></div>
      ${field('満点時に別途確認する内容（任意）','proof.'+i,c.proof,0,'例　資料をどう比較するか。該当箇所の指定が必要になります。')}
      ${field('項目名','name.'+i,c.name,0,'例　返済原資の見積もり')}
      ${c.source||c.slide?'<p class="muted">'+esc(c.source||'スライド '+c.slide)+'</p>':''}
      <div class="au-level au-key"><span>得点</span><span>この点を付ける条件・許容する別解</span></div>
      ${c.levels.map((l,j)=>`<div class="au-level">
        <input aria-label="項目${i+1} 水準${j+1}の得点" data-ref="points.${i}.${j}" value="${esc(l.points??'')}" type="number" min="0" step="1" max="10000" oninput="Author.write(this)">
        <textarea rows="2" aria-label="項目${i+1} 水準${j+1}の条件" data-ref="text.${i}.${j}" oninput="Author.write(this)">${esc(l.text)}</textarea>
        <button aria-label="項目${i+1} 水準${j+1}を削除" onclick="Author.cmd('drop',${i},${j})" ${c.levels.length<=2?'disabled':''}>×</button>
      </div>`).join('')}${button('＋ 得点を追加','level',i)}</div>`;
  }
  function source(q,u){
    return `<details class="au-source panel" ${u.source?'open':''} ontoggle="Author.toggle(this,'source')"><summary>資料の取込・AIへの作問依頼</summary>
      <div class="au-cols"><div><h3>既存の採点基準</h3>
      <div class="row"><button onclick="download(problemBook(D.question),'問題と基準.xlsx')">問題と基準をExcelに保存</button></div>
      <label class="au-field">問題と基準・旧採点表のExcel<input type="file" accept=".xlsx" onchange="if(this.files.length)importProblem(this.files[0])"></label>
      <label class="au-field">PowerPointの表から読み込む<input type="file" accept=".pptx" onchange="if(this.files.length)importPpt(this.files[0])"></label>
      ${field('出典・脚注・別解の扱い','source',q.source,4)}
      </div><div><h3>外部AIで作問</h3>
      ${field('依頼内容','brief',u.brief,2,'例　事業承継で経営者への確認事項を問う')}
      ${button('依頼ファイルを保存','ai')}
      <label class="au-field">回答ファイルを読み込む<input type="file" accept=".json" onchange="if(this.files.length)importAuthor(this.files[0])"></label>
      <small class="muted">この画面からは送信しません。架空の資料だけを使用してください。</small></div></div></details>`;
  }
  function toggle(node,key){
    if(node.isConnected&&Number(node.closest('.au')?.dataset.generation)===generation)state(current)[key]=node.open;
  }
  function view(d){
    current=d;generation++;
    const q=d.question,u=state(d),cs=q.criteria,split=u.mode==='split';
    if(u.lastSource!==q.source&&q.source&&q.source!==d.original?.source)u.source=true;
    u.lastSource=q.source;
    const idx=Math.max(0,cs.findIndex(c=>c.id===u.focusId));
    const doc=`<section class="panel au-doc"><h3>問題と解答</h3>
      ${field('設問名','title',q.title)}${field('評価したい能力（任意）','skill',q.skill)}
      ${field('事例・財務資料','info',q.info,5)}${field('問題文','prompt',q.prompt,3)}${field('模範解答','model',q.model,5)}</section>`;
    const buttons=`<div class="row"><h3>採点基準</h3><div class="push">${button('＋ 項目を追加','add')}</div></div>`;
    const focus=`<section class="panel">${buttons}<div class="au-tabs">${cs.map((c,i)=>`<button aria-pressed="${i===idx}" onclick="Author.cmd('select',${i})"><span id="au-label-${i}">${esc(c.name||'項目 '+(i+1))}</span></button>`).join('')}</div>
      <div class="au-cols"><div class="au-context"><h3>問題文</h3><p>${esc(q.prompt)}</p><h3>模範解答</h3><p>${esc(q.model)}</p><details><summary>事例・出典</summary><p>${esc(q.info)}\n${esc(q.source||'')}</p></details></div>
      <div>${cs[idx]?criterion(cs[idx],idx,cs.length):'項目を追加してください。'}</div></div></section>`;
    return `<div class="au" data-generation="${generation}">
      <div class="row au-actions"><div class="row" id="au-summary">${summary(q)}</div>
      <div class="row push"><button onclick="cancelEdit()">編集を中止</button><button class="primary" onclick="finishEdit()">変更内容を確認</button></div></div>
      <div class="row au-controls"><button aria-pressed="${split}" onclick="Author.cmd('split')">問題と基準を並べて編集</button><button aria-pressed="${!split}" onclick="Author.cmd('focus')">項目ごとに照合</button></div>
      ${source(q,u)}
      <details class="panel au-check" ${u.review?'open':''} ontoggle="Author.toggle(this,'review')"><summary>未入力・重複・資料との数値の違いを確認</summary><div id="au-report">${report(q)}</div></details>
      ${split?'<div class="au-cols">'+doc+'<section class="panel">'+buttons+cs.map((c,i)=>criterion(c,i,cs.length)).join('')+'</section></div>':focus}
    </div>`;
  }
  return {view,cmd,write,toggle};
})();
