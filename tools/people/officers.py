# python -I tools/people/officers.py <dir from conv.py> <dir of the soldier's jpgs> <out dir> [name ...]  The officers. `officer`: the service tunic, made of a man's jacket (plain wool, shirt and tie, brass
# buttons). The others are heads only: no two source faces are used as they are, each man is one face grafted into another man's hair and ears (all heads share one texture layout;
# bodies.mjs mixes the shapes the same way), then aged, greyed or left unshaven. Writes <name>_a.jpg, _n.jpg, _m.png and adds to sets.json, like civil.py.
import sys,os,json,site;sys.path.append(site.getusersitepackages());import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
src,sol,out,*only=sys.argv[1:];S=1024;yy,xx=np.mgrid[0:S,0:S]/S;rng=np.random.default_rng(11)
lum=lambda c:c@np.array([.3,.59,.11],np.float32);blur=lambda a,s:nd.gaussian_filter(a,(s,s)+(0,)*(a.ndim-2));lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def rd(n):
  for p in(f'{src}/{n}.png',f'{src}/{n}.jpg',f'{sol}/{n}.jpg'):
    if os.path.exists(p):return np.asarray(Image.open(p).convert('RGB').resize((S,S),Image.LANCZOS)).astype(np.float32)/255
  raise SystemExit('missing '+n)
def noise(s):n=nd.gaussian_filter(rng.standard_normal((S,S)),s,mode='wrap');return (n/n.std()).astype(np.float32)
def box(x0,y0,x1,y1):return (xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1)
def save(a,n,q=90,size=None):
  im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8));im=im.resize(size,Image.LANCZOS) if size else im;im.save(f'{out}/{n}',**({'quality':q} if not n.endswith('png') else {'optimize':True}))
meta=json.load(open(f'{out}/sets.json'));put=lambda n,a,nn,m,**k:(save(a,n+'_a.jpg',89),save(nn,n+'_n.jpg',86,(768,768)),save(m,n+'_m.png',size=(512,512)),meta.__setitem__(n,{q:round(float(v),4) for q,v in k.items()}),print(n,meta[n]))
z=np.zeros((S,S),np.float32)
def tunic():
  B,N=rd('m004_body_color'),rd('m004_body_normal');l=lum(B);dark=lum(B)<.33;red=(B[...,0]-B[...,1]>.08)&~(box(0,.835,.245,1)&~dark)&~(box(.755,.835,1,1)&~dark)&~(yy>.88);red=nd.binary_dilation(nd.binary_opening(red),iterations=2)
  hands=(box(0,.84,.245,1)|box(.755,.84,1,1))&~red;legs=box(0,0,.305,.44)|box(.695,0,1,.44);shoe=box(.215,.70,.36,1)&~red|box(.64,.70,.785,1)&~red;cloth=~(red|hands|legs|shoe)
  red|=box(.466,.450,.536,.492)|box(.462,.955,.538,1);cloth&=~red
  # the check goes, the seams, pockets and folds stay
  b=blur(l,7)/np.maximum(blur(l,40),.02);d=nd.gaussian_filter(N[...,0],1.2,order=(0,1))-nd.gaussian_filter(N[...,1],1.2,order=(1,0));w=.40*np.clip(b,.7,1.2)*np.clip(1-d*2.0,.6,1.2)*(1+.045*noise(.8)+.03*noise(2.5));o=np.where(cloth[...,None],w[...,None],B)
  m=red.astype(np.float32);f=blur(l,2)/np.maximum(blur(l*m,30)/np.maximum(blur(m,30),1e-3),.02);sa=np.clip(blur(m,1.1)*2-1,0,1)[...,None];o=np.where(cloth[...,None]|red[...,None],w[...,None],o);o=o*(1-sa)+sa*np.clip(.78*np.clip(f,.6,1.12),0,1)[...,None]*np.array([.98,.95,.86])
  o=np.where(legs[...,None],np.clip(.36*np.clip(blur(l,1)/np.median(l[legs]),.5,1.6),0,1)[...,None],o)
  # tie
  x=np.abs(xx-.5015);t=(red&box(.44,.45,.56,.65)&(((yy<.512)&(x<.0175-.22*np.maximum(yy-.487,0)))|((yy>=.512)&(x<.0115+.045*(yy-.512))))&(yy>.474));t=blur(t.astype(np.float32),.8);o=o*(1-.35*np.clip(blur(np.roll(t,3,0),4)-t,0,1))[...,None];o=o*(1-t[...,None])+np.array([.17,.185,.15])*(.9+.12*np.sin((xx+yy)*900))[...,None]*t[...,None]
  for bx,by in((513,660.5),(509,713),(511.5,766),(516,819.5)):
    r=np.hypot(xx*S-bx,yy*S-by);k=np.clip(6.6-r,0,1);s=.75+.35*np.clip((by-yy*S+bx-xx*S)/9,-1,1);o=o*(1-.5*np.clip(1-np.abs(r-7.5)/2.5,0,1))[...,None];o=o*(1-k[...,None])+(np.array([.74,.58,.28])*s[...,None])*k[...,None]
  g=np.median(B[hands&(l>.3)],0);o=np.where(hands[...,None],o*np.clip(np.array([.80,.605,.50])/g,.6,1.3),o)
  L=lum(lin(o));put('officer',o,N,np.stack([blur(cloth.astype(np.float32),1)*(1-sa[...,0]),blur(legs.astype(np.float32),1),z],2),top=L[cloth&box(.35,.5,.65,.85)].mean(),legs=L[legs&(l>.03)].mean())
