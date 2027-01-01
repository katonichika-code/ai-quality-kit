// Headings are trimmed; values stay lexical (001 and 1 are different keys).
// TSV is the in-app representation of worksheet display values. CSV quoting
// is decoded for comparison only. Evidence always retains the source line.
function splitRow(line, separator, number) {
  if (separator === '\t') return line.split(separator).map(s=>s.trim())
  const cells = []
  let i = 0
  const invalid = () => { throw Error(number+'行目のCSV引用符を確認してください。セル内改行には対応していません') }
  while (i <= line.length) {
    let cell = ''
    if (line[i] === '"') {
      i++
      while (true) {
        if (i >= line.length) invalid()
        const ch = line[i++]
        if (ch !== '"') cell += ch
        else if (line[i] === '"') { cell += '"'; i++ }
        else break
      }
      while (line[i] === ' ') i++
      if (i < line.length && line[i] !== ',') invalid()
    } else {
      const start = i
      while (i < line.length && line[i] !== ',') i++
      cell = line.slice(start,i)
      if (cell.includes('"')) invalid()
    }
    cells.push(cell.trim())
    i++
  }
  return cells
}
function tableColumns(text) {
  if (typeof text !== 'string' || !text.trim() || /[\uFFFD\x00]/.test(text)) throw Error('台帳の本文を読み取れません。UTF-8のCSVまたはExcelを選んでください')
  const header = text.split(/\r\n?|\n/,1)[0].replace(/^\uFEFF/,'')
  const cols = splitRow(header,header.includes('\t')?'\t':',',1)
  if (cols.includes('') || new Set(cols).size !== cols.length) throw Error('台帳の1行目には空欄・重複のない見出しが必要です')
  return cols
}
function expandTable(rules, docs, config = {}) {
  const rowTypes = ['列必須','列上限','列形式','列重複','列計算','台帳照合']
  const ids = new Set()
  function register(id) {
    if (id == null || !String(id).trim() || ids.has(String(id))) throw Error('項目IDの空欄または重複を確認してください')
    ids.add(String(id))
  }
  for (const r of rules) {
    register(r.id)
    if ('cellResult' in r) throw Error('台帳の再実行には展開前のチェック基準を使用してください')
  }
  if (!rules.some(r=>rowTypes.includes(r.type))) return rules.slice()
  function column(t, raw) {
    const name = String(raw??'').trim().replace(/^@/,'').trim()
    const i = t.cols.indexOf(name)
    if (i < 0) throw Error(t.name+' に「'+(name||'未指定')+'」列がありません。見出しを確認してください')
    return i
  }
  function indexBy(rows, pos) {
    const m = new Map()
    for (const row of rows) {
      const id = row.cells[pos]
      if (!m.has(id)) m.set(id,[])
      m.get(id).push(row)
    }
    return m
  }
  function parse(name, key) {
    const sources = docs.filter(d=>d.name===name)
    if (!name || sources.length!==1) throw Error('台帳を1点指定してください　'+(name||'未指定'))
    const text = sources[0].text
    const cols = tableColumns(text)
    const lines = text.split(/\r\n?|\n/)
    const separator = lines[0].includes('\t') ? '\t' : ','
    const pos = column({name,cols},key)
    const rows = []
    for (let i=1;i<lines.length;i++) {
      const quote = lines[i]
      if (!quote.trim() && !quote.includes(separator)) continue
      const cells = splitRow(quote,separator,i+1)
      if (cells.length!==cols.length) throw Error(name+' の'+(i+1)+'行目が見出しと異なる列数です。空欄も区切ってください')
      rows.push({cells,id:cells[pos],ref:{name,quote,line:i+1}})
    }
    return {name,cols,rows,index:indexBy(rows,pos)}
  }
  const primary = parse(config.file,config.key)
  if (!primary.rows.length) throw Error('主台帳にデータ行がありません')
  let other
  if (rules.some(r=>r.type==='台帳照合')) {
    if (config.file===config.other) throw Error('照合先は主台帳と別の台帳を選択してください')
    other = parse(config.other,config.otherKey)
  }
  const number = v => {
    if (v.length>48 || !/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,8})?$/.test(v)) return null
    const [i,f=''] = v.replaceAll(',','').split('.')
    return BigInt(i+f.padEnd(8,'0'))
  }
  const checks = new Map([
    ['数値',v=>number(v)!==null],
    ['メール',v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)],
    ['郵便番号',v=>/^\d{3}-\d{4}$/.test(v)],
    ['電話',v=>/^0\d{1,4}-\d{1,4}-\d{4}$/.test(v)&&[10,11].includes(v.replaceAll('-','').length)],
    ['日付',v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v]
  ])
  const uncertain = v=>/^(?:※+|未記入|未入力|未提出|未定|不明|[-－—]+|要確認|TBD)$/iu.test(v)
  function compile(r) {
    const a = column(primary,r.a)
    const b = String(r.b??'').trim()
    let limit, terms, second, duplicates
    if (r.type==='列形式'&&!checks.has(b)) throw Error('列形式は日付・数値・メール・郵便番号・電話のいずれかを指定してください')
    if (r.type==='列上限'&&(limit=number(b))===null) throw Error('列上限の条件に最大値を数値で入力してください')
    if (r.type==='列計算') {
      terms=b.split(/[×*]/).map(s=>column(primary,s))
      if (terms.length!==2||terms.includes(a)||terms[0]===terms[1]) throw Error('合計列と異なる2つの列を「@数量×@単価」のように指定してください')
    }
    if (r.type==='台帳照合') second=column(other,b)
    if (r.type==='列重複') duplicates=indexBy(primary.rows,a)
    return row=>{
      const evidence=[row.ref]
      const result=(status,reason)=>({status,reason,evidence})
      const check=(ok,why)=>result(ok?'適合':'不備',why)
      const ambiguous=(list,key)=>{
        // Include the opposing row even when the source lines are identical.
        evidence.push(list.find(v=>v!==row).ref)
        return result('矛盾','「'+key+'」が'+list.length+'行に重複しています')
      }
      if (!row.id||uncertain(row.id)) return result('根拠不足','主台帳の行キーが未記入または仮の値です')
      const linked=primary.index.get(row.id)
      if (linked.length>1) return ambiguous(linked,row.id)
      const v=row.cells[a]
      if (!v) return result('不備',primary.cols[a]+' が空欄です')
      if (uncertain(v)) return result('根拠不足',primary.cols[a]+' は仮の値です')
      if (r.type==='列必須') return check(true,'「'+v+'」と記入されています')
      if (r.type==='列形式') {
        const good=checks.get(b)(v)
        return check(good,'「'+v+'」は'+b+'の形式に'+(good?'一致します':'一致しません'))
      }
      if (r.type==='列重複') {
        const list=duplicates.get(v)
        return list.length>1?ambiguous(list,v):check(true,'「'+v+'」は一意です')
      }
      if (r.type==='台帳照合') {
        const matches=other.index.get(row.id)
        if (!matches) return result('根拠不足',other.name+' にキー「'+row.id+'」の行がありません')
        evidence.push(...matches.slice(0,2).map(m=>m.ref))
        if (matches.length>1) return result('矛盾','照合先にキー「'+row.id+'」が'+matches.length+'件あります')
        const w=matches[0].cells[second]
        if (!w||uncertain(w)) return result('根拠不足','照合先の '+other.cols[second]+' が未記入または仮の値です')
        return v===w?check(true,'両方とも「'+v+'」です'):result('矛盾','「'+v+'」と「'+w+'」が一致しません')
      }
      const n=number(v)
      if (n===null) return result('根拠不足',primary.cols[a]+' の数値表記・単位を確認してください')
      if (r.type==='列上限') return check(n<=limit,'記載値 '+v+' ／ 上限 '+b+'（境界値を含む）')
      const factors=terms.map(i=>row.cells[i])
      const [l,h]=factors.map(number)
      if (l===null||h===null) return result('根拠不足','乗算する2列の数値・空欄を確認してください')
      const exact=l*h===n*100000000n
      return check(exact,factors.join(' × ')+(exact?' ＝ ':' ≠ ')+v)
    }
  }
  const result=[]
  for (const rule of rules) {
    if (!rowTypes.includes(rule.type)) { result.push(rule);continue }
    const compute=compile(rule)
    for (const row of primary.rows) {
      const repeated=!row.id||primary.index.get(row.id).length>1
      const suffix=repeated?' 行'+row.ref.line:''
      const encoded=s=>String(s).replaceAll('%','%25').replaceAll('/','%2F')
      const id=encoded(rule.id)+'/'+encoded(row.id)+(repeated?'/'+row.ref.line:'')
      register(id)
      result.push({...rule,id,label:(row.id||'キーなし')+suffix+' ｜ '+rule.label,
        templateId:rule.id,rowKey:row.id,cellResult:compute(row)})
    }
  }
  return result
}
if (typeof module!=='undefined') module.exports={expandTable,tableColumns}
