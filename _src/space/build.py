"""把 _src/space 里的源码拼成仓库里的页面：index.html、menu/、orders/、door.js。

  python3 _src/space/build.py                 全部打包
  python3 _src/space/build.py menu door       只打包其中几个（home menu orders door）
  python3 _src/space/build.py --check         不写，只看成品和源码是不是一致

只用 Python 自带的库。标题的手写体已经切好放在 fonts/ 里，旁边的 .txt 是里面有哪些字；
菜名或标题用到新字时才要重新切，会自动调用 font.py（要装的东西见 CLAUDE.md）。
games/index.html、config.js、yarn/ 直接改，不归这里管。
"""
import base64, os, re, sys
S = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(S))
PAGES = ['home', 'menu', 'orders', 'door']
FONTC = '/* 手写体：LXGW Marker Gothic 的子集，改名 Space Hand。Copyright 2024 The LXGW Marker Gothic Project Authors (https://github.com/lxgw/LxgwMarkerGothic)，SIL Open Font License 1.1，全文见 https://openfontlicense.org */\n'
DOORC = '/* 标题的手写体：LXGW Marker Gothic 的子集，改名 Door Hand。Copyright 2024 The LXGW Marker Gothic Project Authors，SIL Open Font License 1.1，见 licenses/ */\n'
args = sys.argv[1:]; CHECK = '--check' in args; todo = [a for a in args if a != '--check'] or PAGES
if set(todo) - set(PAGES): sys.exit('只认这几个：' + ' '.join(PAGES) + '，或者 --check')
bad = 0


def rd(p):
    with open(os.path.join(S, p), encoding='utf8', newline='') as f: return f.read()


def font64(key, chars):
    """切好的字够用就直接用，不够才重新切。"""
    f = os.path.join(S, 'fonts', key); need = set(chars) | {' '}
    lack = need - set(rd('fonts/%s.txt' % key))
    if lack:
        if CHECK: return ''   # 源码用了新字还没打包过，肯定不一致
        print(key, '用到新字：', ''.join(sorted(lack)), '，重新切字体')
        try: import font
        except (ImportError, FileNotFoundError): sys.exit('切字体要先装：pip install fonttools brotli，再在 _src 里 npm install')
        font.build(''.join(sorted(need)), f + '.woff2')
        with open(f + '.txt', 'w', encoding='utf8') as h: h.write(''.join(sorted(need)))
    with open(f + '.woff2', 'rb') as h: return base64.b64encode(h.read()).decode()


def put(out, text):
    global bad
    p = os.path.join(ROOT, out); new = text.encode()
    if CHECK:
        same = False
        if os.path.exists(p):
            with open(p, 'rb') as f: same = f.read() == new
        bad += not same; print('一致  ' if same else '不一致', out); return
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f: f.write(new)
    print('写好', out, len(new))


def page(key, src, out, chars, rep={}):
    h = rd(src)
    for k, v in rep.items(): h = h.replace('/*%s*/' % k, v)
    put(out, h.replace('/*FONT*/', FONTC + '@font-face{font-family:"Space Hand";src:url(data:font/woff2;base64,' + font64(key, chars) + ') format("woff2");font-display:block}'))


dishes = rd('dishes.js')
names = ''.join(re.findall(r"n:'([^']*)'", dishes)) + ''.join(re.findall(r"\['\w+','([^']*)'\]", dishes.split('\n')[1]))
menu = names + '菜谱点菜单点了道写了要求今天还没点菜配料做法以前点的复制好了手动复制一下0123456789年月日 周一二三四五六早饭午饭晚饭（），。'
title = re.search(r'<h1>([^<]*)</h1>', rd('home.html'))[1]
if 'home' in todo: page('home', 'home.html', 'index.html', title + '菜谱小游戏')
if 'menu' in todo: page('menu', 'menu.html', 'menu/index.html', menu, {'ART': rd('art.js'), 'DISHES': dishes, 'APP': rd('app.js')})
if 'orders' in todo: page('orders', 'orders.html', 'orders/index.html', menu)
if 'door' in todo:
    put('door.js', DOORC + rd('door.js').replace("'/*FONT*/'", "'@font-face{font-family:\"Door Hand\";src:url(data:font/woff2;base64," + font64('door', '进门密码') + ") format(\"woff2\")}'"))
if bad: sys.exit('成品和源码对不上：多半是有人直接改了成品。先把那些改动补进 _src，再打包。')
