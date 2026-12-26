# Garments: tights helper -> clip -> ease -> drape -> thickness. All in bind pose.
from body import *;from util import *;from sim import drape
import time
E0=edges(F);WS=smooth_w(W0,E0,3)
def chunk_nearest(Q,P,n=400):
    o=np.zeros(len(Q),int);d=np.zeros(len(Q));pp=(P**2).sum(1)
    for i in range(0,len(Q),n):
        q=Q[i:i+n];D=(q**2).sum(1)[:,None]+pp[None]-2*q@P.T;k=D.argmin(1);o[i:i+n]=k;d[i:i+n]=np.sqrt(np.maximum(D[np.arange(len(q)),k],0))
    return o,d
def armlen(P,sd):
    """arc length along the arm axis from the shoulder, and distance to it"""
    a,b,c=BIND['arm'+sd][1],BIND['fore'+sd][1],BIND['hand'+sd][1];L1=np.linalg.norm(b-a);L2=np.linalg.norm(c-b);u=(b-a)/L1;v=(c-b)/L2
    t1=(P-a)@u;t2=(P-b)@v;d1=np.linalg.norm(P-a-np.clip(t1,0,L1)[:,None]*u,axis=1);d2=np.linalg.norm(P-b-np.clip(t2,0,None)[:,None]*v,axis=1);k=d2<d1;return np.where(k,L1+t2,t1),np.minimum(d1,d2)
ARM=['clav','as','arm','fore','ft','hand','fa','fb','th'];armw=lambda W:sum(W[:,B[k+s]] for k in ARM[1:] for s in 'RL')
legw=lambda W:sum(W[:,B[k+s]] for k in('thigh','shin','foot','toe') for s in 'RL')
def axisof(W):
    A=np.zeros((len(W),3))
    for b,i in B.items():
        if b in BIND:A+=W[:,i:i+1]*(BIND[b][0]@[0,1,0])
    return A/np.linalg.norm(A,axis=1)[:,None]
class Body:
    def __init__(s,det=None,extra=None,**a):
        s.raw=person(det=det or {},**a);s.p,s.J,s.s,s.hs=fit(s.raw);p=s.p
        f,q,w,_=compact(F[G['body']],p,WS)
        for _ in range(2):f,(q,w)=catmull(f,[q,w])
        s.P,s.W=q,w;s.N=normals(q,tris(f));s.F=f
        f,q,w,_=compact(F[G['helper-tights']],p,WS);e=edges(f)
        for _ in range(2):f,(q,w)=catmull(f,[q,w])
        s.tf,s.tp,s.tw=f,q,w;s.tn=normals(q,tris(f));s.ta=axisof(w)
def lap(P,E,n,lam=.5,mask=None):
    c=np.bincount(E.ravel(),minlength=len(P))[:,None]
    for _ in range(n):
        S=np.zeros_like(P)
        for a in range(P.shape[1]):S[:,a]=np.bincount(E[:,0],P[E[:,1],a],len(P))+np.bincount(E[:,1],P[E[:,0],a],len(P))
        D=(S/np.maximum(c,1)-P)*lam;P=P+(D if mask is None else D*mask[:,None])
    return P
def clip(T,fld,A,snap=.3):
    """keep fld>0; snaps close vertices to the isoline then splits triangles. A: list of per-vertex arrays, A[0]=positions"""
    T=tris(T).copy();E=edges(T);A=[a.copy() for a in A];fld=fld.copy()
    x=fld[E[:,0]]*fld[E[:,1]]<0
    for a,b in E[x]:
        fa,fb=fld[a],fld[b]
        if fa*fb>=0:continue
        t=fa/(fa-fb)
        if t<snap:
            for q in A:q[a]+=(q[b]-q[a])*t
            fld[a]=0
        elif t>1-snap:
            for q in A:q[b]+=(q[a]-q[b])*(1-t)
            fld[b]=0
    new={};ex=[[] for _ in A];n0=len(fld);out=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in new:
            t=fld[a]/(fld[a]-fld[b]);new[k]=n0+len(new)
            for q,l in zip(A,ex):l.append(q[a]+(q[b]-q[a])*t)
        return new[k]
    s=np.sign(fld)
    keep=(s[T]>=0).all(1)&(s[T]>0).any(1);out=[T[keep]];ot=[]
    for t in T[(s[T]>0).any(1)&(s[T]<0).any(1)]:
        poly=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if s[a]>=0:poly.append(a)
            if s[a]*s[b]<0:poly.append(mid(a,b))
        for i in range(1,len(poly)-1):ot.append([poly[0],poly[i],poly[i+1]])
    T=np.concatenate(out+([np.array(ot)] if ot else []));A=[np.concatenate([q,np.array(l).reshape((-1,)+q.shape[1:])]) for q,l in zip(A,ex)]
    r=compact(T,*A);return r[0],list(r[1:-1])
