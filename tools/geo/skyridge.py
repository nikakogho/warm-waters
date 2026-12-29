"""Survey hillside. Needs atlas.py cache, NumPy, scipy, Pillow.
Elevation from AWS Terrain Tiles. Derived street, river and vegetation
geometry © OpenStreetMap contributors, ODbL 1.0. See game credits.
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt

root = Path(__file__).resolve().parents[2]
cache = root / 'shots/atlas'
out = root / 'src/city'
raw = (root / 'src/cine/far-data.js').read_text('utf8').splitlines()
water = json.loads(raw[3].split('=', 1)[1].rstrip(';'))
grid = json.loads(raw[1].split('=', 1)[1].rstrip(';'))
route = json.loads((root / 'src/world/tbilisi-route.json').read_text('utf8'))
lat,lon = route['origin']
sx,sz = route['metresPerDegree']
left,top,right,bottom = -2679,-2679,688,-114
assert set([left,top,right,bottom]) <= set(grid)

def tile(x,y):
    a = np.asarray(Image.open(cache / f'13-{x}-{y}.png').convert('RGB'),dtype=float)
    return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768

terrain = np.block([[tile(x,y) for x in [5114,5115]] for y in [3049,3050]])
# Subdivide *within* every original terrain cell so both triangles at
# the seam agree even at sharp ridges. JS reads the axes from the header.
def axis(lo,hi):
    g = [a for a in grid if lo <= a <= hi]
    return np.concatenate([[lo]]+[np.linspace(a,b,1+round((b-a)/16))[1:] for a,b in zip(g,g[1:])]).astype('<f4')
xs,zs = axis(left,right),axis(top,bottom)
w,h = len(xs),len(zs)
x,z = np.meshgrid(xs.astype(float),zs.astype(float))
i = ((lon+x/sx+180)/360*8192-5114)*256-.5
j = ((1-np.arcsinh(np.tan(np.radians(lat-z/sz)))/np.pi)/2*8192-3049)*256-.5
dem = map_coordinates(gaussian_filter(terrain,.62),[j,i],order=1)-406

# Aerial colours and road widths. The lane mesh continues using its detailed
# materials. This sheet only paints distant ground visible through roof gaps.
W,H = 1344,1024
def uv(X,Z):
    return round((X-left)*(W-1)/(right-left)),round((Z-top)*(H-1)/(bottom-top))
img = Image.new('P',(W,H),0)
draw = ImageDraw.Draw(img)
ways = json.loads((cache / 'osm.json').read_text('utf8'))['elements']
roads=[]
for way in ways:
    tags=way.get('tags',{})
    if 'building' in tags:continue
    points = [uv((q['lon']-lon)*sx,(lat-q['lat'])*sz) for q in way.get('geometry',[])]
    if len(points)<2:continue
    kind=tags.get('highway')
    if kind and tags.get('tunnel')!='yes':
        width={'trunk':7,'primary':6,'secondary':5,'tertiary':4,'residential':3,'service':2,'pedestrian':2}.get(kind)
        if width:roads.append((width,points))
    forest=tags.get('natural') in ['wood','scrub','tree_row'] or tags.get('landuse')=='forest'
    park=tags.get('leisure')=='park' or tags.get('landuse') in ['grass','flowerbed']
    if points[0]==points[-1] and len(points)>3:
        if forest or park: draw.polygon(points,1 if forest else 2)
        elif tags.get('landuse') in ['residential','commercial','industrial']:draw.polygon(points,3)
for width,points in sorted(roads):
    draw.line(points,4,width+2)
    draw.line(points,5,width)
river=Image.new('1',(W,H))
rd=ImageDraw.Draw(river)
for body in water:
    for ring in [body['o'],*body['h']]:
        points=[uv(a,b) for a,b in zip(ring[::2],ring[1::2])]
        if len(points)>2:rd.polygon(points,1 if ring is body['o'] else 0)
sea=np.asarray(river)
dist=distance_transform_edt(~sea)*2.5
cover=np.array(img)
cover[dist<4]=6
cover[sea]=7
# Save a tiny palette of ground multipliers. Bake foliage variation on
# land without adding any shader texture lookups or per-frame updates.
rng=np.random.default_rng(743)
noise=rng.normal(size=(H,W))
# Landuse gaps above town are mostly the Mtatsminda flank. Use height
# and slope to vary scrub, evergreen foliage and exposed weathered rock.
relief=map_coordinates(dem,[np.interp(np.linspace(top,bottom,H),zs,np.arange(h))[:,None].repeat(W,1),
                             np.interp(np.linspace(left,right,W),xs,np.arange(w))[None,:].repeat(H,0)],order=1)
slope=np.hypot(*np.gradient(relief,2.5))
grove=gaussian_filter(noise,13)*15+gaussian_filter(noise,3)*2
flank=(cover==0)&(relief>85)
cover[flank&(grove>.06)]=8
cover[flank&(grove<-.29)]=9
cover[flank&(slope>.54+grove*.09)]=10
weight=gaussian_filter(noise,4)*2+gaussian_filter(noise,1)*.45
shades=np.clip(np.rint(3.5+weight*4),0,7).astype('uint8')
shades[(cover>=4)&(cover<6)]=4
result=Image.fromarray(cover*8+shades)
palette=[]
for c in [(180,164,127),(101,132,87),(143,158,91),(158,146,126),(170,160,148),(120,120,114),(127,126,108),(70,90,80),(102,131,73),(136,153,87),(184,158,132)]:
    for k in range(8):palette.extend([round(t*(.85+.04*k)) for t in c])
result.putpalette(palette)
result.save(out / 'ridge-colours.png',optimize=True)
jj,ii=(z-top)*(H-1)/(bottom-top),(x-left)*(W-1)/(right-left)
data=np.zeros((h,w,4),np.uint8)
data[:,:,:2]=(np.rint(dem*4).astype('<i2')).view(np.uint8).reshape(h,w,2)
data[:,:,2]=map_coordinates(cover,[jj,ii],order=0)
data[:,:,3]=np.clip(map_coordinates(dist,[jj,ii],order=1),0,255)
(out / 'ridge-field.bin').write_bytes(np.array([w,h],dtype='<u4').tobytes()+xs.tobytes()+zs.tobytes()+data.tobytes())
print(w,h,float(dem.min()),float(dem.max()),len(roads))
