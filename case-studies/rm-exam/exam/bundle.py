from pathlib import Path
import base64
app=Path('app')
s=(app/'index.html').read_text().replace('<link rel="stylesheet" href="style.css">','<style>'+ (app/'style.css').read_text()+'</style>')
for name in ('cases','excel','ppt','main'):
 script=(app/(name+'.js')).read_text()
 if name=='main':script=script.replace('href="sample.pptx" download','href="data:application/vnd.openxmlformats-officedocument.presentationml.presentation;base64,'+base64.b64encode((app/'sample.pptx').read_bytes()).decode()+'" download="sample.pptx"')
 s=s.replace('<script src="'+name+'.js"></script>','<script>'+script+'</script>')
Path('RM-Exam.html').write_text(s)
