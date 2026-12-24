#!/usr/bin/env python3
"""点菜记录的小后端。只用 Python 自带的库（3.8 以上），数据放在一个 SQLite 文件里。

  diancai.py serve            启动服务（只听本机，前面由 Caddy 或已有的 Nginx 做 https）
  diancai.py init             第一次用：建数据库、生成两个口令，并把两条链接打印出来
  diancai.py new-code write   换掉点菜口令（旧的马上失效）
  diancai.py new-code view    换掉查看口令
  diancai.py backup           备份一次，并删掉过老的备份
  diancai.py check 文件       检查一个备份文件是不是完好
  diancai.py export           把全部记录以 JSON 打印出来
  diancai.py mail-setup       开启下单邮件：问收信邮箱和密钥（要人亲手输入）
  diancai.py mail-test        发一封测试邮件
  diancai.py mail-status      邮件开没开、有没有卡住
  diancai.py mail-retry       没发出去的马上再试
  diancai.py mail-off         关掉邮件，删掉存着的密钥
  diancai.py door-setup       给网站设一个进门密码，或者换一个（要人亲手输入）
  diancai.py door-off         去掉进门密码

配置文件默认是 /etc/diancai/config.json，可用环境变量 DIANCAI_CONFIG 换。
口令只存 SHA-256，原文只在生成时打印一次。日志里不写口令、邮箱和密钥，也不写点了什么。
邮件的配置单独放在旁边的 mail.json，进门密码的放在 door.json，只有 root 和这个服务读得到。
进门密码也不存原文，只存加盐的 scrypt。输对的人会拿到一条点菜口令，换密码时它跟着换。
"""
import collections, datetime, hashlib, hmac, html, http.client, json, os, re, secrets, socket, sqlite3, ssl, sys, threading, time, unicodedata
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

VERSION = "3"
CONFIG = os.environ.get("DIANCAI_CONFIG", "/etc/diancai/config.json")
MAX_BODY = 16 * 1024          # 一张单子最多 16 KB
MAX_ROWS = 20000              # 整个库最多这么多张单子
MAX_DEVICES_PER_DAY = 10
KEEP_BACKUPS = 30
MAIL_CONFIG = os.path.join(os.path.dirname(CONFIG), "mail.json")
DOOR_CONFIG = os.path.join(os.path.dirname(CONFIG), "door.json")
DOOR_WRONG_PER_IP = 8         # 同一个地方，十分钟里最多错这么多次
DOOR_WRONG_ALL = 30           # 所有地方加起来，一小时里最多错这么多次
MAIL_API = "https://api.resend.com"
MAIL_FIRST_WAIT = 15          # 第一次收到，等这么多秒再发，马上又改的就合成一封
MAIL_CHANGE_WAIT = 120        # 改过的单子，停下来两分钟不改了再发
MAIL_CHANGE_MAX = 600         # 一直在改，最多攒十分钟
MAIL_RETRY = (60, 120, 300, 600, 1800, 3600)
MAIL_GIVE_UP = 7 * 86400      # 七天还发不出去就不再试，单子在查看页里还有
MAIL_PER_DAY = 20             # 24 小时最多这么多封，免得把发信服务的额度占光
DAY = re.compile(r"\d{4}-\d\d-\d\d")
DEVICE = re.compile(r"[a-z0-9]{12,32}")

SCHEMA = """
CREATE TABLE IF NOT EXISTS orders(
  day TEXT NOT NULL, device TEXT NOT NULL, rev INTEGER NOT NULL,
  body TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
  PRIMARY KEY(day, device));
CREATE TABLE IF NOT EXISTS mail(
  day TEXT NOT NULL, device TEXT NOT NULL,
  sent TEXT,
  due INTEGER, since INTEGER, tries INTEGER NOT NULL DEFAULT 0, error TEXT, refused INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(day, device));
CREATE TABLE IF NOT EXISTS mail_log(at INTEGER NOT NULL);
"""
# mail 一行对应一张单子：sent 是上次发出去的内容，due 是下次该发的时间（空的就是没有要发的），
# refused 是被明确拒收过几次


def load_config():
    with open(CONFIG, encoding="utf-8") as f:
        return json.load(f)


def save_config(cfg):
    """先写临时文件再换上去，权限和属主照旧。"""
    st = os.stat(CONFIG)
    tmp = CONFIG + ".tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
        f.write("\n")
        f.flush()
        os.fsync(f.fileno())
    os.chmod(tmp, st.st_mode & 0o777)
    if os.geteuid() == 0:
        os.chown(tmp, st.st_uid, st.st_gid)
    os.replace(tmp, CONFIG)


def connect(cfg):
    db = sqlite3.connect(cfg["db"], timeout=10, isolation_level=None)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA synchronous=FULL")
    return db


def digest(code):
    return hashlib.sha256(code.encode("utf-8")).hexdigest()


# ---------------------------------------------------------------- 校验

class Bad(Exception):
    def __init__(self, status, code):
        super().__init__(code)
        self.status, self.code = status, code


def text(v, limit):
    if v is None:
        return ""
    if not isinstance(v, str):
        raise Bad(400, "bad_text")
    v = "".join(c for c in v if c == "\n" or (ord(c) >= 32 and ord(c) != 127 and not 0xD800 <= ord(c) <= 0xDFFF)).strip()
    if len(v) > limit:
        raise Bad(400, "too_long")
    return v


