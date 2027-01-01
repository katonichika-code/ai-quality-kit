// Directional counts are separate so an increase never cancels a decrease.
function differences(rows,cid){
 const groups={up:[],down:[],same:[]}
 for(const a of rows){
   const proposed=a.proposal?.find(m=>m.cid===cid)
   if(!proposed||!settled(a))continue
   const actual=a.marks.find(m=>m.cid===cid)
   const delta=actual.points-proposed.points
   groups[delta===0?'same':delta>0?'up':'down'].push({a,proposed,actual})
 }
 return groups
}
function findings(q,rows){
 const results=q.criteria.map(c=>{
   const {up,down,same}=differences(rows,c.id)
   const size=up.length+down.length+same.length
   if(!size)return ''
   const group=(xs,caption)=>xs.length?'<details><summary>'+caption+' '+xs.length+'件</summary>'+xs.map(({a,proposed,actual})=>'<div class="finding">'+jump(a)+'　'+proposed.points+' → '+actual.points+'点　'+esc(a.memo)+'<p>元の根拠　'+esc(proposed.quote||'なし')+'</p><p>確定条件　'+esc(c.levels.find(x=>x.points===actual.points)?.text)+'</p></div>').join('')+'</details>':caption+' 0件'
   return '<tr><td>'+esc(c.name)+'</td><td>'+size+'</td><td>'+group(up,'引上げ')+'</td><td>'+group(down,'引下げ')+'</td><td>'+(up.length?'別解や部分点の見落としを確認。':'')+(down.length?'加点に必要な根拠を確認。':'')+(!up.length&&!down.length?'変更なし':'')+'</td></tr>'
 }).join('')
 return '<section class="panel"><h2>'+esc(q.title)+'　採点案からの変更</h2>'+(results?'<p>確定済みで採点案がある答案だけを比較します。</p><div class="scroll"><table><thead><tr><th>採点項目</th><th>比較数</th><th>案より高い</th><th>案より低い</th><th>見直す点</th></tr></thead><tbody>'+results+'</tbody></table></div>':'比較できる確定答案がありません。')+'</section>'
}
