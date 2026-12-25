"""下单邮件的整套测试：本机起一个假的 Resend 和真的后端，不联网，半分钟左右。要 Linux 或 macOS。"""
import json,os,pty,re,signal,sqlite3,subprocess,sys,tempfile,threading,time,urllib.request,urllib.error
from http.server import *
HERE=os.path.dirname(os.path.abspath(__file__));PROG=os.path.join(HERE,"../../server/diancai.py")
SECRET="re_TestOnly_abcdef123456"; TO="someone.test@example.com"
class R(BaseHTTPRequestHandler):
    mode="ok"; seen={}; sent=[]; reqs=[]
    def log_message(s,*a):pass
    def out(s,c,j):
        b=json.dumps(j).encode();s.send_response(c);s.send_header("Content-Length",str(len(b)));s.end_headers();s.wfile.write(b)
    def do_GET(s):
        k=s.headers["Authorization"]
        if k=="Bearer re_full_access_key": return s.out(200,{"data":[]})
        if k!="Bearer "+SECRET: return s.out(400,{"name":"validation_error","message":"API key is invalid"})
        s.out(401,{"name":"restricted_api_key","message":"This API key is restricted to only send emails."})
    def do_POST(s):
        raw=s.rfile.read(int(s.headers["Content-Length"]));k=s.headers["Idempotency-Key"];R.reqs.append(k);m=R.mode
        assert s.headers["User-Agent"].startswith("diancai/") and 0<len(k)<=256
        if m=="500": return s.out(500,{"name":"application_error"})
        if m=="domain": return s.out(403,{"name":"validation_error","message":"The x domain is not verified."})
        if m=="key" or s.headers["Authorization"]!="Bearer "+SECRET: return s.out(401,{"name":"validation_error","message":"API key is invalid"})
        if m=="quota": return s.out(429,{"name":"daily_quota_exceeded"})
        if k in R.seen:
            if R.seen[k]!=raw: return s.out(409,{"name":"invalid_idempotent_request"})
        else: R.seen[k]=raw;R.sent.append(json.loads(raw))
        if m=="hang": time.sleep(1.2); s.close_connection=True; s.connection.close(); return
        s.out(200,{"id":"x"})
fake=ThreadingHTTPServer(("127.0.0.1",0),R);threading.Thread(target=fake.serve_forever,daemon=True).start()
T=tempfile.mkdtemp();C=T+"/config.json"
json.dump({"site":"https://fengxinyushizhu.xin","domain":"x","port":18799,"host":"127.0.0.1","db":T+"/orders.db","backups":T+"/b","origins":["https://fengxinyushizhu.xin"],"rate_per_minute":9999},open(C,"w"))
env=dict(os.environ,DIANCAI_CONFIG=C,PROG=PROG,DIANCAI_MAIL_API="http://127.0.0.1:%d"%fake.server_port,PYTHONUNBUFFERED="1")
log=open(T+"/log","ab")
def cli(*a,ok=True):
    p=subprocess.run([sys.executable,"-I",PROG,*a],env=env,capture_output=True,text=True,stdin=subprocess.DEVNULL)
    assert (p.returncode==0)==ok,(a,p);return p.stdout+p.stderr
links=cli("init");W=re.search(r"menu/#k=(\S+)",links)[1];V=re.search(r"orders/#k=(\S+)",links)[1]
srv=None
def up():
    global srv;srv=subprocess.Popen([sys.executable,HERE+"/serve_fast.py","serve"],env=env,stdout=log,stderr=log)
    for _ in range(50):
        try: urllib.request.urlopen("http://127.0.0.1:18799/health",timeout=1);return
        except OSError: time.sleep(.1)
    raise SystemExit("no start")
def down(sig=signal.SIGTERM): srv.send_signal(sig);srv.wait()
def api(m,b=None,code=None):
    r=urllib.request.Request("http://127.0.0.1:18799/v1/orders",method=m,data=json.dumps(b).encode() if b else None,headers={"Authorization":"Bearer "+(code or (W if b else V)),"Content-Type":"application/json"})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: return dict(json.load(e),status=e.code)
