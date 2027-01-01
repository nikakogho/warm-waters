// Narikala: real mapped wall line, round towers, gatehouse, breached overlook, and St Nicholas church.
import {L} from './textures.js';
import {parapet} from './parapet.js';
import {shade} from './batch.js';
import {lerp,hash,vnoise,densify,clamp,smooth,obb,inside} from './geo.js';
import {face,archBay,band,flight} from './arch.js';
const ST=[0xfff0d4,0xf4e2c0,0xfff6e4];
export const GATE=[-100.1,32.8],BREACH=[-116.4,22.4];
export function narikala(G,B,C){const H=G.heightAt,walls=G.geo.points.filter(p=>p.cls==='city_wall'&&p.pts.some(q=>q[0]>-300&&q[0]<-90&&q[1]>-40&&q[1]<110));
 const gateD=p=>Math.hypot(p[0]-GATE[0],p[1]-GATE[1]),brD=p=>Math.hypot(p[0]-BREACH[0],p[1]-BREACH[1]);
 for(const w of walls){const pts=densify(w.pts,2.2),n=pts.length;const T=.85;
  // per-point heights: walkable side is found by comparing ground on each side
  const Q=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;let lo=1e9,hi=-1e9;for(const d of[-3,-1.6,0,1.6,3]){const y=H(p[0]+nx*d,p[1]+nz*d);lo=Math.min(lo,y);hi=Math.max(hi,y)}const g=gateD(p)<4.3,br=brD(p);let h=5.2+vnoise(i*.23,3,7)*2.6-smooth(.72,.95,vnoise(i*.11,9,3))*3;if(p[0]<-195)h+=2.5;return{p,nx,nz,lo,hi,top:hi+h,g,br:br<8,mid:H(p[0]+nx*2,p[1]+nz*2)}});
  for(let i=0;i<n;i++){const a=Q[Math.max(0,i-1)],b=Q[Math.min(n-1,i+1)];Q[i].t2=(a.top+Q[i].top*2+b.top)/4;Q[i].l2=Math.min(a.lo,Q[i].lo,b.lo)-1.2}
  for(let i=0;i<n-1;i++){const a=Q[i],b=Q[i+1];if(a.g||b.g)continue;const f=face(a.p,b.p);if(f.len<.3)continue;const ry=f.ry,cx=(a.p[0]+b.p[0])/2,cz=(a.p[1]+b.p[1])/2,y0=Math.min(a.l2,b.l2),br=a.br||b.br,terr=45,top=br?terr+.5+(hash(i,5)-.5)*.1:Math.round((a.t2+b.t2)/2*1.6)/1.6,th=br?.7:T*2,col=ST[i%3];
   const len=f.len+.5;
   C.box('stone',cx,y0,cz,len,top-y0,th,ry);
   if(br){
    parapet(B,cx,cz,ry,f.len,y0,top,th,col,i,brD(a.p)>3.6);
    continue
   }
   B.box(cx,y0,cz,len,top-y0,th,L.rubble,col,{ry,ao:.62,topColor:0xd8c8a8});
   const m=Math.max(1,Math.round(f.len/1.5));for(const s of[-1,1])for(let k=0;k<m;k++){if(hash(i*9+k,s+3)>.8)continue;const u=(k+.5)*f.len/m,[x,z]=f.at(u,s*(T-.22));B.box(x,top,z,f.len/m*.58,.95-hash(i,k,s+5)*.25,.42,L.rubble,col,{ry})}
   if(i%3===0&&top-y0>5)for(const s of[-1,1]){const[x,z]=f.at(f.len/2,s*(T+.005));B.box(x,Math.max(a.hi,b.hi)+2.2,z,.16,.9,.03,L.metal,0x2a2018,{ry})}}}
 // The mapped curtain bends south before meeting the overlook. The straight
 // terrain cut used to leave a 6 m blind shaft on the inside of that elbow.
 // Key a short stone landing into both walls, grading toward the uphill path.
 const landing=[[-123.2,17.8],[-119,17.8],[-119.2,15],[-120.25,13.45],[-123.2,12.9]];
 const level=x=>45.04+.13*(x+119);
 B.poly(landing,level,L.cobble,0xe3cfb0);
 C.poly('stone',landing,level);
 C.walls('stone',landing,38,level);
 for(const [i,[x,z]] of landing.entries()){
  const [u,v]=landing[(i+1)%landing.length];
  B.quad([x,38,z],[u,38,v],[u,level(u),v],[x,level(x),z],L.rubble,ST[0])
 }
 G.resumeOverlook=pos=>{
  const [x,y,z]=pos;
  return y>=38&&y<level(x)&&inside(landing,x,z)?[x,level(x),z]:pos
 };
 // round and square towers on the mapped bulges
 const tower=(x,z,r,h,{sq=false,ruin=0}={})=>{let lo=1e9,hi=-1e9;for(let a=0;a<6.28;a+=.5){const y=H(x+Math.cos(a)*(r+1),z+Math.sin(a)*(r+1));lo=Math.min(lo,y);hi=Math.max(hi,y)}const y0=lo-1.5,top=hi+h,n=16;if(sq){B.box(x,y0,z,r*2,top-y0,r*2,L.rubble,ST[0],{ry:.12,ao:.6});C.box('stone',x,y0,z,r*2,top-y0,r*2,.12);for(let i=0;i<4;i++)for(let k=-2;k<=2;k++)B.at(x,top,z,.12+i*Math.PI/2,B=>B.box(k*r*.42,0,r-.25,r*.25,1,.5,L.rubble,ST[1]));return}
  B.lathe(x,y0,z,[[r*1.16,0],[r*1.02,(top-y0)*.5],[r*.98,top-y0]],n,L.rubble,ST[0],{ao:[.6,.95,1]});B.lathe(x,top-1.1,z,[[r*.98,0],[r*1.1,.15],[r*1.1,1.1]],n,L.rubble,ST[1]);B.lathe(x,top,z,[[r*1.1,0],[0,.05]],n,L.pavers,0xe0d0b0);for(let k=0;k<n/2;k++){if(ruin&&hash(k,x|0)<ruin)continue;const a=(k+.5)/(n/2)*6.283;B.box(x+Math.cos(a)*r*.98,top,z+Math.sin(a)*r*.98,.45,1,r*.42,L.rubble,ST[k%3],{ry:-a})}for(let k=0;k<5;k++){const a=k/5*6.283+.4;B.box(x+Math.cos(a)*r*1.0,top-2.6,z+Math.sin(a)*r*1.0,.1,.9,.16,L.metal,0x2a2018,{ry:-a})}C.cyl('stone',x,y0,z,r*1.08,top-y0+.6,10,r)};
 tower(-132.4,7.6,2.9,8.6);tower(-143,1.6,3.1,9.4,{ruin:.3});tower(-166,-8.6,3.3,9.6);tower(-176.5,12,3,8.5,{ruin:.4});tower(-133.8,90.5,2.6,6.5,{ruin:.4});tower(-125.6,95.5,2.4,6);tower(-177.4,75.6,3.1,8,{sq:true,ruin:.3});tower(-198.2,17.8,3.6,11);tower(-258.4,13.5,5.4,15,{sq:true});tower(-240.6,2,3.8,11,{ruin:.4});tower(-221,78,3.6,10,{sq:true});tower(-226,27,3.4,9,{ruin:.5});tower(-212,60,3.4,9);
 // gatehouse astride the service road
 {const a=[-97.4,35.8],b=[-102.7,29.9],f=face(a,b),y=H(...GATE);for(const u of[.5,f.len-.5])tower(...f.at(u,0),1.75,7.2);const F=(u,yy,d=0)=>f.F(u,yy,d);for(const s of[1,-1]){const FF=s>0?(u,yy,d=0)=>F(u,yy,d+.9):(u,yy,d=0)=>F(f.len-u,yy,-d-.9);archBay(B,FF,1.8,f.len-1.8,y-.6,y+6,{w:3.1,b:y-.6,spring:y+2.7,k:1.25,d:.9,lay:L.rubble,col:ST[1],back:null,trim:L.ashlar,tw:.32,n:7})}B.quad(F(1.8,y+6,.9),F(f.len-1.8,y+6,.9),F(f.len-1.8,y+6,-.9),F(1.8,y+6,-.9),L.pavers,0xe0d0b0);const c=f.at(f.len/2);for(const s of[1,-1])for(let k=-1;k<=1;k++){const p=f.at(f.len/2+k*1.1,s*.7);B.box(p[0],y+6,p[1],.62,.9,.4,L.rubble,ST[0],{ry:f.ry})}
  C.box('stone',c[0],y+4.3,c[1],f.len-3,1.9,1.8,f.ry);for(const u of[1.85,f.len-1.85]){const p=f.at(u);C.box('stone',p[0],y-1,p[1],.2,6,1.8,f.ry)}G.gate={f,y}}
 church(G,B,C)}

