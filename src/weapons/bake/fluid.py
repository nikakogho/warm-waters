# Offline 3D smoke/fire simulation -> flipbooks used by the particle renderer.  python3 fluid.py explosion|puff|fire [N]   (numpy, scipy, numba, PIL)
# <name>_a: light from right, top, behind + opacity.   <name>_b: light from left, below, viewer + heat (emission).   8x8 frames, bottom-left origin per frame = image bottom.
import sys,os,numpy as np,scipy.fft as F
from numba import njit,prange
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','tex')
@njit(parallel=True,fastmath=True,cache=True)
def advect(q,u,v,w,dt,out):
    X,Y,Z=q.shape
    for i in prange(X):
        for j in range(Y):
            for k in range(Z):
                x=i-dt*u[i,j,k];y=j-dt*v[i,j,k];z=k-dt*w[i,j,k]
                x=min(max(x,0.),X-1.001);y=min(max(y,0.),Y-1.001);z=min(max(z,0.),Z-1.001)
                a=int(x);b=int(y);c=int(z);x-=a;y-=b;z-=c
                out[i,j,k]=((q[a,b,c]*(1-x)+q[a+1,b,c]*x)*(1-y)+(q[a,b+1,c]*(1-x)+q[a+1,b+1,c]*x)*y)*(1-z)+((q[a,b,c+1]*(1-x)+q[a+1,b,c+1]*x)*(1-y)+(q[a,b+1,c+1]*(1-x)+q[a+1,b+1,c+1]*x)*y)*z
@njit(parallel=True,fastmath=True,cache=True)
def maccormack(q,f,b,u,v,w,dt,out):
    X,Y,Z=q.shape
    for i in prange(X):
        for j in range(Y):
            for k in range(Z):
                x=min(max(i-dt*u[i,j,k],0.),X-1.001);y=min(max(j-dt*v[i,j,k],0.),Y-1.001);z=min(max(k-dt*w[i,j,k],0.),Z-1.001)
                a=int(x);e=int(y);c=int(z);lo=1e9;hi=-1e9
                for p in range(2):
                    for r in range(2):
                        for s in range(2):
                            t=q[a+p,e+r,c+s];lo=min(lo,t);hi=max(hi,t)
                out[i,j,k]=min(max(f[i,j,k]+.5*(q[i,j,k]-b[i,j,k]),lo),hi)
def noise3(shape,scale,rng):
    n=[max(2,int(s/scale)+3) for s in shape];g=rng.random(n).astype(np.float32)
    ax=[np.linspace(0,m-2.001,s) for m,s in zip(n,shape)]
    def ix(a):
        i=a.astype(int);f=a-i;return i,(f*f*(3-2*f)).astype(np.float32)
    (i,x),(j,y),(k,z)=[ix(a) for a in ax];x=x[:,None,None];y=y[None,:,None];z=z[None,None,:]
    G=lambda a,b,c:g[np.ix_(i+a,j+b,k+c)]
    return ((G(0,0,0)*(1-x)+G(1,0,0)*x)*(1-y)+(G(0,1,0)*(1-x)+G(1,1,0)*x)*y)*(1-z)+((G(0,0,1)*(1-x)+G(1,0,1)*x)*(1-y)+(G(0,1,1)*(1-x)+G(1,1,1)*x)*y)*z
def fbm(shape,scale,rng,o=4):
    s=0;a=.5
    for q in range(o): s=s+a*noise3(shape,max(2.,scale/2**q),rng);a*=.5
    return s/(1-.5**o)
