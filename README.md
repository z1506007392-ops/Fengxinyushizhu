# Fengxinyushizhu

一个手机网页小站，GitHub Pages 直接发布 `main` 分支。

| 位置 | 是什么 |
| --- | --- |
| `index.html` | 首页，两个入口 |
| `menu/` | 菜谱和点菜单 |
| `orders/` | 查看每天点了什么（要查看口令） |
| `games/` | 小游戏列表，新游戏加在文件里标明的位置 |
| `config.js` | 点菜单发到哪台服务器，只有一行 |
| `server/` | 存点菜记录的后端 |
| `CNAME` | 自定义域名，**不要删改** |

网页不依赖后端：后端没装或连不上时，点菜页照样能用，点完复制成文字用微信发。

---

# 部署点菜后端

> 下面写给在服务器上动手的 Claude Code。从上往下做，每一步的结果对得上再做下一步。

## 必须遵守

1. **不改动、不停止、不覆盖这台机器上已有的任何东西**：已有的网站、容器、Nginx、Caddy、证书、防火墙规则、别的服务，都不动。脚本发现端口或文件名撞上时会自己停下，不要绕过它。
2. 安全组、DNS、防火墙由人来改。需要改时停下来，把要做的事告诉用户。
3. 安装时打印出来的两条链接带着口令。**只在对话里原样交给用户**，不要写进文件、提交、日志或这个仓库。
4. 这个仓库谁都能看。真的点菜记录、口令、服务器 IP、配置和备份都不能提交进来。
5. 哪一步和说明对不上，就停下来告诉用户，不要猜着往下做。

## 装的是什么

- 一个 Python 文件 `server/diancai.py`，只用 Python 自带的库，数据放在一个 SQLite 文件里。
- 只听本机 `127.0.0.1:8787`，外面的 https 有两种做法：
  - **A. 80 和 443 都空着**：脚本另外装一份自己用的 Caddy，自动申请和续期证书。
  - **B. 已经有网页服务器**：脚本只装后端，由已有的服务器多转发一个子域名。
- 新增的东西只有这些：

| 路径 | 内容 |
| --- | --- |
| `/opt/diancai/` | 程序（保留旧版本）和它自己的 Caddy |
| `/etc/diancai/` | 配置。口令只存 SHA-256，没有原文 |
| `/var/lib/diancai/` | `orders.db` 和 `backups/` |
| `/var/lib/diancai-https/` | 证书（只有 A 有） |
| `/usr/local/bin/diancai` | 日常命令 |
| `/etc/systemd/system/diancai*` | 服务和每日备份，开机自动启动 |
| 系统用户 `diancai`、`diancai-https` | 不能登录，只用来跑服务 |

## 需要用户亲手做的两件事

做之前先跑下面第 1、2 步，看清楚情况再请用户做。

1. **阿里云 DNS**：给 `CNAME` 文件里的那个域名加一条记录。类型 `A`，主机记录 `api`，记录值填这台 EC2 的公网 IPv4。**原来的记录都不要动**，网页还是指到 GitHub。
2. **EC2 安全组**：入站放行 TCP 80 和 TCP 443，来源 `0.0.0.0/0`。8787 不要放行。

EC2 没绑弹性 IP 的话，停机再开机后公网 IP 会变，DNS 就要跟着改。可以提醒用户绑一个，绑不绑由用户定。

## 第 1 步：看看机器

都是只读的命令：

```bash
cat /etc/os-release | head -3; uname -m
python3 --version                    # 要 3.8 以上
ps -p 1 -o comm=                     # 要是 systemd
sudo ss -ltnp | grep -E ':(80|443|8787)\b' || echo "80、443、8787 都空着"
```

支持 systemd 的常见 Linux，x86_64 或 arm64。在 Ubuntu 24.04 上完整试过，在 Amazon Linux 2023 上只试过后端程序本身。

## 第 2 步：拿代码，先检查不安装

```bash
git clone https://github.com/z1506007392-ops/Fengxinyushizhu.git ~/diancai-src
cd ~/diancai-src
sudo bash server/install.sh --check
```

