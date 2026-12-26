# Offline material scans-by-maths for weapons and impacts.  python3 textures.py   (numpy, scipy, PIL)
# steel.png: R tone, G roughness, B exposed-metal mask.  *_n: OpenGL normals. walnut: jpg colour + n.  holes_*: 8x4 decal atlas (col rgb+a split, n).
import os,sys,numpy as np
from scipy import ndimage as I, fft as F
from PIL import Image,ImageDraw
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tex')
rng=np.random.default_rng(5)
def field(n,ax,ay,beta,lo=0,seed=None):
    """periodic gaussian field, anisotropic power law; normalised to mean 0 std 1"""
    r=np.random.default_rng(seed) if seed is not None else rng;fx=F.fftfreq(n)[None,:]*n/ax;fy=F.fftfreq(n)[:,None]*n/ay;k=np.sqrt(fx*fx+fy*fy);a=(1+k*k)**(-beta/2);a[k<lo]=0;a[0,0]=0
    g=F.ifft2(F.fft2(r.normal(size=(n,n)))*a).real;return (g-g.mean())/g.std()
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def normal(h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5*s;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5*s;l=np.sqrt(dx*dx+dy*dy+1);return np.stack([-dx/l,dy/l,1/l],-1)*.5+.5
def save(a,name,**k):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8));im.save(f'{OUT}/{name}',**(k or ({'quality':92,'subsampling':0} if name.endswith('jpg') else {'optimize':True})))
def scratches(n,count,lmin,lmax,seed,wmax=1.2,sup=2,ang=None,curve=.0):
    r=np.random.default_rng(seed);im=Image.new('L',(n*sup*1,n*sup*1),0);d=ImageDraw.Draw(im)
    for _ in range(count):
        x,y=r.random(2)*n*sup;a=r.random()*np.pi*2 if ang is None else ang+r.normal()*.25;l=(lmin+(lmax-lmin)*r.random()**2.5)*sup;c=r.normal()*curve;w=max(1,int(r.random()**3*wmax*sup+.6));v=int(60+195*r.random());p=[]
        for i in range(9): p.append((x,y));x+=np.cos(a)*l/8;y+=np.sin(a)*l/8;a+=c
        for ox in(-n*sup,0,n*sup):
            for oy in(-n*sup,0,n*sup): d.line([(q+ox,z+oy) for q,z in p],fill=v,width=w)
    return np.asarray(im.resize((n,n),Image.LANCZOS)).astype(np.float32)/255
def steel(n=2048):
    grain=field(n,260,260,1.2,seed=1);cloud=field(n,5,5,1.9,seed=2);mid=field(n,26,26,1.6,seed=3);patch=field(n,9,9,2.2,seed=4)
    s1=scratches(n,1500,20,420,11,1.0,curve=.02);s2=scratches(n,90,200,1300,12,1.6,curve=.03);hand=I.gaussian_filter(scratches(n,240,60,500,13,5,curve=.1),1.2,mode='wrap')
    # fingerprints: whorl ridges inside soft ovals
    yy,xx=np.mgrid[0:n,0:n].astype(np.float32);fp=np.zeros((n,n),np.float32);r=np.random.default_rng(8)
    for _ in range(16):
        cx,cy=r.random(2)*n;a=r.random()*6.28;dx=(xx-cx+n/2)%n-n/2;dy=(yy-cy+n/2)%n-n/2;u=dx*np.cos(a)+dy*np.sin(a);v=-dx*np.sin(a)+dy*np.cos(a);R=np.sqrt((u/78)**2+(v/108)**2);m=ss(R,1,.55);ph=np.sqrt(u*u+(v*.62)**2)+8*np.sin(v/34+a)+2.2*mid;fp=np.maximum(fp,m*(.5+.5*np.sin(ph/9.4*2*np.pi))*(.55+.45*np.clip(cloud+.6,0,1)))
    dust=ss(field(n,420,420,.6,seed=6),2.1,3.0);rust=ss(patch+.45*mid+.2*grain,1.75,2.6)
    tone=.62+.045*grain+.05*cloud+.035*mid;tone=tone*(1-.25*rust)+.10*dust;exposed=np.clip(np.maximum(s1*.8,s2),0,1)*ss(cloud+.5*mid,-1.2,.6)+ss(patch-.35*mid,1.9,2.8)*.35
    rough=.50+.045*grain+.07*mid+.075*cloud;rough+=-.16*hand+.13*fp+.22*dust+.18*rust;rough=rough-.18*exposed
    save(np.stack([tone,rough,exposed],-1),'steel.png');h=.35*grain-.9*np.clip(s1+s2,0,1)*2.2+.5*rust*grain;save(normal(I.gaussian_filter(h,.6,mode='wrap'),.16),'steel_n.jpg')
