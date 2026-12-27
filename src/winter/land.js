// The winter mountain as heights and kinds of snow. The ground is the real slope (heights.js). Where people have built, it is moved: yards, road and piste say how far, and
// the change fades out over some 50 m. Then the piste is cut into it, and what 30 m data cannot show (drifts, banks, rollers) goes on top.
import * as THREE from 'three';
import {vnoise} from '../world/geo.js';
import {SECTIONS,LINE} from './slope.js';import {real} from './heights.js';export {real};
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(x,a,b)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
export const BOX={x0:-400,z0:-640,x1:220,z1:260},ROAD=[[-304,160,-3.2],[-285,171,-3.1],[-262,182,-2.4],[-222,196,-1.2],[-160,212,2],[-80,226,4.5],[40,236,6.5],[219,241,13]];
// yards trodden flat: [x0,x1,z0,z1,height,edge]
export const YARDS={base:[-52,100,-18,78,48,16],top:[-8,86,-606,-552,221,14],gas:[-44,-22,-243,-222,107.4,7],door:[-306,-246,166,190,-2.9,7]};
export const DOOR={x:-304,z:160,y:-3.2,n:[.894,.447]};
// the piste line every metre: x,y,z, heading (tangent), half width
export const S1=995,line=[];{const n=LINE.length,at=(i,k)=>{i=cl(i,0,n-1);return LINE[i][k]};for(let s=0;s<=S1;s++){const q=s/10,i=Math.min(n-2,q|0),t=cl((s-LINE[i][0])/(LINE[i+1][0]-LINE[i][0]),0,1),c=k=>{const a=at(i-1,k),b=at(i,k),d=at(i+1,k),e=at(i+2,k);return b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)))};line.push({s,x:c(1),y:c(2),z:c(3),dx:0,dz:0,w:0})}
 for(let s=0;s<=S1;s++){const a=line[Math.max(0,s-2)],b=line[Math.min(S1,s+2)],l=Math.hypot(b.x-a.x,b.z-a.z);line[s].dx=(b.x-a.x)/l;line[s].dz=(b.z-a.z)/l;let w=0,k=0;for(let q=-20;q<=20;q+=4){const S=SECTIONS.find(p=>s+q<p[2])||SECTIONS.at(-1);w+=S[3];k++}line[s].w=w/k/2}
 // the written heights give way to the real ones: fully from the ridge to the bends, by 70 % in the gully and the pines, not at the yards, the gas house, the Step and the gallery
 const K=[[0,0],[20,0],[140,1],[430,1],[475,0],[570,0],[670,.7],[860,.7],[950,0]],kf=s=>{let i=0;while(i<K.length-1&&s>K[i+1][0])i++;const a=K[i],b=K[i+1]||a;return mix(a[1],b[1],ss(s,a[0],b[0]+1e-6))};
 const d=line.map(p=>real(p.x,p.z)-p.y),add=line.map((p,s)=>{let v=0,w=0;for(let q=-45;q<=45;q+=3){const g=Math.exp(-q*q/900);v+=d[cl(s+q,0,S1)]*g;w+=g}return v/w*kf(s)});line.forEach((p,s)=>p.y+=add[s])}