`--check` 什么都不改，会说出 80 和 443 空不空、该走 A 还是 B。接口的子域名默认是 `api.` 加上 `CNAME` 里的域名。

- 想用别的子域名：加 `--domain 子域名`，装好后把 `config.js` 里的地址一起改掉、提交。
- 8787 被占：加 `--port 18787`，换一个空的就行。

**到这里先停一下**，把检查结果和上面那两件事告诉用户，等用户说做好了再继续。

## 第 3 步：确认解析到了

```bash
getent ahostsv4 "api.$(cat CNAME)"
curl -s https://checkip.amazonaws.com
```

两边的 IP 要一样。没生效就等几分钟再看；没有解析就去申请证书会失败，还会被限次数。

## 第 4 步：安装

### A. 80 和 443 都空着

```bash
sudo bash server/install.sh --https caddy
```

它会从 Caddy 官方的 GitHub 发布页下载程序并核对 SHA-512，然后向 Let's Encrypt（备用 ZeroSSL）自动申请免费证书，这等于接受它们的服务条款，先跟用户说一声。下载不动时，把同一个压缩包传到机器上，加 `--caddy-file 文件`。

### B. 已经有网页服务器

```bash
sudo bash server/install.sh --https proxy
```

然后让已有的服务器把 `api` 子域名转发到 `127.0.0.1:8787`。**只加新的，不改旧的**；改之前先把配置备份一份，把要加的内容给用户看过再动手。

**Nginx：** 把 `server/nginx.example.conf` 另存成一个新文件，换掉里面的域名，然后：

```bash
sudo nginx -t && sudo systemctl reload nginx     # 用 reload，不要 restart
```

证书用机器上原来的办法申请。原来用 certbot 的话是 `sudo certbot --nginx -d 子域名`。

**Caddy：** 在原来的 Caddyfile 末尾加一段，校验通过后再 reload：

```
api.example.com {
	reverse_proxy 127.0.0.1:8787
}
```

**网页服务器跑在 Docker 里（Traefik、Nginx Proxy Manager 等）：** 容器连不到宿主机的 `127.0.0.1`。先用 `ip -4 addr show` 查那个 Docker 网络的网关地址，安装时加 `--listen 那个地址`，再转发到「那个地址:8787」。只能填内网地址，脚本不接受 `0.0.0.0`。

不管用哪种，转发时要把 `X-Forwarded-For` 设成真实来源 IP，限速才准。

## 第 5 步：交给用户

安装最后会打印两条链接，只显示这一次：

- **点菜用的链接**（`/menu/#k=…`）：给点菜的人。
- **查看用的链接**（`/orders/#k=…`）：用户自己留着，别发给别人。

把下面这几句也转告用户：

- 点菜的人把链接打开一次，手机就记住了，以后从首页进去也能直接「发出去」。
- 微信和 Safari 的记录是分开的，平时用哪个点菜，就在哪个里面打开这条链接。
- 口令在 `#` 后面，不会随网址发给网页服务器，打开后会从地址栏里消失。

## 第 6 步：验证

```bash
D="api.$(cat CNAME)"; S="https://$(cat CNAME)"
sudo diancai status
curl -s "https://$D/health"                                   # {"ok": true, ...}
curl -s "https://$D/v1/orders"                                # {"ok": false, "error": "wrong_code"}
curl -s -H "Origin: https://evil.example" "https://$D/v1/orders"   # {"ok": false, "error": "origin"}
curl -si -X OPTIONS -H "Origin: $S" "https://$D/v1/orders" | grep -i access-control-allow-origin   # 就是网页的地址
systemctl is-enabled diancai diancai-backup.timer             # 两个 enabled；走 A 再看 diancai-https
```

再请用户用两条链接试一单：点一道菜，按「发出去」，在查看页里能看到。最后确认机器上原来的网站和服务都还正常。

健康检查地址：`https://子域名/health`。返回 200 表示后端在，数据库也能写。

---

## 平时用的命令

