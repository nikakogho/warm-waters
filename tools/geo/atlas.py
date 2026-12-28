"""Bake the central Tbilisi reference sheet. Run at repository root with Python, requests, scipy, numpy and Pillow."""
import json, math, requests
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

cache = Path('shots/atlas')
cache.mkdir(parents=True,exist_ok=True)
osm = cache/'osm.json'
if not osm.exists():
    cats = ['highway','building','natural','waterway','landuse','leisure=park']
    box = '(41.682,44.773,41.714,44.823)'
    q = '[out:json][timeout:120];(' + ''.join(f'way[{c}]{box};' for c in cats) + ');out geom;'
    r=requests.post('https://overpass-api.de/api/interpreter',data={'data':q},headers={'User-Agent':'WarmWaterMap/1.0'},timeout=150)
    r.raise_for_status()
    assert not r.json().get('remark')
    osm.write_bytes(r.content)
data=json.loads(osm.read_bytes())
print(data['osm3s'])
# Same tangent plane as prep.py. The reference sheet includes the full original extent.
lat,lon=41.68815,44.81085
mx,mz=111320*math.cos(math.radians(lat)),110950
W,H=3900,3400
west,north=-3000,2800
def xy(p):return (round((p['lon']-lon)*mx-west),round(north-(p['lat']-lat)*mz))
def px(x,y):
    lo=lon+(x+west)/mx
    la=lat+(north-y)/mz
    n=2**13*256
    return ((lo+180)/360*n,(1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n)
def tile(x,y):
    f=cache/f'13-{x}-{y}.png'
    if not f.exists():
        r=requests.get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/13/{x}/{y}.png',timeout=35)
        r.raise_for_status()
        f.write_bytes(r.content)
    a=np.asarray(Image.open(f).convert('RGB'),dtype=np.float32)
    return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
x0,y0=[int(v//256) for v in px(0,0)]
x1,y1=[int(v//256) for v in px(W,H)]
terrain=np.block([[tile(x,y) for x in range(x0,x1+1)] for y in range(y0,y1+1)])
e,n=px(np.arange(W),np.arange(H))
e,n=e-x0*256-.5,n-y0*256-.5
def sample(a):return map_coordinates(a,np.meshgrid(n,e,indexing='ij'),order=1,mode='nearest')
terrain=gaussian_filter(terrain,1.35)
v,u=np.gradient(terrain)
light=sample(np.clip((u+v)*1.45,-28,24))
elevation=sample(terrain)
band=np.floor(elevation/25)
edges=np.diff(band,axis=1,prepend=band[:,:1])!=0
edges|=np.diff(band,axis=0,prepend=band[:1,:])!=0
im=Image.new('RGB',(W,H),'#cbb994')
pen=ImageDraw.Draw(im)
features=[(a['tags'],list(map(xy,a['geometry']))) for a in data['elements']]
for t,p in features:
    if p[0]!=p[-1]:continue
    if t.get('natural') in ('wood','scrub','grassland','heath') or t.get('landuse') in ('forest','grass','meadow') or t.get('leisure')=='park':
        pen.polygon(p,'#91a274')
relief=light-edges*48
im=Image.fromarray(np.clip(np.asarray(im)+relief[:,:,None],0,255).astype('uint8'))
pen=ImageDraw.Draw(im)
for t,p in features:
    if t.get('natural')=='water':pen.polygon(p,'#518f9a',outline='#386c78',width=6)
    if t.get('waterway')=='stream' and not t.get('tunnel'):pen.line(p,'#518f9a',width=5)
for t,p in features:
    if 'building' in t and p[0]==p[-1]:pen.polygon(p,'#91735c')
for t,p in features:
    if 'highway' not in t or t.get('tunnel'):continue
    c=t['highway']
    if c in ('residential','unclassified','pedestrian','living_street','tertiary'):pen.line(p,'#f8eacc',width=7,joint='curve')
    elif c in ('footway','path','steps','service'):pen.line(p,'#ebd9b6',width=3)
roads=[p for t,p in features if t.get('highway','').split('_')[0] in ('trunk','primary','secondary','motorway') and not t.get('tunnel')]
for color,width in [('#855b43',18),('#ffedb9',12)]:
    for p in roads:pen.line(p,color,width=width,joint='curve')
for t,p in features:
    if 'Rustaveli' in t.get('name:en','') and t.get('highway')=='primary':pen.line(p,'#b74c30',width=11)
im.resize((1950,1700),Image.Resampling.LANCZOS).quantize(96).save('src/ui/tbilisi-atlas.png',optimize=True)