def parse_order(raw):
    try:
        o = json.loads(raw.decode("utf-8"))
    except (ValueError, RecursionError):
        raise Bad(400, "bad_json")
    if not isinstance(o, dict):
        raise Bad(400, "bad_json")
    day, device, rev = o.get("day"), o.get("device"), o.get("rev")
    if not isinstance(day, str) or not DAY.fullmatch(day):
        raise Bad(400, "bad_day")
    try:
        d = datetime.date.fromisoformat(day)
    except ValueError:
        raise Bad(400, "bad_day")
    gap = (d - datetime.datetime.now(datetime.timezone.utc).date()).days
    if gap > 2 or gap < -120:      # 断网时攒下的单子可以补发，太离谱的不收
        raise Bad(400, "bad_day")
    if not isinstance(device, str) or not DEVICE.fullmatch(device):
        raise Bad(400, "bad_device")
    if isinstance(rev, bool) or not isinstance(rev, int) or not 0 < rev < 10 ** 14:
        raise Bad(400, "bad_rev")
    items = o.get("items")
    if not isinstance(items, list) or len(items) > 40:
        raise Bad(400, "bad_items")
    clean = []
    for it in items:
        if not isinstance(it, dict):
            raise Bad(400, "bad_items")
        name = text(it.get("name"), 40)
        if not name:
            raise Bad(400, "bad_items")
        clean.append({"id": text(it.get("id"), 40), "name": name, "note": text(it.get("note"), 200)})
    body = {"meal": text(o.get("meal"), 10), "items": clean, "more": text(o.get("more"), 200), "memo": text(o.get("memo"), 300)}
    return day, device, rev, body


def is_empty(body):
    return not body["items"] and not body["more"] and not body["memo"]


# ---------------------------------------------------------------- 进门密码

def load_door():
    """没设密码返回 None，网站就照常开着。"""
    try:
        with open(DOOR_CONFIG, encoding="utf-8") as f:
            d = json.load(f)
        return d if all(isinstance(d.get(k), str) and d[k] for k in ("salt", "hash", "pass")) else None
    except FileNotFoundError:
        return None
    except (OSError, ValueError):
        print("door: config unreadable", file=sys.stderr, flush=True)
        return None


def plain(word):
    """手机输入法会带出全角、大写和空格，这些都不算错。"""
    return "".join(unicodedata.normalize("NFKC", word).casefold().split())


def stretch(word, salt):
    return hashlib.scrypt(plain(word).encode("utf-8", "replace"), salt=bytes.fromhex(salt), n=2 ** 14, r=8, p=1).hex()


# ---------------------------------------------------------------- 下单邮件

def load_mail():
    """没开邮件返回 None。配置坏了也当没开，但会在日志里说一声。"""
    try:
        with open(MAIL_CONFIG, encoding="utf-8") as f:
            m = json.load(f)
        return m if all(isinstance(m.get(k), str) and m[k] for k in ("from", "to", "key")) else None
    except FileNotFoundError:
        return None
    except (OSError, ValueError):
        print("mail: config unreadable", file=sys.stderr, flush=True)
        return None


def save_private(path, obj):
    """写一个只有 root 和这个服务读得到的文件。先写临时文件，再整个换上去。"""
    st = os.stat(CONFIG)
    tmp = path + ".tmp"
    if os.path.lexists(tmp):
        os.remove(tmp)
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
        f.write("\n")
        f.flush()
        os.fsync(f.fileno())
        if os.geteuid() == 0:
            os.fchown(f.fileno(), 0, st.st_gid)
        os.fchmod(f.fileno(), 0o640)
    os.replace(tmp, path)


def changes(old, new):
    """两张单子差在哪，一条一句。只是换了顺序就算没改。"""
    a = {(i["id"], i["name"]): i["note"] for i in old["items"]}
    b = {(i["id"], i["name"]): i["note"] for i in new["items"]}
    out = []
    plus, minus = [k[1] for k in b if k not in a], [k[1] for k in a if k not in b]
    if plus:
        out.append("加了" + "、".join(plus))
    if minus:
        out.append("去掉了" + "、".join(minus))
    for k in b:
        if k in a and a[k] != b[k]:
            out.append("%s的口味改成：%s" % (k[1], b[k] or "没要求"))
    if old["meal"] != new["meal"]:
        out.append("改成%s" % new["meal"] if new["meal"] else "不写哪一顿了")
    for k, label in (("more", "还想吃"), ("memo", "备注")):
        if old[k] != new[k]:
            out.append("%s改成：%s" % (label, new[k]) if new[k] else "%s删掉了" % label)
    return out


def one_line(s, limit):
    s = " ".join("".join(c if c.isprintable() else " " for c in s).split())
    return s if len(s) <= limit else s[:limit - 1] + "…"


