// Cut coping on the breached stretch of the Narikala lookout. Build only
// the ten mapped sections around the player. Collision stays in narikala.js.
import {L} from './textures.js';
import {hash} from './geo.js';

const stone=[0xfff1dc,0xece0ce,0xffead0,0xe4d4c2,0xfbf0dc];

// Faded ochre route stencil on the single broad cap facing the starting
// overlook. Its left chevron follows the wall back to the cable anchor.
// Printed on the pitched crown, clear of both the bevel and the mortar.
function rider(B,h,slope){
 const p=(u,v,lift=.004)=>{
  const x=-.98*u-.20*v,z=-.20*u+.98*v;
  return [x,h+slope*z+lift,z]
 };
 const amber=0xe3a442,ink=0x392d23;
 B.quad(p(-.282,-.225,.002),p(.282,-.225,.002),p(.282,.225,.002),p(-.282,.225,.002),
  L.concrete,amber,{age:.86});
 function stroke(x,y,X,Y,w){
  const r=w/(2*Math.hypot(X-x,Y-y)),u=(y-Y)*r,v=(X-x)*r;
  B.quad(p(x-u,y-v),p(X-u,Y-v),p(X+u,Y+v),p(x+u,y+v),L.paint,ink)
 }
 // Cable and sliding trolley, with the rider hanging below it.
 stroke(-.067,.184,.252,.108,.016);
 stroke(.015,.151,.094,.132,.04);
 stroke(.051,.128,.118,.062,.024);
 stroke(.12,.073,.062,-.008,.034);
 stroke(.05,.007,.016,-.102,.056);
 stroke(.008,-.094,.142,-.069,.042);
 stroke(.13,-.08,.214,-.158,.041);
 stroke(.191,-.164,.236,-.149,.024);
 const head=i=>p(.021+.041*Math.cos(i*Math.PI/4),.056+.041*Math.sin(i*Math.PI/4));
 for(let i=0;i<8;i+=2)B.quad(p(.021,.056),head(i),head(i+1),head(i+2),L.paint,ink);
 for(const s of [-1,1])stroke(-.232,-s*.012,-.124,s*.111,.044)
}

// Two broken corners, separate bevel facets and a slightly pitched crown.
// Use one continuous piece of the rock scan across the top and roll it
// down each side instead of laying a miniature brick wall on each slab.
function block(B,w,h,d,seed,marked=false){
 const R=n=>hash(seed,n,23);
 const a=w*.5,b=d*.5,p=.035+.072*R(1),q=.024+.059*R(2);
 const footprint=[[-a+p,b],[a,b],[a,-b+q],[a-q,-b],[-a,-b],[-a,b-p]];
 const base=[],edge=[],top=[],tint=stone[Math.floor(R(3)*stone.length)];
 const u=R(6),v=R(7),slope=(R(4)-.5)*.026;
 for(const [i,[x,z]] of footprint.entries()){
  const y=h+slope*z,wear=.013+.021*R(10+i);
  base.push([x,0,z]);
  edge.push([x,y-wear,z]);
  top.push([x-Math.sign(x)*wear,y,z-Math.sign(z)*wear])
 }
 const face=(points,nx,nz,ao)=>{
  const uv=points.flatMap(([x,y,z])=>[u+.48*(x+nx*(h-y)),v+.48*(z+nz*(h-y))]);
  B.quad(...points,L.rock,tint,{uv,ao})
 };
 for(let i=0;i<6;i++){
  const j=(i+1)%6,dx=base[j][0]-base[i][0],dz=base[j][2]-base[i][2],len=Math.hypot(dx,dz);
  face([base[i],base[j],edge[j],edge[i]],-dz/len,dx/len,[.48,.48,.86,.86]);
  face([edge[i],edge[j],top[j],top[i]],-dz/len,dx/len,[.86,.86,1,1])
 }
 face([top[0],top[1],top[2],top[3]],0,0);
 face([top[3],top[4],top[5],top[0]],0,0);
 if(marked)rider(B,h,slope);
}

export function parapet(B,x,z,ry,len,base,top,th,tint,seed,raised){
 // Keep the overlapping rubble backing at each joint. The courses above
 // it meet on the true survey endpoints, without a half-metre overlap.
 B.box(x,base,z,len+.5,top-base-.087,th,L.rubble,tint,{ry,ao:.62,topColor:0x716658});
 B.at(x,top,z,ry,()=>{
  const count=Math.max(1,Math.round(len/.76)),pitch=len/count;
  let left=-len*.5;
  for(let i=0;i<count;i++){
   const k=seed*11+i;
   const right=i===count-1?len*.5:left+(len*.5-left)/(count-i)+(hash(k,2)-.5)*pitch*.26;
   const mid=(left+right)*.5;
   const marked=right-left>.9&&Math.hypot(x+mid*Math.cos(ry)+116.76,z-mid*Math.sin(ry)-20.24)<.05;
   B.at(mid,-.167,0,0,()=>block(B,right-left-.012,.156+.02*hash(k,3),th+.06+.025*hash(k,4),k,marked));
   left=right
  }
 });
 if(raised)B.at(x+.2,top-.048,z,ry+.2,()=>block(B,(len+.5)*.4,.278,th*.8,seed*11+9))
}
