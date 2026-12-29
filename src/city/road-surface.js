import {L} from '../world/textures.js';
import {rng,vnoise} from '../world/geo.js';

// Shade shared vertices by position, so a clipped road triangle meets its
// neighbour without a change of tone. Runoff darkens the last metre.
export function asphaltLight({v:[x,,z],d}){
 const tone=.70+.42*vnoise(x*.087,z*.087,71)+.09*vnoise(x*.41,z*.41,83);
 return tone*(1-.43*Math.max(0,d-9)**2)
}

// Clipped pavement and lawn share the same position hash, so damp patches
// follow the verge through corners instead of restarting on every triangle.
export function vergeLight({v:[x,,z],d},lawn){
 const wet=vnoise(x*.23,z*.23,32);
 const tone=lawn?.57+.58*wet:.77+.32*wet;
 const edge=Math.max(0,1-Math.abs(d-15)/2);
 const gutter=Math.max(0,1-Math.abs(d-10)/1.3);
 return tone*(1-edge*(.17+.32*wet)-gutter*.24)
}

// Near detail only. All corners follow the same ground interpolant as the
// street. Individual repairs stay short to avoid bridging changes of grade.
export function streetRepairs(B,lanes,ground,kerb){
 for(const {points} of lanes){
  const random=rng(Math.round(points[0][0]*137));
  let next=18;
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[a,b]=points[i],length=Math.hypot(a-x,b-z);
   const dx=(a-x)/length,dz=(b-z)/length;
   const at=(t,r)=>[x+t*dx-r*dz,z+t*dz+r*dx];
   for(;next<length;next+=23+random()*15){
    const side=random()<.5?-1:1;
    // Skip junctions with the wider marked roads and the Kiacheli flare.
    if(kerb(...at(next,0))<5.48)continue;
    const p=(t,r,lift=.018)=>{
     const [u,v]=at(next+t,r);
     return [u,ground(u,v)+lift,v]
    };
    const edge=side*3.93;
    if(kerb(...at(next,edge))>9.39&&kerb(...at(next,side*5.5))>10.95){
     // The frame and slots meet edge to edge. Overlapping thin plates
     // shimmer at shallow viewing angles on the uphill approach.
     const strip=(t,T,r,R,color)=>B.quad(p(t,edge+r),p(t,edge+R),p(T,edge+R),p(T,edge+r),
      L.metalWorn,color,{ao:[.62,.86,1,.79]});
     strip(-.45,.45,-.28,-.185,0x756254);
     strip(-.45,.45,.185,.28,0x756254);
     for(let j=0;j<9;j++)strip(j*.1-.45,(j+1)*.1-.45,-.185,.185,j%2?0x211f1d:0xa59682)
    }
    // A utility trench and a torn lip. Vary the length, direction and age
    // independently of the asphalt tile. Keep the seam on a shared edge.
    const r=-side*(.66+random()*1.45),w=.28+random()*.48,l=.8+random()*1.15;
    const left=p(-l,r-w),right=p(l,r-w+.08);
    B.quad(left,p(.22-l,r+w),p(l-.07,r+w-.06),right,L.asphalt,random()<.6?0x897f75:0xc1b6a9,
     {ao:[.8,1,.97,.86]});
    B.quad(p(-l+.03,r-w-.065),left,right,p(l-.21,r-w+.045),L.asphalt,0x534b47)
   }
   next-=length
  }
 }
}
