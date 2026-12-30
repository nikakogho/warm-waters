import {L} from '../world/textures.js';
import {bough,planeTree} from './street-trees.js';
import {rng} from '../world/geo.js';
import {shade} from '../world/batch.js';

// Foot traffic fans out from the mouths of each court to the neighbouring
// pavement. Maintain the existing grass as the base beneath both paths.
export function orchard(B,t){
 const {at,gates,slim,kerb}=t;
 const R=rng(t.id==='besiki'?51:slim?97:411);
 const cover=rng(314+t.start),forms=rng(5527+t.start);
 const garden=t.id==='lermontovi',leaf=garden?0xc2db94:slim?0xb8c88c:0xbfd9a7;
 const v=(x,d,lift=.029)=>[x,at(d,x).y+lift,-d];
 const distance=(x,d)=>{const p=at(d,x);return kerb(p.x,p.z)};
 const cards=(fn)=>{B.kind='cutout';fn();B.kind='opaque'};
 const patch=(x,d,w,h,color,layer)=>{
  const a=v(x,d),b=v(x,d+h),c=v(x+w,d+h),e=v(x+w,d);
  B.quad(a,e,c,b,layer,color,{uv:[0,0,w*.6,0,w*.6,h*.6,0,h*.6]})
 };
 function plant(x,d,r,layer){
  // Open the pair into uneven sprays. An upturned normal on the tips
  // lets sun catch the top growth while the roots remain shaded.
  const roll=forms()*Math.PI;
  for(let k=0;k<2;k++){
   const a=roll+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
   // The flower layer fills its full base. Pair a narrower flower stem
   // with a green spray so the foot of the hedge has a natural outline.
   const bloom=layer===L.flowers&&k===1;
   const height=r*(1.09+.66*forms()),lean=(forms()-.5)*r*.84;
   const edge=(sign,top)=>{
    const w=sign*r*(bloom?(top?.73:.37):(top?.86:1)),sway=top?lean:0;
    return v(x+c*w-s*sway,d+s*w+c*sway,(top?height:0)-.055)
   };
   const nrm=[[-.8*c,.6,.8*s],[.8*c,.6,-.8*s],[.6*c,.8,-.6*s],[-.6*c,.8,.6*s]];
   B.card(edge(-1,false),edge(1,false),edge(1,true),edge(-1,true),bloom?L.flowers:L.shrubLeaf,
    shade(leaf,.82+.39*forms()),{ln:true,nrm,ao:[.32,.32,1,1],wind:[0,0,.27,.27]})
  }
 }
 // Pollarded plane trees growing alongside the masonry. Their bases are
 // embedded in the existing brick pillars. Branches start well overhead.
 function tree(x,d,h){
  const y=at(d,x).y,side=Math.sign(x);
  const root=[x,y-.43,-d],crotch=[x+side*.24,y+2.42,-d];
  B.beam(root,crotch,.32,.32,L.bark,0xb8ac98);
  // Build three overlapping fans around the actual branch tips. Pitch
  // the outer sprays away from each fork, with narrower hanging skirts.
  for(let i=0;i<3;i++){
   const p=[x+side*(1.29+i*.53),y+h*(i===1?.72:.53+.057*i),-d+(i-1)*1.68];
   const tip=[p[0]+side*(i===1?.37:1.03),p[1]+1.1,p[2]+.32];
   bough(B,crotch,p,tip,.13);
   cards(()=>{
    const spin=cover()*6.28;
    // Two short sprays at each elbow use the faces saved by tapering
    // the limb. Keep the same RNG stream for the plantings along the path.
    for(let j=0;j<17;j++){
     const a=j*2.4+spin,c=Math.cos(a),s=Math.sin(a);
     // Grow a tier of low skirts, a sideways fan and an open leader.
     // Each stem starts inside the canopy. Broad ends sticking past
     // the canopy were particularly apparent when looking up the path.
     const elbow=j>=15,tier=elbow?1:Math.floor(j/5),f=tier*.5;
     const spread=elbow?.89:.75+.45*cover(),w=elbow?.62:.69+.25*cover();
     const length=elbow?1.47:1.52+.62*cover();
     const rise=(tier===0?-.76:tier===1?.65:.91)+.08*Math.sin(a*3);
     const out=Math.sqrt(1-rise*rise),reach=length*out;
     const origin=elbow?p:tip,offset=tier===1?.39:.31;
     const X=origin[0]+c*offset,Y=origin[1]-(tier===0?-.31:tier===1?.78:.22),Z=origin[2]+s*offset;
     const point=(b,t)=>{
      const radius=reach*t*spread,width=b*w*(1.24-.37*t);
      return [X+c*radius-s*width,Y+rise*length*t,Z+s*radius+c*width]
     };
     const normal=(b,t)=>{
      const nx=c*(.28+.61*out*t)-s*b*.43,ny=.31+t*(.24+rise*.62),nz=s*(.28+.61*out*t)+c*b*.43;
      const l=Math.hypot(nx,ny,nz);
      return [nx/l,ny/l,nz/l]
     };
     B.card(point(-1,0),point(1,0),point(1,1),point(-1,1),L.plane,
      shade(leaf,elbow?.67:(.71+.36*f)*(.8+.37*cover())),{wind:[0,0,.46,.46],ao:[.54,.54,1,1],ln:true,
       nrm:[normal(-1,0),normal(1,0),normal(1,1),normal(-1,1)]})
    }
   })
  }
 }
 // Continue the visible park beyond the ribbon fence. Here the trunks
 // are outside the playable area and do not require new collision.
 const park=garden?[[18,26],[19,38],[25,46]]:slim?[]:[[29,28],[19,32],[21,40],[27,48]];
 for(const [x,d] of park){
  const y=at(d,x).y;
  if(distance(x,d)>36&&Number.isFinite(y))planeTree(B,null,x,y-.35,-d,9.3+(d%3),d)
 }
 gates.forEach(({d,w,y},i)=>{
  const approach=i?-1:1;
  for(const sign of [-1,1]){
   if(!slim||sign>0)tree(sign*(w-.055),d-approach*1.26,7.15+R()*2.2);
   // Low crossed sprays break up the lawn without blocking the gate.
   cards(()=>{
    for(let j=0;j<8;j++){
     const x=sign*(2.9+cover()*9.2),d0=d-approach*(2.1+cover()*9.6);
     const r=distance(x,d0);
     if(r<15.44||r>32)continue;
     plant(x,d0,.37+cover()*.35,cover()<.16?L.flowers:L.shrubLeaf)
    }
   });
   // Gravel apron at the threshold, with an inlaid stone border.
   for(let j=0;j<3;j++){
    const D=d-(i?-2-1.5*j:3.5+1.5*j);
    for(let k=0;k<3;k++){
     const X=sign*(1.6+k*1.42);
     if(distance(X,D)<12.4)continue;
     patch(X-(sign<0?1.42:0),D,1.42,1.5,k===2?0xcdb59a:0xe4caae,k===2?L.ashlar:L.pavers)
    }
   }
   // Branch paths curve back to pavement. Stop where an actual street
   // begins. A soft planting strip remains traversable on either side.
   let last;
   const run=slim?6:11;
   for(let j=0;j<=run;j++){
    const X=sign*(4.48+j*1.33),D=d-approach*(3.9+.24*j+.043*j*j);
    if(distance(X,D)<14)break;
    const a=v(X,D+.68,.042),b=v(X,D-.68,.042);
    if(last){
     const [p,q]=last;
     const seq=sign>0?[p,q,b,a]:[q,p,a,b];
     B.quad(...seq,L.gravel,0xcfb594)
    }
    last=[a,b];
    cards(()=>{
     for(const o of [-1,1]){
      const m=X+R()*.45,k=D+o*(1.28+R()*.55);
      if(distance(m,k)<15.5||distance(m,k)>33.2)continue;
      plant(m,k,.47+R()*.38,j%3===0?L.flowers:L.shrubLeaf)
     }
    })
   }
  }
 })
}
