import os, sys, json, urllib.request, colorsys, io
from PIL import Image
R='https://raw.githubusercontent.com/liberatedpixelcup/Universal-LPC-Spritesheet-Character-Generator/master/spritesheets/'
CACHE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'.cache'); os.makedirs(CACHE,exist_ok=True)
OUT=sys.argv[1] if len(sys.argv)>1 and sys.argv[1] else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(OUT,exist_ok=True)
NF={'walk':9,'slash':6,'shoot':13,'spellcast':7,'thrust':8,'hurt':6}
USED=set()
def fetch(rel):
    fn=os.path.join(CACHE,rel.replace('/','__'))
    if os.path.exists(fn):
        return Image.open(fn).convert('RGBA') if os.path.getsize(fn)>0 else None
    try:
        data=urllib.request.urlopen(R+rel,timeout=30).read()
        im=Image.open(io.BytesIO(data)); im.load()
        open(fn,'wb').write(data); return im.convert('RGBA')
    except Exception:
        open(fn,'wb').close(); return None
def tint(im,hue=None,sat=None,val=1.0):
    px=im.load(); w,h=im.size
    cache={}
    for y in range(h):
        for x in range(w):
            r,g,b,a=px[x,y]
            if a==0: continue
            k=(r,g,b)
            if k not in cache:
                hh,ss,vv=colorsys.rgb_to_hsv(r/255,g/255,b/255)
                if hue is not None: hh=hue
                if sat is not None: ss=min(1,ss*sat) if sat<=1.5 else sat-1.5
                vv=min(1,vv*val)
                cache[k]=tuple(int(c*255) for c in colorsys.hsv_to_rgb(hh,ss,vv))
            px[x,y]=cache[k]+(a,)
    return im
VARS=['iron','steel','brown','leather','black','light','medium','zombie','arrow','white','gray','tan','charcoal','blue','red','green','base','dark']
def layer_img(L,anim):
    """returns image normalized to 128px cells or 64px cells, and cell size"""
    path=L['p']
    if L.get('only') and anim not in L['only']: return None,0
    if L.get('custom'):
        if anim!=L['custom_for']: return None,0
        cands=[path+v+'.png' for v in ([L['v']] if L.get('v') else VARS)]
    else:
        if L.get('anims') and anim not in L['anims']: return None,0
        cands=[path+anim+'.png']+[path+anim+'/'+v+'.png' for v in ([L['v']] if L.get('v') else VARS)]
        if L.get('v'): cands=[path+anim+'/'+L['v']+'.png',path+anim+'.png']
    for c in cands:
        im=fetch(c)
        if im is not None:
            USED.add(c)
            if 'tint' in L: im=tint(im.copy(),**L['tint'])
            return im,(128 if L.get('custom') else 64)
    print('  falta',anim,path,file=sys.stderr); return None,0
def build(name,layers,anims):
    meta={}
    for anim in anims:
        rows=1 if anim=='hurt' else 4
        imgs=[]; big=False
        for L in sorted(layers,key=lambda l:l['z']):
            im,cs=layer_img(L,anim)
            if im is None: continue
            imgs.append((im,cs)); big|=cs==128
        cs=128 if big else 64
        n=NF[anim]
        sheet=Image.new('RGBA',(n*cs,rows*cs))
        for im,c in imgs:
            for r in range(rows):
                for f in range(n):
                    if (f+1)*c>im.width or (r+1)*c>im.height: continue
                    fr=im.crop((f*c,r*c,(f+1)*c,(r+1)*c))
                    off=(cs-c)//2
                    sheet.alpha_composite(fr,(f*cs+off,r*cs+off))
        sheet.save(f'{OUT}/{name}_{anim}.png'); meta[anim]={'cell':cs,'frames':n,'rows':rows}
    return meta
