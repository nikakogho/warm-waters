# python -I tools/people/civil.py <dir from conv.py> <out dir> [set ...]  Pictures of the townspeople. Colours stay as photographed; a mask tells the game which texels are
# upper garment (R), trousers or skirt (G) and hair (B), so people.js can dye them per person (`tint` in a recipe).
# Writes <set>_a.jpg (2048x1024: body left, head right), <set>_n.jpg, <set>_m.png, <set>_o.webp (hair cards with alpha) and sets.json (mean linear brightness of the dyed areas).
import sys,os,json,site;sys.path.append(site.getusersitepackages());import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
src,out,*only=sys.argv[1:];S=1024
MEN=dict(legs=[(0,0,.305,.44),(.695,0,1,.44)],hands=[(0,.835,.245,1),(.755,.835,1,1)],shoes=[(.215,.70,.42,1),(.58,.70,.785,1)]);WOM=dict(legs=[(0,.52,.335,1),(.675,.52,1,1)],hands=[(0,0,.20,.275),(.80,0,1,.275)],shoes=[(.14,0,.345,.285),(.655,0,.86,.285)])
# top / legs: where to read the cloth's own colour, and how far from it still counts; old: strength of painted wrinkles
SETS={'man':dict(p='sm022',ext='jpg',body=0),'otar':dict(p='m004',**MEN,top=(.40,.1,.6,.3),old=.45,dark=0),'luka':dict(p='m011',**MEN,top=(.40,.1,.6,.3),far=2.2),'gia':dict(p='m012',**MEN,top=(.40,.2,.6,.4),old=.25),
 'gela':dict(p='m106',**MEN,top=(.40,.1,.6,.3),shoes_c=(.23,.15,.10),glove=(.30,.20,.13),boot=[(0,.345,.27,.47),(.73,.345,1,.47)],beard=1),'boy':dict(p='cm001',**MEN,top=(.40,.1,.6,.3)),
 'nanuli':dict(p='f009',**WOM,top=(.42,.1,.6,.3),old=1.,far=.7),'zaira':dict(p='f002',**WOM,top=(.42,.1,.6,.3),old=.5,far=1.5),'maro':dict(p='f016',**WOM,top=(.45,.1,.6,.3),old=.25),'eteri':dict(p='f015',**WOM,top=(.42,.1,.6,.3),old=.9,far=1.6),'tako':dict(p='f007',**WOM,top=(.42,.1,.6,.28),far=1.6)}
lum=lambda c:c@np.array([.3,.59,.11],np.float32);blur=lambda a,s:nd.gaussian_filter(a,(s,s)+(0,)*(a.ndim-2));lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
rng=np.random.default_rng(7)
def noise(s):n=nd.gaussian_filter(rng.standard_normal((S,S)),s,mode='wrap');return (n/n.std()).astype(np.float32)
def boxes(L):
  m=np.zeros((S,S),bool)
  for x0,y0,x1,y1 in L:m[int(y0*S):int(np.ceil(y1*S)),int(x0*S):int(np.ceil(x1*S))]=True
  return m
def feat(c,s=2):b=blur(c,s);t=b.sum(2)+.05;return np.stack([b[...,0]/t*9,b[...,1]/t*9,np.log(t)*.45],2) # colour matters most, brightness a little: creases stay cloth
def like(c,box,far=1.):f=feat(c);q=np.median(f[boxes([box])],0);return np.sqrt(((f-q)**2).sum(2))<.62*far
def tone(c,m,rgb):l=lum(c);return np.where(m[...,None],np.clip((l/max(np.median(l[m]),.02))[...,None]**.8*np.array(rgb,np.float32),0,1),c)
def wrinkles(k):
  # the lines of an old face, drawn in the shared head layout: depth -> shade and normal
  im=Image.new('L',(S*2,S*2),0);L=[]
  for i,y in enumerate((.176,.194,.212,.230)):L.append(([(.41+.012*(i%2),y+.005),(.45,y-.003),(.5,y+.002),(.55,y-.003),(.59-.012*(i%2),y+.005)],5,.55))
  for s in(-1,1):
    f=lambda x,y:(.5+s*x,y)
    L+=[([f(.012,.236),f(.014,.262)],5,.7),([f(.050,.345),f(.062,.368),f(.070,.392),f(.071,.412)],9,.7),([f(.057,.418),f(.062,.440),f(.059,.460)],7,.5)] # frown, fold from the nose, corner of the mouth
    for a in((.108,.268,.135,.258),(.110,.279,.142,.280),(.108,.290,.136,.302)):L.append(([f(a[0],a[1]),f(a[2],a[3])],4,.6))
    L+=[([f(.040,.303),f(.066,.316),f(.092,.306)],7,.7),([f(.046,.316),f(.066,.328),f(.086,.320)],6,.4),([f(.085,.345),f(.100,.385),f(.098,.43)],12,.3),([f(.05,.53),f(.09,.545),f(.13,.53)],7,.5),([f(.03,.56),f(.09,.58),f(.16,.565)],7,.5)]
  for x in(-.030,-.018,-.006,.006,.018,.030):L.append(([(.5+x,.385),(.5+x*.95,.396)],4,.45)) # above the lip
  for p,w,v in L:
    t=Image.new('L',im.size,0);ImageDraw.Draw(t).line([(int(x*S*2),int(y*S*2)) for x,y in p],fill=int(255*v),width=w,joint='curve');im=Image.fromarray(np.maximum(np.asarray(im),np.asarray(t.filter(ImageFilter.GaussianBlur(w*.7)))))
  h=np.asarray(im.resize((S,S),Image.LANCZOS)).astype(np.float32)/255;h=(nd.gaussian_filter(h,.8)+.5*nd.gaussian_filter(h,3))*k;return h,nd.sobel(h,1)*.5,nd.sobel(h,0)*.5