def compose(cfg, day, body, updated, before, twin):
    """把单子写成一封信：标题、纯文字、网页格式。同样的单子每次写出来都一字不差。"""
    d = datetime.date.fromisoformat(day)
    when = "%d月%d日 周%s" % (d.month, d.day, "一二三四五六日"[d.weekday()])
    head = when + (" " + body["meal"] if body["meal"] else "")
    items, diff = body["items"], changes(before, body) if before else []
    if is_empty(body):
        subject, title = "不点了：" + when, when + "不点了"
    else:
        names = "、".join(i["name"] for i in items[:4]) + ("等 %d 道" % len(items) if len(items) > 4 else "")
        subject = "点菜单：%s，%s" % (head, names or "写了想吃的") if not before else "点菜单改了：%s，%s" % (head, "，".join(diff))
        title = "%s，%s" % (head, "%d 道菜" % len(items) if items else "没选菜，写了要求")
    t = datetime.datetime.fromtimestamp(updated / 1000, datetime.timezone(datetime.timedelta(hours=8)))
    got = "收到时间：%d月%d日 %02d:%02d（北京时间）" % (t.month, t.day, t.hour, t.minute)
    notes = [(label, body[k]) for k, label in (("more", "还想吃"), ("memo", "备注")) if body[k]]
    site = cfg["site"].rstrip("/")
    also = "这天还有另一张单子，是在另一个浏览器里点的，查看页里能看到。" if twin else ""

    lines = [title, ""]
    if diff and not is_empty(body):
        lines += ["这次改了："] + ["- " + x for x in diff] + ["", "现在的整张单子："]
    lines += ["%d. %s%s" % (n, i["name"], "（%s）" % i["note"] if i["note"] else "") for n, i in enumerate(items, 1)]
    lines += ([""] if notes else []) + ["%s：%s" % x for x in notes]
    lines += ([""] if items or notes else []) + ([also] if also else []) + [got, "全部记录：%s/orders/" % site]

    e = lambda s: html.escape(s).replace("\n", "<br>")
    h = ['<div style="max-width:480px;font:16px/1.6 -apple-system,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;color:#33264a">',
         '<h2 style="font-size:20px;margin:0 0 12px;color:#b3281e">%s</h2>' % e(title)]
    if diff and not is_empty(body):
        h.append('<div style="background:#fff3cd;padding:8px 12px;margin:0 0 12px"><b>这次改了</b><br>%s</div>' % "<br>".join(e(x) for x in diff))
    if items:
        h.append('<ol style="margin:0 0 12px;padding-left:24px">')
        for i in items:
            name = "<b>%s</b>" % e(i["name"])
            if re.fullmatch(r"[a-z][a-z-]{2,38}", i["id"]):
                name += ' <a href="%s/menu/#dish/%s" style="font-size:14px">做法</a>' % (e(site), i["id"])
            h.append('<li style="margin:4px 0">%s%s</li>' % (name, "<br>" + e(i["note"]) if i["note"] else ""))
        h.append("</ol>")
    h += ['<p style="margin:0 0 8px"><b>%s：</b>%s</p>' % (a, e(b)) for a, b in notes]
    h.append('<p style="margin:16px 0 0;font-size:14px;color:#6b6078">%s%s<br><a href="%s/orders/">全部记录</a></p></div>'
             % (e(also) + "<br>" if also else "", e(got), e(site)))
    return one_line(subject, 90), "\n".join(lines) + "\n", "\n".join(h) + "\n"


def mail_call(m, method, path, payload=None, key=None):
    """问一次发信服务，返回（状态码，错误名，错误说明）。不跟着跳转，密钥只会给这一个地址。"""
    base = urlsplit(m.get("api") or MAIL_API)
    if base.scheme == "https":
        c = http.client.HTTPSConnection(base.hostname, base.port, timeout=20, context=ssl.create_default_context())
    elif base.hostname == "127.0.0.1":      # 只给本机测试用
        c = http.client.HTTPConnection(base.hostname, base.port, timeout=20)
    else:
        raise ValueError("mail api must be https")
    headers = {"Authorization": "Bearer " + m["key"], "User-Agent": "diancai/" + VERSION, "Accept": "application/json"}
    data = None
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
        headers["Idempotency-Key"] = key
    try:
        c.request(method, path, body=data, headers=headers)
        r = c.getresponse()
        raw = r.read(65536)
    finally:
        c.close()
    try:
        j = json.loads(raw.decode("utf-8"))
    except ValueError:
        j = {}
    j = j if isinstance(j, dict) else {}
    return r.status, str(j.get("name") or ""), str(j.get("message") or "")


MAIL_WORDS = {
    "key": "发信密钥不对，或者已经删掉了。去 Resend 新建一把，再运行一次 sudo diancai mail-setup",
    "domain": "发信的域名在 Resend 里还没显示 Verified，或者这把密钥没限到这个域名。弄好以后运行 sudo diancai mail-test",
    "quota": "Resend 今天或这个月的额度用完了，会自动再试",
    "refused": "Resend 不收这封信，多半是收信邮箱写错了，再运行一次 sudo diancai mail-setup",
    "network": "连不上 Resend，会自动再试",
}


def deliver(m, subject, text_, html_, key):
    """发一封。成了返回 None，不成返回原因（MAIL_WORDS 里的一种）。"""
    try:
        status, name, msg = mail_call(m, "POST", "/emails", {
            "from": "点菜单 <%s>" % m["from"], "to": [m["to"]], "subject": subject, "text": text_, "html": html_}, key)
    except (OSError, http.client.HTTPException, ValueError):
        return "network"
    if 200 <= status < 300:
        return None
    if status == 401 or "api key is invalid" in msg.lower() or name in ("missing_api_key", "restricted_api_key", "suspended_api_key"):
        return "key"
    if status == 403:
        return "domain"
    if status == 429 and "quota" in name:
        return "quota"
    if status in (408, 409, 429) or status >= 500:
        return "network"
    return "refused"


