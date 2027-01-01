"""Optional loopback UI. No network model use without --live, key and per-action consent."""
import argparse
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit
import rm_ai

ROOT = Path(__file__).resolve().parents[1]
FILES = {'index.html':'text/html','style.css':'text/css',
         **{x+'.js':'text/javascript' for x in ['engine','revision','revision-ui','io','sample','app','vendor/xlsx']}}
mutex = Lock()


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def respond(self, code, payload, mime='application/json'):
        if not isinstance(payload,bytes):
            payload=json.dumps(payload,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type',mime+'; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Content-Length',str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def allowed(self):
        return self.headers.get('Host') == self.server.address

    def do_GET(self):
        if not self.allowed():
            return self.respond(403,{})
        key=urlsplit(self.path).path[1:] or 'index.html'
        if key not in FILES:
            return self.respond(404,{})
        data=(ROOT/key).read_bytes()
        if key=='index.html' and self.server.live:
            data=data.replace(b'<body>',b'<body data-local="live">')
        self.respond(200,data,FILES[key])

    def do_POST(self):
        if (not self.server.live or not self.allowed() or self.path!='/api/rm'
                or self.headers.get('Origin')!='http://'+self.server.address
                or self.headers.get('X-RM-Consent')!='synthetic-only'
                or self.headers.get_content_type()!='application/json'):
            return self.respond(403,{})
        if not mutex.acquire(False):
            return self.respond(409,{'error':'別の処理を実行中です'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=2_000_000:
                return self.respond(413,{})
            data=json.loads(self.rfile.read(length))
            dry=rm_ai.run(data,self.server.model)
            if dry['plannedCalls']>10:
                return self.respond(400,{'error':'1回10件の試行上限です'})
            self.respond(200,rm_ai.run(data,self.server.model,live=True))
        except (ValueError,KeyError,TypeError):
            self.respond(400,{'error':'入力または応答を確認してください。通信失敗の場合は設定も確認してください。'})
        finally:
            mutex.release()


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--live',action='store_true')
    p.add_argument('--model',default='gpt-5.4')
    args=p.parse_args()
    if args.live and not os.environ.get('OPENAI_API_KEY','').strip():
        p.error('OPENAI_API_KEY が必要です')
    http=ThreadingHTTPServer(('127.0.0.1',8731),Handler)
    http.address='127.0.0.1:8731'
    http.live=args.live
    http.model=args.model
    print('http://'+http.address, '実API有効' if args.live else 'オフライン',flush=True)
    http.serve_forever()
