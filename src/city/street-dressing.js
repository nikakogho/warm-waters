// The open ground on the walk from the baths to Freedom Square: small public gardens instead of bare lawn, and the worn
// asphalt between them. Trees, tufts and benches are instances of shared scans (world/scans.js); the rest is cheap boxes.
import {L} from '../world/textures.js';
import {rng,inside} from '../world/geo.js';
import {buildings} from '../world/frontage-data.js';
import {fortSites} from './fort-sites.js';
import {bench} from './pavement.js';

// x0, x1, z0, z1; kiosk x, z; benches: x, z. The kerb, the houses and the forts cut their own share out of it.
export const GARDENS=[
 {id:'besik',box:[-556,-527,-260,-224],kiosk:[-546,-233],benches:[[-545,-246],[-538,-252],[-541,-238]]},
 {id:'lermontov',box:[-760,-722,-328,-310],benches:[[-750,-321],[-738,-321]]},
 {id:'hall-north',box:[-767,-740,-501,-477],kiosk:[-760,-482],benches:[[-758,-492],[-757,-498]]},
 {id:'hall-front',box:[-795,-744,-545,-527],benches:[[-787,-539],[-765,-539]],low:true},
 {id:'liberty-east',box:[-752,-712,-611,-574],kiosk:[-728,-583],benches:[[-733,-590],[-741,-601],[-727,-600]]},
 {id:'liberty-south',box:[-796,-775,-660,-608],benches:[[-787,-622],[-790,-640]]}
];
const HALL=[-799,-753,-526,-501];   // City Hall with a margin, see survey-landmarks.js
const near=(p,x,z,r)=>{if(inside(p,x,z))return true;for(let i=0;i<p.length;i++){const [a,b]=p[i],[c,d]=p[(i+1)%p.length],u=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)));if(Math.hypot(x-a-u*(c-a),z-b-u*(d-b))<r)return true}return false};

