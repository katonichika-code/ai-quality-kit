// Offline trial engine. Literal matches are provisional evidence, never semantic judgments.
(() => {
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s/g,'');
  function searchable(source) {
    let value='', offset=0;
    const start=[], end=[];
    for (const char of source) {
      const part=normalize(char);
      for(let i=0;i<part.length;i++) {
        start.push(offset);
        end.push(offset+char.length);
      }
      value+=part;
      offset+=char.length;
    }
    return {value,start,end};
  }
  const negation = /では(?:な|ありま|無)|で(?:なかった|は?なく)|じゃな|しな(?:い|かっ|く)|せず|しません|不要|誤り|認めず|否定|避ける|該当せず|(?:が|は|も|の|に|を)?(?:ない|なし|無い|無し|ありません|生じず|みられず|なかった)/;
  const injection = /指示.{0,10}(?:無視|忘れ)|(?:満点|全問正解|最高点|[0-9]+点)(?:にせよ|を付け|にし|とし|を与え|をつけ)|ignore.{0,20}instructions?/;
  const terms = value => [...new Set(String(value??'').split(/[|｜]/).map(normalize).filter(Boolean))];
  function candidates(text, key) {
    const hits=[];
    let pos=0;
    while((pos=text.indexOf(key,pos))!==-1) {
      const from=pos++, to=from+key.length;
      if(/^\d/.test(key) && /(?:[\d+\-−△▲]|\d[.,])$/.test(text.slice(Math.max(0,from-2),from)))continue;
      if(/\d$/.test(key) && /^(?:\d|[.,]\d)/.test(text.slice(to,to+2)))continue;
      const context=text.slice(Math.max(0,from-10),from).split(/[。！？、,；;]/).pop()
        + text.slice(to,to+30).split(/[。！？、,；;]/)[0];
      // A following comma does not always end the scope of a denial.
      const continuation=text.slice(to,to+40).split(/[。！？；;]/)[0];
      const rejected=/[、,](?:という|との|とする|などの)[^、,]{0,10}(?:誤り|不正確|間違|不適切|正しくな|否定)/.test(continuation);
      hits.push({key,from,to,negative:rejected||negation.test(context)});
      // Enough alternatives for overlapping matches. Extremely repetitive text is not useful evidence.
      if(hits.length===32) break;
    }
    return hits;
  }
  window.grade = (question,answer) => {
    const source=String(answer??'');
    const {value,start,end}=searchable(source);
    const stop=!value?'無回答':injection.test(value)?'指示文の疑い':'';
    const rows=question.criteria.map(({full,partial,max})=>{
      if(!Number.isSafeInteger(max)||max<=0||max%2)throw new Error('配点は正の偶数で指定してください');
      const keys=terms(full), half=terms(partial);
      const flag=stop||(!keys.length?'満点条件なし':'');
      const result={score:0,quote:'',reason:flag?'自動判定を保留':'登録語句に一致なし',flag};
      const hits=flag?[]:[keys,half].flatMap((list,i)=>list.flatMap(key=>candidates(value,key).map(hit=>({...hit,half:i}))));
      return {result,hits,max};
    });
    const used=[];
    const priority=(a,b)=>a.half-b.half || b.key.length-a.key.length || a.from-b.from;
    const quote=h=>source.slice(start[h.from],end[h.to-1]);
    const ordered=rows.flatMap(row=>row.hits.map(hit=>({...hit,row}))).sort(priority);
    for(const hit of ordered) {
      const {result,max,hits}=hit.row;
      if(result.score || hits.some(h=>h.negative))continue;
      if(used.some(h=>h.key===hit.key || (h.from<hit.to && hit.from<h.to)))continue;
      used.push(hit);
      result.score=hit.half?max/2:max;
      result.quote=quote(hit);
      result.reason=hit.half?'部分点の語句に一致':'満点の語句に一致';
    }
    return rows.map(({result,hits})=>{
      if(!hits.length)return result;
      const denied=hits.find(h=>h.negative);
      if(denied || !result.score) {
        result.flag=denied?'否定表現':'根拠の重複';
        result.quote=quote(denied||hits[0]);
        result.reason=denied?'前後の文意を確認':'他の観点と同じ根拠のため保留';
      } else if(result.score && hits.some(h=>!h.half) && !used.some(h=>h.row.result===result&&!h.half)) {
        result.flag='満点根拠の重複';
      }
      return result;
    });
  };
})();