def lines(v,k=1):
  im=Image.new('L',(S*2,S*2),0);d=ImageDraw.Draw(im);h=np.zeros((S*2,S*2),np.float32)
  for p,w,a in v:
    im=Image.new('L',(S*2,S*2),0);ImageDraw.Draw(im).line([(int(x*S*2),int(y*S*2)) for x,y in p],fill=255,width=w,joint='curve');h=np.maximum(h,nd.gaussian_filter(np.asarray(im).astype(np.float32)/255,w*.8)*a)
  return np.asarray(Image.fromarray((h*255).astype(np.uint8)).resize((S,S),Image.LANCZOS)).astype(np.float32)/255*k
def age(k):
  L=[]
  for i,y in enumerate((.180,.200,.220)):L.append(([(.42,y+.005),(.46,y-.002),(.5,y+.002),(.54,y-.002),(.58,y+.005)],6,.5))
  for s in(-1,1):
    f=lambda x,y:(.5+s*x,y);L+=[([f(.012,.238),f(.014,.262)],6,.7),([f(.050,.345),f(.062,.368),f(.070,.395)],10,.7),([f(.040,.303),f(.066,.317),f(.092,.306)],9,.8),([f(.046,.318),f(.066,.331),f(.086,.322)],8,.5),([f(.108,.270),f(.132,.260)],5,.5),([f(.109,.281),f(.138,.284)],5,.5)]
  return lines(L,k)
P={ # base: hair, ears, skull. face: whose features, how much. old, grey (hair), stub(ble), pouch(es under the eyes), red (cheeks and nose), skin tone
 'belsky':dict(base='m012',face='sm002',k=.75,old=.7,pouch=.5,tone=(.80,.62,.52)),
 'lyutov':dict(base='m004',face='sm022',k=.8,old=.7,red=.5,tone=(.80,.57,.47)),
 'vetrov':dict(base='sm022',face='m011',k=.6,old=.15,stub=.65,pouch=1.25,tone=(.80,.65,.56)),
 'ostrovoy':dict(base='m012',face='m004',k=.7,old=.3,red=.25,tone=(.83,.63,.53)),
 'sedov':dict(base='sm022',face='m012',k=.8,old=.45,stub=.25,tone=(.76,.57,.45)),
 'lieutenant':dict(base='sm022',face='sm002',k=.7,old=.0,tone=(.79,.60,.49)),
 'vazha':dict(base='m004',face='m106',k=.7,old=.9,red=.2,tone=(.80,.61,.50)), # not an officer: the lift mechanic
 'kruchin':dict(base='sm022',face='m106',k=.6,old=.35,stub=.75,red=.35,tone=(.77,.54,.44),cap=1)}