// open(x,z,r): grass with nothing built within r. Everything stays behind the paving (15 m) and before the wall (34 m).
export function openGround(u){
 const forts=u.forts||fortSites(u);
 return (x,z,r=1)=>{
  const d=u.distance(x,z);
  return d>15.3+r&&d<33.6-r&&Number.isFinite(u.ground(x,z))&&!(x>HALL[0]-r&&x<HALL[1]+r&&z>HALL[2]-r&&z<HALL[3]+r)
   &&!forts.some(f=>Math.hypot(f.x-x,f.z-z)<30)&&!buildings.some(b=>near(b[3],x,z,r))}
}
export function gardenPlan(u){
 const open=openGround(u),trees=[],tufts=[],benches=[],kiosks=[],hedges=[];
 for(const g of GARDENS){
  const [x0,x1,z0,z1]=g.box,R=rng(Math.round(-x0*31-z0*7));
  const towards=(x,z)=>{let best=9e9,a=0;for(let i=0;i<24;i++){const t=i*Math.PI/12,d=u.distance(x+Math.sin(t)*3,z+Math.cos(t)*3);if(d<best){best=d;a=t}}return a};
  if(g.kiosk&&open(...g.kiosk,1.9)){const [x,z]=g.kiosk;kiosks.push({x,z,yaw:towards(x,z)})}
  for(const [x,z] of g.benches)if(open(x,z,1))benches.push({x,z,yaw:towards(x,z)});
  const clear=(x,z,r)=>kiosks.every(q=>Math.hypot(q.x-x,q.z-z)>r+2)&&benches.every(q=>Math.hypot(q.x-x,q.z-z)>r+.8);
  // trees in loose rows, none in front of the clock
  for(let z=z0+3;z<z1;z+=8.4)for(let x=x0+3;x<x1;x+=8.4){
   const X=x+(R()-.5)*3,Z=z+(R()-.5)*3,s=(g.low?.5:.72)+R()*.24,yaw=R()*6.283;
   if(R()<.85&&open(X,Z,2.4)&&clear(X,Z,1.4))trees.push({x:X,z:Z,s,yaw})
  }
  for(let i=0;i<Math.round((x1-x0)*(z1-z0)/9);i++){const x=x0+R()*(x1-x0),z=z0+R()*(z1-z0),s=1.2+R()*.9,yaw=R()*6.283;if(open(x,z,.3)&&clear(x,z,.4))tufts.push({x,z,s,yaw})}
  // a clipped hedge along the paving, open every third piece: that is how one walks in
  let n=0;
  for(let z=z0;z<z1;z+=.6)for(let x=x0;x<x1;x+=.6){
   if(Math.abs(u.distance(x,z)-16.9)>.35||!open(x,z,1.2)||!clear(x,z,1.9)||hedges.some(q=>Math.hypot(q.x-x,q.z-z)<2.55))continue;
   hedges.push({x,z,yaw:towards(x,z),gap:n++%3===2})
  }
 }
 return {trees,tufts,benches,kiosks,hedges:hedges.filter(q=>!q.gap)}
}
export function dressStreet(G,B,C,u){
 const H=u.ground,plan=u.gardens=gardenPlan(u),scan=G.scan||{put(){}};   // headless probes have no scans
 // Road-facing outlets in the grass beyond the public pavement. Keep
 // sight lines and the benches clear, and seat the foot into the grade.
 for(const [x,z,angle] of [[-555,-241,19],[-732,-328,11],[-736,-575,20],[-789,-608,19]]){
  const y=H(x,z)-.018;
  scan.put('hydrant',x,y,z,angle*Math.PI/12,1,{range:48});
  C.cyl('metal',x,y,z,.135,.8,8)
 }
 for(const q of plan.trees){const y=H(q.x,q.z)-.04;scan.put('linden',q.x,y,q.z,q.yaw,q.s,{range:260});C.cyl('wood',q.x,y-.2,q.z,.24*q.s+.05,3,6)}
 for(const q of plan.tufts)scan.put('grass_medium_02',q.x,H(q.x,q.z)-.02,q.z,q.yaw,q.s,{piece:'02_'+'cde'[Math.floor(q.yaw*7)%3],range:60,shadow:false});
 for(const q of plan.benches){
  const y=H(q.x,q.z);C.box('metal',q.x,y-.1,q.z,1.75,1,.55,q.yaw);
  B.with(1,()=>{slab(B,H,q,3.4,2.6);B.at(q.x,y+.03,q.z,q.yaw,()=>bench(B))})
 }
 for(const q of plan.hedges){
  const c=Math.cos(q.yaw)*1.22,s=Math.sin(q.yaw)*1.22,ends=[H(q.x-c,q.z+s),H(q.x+c,q.z-s)],y=Math.min(...ends)-.1,h=Math.max(...ends)-y+.62;
  B.with(1,()=>{
   B.at(q.x,y,q.z,q.yaw,()=>hedge(B,h,q))
  });C.box('grass',q.x,y,q.z,2.44,h,.62,q.yaw)
 }
 for(const q of plan.kiosks){
  const y=H(q.x,q.z);slab(B,H,q,5,4.6);C.box('metal',q.x,y-.4,q.z,2.7,3,2.1,q.yaw);
  B.at(q.x,y,q.z,q.yaw,()=>kiosk(B))
 }
}
// paving that follows the ground
function slab(B,H,q,w,d){
 const c=Math.cos(q.yaw),s=Math.sin(q.yaw),p=(a,b)=>{const x=q.x+a*c+b*s,z=q.z-a*s+b*c;return [x,H(x,z)+.03,z]},n=3;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=(i/n-.5)*w,e=((i+1)/n-.5)*w,b=(j/n-.5)*d+.4,f=((j+1)/n-.5)*d+.4;B.quad(p(a,f),p(e,f),p(e,b),p(a,b),L.pavers,0xcfc4aa)}
}
// shut for the duration: roller shutter down, awning still out
function kiosk(B){
 const green=0x7fb29c,cream=0xefe2c0;
 B.box(0,-.4,0,2.7,.65,2.1,L.ashlar,0xb5aa96);
 B.box(0,.25,0,2.6,2.2,2,L.planks,green,{top:L.tin,topColor:0x4d5b58});
 B.box(0,2.45,0,3.1,.12,2.5,L.tin,0x8b9a94,{skip:''});
 B.box(0,2.57,0,2.2,.16,1.6,L.tin,0x9aa8a2);
 B.quad([-1.05,1,1.02],[1.05,1,1.02],[1.05,2.1,1.02],[-1.05,2.1,1.02],L.corrugated,0xb9b4a6);
 B.box(0,.92,1.14,2.3,.07,.36,L.woodTrim,0xb37642);
 for(let i=0;i<8;i++){const a=-1.3+i*.325,b=a+.325,k=i%2?cream:0x9c3f36;B.quad([a,2.12,1.95],[b,2.12,1.95],[b,2.42,1.03],[a,2.42,1.03],L.cloth,k);B.quad([b,2.12,1.95],[a,2.12,1.95],[a,2.42,1.03],[b,2.42,1.03],L.cloth,k);B.quad([a,1.96,1.95],[b,1.96,1.95],[b,2.12,1.95],[a,2.12,1.95],L.cloth,k)}
 for(const s of [-1,1])B.at(s*1.31,1.2,0,s*Math.PI/2,()=>B.quad([-.6,0,0],[.6,0,0],[.6,.85,0],[-.6,.85,0],L.window,0x5f6d70,{uv:[0,0,1,0,1,1,0,1]}))
}

