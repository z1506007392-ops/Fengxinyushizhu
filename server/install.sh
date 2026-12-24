#!/usr/bin/env bash
# 安装或更新点菜后端。重复运行是安全的：数据和口令都保留。
# 用法见仓库根目录 README.md。只新增自己的文件和服务，不改动机器上已有的东西。
set -euo pipefail
umask 022

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
APP=/opt/diancai ETC=/etc/diancai DATA=/var/lib/diancai CLI=/usr/local/bin/diancai UNITS=/etc/systemd/system
CADDY_VERSION=2.11.9
SUM_amd64=0e85544340290a16ce4bfb76fe7d65e9de1bf3a6e67f5ccfff30b30d27ea4c73e078077b7bf3e58ae60b6b12e44327705287059c775bca5782e8ee85ea7edd75
SUM_arm64=9e5e76d7888542924de2c25353ae87c5f77e2a22c5b1198633cae13688922282e05383d142599205c88d8d80eee5e967d291214d7abce4835329a191b20dd6e0

die() { echo "停下了：$*" >&2; exit 1; }
say() { echo "· $*"; }

CNAME=$(tr -d ' \r\n' < "$HERE/../CNAME" 2>/dev/null || true)
DOMAIN="" SITE="" HTTPS="" PORT="" LISTEN="" OLD_CONFIG="" CADDY_TGZ="" CHECK_ONLY=0 EXTRA=()
while [ $# -gt 0 ]; do
  [ "$1" = --check ] && { CHECK_ONLY=1; shift; continue; }
  [ $# -ge 2 ] || die "$1 后面少了内容"
  case "$1" in
    --domain) DOMAIN=$2 ;;          # 接口用的子域名，默认 api.<CNAME 里的域名>
    --site) SITE=$2 ;;              # 网页的地址，默认 https://<CNAME 里的域名>
    --origin) EXTRA+=("$2") ;;      # 额外允许的网页来源，可以写多次
    --https) HTTPS=$2 ;;            # caddy：自带 https；proxy：机器上已有网页服务器，由它转发
    --port) PORT=$2 ;;              # 后端听的本机端口，默认 8787
    --listen) LISTEN=$2 ;;          # 默认 127.0.0.1
    --config) OLD_CONFIG=$2 ;;      # 搬家时，从旧机器带来的 config.json
    --caddy-file) CADDY_TGZ=$2 ;;   # 下载不动时，自己准备的官方压缩包
    *) die "不认识的参数 $1" ;;
  esac
  shift 2
done

# ---------- 先只看，不改 ----------
[ "$(id -u)" = 0 ] || die "要用 sudo 运行"
[ -d /run/systemd/system ] || die "这台机器没有在用 systemd，脚本不支持"
PY=$(command -v python3 || true); [ -n "$PY" ] || die "没有 python3，先装上（3.8 以上）"
PY=$(readlink -f "$PY")
"$PY" -I -c 'import sys,sqlite3;sys.exit(sys.version_info<(3,8))' || die "python3 要 3.8 以上，并且带 sqlite3"
for c in useradd runuser install sha512sum tar curl; do command -v $c >/dev/null || die "缺少命令 $c"; done
ARCH=$(uname -m); case "$ARCH" in x86_64) ARCH=amd64 ;; aarch64|arm64) ARCH=arm64 ;; esac

FRESH=1; [ -f "$ETC/config.json" ] && FRESH=0
if [ $FRESH = 1 ]; then
  for p in "$APP" "$ETC" "$DATA" "$CLI" "$UNITS/diancai.service" "$UNITS/diancai-https.service" "$UNITS/diancai-backup.timer"; do
    [ ! -e "$p" ] || die "$p 已经存在，但不是这个脚本装的，没有动它"
  done
  ! id diancai >/dev/null 2>&1 && ! id diancai-https >/dev/null 2>&1 || die "系统里已经有叫 diancai 或 diancai-https 的用户"