def walnut(n=2048):
    # u along the grain. Growth rings as contour lines of a slowly varying field
    warp=field(n,2.2,7,2.6,seed=21)*.55+field(n,3,22,2.0,seed=22)*.16;yy,xx=np.mgrid[0:n,0:n].astype(np.float32)/n;ph=yy*11+warp*1.7;ph+=0;saw=(ph%1);ring=np.where(saw<.82,saw/.82,(1-saw)/.18)**1.7
    fib=field(n,9,420,1.0,seed=23);fig=field(n,16,5,2.4,seed=24);r=np.random.default_rng(25);po=field(n,34,620,.7,seed=26)-.0;pores=ss(po,1.55,2.4)*(.45+.55*ring)
    v=.52+.30*(1-ring)*1.0+.075*fib+.085*fig;v=np.clip(v,0,1.2);dark=np.array([.125,.052,.022]);mid=np.array([.40,.19,.082]);lite=np.array([.66,.385,.19]);t=v[...,None];c=np.where(t<.5,dark+(mid-dark)*t*2,mid+(lite-mid)*(t-.5)*2)
    streak=ss(field(n,1.6,9,2.2,seed=27),.9,2.0)[...,None];c=c*(1-.42*streak);c*=(1-.62*pores)[...,None]
    dents=ss(field(n,46,46,1.6,seed=28),2.2,3.2);c*=(1-.35*dents)[...,None];s=scratches(n,260,30,520,29,1.3,curve=.02);c=c+(s*.13)[...,None]*np.array([1,.8,.55])
    save(np.clip(c,0,1)**(1/2.2),'walnut.jpg');h=-1.5*pores+.22*fib-1.6*I.gaussian_filter(dents,2,mode='wrap')-.9*s;save(normal(I.gaussian_filter(h,.7,mode='wrap'),.30),'walnut_n.jpg')
    save(np.stack([1-.35*pores,.34+.05*fig+.25*pores+.22*s+.05*field(n,40,40,1.4,seed=30)+.12*dents,s],-1),'walnut_m.png')
def cloth(n=1024):
    yy,xx=np.mgrid[0:n,0:n].astype(np.float32)/n;w=64;u=xx*w+.12*field(n,14,14,1.8,seed=31);v=yy*w+.12*field(n,14,14,1.8,seed=32);a=np.abs(np.sin(u*np.pi));b=np.abs(np.sin(v*np.pi));ch=((np.floor(u)+np.floor(v))%2)<1;h=np.where(ch,a**.6*(.55+.45*b),b**.6*(.55+.45*a))
    fz=field(n,300,300,.8,seed=33);st=field(n,6,6,2.0,seed=34);t=.42+.42*h+.05*fz+.07*st;t*=1-.35*ss(field(n,9,9,2.2,seed=35),1.0,2.4);save(np.repeat(np.clip(t,0,1)[...,None]**(1/2.2),3,-1),'cloth.jpg');save(normal(h*3+.25*fz,.75),'cloth_n.jpg')
