import {inside} from '../world/geo.js';
import {roadHeight} from './ribbon.js';

// Only consulted on pre-v9 restore. These are the changed solid footprints
// around Kirile Ukleba and Griboedov South, keyed by the frontage seeds.
// Seed 18017 occurs twice, so also keep the bounds of the changed streets.
const changed=new Set([
 32987,32950,18015,18017,18018,57541,57542,57544,58479,58517,63129,63131,63133,
 63238,63239,60507,60508,60509,41065,21502,21505,37122,37123,16724,16725,16727,
 16729,16735,16739,16740,16741,16743,16744,16745,16746,16747,32167,32168,32169,
 32170,53811,53823,53825,53826,53827,12452,12453,46590,46591,46592,46593,46597,
 46598,46599,46600,46601,6498,6499,6500,6501,6502,6503,6505,2268,11802,11804
]);
function project(x,z,[a,b],[c,d]){
 const dx=c-a,dz=d-b;
 const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
 const u=a+t*dx,v=b+t*dz;
 return [u,v,Math.hypot(x-u,z-v)]
}
export function bypassCollision(u){
 let solids;
 return (x,y,z,r,h)=>{
  if(x< -1450-r||x> -1172+r||z< -1284-r||z> -825+r)return false;
  // Same vertical extents as buildFrontage. Honour legal rooftop saves.
  solids??=(u.footprintsSurvey||[]).filter(([id])=>changed.has(id)).map(([,levels,,poly])=>{
   const ys=poly.map(([a,b])=>u.ground(a,b)??roadHeight(a,b));
   return {poly,base:Math.min(...ys)-1,top:Math.max(...ys)+3.2*levels}
  });
  return solids.some(({base,top,poly})=>y<top-.001&&y+h>base&&(
   inside(poly,x,z)||poly.some((p,j)=>project(x,z,p,poly[(j+1)%poly.length])[2]<r)))
 }
}

// Use the closest paved route. Street trees and fixtures start at a
// weighted distance of 12.5m, outside both of these pavement offsets.
export function bypassLanding(u,x,z){
 let best=Infinity,point;
 for(const [i,line] of u.lines.entries())for(let j=1;j<line.length;j++){
  const [a,b,d]=project(x,z,line[j-1],line[j]);
  const offset=i<2?11:5.9;
  if(d-offset>=best)continue;
  best=d-offset;
  const t=Math.min(1,offset/(d||1));
  point=[a+(x-a)*t,b+(z-b)*t]
 }
 return point
}
