import {buildSiteTunnel} from './site-tunnels.js';
import {L} from '../world/textures.js';
import {Vector3} from 'three';
import {along} from './survey-sites.js';

// +Z points downhill towards the public road. Only the inner layout is
// handed. The access gates and their connections use the same world frame.
function site(district,x,y,z,approach){
 const yaw=Math.atan2(approach.x-x,approach.z-z),c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(m,n,h=0)=>new Vector3(x+c*m+s*n,y+h,z-s*m+c*n);
 const local=(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c];
 const inside=(X,Z,pad=0)=>Math.abs((X-x)*c-(Z-z)*s)<=56+pad&&Math.abs((X-x)*s+(Z-z)*c)<=56+pad;
 const sign=['stairs','rustaveli','mast'].includes(district)?-1:1;
 return {id:district,district,x,y,z,yaw,at,local,inside,gate:at(0,56),approach,sign,half:56}
}
export function bathsBase(u={}){
 // Aim the lane through the gap between old-town houses 591 and 528.
 return site('baths',111,46,275,new Vector3(91.5,u.oldGround?.(91.5,155)??37.1,155))
}
export function baseSites(u){
 const road=(id,i,d,side,y,offset=125)=>{
  const [x,z]=along(u.lines[i],d,side*offset),[a,b]=along(u.lines[i],d,side*11);
  return site(id,x,y,z,new Vector3(a,u.ground(a,b),b))
 };
 return [
  bathsBase(u),
  road('stairs',3,110,-1,14,99),
  road('liberty',2,190,1,23),
  road('rustaveli',0,980,1,26),
  road('vera',7,220,1,25),
  road('mast',1,1157,-1,88)
 ]
}
export function buildBaseSites(B,C,u,G){
 const sites=u.bases??=baseSites(u);
 for(const s of sites){
  const {x,y,z,yaw}=s;
  const depth=30;
  const corners=[[-56,56],[56,56],[56,-56],[-56,-56]].map(([m,n])=>s.at(m,n));
  if(s.id==='vera'){
   // Cut the underground breach portal (x in [-30.4,-27.6], y in [y-4.4,y-1.8]) out of the +Z retaining wall.
   const face=(a,b,lo,hi)=>{
    const p=s.at(a,56,lo).toArray(),q=s.at(b,56,lo).toArray(),r=s.at(b,56,hi).toArray(),t=s.at(a,56,hi).toArray();
    B.quad(p,q,r,t,L.ashlar,0x968a7c,{ao:.48});
    C.quad('stone',p,q,r,t)
   };
   face(-56,-30.4,-depth,0);face(-27.6,56,-depth,0);
   face(-30.4,-27.6,-depth,-4.4);face(-30.4,-27.6,-1.8,0);
   for(let i=1;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4];
    B.quad([a.x,y-depth,a.z],[b.x,y-depth,b.z],[b.x,y,b.z],[a.x,y,a.z],L.ashlar,0x968a7c,{ao:[.48,.48,1,1]});
    C.walls('stone',[[a.x,a.z],[b.x,b.z]],y-depth,y,false)
   }
  }else{
   B.box(x,y-depth,z,112,depth,112,L.ashlar,0x968a7c,{ry:yaw,skip:'bt',ao:.48});
   // Solid but no second, navigable floor under the yard.
   C.walls('stone',corners.map(p=>[p.x,p.z]),y-depth,y)
  }
  buildSiteTunnel(B,C,s,'base',G);
  C.quad('ceiling',...corners.reverse().map(p=>[p.x,y-depth,p.z]));
  // Keep the return walk clear and meet both ends of the apron rails.
  for(const [m,n,w,d] of [[-55.86,0,.28,112],[55.86,0,.28,112],[0,-55.86,111.44,.28],[-48.86,55.86,13.72,.28],[32.86,55.86,45.72,.28]]){
   const p=s.at(m,n);
   C.box('stone',p.x,y-.05,p.z,w,1.25,d,yaw);
   B.box(p.x,y-.05,p.z,w,1.25,d,L.concrete,0x908672,{ry:yaw,ao:.66})
  }
 }
 return sites
}