fi
old() { [ $FRESH = 0 ] && "$PY" -I -c 'import json,sys;print(json.load(open("/etc/diancai/config.json")).get(sys.argv[1],""))' "$1" || true; }
: "${DOMAIN:=$(old domain)}" "${SITE:=$(old site)}" "${HTTPS:=$(old https)}" "${PORT:=$(old port)}" "${LISTEN:=$(old host)}"
: "${DOMAIN:=${CNAME:+api.$CNAME}}" "${SITE:=${CNAME:+https://$CNAME}}" "${PORT:=8787}" "${LISTEN:=127.0.0.1}"
[[ "$DOMAIN" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z0-9-]+$ ]] || die "--domain 不对：$DOMAIN"
SITE=${SITE%/}; [[ "$SITE" =~ ^https://[a-z0-9.-]+(/[A-Za-z0-9._/-]*)?$ ]] || die "--site 要以 https:// 开头：$SITE"
[[ "$PORT" =~ ^[0-9]+$ ]] && [ "$PORT" -ge 1024 ] && [ "$PORT" -le 65535 ] || die "--port 要在 1024 到 65535 之间"
[[ "$LISTEN" =~ ^[0-9.]+$ ]] && [ "$LISTEN" != 0.0.0.0 ] || die "--listen 只能是本机或内网的地址，不能对外开放"
for o in ${EXTRA[@]+"${EXTRA[@]}"}; do [[ "$o" =~ ^https://[a-z0-9.-]+$ ]] || die "--origin 要像 https://example.com：$o"; done

free() { "$PY" -I - "$1" "$2" <<'PYEOF'
import socket, sys
port = int(sys.argv[2])
for fam, host in ((socket.AF_INET, sys.argv[1]), (socket.AF_INET6, "::")):
    if fam == socket.AF_INET6 and sys.argv[1] != "0.0.0.0": continue
    try: s = socket.socket(fam, socket.SOCK_STREAM)
    except OSError: continue
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    if fam == socket.AF_INET6: s.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 1)
    try: s.bind((host, port)); s.listen(1)
    except OSError as e:
        import errno
        if e.errno == errno.EADDRINUSE: sys.exit(1)
        if fam == socket.AF_INET: sys.exit(2)
    finally: s.close()
PYEOF
}
MINE_WEB=0; systemctl is-active --quiet diancai-https.service && MINE_WEB=1
BUSY=""; [ $MINE_WEB = 1 ] || for p in 80 443; do free 0.0.0.0 $p || BUSY="$BUSY $p"; done
if [ -z "$HTTPS" ]; then [ -z "$BUSY" ] && HTTPS=caddy || HTTPS=proxy; fi
case "$HTTPS" in caddy|proxy) ;; *) die "--https 只能是 caddy 或 proxy" ;; esac
[ "$HTTPS" = proxy ] || [ -z "$BUSY" ] || die "端口$BUSY 已经有别的程序在用。没有动它；改用 --https proxy，再按 README「已经有网页服务器」那一节转发"
if ! systemctl is-active --quiet diancai.service || [ "$(old port)" != "$PORT" ] || [ "$(old host)" != "$LISTEN" ]; then
  free "$LISTEN" "$PORT" || die "$LISTEN:$PORT 不能用（被占了，或者这台机器没有这个地址），换一个：--port 18787"
fi
[ "$HTTPS" = proxy ] || case "$ARCH" in amd64|arm64) ;; *) die "没有给 $ARCH 准备 https 程序，用 --https proxy" ;; esac

echo "检查结果："
say "接口：https://$DOMAIN  网页：$SITE"
say "80、443：$([ $MINE_WEB = 1 ] && echo 这个后端自己在用 || { [ -z "$BUSY" ] && echo 空着 || echo "已被占用（$BUSY ）"; })"
say "https 方式：$HTTPS  后端端口：$LISTEN:$PORT"
say "$([ $FRESH = 1 ] && echo 第一次安装 || echo 已经装过，这次是更新，数据和口令不变)"
if command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q 'Status: active'; then say "注意：ufw 防火墙开着，80 和 443 要自己放行，脚本不改它"; fi
if systemctl is-active --quiet firewalld 2>/dev/null; then say "注意：firewalld 防火墙开着，80 和 443 要自己放行，脚本不改它"; fi
[ $CHECK_ONLY = 0 ] || { echo "只检查，什么都没改。"; exit 0; }
if [ $FRESH = 1 ] && [ -n "$OLD_CONFIG" ]; then "$PY" -I -c 'import json,re,sys;c=json.load(open(sys.argv[1]))["codes"];assert all(re.fullmatch("[0-9a-f]{64}",c[k]) for k in("write","view"))' "$OLD_CONFIG" 2>/dev/null || die "--config 给的文件读不出口令"; fi