FACE=1-sm(.75,1.05,np.sqrt(((xx-.5)/.185)**2+((yy-.335)/.175)**2))
def head(n,base,face,k,old=0,stub=0,pouch=0,red=0,tone=None,cap=0):
  H,D=rd(base+'_head_color'+('_acu' if base=='sm022' and not os.path.exists(f'{src}/sm022_head_color.jpg') else '')),rd(face+'_head_color');HN,DN=rd(base+'_head_normal'),rd(face+'_head_normal');sk=box(.36,.33,.45,.36)|box(.55,.33,.64,.36)|box(.45,.18,.55,.21)
  if face=='m106':w=sm(.33,.385,yy)[...,None];D=D*(1-w)+w*H*(np.median(D[sk],0)/np.median(H[sk],0)) # not his beard
  if face=='sm002':D=np.clip(D,.004,1)**.62 # a dark skin: its drawing is kept, its tone comes from the base
  eye=box(0,.59,.165,1)|box(0,.76,.36,1);fm=(FACE*k*(1-eye))[...,None];s=26;hb,db=blur(np.log(H+.02),s),blur(np.log(D+.02),s)
  lo=hb;G=np.exp(lo+(np.log(D+.02)-db))-.02;G=np.where(np.isfinite(G),G,H);o=H*(1-fm)+np.clip(G,0,1)*fm
  skin=((o[...,0]-o[...,2]>.09)&(lum(o)>.25)).astype(np.float32)*(yy<.72)*(~eye);skin=blur(skin,3);t=np.array(tone)/np.median(o[sk],0);o=o*(1+(t-1)*skin[...,None]*np.clip(1,0,1))
  l=lum(H);hs=box(.06,.10,.20,.30)|box(.80,.10,.94,.30);ml,mh=np.median(l[sk]),np.median(l[hs]);d=(blur(l,2.5)<(ml*.55+mh*.45) if base!='m004' else blur(H[...,0]-H[...,2],4)<.17)&(yy<.52)&((((xx-.5)/.165)**2+((yy-.33)/.17)**2)>1)&~box(.19,.29,.31,.45)&~box(.69,.29,.81,.45);d=nd.binary_opening(nd.binary_closing(d,iterations=3),iterations=3);hm=blur(d.astype(np.float32),2.5)
  brow=(blur(lum(o),1)<np.median(lum(o)[sk])*.78)&(box(.375,.225,.468,.268)|box(.532,.225,.625,.268));hm=np.maximum(hm,blur(brow.astype(np.float32),1.4)*.6)
  N=HN*(1-fm)+DN*fm
  if old:
    h=age(old)*(1-hm);o=o*(1-.24*h[...,None]*np.array([.8,1,1.05]));N[...,0]+=nd.sobel(h,1)*.35;N[...,1]-=nd.sobel(h,0)*.35
  for s0 in(-1,1):
    if pouch:p=np.exp(-((xx-.5-s0*.066)/.028)**2-((yy-.310)/.011)**2)*pouch;o=o*(1-p[...,None]*np.array([.17,.26,.20]))
    if red:p=np.exp(-((xx-.5-s0*.10)/.045)**2-((yy-.355)/.035)**2)*red;o=o*(1-p[...,None]*np.array([.02,.20,.18]))
  if red:p=np.exp(-((xx-.5)/.02)**2-((yy-.345)/.018)**2)*red;o=o*(1-p[...,None]*np.array([.0,.2,.18]))
  if stub:
    s1=np.abs(xx-.5);top=np.where(s1<.07,.372,.372+.0*s1)-.6*np.maximum(0,s1-.12);m=sm(top-.012,top+.045,yy)*(1-sm(.47,.55,yy))*(1-sm(.15,.24,s1))*(1-np.exp(-((xx-.5)/.05)**4-((yy-.409)/.016)**4))*(1-hm*(yy<.3));o=o*(1-(m*stub*(.33+.07*noise(.8)))[...,None]*np.array([1.05,.92,.80]))
  if base=='sm022':cloth=box(0,.455,.2,.60)|box(.76,.54,1,.64)|box(.17,.60,1,1)|box(.105,.60,.18,.77)|box(.18,.76,.36,1);cloth&=~nd.binary_opening(blur(H[...,0]-H[...,2],2)>.13,iterations=3);cloth&=~(np.hypot((xx-.267)/.09,(yy-.93)/.10)<1)
  if cap: # field cap: the printed squares go, plain olive cloth with its seams stays
    c=cloth;q=blur(lum(H),6);q=q/np.median(q[c]);dn=nd.gaussian_filter(HN[...,0],1.2,order=(0,1))-nd.gaussian_filter(HN[...,1],1.2,order=(1,0));o=np.where(c[...,None],np.array([.265,.285,.205])*(np.clip(q,.6,1.25)*np.clip(1-dn*2.5,.6,1.25)*(1+.05*noise(.8)))[...,None],o)
  if not cap and base=='sm022':o=np.where(cloth[...,None],.3,o)
  put(n,o,N,np.stack([z,z,hm*(~eye)],2),hair=lum(lin(o))[(d)&box(0,.05,1,.4)].mean())
for n in only or ['officer',*P]:tunic() if n=='officer' else head(n,**P[n])
json.dump(meta,open(f'{out}/sets.json','w'),indent=0,sort_keys=True)
