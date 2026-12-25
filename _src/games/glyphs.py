# 把牌面上的字从 LXGW Marker Gothic 里抠成轮廓，写进 tiles.js 的 GLYPH 那一行。只有要加新字时才用。
# 要先装：pip install fonttools brotli；在 _src 里 npm install。用法：python3 _src/games/glyphs.py
import json,os,re,glob
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
CHARS='一二三四五六七八九萬东南西北中發梅兰竹菊'
D=os.path.dirname(os.path.abspath(__file__));F=os.path.join(D,'../node_modules/@fontsource/lxgw-marker-gothic/files/*-400-normal*.woff2')
out={};left=set(CHARS)
for f in sorted(glob.glob(F)):
    if not left: break
    t=TTFont(f,lazy=True);cm=t.getBestCmap();hit=[c for c in left if ord(c) in cm]
    if not hit: continue
    gs=t.getGlyphSet();k=200/t['head'].unitsPerEm
    for c in hit: # 每个字放进 200×200 的格子，中心在原点
        p=SVGPathPen(gs,ntos=lambda v:('%.0f'%v).replace('-0','0') if abs(v)<.5 else '%.0f'%v);w=gs[cm[ord(c)]].width
        gs[cm[ord(c)]].draw(TransformPen(p,(k,0,0,-k,-w*k/2,76)));out[c]=p.getCommands();left.discard(c)
if left: raise SystemExit('字体里没有：'+''.join(left))
line='const GLYPH='+json.dumps({c:out[c] for c in CHARS},ensure_ascii=False,separators=(',',':'))+';'
p=os.path.join(D,'tiles.js');s=open(p,encoding='utf8').read();n,k=re.subn(r'(?m)^const GLYPH=.*$',lambda m:line,s)
assert k==1;open(p,'w',encoding='utf8').write(n);print(len(out),'个字',len(line.encode()),'字节')
