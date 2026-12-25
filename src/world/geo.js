// Real map data -> fine heightfield with roads levelled, stream gorge carved, plus polygon helpers.
export const FX={x0:-200,x1:130,z0:-100,z1:175};                       // 1 m grid area
export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
export const hash=(x,y=0,s=0)=>{let h=Math.imul((x*73856093)|0^(y*19349663)|0^(s*83492791)|0,0x5bd1e995);h^=h>>>13;h=Math.imul(h,0x5bd1e995);h^=h>>>15;return(h>>>0)/4294967296};
export function rng(seed){let a=(seed*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const vnoise=(x,y,s=0)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v)};
export const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2};
export const centroid=P=>{let x=0,z=0;for(const p of P){x+=p[0];z+=p[1]}return[x/P.length,z/P.length]};
export const inside=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
export const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz,t=l?clamp(((x-a[0])*dx+(z-a[1])*dz)/l):0,px=a[0]+dx*t,pz=a[1]+dz*t;return[Math.hypot(x-px,z-pz),t]};
export const polyDist=(P,x,z,closed=true)=>{let d=1e9;for(let i=0;i<P.length-(closed?0:1);i++)d=Math.min(d,segDist(x,z,P[i],P[(i+1)%P.length])[0]);return d};
export const densify=(L,s=1)=>{const o=[L[0]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/s));for(let k=1;k<=n;k++)o.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)])}return o};
// Smallest enclosing oriented rectangle: {c,ax,hx,hz,ratio}; ax = unit long axis.
export function obb(P){let best=null;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)continue;const u=[(b[0]-a[0])/l,(b[1]-a[1])/l];let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of P){const s=p[0]*u[0]+p[1]*u[1],t=-p[0]*u[1]+p[1]*u[0];a0=Math.min(a0,s);a1=Math.max(a1,s);b0=Math.min(b0,t);b1=Math.max(b1,t)}
  const A=(a1-a0)*(b1-b0);if(!best||A<best.A){const s=(a0+a1)/2,t=(b0+b1)/2;best={A,c:[s*u[0]-t*u[1],s*u[1]+t*u[0]],ax:u,hx:(a1-a0)/2,hz:(b1-b0)/2}}}
 if(best.hz>best.hx){best.ax=[-best.ax[1],best.ax[0]];[best.hx,best.hz]=[best.hz,best.hx]}best.ratio=Math.abs(area(P))/best.A;return best}
// Offset polygon (CCW in x,z math sense where area>0) by d outward (mitred).
export function offset(P,d){const n=P.length,s=area(P)>0?1:-1,o=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n];let ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const lu=Math.hypot(ux,uz)||1,lv=Math.hypot(vx,vz)||1;ux/=lu;uz/=lu;vx/=lv;vz/=lv;
  const nx=uz*s,nz=-ux*s,mx=vz*s,mz=-vx*s;let k=1+nx*mx+nz*mz;k=Math.max(k,.5);o.push([b[0]+(nx+mx)*d/k,b[1]+(nz+mz)*d/k])}return o}

const HALF={trunk:5,primary:5,secondary:4.5,residential:3.1,service:2.3,footway:1.5,pedestrian:2.5,steps:1.4,path:1.1};
// Bed elevation keyed along the real Leghvtakhevi course (upstream -> river).
const BED=[[-212.8,133.7,31],[-184.5,117.4,28.5],[-162.2,126.6,26.5],[-157.5,137.8,25],[-154.6,146.5,24],[-152.4,150.8,9.6],[-143.9,158.6,9],[-119.2,151.1,8],[-99,149.2,7.2],[-66,159,5.8],[-41.4,148.1,4.4],[-16.5,129.7,3.2],[11,108,1.8],[7.7,84.6,1.35],[-.1,56.1,.2],[-5,29.5,-1.6],[-6.5,.5,-3.3],[-7.8,-27.4,-5],[-4.9,-56.9,-6.2],[.8,-115.5,-9.5]];
export const GORGE_ROADS=new Set([212,213,214,215,216,217,218,219,221,223]);
const EXTRA=[{cls:'steps',pts:[[-111.9,-58.9],[-117,-44],[-122.6,-31.1]]},{cls:'steps',pts:[[-124.8,133.2],[-112,135],[-100,138],[-97,144]],ys:[22.5,16.2,10,8.6]},
 {cls:'steps',pts:[[-78.1,18.5],[-68,14],[-57,11.5],[-43,12]]},{cls:'steps',pts:[[-101,111.5],[-101,118],[-101,121]]},{cls:'steps',pts:[[-130.4,21],[-123,22.5],[-117.6,31],[-110.5,36.8]],ys:[46.2,45,40.4,36.2]}];

