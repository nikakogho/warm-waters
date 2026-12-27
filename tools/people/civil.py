# python tools/people/civil.py <body> <dir with converted jpgs> <out dir>. Textures of the townspeople: cloth and hair are stored as neutral light and shade
# and coloured in the game (people.js, `tint` in a recipe), so one set of pictures dresses many people. Atlas halves/quarters must match bodies.mjs.
# Writes <body>_a.jpg colour, _n.jpg normal, _r.jpg roughness, _m.png tint mask (R upper garment, G trousers or skirt, B hair and brows).
import sys,os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
name,src,out=sys.argv[1:];S=1024;rng=np.random.default_rng(7);yy,xx=np.mgrid[0:S,0:S]/S
rd=lambda n,s=(S,S):np.asarray(Image.open(f'{src}/{n}.jpg').convert('RGB').resize(s,Image.LANCZOS)).astype(np.float32)/255
lum=lambda c:c@np.array([.3,.59,.11],np.float32)
blur=lambda a,s:nd.gaussian_filter(a,(s,s)+(0,)*(a.ndim-2))
def noise(s):n=nd.gaussian_filter(rng.standard_normal((S,S)),s,mode='wrap');return (n/n.std()).astype(np.float32)
def boxes(L):
  m=np.zeros((S,S),bool)
  for x0,y0,x1,y1 in L:m[int(y0*S):int(np.ceil(y1*S)),int(x0*S):int(np.ceil(x1*S))]=True
  return m
soft=lambda m,s=2:nd.gaussian_filter(m.astype(np.float32),s)
CLOTH=.66 # mean of neutral cloth in the picture; people.js divides it out again
def folds(n,l,m,s,crease=2.2):
  # shape only: broad shadow of the source inside the mask, creases from its normal map. Works for printed cloth too
  f=m.astype(np.float32);b=nd.gaussian_filter(l*f,s)/np.maximum(nd.gaussian_filter(f,s),1e-3);b/=np.median(b[m]);d=nd.gaussian_filter(n[...,0],1.2,order=(0,1))-nd.gaussian_filter(n[...,1],1.2,order=(1,0));return np.clip(b,.55,1.3)*np.clip(1-d*crease,.62,1.25)
def neutral(c,m):
  # real cloth that only has to lose its colour
  l=lum(c);return np.clip(l/max(np.median(l[m]),.03),.25,1.6)*CLOTH
def weave(k):return 1+k*(noise(.8)*.5+noise(2.5)*.3+noise(28)*.6)
def flat(n,m,s=10):
  # take pockets, tapes and patches out of a normal map
  w=soft(m,3)[...,None];return n*(1-w)+(blur(n,s)*.5+np.array([.5,.5,1])*.5)*w
def tone(c,m,rgb,sat=1):
  l=lum(c);k=(l/np.median(l[m]))[...,None];return np.clip(k*np.array(rgb,np.float32),0,1)
def wrinkles(strength):
  # lines of an old face in the shared head layout: depth map -> normal and shade
  im=Image.new('L',(S*2,S*2),0);d=ImageDraw.Draw(im);L=[]
  for i,y in enumerate((.172,.192,.212,.232)):L.append(([(.40+.012*(i%2),y+.006),(.45,y-.003),(.5,y+.002),(.55,y-.003),(.60-.012*(i%2),y+.006)],5,.8))
  for s in(-1,1):
    f=lambda x,y:(.5+s*x,y)
    L+=[([f(.012,.232),f(.014,.262)],5,.9),([f(.054,.348),f(.066,.372),f(.074,.402),f(.074,.42)],9,.8),([f(.060,.418),f(.066,.445),f(.063,.468)],6,.4)] # frown, fold from the nose, corner of the mouth
    for a in((.108,.268,.135,.258),(.110,.279,.142,.280),(.108,.290,.136,.302)):L.append(([f(a[0],a[1]),f(a[2],a[3])],4,.75))
    L+=[([f(.040,.305),f(.066,.318),f(.092,.308)],6,.8),([f(.046,.318),f(.066,.330),f(.086,.322)],5,.5),([f(.05,.53),f(.09,.545),f(.13,.53)],6,.5),([f(.03,.56),f(.09,.58),f(.16,.565)],6,.5)]
  for p,w,v in L:
    t=Image.new('L',im.size,0);ImageDraw.Draw(t).line([(int(x*S*2),int(y*S*2)) for x,y in p],fill=int(255*v),width=w,joint='curve');im=Image.fromarray(np.maximum(np.asarray(im),np.asarray(t.filter(ImageFilter.GaussianBlur(w*.6)))))
  h=np.asarray(im.resize((S,S),Image.LANCZOS)).astype(np.float32)/255;h=(nd.gaussian_filter(h,.8)+.5*nd.gaussian_filter(h,3))*strength
  return h,nd.sobel(h,1)*.5,nd.sobel(h,0)*.5