def queue_mail(db, day, device, data, now):
    """单子存好以后，记下要不要发信、什么时候发。和存单在同一个事务里。"""
    row = db.execute("SELECT sent, due, since, tries FROM mail WHERE day=? AND device=?", (day, device)).fetchone()
    if row is None:
        db.execute("INSERT INTO mail(day, device, due, since) VALUES(?,?,?,?)", (day, device, now + MAIL_FIRST_WAIT * 1000, now))
        return
    sent, due, since, tries = row
    if sent is not None and not changes(json.loads(sent), json.loads(data)):      # 又改回和上一封一样
        db.execute("UPDATE mail SET due=NULL, since=NULL, tries=0, error=NULL WHERE day=? AND device=?", (day, device))
        return
    since = since or now
    if tries and due is not None:
        return      # 正在发，或者在等重试：到时候发的就是最新的内容
    if sent is None:
        due = min(due or now + MAIL_FIRST_WAIT * 1000, since + MAIL_FIRST_WAIT * 1000)
    else:
        due = min(now + MAIL_CHANGE_WAIT * 1000, since + MAIL_CHANGE_MAX * 1000)
    db.execute("UPDATE mail SET due=?, since=?, tries=0 WHERE day=? AND device=?", (due, since, day, device))


class Mailer(threading.Thread):
    """单独一个线程发信。它怎么出错都不影响存单；要发的都记在库里，重启后接着发。"""

    def __init__(self, server):
        super().__init__(daemon=True)
        self.server, self.wake = server, threading.Event()

    def run(self):
        while True:
            try:
                wait = self.step()
            except Exception as e:
                print("mail: %s" % type(e).__name__, file=sys.stderr, flush=True)
                wait = 60
            self.wake.wait(max(0.2, wait))
            self.wake.clear()

    def transaction(self, work):
        with self.server.write_lock:
            db = connect(self.server.cfg)
            try:
                db.execute("BEGIN IMMEDIATE")
                try:
                    out = work(db)
                except BaseException:
                    db.execute("ROLLBACK")
                    raise
                db.execute("COMMIT")
                return out
            finally:
                db.close()

    def claim(self, db):
        """挑一封到时间的，先记下「试过一次、下次什么时候再试」，再去发。"""
        now = int(time.time() * 1000)
        if db.execute("UPDATE mail SET due=NULL, since=NULL, tries=0, error='gave_up' WHERE due IS NOT NULL AND since<?",
                      (now - MAIL_GIVE_UP * 1000,)).rowcount:
            print("mail: gave up after 7 days", flush=True)
        row = db.execute("SELECT m.day, m.device, m.sent, m.due, m.tries, o.rev, o.body, o.updated, m.refused FROM mail m JOIN orders o "
                         "ON o.day=m.day AND o.device=m.device WHERE m.due IS NOT NULL ORDER BY m.due LIMIT 1").fetchone()
        if row is None:
            return 30, None
        if row[3] > now:
            return min(30, (row[3] - now) / 1000), None
        db.execute("DELETE FROM mail_log WHERE at<?", (now - 86400000,))
        if db.execute("SELECT COUNT(*) FROM mail_log").fetchone()[0] >= int(self.server.cfg.get("mail_per_day", MAIL_PER_DAY)):
            return 60, None
        day, device, tries = row[0], row[1], row[4] + 1
        db.execute("UPDATE mail SET tries=?, due=? WHERE day=? AND device=?",
                   (tries, now + MAIL_RETRY[min(tries, len(MAIL_RETRY)) - 1] * 1000, day, device))
        twin = db.execute("SELECT 1 FROM orders WHERE day=? AND device<>? LIMIT 1", (day, device)).fetchone() is not None
        return 0, (day, device, row[2], row[5], row[6], row[7], twin, row[8])

    def finish(self, db, day, device, body, error):
        now = int(time.time() * 1000)
        if error:
            db.execute("UPDATE mail SET error=? WHERE day=? AND device=?", (error, day, device))
            if error != "network":      # 明确没发成，要人来修的：隔久一点再试，并且换一把钥匙，免得对方照旧回上次的结果
                wait = 600 if error == "domain" else MAIL_RETRY[-1]
                db.execute("UPDATE mail SET due=?, refused=refused+1 WHERE day=? AND device=?", (now + wait * 1000, day, device))
            return
        db.execute("INSERT INTO mail_log VALUES(?)", (now,))
        latest = db.execute("SELECT body FROM orders WHERE day=? AND device=?", (day, device)).fetchone()
        again = latest is not None and bool(changes(json.loads(body), json.loads(latest[0])))      # 发的时候又改了
        db.execute("UPDATE mail SET sent=?, tries=0, error=NULL, due=?, since=? WHERE day=? AND device=?",
                   (body, now + MAIL_CHANGE_WAIT * 1000 if again else None, now if again else None, day, device))

    def step(self):
        m = load_mail()
        if m is None:
            return 30
        wait, job = self.transaction(self.claim)
        if job is None:
            return wait
        day, device, sent, rev, body, updated, twin, refused = job
        parts = compose(self.server.cfg, day, json.loads(body), updated, json.loads(sent) if sent else None, twin)
        # 同一版单子的钥匙和内容都不变：就算发成了却没来得及记下，24 小时内再发，对方也只会送一封
        key = "diancai/" + digest(json.dumps([day, device, rev, refused, m["from"], m["to"], parts], ensure_ascii=False))
        error = deliver(m, *parts, key)
        self.transaction(lambda db: self.finish(db, day, device, body, error))
        print("mail: failed (%s), will retry" % error if error else "mail: sent", flush=True)
        return 1


