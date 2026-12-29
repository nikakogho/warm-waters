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
     for(let j=0;j<5;j++)strip(j*.18-.45,(j+1)*.18-.45,-.185,.185,j%2?0x211f1d:0xa59682)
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

// The wide avenues: long filled trenches, square repairs, sealed cracks, covers and oil under the parked row.
// Each place on the road gets its own, where the asphalt tile alone repeats every six metres.
// `reach`: only the walk to Freedom Square so far, the street has no more triangles to give (tools/ribbon-test.mjs).
export function avenueWear(B,roads,ground,kerb,reach=820){
 for(const road of roads.slice(0,1)){
  const R=rng(Math.round(road[0][0]*53)),L0=[0];for(let i=1;i<road.length;i++)L0.push(L0[i-1]+Math.hypot(road[i][0]-road[i-1][0],road[i][1]-road[i-1][1]));
  const total=L0.at(-1);let k=1;
  const at=(s,r)=>{while(k<road.length-1&&L0[k]<s)k++;while(k>1&&L0[k-1]>s)k--;const [x,z]=road[k-1],[a,b]=road[k],l=L0[k]-L0[k-1]||1,t=(s-L0[k-1])/l,dx=(a-x)/l,dz=(b-z)/l;return [x+(a-x)*t-dz*r,z+(b-z)*t+dx*r]};
  const p=(s,r,lift)=>{const [x,z]=at(s,r);return [x,(ground(x,z)??NaN)+lift,z]};
  const patch=(s,S,r,Q,layer,color,lift,o)=>{const c=[p(s,r,lift),p(s,Q,lift),p(S,Q,lift),p(S,r,lift)];if(c.every(v=>Number.isFinite(v[1])&&kerb(v[0],v[2])<9.7))B.quad(...c,layer,color,o)};
  for(let s=14;s<Math.min(reach,total-24);s+=13+R()*11){
   const kind=R(),r=-7+R()*13;
   // straight pieces only: a trench would break its back in a bend
   const [a0,b0]=at(s-1,0),[a1,b1]=at(s,0),[a2,b2]=at(s+19,0),[a3,b3]=at(s+20,0),turn=Math.abs((a1-a0)*(b3-b2)-(b1-b0)*(a3-a2));
   if(turn>.09&&kind<.86)continue;
   if(kind<.30){ // trench along the road, laid in lengths that follow the grade
    const w=.7+R()*.7,n=2+Math.floor(R()*5),tone=R()<.5?0x7d7670:0xcfc6ba;
    for(let i=0;i<n;i++){patch(s+i*3,s+i*3+3,r-.05,r+w+.05,L.asphalt,0x3a3532,.0125);patch(s+i*3,s+i*3+3,r,r+w,L.asphalt,tone,.0185)}
   }else if(kind<.46){ // and across it
    const w=.8+R()*.6,tone=R()<.6?0x857d76:0xc6bdb0;for(let i=-3;i<3;i++)patch(s,s+w,i*3,i*3+3,L.asphalt,tone,.0155)
   }else if(kind<.68){ // a square repair in a tar frame
    const l=1.6+R()*3,w=1.3+R()*1.8;patch(s-.06,s+l+.06,r-.06,r+w+.06,L.asphalt,0x3a3532,.0125);patch(s,s+l,r,r+w,L.asphalt,R()<.5?0x8b837b:0xd4cbbf,.0185)
   }else if(kind<.86){ // a crack that has been sealed
    let a=r;for(let i=0;i<9;i++){const b=a+(R()-.5)*.8,c=[p(s+i*.9,a,.016),p(s+i*.9,a+.07,.016),p(s+i*.9+.9,b+.07,.016),p(s+i*.9+.9,b,.016)];if(c.every(v=>Number.isFinite(v[1])&&kerb(v[0],v[2])<9.7))B.quad(...c,L.asphalt,0x37322f);a=b}
   }else{ // a cover in the lane
    const n=8,c=p(s,r,.02),q=i=>{const v=p(s+.36*Math.cos(i*Math.PI*2/n),r+.36*Math.sin(i*Math.PI*2/n),.02);return v};
    if(Number.isFinite(c[1])&&kerb(c[0],c[2])<9)for(const [a,b,d,e] of [[3,2,1,0],[4,3,0,7],[7,6,5,4]])B.quad(q(a),q(b),q(d),q(e),L.metalWorn,0x6a625a)
   }
  }
 }
}
