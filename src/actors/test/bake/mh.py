# Loads the CC0 MakeHuman base mesh + morph targets (github.com/makehumancommunity/makehuman, makehuman/data, CC0 assets) and builds bodies.
import numpy as np,os,sys,json,glob,functools
D=os.environ.get('MH','')
V=[];UV=[];F=[];FT=[];G={};cur=None
for l in open(D+'/3dobjs/base.obj'):
    p=l.split()
    if not p:continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':UV.append([float(x) for x in p[1:3]])
    elif p[0]=='g':cur=p[1];G.setdefault(cur,[])
    elif p[0]=='f':
        q=[a.split('/') for a in p[1:]];G[cur].append(len(F));F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 for a in q])
V=np.array(V);UV=np.array(UV);F=np.array([f if len(f)==4 else f+[f[2]] for f in F]);FT=np.array([f if len(f)==4 else f+[f[2]] for f in FT]);G={k:np.array(v) for k,v in G.items()}
def gv(g):return np.unique(F[G[g]])
@functools.lru_cache(None)
def target(n):
    a=np.array([[float(x) for x in l.split()] for l in open(D+'/targets/'+n+'.target') if l.strip() and l[0]!='#']);return (a[:,0].astype(int),a[:,1:]) if len(a) else (np.zeros(0,int),np.zeros((0,3)))
def add(v,n,w):
    if abs(w)<1e-5:return
    i,d=target(n);v[i]+=d*w
def lerp3(x,a,b,c): # x 0..1 -> weights of (min,avg,max)
    return {a:max(0,1-2*x),b:1-abs(2*x-1),c:max(0,2*x-1)}
def person(male=1.,age=.5,muscle=.5,weight=.5,race='caucasian',det={},height=None):
    """age: .5 young(25) 1 old(90); det {target:weight}"""
    v=V.copy();ages={'young':1-max(0,2*age-1),'old':max(0,2*age-1)}
    for g,gw in(('male',male),('female',1-male)):
        for a,aw in ages.items():
            add(v,f'macrodetails/{race}-{g}-{a}',gw*aw)
            for m,mw in lerp3(muscle,'minmuscle','averagemuscle','maxmuscle').items():
                for w,ww in lerp3(weight,'minweight','averageweight','maxweight').items():
                    c=gw*aw*mw*ww
                    if c>1e-4:add(v,f'macrodetails/universal-{g}-{a}-{m}-{w}',c)
    for n,w in det.items():
        if n.startswith('!'):add(v,n[1:],w)
        else:
            for s in(['l-','r-'] if '@' in n else ['']):add(v,n.replace('@',s),w)
    return v
def joint(v,n):return v[gv('joint-'+n)].mean(0)