def hairmask(H,o):
  # linear discriminant between skin and hair samples, then only the big connected areas; brows by darkness
  loc=np.sqrt(np.maximum(blur(lum(H)**2,3)-blur(lum(H),3)**2,0));f=np.concatenate([feat(H,2.5),loc[...,None]*8],2);sk=boxes([(.33,.36,.41,.43),(.59,.36,.67,.43),(.45,.19,.55,.22),(.35,.52,.65,.55)]);ha=boxes([(.06,.12,.22,.30),(.78,.12,.94,.30)])
  a,b=f[sk],f[ha];w=np.linalg.solve(np.cov(a.T)+np.cov(b.T)+np.eye(4)*1e-3,b.mean(0)-a.mean(0));d=(f-(a.mean(0)*.55+b.mean(0)*.45))@w>0
  yy,xx=np.mgrid[0:S,0:S]/S;d&=(yy<.56)&(((xx-.5)/.155)**2+((yy-.33)/.165)**2>1)&~boxes([(.205,.30,.30,.45),(.70,.30,.795,.45)]);d=nd.binary_opening(nd.binary_closing(d,iterations=6),iterations=4);lab,k=nd.label(d);d=np.isin(lab,1+np.flatnonzero(nd.sum(d,lab,range(1,k+1))>9000));d=nd.binary_fill_holes(d)&(yy<.56)
  if o.get('tail',1) and o['p'][0]=='f':d|=((boxes([(.225,.62,1,1)])&(blur(lum(H),2)<.42)) if o['p']!='f015' else boxes([(.225,.705,1,1)]))&(((xx-.263)/.10)**2+((yy-.935)/.09)**2>1) # tail or bun
  if o['p']=='f015':d|=boxes([(0,0,.20,.50),(.80,0,1,.50)])
  if o['p']=='f009':d|=nd.binary_dilation((yy>.36)&(yy<.66)&(np.abs(xx-.5)>.26)&(blur(lum(H),1)<np.median(lum(H)[sk])*.78),iterations=2)&~boxes([(.205,.28,.30,.42),(.70,.28,.795,.42)]) # wisps on the neck
  ls=np.median(lum(H)[sk]);dist=nd.distance_transform_edt(d);bh=blur(H,1.2);red=(bh[...,0]-bh[...,2])/(lum(bh)+.02);rs=np.median(red[sk]);keep=np.clip((ls*.86-lum(bh))/(ls*.28),0,1) if o.get('dark',1) else np.clip((rs*.80-red)/(rs*.35),0,1);keep=1-(1-keep)*np.clip((75-dist)/35,0,1) # between the first hairs the skin stays skin
  brow=(blur(lum(H),1)<np.median(lum(H)[sk])*.80)&boxes([(.38,.228,.468,.268),(.532,.228,.62,.268)]);m=np.maximum(nd.gaussian_filter(d.astype(np.float32),2.5)*keep,nd.gaussian_filter(brow.astype(np.float32),1.5)*.5)
  if o.get('beard'):m=np.maximum(m,nd.gaussian_filter((((xx-.5)/.21)**2+((yy-.45)/.12)**2<1).astype(np.float32),8)*np.clip((.30-(H[...,0]-H[...,2]))*8,0,1)*(yy>.36))
  return np.clip(m,0,1)
def save(a,n,q=90,size=None):
  im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8));im=im.resize(size,Image.LANCZOS) if size else im;im.save(f'{out}/{n}',**({'quality':q} if not n.endswith('png') else {'optimize':True}))
