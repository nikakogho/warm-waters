# Converts raw geodata to game space: metres, +x east, +z south, y up. Origin = Abanotubani baths.
import json,math,os,urllib.request,ssl,io
import numpy as np
from PIL import Image,ImageDraw
from shapely.geometry import shape,box
LA0,LO0=41.68815,44.81085
MX=111320*math.cos(math.radians(LA0)); MZ=110950
xy=lambda lo,la:(round((lo-LO0)*MX,2),round(-(la-LA0)*MZ,2))
ll=lambda x,z:(LO0+x/MX,LA0-z/MZ)
# terrain
Z=15;n=2**Z
def px(lo,la): return ((lo+180)/360*n*256,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n*256)
R=560;STEP=5;ctx=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt');tiles={}
def tile(tx,ty):
    if (tx,ty) not in tiles:
        b=urllib.request.urlopen(f"https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{tx}/{ty}.png",context=ctx).read()
        a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(float); tiles[tx,ty]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    return tiles[tx,ty]
def p(i,j): return tile(i//256,j//256)[j%256,i%256]
def elev(x,z):
    u,v=px(*ll(x,z));u-=.5;v-=.5;i,j=int(u),int(v);a,b=u-i,v-j
    return (p(i,j)*(1-a)+p(i+1,j)*a)*(1-b)+(p(i,j+1)*(1-a)+p(i+1,j+1)*a)*b
N=2*R//STEP+1
H=np.array([[elev(-R+i*STEP,-R+j*STEP) for i in range(N)] for j in range(N)])
base=elev(0,0)
clip=box(-R,-R,R,R)
def conv(g):
    k=g['type'];c=g['coordinates'];f=lambda r:[xy(*q[:2]) for q in r]
    return dict(type=k,coordinates=xy(*c[:2]) if k=='Point' else f(c) if k=='LineString' else [f(r) for r in c] if k in('Polygon','MultiLineString') else [[f(r) for r in q] for q in c])
def load(f):
    for x in json.load(open(f+'.geojson'))['features']:
        if x['geometry']['type']=='GeometryCollection': continue
        s=shape(conv(x['geometry']))
        if not s.is_valid: s=s.buffer(0)
        s=s.intersection(clip)
        if s.is_empty: continue
        q=x['properties']; yield (q.get('name_en') or q.get('name')),q,s
r1=lambda cs:[[round(a,1),round(b,1)] for a,b in cs]
geoms=lambda s:list(s.geoms) if hasattr(s,'geoms') else [s]
out=dict(attribution="© OpenStreetMap contributors, Overture Maps Foundation; terrain: Mapzen/AWS Terrain Tiles",origin=[LA0,LO0],baseElevation=round(base,1),
 terrain=dict(min=-R,step=STEP,n=N,heights=[round(float(h-base),1) for h in H.ravel()]),buildings=[],roads=[],water=[],green=[],points=[])
for nm,q,s in load('building'):
    for g in geoms(s):
        if g.geom_type=='Polygon' and g.area>6: out['buildings'].append(dict(name=nm,cls=q.get('class'),h=q.get('height'),floors=q.get('num_floors'),roof=q.get('roof_shape'),poly=r1(g.simplify(.25).exterior.coords[:-1])))
for nm,q,s in load('segment'):
    if q.get('class') in('subway',) or q.get('subtype')=='rail': continue
    for g in geoms(s):
        if g.geom_type=='LineString': out['roads'].append(dict(name=nm,cls=q.get('class'),pts=r1(g.simplify(.3).coords)))
for f,k in(('water','water'),('land_use','green'),('land','green')):
    for nm,q,s in load(f):
        for g in geoms(s):
            if g.geom_type=='Point': out['points'].append(dict(name=nm,cls=q.get('class'),p=r1([(g.x,g.y)])[0])); continue
            c=g.exterior.coords[:-1] if g.geom_type=='Polygon' else g.coords
            out[k].append(dict(name=nm,cls=q.get('class'),area=g.geom_type=='Polygon',pts=r1(c)))
for nm,q,s in load('infrastructure'):
    if q.get('class') in('gondola','aerialway_station','waterfall','defensive','viewpoint','artwork','bridge','wall','city_wall','retaining_wall','pylon'):
        for g in geoms(s):
            if g.geom_type=='Point': out['points'].append(dict(name=nm,cls=q.get('class'),p=r1([(g.x,g.y)])[0]))
            else: out['points'].append(dict(name=nm,cls=q.get('class'),pts=r1(g.exterior.coords if g.geom_type=='Polygon' else g.coords)))
os.makedirs('../../src/world',exist_ok=True)
json.dump(out,open('../../src/world/geo-data.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in out.items() if isinstance(v,list)},'height range',H.min()-base,H.max()-base,'base',base)
for b in out['buildings']:
    x=sum(a for a,_ in b['poly'])/len(b['poly']);z=sum(a for _,a in b['poly'])/len(b['poly'])
    if b['name'] and max(abs(x),abs(z))<330: print(b['name'],b['cls'],b['h'],(round(x),round(z)),'y',round(elev(x,z)-base,1))
for q in out['points']:
    if q['cls'] in('waterfall','aerialway_station','defensive','bridge'): print(q['cls'],q['name'],q.get('p') or q['pts'][0])
S=2.4;V=300
im=Image.new('RGB',(int(2*V*S),)*2,'#ece4d4');d=ImageDraw.Draw(im);t=lambda c:[((a+V)*S,(b+V)*S) for a,b in c]
for g in out['green']:
    if g['area'] and g['cls'] in('garden','park','wood','forest','scrub','grass','tree'): d.polygon(t(g['pts']),fill='#c3d3a4')
for w in out['water']:
    (d.polygon if w['area'] else d.line)(t(w['pts']),fill='#7fb0cf',**({} if w['area'] else dict(width=6)))
for r in out['roads']: d.line(t(r['pts']),fill='#c08a5a' if r['cls']=='steps' else '#fff',width=4 if r['cls'] in('steps','footway','path') else 10)
for b in out['buildings']:
    d.polygon(t(b['poly']),fill='#b5543a' if b['name'] else '#8d8377',outline='#443')
    if b['name']: d.text(t(b['poly'])[0],b['name'],fill='#00f')
for i in range(0,N-1):
    for j in range(0,N-1):
        if int(H[j,i]//10)!=int(H[j,i+1]//10) or int(H[j,i]//10)!=int(H[j+1,i]//10):
            a,b=t([(-R+i*STEP,-R+j*STEP)])[0];d.ellipse((a-1.5,b-1.5,a+1.5,b+1.5),fill='#a0522d')
d.line(t([(-300,0),(300,0)]),fill='#e0a',width=1);d.line(t([(0,-300),(0,300)]),fill='#e0a',width=1)
im.save('map.png')