# ---------------------------------------------------------------- 限速

class Limiter:
    """每个来源在 window 秒里最多 n 次。"""

    def __init__(self, n, window):
        self.n, self.window = n, window
        self.hits, self.lock = {}, threading.Lock()

    def _trim(self, key, now):
        q = self.hits.get(key)
        while q and q[0] <= now - self.window:
            q.popleft()
        if q is not None and not q:
            del self.hits[key]
        return self.hits.get(key)

    def full(self, key):
        with self.lock:
            return len(self._trim(key, time.monotonic()) or ()) >= self.n

    def hit(self, key):
        now = time.monotonic()
        with self.lock:
            if len(self.hits) > 5000:
                for k in list(self.hits):
                    self._trim(k, now)
                if len(self.hits) > 5000:
                    self.hits.clear()
            q = self._trim(key, now)
            if q is None:
                q = self.hits[key] = collections.deque()
            if len(q) >= self.n:
                return False
            q.append(now)
            return True


# ---------------------------------------------------------------- 服务

class Server(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True
    request_queue_size = 64

    def __init__(self, cfg):
        self.cfg = cfg
        self.origins = set(cfg["origins"])
        self.per_ip = Limiter(int(cfg.get("rate_per_minute", 60)), 60)
        self.wrong = Limiter(int(cfg.get("wrong_codes_per_10min", 20)), 600)
        self.door_ip, self.door_all = Limiter(DOOR_WRONG_PER_IP, 600), Limiter(DOOR_WRONG_ALL, 3600)
        self.door_lock = threading.Lock()
        self.slots = threading.BoundedSemaphore(32)
        self.write_lock = threading.Lock()
        super().__init__((cfg.get("host", "127.0.0.1"), int(cfg["port"])), Handler)
        self.mailer = Mailer(self)

    def process_request(self, request, addr):
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, addr)
        except Exception:
            self.slots.release()
            raise

    def process_request_thread(self, request, addr):
        try:
            super().process_request_thread(request, addr)
        finally:
            self.slots.release()

    def handle_error(self, request, addr):
        e = sys.exc_info()[1]
        if not isinstance(e, (ConnectionError, socket.timeout, TimeoutError)):
            print("error: %s" % type(e).__name__, file=sys.stderr, flush=True)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "diancai"
    sys_version = ""
    timeout = 15

    def log_message(self, *a):
        pass

    def ip(self):
        # 只有本机的反向代理能连进来；它把真实来源加在 X-Forwarded-For 的最后一段
        parts = [p.strip() for p in (self.headers.get("X-Forwarded-For") or "").split(",") if p.strip()]
        return parts[-1][:64] if parts else self.client_address[0]

    def send(self, status, obj=None, extra=()):
        data = b"" if obj is None else json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        origin = self.headers.get("Origin")
        self.send_header("Vary", "Origin")
        if origin in self.server.origins:
            self.send_header("Access-Control-Allow-Origin", origin)
        for k, v in extra:
            self.send_header(k, v)
        if obj is not None:
            self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if status != 204:
            self.send_header("Content-Length", str(len(data)))
        if self.close_connection:
            self.send_header("Connection", "close")
        self.end_headers()
        if data and self.command != "HEAD":
            self.wfile.write(data)
        path = urlsplit(self.path).path
        if path != "/health" or status != 200:
            safe = path if path in ("/health", "/v1/check", "/v1/orders", "/v1/door") else "other"
            print("%s %s %s" % (self.command, safe, status), flush=True)

    def role(self):
        h = self.headers.get("Authorization") or ""
        if h.startswith("Bearer ") and len(h) < 300:
            code = h[7:].strip()
            got = digest(code)
            for role in ("write", "view"):
                if hmac.compare_digest(got, self.server.cfg["codes"][role]):
                    return role
            door = load_door()
            if door and hmac.compare_digest(got, digest(door["pass"])):      # 输对密码进来的，和点菜链接一样
                return "write"
        if not self.server.wrong.hit(self.ip()):
            raise Bad(429, "slow_down")
        raise Bad(401, "wrong_code")

    def handle_any(self):
        length = self.headers.get("Content-Length")
        has_body = bool(self.headers.get("Transfer-Encoding")) or (length or "0") != "0"
        if has_body:
            self.close_connection = True      # 没读完的内容不会被当成下一个请求
        try:
            u = urlsplit(self.path)
            if u.path == "/health" and self.command in ("GET", "HEAD"):
                return self.health()
            origin = self.headers.get("Origin")
            if origin is not None and origin not in self.server.origins:
                raise Bad(403, "origin")
            if self.command == "OPTIONS":
                return self.send(204, None, (("Access-Control-Allow-Methods", "GET, PUT, POST, OPTIONS"),
                                             ("Access-Control-Allow-Headers", "Authorization, Content-Type"),
                                             ("Access-Control-Max-Age", "7200")))
            if not self.server.per_ip.hit(self.ip()):
                raise Bad(429, "slow_down")
            if u.path == "/v1/check" and self.command == "GET":
                return self.send(200, {"ok": True, "role": self.role()})
            if u.path == "/v1/door" and self.command == "GET":
                return self.send(200, {"ok": True, "on": load_door() is not None})
            if u.path == "/v1/door" and self.command == "POST":
                return self.knock(length)
            if u.path == "/v1/orders" and self.command == "PUT":
                if self.role() != "write":
                    raise Bad(403, "view_only")
                return self.put(length)
            if u.path == "/v1/orders" and self.command == "GET":
                if self.role() != "view":
                    raise Bad(403, "write_only")
                return self.list(parse_qs(u.query))
            raise Bad(404, "not_found")
        except Bad as e:
            extra = (("Retry-After", "60"),) if e.status == 429 else ()
            self.send(e.status, {"ok": False, "error": e.code}, extra)
        except sqlite3.Error as e:
            print("database error: %s" % e, file=sys.stderr, flush=True)
            self.send(503, {"ok": False, "error": "database"})

    do_GET = do_HEAD = do_PUT = do_POST = do_DELETE = do_PATCH = do_OPTIONS = handle_any

    def health(self):
        db = connect(self.server.cfg)
        try:
            db.execute("BEGIN IMMEDIATE")      # 真的能写才算好
            db.execute("SELECT 1 FROM orders LIMIT 1").fetchall()
            db.execute("ROLLBACK")
        finally:
            db.close()
        self.send(200, {"ok": True, "version": VERSION})

    def knock(self, length):
        """核对进门密码。对了就给一条点菜口令，网页记住它，以后不用再输。"""
        if self.headers.get("Transfer-Encoding") or not (length or "").isdigit():
            raise Bad(411, "length_required")
        if int(length) > 2048:
            raise Bad(413, "too_big")
        try:
            word = json.loads(self.rfile.read(int(length)).decode("utf-8")).get("password")
        except (ValueError, AttributeError, RecursionError):
            raise Bad(400, "bad_json")
        if not isinstance(word, str) or not plain(word) or len(word) > 200:
            raise Bad(400, "bad_text")
        door = load_door()
        if not door:
            raise Bad(409, "no_door")
        s, ip = self.server, self.ip()
        with s.door_lock:      # 一次只算一个，省内存，也免得同时猜很多次
            if s.door_ip.full(ip) or s.door_all.full(""):
                raise Bad(429, "slow_down")
            if not hmac.compare_digest(stretch(word, door["salt"]), door["hash"]):
                s.door_ip.hit(ip)
                s.door_all.hit("")
                raise Bad(403, "wrong_password")
        self.send(200, {"ok": True, "code": door["pass"]})

    def put(self, length):
        if self.headers.get("Transfer-Encoding") or not (length or "").isdigit():
            raise Bad(411, "length_required")
        if int(length) > MAX_BODY:
            raise Bad(413, "too_big")
        raw = self.rfile.read(int(length))
        if len(raw) != int(length):
            raise Bad(400, "cut_off")
        day, device, rev, body = parse_order(raw)
        now = int(time.time() * 1000)
        data = json.dumps(body, ensure_ascii=False)
        with self.server.write_lock:
            db = connect(self.server.cfg)
            try:
                db.execute("BEGIN IMMEDIATE")
                old = db.execute("SELECT rev FROM orders WHERE day=? AND device=?", (day, device)).fetchone()
                fresh = old is None or rev > old[0]
                if old is None and is_empty(body):      # 空单子只有在点过以后才有意义：不点了
                    db.execute("ROLLBACK")
                    raise Bad(400, "empty")
                if old is None:
                    if db.execute("SELECT COUNT(*) FROM orders WHERE day=?", (day,)).fetchone()[0] >= MAX_DEVICES_PER_DAY \
                            or db.execute("SELECT COUNT(*) FROM orders").fetchone()[0] >= MAX_ROWS:
                        db.execute("ROLLBACK")
                        raise Bad(507, "full")
                    db.execute("INSERT INTO orders VALUES(?,?,?,?,?,?)", (day, device, rev, data, now, now))
                elif rev > old[0]:
                    db.execute("UPDATE orders SET rev=?, body=?, updated=? WHERE day=? AND device=?", (rev, data, now, day, device))
                # rev 一样就是重发，更小就是迟到的旧单子：都算收到，但不改数据
                if fresh and load_mail():
                    db.execute("SAVEPOINT mail")
                    try:
                        queue_mail(db, day, device, data, now)
                    except Exception as e:      # 邮件的事再怎么出错，单子也要存下来
                        db.execute("ROLLBACK TO mail")
                        print("mail: queue %s" % type(e).__name__, file=sys.stderr, flush=True)
                    db.execute("RELEASE mail")
                db.execute("COMMIT")
            finally:
                db.close()
        self.server.mailer.wake.set()
        self.send(200, {"ok": True, "day": day, "rev": rev})

    def list(self, q):
        before = q.get("before", ["9999-12-31"])[0]
        if not DAY.fullmatch(before):
            raise Bad(400, "bad_day")
        n = 30
        db = connect(self.server.cfg)
        try:
            days = [r[0] for r in db.execute("SELECT DISTINCT day FROM orders WHERE day<? ORDER BY day DESC LIMIT ?", (before, n + 1))]
            more, days = len(days) > n, days[:n]
            rows = db.execute("SELECT day, device, body, created, updated FROM orders WHERE day<? AND day>=? ORDER BY day DESC, updated DESC",
                              (before, days[-1])).fetchall() if days else []
            try:
                stuck = db.execute("SELECT error FROM mail WHERE due IS NOT NULL AND error IS NOT NULL LIMIT 1").fetchone()
            except sqlite3.OperationalError:
                stuck = None
        finally:
            db.close()
        out = []
        for day, device, body, created, updated in rows:
            o = json.loads(body)
            o.update(day=day, device=digest(device)[:6], created=created, updated=updated)
            out.append(o)
        self.send(200, {"ok": True, "orders": out, "next": days[-1] if more else None,
                        "mail": {"on": os.path.exists(MAIL_CONFIG), "stuck": stuck[0] if stuck else None}})