export function buildGeo(geo){
 const T=geo.terrain,raw=(i,j)=>T.heights[clamp(j,0,T.n-1)*T.n+clamp(i,0,T.n-1)];
 const coarse=(x,z)=>{const u=(x-T.min)/T.step,v=(z-T.min)/T.step,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;return(raw(i,j)*(1-a)+raw(i+1,j)*a)*(1-b)+(raw(i,j+1)*(1-a)+raw(i+1,j+1)*a)*b};
 const nx=FX.x1-FX.x0+1,nz=FX.z1-FX.z0+1,N=nx*nz,H=new Float32Array(N),ix=(i,j)=>j*nx+i;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)H[ix(i,j)]=coarse(FX.x0+i,FX.z0+j);
 const base=H.slice();{const B=H.slice();for(let r=0;r<6;r++){for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++)B[ix(i,j)]=(H[ix(i,j)]*2+H[ix(i-1,j)]+H[ix(i+1,j)]+H[ix(i,j-1)]+H[ix(i,j+1)])/6;H.set(B)}}
 const sample=(A,x,z)=>{const u=clamp(x-FX.x0,0,nx-1.001),v=clamp(z-FX.z0,0,nz-1.001),i=u|0,j=v|0,a=u-i,b=v-j;return a>b?A[ix(i,j)]*(1-a)+A[ix(i+1,j)]*(a-b)+A[ix(i+1,j+1)]*b:A[ix(i,j)]*(1-b)+A[ix(i,j+1)]*(b-a)+A[ix(i+1,j+1)]*a};
 // ---- stream
 const bedKeys=BED.map(b=>b.slice());let L=0;bedKeys.forEach((b,i)=>{if(i)L+=Math.hypot(b[0]-bedKeys[i-1][0],b[1]-bedKeys[i-1][1])});
 const s1=geo.water.find(w=>w.cls==='stream'&&w.pts.length>50).pts,s2=geo.water.filter(w=>w.cls==='stream'&&w.pts.length===4)[0].pts;
 const line=densify([...s1.filter(p=>p[0]>-212.9),...s2.slice(1)],1).filter(p=>p[1]>-112);
 const stream=line.map(([x,z])=>{let bi=0,bd=1e9,bt=0;for(let i=0;i<bedKeys.length-1;i++){const[d,t]=segDist(x,z,bedKeys[i],bedKeys[i+1]);if(d<bd){bd=d;bi=i;bt=t}}return{x,z,y:lerp(bedKeys[bi][2],bedKeys[bi+1][2],bt),gorge:z>112&&x>-154?1:0}});
 for(let i=1;i<stream.length;i++)stream[i].y=Math.min(stream[i].y,stream[i-1].y);
 for(let i=0;i<stream.length;i++){const p=stream[i],q=stream[Math.min(i+2,stream.length-1)],o=stream[Math.max(i-2,0)];const l=Math.hypot(q.x-o.x,q.z-o.z)||1;p.tx=(q.x-o.x)/l;p.tz=(q.z-o.z)/l}
 const near=new Float32Array(N).fill(99),nidx=new Int16Array(N).fill(-1);
 stream.forEach((p,k)=>{for(let j=Math.max(0,Math.floor(p.z-FX.z0-15));j<=Math.min(nz-1,p.z-FX.z0+15);j++)for(let i=Math.max(0,Math.floor(p.x-FX.x0-15));i<=Math.min(nx-1,p.x-FX.x0+15);i++){const d=Math.hypot(FX.x0+i-p.x,FX.z0+j-p.z),q=ix(i,j);if(d<near[q]){near[q]=d;nidx[q]=k}}});
 for(let q=0;q<N;q++)if(nidx[q]>=0){const p=stream[nidx[q]],x=FX.x0+q%nx,z=FX.z0+(q/nx|0);if(p.gorge){const w=vnoise(x*.35,z*.35)*3,fl=p.y+.75,t=smooth(5+w*.6,8.2+w,near[q]);H[q]=lerp(Math.min(H[q],fl),H[q]+smooth(6,10,near[q])*smooth(14,9,near[q])*1.2,t)}
  else if(p.x<-150)H[q]=lerp(p.y+.4,H[q],smooth(2,7,near[q]))}
 const gorged=H.slice();
 // church terrace and the overlook ledge behind the breached wall
 const pad=(x0,x1,z0,z1,y,f)=>{for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=FX.x0+i,z=FX.z0+j,d=Math.hypot(Math.max(x0-x,x-x1,0),Math.max(z0-z,z-z1,0));if(d<f)H[ix(i,j)]=lerp(y,H[ix(i,j)],smooth(0,f,d))}};
 pad(-158,-132,15,37,46.6,7);pad(-126,-117.8,15.5,24.5,45,2.2);gorged.set(H);
 // ---- roads: longitudinally smoothed profiles stamped across their width
 const inF=p=>p[0]>FX.x0-10&&p[0]<FX.x1+10&&p[1]>FX.z0-10&&p[1]<FX.z1+10;
 const roads=[...geo.roads.map((r,id)=>({...r,id})),...EXTRA.map((r,i)=>({...r,id:9000+i,extra:true}))].filter(r=>r.pts.some(inF)&&HALF[r.cls]).map(r=>{
  const half=HALF[r.cls],pts=densify(r.pts,1).filter(inF),g=GORGE_ROADS.has(r.id);
  let ys=pts.map(p=>{if(g){let b=null,bd=1e9;for(const s of stream)if(s.gorge){const d=(s.x-p[0])**2+(s.z-p[1])**2;if(d<bd){bd=d;b=s}}return b.y+1.05}return sample(gorged,...p)});
  if(r.ys){const D=[0];r.pts.forEach((p,i)=>{if(i)D.push(D[i-1]+Math.hypot(p[0]-r.pts[i-1][0],p[1]-r.pts[i-1][1]))});let d=0,k=0;ys=pts.map((p,i)=>{if(i)d+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);while(k<D.length-2&&d>D[k+1])k++;return lerp(r.ys[k],r.ys[k+1],clamp((d-D[k])/(D[k+1]-D[k])))})}
  else for(let it=0;it<10;it++)ys=ys.map((y,i)=>i&&i<ys.length-1?(ys[i-1]+y*2+ys[i+1])/4:y);
  return{...r,half,pts,ys,gorge:g}}).filter(r=>r.pts.length>1);
 const sw=new Float32Array(N),sy=new Float32Array(N),sm=new Float32Array(N),surf=new Uint8Array(N),sd=new Float32Array(N).fill(99),SK={trunk:3,primary:3,secondary:3,residential:1,service:1,pedestrian:2,footway:2,steps:2,path:4};
 for(const r of roads){const f=r.half<2?1.6:2.6,R=Math.ceil(r.half+f+1),bd=new Map();r.pts.forEach((p,k)=>{const ci=Math.round(p[0]-FX.x0),cj=Math.round(p[1]-FX.z0);for(let j=cj-R;j<=cj+R;j++)for(let i=ci-R;i<=ci+R;i++){if(i<0||j<0||i>=nx||j>=nz)continue;const d=Math.hypot(FX.x0+i-p[0],FX.z0+j-p[1]),q=ix(i,j),o=bd.get(q);if(!o||d<o[0])bd.set(q,[d,k])}});
  for(const[q,[d,k]]of bd){const w=1-smooth(r.half,r.half+f,d);if(w<=0)continue;const ww=w*w*(r.half>2?2:1);sw[q]+=ww;sy[q]+=ww*r.ys[k];sm[q]=Math.max(sm[q],w);if(d-r.half<sd[q]){sd[q]=d-r.half;surf[q]=r.gorge?4:SK[r.cls]||1}}}
 for(let q=0;q<N;q++)if(sm[q]>0)H[q]=lerp(H[q],sy[q]/sw[q],sm[q]);
 // overlook ledge: flat right up to the breached wall, natural drop beyond it
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=FX.x0+i,z=FX.z0+j;if(x-z>-136.2&&x-z<-127&&z>10&&z<29&&x<-106){H[ix(i,j)]=Math.min(H[ix(i,j)],base[ix(i,j)]);continue}if(x-z>-136.2||x<-125||z<15.5||z>26)continue;const d=Math.hypot(Math.max(-122.6-x,0),Math.max(z-24.2,0));H[ix(i,j)]=lerp(45,H[ix(i,j)],smooth(0,1.8,d))}
 // ---- stream channel carved last (bridges are geometry)
 const CH=2.1;for(let q=0;q<N;q++)if(nidx[q]>=0){const p=stream[nidx[q]],d=near[q];if(p.gorge){if(d<2.4)H[q]=Math.min(H[q],lerp(p.y,p.y+.75,smooth(1,2.4,d)))}else if(p.x<-150){if(d<1.8)H[q]=Math.min(H[q],p.y)}else if(d<CH+.95)H[q]=Math.min(H[q],p.y)}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const e=Math.min(i,j,nx-1-i,nz-1-j);if(e<8)H[ix(i,j)]=lerp(base[ix(i,j)],H[ix(i,j)],smooth(0,8,e))}
 // building masks
 const blds=geo.buildings.map((b,id)=>{const c=centroid(b.poly);return{...b,id,c,A:Math.abs(area(b.poly)),r:Math.max(...b.poly.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))}});
 const mask=new Int16Array(N).fill(-1);blds.forEach((b,k)=>{const x0=Math.max(FX.x0,Math.floor(b.c[0]-b.r)),x1=Math.min(FX.x1,b.c[0]+b.r+1),z0=Math.max(FX.z0,Math.floor(b.c[1]-b.r)),z1=Math.min(FX.z1,b.c[1]+b.r+1);for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)if(inside(b.poly,x,z))mask[ix(x-FX.x0,z-FX.z0)]=k});
 const inFine=(x,z)=>x>=FX.x0&&x<=FX.x1&&z>=FX.z0&&z<=FX.z1;
 const heightAt=(x,z)=>inFine(x,z)?sample(H,x,z):coarse(x,z);
 const roadDist=(x,z)=>inFine(x,z)?sd[ix(Math.round(x-FX.x0),Math.round(z-FX.z0))]:99;
 const streamDist=(x,z)=>inFine(x,z)?near[ix(Math.round(x-FX.x0),Math.round(z-FX.z0))]:99;
 const bldAt=(x,z)=>{for(const b of blds)if(Math.abs(x-b.c[0])<b.r&&Math.abs(z-b.c[1])<b.r&&inside(b.poly,x,z))return b;return null};
 // road × stream crossings -> bridges
 const bridges=[];for(const r of roads)for(let k=1;k<r.pts.length;k++){const a=r.pts[k-1],b=r.pts[k];for(let s=1;s<stream.length;s++){const c=stream[s-1],d=stream[s];if(Math.abs(c.x-a[0])>3||Math.abs(c.z-a[1])>3||c.x<-150)continue;const rx=b[0]-a[0],rz=b[1]-a[1],sx=d.x-c.x,sz=d.z-c.z,D=rx*sz-rz*sx;if(Math.abs(D)<1e-6)continue;const t=((c.x-a[0])*sz-(c.z-a[1])*sx)/D,u=((c.x-a[0])*rz-(c.z-a[1])*rx)/D;if(t<0||t>1||u<0||u>1)continue;
   const l=Math.hypot(rx,rz),y=r.ys[k];if(bridges.some(q=>Math.hypot(q.x-a[0],q.z-a[1])<4&&q.half>=r.half))continue;bridges.push({x:a[0]+rx*t,z:a[1]+rz*t,dx:rx/l,dz:rz/l,y,half:r.half,gorge:!!c.gorge,sin:Math.abs(D)/l/(Math.hypot(sx,sz)||1),bed:c.y,cls:r.cls})}}
 return{raw,coarse,T,H,nx,nz,ix,heightAt,roads,stream,bridges,blds,mask,surf,sd,near,nidx,roadDist,streamDist,bldAt,inFine,CH}}
