#!/usr/bin/env bash
# 一步到位：更新点菜后端，然后设网站的进门密码。给人直接在服务器终端里用。
# 只动点菜后端自己的东西：先备份再换新版，起不来自动换回去。
set -euo pipefail
stop() { echo; echo "没做完：$*"; echo "网站、单子和邮件都还是原来的样子，没有坏。"; exit 1; }
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
[ "$(id -u)" = 0 ] || stop "这一行要用 sudo 运行。"
[ -f /etc/diancai/config.json ] && [ -x /usr/local/bin/diancai ] || stop "这台机器上没装过点菜后端，看看是不是登错服务器了。"
{ : < /dev/tty; } 2>/dev/null || stop "要在普通的终端窗口里粘贴这一行，才能输密码。"
LOG=$(mktemp); trap 'rm -f "$LOG"' EXIT
echo "1/2 更新点菜后端（会先备份）…"
if ! bash "$HERE/install.sh" > "$LOG" 2>&1 < /dev/null; then
  why=$(grep '^停下了：' "$LOG" | tail -1 | sed 's/^停下了：//')
  stop "${why:-更新时出了错：$(tail -1 "$LOG")}"
fi
echo "    更新好了。"
echo; echo "2/2 设密码"
if ! diancai door-setup < /dev/tty; then
  if [ -f /etc/diancai/door.json ]; then echo "更新做好了，密码没换，还是原来那个。"; else echo "更新做好了，但密码还没设，网站照旧谁都能开。"; fi
  echo "再粘贴一次那一行，就能接着设。"; exit 1
fi
D=$("$(cat /opt/diancai/python)" -I -c 'import json;print(json.load(open("/etc/diancai/config.json"))["domain"])')
if curl -fsS -m 15 "https://$D/v1/door" 2>/dev/null | grep -q '"on": true'; then
  echo; echo "全部做好了，网站已经锁上。"
  echo "现在用手机的无痕窗口打开网站，输一次刚才的密码试试。进不去就是刚才输错了，再粘贴一次那一行重设。"
else
  echo; echo "密码存好了，但从外面连 $D 没连上，网站可能还没锁。过一分钟再粘贴一次那一行；还不行就把这句话告诉 Claude。"; exit 1
fi