class Sim:
    def __init__(s,X,Y,Z,seed=1):
        s.sh=(X,Y,Z);s.rng=np.random.default_rng(seed);z=lambda:np.zeros(s.sh,np.float32);s.u,s.v,s.w,s.d,s.t=[z() for _ in range(5)];s.b=[z() for _ in range(5)]
        kx=F.fftfreq(X)*2*np.pi;ky=F.fftfreq(2*Y)*2*np.pi;kz=F.rfftfreq(Z)*2*np.pi;s.k=(kx[:,None,None].astype(np.float32),ky[None,:,None].astype(np.float32),kz[None,None,:].astype(np.float32));k2=s.k[0]**2+s.k[1]**2+s.k[2]**2;k2[0,0,0]=1;s.ik=1/k2
        i,j,k=np.meshgrid(*[np.arange(n,dtype=np.float32) for n in s.sh],indexing='ij');s.i,s.j,s.kk=i,j,k
        s.edge=np.clip((1-np.sqrt(((i-X/2)/(X/2))**2+(np.maximum(j-Y*.45,0)/(Y*.55))**2*.95+((k-Z/2)/(Z/2))**2))*5,0,1)**.25
    def project(s,div=None):
        # mirror in y = solid floor
        X,Y,Z=s.sh;m=lambda a,sg:np.concatenate([a,sg*a[:,::-1]],1);U,V,W=[F.rfftn(m(a,g),workers=4) for a,g in((s.u,1),(s.v,-1),(s.w,1))];kx,ky,kz=s.k;D=(kx*U+ky*V+kz*W)
        if div is not None: D=D+1j*F.rfftn(m(div,1),workers=4)
        D*=s.ik;s.u=F.irfftn(U-kx*D,(X,2*Y,Z),workers=4)[:,:Y].astype(np.float32);s.v=F.irfftn(V-ky*D,(X,2*Y,Z),workers=4)[:,:Y].astype(np.float32);s.w=F.irfftn(W-kz*D,(X,2*Y,Z),workers=4)[:,:Y].astype(np.float32)
    def confine(s,eps,dt):
        g=lambda a,x:np.gradient(a,axis=x);wx=g(s.w,1)-g(s.v,2);wy=g(s.u,2)-g(s.w,0);wz=g(s.v,0)-g(s.u,1);m=np.sqrt(wx*wx+wy*wy+wz*wz);nx,ny,nz=g(m,0),g(m,1),g(m,2);l=np.sqrt(nx*nx+ny*ny+nz*nz)+1e-4;nx/=l;ny/=l;nz/=l
        s.u+=dt*eps*(ny*wz-nz*wy);s.v+=dt*eps*(nz*wx-nx*wz);s.w+=dt*eps*(nx*wy-ny*wx)
    def adv(s,dt):
        u,v,w=s.u,s.v,s.w;N=[]
        for q in(s.u,s.v,s.w,s.d,s.t):
            a=np.empty(s.sh,np.float32);b=np.empty(s.sh,np.float32);c=np.empty(s.sh,np.float32);advect(q,u,v,w,dt,a);advect(a,u,v,w,-dt,b);maccormack(q,a,b,u,v,w,dt,c);N.append(c)
        s.u,s.v,s.w,s.d,s.t=N;s.d*=s.edge;s.t*=s.edge
def render(d,t,S=256,k=.09,amb=.0):
    """d: extinction, t: heat. viewer looks along -z (z=max nearest)."""
    c=lambda a,ax,rev:(np.flip(np.cumsum(np.flip(a,ax),ax),ax) if rev else np.cumsum(a,ax))
    T=lambda a,ax,rev:np.exp(-k*.55*c(a,ax,rev)) # light travelling through the medium
    ex=k*d;tau=c(ex,2,True);tr=np.exp(-(tau-ex));al=1-np.exp(-ex);w=tr*al
    A=w.sum(2);I=lambda L:(w*L).sum(2)/np.maximum(A,1e-4)
    out=[I(T(d,0,True)),I(T(d,1,True)),I(T(d,2,False)),A,I(T(d,0,False)),I(T(d,1,False)),I(T(d,2,True)),(tr*np.clip(t,0,None)).sum(2)]
    r=[]
    for o in out:
        im=Image.fromarray(o.T[::-1].astype(np.float32),'F').resize((S,S),Image.BICUBIC);r.append(np.asarray(im))
    return np.stack(r,-1)
def sheet(fr,name,heat=1.):
    n=8;S=fr[0].shape[0];A=np.zeros((n*S,n*S,4),np.float32);B=A.copy()
    for i,f in enumerate(fr):
        y,x=divmod(i,n);A[y*S:(y+1)*S,x*S:(x+1)*S]=f[...,:4];B[y*S:(y+1)*S,x*S:(x+1)*S]=f[...,4:]
    B[...,3]*=heat;q=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8),'RGBA')
    # opaque PNGs: browsers premultiply RGBA, so opacity and heat are stored side by side in a third image
    q(A).convert('RGB').save(f'{OUT}/{name}_a.png',optimize=True);q(B).convert('RGB').save(f'{OUT}/{name}_b.png',optimize=True)
    C=np.zeros(A.shape[:2]+(3,),np.float32);C[...,0]=A[...,3];C[...,1]=B[...,3];Image.fromarray((np.clip(C,0,1)*255+.5).astype(np.uint8),'RGB').save(f'{OUT}/{name}_c.png',optimize=True)
def blob(s,c,r,rough=.45,scale=10):
    n=fbm(s.sh,scale,s.rng,4);R=np.sqrt((s.i-c[0])**2+(s.j-c[1])**2+(s.kk-c[2])**2)/r;return np.clip((1.0+rough*2*(n-.5)-R)*6,0,1).astype(np.float32),R
