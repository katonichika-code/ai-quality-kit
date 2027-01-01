from pathlib import Path as P
import json
data={k:json.loads(P('lab/'+k+'.json').read_text()) for k in ('answers','q','revised','common')}
P('src/workshop.js').write_text('const workshop='+json.dumps(data,ensure_ascii=False)+';')
s=P('src/index.html').read_text().split('<!--JS-->')[0].rstrip()+'\n<!--JS-->'
for f in 'cases excel ppt domain storage demo ui author rubric application exchange workshop pilot insights decision pages review'.split():s+=f'<script src="{f}.js"></script>\n'
s+='<script>window.ready=boot()</script></html>'
P('src/index.html').write_text(s)
P('tests/host.html').write_text(s.replace('<title>','<base href="../src/"><title>').replace('window.ready','window.api={get e(){return E},get d(){return D},get v(){return V},Domain,Store,Demo,Author};window.ready'))
for f in P('src').glob('*.js'):s=s.replace(f'<script src="{f.name}"></script>','<script>'+f.read_text().replace('</script','<\\/script')+'</script>')
for f in P('src').glob('*.css'):s=s.replace(f'<link rel="stylesheet" href="{f.name}">','<style>'+f.read_text()+'</style>')
P('RM-Review6.html').write_text(s)
