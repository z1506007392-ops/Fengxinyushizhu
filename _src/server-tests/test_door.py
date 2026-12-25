"""进门密码的整套测试。开头借用 test_mail.py 里起后端的那一段。"""
import os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"test_mail.py"),encoding="utf8").read(); i=src.index('up()\nassert O([M]'); exec(src[:i])
def door(m,b=None,ip="1.1.1.1"):
    r=urllib.request.Request("http://127.0.0.1:18799/v1/door",method=m,data=json.dumps(b).encode() if b is not None else None,headers={"Content-Type":"application/json","X-Forwarded-For":ip,"Origin":"https://fengxinyushizhu.xin"})
    try: r=urllib.request.urlopen(r);return dict(json.load(r),status=r.status)
    except urllib.error.HTTPError as e: return dict(json.load(e),status=e.code)
up();assert door("GET")["on"] is False and door("POST",{"password":"x"})["status"]==409
r=urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:18799/v1/door",method="OPTIONS",headers={"Origin":"https://fengxinyushizhu.xin"}));assert "POST" in r.headers["Access-Control-Allow-Methods"]
assert "亲手" in cli("door-setup",ok=False)
for e in ({},{"LANG":"C","LC_ALL":"C"},{"LANG":"zh_CN.UTF-8","LC_ALL":""}):
    env.update(e);c,o=tty("door-setup",[("想好的密码："," "),("想好的密码："," 五月的 西瓜")]);assert c==0,o;assert "西瓜" not in o and "没收到" in o and "一共 5 个字" in o,o
    z=door("POST",{"password":"五月的西瓜 "});assert z["status"]==200,(e,z,o)
assert oct(os.stat(T+"/door.json").st_mode)[-3:]=="640" and "西瓜" not in open(T+"/door.json").read();print("设置、中文、不回显 OK")
P=door("POST",{"password":"五月的西瓜"})["code"];assert O([A])["ok"];assert api("PUT",dict(day=today,device="eeeeeeeeeeee",rev=5,items=[{"id":"a","name":"b"}]),code=P)["ok"];assert api("GET",code=P)["status"]==403
for i in range(8): assert door("POST",{"password":"猜%d猜猜"%i},"2.2.2.2")["status"]==403
assert door("POST",{"password":"五月的西瓜"},"2.2.2.2")["status"]==429 and door("POST",{"password":"五月的西瓜"},"3.3.3.3")["ok"]
for i in range(50): door("POST",{"password":"猜%d猜猜"%i},"9.9.%d.9"%(i//8))
assert door("POST",{"password":"五月的西瓜"},"4.4.4.4")["status"]==429;assert api("PUT",dict(day=today,device="eeeeeeeeeeee",rev=6,items=[{"id":"a","name":"b"}]),code=P)["ok"] and O([B])["ok"];print("限次数；进过门的和点菜链接不受影响 OK")
for b in ([],{"password":1},{"password":""},{"password":"x"*300}): assert door("POST",b)["status"]==400
assert door("POST",{"password":"x"*3000})["status"]==413
old=P;down();up();c,o=tty("door-setup",[("想好的密码：","Summer 2026!")]);assert c==0 and "旧密码" in o;assert api("PUT",dict(day=today,device="eeeeeeeeeeee",rev=7,items=[{"id":"a","name":"b"}]),code=old)["status"]==401;assert door("POST",{"password":"五月的西瓜"})["status"]==403;assert door("POST",{"password":"ｓUMMER2026! "})["ok"];assert O([A])["ok"];print("换密码：旧的失效，点菜链接照旧 OK")
open(T+"/door.json","w").write("{坏");assert door("GET")["on"] is False;cli("door-off");assert "没设" in cli("door-status")
L=open(T+"/log").read();assert not [w for w in ("西瓜","ummer","猜",old,W) if w in L];down();up();c,o=tty("door-setup",[("想好的密码：","731")]);assert c==0 and door("POST",{"password":"731"})["ok"];down();print("日志干净 OK")
