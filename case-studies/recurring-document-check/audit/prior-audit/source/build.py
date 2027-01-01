from pathlib import Path
from base64 import b64encode
def script(name):
 return '<script>'+Path(name).read_text().replace('</script','<\\/script')+'\n</script>'
Path('SashieFlow.html').write_text(Path('ui.html').read_text()+script('vendor/xlsx.js')+script('vendor/pdf.min.js')+'<script>pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([Uint8Array.from(atob("'+b64encode(Path('vendor/pdf.worker.min.js').read_bytes()).decode()+'"),x=>x.charCodeAt(0))],{type:"text/javascript"}))</script>'+script('engine.js')+script('clause.js')+Path('theme.html').read_text()+Path('studio.html').read_text()+'<script>'+'\n'.join(Path(k+'.js').read_text() for k in ['rows','planner','logic','catalog','app','flow','studio'])+'</script>')