function church(G,B,C){const o=obb(G.by(1307).poly),ax=o.ax[0]<0?[-o.ax[0],-o.ax[1]]:o.ax,ry=Math.atan2(-ax[1],ax[0]),[cx,cz]=o.c,y0=46.55,A=L.ashlar,c0=0xf4e2bc,c1=0xfff0d2,R=[L.shingle,0xb0805c],kids=[];
 B.at(cx,y0,cz,ry,B=>{const wall=(x0,z0,x1,z1,h,n,base=0,win=true)=>{const f=face([x0,z0],[x1,z1]);const w=f.len/n;for(let k=0;k<n;k++)win&&(n<3||k%2===1)?archBay(B,f.F,k*w,(k+1)*w,base,h,{w:.62,b:base+(h-base)*.4,spring:base+(h-base)*.4+1.7,k:1,d:.3,lay:A,col:c0,back:L.window,trim:A,trimCol:c1,tw:.24,n:5}):archBay(B,f.F,k*w,(k+1)*w,base,h,{w:w*.72,b:base+.8,spring:base+(h-base)*.66,k:1,d:.12,lay:A,col:c0,back:A,backCol:shade(c0,.88),backUV:false,n:5});band(B,f.F,-.15,f.len+.15,h-.32,.32,.2,A,c1);band(B,f.F,-.1,f.len+.1,base,.55,.14,A,shade(c0,.85));band(B,f.F,-.05,f.len+.05,base+(h-base)*.32,.12,.06,A,c1)};
  // plinth, body and cross arms
  const X=9.4,Z=5.7,h=6.2;B.box(0,-1.6,0,X*2+2,1.75,Z*2+2.2,A,shade(c0,.8),{skip:'b'});
  wall(-X,Z,-3,Z,h,2);wall(3,Z,X,Z,h,2);wall(X,-Z,3,-Z,h,2);wall(-3,-Z,-X,-Z,h,2);wall(-X,-Z,-X,Z,h,3);wall(X,Z,X,-Z,h,3,0,false);
  // transept fronts with gables
  const gab=(p,q,hh,rise,door)=>{const f=face(p,q),L2=f.len;archBay(B,f.F,0,L2,0,hh,{w:door?1.5:1.0,b:door?.15:2.4,spring:door?2.4:5.2,k:1,d:.45,lay:A,col:c0,back:door?L.door:L.window,trim:A,trimCol:c1,tw:.34,n:6});if(door)archBay(B,(u,y,d=0)=>f.F(u,y,d+.02),L2/2-1,L2/2+1,4.4,6.9,{w:.7,b:4.7,spring:6,k:1,d:.3,lay:A,col:c0,back:L.window,trim:A,trimCol:c1,tw:.2,n:4});B.tri(f.F(0,hh),f.F(L2,hh),f.F(L2/2,hh+rise),A,c0);band(B,f.F,0,L2,hh-.25,.25,.12,A,c1);for(const[a,b]of[[f.F(-.25,hh-.05,.22),f.F(L2/2,hh+rise+.1,.22)],[f.F(L2+.25,hh-.05,.22),f.F(L2/2,hh+rise+.1,.22)]])B.beam(a,b,.45,.24,A,c1);B.kind='opaque'};
  const hw=3,ht=8.6,rs=2.1,zt=Z+.7;gab([-hw,zt],[hw,zt],ht,rs,true);gab([hw,-zt],[-hw,-zt],ht,rs,false);for(const s of[1,-1]){B.quad(...(s>0?[[hw,0,zt],[hw,0,Z],[hw,ht,Z],[hw,ht,zt]]:[[-hw,0,Z],[-hw,0,zt],[-hw,ht,zt],[-hw,ht,Z]]),A,c0);B.quad(...(s>0?[[hw,0,-Z],[hw,0,-zt],[hw,ht,-zt],[hw,ht,-Z]]:[[-hw,0,-zt],[-hw,0,-Z],[-hw,ht,-Z],[-hw,ht,-zt]]),A,c0);B.quad(...(s>0?[[hw,h,Z],[hw,h,-Z],[hw,ht,-Z],[hw,ht,Z]]:[[-hw,h,-Z],[-hw,h,Z],[-hw,ht,Z],[-hw,ht,-Z]]),A,c0)}
  gab([X,hw],[X,-hw],ht,rs,false);gab([-X,-hw],[-X,hw],ht,rs,true);for(const s of[1,-1])for(const e of[1,-1]){const q=[[e*X,h,s*hw],[e*3,h,s*hw],[e*3,ht,s*hw],[e*X,ht,s*hw]];if(s*e>0)q.reverse();const q2=[q[1],q[0],q[3],q[2]];B.quad(...(s*e>0?q2.reverse():q2).slice().reverse(),A,c0);B.quad(...q2,A,c0)}
  // roofs
  const rf=(a,b,c,d)=>{B.quad(a,b,c,d,...R);B.quad(d,c,b,a,L.planks,0x5a4030)};const e=.4;for(const s of[1,-1]){rf(...(s>0?[[-X-e,ht-.1,hw+e],[X+e,ht-.1,hw+e],[X+e,ht+rs,0],[-X-e,ht+rs,0]]:[[X+e,ht-.1,-hw-e],[-X-e,ht-.1,-hw-e],[-X-e,ht+rs,0],[X+e,ht+rs,0]]));rf(...(s>0?[[hw+e,ht-.1,zt+e],[hw+e,ht-.1,-zt-e],[0,ht+rs,-zt-e],[0,ht+rs,zt+e]]:[[-hw-e,ht-.1,-zt-e],[-hw-e,ht-.1,zt+e],[0,ht+rs,zt+e],[0,ht+rs,-zt-e]]));for(const q of[1,-1]){const a=[q*(X+e),h-.05,s*(Z+e)],b=[q*3,h-.05,s*(Z+e)],c=[q*3,h+1.5,s*hw],d=[q*(X+e),h+1.5,s*hw];rf(...(s*q>0?[b,a,d,c]:[a,b,c,d]))}}
  // drum with blind arcade, slit windows and tall stone cone
  const r=2.55,yb=ht+.6,n=12;B.box(0,ht-.6,0,5.6,2.2,5.6,A,c0);B.at(0,0,0,0,B=>{for(let k=0;k<n;k++){const a0=k/n*6.283,a1=(k+1)/n*6.283,p=[Math.cos(a1)*r,Math.sin(a1)*r],q=[Math.cos(a0)*r,Math.sin(a0)*r],f=face(p,q);archBay(B,f.F,0,f.len,yb+1,yb+6.2,{w:.5,b:yb+2.3,spring:yb+4.9,k:1,d:.25,lay:A,col:c0,back:k%2?L.window:A,backCol:k%2?0xffffff:shade(c0,.85),trim:A,trimCol:c1,tw:.17,n:4});band(B,f.F,-.03,f.len+.03,yb+5.95,.3,.2,A,c1);band(B,f.F,0,f.len,yb+1,.25,.1,A,c1);const t=f.F(0,0,.05);B.box(t[0],yb+1.2,t[2],.16,4.7,.16,A,c1)}
   for(let k=0;k<n;k++){const a0=k/n*6.283,a1=(k+1)/n*6.283,R2=r+.42,P=(a,q,y)=>[Math.cos(a)*q,y,Math.sin(a)*q];B.quad(P(a1,R2,yb+6.2),P(a0,R2,yb+6.2),P(a0,.12,yb+11.2),P(a1,.12,yb+11.2),R[0],shade(R[1],k%2?1:.93));B.quad(P(a0,R2,yb+6.2),P(a1,R2,yb+6.2),P(a1,r-.1,yb+6.2),P(a0,r-.1,yb+6.2),A,shade(c0,.6))}});
  B.box(0,yb+11,0,.3,.35,.3,A,c1);B.box(0,yb+11.3,0,.09,1.5,.09,L.metal,0xe0b860);B.box(0,yb+12.1,0,.75,.09,.09,L.metal,0xe0b860,{skip:''});
  // apse
  const m=8,ra=2.7;for(let k=0;k<m;k++){const a0=-Math.PI/2+k/m*Math.PI,a1=a0+Math.PI/m,p=[X+Math.cos(a1)*ra,Math.sin(a1)*ra],q=[X+Math.cos(a0)*ra,Math.sin(a0)*ra],f=face(p,q);archBay(B,f.F,0,f.len,0,5.6,{w:.6,b:1.6,spring:4,k:1,d:.2,lay:A,col:c0,back:k===3||k===4?L.window:A,backCol:k===3||k===4?0xffffff:shade(c0,.85),trim:A,trimCol:c1,tw:.12,n:4});band(B,f.F,0,f.len,5.35,.3,.18,A,c1);B.quad([p[0]+Math.cos(a1)*.3,5.6,p[1]+Math.sin(a1)*.3],[q[0]+Math.cos(a0)*.3,5.6,q[1]+Math.sin(a0)*.3],[X,7.6,0],[X,7.6,0],...R)}});
 C.box('stone',cx,y0-2,cz,20.8,2.15,13.6,ry);C.box('stone',cx,y0,cz,18.8,8,11.4,ry);C.box('stone',cx,y0+8,cz,6,12,6,ry);const ex=9.4+1.2;C.box('stone',cx+ax[0]*ex,y0,cz+ax[1]*ex,2.6,6,5,ry)}
