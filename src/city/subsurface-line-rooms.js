import {L} from '../world/textures.js';

// Local metres from the track. Both work halls have two exits to the platform.
export function buildLineRooms(B,C,l){
 const o=l.at(0,0,0),walls=[];
 const cream=0xc9bda1,iron=0x3c4949,green=0x35766f,clay=0xa55235,brass=0xe9ae44;
 const box=(x,y,z,w,h,d,color,layer=L.paint,em=0)=>B.box(x,y,z,w,h,d,layer,color,{skip:'',ao:.78,em});
 function body(x,y,z,w,h,d,surface='stone'){
  const p=l.at(x,z,y);
  C.box(surface,p.x,p.y,p.z,w,h,d);
  if(y===1)walls.push([x,z,w,d])
 }
 function block(x,z,w,h,d,color,layer=L.concrete,surface='stone'){
  body(x,1,z,w,h,d,surface);
  box(x,1,z,w,h,d,color,layer)
 }
 body(-10,.8,16.5,100,.2,19);
 body(-10,5.6,16.5,100,.18,19,'ceiling');
 for(const [x,w,tint] of [[-32.5,55,green],[17.5,45,clay]]){
  box(x,.8,16.5,w,.2,19,x<0?0x988b74:0x887967,x<0?L.pavers:L.concrete);
  box(x,5.6,16.5,w,.18,19,0x978975,L.concrete);
  block(x,26,w,4.6,.36,cream);
  box(x,1,25.8,w,.29,.05,iron);
  box(x,3.83,25.8,w,.24,.05,tint);
  box(x,4.84,25.47,w,.13,.13,iron,L.metalWorn);
  for(let a=x-w/2+5;a<x+w/2;a+=10){
   box(a,5.32,16.5,.32,.28,18.8,iron,L.metalWorn);
   for(const z of [11.4,21]){
    box(a,5.21,z,.48,.11,3.27,iron,L.metal);
    for(const s of [-1,1])box(a+.12*s,5.14,z,.09,.07,3,x<0?0xe2ffef:0xffe6b9,L.paint,.86)
   }
  }
 }
 for(const x of [-59.82,-5,39.82]){
  block(x,16.5,.36,4.6,19,cream);
  box(x,1,16.5,.39,.31,18.9,iron);
  box(x,3.83,16.5,.39,.24,18.9,x<0?green:clay)
 }
 for(const x of [-48,-16,16,32]){
  const tint=x<0?green:clay;
  for(const s of [-1,1]){
   box(x+s*2.08,1,7.3,.16,3.14,.18,tint);
   box(x+s*1.65,1.002,9.8,.08,.006,5.2,brass)
  }
  box(x,4,7.3,4.28,.25,.18,tint);
  box(x,4.055,7.41,1.58,.1,.054,0xe1ffcf,L.paint,.86);
  for(let i=0;i<(x<0?1:2);i++)box(x-1.73+i*.2,4.03,7.41,.095,.19,.04,cream)
 }
 // Platform wall leaves a seven-metre opening over the sill.
 body(-35.5,2,7.12,7,1.5,.045,'glass#line-weigh');
 for(const x of [-39,-37.25,-35.5,-33.75,-32])box(x,2,7.12,.074,1.5,.16,iron,L.metal);
 for(const y of [2,3.44])box(-35.5,y,7.12,7,.06,.39,iron,L.metal);
 block(-35,7.95,1.6,2,.5,green,L.metal,'metal');
 box(-35,2.97,7.95,1.65,.05,.52,iron,L.metal);
 function desk(x,z,w,d){
  body(x,1,z,w,1,d,'wood');
  box(x,1.9,z,w,.1,d,0xb89066,L.planks);
  box(x,1.19,z,w-.2,.71,d-.15,green,L.metal);
  for(const s of [-1,1])box(x+s*(w/2-.1),1,z,.087,.9,d-.05,iron,L.metal);
  for(const y of [1.38,1.67])for(const s of [-1,1])box(x,y,z+s*(d/2-.06),.34,.038,.068,cream,L.metal)
 }
 desk(-24,20,1.5,.65);
 desk(10,15,2,.9);
 function crate(x,z,w,h,d){
  block(x,z,w,h,d,0x98754e,L.planks,'wood');
  for(const s of [-1,1]){
   box(x+s*(w/2-.14),1,z,.08,h+.008,d+.03,iron,L.metalWorn);
   box(x,1.14,z+s*d/2,w,.13,.046,0xceb086,L.woodTrim)
  }
 }
 crate(34,20,1.6,1.1,1.4);
 crate(31,19,1.6,2.05,2);
 for(const x of [2,4,6,8])crate(x,24,1.91,x===4?2.4:1.2,1.6);
 // Tall switchgear screens the scale. The second bank shields the rear
 // approach while leaving a complete loop for the weigh room guard.
 function bank(x,z,count){
  block(x,z,.8*count,2.3,1,iron,L.metalWorn,'metal');
  for(let i=0;i<count;i++){
   const a=x+.8*(i-(count-1)/2);
   box(a,1.14,z,.758,2.09,1.03,green,L.metalWorn);
   box(a,2.6,z,.42,.24,1.05,iron,L.metal);
   box(a,2.65,z,.31,.12,1.065,i%3?0xb2deaf:brass,L.paint,.46);
   box(a+.25,1.94,z,.042,.28,1.11,cream,L.metal);
   for(let k=0;k<3;k++)box(a,1.34+k*.08,z,.45,.034,1.05,iron)
  }
 }
 bank(-33,11,3);
 bank(-40,18,8);
 bank(-22,23,6);
 bank(-11,14,5);
 for(const x of [-56,-52]){
  block(x,19,2.8,2.32,6.4,iron,L.metalWorn,'metal');
  for(const y of [1.25,2.91])box(x,y,19,2.84,.12,6.44,brass,L.metal);
  for(let k=-2;k<=2;k++)box(x,1.25,19+k*1.19,2.88,1.75,.094,green,L.metal)
 }
 // Vertical stone slabs in steel cradles beside the restoration desk.
 for(const [x,z] of [[13,17],[1,13],[23,11]]){
  block(x,z,1.5,2.25,5.2,0xa79982,L.concrete);
  for(const k of [-1,0,1])box(x+.49*k,3.25,z,.39,.13,5.15,k?cream:0x87918d,L.concrete);
  for(const k of [-1,1])box(x,1,z+2*k,1.58,2.44,.11,clay,L.metalWorn);
  box(x,1,z,1.62,.2,5.25,iron,L.metal)
 }
 return {walls,inside:(x,z)=>x>=o.x-60&&x<=o.x+40&&z>=o.z+7&&z<=o.z+26}
}
