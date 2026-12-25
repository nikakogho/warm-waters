import numpy as np,json
OUT='/home/user/tbilisi-game/shots/tmp_act/'
def tris(F):
    F=np.asarray(F)
    if F.shape[1]==3:return F
    a=F[:,[0,1,2]];b=F[:,[0,2,3]];return np.concatenate([a,b[(b[:,1]!=b[:,2])&(b[:,0]!=b[:,2])]])
def normals(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P)
    for k in range(3):
        for a in range(3):N[:,a]+=np.bincount(T[:,k],n[:,a],len(P))
    return N/(np.linalg.norm(N,axis=1)[:,None]+1e-12)
def edges(F):
    F=np.asarray(F);n=F.shape[1];e=np.concatenate([F[:,[i,(i+1)%n]] for i in range(n)]);e=e[e[:,0]!=e[:,1]];e.sort(1);return np.unique(e,axis=0)
def compact(F,*A):
    u,i=np.unique(F,return_inverse=True);return (i.reshape(F.shape),)+tuple(a[u] for a in A)+(u,)
def catmull(F,attrs,boundary=True):
    """one Catmull-Clark step; F quads (tri = repeated last index). attrs list of per-vertex arrays; first is position (smoothed), all get the same stencil"""
    F=np.asarray(F);nv=len(attrs[0]);nf=len(F);tri=F[:,2]==F[:,3]
    he=[];hf=[]
    for i in range(4):
        a,b=F[:,i],F[:,(i+1)%4];m=a!=b;he.append(np.stack([a,b],1)[m]);hf.append(np.arange(nf)[m])
    he=np.concatenate(he);hf=np.concatenate(hf);k=np.sort(he,1);E,inv,cnt=np.unique(k,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel();ne=len(E);bd=cnt==1
    res=[]
    nfv=np.where(tri,3,4)
    val=np.bincount(E.ravel(),minlength=nv).astype(float);bv=np.zeros(nv,bool);bv[E[bd].ravel()]=True
    for P in attrs:
        P=np.asarray(P,float);P=P if P.ndim>1 else P[:,None]
        fp=(P[F[:,0]]+P[F[:,1]]+P[F[:,2]]+np.where(tri[:,None],0,P[F[:,3]]))/nfv[:,None]
        em=(P[E[:,0]]+P[E[:,1]])/2;fs=np.zeros((ne,P.shape[1]));np.add.at(fs,inv,fp[hf]);ep=np.where(bd[:,None],em,(em*2+fs)/4)
        Fa=np.zeros_like(P);fc=np.zeros(nv)
        for i in range(4):
            m=(i<3)|~tri;np.add.at(Fa,F[m,i],fp[m]);np.add.at(fc,F[m,i],1)
        Ra=np.zeros_like(P);np.add.at(Ra,E[:,0],em);np.add.at(Ra,E[:,1],em);n=np.maximum(val,1)[:,None]
        vp=(Fa/np.maximum(fc,1)[:,None]+2*Ra/n+(n-3)*P)/n
        Rb=np.zeros_like(P);np.add.at(Rb,E[bd,0],em[bd]);np.add.at(Rb,E[bd,1],em[bd]);vb=P*.5+Rb*.25;vb=np.where((np.bincount(E[bd].ravel(),minlength=nv)==2)[:,None],vb,P);vp=np.where(bv[:,None],vb,vp);vp=np.where((val==0)[:,None],P,vp)
        res.append(np.concatenate([vp,ep,fp]))
    eid=lambda i:None
    # edge index per face corner
    ei=np.full((nf,4),-1);p=0
    for i in range(4):
        m=F[:,i]!=F[:,(i+1)%4];c=m.sum();ei[m,i]=inv[p:p+c];p+=c
    f0=nv+ne+np.arange(nf);Q=[]
    for i in range(4):
        prv=np.where(tri&(i==0),2,(i-1)%4) if True else 0
        m=(i<3)|~tri;pe=ei[np.arange(nf),(i-1)%4].copy()
        # for triangles edge 3 joins v2(v3)->v0
        if i==0:pe=ei[np.arange(nf),3]
        ne_=ei[:,i].copy()
        if i==2:ne_=np.where(tri,ei[:,3],ne_)
        Q.append(np.stack([F[:,i],nv+ne_,f0,nv+pe],1)[m])
    return np.concatenate(Q),res
def dump(name,P,T,C=None,N=None):
    T=tris(T).astype('<u4');N=normals(P,T) if N is None else N;open(OUT+name+'.bin','wb').write(np.array([len(P),len(T)*3,0 if C is None else 1],'<u4').tobytes()+P.astype('<f4').tobytes()+N.astype('<f4').tobytes()+(b'' if C is None else C.astype('<f4').tobytes())+T.tobytes())