# ---------- 要下载的先下好，失败了也还没改动任何东西 ----------
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
if [ "$HTTPS" = caddy ] && ! { [ -x "$APP/bin/caddy" ] && "$APP/bin/caddy" version | grep -q "^v$CADDY_VERSION "; }; then
  F=caddy_${CADDY_VERSION}_linux_$ARCH.tar.gz; S=SUM_$ARCH
  if [ -n "$CADDY_TGZ" ]; then cp "$CADDY_TGZ" "$TMP/$F"; else
    say "下载 Caddy $CADDY_VERSION"
    curl -fSL --retry 3 --connect-timeout 15 -m 600 -sS "https://github.com/caddyserver/caddy/releases/download/v$CADDY_VERSION/$F" -o "$TMP/$F" || die "Caddy 下载失败，可以自己下载 $F 传上来，加 --caddy-file 指定"
  fi
  echo "${!S}  $TMP/$F" | sha512sum -c --quiet || die "Caddy 压缩包校验不对，没有使用"
  tar xzf "$TMP/$F" -C "$TMP" caddy
fi

# ---------- 装 ----------
id diancai >/dev/null 2>&1 || useradd --system --no-create-home --home-dir "$DATA" --shell /usr/sbin/nologin diancai
[ "$HTTPS" = proxy ] || id diancai-https >/dev/null 2>&1 || useradd --system --no-create-home --home-dir /var/lib/diancai-https --shell /usr/sbin/nologin diancai-https
install -d -m 755 "$APP" "$APP/releases" "$ETC"
install -d -m 700 -o diancai -g diancai "$DATA" "$DATA/backups"
REL=$APP/releases/$(date -u +%Y%m%d-%H%M%S)-$(sha256sum "$HERE/diancai.py" | cut -c1-8)
install -d -m 755 "$REL"; install -m 644 "$HERE/diancai.py" "$REL/diancai.py"
"$PY" -I "$REL/diancai.py" version >/dev/null 2>"$TMP/e" || { tail -1 "$TMP/e" >&2; rm -rf "$REL"; die "这一版程序本身跑不起来，没有换上去，原来的照常运行"; }
[ $FRESH = 1 ] || (cd / && runuser -u diancai -- env DIANCAI_CONFIG=$ETC/config.json "$PY" -I "$REL/diancai.py" backup)

if [ ! -f "$ETC/config.json" ]; then
  if [ -n "$OLD_CONFIG" ]; then install -m 640 -g diancai "$OLD_CONFIG" "$ETC/config.json"; else install -m 640 -g diancai /dev/null "$ETC/config.json"; echo '{}' > "$ETC/config.json"; fi
fi
"$PY" -I - "$DOMAIN" "$SITE" "$HTTPS" "$PORT" "$LISTEN" "$DATA" ${EXTRA[@]+"${EXTRA[@]}"} <<'PYEOF'
import json, os, sys
from urllib.parse import urlsplit
p = "/etc/diancai/config.json"
c = json.load(open(p, encoding="utf-8"))
domain, site, https, port, listen, data = sys.argv[1:7]
host = urlsplit(site).netloc
o = ["https://" + host, "https://z1506007392-ops.github.io"] + ([] if host.startswith("www.") or host.count(".") != 1 else ["https://www." + host])
o += c.get("origins", []) + sys.argv[7:]
c.update(domain=domain, site=site, https=https, port=int(port), host=listen, db=data + "/orders.db", backups=data + "/backups", origins=list(dict.fromkeys(o)))
st = os.stat(p)
with open(p + ".tmp", "w", encoding="utf-8") as f: json.dump(c, f, ensure_ascii=False, indent=2); f.write("\n")
os.chmod(p + ".tmp", 0o640); os.chown(p + ".tmp", st.st_uid, st.st_gid); os.replace(p + ".tmp", p)
PYEOF

if [ ! -L "$APP/current" ] || ! cmp -s "$HERE/diancai.py" "$APP/current/diancai.py"; then
  [ ! -L "$APP/current" ] || ln -sfn "$(readlink "$APP/current")" "$APP/previous"
  ln -sfn "$REL" "$APP/current"; SWITCHED=1
else rm -rf "$REL"; fi
echo "$PY" > "$APP/python"
install -m 755 "$HERE/diancai" "$CLI"

