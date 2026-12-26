# python tools/people/tex.py <dir with converted jpgs> <out dir>. Repaints a Rocketbox soldier (MIT) for the Granit brigade and packs one 2048 atlas:
# body top left, head top right, helmet bottom left, equipment bottom right. Two skins share everything except the face.
import sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
src,out=sys.argv[1:];rd=lambda n,s=(1024,1024):np.asarray(Image.open(f'{src}/{n}.jpg').convert('RGB').resize(s,Image.LANCZOS)).astype(np.float32)/255
rng=np.random.default_rng(4);S=1024
def noise(s,h=S,w=S):
  n=nd.gaussian_filter(rng.standard_normal((h,w)),s,mode='wrap');return n/n.std()
def camo(h,w):
  # same printed colours as the coded soldiers: olive ground, brown and dark green blotches, a little sand
  a,b,c=noise(15,h,w)+.3*noise(5,h,w),noise(13,h,w)+.3*noise(4,h,w),noise(8,h,w);o=np.empty((h,w,3),np.float32);o[:]=(.300,.310,.240)
  for m,k in((a>.55,(.225,.188,.132)),(b>.75,(.140,.158,.112)),(c>1.35,(.375,.360,.285))):
    s=nd.gaussian_filter(m.astype(np.float32),.7)[...,None];o=o*(1-s)+np.array(k,np.float32)*s
  return o
lum=lambda c:c@np.array([.3,.59,.11],np.float32)
def folds(n,l,mask,s):
  # shading without the printed pattern: wide blur inside the mask for soft shadows, creases from the normal map
  m=mask.astype(np.float32);b=nd.gaussian_filter(l*m,s)/np.maximum(nd.gaussian_filter(m,s),1e-3);b/=np.median(b[mask])
  d=nd.gaussian_filter(n[...,0],1.2,order=(0,1))-nd.gaussian_filter(n[...,1],1.2,order=(1,0));return np.clip(b,.45,1.35)*np.clip(1-d*2.2,.62,1.25)
def tint(c,k,g=1):
  l=lum(c);return np.clip((l/max(np.median(l),.02))**g,0,2.2)[...,None]*np.array(k,np.float32)
def box(y0,y1,x0,x1):
  m=np.zeros((S,S),bool);m[int(y0*S):int(y1*S),int(x0*S):int(x1*S)]=True;return m
