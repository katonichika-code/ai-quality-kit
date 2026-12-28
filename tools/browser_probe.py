"""Initial inspection for isolated disposable synthetic apps only. No authenticated sessions."""
import argparse, json
from urllib.parse import urlsplit
from pathlib import Path
def local(url):
    try:
        p=urlsplit(url)
        return p.scheme in ('http','https') and p.hostname in ('localhost','127.0.0.1','::1') and p.username is None and p.password is None
    except ValueError: return False
def allowed_request(url, method):
    return local(url) and method in ("GET","HEAD")
def parse_widths(value):
    widths = [int(v.strip()) for v in value.split(',')]
    if not widths or len(widths) > 12 or len(set(widths)) != len(widths) or any(w < 240 or w > 3840 for w in widths):
        raise ValueError('provide 1–12 unique widths between 240 and 3840')
    return widths
def run(url, output, chromium=None, widths=(390,768,1280)):
    if not local(url): raise ValueError('local URL only')
    output=Path(output)
    output.mkdir(parents=True,exist_ok=False)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=chromium, chromium_sandbox=True)
        try:
            for width in widths:
                ctx=browser.new_context(viewport={'width':width,'height':850},service_workers='block',accept_downloads=False)
                ctx.route('**/*',lambda route: route.continue_() if allowed_request(route.request.url,route.request.method) else route.abort())
                if hasattr(ctx,'route_web_socket'):
                    ctx.route_web_socket('**/*',lambda ws: ws.close())
                else:
                    raise RuntimeError('WebSocket blocking unavailable; update approved Playwright or isolate network')
                page=ctx.new_page()
                errors=[]
                page.on('pageerror',lambda error:errors.append(str(error)))
                page.goto(url,wait_until='domcontentloaded',timeout=15000)
                if not local(page.url): raise RuntimeError('nonlocal navigation')
                data=page.evaluate("""() => ({title:document.title, viewport:innerWidth, scrollWidth:document.documentElement.scrollWidth, buttons:document.querySelectorAll('button').length, inputs:document.querySelectorAll('input').length, headings:[...document.querySelectorAll('h1,h2,h3')].map(e=>e.innerText)})""")
                data['page_errors']=errors
                data['capture_scope']='initial page only; no business task or persistence verified'
                page.screenshot(path=str(output/f'{width}.png'),full_page=True)
                page.screenshot(path=str(output/f'{width}-viewport.png'),full_page=False)
                (output/f'{width}.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
                ctx.close()
        finally: browser.close()
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('url');a.add_argument('--output',required=True);a.add_argument('--chromium');a.add_argument('--widths', type=parse_widths, default=(390,768,1280));args=a.parse_args()
    run(args.url,args.output,args.chromium,args.widths)
