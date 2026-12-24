#!/usr/bin/env python3
"""点菜记录的小后端。只用 Python 自带的库（3.8 以上），数据放在一个 SQLite 文件里。

  diancai.py serve            启动服务（只听本机，前面由 Caddy 或已有的 Nginx 做 https）
  diancai.py init             第一次用：建数据库、生成两个口令，并把两条链接打印出来
  diancai.py new-code write   换掉点菜口令（旧的马上失效）
  diancai.py new-code view    换掉查看口令
  diancai.py backup           备份一次，并删掉过老的备份
  diancai.py check 文件       检查一个备份文件是不是完好
  diancai.py export           把全部记录以 JSON 打印出来

配置文件默认是 /etc/diancai/config.json，可用环境变量 DIANCAI_CONFIG 换。
口令只存 SHA-256，原文只在生成时打印一次。日志里不写口令，也不写点了什么。
"""
import collections, datetime, hashlib, hmac, json, os, re, secrets, socket, sqlite3, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

VERSION = "1"
CONFIG = os.environ.get("DIANCAI_CONFIG", "/etc/diancai/config.json")
MAX_BODY = 16 * 1024          # 一张单子最多 16 KB
MAX_ROWS = 20000              # 整个库最多这么多张单子
MAX_DEVICES_PER_DAY = 10
KEEP_BACKUPS = 30
DAY = re.compile(r"\d{4}-\d\d-\d\d")
DEVICE = re.compile(r"[a-z0-9]{12,32}")

SCHEMA = """
CREATE TABLE IF NOT EXISTS orders(
  day TEXT NOT NULL, device TEXT NOT NULL, rev INTEGER NOT NULL,
  body TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
  PRIMARY KEY(day, device));
"""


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
    if not clean and not body["more"] and not body["memo"]:
        raise Bad(400, "empty")
    return day, device, rev, body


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
        self.slots = threading.BoundedSemaphore(32)
        self.write_lock = threading.Lock()
        super().__init__((cfg.get("host", "127.0.0.1"), int(cfg["port"])), Handler)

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
            safe = path if path in ("/health", "/v1/check", "/v1/orders") else "other"
            print("%s %s %s" % (self.command, safe, status), flush=True)

    def role(self):
        h = self.headers.get("Authorization") or ""
        if h.startswith("Bearer ") and len(h) < 300:
            got = digest(h[7:].strip())
            for role in ("write", "view"):
                if hmac.compare_digest(got, self.server.cfg["codes"][role]):
                    return role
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
                return self.send(204, None, (("Access-Control-Allow-Methods", "GET, PUT, OPTIONS"),
                                             ("Access-Control-Allow-Headers", "Authorization, Content-Type"),
                                             ("Access-Control-Max-Age", "7200")))
            if not self.server.per_ip.hit(self.ip()):
                raise Bad(429, "slow_down")
            if u.path == "/v1/check" and self.command == "GET":
                return self.send(200, {"ok": True, "role": self.role()})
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
                if old is None:
                    if db.execute("SELECT COUNT(*) FROM orders WHERE day=?", (day,)).fetchone()[0] >= MAX_DEVICES_PER_DAY \
                            or db.execute("SELECT COUNT(*) FROM orders").fetchone()[0] >= MAX_ROWS:
                        db.execute("ROLLBACK")
                        raise Bad(507, "full")
                    db.execute("INSERT INTO orders VALUES(?,?,?,?,?,?)", (day, device, rev, data, now, now))
                elif rev > old[0]:
                    db.execute("UPDATE orders SET rev=?, body=?, updated=? WHERE day=? AND device=?", (rev, data, now, day, device))
                # rev 一样就是重发，更小就是迟到的旧单子：都算收到，但不改数据
                db.execute("COMMIT")
            finally:
                db.close()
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
        finally:
            db.close()
        out = []
        for day, device, body, created, updated in rows:
            o = json.loads(body)
            o.update(day=day, device=digest(device)[:6], created=created, updated=updated)
            out.append(o)
        self.send(200, {"ok": True, "orders": out, "next": days[-1] if more else None})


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


def main(a):
    cmd = a[0] if a else ""
    os.umask(0o077)
    if cmd == "version":
        return print(VERSION)
    if cmd == "check" and len(a) == 2:
        return check(a[1])
    if cmd not in ("serve", "init", "new-code", "backup", "export"):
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
    elif cmd == "export":
        db = connect(cfg)
        for day, device, rev, body, created, updated in db.execute("SELECT * FROM orders ORDER BY day, created"):
            print(json.dumps(dict(json.loads(body), day=day, created=created, updated=updated), ensure_ascii=False))
        db.close()


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except KeyboardInterrupt:
        pass
