import {Vector3} from 'three';
import {along} from './survey-sites.js';

// Heading of local +Z points out towards the street. These strips fit the
// actual gaps between the mapped frontage and the ribbon's street trees.
const strips=[
 ['prison','stairs',0,310,1],['depot','liberty',0,870,1],
 ['radio','rustaveli',0,1445,1],['barracks','vera',6,140,1],
 ['fuel','mast',1,570,1]
];
export function fortSites(u){
 return strips.map(([id,district,line,metres,side])=>{
  const road=u.lines[line],[x,z]=along(road,metres,side*(line<2?24:18.5));
  const [a,b]=along(road,metres),yaw=Math.atan2(a-x,b-z),c=Math.cos(yaw),s=Math.sin(yaw);
  const at=(m,n,h=0)=>{
   const X=x+m*c+n*s,Z=z-m*s+n*c;
   return new Vector3(X,u.ground(X,Z)+h,Z)
  };
  const local=(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c];
  const near=(X,Z)=>Math.abs(X-x)<27&&Math.abs(Z-z)<27;
  const halfWidth=22,halfDepth=12;
  function inside(X,Z){
   if(!near(X,Z))return false;
   const [m,n]=local(X,Z);
   return Math.abs(m)<=halfWidth&&Math.abs(n)<=halfDepth
  }
  const guards=[at(1,3),at(-15,1),at(14,4),at(-4,-4.8),at(16,-4.7)];
  // Append to the five persistent guard ids. Preserve the order of the
  // existing relief roster and the authored alley between the bunkhouses.
  const base=id==='barracks';
  if(base)guards.push(at(-16.3,-4.2),at(12.6,2.35),at(-3.25,1.2));
  const patrol=[at(-14,4),at(-4,4),at(4,4),at(15,4)];
  // The shuttle cannot fit on these side streets. Dismount at the nearest
  // safe stop on its circuit and cover the last leg on foot.
  const stop=({prison:[-727.43,-375.49],barracks:[-1777.74,-1998.27]})[id];
  const drop=stop&&new Vector3(stop[0],u.ground(...stop),stop[1]);
  return {id,district,x,z,yaw,at,inside,halfWidth,halfDepth,guards,patrol,drop,
   safe:base?at(-7,-3.92,1):undefined,
   phone:at(-14,7.24,.87),flag:at(0,-1.86,1),console:at(11,-2.54,1),alarm:at(-12,.77,1.25)}
 })
}