def head(H,N,R,old):
  warm=nd.gaussian_filter(H[...,0]-H[...,2],2);hair=(lum(blur(H,1.5))<.42)&(warm<.20)&boxes([(0,0,1,.44)])&~boxes([(.385,.20,.615,1),(.225,.335,.29,1),(.71,.335,.775,1)]);hair=nd.binary_opening(nd.binary_closing(hair,iterations=5),iterations=3);lab,k=nd.label(hair);hair=np.isin(lab,1+np.flatnonzero(nd.sum(hair,lab,range(1,k+1))>8000))
  brow=(lum(H)<.40)&boxes([(.38,.225,.62,.268)]);brow&=~boxes([(.475,.2,.525,.3)]);hm=np.clip(soft(hair,3)+soft(brow,2)*.9,0,1);c=H.copy()
  if old:
    h,dx,dy=wrinkles(1);skin=boxes([(0,0,1,.68)])&~hair;spots=np.clip(noise(5)-1.5,0,1)*soft(skin,4);c=c*(1-.20*h[...,None]*np.array([.8,1,1.05]))*(1-.16*spots[...,None]*np.array([.5,1,1.3]));l=lum(c)[...,None];c=c*.88+l*.12*np.array([1.02,.99,.97])
    N=N.copy();N[...,0]+=dx*.75;N[...,1]-=dy*.75
  n=np.clip((lum(H)/max(np.median(lum(H)[hair]),.02)),.25,2.6)**.8*.46;w=hm[...,None]
  # colour at the hairline is chosen so that, once tinted with a dark hair colour, it blends into the skin without a pale rim
  tt=.30;c=(((1-w)*c**2.2+w*tt*n[...,None]**2.2)/(1-w+w*tt))**(1/2.2)
  return c,np.clip(N,0,1),R,hm
def pack(tl,tr,bl,br,ch=3):
  A=np.zeros((2*S,2*S,ch),np.float32);A[:S,:S]=tl;A[:S,S:]=tr;A[S:,:S]=bl;A[S:,S:]=br;return A
def save(a,n,q=90,size=None):
  im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8));im=im.resize(size,Image.LANCZOS) if size else im;im.save(f'{out}/{n}',**({'quality':q} if n.endswith('jpg') else {'optimize':True}))
