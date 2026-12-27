# Reads one Copernicus GLO-30 tile (cloud-optimised GeoTIFF, float32, deflate, predictor 1 or 3) with numpy only. Untrusted input: run with python -I.
import struct,zlib,numpy as np
T={1:'B',2:'s',3:'H',4:'I',5:'II',11:'f',12:'d',16:'Q'}
def read(path):
    b=open(path,'rb').read();e={b'II':'<',b'MM':'>'}[b[:2]]
    assert struct.unpack(e+'H',b[2:4])[0]==42,'not a plain TIFF'
    o=struct.unpack(e+'I',b[4:8])[0];n=struct.unpack(e+'H',b[o:o+2])[0];t={}
    for i in range(n):
        p=o+2+i*12;k,f,c=struct.unpack(e+'HHI',b[p:p+8])
        if f not in T:continue
        s=T[f]*c;z=struct.calcsize(e+s);q=p+8 if z<=4 else struct.unpack(e+'I',b[p+8:p+12])[0];t[k]=struct.unpack(e+s,b[q:q+z])
    w,h,tw,th=t[256][0],t[257][0],t[322][0],t[323][0];assert t[258][0]==32 and t[339][0]==3 and t[277][0]==1 and w<=3600 and h<=3600 and tw<=2048 and th<=2048
    comp,pred=t[259][0],t.get(317,(1,))[0];assert comp in(8,32946) and pred in(1,3),(comp,pred)
    H=np.zeros((h,w),'f4');nx=-(-w//tw)
    for i,(a,l) in enumerate(zip(t[324],t[325])):
        d=zlib.decompressobj().decompress(b[a:a+l],tw*th*4)
        if pred==3:
            r=np.frombuffer(d,'u1').reshape(th,tw*4);r=np.cumsum(r,1,dtype='u1').reshape(th,4,tw);v=np.ascontiguousarray(r.transpose(0,2,1)).view('>f4')[...,0]
        else:v=np.frombuffer(d,e+'f4').reshape(th,tw)
        j,i=divmod(i,nx);y,x=j*th,i*tw;H[y:y+th,x:x+tw]=v[:h-y,:w-x]
    sx,sy=t[33550][:2];tp=t[33922]
    return H,dict(lon0=tp[3]-tp[0]*sx,lat0=tp[4]-tp[1]*sy,dx=sx,dy=sy,keys=t.get(34735))
# height at lon,lat (arrays), bilinear between cell centres (GLO-30 is pixel-is-area)
def sampler(H,g):
    h,w=H.shape
    def f(lon,lat):
        X=(np.asarray(lon)-g['lon0'])/g['dx']-.5;Y=(g['lat0']-np.asarray(lat))/g['dy']-.5;out=(X<-1)|(Y<-1)|(X>w)|(Y>h)
        X=np.clip(X,0,w-1.001);Y=np.clip(Y,0,h-1.001);i=X.astype(int);j=Y.astype(int);a=X-i;b=Y-j
        v=(H[j,i]*(1-a)+H[j,i+1]*a)*(1-b)+(H[j+1,i]*(1-a)+H[j+1,i+1]*a)*b
        return np.where(out,np.nan,v)
    return f
