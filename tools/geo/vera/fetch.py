# Vera Park, Tbilisi: raw map data. python fetch.py  -> osm.json (OpenStreetMap, ODbL, via Overpass), skyline.json (large buildings, water, main roads around), dem/*.png (Terrarium height tiles)
import json,math,os,time,urllib.parse,urllib.request
BOX=(41.7060,44.7845,41.7110,44.7920);FAR=(41.690,44.770,41.725,44.815);UA={'User-Agent':'game-map-fetch/1.0'}
def get(u,data=None):
    for k in range(4):
        try:return urllib.request.urlopen(urllib.request.Request(u,data=data,headers=UA),timeout=180).read()
        except Exception as e:print('retry',u[:60],e);time.sleep(8*(k+1))
    raise SystemExit('failed '+u[:80])
def osm(q,f):
    b=get('https://overpass-api.de/api/interpreter',urllib.parse.urlencode({'data':q}).encode());open(f,'wb').write(b);d=json.loads(b);print(f,len(b),'bytes',len(d['elements']),'elements',d.get('remark',''))
b=','.join(map(str,BOX));F=','.join(map(str,FAR))
osm(f'[out:json][timeout:120];(nwr({b}););out geom;','osm.json')
osm(f'[out:json][timeout:180];(way[building]["building:levels"]({F});way[building~"apartments|hotel|church|cathedral|university|office|public"]({F});relation[building]({F});way[highway~"motorway|trunk|primary|secondary"]({F});way[waterway=river]({F});nwr[natural=water]({F});nwr[landuse=forest]({F});nwr[natural=wood]({F}););out geom;','skyline.json')
os.makedirs('dem',exist_ok=True)
def tile(la,lo,z):n=2**z;return int((lo+180)/360*n),int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
tot=0
for z,(s,w,n,e) in((15,(BOX[0]-.004,BOX[1]-.005,BOX[2]+.004,BOX[3]+.005)),(13,FAR)):
    x0,y0=tile(n,w,z);x1,y1=tile(s,e,z)
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):c=get(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png');open(f'dem/{z}-{x}-{y}.png','wb').write(c);tot+=len(c)
print('height tiles',len(os.listdir('dem')),tot,'bytes')
