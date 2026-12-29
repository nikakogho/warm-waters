import {L} from '../world/textures.js';
import {planeTree} from './street-trees.js';
import {rng} from '../world/geo.js';
import {shade} from '../world/batch.js';

// Foot traffic fans out from the mouths of each court to the neighbouring
// pavement. Maintain the existing grass as the base beneath both paths.
export function orchard(B,t){
 const {at,gates,slim,kerb}=t;
 const R=rng(t.id==='besiki'?51:slim?97:411);
 const cover=rng(314+t.start);
 const garden=t.id==='lermontovi',leaf=garden?0xc2db94:slim?0xb8c88c:0xbfd9a7;
 const v=(x,d,lift=.029)=>[x,at(d,x).y+lift,-d];
 const distance=(x,d)=>{const p=at(d,x);return kerb(p.x,p.z)};
 const n=[0,1,0],nrm=[n,n,n,n];
 const cards=(fn)=>{B.kind='cutout';fn();B.kind='opaque'};
 const patch=(x,d,w,h,color,layer)=>{
  const a=v(x,d),b=v(x,d+h),c=v(x+w,d+h),e=v(x+w,d);
  B.quad(a,e,c,b,layer,color,{uv:[0,0,w*.6,0,w*.6,h*.6,0,h*.6]})
 };
 function plant(x,d,r,layer){
  const H=at(d,x).y-.045;
  for(let k=0;k<2;k++){
   const a=k*1.571+x,z=r*Math.cos(a),u=r*Math.sin(a),h=H+1.24*r;
   B.card([x-z,H,-d-u],[x+z,H,-d+u],[x+z,h,-d+u],[x-z,h,-d-u],layer,shade(leaf,.74+.25*cover()),{nrm,ao:[.35,.35,1,1],wind:[0,0,.27,.27]})
  }
 }
 // Pollarded plane trees growing alongside the masonry. Their bases are
 // embedded in the existing brick pillars. Branches start well overhead.
 function tree(x,d,h){
  const y=at(d,x).y,side=Math.sign(x);
  const limb=(a,b,r)=>B.beam(a,b,r,r,L.bark,0xe7c59b);
  const root=[x,y-.43,-d],crotch=[x+side*.24,y+2.42,-d];
  limb(root,crotch,.32);
  for(let i=0;i<3;i++){
   const p=[x+side*(1.38+i*.54),y+h*(.56+i*.052),-d+(i-1)*1.74];
   limb(crotch,p,.16);
   limb(p,[p[0]+side*.89,p[1]+1.25,p[2]+.32],.075)
  }
  cards(()=>{
   for(let i=0;i<36;i++){
    const a=i*2.4,co=Math.cos(a),si=Math.sin(a),f=(i+.4)/36;
    const span=(.38+.62*Math.sin(Math.PI*f))*(1.45+cover()*1.75);
    const X=x+side*2.64+co*span,Y=y+h*.48+f*4.22,Z=-d+si*span;
    const w=1.04+cover()*.42,u=.28+f*.86;
    B.card([X-si*w,Y-w,Z+co*w],[X+si*w,Y-w,Z-co*w],
     [X+si*w+co*u,Y+w,Z-co*w+si*u],[X-si*w+co*u,Y+w,Z+co*w+si*u],
     L.plane,shade(leaf,(.39+.64*f)*(.7+.44*cover())),{wind:[0,0,.46,.46],ao:[.61,.61,1,1],nrm})
   }
  })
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
   // Rough ground at the edge of a court. Keep the route through the
   // gate clear and sample both corners of each clump on sloping lots.
   cards(()=>{
    for(let j=0;j<26;j++){
     const x=sign*(2.9+cover()*9.2),d0=d-approach*(2.1+cover()*9.6);
     const r=distance(x,d0);
     if(r<15.07||r>32)continue;
     const layer=cover()<.16?L.weeds:cover()<.18?L.dry:L.blades;
     const tint=shade(0xe4dda1,.63+cover()*.48);
     const width=.21+cover()*.31,h=.17+cover()*.34;
     const a=cover()*Math.PI,dx=Math.sin(a)*width,dz=Math.cos(a)*width;
     const l=v(x-dx,d0-dz,-.045),b=v(x+dx,d0+dz,-.045);
     B.card(l,b,[b[0],b[1]+h,b[2]],[l[0],l[1]+h,l[2]],layer,tint,
       {ao:[.36,.36,1,1],nrm,wind:[0,0,.27,.27]})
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
