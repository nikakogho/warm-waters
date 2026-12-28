"""Park terrain and paths. Run fetch.py once, then python build.py.
The game uses signed metres east and south from the OSM tower footprint.
"""
from pathlib import Path
import math, json
from PIL import Image
from shapely.geometry import Polygon, LineString, box
import requests
root=Path(__file__).resolve().parent
source=json.loads((root/'osm.json').read_bytes())['elements']
def centre(tag,key):
 b=next(e['bounds'] for e in source if e.get('tags',{}).get(tag)==key)
 return ((b['minlat']+b['maxlat'])/2,(b['minlon']+b['maxlon'])/2)
lat,lon=centre('man_made','communications_tower')
def xy(a,b):return round((b-lon)*83100,1),round((lat-a)*111070,1)
wheel=xy(*centre('attraction','big_wheel'))
tiles={}
def elevation(x,z):
 X=int((lon+x/83100+180)/360*2**23)
 Y=int((1-math.asinh(math.tan(math.radians(lat-z/111070)))/math.pi)*2**22)
 a,b=X//256,Y//256
 if (a,b) not in tiles:
  f=root/f'15-{a}-{b}.png'
  if not f.exists():
   r=requests.get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/15/{a}/{b}.png',timeout=35)
   r.raise_for_status();f.write_bytes(r.content)
  tiles[a,b]=Image.open(f).convert('RGB')
 r,g,b=tiles[a,b].getpixel((X%256,Y%256))
 return r*256+g+b/256-32768
base=elevation(-180,25)
# Smooth the tower spike in the DEM and grade the service yard.
def height(x,z):
 h=round(sum(elevation(x+i,z+j) for i in (-10,0,10) for j in (-10,0,10))/9-base,2)
 f=max(0,min(1,(math.hypot(x-5,z-10)-52)/32))
 return round(h*f,2)
bounds=box(-500,-400,400,400)
paths=[];houses=[]
for e in source:
 pts=[xy(p['lat'],p['lon']) for p in e.get('geometry',[]) if p]
 t=e.get('tags',{})
 if len(pts)<2:continue
 if 'highway' in t and t.get('tunnel')!='yes':
  line=LineString(pts).intersection(bounds)
  if not line.is_empty and line.geom_type=='LineString':paths.append(dict(cls=t['highway'],pts=list(line.coords)))
 if t.get('building') and len(pts)>3 and pts[0]==pts[-1]:
  poly=Polygon(pts).buffer(0)
  if not bounds.contains(poly) or poly.area<20 or poly.geom_type!='Polygon':continue
  if poly.intersects(box(-352,-9,44,65)) or poly.intersects(box(22,44,82,122)):continue
  houses.append(dict(cls='commercial',poly=pts[:-1],floors=2 if poly.area>280 else 1,h=0,name=t.get('name:en',''),osm=e['id']))
terrain=dict(min=-500,n=101,step=10,heights=[height(x,z) for z in range(-500,501,10) for x in range(-500,501,10)])
# The city renderer expects a water polygon, even in this dry park. Keep it outside the tile.
water=[dict(cls='river',area=True,pts=[[590,620],[600,620],[600,650],[590,650]])]
geo=dict(attribution='© OpenStreetMap contributors (ODbL), terrain Mapzen/AWS Terrain Tiles',origin=[lat,lon],baseElevation=base,buildings=houses,roads=paths,water=water,trees=[],green=[],terrain=terrain)
print(lat,lon,base,wheel,height(*wheel),len(houses),len(paths))
print([[x,height(x,24),height(x,80)] for x in range(-350,91,20)])
(root/'../../../src/world/mast-geo.json').write_text(json.dumps(geo,ensure_ascii=False,separators=(',',':')),encoding='utf8')
