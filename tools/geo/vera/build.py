# vera.json (made by prep.py) -> src/world/vera-geo.json, the format of src/world/geo-data.json, in the frame of the Vera Park map:
# metres, +x east, +z south, the bunker's hatch at 24.8 m. World = vera.json + (34, 41). Run: python -X utf8 tools/geo/vera/build.py
import json,math,os,re
here=os.path.dirname(os.path.abspath(__file__));d=json.load(open(here+'/vera.json',encoding='utf8'))
DX,DZ,GRASS=34,41,24.8
T=d['terrain'];n=T['n'];st=T['step'];mn=T['min'];H=T['heights']
def raw(i,j):return H[max(0,min(n-1,j))*n+max(0,min(n-1,i))]
def bil(f,u,v):
    i,j=math.floor(u),math.floor(v);a,b=u-i,v-j
    return (f(i,j)*(1-a)+f(i+1,j)*a)*(1-b)+(f(i,j+1)*(1-a)+f(i+1,j+1)*a)*b
# the survey counts trees and roofs as ground: a soft minimum takes most of them out, a small blur the steps
low=[[sorted(raw(i+a,j+b) for a in(-1,0,1) for b in(-1,0,1))[3] for i in range(n)] for j in range(n)]
g=lambda i,j:low[max(0,min(n-1,j))][max(0,min(n-1,i))]
w=[(a,b,(3-abs(a)*1.0)*(3-abs(b)*1.0)) for a in(-2,-1,0,1,2) for b in(-2,-1,0,1,2)]
sm=[[sum(k*g(i+a,j+b) for a,b,k in w)/sum(k for *_,k in w) for i in range(n)] for j in range(n)]
s=lambda i,j:sm[max(0,min(n-1,j))][max(0,min(n-1,i))]
h=lambda x,z:bil(s,(x-mn)/st,(z-mn)/st)
Y=GRASS-h(2.5-DX,19-DZ);M,N=-400,81
terrain=dict(min=M,step=10,n=N,heights=[round(h(M+i*10-DX,M+j*10-DZ)+Y,2) for j in range(N) for i in range(N)])
P=lambda q:[round(q[0]+DX,1),round(q[1]+DZ,1)]
def ring(L):
    L=[P(q) for q in L];return L[:-1] if len(L)>2 and L[0]==L[-1] else L
def num(v):
    m=re.match(r'[\d.]+',str(v or ''));return float(m.group()) if m else None
roads=[];blds=[];water=[];green=[];trees=[];lines=[];CLS=dict(trunk='trunk',trunk_link='secondary',primary='primary',primary_link='secondary',secondary='secondary',tertiary='secondary',residential='residential',living_street='residential',unclassified='residential',service='service',footway='footway',pedestrian='pedestrian',steps='steps',path='path')
def add(e,near):
    t=e['t']
    if 'p' in e:
        if t.get('natural')=='tree':trees.append(P(e['p']))
        return
    pts=e['pts'];area=e.get('area')
    if t.get('highway') in CLS and not area and t.get('tunnel')!='yes':
        c=CLS[t['highway']];q=[P(p) for p in pts]
        if near:roads.append(dict(cls=c,pts=q,**({'bridge':1} if t.get('bridge') else {}),**({'sett':1} if t.get('surface')=='sett' else {})))
    elif t.get('building') and area and t.get('building') not in('roof','construction') and t.get('amenity')!='shelter':
        r=ring(pts)
        if len(r)>2:
            o=dict(poly=r,floors=int(num(t.get('building:levels')) or 0),cls=('church' if t.get('building') in('church','chapel') or t.get('amenity')=='place_of_worship' else t['building']),h=num(t.get('height')) or 0)
            nm=t.get('name:en') or ''
            for k in('Chess Palace','Blue Monastery','Concert Hall','Basketball Palace'):
                if k in nm:o['name']=k
            blds.append(o)
    elif t.get('natural')=='water' and area and near:water.append(dict(area=True,cls='river',pts=ring(pts)))
    elif near and area and(t.get('natural') in('wood','scrub') or t.get('landuse')=='grass' or t.get('leisure')=='garden'):green.append(ring(pts))
    elif near and t.get('barrier') in('wall','fence','hedge','retaining_wall'):lines.append(dict(k=t['barrier'],pts=[P(p) for p in pts]))
for e in d['near']:add(e,True)
for e in d['skyline']:
    if e['t'].get('building'):add(e,False)
ctr=lambda b:(sum(p[0] for p in b['poly'])/len(b['poly']),sum(p[1] for p in b['poly'])/len(b['poly']))
seen=set();B=[]
for b in blds:
    c=ctr(b);k=(round(c[0]),round(c[1]))
    if k in seen or abs(c[0])>345 or abs(c[1])>345:continue
    seen.add(k);B.append(b)
water.sort(key=lambda w:-len(w['pts']))
# the river only where the map reaches it
def clip(L,R=420):
    for ax in(0,1):
        for sg in(1,-1):
            o=[]
            for i in range(len(L)):
                a,b=L[i-1],L[i];ia,ib=a[ax]*sg<=R,b[ax]*sg<=R
                if ia!=ib:
                    t=(R*sg-a[ax])/(b[ax]-a[ax]);o.append([round(a[k]+(b[k]-a[k])*t,1) for k in(0,1)])
                if ib:o.append(b)
            L=o
    return L
for w in water:w['pts']=clip(w['pts'])
water=[w for w in water if len(w['pts'])>2][:1]
# where the mission needs room: footpaths led round the bar and the hatch (both invented), the service building on the bunker's way out left away
def move(a,b):
    for r in roads:
        for i,p in enumerate(r['pts']):
            if abs(p[0]-a[0])<1.2 and abs(p[1]-a[1])<1.2:r['pts'][i]=list(b)
for a,b in(((-23,26),(-28,26)),((-18,17),(-27,14)),((-16,23),(-22,30)),((-9,22),(-9,30)),((-2,23),(-1,29.5)),((1,24),(8,27.5)),((-6,12),(9.4,12.6)),((-3,18),(11,18))):move(a,b)
B=[b for b in B if math.hypot(ctr(b)[0]-96,ctr(b)[1]-7)>3]
park=next(ring(e['pts']) for e in d['near'] if e['t'].get('leisure')=='park' and 'pts' in e)
roads=[r for r in roads if any(abs(p[0])<360 and abs(p[1])<360 for p in r['pts'])]
out=dict(attribution='© OpenStreetMap contributors, Overture Maps Foundation; terrain: Mapzen/AWS Terrain Tiles',terrain=terrain,roads=roads,buildings=B,water=water,green=[q for q in green if all(abs(p[0])<200 and abs(p[1])<200 for p in q)],trees=trees,lines=lines,park=park)
json.dump(out,open(here+'/../../../src/world/vera-geo.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
if __name__=='__main__':
    print({k:len(v) for k,v in out.items() if isinstance(v,list)},'offset y',round(Y,2))
    f=lambda x,z:h(x-DX,z-DZ)+Y
    print('z\\x '+' '.join('%4d'%x for x in range(-140,141,20)))
    for z in range(-120,201,20):print('%4d'%z,' '.join('%4.0f'%f(x,z) for x in range(-140,141,20)))
    print('river',[round(f(x,z),1) for x,z in((300,0),(340,-100),(250,100))],[ (min(p[0] for p in w['pts']),max(p[0] for p in w['pts']),min(p[1] for p in w['pts']),max(p[1] for p in w['pts'])) for w in water])
