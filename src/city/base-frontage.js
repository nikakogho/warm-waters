import {area} from '../world/geo.js';
import {prisonOverlap} from './prison-clearance.js';

// Rebuild street-facing wings meeting the new approach. Generated roofs,
// doors, shop windows and collision all consume the same trimmed outline.
function clip(poly,k,limit,sign){
 const result=[];
 let prev=poly.at(-1);
 for(const p of poly){
  const inside=sign*(p[k]-limit)>=0;
  if(inside!==(sign*(prev[k]-limit)>=0)){
   const t=(limit-prev[k])/(p[k]-prev[k]);
   result.push([prev[0]+t*(p[0]-prev[0]),prev[1]+t*(p[1]-prev[1])])
  }
  if(inside)result.push(p);
  prev=p
 }
 return result
}
function wings(seed,poly){
 switch(seed){
  // Sololaki. The street facade straddles the driveway. The small
  // enclosed annex behind it is replaced by the base's paved apron.
  case 13179:return [clip(poly,0,-7.6,-1),clip(poly,0,7.6,1)];
  case 11109:return [];
  case 41029:return [clip(poly,0,-58,-1)];
  case 12587:return [clip(poly,0,58,1)];
  case 5847:return [clip(poly,1,58,1)];
  // The six-storey courtyard at Rustaveli wraps back on itself. Return
  // the end wall along the apron rather than cutting off the far wing.
  case 12415:return [[...poly.slice(0,5),[-60,57],...poly.slice(6,20),[-32,69],[-47,69],[-59,57],[-59,49],...poly.slice(22)]];
  case 51536:return [clip(poly,0,-7.6,-1)];
  case 64414:case 5149:case 45280:return [clip(poly,0,7.6,1)];
  default:return [poly]
 }
}
export function approachFrontage(buildings,sites){
 if(!sites?.length)return buildings;
 return buildings.flatMap(row=>{
  const [seed,n,flags,ring]=row;
  const site=sites.find(s=>prisonOverlap([s],ring));
  if(!site)return [row];
  const local=ring.map(([x,z])=>site.local(x,z));
  return wings(seed,local).filter(poly=>poly.length>=3&&Math.abs(area(poly))>4).map(poly=>[
   seed,n,flags,poly.map(([m,n])=>{const p=site.at(m,n);return [p.x,p.z]})
  ])
 })
}
