// Policy input is trusted only after the caller has checked provenance,
// effective dates, document integrity, consent and the role of each person.
// An option must be sufficient on its own. Encode AND by separate needs.
function plan(model) {
  const fail = msg => { throw new Error(msg) }
  if (!model || !Array.isArray(model.needs) || !Array.isArray(model.docs)) fail('要件・資料の一覧が必要です')
  const {needs, flags = {}, docs} = model
  const key = x => typeof x === 'string' && x.trim() && x === x.trim()
  if (!flags || typeof flags !== 'object' || Array.isArray(flags) ||
      Object.entries(flags).some(([k,v]) => !key(k) || typeof v !== 'boolean')) fail('条件はオンまたはオフで指定してください')
  const available = new Map(), groups = new Map(), seen = new Set()
  const result = {covered: [], excluded: [], missing: [], requests: [], exact: true}
  for (const d of docs) {
    if (!d || !key(d.person) || !key(d.kind) || typeof d.valid !== 'boolean') fail('資料の対象者・資料名・有効性を確認してください')
    if (!d.valid) continue
    if (!available.has(d.person)) available.set(d.person, new Set())
    available.get(d.person).add(d.kind)
  }
  for (const n of needs) {
    if (!n || !(key(n.id) || Number.isSafeInteger(n.id)) || seen.has(String(n.id))) fail('要件IDの未設定または重複があります')
    seen.add(String(n.id))
    const {id, person, options, when = ''} = n
    if (!key(person) || !Array.isArray(options) || !options.length || !options.every(key)) fail('要件 ' + id + ' の対象者・代替資料を確認してください')
    if (when !== '' && (!key(when) || !Object.hasOwn(flags, when))) fail('要件 ' + id + ' の適用条件が未設定です')
    if (when && !flags[when]) result.excluded.push(id)
    else if (options.some(k => available.get(person)?.has(k))) result.covered.push(id)
    else {
      result.missing.push(id)
      if (!groups.has(person)) groups.set(person, [])
      groups.get(person).push(n)
    }
  }
  let budget = 20000
  for (const [person, rows] of groups) {
    const masks = new Map()
    const bits = rows.map((row,i) => {
      const bit = 1n << BigInt(i)
      for (const k of row.options) masks.set(k, (masks.get(k) || 0n) | bit)
      return bit
    })
    const kinds = [...masks.keys()]
    const all = (1n << BigInt(rows.length)) - 1n
    const count = m => {
      let size = 0
      while (m) { m &= m - 1n; size++ }
      return size
    }
    // Remove mandatory kinds first; they occur in every feasible solution.
    const forced = new Set()
    for (const r of rows) if (new Set(r.options).size === 1) forced.add(r.options[0])
    let rest = all
    for (const k of forced) rest &= ~masks.get(k)
    const candidates = kinds.filter(k => masks.get(k) & rest)
    const active = m => candidates.map(k => ({k, size:count(masks.get(k) & m)}))
      .filter(x => x.size).sort((a,b) => b.size - a.size)
    let best = [], todo = rest
    while (todo) {
      const k = active(todo)[0].k
      best.push(k)
      todo &= ~masks.get(k)
    }
    // Each uncovered row must have at least one of its options chosen.
    // Branch on the shortest one, bounding with the largest remaining set.
    const memo = new Map()
    function improve(m, path) {
      if (!m) {
        if (path.length < best.length) best = path
        return
      }
      if (path.length + 1 >= best.length || memo.get(m) <= path.length) return
      if (budget <= 0) { result.exact = false; return }
      budget--
      const order = active(m)
      if (path.length + Math.ceil(count(m) / order[0].size) >= best.length) return
      if (candidates.length > 20 || rows.length > 512) { result.exact = false; return }
      memo.set(m, path.length)
      let pivot
      for (let i = 0; i < rows.length; i++) {
        if ((bits[i] & m) && (!pivot || rows[i].options.length < pivot.options.length)) pivot = rows[i]
      }
      for (const {k} of order) {
        if (pivot.options.includes(k)) improve(m & ~masks.get(k), [...path, k])
      }
    }
    improve(rest, [])
    const chosen = new Set([...forced, ...best])
    const requests = new Map(kinds.filter(k => chosen.has(k)).map(kind => [kind, {person,kind,ids:[]}]))
    for (const r of rows) requests.get(r.options.find(k => chosen.has(k))).ids.push(r.id)
    result.requests.push(...[...requests.values()].filter(r => r.ids.length))
  }
  return result
}
if (typeof module !== 'undefined' && module.exports) module.exports = {plan}
