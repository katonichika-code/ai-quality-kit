from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading, pathlib,shutil
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0), Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/'%server.server_port
with sync_playwright() as pl:
 b=pl.chromium.launch()
 p=b.new_page(viewport={'width':1366,'height':768})
 p.on('pageerror',lambda err:print(err))
 p.set_default_timeout(5000)
 failures=[]
 for name,done in [('legacy','{'),('routes','PASS'),('suite','DONE')]:
  p.goto(url+'tests/'+name+'.html')
  try:p.wait_for_function("s=>{let t=document.querySelector('pre').innerText;return t.includes(s)||/Error|FAIL/.test(t)}",arg=done,timeout=60000)
  except:pass
  t=p.locator('pre').inner_text()
  pathlib.Path('proof/'+name+'.txt').write_text(t)
  print(name,t[-450:])
  if done not in t:failures.append(name)
 p.goto(url+'RM-Review6.html')
 p.get_by_role('button',name='採点案を確認する').click()
 p.locator('.proof').first.wait_for()
 p.screenshot(path='proof/RM6.jpg',quality=88)
 b.close()
 assert not failures,failures
