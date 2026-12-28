import {streetCrowd} from './pedestrians.js';
import {locationsFor} from './shop-sites.js';
import {boardsFor} from './activity-data.js';
import {installLife} from './life.js';
import {patrolRoad} from '../vehicles/patrol.js';

// Survey data has very uneven spacing. Only put the motor patrol on the
// wide central avenue. Keep both turnarounds clear of major intersections.
export function boulevardCircuit(world){
 const route=world.uptown.roads[0],controls=[];
 for(const [x,z] of route){
  if(z> -680||z< -1605)continue;
  const prev=controls.at(-1);
  if(!prev||Math.hypot(x-prev[0],z-prev[1])>=15)controls.push([x,z])
 }
 return patrolRoad(controls,world.groundAt)
}

// Keep straight walks on the paved band. The clearance check includes the
// full shoulder of two neighbours walking together and both ends of the walk.
export function pavementWalks(uptown){
 const {roads,distance}=uptown;
 const fixtures=[...locationsFor(uptown).map(q=>({...q,r:4.25})),...boardsFor(uptown),
  ...Object.values(uptown.chapters||{}).map(([x,z])=>({x,z})),
  ...(uptown.parking||[]).map(([,,x,z])=>({x,z,r:5}))];
 const walks=[];
 for(const route of roads)for(let i=1;i<route.length;i++){
  const [x,z]=route[i-1],[u,v]=route[i],length=Math.hypot(x-u,z-v);
  if(length<18||z> -210||v> -210)continue;
  const dx=(u-x)/length,dz=(v-z)/length;
  for(const side of [-10.9,10.9]){
   const sx=x+dz*side+2*dx,sz=z-dx*side+2*dz,span=length-4;
   const k=walks.length,pair=k%3===1,margin=pair?.52:0;
   if(fixtures.some(q=>{
    const d=Math.min(span,Math.max(0,(q.x-sx)*dx+(q.z-sz)*dz));
    return Math.hypot(q.x-sx-d*dx,q.z-sz-d*dz)<(q.r??2.7)+margin
   }))continue;
   let clear=true;
   for(let n=0;n<=Math.ceil(span);n++){
    const d=Math.min(n,span);
    if(distance(sx+d*dx,sz+d*dz)<10.19+margin){clear=false;break}
   }
   if(!clear)continue;
   // The two lines share part of Freedom Square. Avoid walking on top of
   // another group on duplicate traces or tight bends.
   if(walks.some(w=>{
    for(let n=0;n<=Math.ceil(span);n++){
     const d=Math.min(n,span),a=sx+d*dx-w.x,b=sz+d*dz-w.z;
     const t=Math.min(w.span,Math.max(0,a*w.dx+b*w.dz));
     if((a-t*w.dx)**2+(b-t*w.dz)**2<1.95**2)return true
    }
    return false
   }))continue;
   walks.push({x:sx,z:sz,dx,dz,span,phase:(k*17)%(2*span),pair,seed:k,side:Math.sign(side)})
  }
 }
 return walks
}

export function installSurveyLife(g){
 const road=boulevardCircuit(g.world),n=road.length;
 const walkers=pavementWalks(g.world.uptown);
 const crowd=streetCrowd(g,walkers);
 return installLife(g,{road,walkers,crowd,offsets:[0,-18,-n*.27,-n*.55,-n*.8]})
}