# ---- body
B,BN,BS=rd('sm002_body_color_acu'),rd('sm002_body_normal'),lum(rd('sm002_body_specular'));l=lum(B);sat=B.max(2)-B.min(2)
yy,xx=np.mgrid[0:S,0:S]/S
vest=(box(.11,.72,.40,.60)|box(.20,.54,.28,.72)|box(.53,.72,.28,.70))&~box(.40,.86,0,.265)&~box(.40,.86,.735,1)
warm=nd.gaussian_filter(B[...,0]-B[...,2],4)>.085
boots=(warm&box(.70,1,.18,.82))|(warm&box(.40,.52,0,.29))|(warm&box(.40,.52,.71,1));gloves=box(.86,1,0,.21)|box(.86,1,.79,1)
flag=box(.525,.565,.148,.200);patch=box(.562,.632,.128,.200)|box(.525,.635,.795,.875);red=nd.binary_dilation((B[...,0]-B[...,1]>.16)&vest,iterations=4)
lf=l.copy();lf[flag|patch|red]=np.median(l)
o=camo(S,S)*folds(BN,lf,~(vest|boots|gloves),9)[...,None]
v=tint(np.where((red)[...,None],np.median(B[vest],0),B),(.150,.160,.120),1.15);o=np.where(vest[...,None],v,o)
o=np.where(boots[...,None],tint(np.where(boots[...,None],B,B[boots].mean(0)),(.105,.080,.060),1.3),o)
g=np.where(gloves[...,None],B,B[gloves].mean(0));o=np.where(gloves[...,None],tint(g,(.085,.083,.072),1.2),o)
im=Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8));d=ImageDraw.Draw(im)
ys,xs=np.where((B[...,2]-B[...,0]>.05)&box(.50,.60,.10,.24)|(B[...,0]-B[...,2]>.12)&box(.52,.57,.14,.21));print('flag found at',xs.min()/S,xs.max()/S,ys.min()/S,ys.max()/S)
x0,x1,y0,y1=[int(q*S) for q in(.151,.197,.531,.563)]
for i,c in enumerate(((206,204,196),(38,58,112),(146,40,34))):d.rectangle([x0,y0+(y1-y0)*i//3,x1,y0+(y1-y0)*(i+1)//3],fill=c)
# brigade patch below the flag: the mountain of the Granit banner
def mountain(cx,cy,r):
  d.rectangle([cx-r,cy-r,cx+r,cy+r],fill=(44,46,40));d.polygon([(cx-r*.75,cy+r*.5),(cx-r*.1,cy-r*.65),(cx+r*.2,cy-r*.1),(cx+r*.4,cy-r*.35),(cx+r*.8,cy+r*.5)],fill=(168,162,138))
mountain(int(.170*S),int(.590*S),17);mountain(int(.836*S),int(.560*S),17)
bodyC=np.asarray(im).astype(np.float32)/255
# ---- head: two skins, goggles and headset stay
H1,HN,HS=rd('sm002_head_color'),rd('sm002_head_normal'),lum(rd('sm002_head_specular'));H5,HN5,HS5=rd('sm022_head_color_acu'),rd('sm022_head_normal'),lum(rd('sm022_head_specular'))
up=np.zeros((S,S),np.float32);yb=np.interp(xx[0],[0,.12,.25,.38,.5,.62,.75,.88,1],[.47,.50,.60,.66,.675,.66,.60,.50,.47]);up[yy<yb]=1;up=nd.gaussian_filter(up,3)[...,None]
eye=box(.86,.99,.19,.34)[...,None]
skin=np.where(eye,H5,H5*up+H1*(1-up));sn=HN5*up+HN*(1-up);ss=HS5*up[...,0]+HS*(1-up[...,0])
gog=(yy>.63)&(up[...,0]<.05)&~box(.55,1,0,.34)
fix=lambda h:np.where(gog[...,None],h*np.array([.78,.80,.68]),h)
# ---- helmet and equipment
K,KN,KS=rd('sm002_helmet_color_acu'),rd('sm002_helmet_normal'),lum(rd('sm002_helmet_specular'));kl=lum(K);shell=nd.binary_closing(kl>.28,iterations=5)&box(.24,.67,0,1);kl2=kl.copy();kl2[box(.55,.60,.60,.67)]=np.median(kl[shell])
hc=np.where(shell[...,None],camo(S,S)*folds(KN,kl2,shell,9)[...,None],K*np.array([.95,.97,.85]))
E,EN,ES=rd('sm002_equipment_color_acu',(1024,512)),rd('sm002_equipment_normal',(1024,512)),lum(rd('sm002_equipment_specular',(1024,512)));el=lum(E);cl=nd.binary_closing(el>.25,iterations=4);cl[:,:230]=False
ec=np.where(cl[...,None],np.array([.27,.285,.20])*folds(EN,el,cl,5)[...,None],E*np.array([.72,.75,.60]))
def pack(a,b,c,e,fill,ch=3):
  A=np.zeros((2048,2048,ch),np.float32);A[:]=fill;A[:S,:S]=a;A[:S,S:]=b;A[S:,:S]=c;A[S:S+512,S:]=e;return A
def save(a,n,q=88):Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(f'{out}/{n}.jpg',quality=q)
save(pack(bodyC,fix(H1*1.12),hc,ec,.1),'rifleman_a');save(pack(bodyC,fix(skin*np.array([.93,.92,.94])),hc,ec,.1),'rifleman_b')
save(pack(BN,sn,KN,EN,(.5,.5,1)),'rifleman_n',90)
sk=up[...,0]*.0
rough=lambda s,b,k:np.clip(b-s*k,.25,1)
R=pack(rough(BS,.96,.55)[...,None],np.where(up>.5,rough(ss,.70,.5)[...,None],rough(ss,.75,.8)[...,None]),rough(KS,.92,.7)[...,None],rough(ES,.9,.7)[...,None],.9,1)
orm=np.concatenate([np.ones_like(R),R,np.zeros_like(R)],2);Image.fromarray((orm*255).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save(f'{out}/rifleman_r.jpg',quality=85)