```bash
sudo diancai status            # 看各部分好不好
sudo diancai backup            # 马上备份一次
sudo diancai backups           # 有哪些备份
sudo diancai restore 备份文件   # 恢复；恢复前的数据会另外留一份
sudo diancai export            # 把全部记录打印成 JSON
sudo diancai new-code write    # 换点菜链接，旧的马上失效
sudo diancai new-code view     # 换查看链接，旧的马上失效
sudo diancai rollback          # 程序换回上一版，数据不动
sudo diancai uninstall         # 停掉并移除服务，程序和数据都留着
```

**备份：** 每天 UTC 20:10 左右自动做一次（北京时间凌晨 4 点多），留最近 30 份，在 `/var/lib/diancai/backups/`。备份和数据在同一块盘上，盘坏了会一起没；要更稳就定期拷一份到别处。

**口令漏了：** 用上面的 `new-code` 换掉，把新链接发出去，对方重新打开一次。点菜和查看的口令是分开的，换一个不影响另一个。没发出去的菜单还在手机上，打开新链接后会自动补发。

## 更新和退回

```bash
cd ~/diancai-src && git pull --ff-only
sudo bash server/install.sh
```

会先备份再换新版，数据、口令和原来的选项都保留。新版起不来会自动换回去。之后想退回就用 `sudo diancai rollback`。

## 出错了看哪里

```bash
sudo diancai status
sudo journalctl -u diancai -n 50 --no-pager          # 后端
sudo journalctl -u diancai-https -n 50 --no-pager    # https（走 A 才有）
sudo journalctl -u diancai-backup -n 20 --no-pager   # 备份
```

日志里没有口令，也没有点了什么。

| 现象 | 多半是 |
| --- | --- |
| 本机检查正常，外面不通 | 安全组没放行 80 和 443，或者机器自己的防火墙拦着 |
| https 日志里 `challenge failed`、`timeout` | DNS 没指到这台，或者 80 没放行。改好后等它自己重试，别反复重装 |
| `too many certificates`、`rateLimited` | 申请太多次了，等日志里写的时间过了再说 |
| 网页提示没连上，`/health` 又是好的 | 网页的来源没被允许。看 `/etc/diancai/config.json` 里的 `origins`，用 `install.sh --origin https://域名` 加 |
| 返回 `wrong_code` | 口令换过或链接没复制全，重新发链接，或者 `new-code` |
| 返回 `slow_down` | 一分钟里请求太多，等一分钟 |
| 返回 `database` | 盘满了或权限不对，看 `df -h` 和 `ls -la /var/lib/diancai` |

## 搬到另一台服务器

代码和步骤都一样，链接也不用换。

1. 旧机器：`sudo diancai backup`，把最新的备份和 `/etc/diancai/config.json` 安全地拷到新机器（比如 `scp`，别经过这个仓库）。
2. 新机器：拿代码、检查，然后安装时带上旧配置：

   ```bash
   sudo bash server/install.sh --config 旧的config.json
   sudo diancai restore 旧的备份文件
   ```

   旧机器是 B、新机器是 A 的话，加 `--https caddy`，反过来加 `--https proxy`。
3. 请用户把 `api` 的 DNS 改到新机器，用 `sudo diancai status` 看外面通不通。没有解析过来之前，证书申请不下来。
4. 新机器收得到单子以后，再在旧机器上 `sudo diancai uninstall`。

搬到中国大陆的服务器，域名要先备案，不然 80 和 443 会被拦。那边下载 Caddy 可能很慢，提前准备好压缩包用 `--caddy-file`。

## 接口

| 请求 | 口令 | 作用 |
| --- | --- | --- |
| `GET /health` | 不用 | 健康检查 |
| `GET /v1/check` | 任一 | 看口令是哪一种 |
| `PUT /v1/orders` | 点菜 | 存当天的整张单子。同一天、同一个浏览器只有一份，重发不会变成两份 |
| `GET /v1/orders?before=日期` | 查看 | 一次 30 天，往前翻 |

口令放在 `Authorization: Bearer …` 里。限制：一张单子最多 16 KB、40 道菜；每个 IP 一分钟 60 次；口令错 20 次后，那个 IP 十分钟内再错就不理；只接受 `origins` 里的网页。

## 许可

标题用的手写体是 [LXGW Marker Gothic](https://github.com/lxgw/LxgwMarkerGothic) 的子集，许可见 `licenses/`。
