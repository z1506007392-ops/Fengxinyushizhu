# 切字体子集。平时用不到，菜名或标题出现新字时 build.py 会叫它。
# 要先装：pip install fonttools brotli；在 _src 里 npm install
import json,sys,os,tempfile
from fontTools.ttLib import TTFont
from fontTools import subset,merge
B=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../node_modules/@fontsource/lxgw-marker-gothic/')
TMP=tempfile.mkdtemp()
U=json.load(open(B+'unicode.json'))
def rng(s):
    o=set()
    for p in s.split(','):
        p=p.strip().replace('U+','')
        a,_,b=p.partition('-'); o|=set(range(int(a,16),int(b or a,16)+1))
    return o
MAP={k:rng(v) for k,v in U.items()}
def build(chars,out):
    need={ord(c) for c in chars}|{0x20}
    parts=[];miss=set(need)
    for k,cs in MAP.items():
        hit=miss&cs
        if not hit: continue
        fn=B+'files/lxgw-marker-gothic-%s-400-normal.woff2'%k.strip('[]')
        if not os.path.exists(fn): continue
        f=TTFont(fn); have=hit&set(f.getBestCmap())
        if not have: continue
        o=subset.Options(); o.layout_features=[]; o.hinting=False; o.drop_tables+=['GSUB','GPOS','GDEF','vhea','vmtx','BASE','DSIG','STAT','meta','gasp']; o.notdef_outline=True
        s=subset.Subsetter(o); s.populate(unicodes=have); s.subset(f); f.flavor=None
        t=os.path.join(TMP,'%d.ttf'%len(parts)); f.save(t); parts.append(t); miss-=have
    if any(c>32 for c in miss): sys.exit('这个字体里没有这些字：'+''.join(chr(c) for c in sorted(miss) if c>32)+'，换个说法')
    m=merge.Merger().merge(parts)
    for r in m['name'].names:
        if r.nameID in(1,3,4,16): r.string='Space Hand'
        if r.nameID==6: r.string='SpaceHand-Regular'
    m.flavor='woff2'; m.save(out)
    print(out,len(need),'chars',os.path.getsize(out),'bytes; missing:',''.join(chr(c) for c in sorted(miss) if c>32))
if __name__=='__main__': build(open(sys.argv[1],encoding='utf8').read().replace('\n',''),sys.argv[2])