# ---- impact decals: 8 columns x 4 rows, 256 px cells; colour is a multiplier around .5 (=1x), alpha separate
def holes(S=256):
    cols=['stone','stone','brick','plaster','wood','metal','dirt','glass'];A=np.zeros((4*S,8*S,3),np.float32);N=np.zeros((4*S,8*S,3),np.float32)+np.array([.5,.5,1]);yy,xx=np.mgrid[0:S,0:S].astype(np.float32);u=(xx+.5)/S*2-1;v=1-(yy+.5)/S*2;L=np.hypot(u,v);T=np.arctan2(v,u);edge=ss(L,1,.86)
    for row in range(3):
        for c,k in enumerate(cols):
            sd=1000+row*31+c;r=np.random.default_rng(sd);n1=field(S,5,5,1.8,seed=sd);n2=field(S,40,40,1.0,seed=sd+500);n3=field(S,12,12,1.4,seed=sd+900);ang=field(S,1,1,2,seed=sd+77);h=np.zeros((S,S));hole=ss(L+.012*n3,.105,.075);col=np.zeros((S,S));al=np.zeros((S,S))
            # radial cracks
            cr=np.zeros((S,S))
            for _ in range(r.integers(5,10)):
                t=r.random()*6.283;ln=.35+r.random()*.6;d=np.abs((T-t+.20*n1*L+3*np.pi)%(2*np.pi)-np.pi)*L;cr=np.maximum(cr,ss(d,.014,.003)*ss(L,ln,ln*.55))
            if k in('stone','brick','plaster'):
                j=L+.085*n1+.045*n3;R={'stone':.36,'brick':.42,'plaster':.52}[k];pit=ss(j,R,R*.78);dep=np.clip((R-j)/R,0,1)**.7*pit
                h=-dep*15-hole*22+pit*n2*.9-cr*2.5*(1-pit);lite={'stone':1.45,'brick':1.6,'plaster':1.5}[k];under=ss(j,R*.55,R*.42) if k=='plaster' else 0
                col=lite*(1+.10*n2)-(.75*under if k=='plaster' else 0)-hole*1.3-.5*np.clip(dep-.55,0,1);dust=ss(L+.12*n1,.95,.3)*.42;al=np.maximum(pit,np.maximum(cr*.75*(1-pit),dust*(1-pit)));col=np.where(pit>.5,col,np.where(cr>dust,.35,1.16))
            elif k=='wood':
                f=field(S,3,60,1.1,seed=sd+3);j=np.abs(v)*1.75+np.abs(u)*.50+.09*n1+.13*f;pit=ss(j,.40,.30);h=-pit*(7+2.4*f)-hole*24;col=1.75+.22*f-hole*1.65;sp=ss(np.abs(v+.05*n1),.045,.01)*ss(np.abs(u),.95,.3)*(f>.1);al=np.maximum(pit,sp*.7);col=np.where(pit>.4,col,.4)
            elif k=='metal':
                rim=np.exp(-((L+.012*n3-.165)/.045)**2);dent=ss(L,.46,.10);h=rim*7-hole*26-dent*4;bare=ss(L+.05*n1+.03*n2,.31,.20);col=.55+1.9*rim+.35*n2*rim-hole*1.0;soot=ss(L+.10*n1,.62,.2)*.45;al=np.maximum(np.maximum(bare,hole),soot);col=np.where(bare>.35,col,.5)
            elif k=='dirt':
                j=L+.10*n1+.06*n3;pit=ss(j,.55,.30);lip=np.exp(-((j-.55)/.11)**2);h=-pit*13+lip*6*(1+.4*n3)+n2*.8*(pit+lip);col=.55+.12*n2;al=np.clip(pit*.9+lip*.45,0,1)
            else:
                conc=0
                for q in(.24,.40,.62):conc=np.maximum(conc,ss(np.abs(L-q-.03*n1),.013,.004)*(n3>-.35))
                fr=ss(L+.06*n3,.21,.13);al=np.clip(np.maximum(np.maximum(cr*1.1,conc*.75),fr),0,1);col=3.2+.7*n2-hole*3.1;h=(cr+conc)*5+fr*n2*3
            al*=edge;n=normal(I.gaussian_filter(h*edge,.7),1.0*.42)
            y=row*S;x=c*S;A[y:y+S,x:x+S]=np.stack([np.clip(col/4,0,1)**.5,al,np.clip(col/4,0,1)**.5*0+ss(L,.3,.0)],-1);N[y:y+S,x:x+S]=n
    for c in range(4): # row 3: four 2-cell scorches (256x256 each, columns 0..3), drips
        sd=2000+c;n1=field(S,4,4,2.0,seed=sd);n3=field(S,18,18,1.5,seed=sd+9);n2=field(S,90,90,.9,seed=sd+5);r=np.random.default_rng(sd);ray=np.zeros((S,S))
        for _ in range(46):
            t=r.random()*6.283;w=.03+r.random()*.10;ln=.45+r.random()*.55;d=np.abs((T-t+.10*n1+3*np.pi)%(2*np.pi)-np.pi);ray=np.maximum(ray,ss(d,w,0)*ss(L,ln,ln*.35))
        a=np.clip(ss(L+.10*n1,.62,.12)*1.05+ray*.62*(.6+.4*n3.clip(-1,1)),0,1)*edge;a*=.82+.18*n3.clip(-1,1);col=.16+.05*n2+.35*ss(L+.12*n1,.12,.0)*(.8+.2*n2)+.9*ss(L+.2*n3*.3,.75,1)
        x=c*S;A[3*S:,x:x+S]=np.stack([np.clip(col/4,0,1)**.5,np.clip(a,0,1),ss(L,.4,0)],-1);N[3*S:,x:x+S]=normal(I.gaussian_filter((n3*2.2+n2*.7)*a,.8),.30)
    save(A,'holes.png');save(N,'holes_n.png')