meta=json.load(open(f'{out}/sets.json')) if os.path.exists(f'{out}/sets.json') else {}
for n in only or SETS:
  o=SETS[n];e=o.get('ext','png');rd=lambda t,ch='RGB':np.asarray(Image.open(f"{src}/{o['p']}_{t}.{e}").convert(ch)).astype(np.float32)/255
  H,HN=rd('head_color'),rd('head_normal');gr=nd.binary_dilation(H[...,1]>H[...,0]*1.05,iterations=3)&boxes([(.4,.6,1,1)]);H=np.where(gr[...,None],np.minimum(lum(H),.35)[...,None]*np.array([1.2,.95,.75]),H);hm=hairmask(H,o);M={}
  if n=='luka': # no necklace
    c=nd.binary_dilation(boxes([(.10,.59,.90,.73)])&(lum(H)<.42),iterations=4)&boxes([(.10,.59,.90,.70)]);k=nd.distance_transform_edt(c,return_indices=True)[1];H=np.where(c[...,None],blur(H[k[0],k[1]],3),H)
  if o.get('old'):
    h,dx,dy=wrinkles(o['old']);skin=boxes([(0,0,1,.68)])*(1-hm);spots=np.clip(noise(5)-1.6,0,1)*skin*min(1,o['old']);H=H*(1-.22*(h*(1-hm))[...,None]*np.array([.8,1,1.05]))*(1-.15*spots[...,None]*np.array([.5,1,1.3]))
    if o['p'][0]=='f':sk2=(skin*min(1,o['old']))[...,None];l=lum(H)[...,None];H=H*(1-.22*sk2)+l*np.array([1.05,.99,.95])*.22*sk2 # older skin is paler, the lips too
    HN=HN.copy();HN[...,0]+=dx*.7*(1-hm);HN[...,1]-=dy*.7*(1-hm)
  z=np.zeros((S,S),np.float32);HM=np.stack([z,z,hm],2);l=lum(lin(H));M['hair']=float(np.mean(l[(hm>.8)&boxes([(0,.05,1,.4)])]))
  if o.get('body',1):
    B,BN=rd('body_color'),rd('body_normal');legs,hands,shoes=boxes(o['legs']),boxes(o['hands']),boxes(o['shoes'])
    if n=='nanuli':V=(.60,.57,.52);B=tone(B,boxes([(.462,.45,.538,.585)]),V);H=np.where((boxes([(.10,.60,.90,.66),(.225,.66,.78,.70),(.34,.70,.665,.765),(.36,.765,.56,.85)])&(hm<.3))[...,None],V,H) # a vest up to the neck under the cardigan
    if 'glove' in o:B=tone(B,hands&(lum(B)>.02),o['glove']);bt=boxes(o['boot'])&((B[...,0]-B[...,2])>.25);B=tone(B,(shoes|bt)&((B[...,0]-B[...,2])>.25),o['shoes_c'])
    else:bt=np.zeros((S,S),bool)
    top=like(B,o['top'],o.get('far',1.))&~legs&~hands&~(shoes&~boxes([(.34,0,.66,.875)]))&~((o['p'][0]=='f')&(B[...,0]-B[...,2]>.18)&(B[...,0]>.45));top=nd.binary_opening(nd.binary_closing(top,iterations=5),iterations=2);g=legs&~bt
    if o['p'][0]=='f':
      sk=(B[...,0]-B[...,2]>.18)&(B[...,0]>.45);g&=~nd.binary_dilation(sk,iterations=3)
    l=lum(lin(B));M['top']=float(np.mean(l[top]));lm=g&(l>.004);M['legs']=float(np.mean(l[lm]));BM=np.stack([blur(top.astype(np.float32),1.2),blur(g.astype(np.float32),1.2),z],2)
  else:B=np.full((S,S,3),.5,np.float32);BN=np.full((S,S,3),(.5,.5,1),np.float32);BM=np.zeros((S,S,3),np.float32)
  save(np.concatenate([B,H],1),n+'_a.jpg',88);save(np.concatenate([BN,HN],1),n+'_n.jpg',86,(1536,768));save(np.concatenate([BM,HM],1),n+'_m.png',size=(1024,512))
  f=f"{src}/{o['p']}_opacity_color.png"
  if os.path.exists(f):
    C=np.asarray(Image.open(f)).astype(np.float32)/255;a=C[...,3];w=a>.5;k=nd.distance_transform_edt(~w,return_indices=True)[1];C=C.copy();C[...,:3]=np.where(w[...,None],C[...,:3],C[k[0],k[1],:3]);green=(C[...,1]>C[...,0]*1.08);C[green,:3]=lum(C[green,:3])[:,None]*np.array([1.1,.95,.8]) # no hair ribbon, no dark rims
    M['cards']=float(np.mean(lum(lin(C[...,:3]))[w]));Image.fromarray((np.clip(C,0,1)*255).astype(np.uint8)).save(f'{out}/{n}_o.webp',quality=82,method=6,alpha_quality=90,exact=True)
  meta[n]={k:round(v,4) for k,v in M.items()};print(n,meta[n])
json.dump(meta,open(f'{out}/sets.json','w'),indent=0,sort_keys=True)