export const at=s=>line[cl(Math.round(s),0,S1)];
// where along the piste is (x,z), and how far to its side (+ right of the way down)
export function along(x,z,s0=null,R=60){let b=1e9,k=0;const a=s0==null?0:Math.max(0,s0-R),e=s0==null?S1:Math.min(S1,s0+R);for(let s=a|0;s<=e;s+=s0==null?4:1){const p=line[s],d=(p.x-x)**2+(p.z-z)**2;if(d<b){b=d;k=s}}if(s0==null)return along(x,z,k,6);const p=line[k];return{s:k+(x-p.x)*p.dx+(z-p.z)*p.dz,u:-(x-p.x)*p.dz+(z-p.z)*p.dx,d:Math.sqrt(b)}}
const seg=(P,x,z)=>{let b=1e9,h=0,q=0,L=0;for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],X=c[0]-a[0],Z=c[1]-a[1],l=Math.hypot(X,Z),t=cl(((x-a[0])*X+(z-a[1])*Z)/(l*l),0,1),d=Math.hypot(a[0]+X*t-x,a[1]+Z*t-z);if(d<b){b=d;h=mix(a[2]??0,c[2]??0,t);q=L+t*l}L+=l}return{d:b,y:h,q}};
export const road=(x,z)=>seg(ROAD,x,z);
const yard=(Y,x,z)=>{const d=Math.hypot(Math.max(Y[0]-x,0,x-Y[1]),Math.max(Y[2]-z,0,z-Y[3]));return 1-ss(d,0,Y[5])};
export function createLand(){const{x0,z0,x1,z1}=BOX,st=5,nx=(x1-x0)/st+1,nz=(z1-z0)/st+1,H=new Float32Array(nx*nz),fix=new Uint8Array(nx*nz),K=(i,j)=>j*nx+i;
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){if(!i||!j||i===nx-1||j===nz-1)fix[K(i,j)]=1}  // H: how far the ground is moved up or down
 const pin=(x,z,y,r=0)=>{const I=(x-x0)/st,J=(z-z0)/st;for(let j=Math.ceil(J-r-.5);j<=J+r+.5;j++)for(let i=Math.ceil(I-r-.5);i<=I+r+.5;i++)if(i>=0&&j>=0&&i<nx&&j<nz&&fix[K(i,j)]<2){H[K(i,j)]=y-real(x,z);fix[K(i,j)]=1}};
 for(const[x,z,y]of ROAD.flatMap((p,i)=>{const q=ROAD[i+1];return q?[0,.2,.4,.6,.8].map(t=>p.map((v,k)=>mix(v,q[k],t))):[p]}))pin(x,z,y,1);
 for(const[a,y]of[[6,-.1],[12,-.3],[18,-.8],[24,-1.8],[30,-3.2]])for(let x=-316;x<=-196;x+=4){const i=x<-285?0:x<-262?1:2,p=ROAD[i],q=ROAD[i+1],t=(x-p[0])/(q[0]-p[0]);pin(x,mix(p[1],q[1],t)+a,mix(p[2],q[2],t)+y,.6)} // the ground falls away below the road here: a shelf wide enough for the last scene
 for(const p of line)pin(p.x,p.z,p.y,p.w/st*.7);for(const Y of[YARDS.base,YARDS.top])for(let z=Y[2];z<=Y[3];z+=st)for(let x=Y[0];x<=Y[1];x+=st)pin(x,z,Y[4]);
 for(let it=0;it<300;it++)for(let j=1;j<nz-1;j++)for(let i=1+(j+it)%2;i<nx-1;i+=2){const k=K(i,j);if(!fix[k])H[k]+=((H[k-1]+H[k+1]+H[k-nx]+H[k+nx])/4.012-H[k])*1.8}
 for(let it=0;it<3;it++){const O=H.slice();for(let j=1;j<nz-1;j++)for(let i=1;i<nx-1;i++){const k=K(i,j);H[k]=(O[k]*4+(O[k-1]+O[k+1]+O[k-nx]+O[k+nx])*2+O[k-nx-1]+O[k-nx+1]+O[k+nx-1]+O[k+nx+1])/16}}
 const loose=(x,z)=>{const X=cl((x-x0)/st,0,nx-1.001),Z=cl((z-z0)/st,0,nz-1.001),i=X|0,j=Z|0,a=X-i,b=Z-j,k=K(i,j);return real(x,z)+(H[k]*(1-a)+H[k+1]*a)*(1-b)+(H[k+nx]*(1-a)+H[k+nx+1]*a)*b};
 // nearest piece of the piste for every metre of ground close to it
 const NX=x1-x0+1,NZ=z1-z0+1,D=new Float32Array(NX*NZ).fill(1e9),Sx=new Uint16Array(NX*NZ);for(const p of line){const R=Math.ceil(p.w+22),X=Math.round(p.x-x0),Z=Math.round(p.z-z0);for(let j=Math.max(0,Z-R);j<=Math.min(NZ-1,Z+R);j++)for(let i=Math.max(0,X-R);i<=Math.min(NX-1,X+R);i++){const d=(x0+i-p.x)**2+(z0+j-p.z)**2,k=j*NX+i;if(d<D[k]){D[k]=d;Sx[k]=p.s}}}
 const info=(x,z)=>{const i=Math.round(x-x0),j=Math.round(z-z0);if(i<0||j<0||i>=NX||j>=NZ||D[j*NX+i]>1e8)return null;const p=line[Sx[j*NX+i]],ds=(x-p.x)*p.dx+(z-p.z)*p.dz,u=-(x-p.x)*p.dz+(z-p.z)*p.dx,s=p.s+ds;if(Math.abs(ds)>1.6)return{s,u,off:Math.abs(ds),p};return{s,u,off:0,p}};
 const hw=q=>q.p.w+1.4*Math.sin(q.s*.07)+1.6*(vnoise(q.s/19,q.u>0?3:8,5)-.5)*2,flat=(x,z)=>Math.max(...Object.values(YARDS).map(Y=>yard(Y,x,z))),rd=(x,z)=>{if(z<120)return 0;const r=road(x,z);return 1-ss(r.d,4.6,11)};
 // 1 on groomed snow, 0 off it
 const groom=(x,z)=>{const q=info(x,z);let g=0;if(q&&q.s>18){const w=hw(q);g=(1-ss(Math.abs(q.u),w,w+1.3))*(1-ss(q.off,0,6))}return g};
 const trod=(x,z)=>cl(Math.max(flat(x,z)*1.15,z>120?1-ss(road(x,z).d,4,6):0),0,1);
 const raw=(x,z)=>{if(x<x0||x>x1||z<z0||z>z1){const o=Math.max(x0-x,x-x1,z0-z,z-z1),X=cl(x,x0,x1),Z=cl(z,z0,z1);return real(x,z)+(loose(X,Z)-real(X,Z))*Math.exp(-o/60)+(vnoise(x/21,z/27,2)-.5)*3.2+.4}
  let y=loose(x,z);const q=info(x,z),f=flat(x,z),r=rd(x,z);let near=0;
  if(q){const w=hw(q),au=Math.abs(q.u),k=(1-ss(au,w+.5,w+16))*(1-ss(q.off,0,16));near=k;let t=q.s,yy=q.p.y;{const a=line[cl(Math.floor(t),0,S1)],b=line[cl(Math.floor(t)+1,0,S1)];yy=mix(a.y,b.y,t-Math.floor(t))}
   // rollers and lips: the edge of the Step, a kicker in the gully, soft waves in the bends
   if(t>278&&t<462)yy+=.38*Math.sin((t-278)/23*6.283)*ss(t,278,300)*(1-ss(t,440,462));{const e=t-697;if(e>-13&&e<4)yy+=2.0*(1-ss(au,3.6,5.6))*(e<=0?Math.pow((e+13)/13,1.75):1-ss(e,0,1.5))}
   y=mix(y,yy,k);
   // the gully lies between banks, the way out of the pines between low ones
   y+=ss(au,w-1,w+7)*(1-ss(au,w+10,w+22))*(4.6*ss(t,596,618)*(1-ss(t,738,762))+1.0*ss(t,60,90)*(1-ss(t,128,150)));}
  const m=(1-near)*(1-f)*(1-r);y+=m*((vnoise(x/21,z/27,2)-.5)*3.4+(vnoise(x/7.5,z/8.5,4)-.5)*.75+.3)+(1-near)*.1;
  for(const Y of Object.values(YARDS)){const k=yard(Y,x,z);if(k>0)y=mix(y,Y[4]+(vnoise(x/6,z/6,3)-.5)*.16,k)}
  // room for the chairs under the edge of the top yard
  if(z>-552&&z<-490)y=mix(y,Math.min(y,221-(z+552)*.31-1.8*ss(z,-552,-542)),1-ss(Math.abs(x-(40-z)*30/610),4,10));
  if(z>120&&x>-312){const R=road(x,z),e=1-ss(R.d,4.4,Y2(x));y=mix(y,R.y+(vnoise(x/5,z/5,3)-.5)*.1,e);if(R.d>4.2&&R.d<9)y+=.55*ss(R.d,4.2,5.6)*(1-ss(R.d,6.6,9))*(f>.5?0:1)}
  // over the gallery the snow lies level with its roof and stops at the portal
  {const X=x-DOOR.x,Z=z-DOOR.z,a=X*DOOR.n[0]+Z*DOOR.n[1],b=Math.abs(-X*DOOR.n[1]+Z*DOOR.n[0]);if(a<.6&&a>-70&&b<16)y=mix(y,.25,(1-ss(b,7,16))*(1-ss(a,-1,.6)))}
  return y};
 function Y2(x){return x<-250?9:15}
 const iceAt=(x,z)=>{const g=groom(x,z),q=info(x,z);if(!q||g<.1)return 0;return g*ss(vnoise(x/9,z/16,11),.52,.74)*Math.max(ss(q.s,160,190)*(1-ss(q.s,255,280)),ss(q.s,545,560)*(1-ss(q.s,596,612)))};
 // for the skis and for the eye: R groomed, G metres across, B the direction across it as an angle, A ice
 const md=new Uint16Array(NX*NZ*4),hf=THREE.DataUtils.toHalfFloat,sn=new Float32Array(NX*NZ*2);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=x0+i,z=z0+j,g=groom(x,z),t=trod(x,z),c=iceAt(x,z),k=j*NX+i,q=D[k]<1e8?info(x,z):null,pk=Math.max(g,t*.92);sn[k*2]=1-pk;sn[k*2+1]=c;const lane=g>.02&&q;md.set([hf(pk*(g>=t*.92?1:.8)),hf(lane?q.u:2.295),hf(q?((Math.atan2(q.p.dx,-q.p.dz)+6.8068)%6.28319-.5236):0),hf(c)],k*4)}
 const map=new THREE.DataTexture(md,NX,NZ,THREE.RGBAFormat,THREE.HalfFloatType);map.minFilter=map.magFilter=THREE.LinearFilter;map.needsUpdate=true;
 const snow=(x,z,o)=>{const X=cl(x-x0,0,NX-1.001),Z=cl(z-z0,0,NZ-1.001),i=X|0,j=Z|0,a=X-i,b=Z-j,k=(j*NX+i)*2,f=q=>(sn[k+q]*(1-a)+sn[k+2+q]*a)*(1-b)+(sn[k+NX*2+q]*(1-a)+sn[k+NX*2+2+q]*a)*b;o.powder=f(0);o.ice=f(1);return o};
 return{raw,loose,map,rect:[x0-.5,z0-.5,NX,NZ],snow,groom,trod,info,flat}}
