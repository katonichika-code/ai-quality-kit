// A local, deterministic adapter. It never consults the expected outcomes.
function judge(rule,docs){
  const evidence=[];
  const result=(status,reason)=>({status,reason,evidence});
  const invalid=msg=>result('基準不明',msg);
  const check=(ok,why)=>result(ok?'適合':'不備',why);
  const fail=(status,reason)=>{throw {status,reason,evidence}};
  function sources(name){
    const rows=name?docs.filter(d=>d.name===name):docs;
    if(!rows.length) fail('資料不足',(name||'チェック対象の書類')+'を追加してください');
    if(new Set(rows.map(d=>d.name)).size!==rows.length) fail('矛盾','同じ名前の書類が複数あります');
    for(const doc of rows) if(!doc.text?.trim()||doc.text.includes('\uFFFD')) fail('読取失敗',doc.name+' のテキストを確認してください');
    return rows;
  }
  function field(ref){
    const parts=ref.split('#').map(s=>s.trim()), key=parts.pop();
    if(!key||parts.length>1||parts.includes('')) fail('基準不明','項目を「書類名#項目名」または「項目名」で指定してください');
    const values=[];
    for(const d of sources(parts[0])){
      for(const quote of d.text.split(/\r\n?|\n/)){
        const m=quote.match(/^([^:：,\t]+)[:：,\t](.*)$/u);
        if(!m||m[1].trim()!==key) continue;
        evidence.push({name:d.name,quote});
        if(/[,\t]$/.test(quote.slice(0,quote.length-m[2].length))&&/[,\t]/.test(m[2]))fail('根拠不足','複数列のデータには台帳の列指定を使ってください');
        values.push(m[2].trim());
      }
    }
    if(!values.length) fail('根拠不足',ref+' の欄がありません。項目名・レイアウトを確認してください');
    if(values.length!==1) fail('矛盾',ref+' が複数あります。対象を特定してください');
    if(!values[0]) fail('不備',ref+' が空欄です');
    if(/^(?:※+|未記入|未入力|未提出|未定|不明|[-－—]+|要確認|TBD)$/iu.test(values[0])) fail('根拠不足',ref+' は仮の記載の可能性があります');
    return values[0];
  }
  function date(v){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
    const t=Date.parse(v);
    return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v;
  }
  // Use fixed point arithmetic even for fractional thresholds.
  function numeric(v,setting=false){
    if(!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,8})?$/.test(v)||v.length>48)
      fail(setting?'基準不明':'根拠不足','数値の表記・単位を確認してください');
    const [i,f='']=v.replaceAll(',','').split('.');
    return BigInt(i+f.padEnd(8,'0'));
  }
  try{
    const type=rule.type,a=rule.a.trim(),b=(rule.b||'').trim();
    if(!a)return invalid('対象を設定してください');
    if(type==='書類'){
      const doc=sources(a)[0];
      evidence.push({name:doc.name,quote:doc.text.split(/\r\n?|\n/).find(x=>x.trim())});
      return check(true,a+' を受領しました。内容の妥当性は別途確認してください');
    }
    if(type==='含む'||type==='条項'){
      const tokens=type==='条項'?a.split('|').map(t=>t.trim()).filter(Boolean):[a];
      if(!tokens.length)return invalid('検索語が必要です');
      for(const d of sources(b)) for(const quote of d.text.split(/\r\n?|\n/))
        if(tokens.some(t=>quote.includes(t)))evidence.push({name:d.name,quote});
      if(type==='条項')return evidence.length?result('専門判断','候補が '+evidence.length+' 行あります。否定・例外・参照先を含めて条文を判断してください'):result('根拠不足','該当語のない言い換えもあるため全文を確認してください');
      if(evidence.some(x=>/(ではない|でない|しない|ません|を除く|不要|ただし|例外|未了)/u.test(x.quote)))
        return result('専門判断','一致行に否定・例外の可能性があります。前後の文脈を確認してください');
      return check(evidence.length>0,'「'+a+'」の文字列に一致した行は '+evidence.length+' 件です');
    }
    if(!['必須','照合','形式','下限','上限','期限','合計'].includes(type))return invalid('判定方法を確認してください');
    if(type!=='必須'&&!b)return invalid('比較条件を設定してください');
    if(type==='照合'&&a===b)return invalid('異なる項目を指定してください');
    const v=field(a);
    if(type==='必須')return check(true,'「'+v+'」と記入されています');
    if(type==='照合'){
      const w=field(b);
      if(evidence[0].name===evidence[1].name&&evidence[0].quote===evidence[1].quote)return invalid('同じ記載を参照しています');
      return v===w?check(true,'両方とも「'+v+'」です'):result('矛盾','「'+v+'」と「'+w+'」が一致しません');
    }
    if(type==='期限'){
      if(!date(b))return invalid('期限を YYYY-MM-DD で指定してください');
      if(!date(v))return result('根拠不足','実在する日付を YYYY-MM-DD で指定してください');
      return check(v<=b,v+(v<=b?' は期限内です。':' は期限超過です。')+'期限 '+b);
    }
    if(type==='形式'){
      const tests=new Map([
        ['日付',date],['電話',x=>/^0\d{1,4}-\d{1,4}-\d{4}$/.test(x)&&[10,11].includes(x.replaceAll('-','').length)],
        ['郵便番号',x=>/^\d{3}-\d{4}$/.test(x)],['メール',x=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)],
        ['数値',x=>{try{numeric(x);return true}catch{return false}}]
      ]);
      if(!tests.has(b))return invalid('日付・郵便番号・電話・メール・数値から指定してください');
      const ok=tests.get(b)(v);
      return check(ok,'「'+v+'」は'+b+'の形式に'+(ok?'一致します':'一致しません'));
    }
    const n=numeric(v);
    if(type==='合計'){
      const refs=b.split('+').map(x=>x.trim());
      if(refs.length<2||refs.includes(a)||refs.includes('')||new Set(refs).size!==refs.length)return invalid('重複のない内訳を + で結んでください');
      const terms=refs.map(k=>field(k.includes('#')?k:evidence[0].name+'#'+k));
      if(new Set(evidence.map(x=>JSON.stringify(x))).size!==evidence.length)return invalid('同じ行が複数回参照されています');
      const sum=terms.reduce((s,x)=>s+numeric(x),0n);
      return check(n===sum,terms.join(' ＋ ')+(n===sum?' ＝ ':' ≠ ')+v);
    }
    const bound=numeric(b,true);
    return check(type==='下限'?n>=bound:n<=bound,'記載値 '+v+' ／ '+type+' '+b+'（境界値を含む）');
  }catch(e){return e?.evidence===evidence?e:result('処理失敗','入力形式を確認して再実行してください')}
}