cat > "$UNITS/diancai.service" <<U
[Unit]
Description=diancai order backend
After=network-online.target
Wants=network-online.target
StartLimitIntervalSec=0
[Service]
User=diancai
Group=diancai
UMask=0077
ExecStart=$PY -I $APP/current/diancai.py serve
Restart=always
RestartSec=3
MemoryMax=200M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectControlGroups=yes
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
ReadWritePaths=$DATA
[Install]
WantedBy=multi-user.target
U
cat > "$UNITS/diancai-backup.service" <<U
[Unit]
Description=diancai daily backup
[Service]
Type=oneshot
User=diancai
Group=diancai
UMask=0077
ExecStart=$PY -I $APP/current/diancai.py backup
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DATA
U
cat > "$UNITS/diancai-backup.timer" <<U
[Unit]
Description=diancai daily backup
[Timer]
OnCalendar=*-*-* 20:10:00 UTC
RandomizedDelaySec=600
Persistent=true
[Install]
WantedBy=timers.target
U

if [ "$HTTPS" = caddy ]; then
  install -d -m 755 "$APP/bin"
  [ ! -f "$TMP/caddy" ] || { install -m 755 "$TMP/caddy" "$APP/bin/caddy.new"; mv -f "$APP/bin/caddy.new" "$APP/bin/caddy"; }
  cat > "$ETC/Caddyfile" <<U
{
	admin off
	persist_config off
	servers {
		protocols h1 h2
	}
}
$DOMAIN {
	request_body {
		max_size 32KB
	}
	reverse_proxy $LISTEN:$PORT
}
U
  cat > "$UNITS/diancai-https.service" <<U
[Unit]
Description=diancai https front (Caddy)
After=network-online.target diancai.service
Wants=network-online.target
StartLimitIntervalSec=0
[Service]
User=diancai-https
Group=diancai-https
StateDirectory=diancai-https
StateDirectoryMode=0700
Environment=HOME=/var/lib/diancai-https XDG_DATA_HOME=/var/lib/diancai-https XDG_CONFIG_HOME=/var/lib/diancai-https
ExecStart=$APP/bin/caddy run --config $ETC/Caddyfile --adapter caddyfile
Restart=always
RestartSec=5
LimitNOFILE=65536
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
[Install]
WantedBy=multi-user.target
U
  "$APP/bin/caddy" validate --config "$ETC/Caddyfile" --adapter caddyfile >"$TMP/v" 2>&1 || { cat "$TMP/v" >&2; die "https 配置不对"; }
elif [ -f "$UNITS/diancai-https.service" ]; then
  systemctl disable --now diancai-https.service >/dev/null 2>&1 || true; rm -f "$UNITS/diancai-https.service"
fi

LINKS=$(DIANCAI_CONFIG=$ETC/config.json "$PY" -I "$APP/current/diancai.py" init)
chown -R diancai:diancai "$DATA"
systemctl daemon-reload
systemctl enable --quiet diancai.service diancai-backup.timer
systemctl restart diancai.service diancai-backup.timer
if ! "$CLI" health; then
  if [ -n "${SWITCHED:-}" ] && [ -L "$APP/previous" ]; then
    ln -sfn "$(readlink "$APP/previous")" "$APP/current"; systemctl restart diancai.service
    "$CLI" health && die "新版本起不来，已经自动换回上一版，数据没动。看日志：journalctl -u diancai -n 50"
  fi
  die "后端没起来，看日志：journalctl -u diancai -n 50"
fi
if [ "$HTTPS" = caddy ]; then systemctl enable --quiet diancai-https.service; systemctl restart diancai-https.service; fi

echo; echo "后端$([ $FRESH = 1 ] && echo 装好 || echo 更新好)了，本机检查通过。"
echo "$LINKS"
[[ "$LINKS" != *"#k="* ]] || echo "
上面的链接只显示这一次，不会存在机器上。丢了就用 sudo diancai new-code write（或 view）换新的。"
if [ $FRESH = 0 ]; then echo "转发、证书、点菜和查看两条链接都没动，不用重新弄。用 sudo diancai status 看看。"
elif [ "$HTTPS" = caddy ]; then echo "接下来：等 $DOMAIN 的解析和安全组都好了，运行 sudo diancai status 看外面能不能连上。"
else echo "接下来：按 README「已经有网页服务器」那一节，把 $DOMAIN 转发到 $LISTEN:$PORT。"
fi
