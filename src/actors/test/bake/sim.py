import numpy as np,subprocess,os
from util import *
EXE=os.environ.get('SIM','./sim')
def drape(x,F,rest,body,w=None,thick=.004,maxd=9.,goal=0.,g=9.8,fric=.25,frames=140,sub=14,damp=.995,self_r=0.,ks=2e-7,kb=4e-5,axis=None,ax=1.,ci=1.):
    """x start verts, rest template verts (rest lengths; scaled by ax along `axis`, ci across), body=(P,N) samples"""
    n=len(x);T=tris(F);E=edges(F);
    # diagonals of quads
    Q=np.asarray(F);d=np.concatenate([Q[:,[0,2]],Q[:,[1,3]]]) if Q.shape[1]==4 else np.zeros((0,2),int);d=d[d[:,0]!=d[:,1]]
    # bending: vertices two edges apart through each edge (opposite corners of adjacent faces)
    adj={}
    from collections import defaultdict
    ef=defaultdict(list)
    for a,b,c in T:
        for i,j,k in((a,b,c),(b,c,a),(c,a,b)):ef[(min(i,j),max(i,j))].append(k)
    be=np.array([v for v in ef.values() if len(v)==2])
    # second ring straight-through springs resist sharp creases
    def L(e):
        D=rest[e[:,1]]-rest[e[:,0]]
        if axis is None:return np.linalg.norm(D,axis=1)
        A=(axis[e[:,0]]+axis[e[:,1]])/2;A/=np.linalg.norm(A,axis=1)[:,None]+1e-9;al=(D*A).sum(1);pe=np.linalg.norm(D-al[:,None]*A,axis=1);a_=np.broadcast_to(ax,(n,));c_=np.broadcast_to(ci,(n,));return np.hypot(al*(a_[e].mean(1)),pe*(c_[e].mean(1)))
    rec=[]
    for e,k in((E,ks),(d,ks*8),(be,kb)):
        r=np.zeros(len(e),dtype=[('a','<i4'),('b','<i4'),('L','<f4'),('k','<f4')]);r['a'],r['b']=e[:,0],e[:,1];r['L']=L(e);r['k']=k;rec.append(r)
    rec=np.concatenate(rec);f=lambda a:np.broadcast_to(np.asarray(a,'<f4'),(n,)).astype('<f4').tobytes()
    w=np.ones(n) if w is None else w
    buf=np.array([n,len(body[0]),len(rec),0],'<i4').tobytes()+np.array([g,fric,frames,sub,0,damp,self_r],'<f4').tobytes()+x.astype('<f4').tobytes()+f(w)+f(thick)+f(maxd)+f(goal)+body[0].astype('<f4').tobytes()+body[1].astype('<f4').tobytes()+rec.tobytes()
    o=subprocess.run([EXE],input=buf,stdout=subprocess.PIPE,check=True).stdout
    return np.frombuffer(o,'<f4').reshape(-1,3).astype(float)
