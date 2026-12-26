# osm.json + skyline.json + dem/ -> vera.json: metres, +x east, +z south, origin 41.70840 N 44.78825 E (middle of the box). Heights relative to the origin.
import json,math,os,numpy as np
from PIL import Image
LA0,LO0=41.70840,44.78825;MX=111320*math.cos(math.radians(LA0));MZ=111070
xy=lambda p:[round((p['lon']-LO0)*MX,1),round(-(p['lat']-LA0)*MZ,1)]
KEEP=('building','building:part','building:levels','building:material','building:colour','roof:shape','roof:material','height','name','name:en','highway','surface','width','step_count','incline','handrail','barrier','man_made','natural','leisure','amenity','historic','tourism','waterway','landuse','landcover','tunnel','bridge','layer','level','lanes','religion','description','shop','power','leaf_type','species','substance','utility','ventilation')
def conv(f,R,far=False):
    out=[]
    for e in json.load(open(f,encoding='utf8'))['elements']:
        t={k:v for k,v in (e.get('tags') or {}).items() if k in KEEP}
        if not t or not any(k in t for k in('building','building:part','highway','barrier','man_made','natural','leisure','amenity','historic','tourism','waterway','landuse','power','shop')):continue
        near=lambda P:any(abs(x)<R and abs(z)<R for x,z in P)
        if e['type']=='node':
            p=xy(e)
            if near([p]):out.append(dict(t=t,p=p))
        elif e['type']=='way' and e.get('geometry'):
            P=[xy(q) for q in e['geometry'] if q]
            if near(P):out.append(dict(t=t,pts=P,area=P[0]==P[-1]))
        elif e['type']=='relation':
            for m in e.get('members',[]):
                if m.get('geometry'):
                    P=[xy(q) for q in m['geometry'] if q]
                    if near(P):out.append(dict(t=t,pts=P,role=m.get('role'),area=P[0]==P[-1]))
    return out
def dem(z):
    T={};n=2**z
    def tl(x,y):
        if (x,y) not in T:
            f=f'dem/{z}-{x}-{y}.png';T[x,y]=None
            if os.path.exists(f):a=np.asarray(Image.open(f).convert('RGB')).astype(float);T[x,y]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
        return T[x,y]
    def h(x,zz):
        lo,la=LO0+x/MX,LA0-zz/MZ;u=(lo+180)/360*n*256-.5;v=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n*256-.5;i,j=int(u),int(v);a,b=u-i,v-j
        g=lambda i,j:tl(i//256,j//256)[j%256,i%256]
        return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b
    return h
h=dem(15);base=h(0,0);R=440;S=10;N=2*R//S+1;hf=dem(13);RF=1500;SF=50;NF=2*RF//SF+1
o=dict(attribution='© OpenStreetMap contributors; terrain: Mapzen/AWS Terrain Tiles',origin=[LA0,LO0],baseElevation=round(base,1),
 terrain=dict(min=-R,step=S,n=N,heights=[round(h(-R+i*S,-R+j*S)-base,1) for j in range(N) for i in range(N)]),
 far=dict(min=-RF,step=SF,n=NF,heights=[round(hf(-RF+i*SF,-RF+j*SF)-base,1) for j in range(NF) for i in range(NF)]),
 near=conv('osm.json',420),skyline=conv('skyline.json',1500,True))
json.dump(o,open('vera.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize('vera.json'),len(o['near']),len(o['skyline']),'base',o['baseElevation'],'near heights',min(o['terrain']['heights']),max(o['terrain']['heights']))