# ---------------------------------------------------------------- 命令

def show_link(cfg, role, code):
    where, page = ("点菜用的链接，发给点菜的人", "menu") if role == "write" else ("查看用的链接，自己留着", "orders")
    print("\n%s：\n%s/%s/#k=%s" % (where, cfg["site"].rstrip("/"), page, code))


def new_code(cfg, role):
    code = secrets.token_urlsafe(24)
    cfg.setdefault("codes", {})[role] = digest(code)
    save_config(cfg)
    return code


def backup(cfg):
    os.makedirs(cfg["backups"], exist_ok=True)
    while True:      # 同一秒里已经有一份，就等下一秒，绝不盖掉旧的
        name = os.path.join(cfg["backups"], "orders-%s.db" % datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d-%H%M%S"))
        if not os.path.exists(name):
            break
        time.sleep(0.2)
    src, dst = sqlite3.connect("file:%s?mode=ro" % cfg["db"], uri=True, timeout=30), sqlite3.connect(name + ".part")
    try:
        src.backup(dst)
        dst.execute("PRAGMA journal_mode=DELETE")
        if dst.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
            raise SystemExit("备份检查没通过，没有留下这份备份")
    finally:
        src.close()
        dst.close()
    os.chmod(name + ".part", 0o600)
    os.replace(name + ".part", name)
    old = sorted(f for f in os.listdir(cfg["backups"]) if re.fullmatch(r"orders-\d{8}-\d{6}\.db", f))[:-KEEP_BACKUPS]
    for f in old:
        os.remove(os.path.join(cfg["backups"], f))
    print("备份好了：%s" % name)


def check(path):
    try:
        db = sqlite3.connect("file:%s?mode=ro" % os.path.abspath(path), uri=True)
        ok = db.execute("PRAGMA integrity_check").fetchone()[0]
        n = db.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        db.close()
    except sqlite3.Error as e:
        raise SystemExit("这个文件不能用：%s" % e)
    if ok != "ok":
        raise SystemExit("这个文件坏了：%s" % ok)
    print("文件完好，里面有 %d 张单子" % n)


def ask_mail(cfg):
    """只能由人在自己的终端里输入。密钥不显示、不当参数传，免得留在命令历史里。"""
    import getpass, warnings
    if not sys.stdin.isatty():
        raise SystemExit("这一步要人亲手输入：自己登录服务器，在终端里运行 sudo diancai mail-setup")
    warnings.simplefilter("error", getpass.GetPassWarning)
    addr = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+")
    host = urlsplit(cfg["site"]).hostname
    frm = "order@" + (host[4:] if host.startswith("www.") else host)
    print("下单邮件会用 %s 发出来。只问两样，填完会发一封测试邮件。中途按 Ctrl+C 就是不改。\n" % frm)
    while True:
        to = input("1. 发到哪个邮箱（你的 Gmail 地址）：").strip()
        if addr.fullmatch(to):
            break
        print("   这不像邮箱地址，再填一次。")
    while True:
        key = hidden(getpass, "2. 粘贴 Resend 的密钥（re_ 开头。粘贴后屏幕上什么都不显示，直接按回车）：")
        key = "".join(key.split())
        if re.fullmatch(r"re_[A-Za-z0-9_-]{8,200}", key):
            break
        print("   这不像 Resend 的密钥，要 re_ 开头的那一整串，再粘一次。")
    m = {"from": frm, "to": to, "key": key}
    if os.environ.get("DIANCAI_MAIL_API"):
        m["api"] = os.environ["DIANCAI_MAIL_API"]
    try:
        status, name, msg = mail_call(m, "GET", "/domains")
    except (OSError, http.client.HTTPException, ValueError):
        raise SystemExit("连不上 Resend，什么都没存。过一会儿再试。")
    if status == 200:
        raise SystemExit("这把密钥的权限太大，没有存。去 Resend 新建一把，权限选 Sending access，再来一次。")
    if (status, name) != (401, "restricted_api_key"):
        raise SystemExit("Resend 不认这把密钥，什么都没存。看看是不是没复制全。" if status in (400, 401, 403)
                         else "Resend 现在没有正常回应（%d），什么都没存。过一会儿再试。" % status)
    save_private(MAIL_CONFIG, m)
    print("\n存好了，只有这台服务器读得到。")


def hidden(getpass, prompt):
    try:
        return getpass.getpass(prompt)
    except getpass.GetPassWarning:
        raise SystemExit("这个终端没法隐藏输入，没有继续。换一个普通的终端窗口再来。")


def ask_door():
    import getpass, warnings
    if not sys.stdin.isatty():
        raise SystemExit("这一步要人亲手输入：自己登录服务器，在终端里运行 sudo diancai door-setup")
    warnings.simplefilter("error", getpass.GetPassWarning)
    print("给网站设进门密码，长短随意，中文也行，大小写和空格不计较。\n输入时屏幕上什么都不显示，是正常的，输完按回车。\n")
    while True:
        p = plain(hidden(getpass, "想好的密码："))
        if not p:
            print("   没收到字，再输一次。\n")
        elif any(0xD800 <= ord(c) <= 0xDFFF or not c.isprintable() for c in p):
            print("   里面有认不出来的字，再输一次。\n")
        elif len(p) > 60:
            print("   太长了，60 个字以内，再输一次。\n")
        else:
            break
    had, salt = load_door() is not None, secrets.token_hex(16)
    save_private(DOOR_CONFIG, {"salt": salt, "hash": stretch(p, salt), "pass": secrets.token_urlsafe(24)})
    print("\n设好了，一共 %d 个字，马上生效。" % len(p) + ("用旧密码进来过的手机，要用新密码再输一次。" if had else ""))
    print("点菜链接不受影响，打开就能进，不用输密码。")


def main(a):
    cmd = a[0] if a else ""
    os.umask(0o077)
    if cmd == "version":
        return print(VERSION)
    if cmd == "check" and len(a) == 2:
        return check(a[1])
    if cmd not in ("serve", "init", "new-code", "backup", "export",
                   "mail-setup", "mail-test", "mail-status", "mail-retry", "mail-clear", "mail-off",
                   "door-setup", "door-off", "door-status"):
        raise SystemExit(__doc__)
    cfg = load_config()
    if cmd == "serve":
        for role in ("write", "view"):
            if not re.fullmatch(r"[0-9a-f]{64}", cfg.get("codes", {}).get(role, "")):
                raise SystemExit("还没有口令，先运行 init")
        db = connect(cfg)
        db.executescript(SCHEMA)
        db.close()
        s = Server(cfg)
        s.mailer.start()
        print("listening on %s:%s" % s.server_address[:2], flush=True)
        s.serve_forever()
    elif cmd == "init":
        db = connect(cfg)
        db.executescript(SCHEMA)
        db.close()
        for role in ("write", "view"):
            if cfg.get("codes", {}).get(role):
                print("%s口令已经有了，没动" % ("点菜" if role == "write" else "查看"))
            else:
                show_link(cfg, role, new_code(cfg, role))
    elif cmd == "new-code":
        if len(a) != 2 or a[1] not in ("write", "view"):
            raise SystemExit("用法：new-code write 或 new-code view")
        show_link(cfg, a[1], new_code(cfg, a[1]))
    elif cmd == "backup":
        backup(cfg)
    elif cmd == "door-setup":
        ask_door()
    elif cmd == "door-off":
        if os.path.exists(DOOR_CONFIG):
            os.remove(DOOR_CONFIG)
        print("进门密码去掉了，谁打开网站都能进。输密码进来过的手机，要用点菜链接打开一次才能再「发出去」。")
    elif cmd == "door-status":
        print("进门密码：" + ("开着，换密码用 sudo diancai door-setup" if load_door() else "没设，要设就运行 sudo diancai door-setup"))
    elif cmd == "mail-setup":
        ask_mail(cfg)
    elif cmd == "mail-test":
        m = load_mail()
        if not m:
            raise SystemExit("还没开邮件，先运行 sudo diancai mail-setup")
        error = deliver(m, "点菜单：测试邮件", "收到这封，就说明下单邮件通了。\n", "<p>收到这封，就说明下单邮件通了。</p>\n", "diancai/test-" + secrets.token_hex(12))
        if error:
            raise SystemExit("测试邮件没发出去：" + MAIL_WORDS[error].replace("，会自动再试", "，过一会儿再试"))
        print("测试邮件交给 Resend 了。去收信邮箱看看，收件箱没有就看垃圾邮件。")
    elif cmd in ("mail-status", "mail-retry", "mail-clear"):
        db = connect(cfg)
        if cmd == "mail-status":
            on, n, error, last = load_mail(), 0, None, None
            try:
                n = db.execute("SELECT COUNT(*) FROM mail WHERE due IS NOT NULL").fetchone()[0]
                error = db.execute("SELECT error FROM mail WHERE due IS NOT NULL AND error IS NOT NULL LIMIT 1").fetchone()
                last = db.execute("SELECT MAX(at) FROM mail_log").fetchone()[0]
            except sqlite3.OperationalError:
                pass      # 服务还没用新版本启动过
            t = lambda ms: time.strftime("%m-%d %H:%M UTC", time.gmtime(ms / 1000))
            print("下单邮件：" + ("没开，要开就运行 sudo diancai mail-setup" if not on else
                              "开着%s%s" % ("，最近一封 %s 发出" % t(last) if last else "", "，有 %d 封在等" % n if n else "")))
            if on and error:
                print("邮件卡住了：" + MAIL_WORDS.get(error[0], error[0]))
        elif cmd == "mail-retry":
            db.execute("UPDATE mail SET due=?, tries=0 WHERE due IS NOT NULL AND tries>0", (int(time.time() * 1000),))
        else:
            db.execute("UPDATE mail SET due=NULL, since=NULL, tries=0, error=NULL")
        db.close()
    elif cmd == "mail-off":
        if os.path.exists(MAIL_CONFIG):
            os.remove(MAIL_CONFIG)
        print("邮件关了，存着的密钥和邮箱地址也删了。单子照常存，查看页照常能看。")
    elif cmd == "export":
        db = connect(cfg)
        for day, device, rev, body, created, updated in db.execute("SELECT * FROM orders ORDER BY day, created"):
            print(json.dumps(dict(json.loads(body), day=day, created=created, updated=updated), ensure_ascii=False))
        db.close()


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except (KeyboardInterrupt, EOFError):
        print("\n停了，什么都没改。", file=sys.stderr)
        sys.exit(130)
