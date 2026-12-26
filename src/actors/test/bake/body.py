# MakeHuman body -> game bind pose (A pose, arms bent) with game bone weights. See README notes in bake.sh
from mh import *
BN='hips spine chest neck head jaw lid clavR armR foreR handR faR fbR thR clavL armL foreL handL faL fbL thL thighR shinR footR toeR thighL shinL footL toeL weapon mag skirtF skirtB asR asL ftR ftL eyeR eyeL'.split()
B={n:i for i,n in enumerate(BN)};NB=len(BN)
EYE=[.0315,1.668,-.067]
RX=dict(hips=[0,.97,0],spine=[0,1.09,0],chest=[0,1.25,.005],neck=[0,1.49,.018],head=[0,1.58,.008],jaw=[0,1.63,.002],lid=[0,1.668,-.067],clavR=[.03,1.43,.005],armR=[.178,1.405,.008],foreR=[.178,1.12,.008],handR=[.178,.863,.008],faR=[.173,.771,.008],fbR=[.173,.727,.008],thR=[.166,.835,-.026],thighR=[.095,.93,0],shinR=[.095,.50,-.004],footR=[.095,.09,.012],toeR=[.095,.03,-.115],eyeR=EYE)
RX={k:np.array(v,float) for k,v in RX.items()}
for k in list(RX):
    if k.endswith('R'):RX[k[:-1]+'L']=RX[k]*[-1,1,1]
for s in 'RL':RX['as'+s]=RX['arm'+s];RX['ft'+s]=RX['fore'+s]
for k in 'weapon mag skirtF skirtB'.split():RX[k]=np.array([0,1.,0])
nz=lambda v:v/np.linalg.norm(v)
def conv(v):return (v*[-1,1,-1]+[0,8.183,0])*.1
MJ=dict(hips='pelvis',spine='spine-3',chest='spine-1',neck='neck',head='head',jaw='jaw')
MS=dict(clav='clavicle',arm='shoulder',fore='elbow',hand='hand',fa='finger-3-1',fb='finger-3-2',th='finger-1-1',thigh='upper-leg',shin='knee',foot='ankle',toe='foot-1',eye='eye')
def joints(v):
    J={k:joint(v,n) for k,n in MJ.items()}
    for s,l in(('R','r'),('L','l')):
        for k,n in MS.items():J[k+s]=joint(v,f'{l}-{n}')
        for f in range(1,6):
            for i in range(1,5):J[f'f{f}{i}{s}']=joint(v,f'{l}-finger-{f}-{i}')
    return J
def frames(J):
    """bone frames (columns x,y,z) : rest rotation -> this pose"""
    R={}
    for s,m in(('R',1),('L',-1)):
        u=nz(J['fore'+s]-J['arm'+s]);f=nz(J['hand'+s]-J['fore'+s]);x=nz(np.cross(u,f))
        for b,d in(('arm',u),('fore',f)):y=-d;R[b+s]=np.stack([x,y,np.cross(x,y)],1)
        h=nz(J['f31'+s]-J['hand'+s]);t=J['f21'+s]-J['f51'+s];y=-h;z=nz(-t+y*(t@y));R['hand'+s]=np.stack([np.cross(y,z),y,z],1)
        fd=nz(J['f32'+s]-J['f31'+s])
        u=nz(J['foot'+s]-J['thigh'+s]);y=-u;z=nz(np.array([0,0,1.])-y*y[2]);R['thigh'+s]=np.stack([np.cross(y,z),y,z],1)
    return R
_ref=joints(conv(person()));BR=frames(_ref)
def rz(a):c,s=np.cos(a),np.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
BIND={} # bone -> (R 3x3, joint position in bind)
def fk():
    I=np.eye(3)
    for k in RX:BIND[k]=(I,RX[k])
    for s in 'RL':
        a,f,h,t=BR['arm'+s],BR['fore'+s],BR['hand'+s],BR['thigh'+s];o='armR foreR handR faR'.split();P=RX['arm'+s]
        pf=P+a@(RX['fore'+s]-P);ph=pf+f@(RX['hand'+s]-RX['fore'+s])
        for k in('arm','as'):BIND[k+s]=(a,P)
        for k in('fore','ft'):BIND[k+s]=(f,pf)
        for k in('hand','fa','fb','th'):BIND[k+s]=(h,ph+h@(RX[k+s]-RX['hand'+s]))
        T=RX['thigh'+s];pk=T+t@(RX['shin'+s]-T);pa=T+t@(RX['foot'+s]-T)
        BIND['thigh'+s]=(t,T);BIND['shin'+s]=(t,pk);BIND['foot'+s]=(I,pa);BIND['toe'+s]=(I,pa+RX['toe'+s]-RX['foot'+s])