rough=lambda s,b,k:np.clip(b-s*k,.3,1)
def man():
  B,BN,BS=rd('sm022_body_color_acu'),rd('sm022_body_normal'),lum(rd('sm022_body_specular'));l=lum(B)
  legs=boxes([(0,0,.31,.455),(.69,0,1,.455)]);boots=boxes([(.24,.70,.32,.86),(.68,.70,.76,.86),(.235,.84,.42,1),(.58,.84,.765,1),(.213,.94,.3,1),(.7,.94,.787,1)]);hands=boxes([(0,.838,.235,.94),(0,.94,.213,1),(.765,.838,1,.94),(.787,.94,1,1)])
  boots&=(nd.gaussian_filter(B[...,0]-B[...,2],3)>.06)&~hands;top=~(legs|boots|hands)
  badge=boxes([(.13,.50,.21,.62),(.79,.50,.88,.62),(.39,.535,.46,.57),(.53,.535,.605,.57),(.485,.585,.52,.62)]);chest=boxes([(.40,.56,.475,.66),(.53,.56,.60,.66)]);cargo=boxes([(.09,.08,.21,.38),(.79,.08,.91,.38)])
  # jacket: a plain work jacket and trousers. The bright patches and tapes of the source go, seams and creases stay
  lf=l.copy();lf[badge]=np.median(l[top]);N=flat(BN,badge,8);f=folds(N,lf,top,11)*weave(.045);t=folds(N,l,legs,11)*weave(.05)
  c=np.where(top,f,t)*CLOTH;c=np.repeat(c[...,None],3,2);skin=B.copy();leather=tone(B,boots,(.20,.135,.095));c=np.where(boots[...,None],leather,c);c=np.where(hands[...,None],skin,c)
  R=np.where(boots,rough(BS,.72,.4),np.where(hands,rough(BS,.62,.4),.93));m=np.zeros((S,S,3),np.float32);m[...,0]=top;m[...,1]=legs
  # shirt: thinner cloth, no pockets, forearms bare, trousers without side pockets, black shoes
  N2=flat(flat(N,chest,7),cargo,9);arm=boxes([(0,.690,.30,.86),(.70,.690,1,.86)])&~boots&~hands;f2=folds(N2,lf*0+blur(lf,6),top&~arm,14,2.8)*weave(.02);t2=folds(N2,blur(l,6),legs,14)*weave(.035)
  sk=np.array([.80,.56,.43]);hs=B[int(.875*S):int(.90*S),int(.09*S):int(.18*S)].reshape(-1,3).mean(0);fore=hs*(1+.05*noise(9)+.035*noise(2))[...,None]*(1-.10*np.clip(noise(1.1)-1.2,0,1))[...,None]
  c2=np.repeat((np.where(top,f2,t2)*CLOTH)[...,None],3,2);c2=np.where(boots[...,None],tone(B,boots,(.105,.085,.075)),c2);c2=np.where(hands[...,None],skin,c2);w=soft(arm,3)[...,None];c2=c2*(1-w)+fore*w
  wr=soft(boxes([(0,.80,.235,.885),(.765,.80,1,.885)])&~boots,9)[...,None];dark=boxes([(0,.80,.235,.90),(.765,.80,1,.90)])&(lum(B)<.55);c2=np.where((soft(dark,3)*(1-boots))[...,None]>.3,fore,c2);c=np.where((soft(dark&hands,3))[...,None]>.4,fore*.8,c)
  N2=N2*(1-w)+(np.array([.5,.5,1]))*w;R2=np.where(arm,.62,np.where(boots,rough(BS,.55,.4),R));m2=m.copy();m2[...,0]=(top&~arm);m2=np.clip(blur(m2,1),0,1)
  H,HN,HS=rd('sm022_head_color_acu'),rd('sm022_head_normal'),lum(rd('sm022_head_specular'));hy,ny,ry,my=head(H,HN,rough(HS,.68,.5),0);ho,no,ro,mo=head(H,HN,rough(HS,.72,.5),1)
  e=np.zeros((S,S,3),np.float32);h1=e.copy();h1[...,2]=my;h2=e.copy();h2[...,2]=mo
  save(pack(c,hy,c2,ho),'man_a.jpg');save(pack(N,ny,N2,no),'man_n.jpg',90);g=pack(R[...,None],ry[...,None],R2[...,None],ro[...,None],1);save(np.concatenate([np.ones_like(g),g,np.zeros_like(g)],2),'man_r.jpg',85,(S,S));save(pack(m,h1,m2,h2),'man_m.png',size=(S,S))
{'man':man}[name]()
