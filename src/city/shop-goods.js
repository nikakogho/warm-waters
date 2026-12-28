// All dimensions are metres in a counter's local frame. Leave the middle
// 1.2 m clear for Homecoming and keep roomClock's vertex range separate.
import * as T from 'three';
import {goodsBatch,goodsAtlas} from './goods-batch.js';
import {bakery} from './goods-bread.js';
const steel=0x969b98,ivory=0xf7e6bf,coal=0x302d2b,brass=0xc39957,teal=0x34675e;

function stock(b,id,inside){
 const {close,box,ring,vessel,label}=b;
 const can=(x,y,z,r,h,color,n=14)=>vessel(x,y,z,[[r,0],[r,h-.004],[r*.93,h],[0,h]],color,n);
 function bottle(x,y,z,r,h,c,lid,print,yaw=0){
  vessel(x,y,z,[[r*.82,0],[r,.008],[r,h*.69],[r*.94,h*.77],[r*.51,h*.83],[r*.5,h*.91]],c,close?18:10);
  can(x,y+h*.86,z,r*.61,h*.14,lid);
  if(close){
   vessel(x,y,z,[[r+.0015,.19*h],[r+.0015,.66*h]],ivory,18);
   label(x+Math.sin(yaw)*(r+.003),y+h*.42,z+Math.cos(yaw)*(r+.003),r*1.18,h*.42,print,yaw);
   vessel(x,y,z,[[r*.61,h*.865],[r*.62,h*.89]],brass,12)
  }
 }
 function tea(x,y,z){
  vessel(x,y,z,[[.059,0],[.087,.009],[.093,.02],[.06,.014],[0,.011]],ivory,18);
  vessel(x,y,z,[[.029,.013],[.042,.03],[.051,.094],[.044,.094],[.043,.082],[0,.08]],teal,18);
  ring(x+.052,y+.062,z,.024,.006,teal,0);
  can(x,y+.08,z,.043,.003,0x68351b);
  if(close)ring(x,y+.094,z,.048,.002,brass)
 }
 function wheel(x,y,z,r){
  // Face the alloy rim toward the street. A stepped sidewall avoids
  // a toy-like round tube at an oblique angle.
  const t=r*.36;
  vessel(x,y,z,[[r*.61,-t],[r*.87,-t],[r,-t*.82],[r,.82*t],[r*.87,t],[r*.61,t],[r*.61,-t]],coal,28,Math.PI/2);
  vessel(x,y,z,[[r*.6,0],[r*.635,t],[r*.61,t+.01],[r*.52,t+.01],[r*.515,.65*t],[0,.65*t]],steel,24,Math.PI/2);
  if(!close)return;
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4;
   box(x+Math.cos(a)*r*.32,y+Math.sin(a)*r*.32,z+t*.88,r*.44,r*.123,.035,0xc8cbc3,0,0,a)
  }
  vessel(x,y,z,[[r*.17,t],[r*.18,t+.025],[0,t+.025]],coal,16,Math.PI/2);
  for(let j=-1;j<2;j++)ring(x,y,z+j*.033,r,.0035,0x151617,0)
 }
 function kit(x,y,z,color){
  box(x,y+.108,z,.48,.216,.25,color);
  box(x,y+.213,z,.49,.046,.26,color);
  box(x,y+.187,z,.491,.007,.262,coal);
  for(const i of [-1,1]){
   box(x+i*.16,y+.183,z+.137,.027,.058,.014,brass);
   box(x+i*.079,y+.256,z,.017,.045,.023,coal)
  }
  box(x,y+.28,z,.17,.02,.023,coal);
  if(id==='med'){
   box(x,y+.099,z+.127,.12,.041,.006,0xb83227);
   box(x,y+.099,z+.127,.041,.12,.006,0xb83227)
  }
 }
 for(const side of [-1,1]){
  const x=side*1.234,y=1.045,z=-.22;
  if(id==='med'){
   kit(x,y,z-.08,0xeaddb9);
   for(let k=-1;k<=1;k++)bottle(x+.147*k,y,.008,.053,.139+.04*(1-k),k?0x773319:0xd8c89d,k?ivory:teal,k?0:1);
   for(let k=0;k<3;k++)can(x+side*.362,y+.054*k,z,.079,.054,k%2?teal:ivory)
  }else if(id==='house'){
   if(side===1){
    vessel(x,y,z,[[.073,0],[.112,.017],[.152,.09],[.154,.16],[.122,.212],[.089,.222],[.09,.239],[.038,.253],[0,.253]],teal,24);
    can(x,y+.249,z,.025,.032,brass);
    ring(x+.154,y+.133,z,.082,.017,teal,0);
    vessel(x-.088,y+.084,z,[[.047,0],[.041,.082],[.024,.152],[.026,.202],[.017,.201],[0,.166]],teal,16,0,0,.84);
    if(close)for(const h of [.109,.123])ring(x,y+h,z,.154,.0027,brass);
    tea(x-.32,y,-.076);tea(x+.32,y,-.06)
   }else{
    for(let j=0;j<3;j++){
     const a=.09*(j-1);
     box(x,y+.039+j*.077,z,.419,.069,.27,ivory,0,a);
     for(const h of [.004,.075])box(x,y+h+.077*j,z,.433,.008,.278,[0x724734,teal,0x993f25][j],0,a)
    }
    tea(x,y+.233,z);bottle(x+.35,y,z,.067,.254,0x315743,brass,2)
   }
  }else if(id==='car'){
   if(side===1)wheel(x,y+.266,z-.078,.266);
   else{
    kit(x,y,z,0x96472d);
    for(const i of [-1,1])bottle(x+i*.35,y,z,.083,.31,coal,0xbf4222,3)
   }
   for(let i=-2;i<=2;i++)can(x+i*.088,y,-.02,.031,.078+.011*i,steel,6)
  }else{
   kit(x,y,z,0x5a6144);
   if(close)for(let i=-2;i<=2;i++){
    can(x+.052*i,y,-.011,.02,.073,brass,10);
    can(x+.052*i,y+.072,-.011,.016,.034,0x986439,10)
   }
   for(const k of [-1,1]){
    const cx=x+k*.345;
    vessel(cx,y,z,[[.066,0],[.067,.057],[.045,.127],[.045,.195],[.064,.21],[.064,.246],[0,.246]],coal,16);
    can(cx,y+.243,z,.051,.006,0x405c55)
   }
  }
  if(!inside)continue;
  if(id==='car')wheel(1.62*side,1.2,2.48,.293);
  if(id==='med')for(let k=-2;k<=2;k++)bottle(side*1.62+.181*k,.905,2.52,.067,.27+.064*(k%2),0x744024,ivory,0);
  for(let j=0;j<3;j++)for(let k=0;k<7;k++){
   const sx=side*2.025,sy=.668+.52*j,sz=-.29+.39*k,variant=(j*3+k+(side+1))%4;
   if(id==='house'&&variant===3){tea(sx,sy,sz);continue}
   if(variant%2||id==='med'&&j===2){
    const shade=[0x775139,0x4c5e57,0x895b42,0x764025][variant];
    bottle(sx,sy,sz,.083,.235+.048*variant,id==='car'?coal:shade,id==='car'?0xbd5029:ivory,
     id==='car'?3:id==='arms'?5:id==='med'?variant%2:variant===1?6:2,-side*Math.PI/2)
   }else{
    const c=id==='med'?ivory:id==='house'?0x90532c:id==='car'?0x7d8583:0x535b41;
    const h=.18+.043*variant;
    box(sx,sy+h*.5,sz,.238,h,.244,c);
    box(sx,sy+h-.016,sz,.245,.032,.25,id==='med'?teal:brass);
    if(close)label(sx-side*.123,sy+h*.49,sz,.169,.107,id==='med'?1:id==='car'?3:2,-side*Math.PI/2)
   }
  }
 }
}

export function goodsGeometry(id,inside,close){
 const b=goodsBatch(close);
 if(id==='bread')bakery(b,inside);else stock(b,id,inside);
 return b.finish()
}
export function goodsMaterial(){
 return new T.MeshStandardMaterial({vertexColors:true,map:goodsAtlas(),roughness:.79})
}
export function installGoods(root,id,inside,material){
 const far=goodsGeometry(id,inside,false),near=goodsGeometry(id,inside,true);
 const obj=new T.Mesh(far,material);
 obj.name='Counter stock · '+id;obj.receiveShadow=true;
 root.add(obj);
 return distance2=>{
  const close=distance2<(obj.geometry===near?10:8)**2;
  obj.visible=distance2<36**2;
  obj.geometry=close?near:far;obj.castShadow=close
 }
}
