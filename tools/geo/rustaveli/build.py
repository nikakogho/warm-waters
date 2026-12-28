"""Build Rustaveli from the OSM ways fetched by fetch.py and adjacent Vera's AWS Terrarium tiles.
Use python fetch.py, then python build.py from this folder. Raw inputs stay out of Git.
"""
import json, math
from pathlib import Path
from PIL import Image
from shapely.geometry import Polygon, box, LineString, Point
import requests

LA,LO=41.70315,44.79155
def point(p):
    return round((p['lon']-LO)*83100,1),round((LA-p['lat'])*111070,1)
def read(f):return json.load(open(f,encoding='utf8'))['elements']
bounds=box(-392,-392,392,392)
road=LineString([(-98,-84),(-85,-55),(-72,-41),(-34,-14),(19,20),(42,30),(60,34),(120,41),(146,58)])
station=box(-165,-125,-132,-100)
roads=[];trees=[];houses=[];water=[]
def parse(e,far=False):
    t=e.get('tags',{})
    if 'lat' in e:
        if t.get('natural')=='tree':trees.append(point(e))
        return
    if not e.get('geometry'):return
    p=[point(k) for k in e['geometry'] if k]
    if len(p)<2:return
    if 'highway' in t and t.get('tunnel')!='yes' and 'area' not in t:
        line=LineString(p).intersection(bounds)
        if line.geom_type=='LineString' and not line.is_empty:
            roads.append(dict(cls=t['highway'],pts=list(line.coords)))
    if len(p)<4 or p[0]!=p[-1]:return
    sh=Polygon(p).buffer(0).intersection(bounds)
    if t.get('natural')=='water' and sh.geom_type=='Polygon' and sh.area>500:
        water.append(dict(cls='river',area=True,pts=list(sh.exterior.coords)[:-1]))
    if not t.get('building') or t['building'] in ('roof','construction','shed','garages') or t.get('amenity')=='shelter':return
    if sh.is_empty or sh.area<15 or not sh.is_valid or sh.geom_type!='Polygon':return
    if far and any(sh.intersection(b[0]).area>10 for b in houses):return
    sh=sh.difference(station).difference(road.buffer(9.2)).simplify(.3)
    if sh.geom_type=='MultiPolygon':sh=max(sh.geoms,key=lambda g:g.area)
    if sh.is_empty or sh.geom_type!='Polygon' or sh.area<15:return
    levels=t.get('building:levels','')
    levels=int(levels) if levels.isnumeric() else 4 if sh.area>800 else 2
    houses.append((sh,dict(cls=t['building'],poly=[[round(x,2),round(z,2)] for x,z in list(sh.exterior.coords)[:-1]],floors=levels,h=0,name=t.get('name:en',''),osm=e['id'])))
for e in read('osm.json'):parse(e)
for e in read('../vera/skyline.json'):
    if e.get('tags',{}).get('highway'):continue
    parse(e,True)
water.sort(key=lambda x:-Polygon(x['pts']).area)
if not water:water=[dict(cls='river',area=True,pts=[[320,-410],[340,-410],[420,-210],[420,-170]])]
tiles={}
def height(x,z):
    la=LA-z/111070;lo=LO+x/83100;n=2**15*256
    X=int((lo+180)/360*n);Y=int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
    a,b=X//256,Y//256
    if (a,b) not in tiles:
        f=Path(f'../vera/dem/15-{a}-{b}.png')
        if not f.exists():
            f=Path(f'15-{a}-{b}.png')
            if not f.exists():
                r=requests.get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/15/{a}/{b}.png',timeout=30)
                r.raise_for_status();f.write_bytes(r.content)
        tiles[a,b]=Image.open(f).convert('RGB')
    r,g,b=tiles[a,b].getpixel((X%256,Y%256))
    return r*256+g+b/256-32768
def smooth(x,z):
    # Smooth urban rooftops in the DEM, gently grade the avenue and vehicle turning circles.
    h=sorted(height(x+i,z+j) for i in range(-30,31,10) for j in range(-30,31,10))[14]
    d=min(1,max(0,(road.distance(Point(x,z))-15)/60))
    return round((h-base)*d+(1-d)*(-x*.03+z*.018),2)
base=height(0,0)
terrain=dict(min=-400,step=10,n=81,heights=[smooth(x,z) for z in range(-400,401,10) for x in range(-400,401,10)])
geo=dict(attribution='© OpenStreetMap contributors (ODbL), terrain Mapzen/AWS Terrain Tiles',origin=[LA,LO],elevation=base,buildings=[b for shape,b in houses],roads=roads,trees=trees,green=[],water=water[:1],terrain=terrain)
print(base,len(houses),len(roads),len(trees),water[0]['pts'][:3])
json.dump(geo,open('../../../src/world/rustaveli-geo.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
