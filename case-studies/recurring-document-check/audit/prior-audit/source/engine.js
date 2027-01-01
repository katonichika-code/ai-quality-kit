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

function samples(){
  const build=(name,title,rows,docs)=>({name,title,rules:rows.map(([label,type,a,b='',important=false],i)=>({id:String(i+1).padStart(3,'0'),label,type,a,b,important})),docs:Object.entries(docs).map(([name,text])=>({name,text}))});
  const s1=build('申込書の受付','小野 葵｜口座開設',[
    ['申込者名の記入','必須','申込書.txt#氏名'],
    ['住所の記入','必須','申込書.txt#住所','',true],
    ['郵便番号の桁と区切り','形式','申込書.txt#郵便番号','郵便番号'],
    ['連絡先の形式','形式','申込書.txt#電話','電話'],
    ['申込日の形式','形式','申込書.txt#申込日','日付'],
    ['本人確認資料の受領','書類','本人確認.txt','',true]
  ],{'申込書.txt':'口座開設申込書（架空）\n氏名：小野 葵\n住所：\n郵便番号：123-456\n電話：03-0000-0000\n申込日：2026-04-10'});
  const s2=build('請求書と発注書の照合','青葉製作所｜設備代金',[
    ...['法人名','住所','発注番号','納品日','合計額'].map(k=>[k+'の一致','照合','発注書.txt#'+k,'請求書.txt#'+k,['発注番号','合計額'].includes(k)]),
    ['請求内訳と合計額','合計','請求書.txt#合計額','本体+税額',true],
    ['納品期限の順守','期限','請求書.txt#納品日','2026-05-31']
  ],{'発注書.txt':'法人名：株式会社青葉製作所\n住所：架空市西町1\n発注番号：0081\n納品日：2026-05-28\n合計額：880000',
     '請求書.txt':'法人名：株式会社青葉製作所\n住所：架空市西町1\n発注番号：81\n納品日：2026-06-01\n本体：800000\n税額：80000\n合計額：890000'});
  const s3=build('委託契約の審査','月白データ｜保守委託',[
    ['再委託には事前の書面承諾が必要か','条項','再委託|第三者','契約書.txt',true],
    ['終了後も守秘義務が続くか','条項','秘密|守秘','契約書.txt',true],
    ['事故の通知期限は24時間以内か','条項','事故|通知|漏えい','契約書.txt',true],
    ['契約終了時のデータ消去義務があるか','条項','消去|削除','契約書.txt']
  ],{'契約書.txt':'業務委託契約書（架空）\n第1条　業務の一部を再委託するときは、事前に書面承諾を得る。\nただし、関係会社への再委託には承諾を要しない。\n第2条　秘密保持義務は本契約の終了後も3年間継続する。\n第3条　事故を知ったときは、遅滞なく甲に通知する。\n第4条　終了時には保有する全データを直ちに破棄する。'});
  const list=[],register=['投資台帳（合成）'],report=['月次報告（合成）'];
  for(let k=1;k<=40;k++){
    const code='銘柄'+String(k).padStart(2,'0');
    const fields=['識別番号','通貨','額面','格付','償還日'];
    const vals=['T'+(9000+k),k%2?'USD':'EUR',String(1000000+k*50000),['A','BBB','AA'][k%3],(2028+k%6)+'-09-30'];
    fields.forEach((f,i)=>{
      const key=code+' '+f;
      list.push([key+'の一致','照合','投資台帳.txt#'+key,'月次報告.txt#'+key,[0,2,4].includes(i)]);
      register.push(key+'：'+vals[i]);
      if(list.length!==99)report.push(key+'：'+({3:'1500000',32:'JPY',81:'T0001',125:'2030-10-31',194:''}[list.length]??vals[i]));
    });
  }
  report.push('最大組入比率：12.4','現金比率：6.0');
  list.push(['最大組入比率は10%以下','上限','最大組入比率','10',true],['現金比率は5%以上','下限','現金比率','5']);
  const s4=build('投資報告の点検','東雲ファンド｜月次報告',list,{'投資台帳.txt':register.join('\n'),'月次報告.txt':report.join('\n')});
  return [s1,s2,s3,s4];
}
if(typeof module!=='undefined'&&module.exports)module.exports={judge,samples};
