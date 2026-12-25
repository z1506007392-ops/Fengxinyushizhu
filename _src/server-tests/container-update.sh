#!/usr/bin/env bash
# 试一行命令更新加设密码（server/up.sh）
# 只能在用完就扔的容器里跑：它会装、改、最后可能卸掉点菜后端。
# 要带 systemd 的 Ubuntu 容器，root。/root/ctx/ 里放好 old/（旧版）、new/（新版）、bad/（故意弄坏的新版）三份仓库。
[ -f /.dockerenv ] || [ -f /run/.containerenv ] || { echo "这不是容器，不跑。"; exit 1; }
[ -e /etc/diancai ] && { echo "这里已经装着点菜后端，不跑。"; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd)
cd /root/ctx || exit 1; bash old/server/install.sh --https proxy > /tmp/i1 2>&1
W=$(grep -o 'menu/#k=.*' /tmp/i1|cut -d= -f2); V=$(grep -o 'orders/#k=.*' /tmp/i1|cut -d= -f2); D=$(date -u +%F)
echo '{"from":"order@x.xin","to":"t@example.com","key":"re_x","api":"http://127.0.0.1:2599"}' > /etc/diancai/mail.json; chgrp diancai /etc/diancai/mail.json; chmod 640 /etc/diancai/mail.json
curl -s -X PUT -H "Authorization: Bearer $W" -d "{\"day\":\"$D\",\"device\":\"aaaaaaaaaaaa\",\"rev\":1,\"items\":[{\"id\":\"mifan\",\"name\":\"白米饭\",\"note\":\"\"}]}" http://127.0.0.1:8787/v1/orders; echo
md5sum /etc/diancai/mail.json > /tmp/m; H=$(sha256sum /etc/diancai/config.json)
run(){ rm -f /tmp/ty; script -qec "bash $1/server/up.sh" /tmp/ty >/dev/null < <(sleep ${3:-7}; printf "$2"; sleep 3); sed 1d /tmp/ty; }
echo "=== 坏版本"; run bad 'x\n' 2; curl -s http://127.0.0.1:8787/health; echo; ls -la /opt/diancai | grep current
echo "=== 外面不通"; run new '731\n'
cat > /usr/local/sbin/curl <<'C'
#!/bin/bash
a=("$@"); for i in "${!a[@]}"; do a[$i]=${a[$i]/https:\/\/api.fengxinyushizhu.xin/http:\/\/127.0.0.1:8787}; done; exec /usr/bin/curl "${a[@]}"
C
chmod +x /usr/local/sbin/curl; hash -r
echo "=== 通"; run new 'Ab 731\n' 7
echo "=== 中途取消"; run new '\003' 7
P=$(curl -s -X POST -d '{"password":"AB731"}' http://127.0.0.1:8787/v1/door); echo "$P" | cut -c1-20
curl -s -H "Authorization: Bearer $V" http://127.0.0.1:8787/v1/orders | cut -c1-150; echo; curl -s -H "Authorization: Bearer $W" http://127.0.0.1:8787/v1/check; echo; md5sum -c /tmp/m; [ "$H" = "$(sha256sum /etc/diancai/config.json)" ] && echo config没变; ls -l /etc/diancai; diancai status | grep -E '后端|邮件|密码'
bash new/server/up.sh </dev/null | head -3; ls /tmp | head