def loops(T):
    """ordered boundary loops (vertex ids)"""
    h=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);k=set(map(tuple,h));nx={a:b for a,b in h if (b,a) not in k};L=[];seen=set()
    for s in nx:
        if s in seen:continue
        l=[];a=s
        while a in nx and a not in seen:seen.add(a);l.append(a);a=nx[a]
        if len(l)>8:L.append(np.array(l))
    return L
def G_(x,c,s):return np.exp(-((x-c)/s)**2/2)
def garment(b,hem=None,waist=None,sleeve=None,ankle=None,neck=1.462,neckslope=.35,off=.012,sm=6,ax=1.08,ci=1.12,body=None,pin=(),clampd=None,g=5.,fric=.3,self_r=.006,frames=140,thick=.0045,kb=6e-5,neckpull=0,topoff=None,seed=1,post=2,ks=2e-7):
    """top: hem=y, sleeve=arc length kept. bottoms: waist=y top, ankle=y bottom. off/ax/ci may be functions f(P,L,armw,legw)."""
    P,W,N,A,T=b.tp,b.tw,b.tn,b.ta,tris(b.tf);LR=[armlen(P,s) for s in 'RL'];L=np.where(P[:,0]>0,LR[0][0],LR[1][0]);aw=armw(W);fld=np.full(len(P),1.)
    if hem is not None:
        fld=np.minimum(fld,np.where((aw>.3)&(L>.12),1,P[:,1]-hem));fld=np.minimum(fld,neck+neckslope*(P[:,2])-P[:,1]+0*aw+np.where(aw>.2,.1,0)+np.maximum(0,abs(P[:,0])-.09)*2)
        fld=np.minimum(fld,np.where((aw>.5)&(L>.05),sleeve-L,1))
    else:
        fld=np.minimum(fld,np.where(aw>.2,-1,waist-P[:,1]));fld=np.minimum(fld,P[:,1]-ankle)
    T,(P,W,N,A,L)=clip(T,fld,[P,W,N,A,L[:,None]]);L=L[:,0];aw=armw(W);lw=legw(W);E=edges(T);n=len(P)
    ev=lambda f:np.broadcast_to(f(P,L,aw,lw) if callable(f) else f,(n,)).astype(float)
    bd=np.zeros(n);[bd.__setitem__(l,1) for l in loops(T)]
    N/=np.linalg.norm(N,axis=1)[:,None];x0=lap(P,E,sm,.5,1-bd);x0=x0+N*np.maximum(((P-x0)*N).sum(1),0)[:,None]+N*ev(off)[:,None]
    rng=np.random.default_rng(seed);x=x0+N*(rng.random(n)*.002)[:,None]
    w=np.ones(n);goal=np.zeros(n)
    for f in pin:goal=np.maximum(goal,ev(f))
    r=drape(x,T,x0,body or(b.P,b.N),axis=A,ax=ev(ax),ci=ev(ci),goal=goal,maxd=ev(clampd) if clampd is not None else 9.,g=g,fric=fric,self_r=self_r,frames=frames,thick=thick,kb=kb,ks=ks)
    r=lap(r,E,post,.35)
    return dict(P=r,T=T,W=W/W.sum(1)[:,None],L=L,aw=aw,lw=lw)