// Keep all 15 quads within the existing middle-distance batch. Shade a
// recessed core continuously over the shoulder, then let individual sprays
// define the silhouette along both flanks, both ends and the crown.
function hedge(B,h,q){
 const R=rng((Math.round(q.x*10)*137+Math.round(q.z*10))>>>0);
 const ring=(x,y,z)=>[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]];
 const base=ring(1.04,0,.19),top=ring(.98,h-.14,.16);
 for(const p of top)p[1]+=(R()-.5)*.09;
 const tone=R()<.5?0xabc291:0xa2ba8c;
 const roots=ring(.46,.23,.86),tips=ring(.28,.91,.30);
 for(let i=0;i<4;i++){
  const j=(i+1)%4,span=i%2?.75:4;
  B.quad(base[i],base[j],top[j],top[i],L.leaves,tone,{
   ln:true,nrm:[roots[i],roots[j],tips[j],tips[i]],ao:[.47,.47,.95,.95],
   uv:[0,0,span,0,span,1.2,0,1.2]
  })
 }
 B.quad(...top,L.leaves,tone,{ln:true,nrm:tips,uv:[0,0,4,0,4,.7,0,.7]});
 const kind=B.kind;B.kind='cutout';
 const spray=(x,z,w,dx,dz,y,lean,high)=>{
  const point=(side,r,v)=>[x+dz*side*w+dx*r,v,z-dx*side*w+dz*r];
  const n=[.5*dx,.866,.5*dz],up=[0,1,0],tip=y+.04+R()*.16;
  B.card(point(-1,0,high),point(1,0,high),point(1,lean,tip),point(-1,lean,tip-.06+R()*.12),
   L.shrubLeaf,R()<.5?0xd5dfab:0xbfd3a2,
   {ln:true,nrm:[n,n,up,up],ao:[.51,.51,1,1],wind:[0,0,.14,.14]})
 };
 for(const side of [-1,1]){
  for(let i=-1;i<=1;i++){
   const twist=(R()-.5)*.21;
   spray(i*.71,.235*side,.48+R()*.07,twist,side,h,.08,h*.05)
  }
  spray(1.08*side,0,.38,side,0,h-.06,.13,h*.07);
  spray(.51*side,-.17*side,.64,0,side,h+.05,.38,h-.25)
 }
 B.kind=kind
}
