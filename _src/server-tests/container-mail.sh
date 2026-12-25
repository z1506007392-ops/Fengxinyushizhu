#!/usr/bin/env bash
# 试「旧版更新到新版、设置邮件、退回」
# 只能在用完就扔的容器里跑：它会装、改、最后可能卸掉点菜后端。
# 要带 systemd 的 Ubuntu 容器，root。/root/ctx/ 里放好 old/（旧版仓库）和 new/（新版仓库），另外装好 nginx。
[ -f /.dockerenv ] || [ -f /run/.containerenv ] || { echo "这不是容器，不跑。"; exit 1; }
[ -e /etc/diancai ] && { echo "这里已经装着点菜后端，不跑。"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd)
cd /root/ctx || exit 1; set -u
systemctl start nginx; systemctl is-active nginx; md5sum /etc/nginx/nginx.conf > /tmp/ng
echo "=== 装旧版"; bash old/server/install.sh --https proxy > /tmp/i1 2>&1; tail -4 /tmp/i1
W=$(grep -o 'menu/#k=.*' /tmp/i1|cut -d= -f2); V=$(grep -o 'orders/#k=.*' /tmp/i1|cut -d= -f2); D=$(date -u +%F)
put(){ curl -s -X PUT -H "Authorization: Bearer $W" -H 'Content-Type: application/json' -d "{\"day\":\"$D\",\"device\":\"aaaaaaaaaaaa\",\"rev\":$1,\"items\":[{\"id\":\"mifan\",\"name\":\"$2\",\"note\":\"\"}]}" http://127.0.0.1:8787/v1/orders; echo; }
get(){ curl -s -H "Authorization: Bearer $V" http://127.0.0.1:8787/v1/orders; echo; }
put 1 白米饭; NP=$(systemctl show -p MainPID --value nginx)
echo "=== 更新"; bash new/server/install.sh > /tmp/i2 2>&1; cat /tmp/i2; get
systemctl show -p MainPID --value nginx | grep -qx $NP && md5sum -c /tmp/ng && echo nginx没动
diancai status
echo "=== 设置邮件"; python3 "$HERE/fake_resend.py" & sleep 1; touch /tmp/unverified
DIANCAI_MAIL_API=http://127.0.0.1:2599 script -qec "diancai mail-setup" /tmp/ty >/dev/null < <(sleep 1; echo t@example.com; sleep 1; echo re_TestOnly_abcdef123456; sleep 3); cat /tmp/ty; ls -l /etc/diancai/ /var/lib/diancai
put 2 蛋炒饭; sleep 17; diancai status | grep -A1 邮件; rm /tmp/unverified; diancai mail-test; sleep 32; diancai status|grep 邮件; grep -c . /tmp/sent; tail -1 /tmp/sent | cut -c1-200
runuser -u nobody -- cat /etc/diancai/mail.json; journalctl -u diancai --no-pager | tail -8; journalctl -u diancai | grep -c 're_\|example.com'
echo "=== 退回、再更新"; diancai rollback; get | cut -c1-120; diancai status | head -3; bash new/server/install.sh | tail -2; diancai mail-off; ls /etc/diancai; diancai mail-test; diancai uninstall