def explosion(N,dt=1.):
    s=Sim(N,N,N,7);C=(N/2,N*.10,N/2);b,R=blob(s,C,N*.085,.8,N*.06);frames=[];s.t=b*1.6;s.d=b*.8;L=N/144
    lob=[(s.rng.normal(0,.55),s.rng.uniform(.2,1.1),s.rng.normal(0,.55)) for _ in range(9)]
    for a,h,c in lob:
        p=(C[0]+a*N*.10,C[1]+h*N*.05,C[2]+c*N*.10);q,_=blob(s,p,N*.042,.7,N*.045);s.t=np.maximum(s.t,q*1.7);s.d=np.maximum(s.d,q);s.u+=q*a*4*L;s.v+=q*h*4*L;s.w+=q*c*4*L
    # frames are spaced unevenly in time: fast start
    step=0;T=np.cumsum([1 if i<26 else 2 if i<46 else 4 for i in range(64)]);want=set(int(x) for x in T)
    for step in range(1,int(T[-1])+1):
        ex=(s.t>.25)*np.clip(s.t,0,1.5);div=ex*(.30*np.exp(-step/8.)+.008);s.v+=dt*(.105*L*s.t-.004*s.d);s.confine(.34 if step<60 else .2,dt)
        if step<40: s.u+=(fbm(s.sh,N*.1,s.rng,2)-.5)*s.t*.5;s.w+=(fbm(s.sh,N*.1,s.rng,2)-.5)*s.t*.5
        s.project(div.astype(np.float32));cl=12.*L;s.u=np.clip(s.u,-cl,cl);s.v=np.clip(s.v,-cl,cl);s.w=np.clip(s.w,-cl,cl);s.adv(dt)
        burn=np.clip(s.t,0,2);s.t=np.clip(s.t-(.008+.020*burn**3),0,None);s.d=s.d*(.9985 if step<60 else .980)+.05*(burn>.12)*(burn<.75)*(step<45)
        f=.994 if step<30 else .985;s.u*=f;s.v*=f;s.w*=f
        if step in want: frames.append(render(s.d*(1-.55*np.clip(s.t-.4,0,1)),np.clip(s.t-.10,0,None)**2,256,.115*144/N));
        if step%10==0: print('explosion',step,int(T[-1]),float(s.d.max()),float(s.t.max()),flush=True)
    m=np.percentile(frames[14][...,7],99.5);sheet(frames,'explosion',1/m)
def puff(N,dt=1.):
    s=Sim(N,N,N,3);C=(N/2,N*.42,N/2);b,R=blob(s,C,N*.135,1.0,N*.06);s.d=b*2.2;q=np.maximum(R,.2)
    for a,x,m in((s.u,s.i-C[0],1),(s.v,s.j-C[1],1.),(s.w,s.kk-C[2],1)): a+=(x/(N*.135)/q*b*7.5*N/144*(.3+1.4*fbm(s.sh,N*.09,s.rng,3))).astype(np.float32)
    frames=[];T=np.cumsum([1 if i<20 else 2 if i<44 else 3 for i in range(64)]);want=set(int(x) for x in T)
    for step in range(1,int(T[-1])+1):
        div=(s.d>.05)*np.clip(s.d,0,1)*.24*np.exp(-step/8.);s.v+=dt*.011*s.d*N/144;s.confine(.30,dt);s.project(div.astype(np.float32));s.adv(dt);f=.965;s.u*=f;s.v*=f;s.w*=f
        k=max(0,(step-int(T[-1])*.35)/(int(T[-1])*.65));s.d=np.clip(s.d*(1-.006-.03*k)-.0016*k*3,0,None)
        if step in want: frames.append(render(s.d,s.t,256,.16*144/N))
        if step%20==0: print('puff',step,int(T[-1]),float(s.d.max()),flush=True)
    sheet(frames,'puff',0)
def fire(N,dt=1.):
    X,Y,Z=N,int(N*1.0),N//2;s=Sim(X,Y,Z,11);cx,cz=X/2,Z/2;prof=np.exp(-(((s.i-cx)/(X*.17))**2+((s.kk-cz)/(Z*.22))**2)**1.5)*(s.j<4);frames=[];warm=90;n=64;ov=20;st=2;g1=[fbm((X,8,Z),N*.07,s.rng,3) for _ in range(40)]
    for step in range(warm+(n+ov)*st):
        q=step/5.;a=g1[int(q)%40]*(1-q%1)+g1[(int(q)+1)%40]*(q%1);e=np.zeros(s.sh,np.float32);e[:,:8]=np.clip((a-.36)*4,0,1.2);e*=prof
        s.t=np.maximum(s.t,e*1.35);s.d=np.maximum(s.d,e*.8);s.v+=dt*(.17*N/128*s.t);s.confine(.36,dt);s.project((s.t*.018).astype(np.float32));s.adv(dt)
        s.t=np.clip(s.t-(.013+.017*np.clip(s.t,0,2)**2),0,None);s.d*=.955;f=.985;s.u*=f;s.v*=f;s.w*=f
        if step>=warm and (step-warm)%st==0: frames.append(render(s.d,np.clip(s.t-.06,0,None)**1.5,256,.05*128/N))
        if step%30==0: print('fire',step,float(s.t.max()),float(s.v.max()),flush=True)
    for i in range(ov): k=(i+.5)/ov;frames[i]=frames[i]*k+frames[n+i]*(1-k)
    frames=frames[:n];m=np.percentile(np.stack(frames[::8])[...,7],99.3);sheet(frames,'fire',1/m)
if __name__=='__main__': globals()[sys.argv[1]](int(sys.argv[2]) if len(sys.argv)>2 else 144)