def flash(S=256):
    # muzzle flash: row 0 = side plumes (muzzle at left centre), row 1 = seen from the front.  R = heat, 4 variants
    A=np.zeros((2*S,4*S),np.float32);yy,xx=np.mgrid[0:S,0:S].astype(np.float32);u=(xx+.5)/S;v=1-(yy+.5)/S*2
    for c in range(4):
        r=np.random.default_rng(60+c);n=field(S,4,7,2.0,seed=70+c);m=field(S,14,22,1.6,seed=80+c);w=.05+.26*ss(u,0,.34)*(1-u)**.8*1.25;ln=.80+.12*r.random();d=np.abs(v+.05*n*u*2)/(w*(1+.32*n*ss(u,.05,.5)));b=np.clip(1-d,0,1)**1.15*ss(u+.09*m+.05*n,ln,ln*.35)*ss(u,0,.03)
        for s in(-1,1): # brake jets
            ax=.10;q=(u-ax-np.abs(v)*.30);b=np.maximum(b,np.clip(1-np.abs(q)/(.018+.07*np.abs(v)),0,1)*ss(np.abs(v)+.06*m,.62,.15)*(v*s>0)*.8)
        b*=1+.35*m;A[:S,c*S:(c+1)*S]=np.clip(b,0,1)*ss(np.abs(v),1,.85)
        x=u*2-1;L=np.hypot(x,v);T=np.arctan2(v,x)+r.random()*6;k=4+c%3;st=0
        for _ in range(k+3): t=r.random()*6.283;st=np.maximum(st,np.clip(1-np.abs((T-t+.35*n*L+9.4248)%6.2832-3.1416)/(.24*(1.2-L)+.02),0,1)*(.55+.45*r.random()))
        ln=.34+.55*st;b=np.clip(1-L/(ln*(1+.16*m)),0,1)**.8*(1.05+.2*m);A[S:,c*S:(c+1)*S]=np.clip(b,0,1)*ss(L,1,.88)
    save(A,'flash.png')
def engrave(W=2048,H=256):
    """Khevsur ornament strip: height (R), inlay id (G: 0 wood .33 bone .66 brass 1 red). Tiles in x."""
    im=Image.new('L',(W*2,H*2),0);g=Image.new('L',(W*2,H*2),0);d=ImageDraw.Draw(im);e=ImageDraw.Draw(g);s=2;cy=H
    def cell(x,y,w,h,v): e.rectangle([x-w/2,y-h/2,x+w/2-1,y+h/2-1],fill=v)
    u=22*1
    for i in range(0,W*2//u):
        x=i*u+u/2
        for sg in(-1,1):
            k=i%8;y0=cy+sg*196;cell(x,y0+sg*(abs(k-4)*u*.32),u*.86,u*.86,85 if k%2 else 170);d.line([(i*u,cy+sg*240),(i*u+u,cy+sg*240)],fill=255,width=5);d.line([(i*u,cy+sg*158),(i*u+u,cy+sg*158)],fill=200,width=3)
    P=1024
    for q in range(4):
        cx=q*P+P/2;U=20
        shape=["....##..##....","...####.####..".replace('.','.')]
        # stepped cross with hooked arms and a lozenge centre
        for a in range(-7,8):
            for b in range(-5,6):
                A_,B_=abs(a),abs(b);on=(B_==0 and A_<=7)or(A_==0 and B_<=5)or(A_+B_<=3)or(A_==5 and B_==1)or(B_==4 and A_==1)or(A_==7 and B_<=1)or(B_==5 and A_<=1)
                if on: cell(cx+a*U,cy+b*U,U*.9,U*.9,255 if A_+B_<=1 else 170 if (A_==7 or B_==5) else 85)
        for sg in(-1,1): # borjgali and tulips between crosses
            X=cx+sg*P*.30;R=62
            for j in range(7):
                p=[(X+np.cos(j/7*6.283+t*t*1.3)*(8+t*R),cy+np.sin(j/7*6.283+t*t*1.3)*(8+t*R)) for t in np.linspace(0,1,14)];d.line(p,fill=255,width=9,joint='curve')
            d.ellipse([X-R-20,cy-R-20,X+R+20,cy+R+20],outline=255,width=7);d.ellipse([X-R-32,cy-R-32,X+R+32,cy+R+32],outline=170,width=4);cell(X,cy,20,20,170)
        for sg in(-1,1):
            X=cx+sg*P*.44
            for t in(-1,1): d.line([(X,cy+t*20),(X+30,cy+t*70),(X,cy+t*120),(X-30,cy+t*70),(X,cy+t*20)],fill=230,width=6)
            cell(X,cy,28,28,255);cell(X,cy+36,12,12,85);cell(X,cy-36,12,12,85)
    a=np.asarray(im.resize((W,H),Image.LANCZOS)).astype(np.float32)/255;b=np.asarray(g.resize((W,H),Image.NEAREST)).astype(np.float32)/255;save(np.stack([a,b,a*0],-1),'khevsur.png');save(normal(I.gaussian_filter(-a*4+(b>0)*1.3,.8),.5),'khevsur_n.png')
if __name__=='__main__':
    for f in(sys.argv[1:] or['steel','walnut','cloth','holes','flash','engrave']): globals()[f]();print(f,flush=True)