rev=[int(time.time()*1000)];today=time.strftime("%Y-%m-%d",time.gmtime())
def O(items,dev="aaaaaaaaaaaa",same=False,day=today,**k):
    if not same: rev[0]+=1
    t0=time.time();r=api("PUT",dict(day=day,device=dev,rev=rev[0],items=[{"id":i,"name":n,"note":x} for i,n,x in items],meal=k.get("meal","晚饭"),more=k.get("more",""),memo=k.get("memo","")));assert time.time()-t0<.5;return r
def n(): return len(R.sent)
def until(f,t=6):
    e=time.time()+t
    while time.time()<e:
        if f(): return True
        time.sleep(.05)
    raise AssertionError((n(),R.reqs[-3:],open(T+"/log").read()[-600:]))
A=("mapo-doufu","麻婆豆腐","微辣、少油");B=("kele-jichi","可乐鸡翅","");M=("mifan","白米饭","")
def tty(cmd,answers):
    pid,fd=pty.fork()
    if pid==0: os.execve(sys.executable,[sys.executable,"-I",PROG,cmd],env)
    out=b"";
    for want,a in answers:
        while want.encode() not in out.split(b"<<")[-1]: out+=os.read(fd,4096)
        out+=b"<<";os.write(fd,(a+"\n").encode())
    try:
        while True:
            x=os.read(fd,4096)
            if not x: break
            out+=x
    except OSError: pass
    return os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]),out.decode()
