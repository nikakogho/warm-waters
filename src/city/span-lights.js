// Overhead span lights on side streets. Only bridge facing walls that
// actually exist and can carry the wire above a truck on both sides.
import {L} from '../world/textures.js';
import {buildings} from '../world/frontage-data.js';
import {lanes} from '../world/lanes-data.js';

export function spanLights(B,height,lights){
 const walls=[],dark=0x29252a;
 for(const [,floors,,ring] of buildings){
  const top=Math.max(...ring.map(([x,z])=>height(x,z)))+3.2*floors;
  for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
   walls.push({x,z,dx:u-x,dz:v-z,top})
  }
 }
 let count=0;
 for(const {points} of lanes){
  let at=24;
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[u,v]=points[i],d=Math.hypot(u-a,v-b);
   const dx=(u-a)/d,dz=(v-b)/d;
   for(;at<d;at+=31){
    const x=a+dx*at,z=b+dz*at;
    if(lights.some(([f,,g])=>(x-f)**2+(z-g)**2<19*19))continue;
    let left,right;
    for(const w of walls){
     const r=(x-w.x)*dx+(z-w.z)*dz,k=w.dx*dx+w.dz*dz;
     if(Math.abs(k)<.01)continue;
     const t=r/k;
     if(t<0||t>1)continue;
     const j=(w.z+w.dz*t-z)*dx-(w.x+w.dx*t-x)*dz;
     if(j<0&&j> -19&&(!left||left.j<j))left={j,top:w.top};
     if(j>0&&j<19&&(!right||right.j>j))right={j,top:w.top}
    }
    if(!left||!right)continue;
    const anchor=({j,top})=>{
     const f=x-j*dz,g=z+j*dx,h=height(f,g);
     if(top-h<6)return;
     return [f,Math.min(h+6.8,top-.3),g]
    };
    const l=anchor(left),r=anchor(right);
    if(!l||!r)continue;
    const center=[x,height(x,z)+5.18,z];
    lights.push(Object.assign(center,{overhead:true}));
    for(const w of [l,r]){
     let prev=w;
     for(let k=1;k<=4;k++){
      const t=k/4;
      const next=[w[0]+(x-w[0])*t,w[1]+(center[1]+.5-w[1])*t-.84*t*(1-t),w[2]+(z-w[2])*t];
      B.beam(prev,next,.041,.041,L.metal,dark);
      prev=next
     }
    }
    B.lathe(x,center[1]+.265,z,[[.42,0],[.42,.045],[.115,.16],[.07,.36]],8,L.metal,0x34524f);
    B.lathe(x,center[1]-.305,z,[[.12,0],[.22,.03],[.22,.075]],6,L.metal,dark);
    count++
   }
   at-=d
  }
 }
 return count
}
