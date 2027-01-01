(function (root) {
  'use strict';
  const str = value => String(value ?? '');
  const blank = value => !str(value).trim();
  function library() {
    if (!root.XLSX) throw Error('Excel用ライブラリを読み込めません。vendor/xlsx.js を確認してください。');
    return root.XLSX;
  }

  // Read CSV as text so IDs, dates and line breaks are never inferred or converted.
  function readCSV(bytes) {
    let source;
    try { source = new TextDecoder('utf-8', {fatal:true}).decode(bytes); }
    catch { throw Error('UTF-8 のCSVまたはExcel（.xlsx）を指定してください。'); }
    if (source.includes('\0')) throw Error('UTF-8 のCSVまたはExcel（.xlsx）を指定してください。');
    const grid = [];
    let row = [], value = '', quoted = false, closed = false;
    const invalid = () => Error('CSVの' + (grid.length+1) + '行目で引用符の対応を確認してください。');
    function field() {
      if (/^\s*[=＝]/u.test(value)) throw Error('CSVの' + (grid.length+1) + '行目に数式があります。値に変換してください。');
      row.push(value);
      value = ''; closed = false;
    }
    for (let i=0; i<source.length; i++) {
      const ch = source[i];
      if (quoted) {
        if (ch !== '"') value += ch;
        else if (source[i+1] === '"') { value += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (ch === ',') field();
      else if (ch === '\r' || ch === '\n') {
        field(); grid.push(row); row = [];
        if (ch === '\r' && source[i+1] === '\n') i++;
      } else if (closed) throw invalid();
      else if (ch === '"') {
        if (value) throw invalid();
        quoted = true;
      } else value += ch;
    }
    if (quoted) throw invalid();
    if (row.length || closed || value) { field(); grid.push(row); }
    return grid;
  }

  function read(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes[0] !== 80 || bytes[1] !== 75 || bytes[2] !== 3 || bytes[3] !== 4) return readCSV(bytes);
    const x = library();
    let sheet;
    try {
      const book = x.read(bytes, {type:'array', sheets:0, cellFormula:true, sheetStubs:true});
      sheet = book.Sheets[book.SheetNames[0]];
      if (!sheet) throw Error();
    } catch { throw Error('Excelファイルの先頭シートを読み込めません。形式を確認してください。'); }
    if (!sheet['!ref']) return [];
    const end = x.utils.decode_range(sheet['!ref']).e;
    if ((end.r+1)*(end.c+1) > 2000000) throw Error('先頭シートの範囲が大きすぎます。不要な行や列を削除してください。');
    const grid = Array.from({length:end.r+1}, () => Array(end.c+1).fill(''));
    for (const address of Object.keys(sheet)) {
      if (address.startsWith('!')) continue;
      const cell = sheet[address];
      if (cell.f != null || cell.F != null) throw Error(address + ' に数式があります。値に変換してください。');
      if (cell.t === 'e') throw Error(address + ' にExcelのエラーがあります。');
      const {r,c} = x.utils.decode_cell(address);
      if (r<=end.r && c<=end.c) grid[r][c] = cell.t === 'n' && (!cell.w || /[Ee][+-]/.test(cell.w))
        ? str(cell.v) : str(x.utils.format_cell(cell));
    }
    return grid;
  }

  function parse(grid, map, questions) {
    if (!grid.length || grid[0].every(blank)) throw Error('1行目に列見出しが必要です。');
    const cols = new Set(), ids = new Set(), people = new Set(), result = [];
    function column(index, label) {
      if (!Number.isInteger(index) || index<0 || index>=grid[0].length) throw Error(label+'の列を指定してください。');
      if (cols.has(index)) throw Error((index+1)+'列目の割り当てが重複しています。');
      cols.add(index);
      return index;
    }
    const personCol = column(map.person,'受験者ID');
    const choiceCol = map.choice === -1 ? -1 : column(map.choice,'選択式得点');
    const fields = questions.map(({id,title}) => {
      if (blank(id) || ids.has(str(id).trim())) throw Error('設問IDが空欄または重複しています。');
      ids.add(str(id).trim());
      return [id, title || id, column(map.questions?.[id],title || id)];
    });
    for (let i=1; i<grid.length; i++) {
      const row = grid[i];
      if (row.every(blank)) continue;
      const person = str(row[personCol]).trim(), where = (i+1)+'行目の';
      if (!person) throw Error(where+'受験者IDが空欄です。');
      if (people.has(person)) throw Error(where+'受験者IDが重複しています。');
      people.add(person);
      const score = choiceCol === -1 ? '0' : str(row[choiceCol]).trim().normalize('NFKC');
      if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(score) || !Number.isFinite(Number(score))) {
        throw Error(where+'選択式得点には0以上の数値を入力してください。');
      }
      const texts = Object.fromEntries(fields.map(([id,title,col]) => {
        if (blank(row[col])) throw Error(where+title+'が空欄です。白紙答案には［白紙］と入力してください。');
        return [id, str(row[col])];
      }));
      result.push({person, choice:Number(score), texts});
    }
    if (!result.length) throw Error('2行目以降に答案を入力してください。');
    return result;
  }

  function write(sheets) {
    const x = library(), book = x.utils.book_new();
    for (const [name, rows] of Object.entries(sheets)) {
      const values = rows.map(row => row.map(v => typeof v === 'number' || typeof v === 'boolean' ? v : str(v)));
      const sheet = x.utils.aoa_to_sheet(values);
      sheet['!cols'] = (values[0] || []).map((_, i) => {
        let width = 10;
        for (const row of values) {
          const sample = str(row[i]).slice(0,60).replace(/[^\x00-\x7f]/g,'xx');
          width = Math.max(width,Math.min(60,sample.length+2));
        }
        return {wch:width};
      });
      x.utils.book_append_sheet(book,sheet,name);
    }
    return new Uint8Array(x.write(book,{type:'array',bookType:'xlsx',compression:true}));
  }

  function csv(grid) {
    function escape(value) {
      let s = str(value);
      if (/^(?:[\t\r\n]|[\s\x00-\x1f]*[=+@＝＋＠－-])/u.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g,'""') + '"';
    }
    return '\uFEFF' + grid.map(row => Array.from(row,escape).join(',')).join('\r\n') + '\r\n';
  }
  root.Sheets = Object.freeze({read,parse,write,csv});
})(globalThis);
