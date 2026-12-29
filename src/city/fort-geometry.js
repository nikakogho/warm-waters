import {fortSites} from './fort-sites.js';
import {L} from '../world/textures.js';
import * as T from 'three';
export function buildForts(B,C,u,scene){
 const sites=u.forts=fortSites(u);
 u.inFort=(x,z)=>sites.some(t=>t.inside(x,z));
 u.fortResume=(x,z)=>{
  const t=sites.find(q=>q.inside(x,z));
  if(!t)return null;
  const p=t.at(0,11);
  return [p.x,p.z]
 };
 for(const t of sites){
  t.liberate=t.sabotage=t.mute=()=>{};
  buildSite(B,C,t,scene)
 }
}


const steel=0x575b50, sand=0xc9b899;
function buildSite(B,C,t,scene){
 const {at,id}=t;
 const y=(x,z)=>at(x,z).y;
 function solid(x,z,w,h,d,mat=L.concrete,color=sand,surface='stone',base=-.27){
  const p=at(x,z);
  C.box(surface,p.x,p.y+base,p.z,w,h-base,d,t.yaw);
  B.box(x,p.y+base,z,w,h-base,d,mat,color,{skip:base>0?'':'b'});
 }
 const sheet=(x,z,w,h,d)=>solid(x,z,w,h,d,L.corrugated,steel,'metal');
 B.at(t.x,0,t.z,t.yaw,()=>{
  // Leave two side entrances and a gap behind the watch line. Street-facing
  // roadblocks can be vaulted; the freight pallet reaches a higher sightline.
  for(const side of [-1,1]){
   for(const x of [4,8,12,16])solid(side*x,7,3.99,1.16,.24);
   for(const x of [2.5,6.5,10.5,14.5,18.5]){
    if(side===-1&&x===10.5)continue;
    sheet(side*x,-7,4,2.32,.15)
   }
   sheet(side*19,-4, .17,2.35,6);
   sheet(side*19,5, .17,2.35,4);
  }
  solid(8,1,2.8,1.74,2.4,L.planks,0xb68f6c,'wood');
  solid(-8,1,3.6,.95,1.6,L.burlap,0x978966,'sand');
  solid(-12,.5,.72,1.55,.46,L.metalWorn,0xb03827,'metal');
  solid(11,-3,1.2,1.36,.8,L.metalWorn,0x507365,'metal');
  solid(0,-2,.47,.46,.47);
  const f=at(0,-2);
  C.cyl('metal',f.x,f.y,f.z,.085,7,6);
  B.cyl(0,f.y,-2,.074,7,8,L.metal,0xc3cbd3);
  if(id==='prison'){
   for(const x of [-7,6]){
    solid(x,-2.5,4,1.05,2.9,L.brick,0xdfb496);
    solid(x,-2.5,4,2.95,2.9,L.grating,steel,'metal',1.05)
   }
  }else if(id==='depot'){
   for(const [x,z,w,h] of [[-7,-2.8,5,2.65],[5,-2.7,2.6,2.6],[-15,-2,3,1.5]])sheet(x,z,w,h,2.2)
  }else if(id==='radio'){
   for(const x of [-7,7])solid(x,-2.5,3,1.55,2,L.concrete,0x898d8c);
   solid(-7,-2.5,1.64,16,1.64,L.grating,steel,'metal',1.55)
  }else if(id==='fuel'){
   for(const x of [-7,6,-15]){
    const p=at(x,-2.5);
    C.cyl('metal',p.x,p.y-.2,p.z,1.37,3.43,14);
    B.cyl(x,p.y-.2,-2.5,1.37,3.43,20,L.metalWorn,0xebd8b3)
   }
  }else{
   for(const x of [-7,6]){
    sheet(x,-3.45,5,2.5,.18);
    for(const a of [-2.4,2.4])sheet(x+a,-2.2,.2,2.5,2.5);
    solid(x,-2,5.5,2.65,3.4,L.camo,0x979768,'metal',2.45)
   }
  }
  trim(B,t,y)
 });
 signals(t,scene)
}
function trim(){}
function signals(){}
