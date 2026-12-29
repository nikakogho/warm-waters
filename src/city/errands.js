import {districtAt} from './occupation.js';
// Build once. Keep each original index in life.phases, including the
// redundant return leg of a joined walk. No road crossing or path search.
export function joinWalks(u,walks,crossings,fixtures){
 const clear=(x,z)=>{
  const v=u.distance(x,z);
  if(v<10.3||v>11.96)return false;
  if(fixtures.some(q=>(x-q.x)**2+(z-q.z)**2<((q.r??2.7)+.25)**2))return false;
  return !crossings.some(c=>[0,c.span].some(d=>(x-c.x-d*c.dx)**2+(z-c.z-d*c.dz)**2<4))
 };
 for(const w of walks){
  if(w.pair||w.joined||w.legs)continue;
  const x=w.x+w.span*w.dx,z=w.z+w.span*w.dz;
  let best=17,other;
  for(const q of walks){
   if(w===q||q.joined||q.legs||q.pair||q.dx*w.dx+q.dz*w.dz<.58)continue;
   const d=Math.hypot(q.x-x,q.z-z);
   if(d>=best||d<1||(q.x-x)*w.dx+(q.z-z)*w.dz<=0)continue;
   let ok=true;
   const n=Math.ceil(d*4);
   for(let i=0;i<=n;i++)if(!clear(x+(q.x-x)*i/n,z+(q.z-z)*i/n)){ok=false;break}
   if(ok){best=d;other=q}
  }
  if(!other)continue;
  const leg=(x,z,dx,dz,start,end)=>({x:x-dx*start,z:z-dz*start,dx,dz,end});
  const b=other,start=w.span+best,end=start+b.span;
  w.legs=[leg(w.x,w.z,w.dx,w.dz,0,w.span),
   leg(x,z,(b.x-x)/best,(b.z-z)/best,w.span,start),
   leg(b.x,b.z,b.dx,b.dz,start,end)];
  b.joined=true;
  if(w.phase>w.span)w.phase+=2*(end-w.span);
  w.span=end
 }
}

// A local origin for each leg lets avoidance, noise, culling and render
// all use the same distance along the walk, even on the return journey.
export function followLeg(w){
 const d=Math.min(w.phase,2*w.span-w.phase),l=w.legs;
 const at=d<=l[0].end?l[0]:d<=l[1].end?l[1]:l[2];
 w.x=at.x;w.z=at.z;w.dx=at.dx;w.dz=at.dz;w.district=districtAt({x:w.x+d*w.dx,z:w.z+d*w.dz},true)
}

export function shopStops(walks,shops){
 if(!shops?.length)return;
 for(const w of walks){
  if(w.joined||w.pair||w.cross)continue;
  let best=Infinity;
  for(const leg of w.legs??[w]){
   const start=leg===w.legs?.[2]?w.legs[1].end:0;
   if(leg===w.legs?.[1])continue;
   for(const shop of shops){
    const x=shop.x-leg.x,z=shop.z-leg.z;
    const d=leg.dx*x+leg.dz*z;
    if(d<start+2||d>(leg.end??w.span)-2)continue;
    const a=d*leg.dx-x,b=d*leg.dz-z,r=Math.hypot(a,b);
    if(r>6||r<1||a*shop.nx+b*shop.nz<r*.84)continue;
    const food=['bakery','wine','cafe'].includes(shop.trade),score=r+(food?0:4);
    if(score>=best)continue;
    w.shop={...shop,d,food};best=score
   }
  }
 }
}
