# 假的 Resend，给 container-*.sh 用
import json
from http.server import *
K="Bearer re_TestOnly_abcdef123456"
class H(BaseHTTPRequestHandler):
    def log_message(s,*a):pass
    def o(s,c,j):
        b=json.dumps(j).encode();s.send_response(c);s.send_header("Content-Length",str(len(b)));s.end_headers();s.wfile.write(b)
    def do_GET(s): s.o(401,{"name":"restricted_api_key"}) if s.headers["Authorization"]==K else s.o(400,{"name":"validation_error","message":"API key is invalid"})
    def do_POST(s):
        d=json.loads(s.rfile.read(int(s.headers["Content-Length"])))
        import os
        if os.path.exists("/tmp/unverified"): return s.o(403,{"name":"validation_error","message":"not verified"})
        open("/tmp/sent","a").write(json.dumps(d,ensure_ascii=False)+"\n");s.o(200,{"id":"1"})
ThreadingHTTPServer(("127.0.0.1",2599),H).serve_forever()