up()
assert O([M],dev="cccccccccccc")["ok"];time.sleep(1);assert n()==0;assert api("GET")["mail"]=={"on":False,"stuck":None};print("1 没开邮件：照常存，不发")
assert "亲手" in cli("mail-setup",ok=False)
c,o=tty("mail-setup",[("Gmail",TO),("密钥","re_full_access_key")]);assert c and "太大" in o and not os.path.exists(T+"/mail.json")
c,o=tty("mail-setup",[("Gmail",TO),("密钥","re_wrong_wrong1")]);assert c and "不认" in o and not os.path.exists(T+"/mail.json")
c,o=tty("mail-setup",[("Gmail","x"),("不像邮箱",TO),("密钥","hello"),("不像 Resend",SECRET)]);assert c==0,o;assert SECRET not in o;assert oct(os.stat(T+"/mail.json").st_mode)[-3:]=="640"
assert json.load(open(T+"/mail.json"))["from"]=="order@fengxinyushizhu.xin";print("2 设置：不回显、权限太大和错的密钥不存 OK")
cli("mail-test");assert n()==1 and "测试" in R.sent[0]["subject"];print("3 测试邮件 OK")
time.sleep(.5);assert n()==1
assert O([A,B],memo="七点到家\n<b>别放</b>香菜")["ok"];until(lambda:n()==2);x=R.sent[-1];print(x["subject"]);print(x["text"]);assert "&lt;b&gt;" in x["html"] and "<b>别放" not in x["html"] and x["from"]=="点菜单 <order@fengxinyushizhu.xin>" and x["to"]==[TO];open(T+"/m1.html","w").write(x["html"])
for _ in range(3): O([A,B],memo="七点到家\n<b>别放</b>香菜",same=True)
O([B,A],memo="七点到家\n<b>别放</b>香菜");time.sleep(1.6);assert n()==2;print("4 发一封；重复提交、只换顺序都不再发 OK")
O([A,B,M]);O([A,M]);O([("mapo-doufu","麻婆豆腐","不辣"),M],meal="午饭",more="酸梅汤");until(lambda:n()==3);time.sleep(1.3);assert n()==3;x=R.sent[-1];print(x["subject"]);print(x["text"]);open(T+"/m2.html","w").write(x["html"]);print("5 连改三次合成一封 OK")
O([A]);O([("mapo-doufu","麻婆豆腐","不辣"),M],meal="午饭",more="酸梅汤");time.sleep(1.5);assert n()==3;print("6 改了又改回去：不发 OK")
t0=time.time();k=0
while time.time()-t0<3.3: k+=1;O([A,("x-x","菜%d"%k,"")]);time.sleep(.15)
assert n()>=4,n();until(lambda:"菜%d"%k in R.sent[-1]["text"]);print("7 一直改也不会一直拖着，最后一版发到了，共",n()-3,"封 OK")
s=n();R.mode="domain";O([A,B],dev="bbbbbbbbbbbb");time.sleep(1);assert n()==s;g=api("GET");assert g["mail"]=={"on":True,"stuck":"domain"} and any(o["items"][1:] and o["items"][1]["name"]=="可乐鸡翅" for o in g["orders"]);st=cli("mail-status");assert "Verified" in st and "1 封在等" in st;print(st.strip())
R.mode="ok";time.sleep(1.2);assert n()==s;cli("mail-retry");until(lambda:n()==s+1);assert "另一个浏览器" in R.sent[-1]["text"];assert api("GET")["mail"]["stuck"] is None;print("8 域名没验证好：照存、说得清、弄好后补发 OK")
s=n();R.mode="500";O([M],day=time.strftime("%Y-%m-%d",time.gmtime(time.time()-86400)));time.sleep(1);assert n()==s;down(signal.SIGKILL);R.mode="ok";up();until(lambda:n()==s+1);print("9 失败、强杀、重启后补发 OK")
s=n();R.mode="hang";O([A,M]);until(lambda:n()==s+1);down(signal.SIGKILL);R.mode="ok";up();until(lambda:R.reqs.count(R.reqs[-1])>=2);time.sleep(1);assert n()==s+1;print("10 发成了但没来得及记下就被杀：重启后再问一次，不会多一封 OK")
R.mode="key";O([B]);until(lambda:api("GET")["mail"]["stuck"]=="key");assert "密钥不对" in cli("mail-status");O([B,M]);R.mode="ok";s=n();cli("mail-retry");until(lambda:n()==s+1);assert "白米饭" in R.sent[-1]["text"];time.sleep(.3)
R.mode="quota";O([B,A]);until(lambda:api("GET")["mail"]["stuck"]=="quota");R.mode="ok";s=n();cli("mail-retry");until(lambda:n()==s+1);print("11 密钥失效、额度用完：排队，好了发最新的 OK")
s=n();assert O([],meal="")["ok"];until(lambda:n()==s+1);x=R.sent[-1];assert x["subject"].startswith("不点了");print(x["subject"],"|",x["text"].replace("\n"," / "));assert O([],dev="dddddddddddd",meal="").get("error")=="empty";print("12 不点了 OK")
open(T+"/mail.json","w").write("{坏");assert O([A,B,M])["ok"];print("13 邮件配置坏了也照存 OK")
json.dump({"from":"order@fengxinyushizhu.xin","to":TO,"key":SECRET,"api":env["DIANCAI_MAIL_API"]},open(T+"/mail.json","w"))
db=sqlite3.connect(T+"/orders.db");db.execute("DELETE FROM mail_log");db.executemany("INSERT INTO mail_log VALUES(?)",[(int(time.time()*1000),)]*20);db.commit()
s=n();O([M,B]);time.sleep(2);assert n()==s;db.execute("DELETE FROM mail_log");db.commit();until(lambda:n()==s+1);print("14 一天封顶，过后再发 OK")
db.execute("DROP TABLE mail");db.commit();r=O([A]);assert r["ok"];assert api("PUT",dict(day=today,device="aaaaaaaaaaaa",rev=rev[0],items=[{"id":"a","name":"b"}]))["ok"];print("15 邮件的表坏了也照存 OK")
down();up();cli("mail-off");assert not os.path.exists(T+"/mail.json")
L=open(T+"/log").read();assert not [w for w in (SECRET,TO,W,V,"豆腐","example.com") if w in L];print("16 日志里没有密钥、邮箱、口令、菜名 OK");down()