fk()
def weights():
    w=json.load(open(D+'/rigs/default_weights.mhw'))['weights'];W=np.zeros((len(V),NB))
    def m(n):
        s={'L':'L','R':'R'}.get(n.split('.')[-1],'');b=n.split('.')[0]
        if b in('root','spine05','pelvis'):return 'hips'
        if b in('spine04','spine03'):return 'spine'
        if b in('spine02','spine01','breast'):return 'chest'
        if b.startswith('neck'):return 'neck'
        if b=='eye':return 'eye'+s
        if b in('jaw','oris05','oris07') or b.startswith('tongue'):return 'jaw'
        for a,c in(('clavicle','clav'),('shoulder01','clav'),('upperarm01','as'),('upperarm02','arm'),('lowerarm01','fore'),('lowerarm02','ft'),('wrist','hand'),('metacarpal','hand'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','toe')):
            if b.startswith(a):return c+s
        if b.startswith('finger1-1'):return 'th'+s
        if b.startswith('finger1'):return 'th'+s
        if b.startswith('finger'):return('fa' if b.endswith('-1') else 'fb')+s
        return 'head'
    for n,l in w.items():
        for i,x in l:W[i,B[m(n)]]+=x
    s=W.sum(1);ok=s>1e-6;W[ok]/=s[ok,None]
    miss=np.where(~ok)[0]
    if len(miss):
        src=np.where(ok)[0]
        for i in miss:W[i]=W[src[np.argmin(((V[src]-V[i])**2).sum(1))]]
    # flesh of the twist zones blends smoothly along the limb
    return W
W0=weights()
def smooth_w(W,E,n):
    A=W.copy();c=np.bincount(E.ravel(),minlength=len(W))[:,None]+1e-9
    for _ in range(n):
        S=np.zeros_like(A);np.add.at(S,E[:,0],A[E[:,1]]);np.add.at(S,E[:,1],A[E[:,0]]);A=.5*A+.5*np.where(c>.5,S/c,A)
    return A
def fit(v,W=W0,hs=None):
    """v: raw MH verts -> bind pose metres. hs: head scale override"""
    p=conv(v);J=joints(v);J={k:conv(a) for k,a in J.items()};FR=frames(J);s=1.668/J['eyeR'][1];hs=hs or .0315/abs(J['eyeR'][0]);out=np.zeros_like(p)
    ax=lambda k,c,j:np.linalg.norm(BIND[c][1]-BIND[k][1])/np.linalg.norm(J[c]-J[k])
    for b,i in B.items():
        w=W[:,i]
        if b in('weapon','mag','skirtF','skirtB','lid') or w.max()<=0:continue
        R,T=BIND[b];k=b[:-1];sd=b[-1];sc=np.array([s,s,s])
        if b in('head','jaw','eyeR','eyeL'):q=(p-(J['eyeR']+J['eyeL'])/2)*hs+[0,EYE[1],EYE[2]]
        elif b in('hips','spine','chest','neck'):
            T0=['hips','spine','chest','neck','head'];jy=np.array([J[t][1] for t in T0]);by=np.array([BIND[t][1][1] for t in T0]);jz=np.array([J[t][2]*s for t in T0]);bz=np.array([BIND[t][1][2] for t in T0]);y=p[:,1]
            yy=np.interp(y,jy,by)+np.minimum(y-jy[0],0)*s+np.maximum(y-jy[-1],0)*s
            q=np.stack([p[:,0]*s,yy,p[:,2]*s+np.interp(y,jy,bz-jz)],1)
        elif k=='clav':q=(p-J['arm'+sd])*s+BIND['arm'+sd][1]
        elif k in('arm','as','fore','ft'):
            a,c=('arm','fore') if k in('arm','as') else('fore','hand');M=FR[a+sd];sc[1]=ax(a+sd,c+sd,0);q=((p-J[a+sd])@M*sc)@R.T+T
        elif k in('hand','fa','fb','th'):M=FR['hand'+sd];q=((p-J['hand'+sd])@M*s)@BIND['hand'+sd][0].T+BIND['hand'+sd][1]
        elif k in('thigh','shin'):
            c='shin' if k=='thigh' else 'foot';M=FR['thigh'+sd];sc[1]=ax(b,c+sd,0);q=((p-J[b])@M*sc)@R.T+T
        else:q=(p-J['foot'+sd])*[s*.97,s*1.12,s*.97]+BIND['foot'+sd][1]
        out+=q*w[:,None]
    return out,J,s,hs
if __name__=='__main__':
    for k,(R,T) in BIND.items():print(k,T.round(4),R.round(3).tolist() if abs(R-np.eye(3)).max()>1e-6 else '')
