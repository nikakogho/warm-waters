import {buildSiteTunnel} from './site-tunnels.js';
import {L} from '../world/textures.js';
import {Vector3} from 'three';
import {along} from './survey-sites.js';

// Same local frame as the fort layouts. The front (+Z) leads back to
// public ground. Each apron can serve both the gate and the staff wicket.
function site(district,x,y,z,yaw,approach){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(m,n,h=0)=>new Vector3(x+c*m+s*n,y+h,z-s*m+c*n);
 const local=(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c];
 const inside=(X,Z,pad=0)=>Math.abs((X-x)*c-(Z-z)*s)<=32+pad&&Math.abs((X-x)*s+(Z-z)*c)<=32+pad;
 return {id:district,district,x,y,z,yaw,at,local,inside,gate:at(0,32),approach}
}
export function bathsPrison(u={}){
 return site('baths',-174,31.5,210,Math.PI,new Vector3(-174,u.oldGround?.(-174,154)??29.1,154))
}
export function prisonSites(u){
 const road=(id,i,d,side,y)=>{
  const [x,z]=along(u.lines[i],d,side*90),[a,b]=along(u.lines[i],d,side*11);
  return site(id,x,y,z,Math.atan2(a-x,b-z),new Vector3(a,u.ground(a,b),b))
 };
 return [
  bathsPrison(u),
  // The alley pinches between #903 and #884. Enter east of the centreline.
  site('stairs',-272,10,-264,0,new Vector3(-270.3,u.oldGround?.(-270.3,-171)??10.5,-171)),
  road('liberty',0,836,1,23),
  road('rustaveli',0,1870,1,38),
  road('vera',0,2830,1,11),
  road('mast',1,600,1,42)
 ]
}
export function buildPrisonSites(B,C,u,G){
 const sites=u.prisons??=prisonSites(u);
 for(const s of sites){
  const {x,y,z,yaw}=s;
  // The yard, walls and towers all share this load-bearing datum. Sink
  // retaining stonework below the visible slope, including at the corners.
  const depth=s.district==='mast'?18:14;
  B.box(x,y-depth,z,64,depth,64,L.ashlar,0x968a7c,{ry:yaw,skip:'bt',ao:.48});
  // Preserve the solid base but mark its underside as non-walkable so
  // layered navigation does not build a second yard inside the stone.
  const corners=[[-32,32],[32,32],[32,-32],[-32,-32]].map(([m,n])=>s.at(m,n));
  C.walls('stone',corners.map(p=>[p.x,p.z]),y-depth,y);
  buildSiteTunnel(B,C,s,'prison',G);
  C.quad('ceiling',...corners.reverse().map(p=>[p.x,y-depth,p.z]));
  // Leave a narrow return walk outside the wall for rooftop landings.
  // An uninterrupted route around the perimeter leads back to the apron.
  for(const [m,n,w,d] of [[-31.86,0,.28,64],[31.86,0,.28,64],[0,-31.86,63.44,.28]]){
   const p=s.at(m,n);
   C.box('stone',p.x,y-.05,p.z,w,1.25,d,yaw);
   B.box(p.x,y-.05,p.z,w,1.25,d,L.concrete,0x908672,{ry:yaw,ao:.66})
  }
  for(const [a,b] of [[-31.72,-28],[8,31.72]]){
   const p=s.at((a+b)/2,31.86);
   C.box('stone',p.x,y-.05,p.z,b-a,1.25,.28,yaw);
   B.box(p.x,y-.05,p.z,b-a,1.25,.28,L.concrete,0x908672,{ry:yaw,ao:.66})
  }
 }
 return sites
}
