export function displayId(id) { return String(id) }
export function getRows(data) {
  return data.registry.map(entry => ({...entry, ...data.results.find(result => Number(result.id) === Number(entry.id)), id:entry.id}))
}
export function canExport(row) { return Boolean(row.reviewed) }
export function evidenceMatches(row, data) {
  return row.evidence && data.documents[row.id]?.join('\n').includes(row.evidence.quote)
}
export function confirm(row, data) { row.reviewed = true }
export function createCsv(rows) {
  return ['id,decision,rule',...rows.filter(canExport).map(r=>[r.id,r.decision,r.rule].join(','))].join('\n')
}
