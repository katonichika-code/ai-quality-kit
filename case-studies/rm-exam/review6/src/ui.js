const $=id=>document.getElementById(id),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const btn=(label,fn,style='',disabled=false)=>'<button type="button" class="'+style+'" onclick="'+esc(fn)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>'
const upload=(label,fn,ext)=>'<label class="upload">'+label+'<input aria-label="'+label+'" type="file" accept="'+ext+'" onchange="if(this.files.length)'+fn+'(this.files[0]);this.value=\'\'"></label>'
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const pill=x=>'<span class="pill '+(x==='確定'?'ok':x==='保留'?'amber':'')+'">'+esc(x)+'</span>'
const rules=q=>table(['項目','得点別の条件'],q.criteria.map(c=>[esc(c.name)+(c.proof?'<br><small>満点時　'+esc(c.proof)+'</small>':''),c.levels.map(l=>'<b>'+l.points+'点</b>　'+esc(l.text)).join('<br>')]))
const select=(id,options,current,fn)=>'<select aria-label="'+id+'" onchange="'+fn+'">'+options.map(([x,t])=>'<option value="'+esc(x)+'" '+(x===current?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'
function promptInfo(q){return '<details class="info"><summary>事例・財務資料と模範解答</summary><p>'+esc(q.info)+'</p><strong>模範解答</strong><p>'+esc(q.model)+'</p><small>'+esc(q.source)+'</small></details>'}
function notify(msg){$('message').textContent=msg}
window.onerror=(m,s,l,c,x)=>{notify(x?.message||m);return true}
window.onunhandledrejection=x=>notify(x.reason.message)
