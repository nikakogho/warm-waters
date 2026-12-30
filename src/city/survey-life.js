import {along} from './survey-sites.js';
import {surveyPosts} from './survey-posts.js';
import {crossings} from './pavement.js';
import {joinWalks,shopStops} from './errands.js';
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
export function obstacles(uptown){
 const fixtures=[...locationsFor(uptown).map(q=>({...q,r:4.25})),...boardsFor(uptown),
  ...Object.values(uptown.chapters||{}).map(([x,z])=>({x,z})),
  ...(uptown.parking||[]).map(([,,x,z])=>({x,z,r:5}))];
 for(const [,x,z,,u,v] of surveyPosts(uptown.roads).stations){
  for(let j=0;j<=9;j++)fixtures.push({x:x+(u-x)*j/9,z:z+(v-z)*j/9,r:1.6})
 }
 return fixtures
}
function near(w,x,z){
 const d=Math.min(w.span,Math.max(0,(x-w.x)*w.dx+(z-w.z)*w.dz));
 return Math.hypot(x-w.x-d*w.dx,z-w.z-d*w.dz)
}
export function pavementWalks(uptown){
 const {roads,distance}=uptown,fixtures=obstacles(uptown);
 const walks=[];
 // Shorten a walk where a branch opens through an existing pavement. Only
 // the terminating side is clipped, preserving the old routes and save order.
 const branches=new Set((uptown.lanes||[]).flatMap(({points})=>[String(points[0]),String(points.at(-1))]));
 // Append the side streets after the avenues to preserve old save phases.
 // The survey field adds 5.5 m on these narrower streets. Even walking
 // abreast, stay off the asphalt and away from facade furniture.
 function populate(route,lane){
  for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],[u,v]=route[i],length=Math.hypot(x-u,z-v);
   if(length<18||z> -210||v> -210)continue;
   const dx=(u-x)/length,dz=(v-z)/length;
   const offset=lane?(walks.length%2?5.87:-5.87):-10.9;
   for(const side of [offset,-offset]){
    const start=lane&&i>1&&branches.has(String(route[i-1]))?8:2;
    const end=lane&&i<route.length-1&&branches.has(String(route[i]))?8:2;
    const sx=x+dz*side+start*dx,sz=z-dx*side+start*dz,span=length-start-end;
    const k=walks.length,pair=lane==='Griboedov South'?k%2===0:k%3===1,margin=pair?.52:0;
    const walk={lane,x:sx,z:sz,dx,dz,span,phase:(k*17)%(2*span),pair,seed:k,side:Math.sign(side)};
    if(lane&&walks.some(w=>w.lane&&Math.hypot(
     w.x+w.dx*w.span/2-sx-dx*span/2,w.z+w.dz*w.span/2-sz-dz*span/2)<36))continue;
    if(fixtures.some(q=>near(walk,q.x,q.z)<(q.r??2.7)+margin))continue;
    let clear=true;
    for(let n=0;n<=Math.ceil(span);n++){
     const d=Math.min(n,span);
     if(distance(sx+d*dx,sz+d*dz)<(lane?10.65:10.19)+margin){clear=false;break}
    }
    if(!clear)continue;
    // The two lines share part of Freedom Square. Avoid walking on top of
    // another group on duplicate traces or tight bends.
    if(walks.some(w=>{
     if(Math.abs(w.x-sx)>span+w.span+2||Math.abs(w.z-sz)>span+w.span+2)return false;
     for(let n=0;n<=Math.ceil(span);n++){
      const d=Math.min(n,span),a=sx+d*dx-w.x,b=sz+d*dz-w.z;
      const t=Math.min(w.span,Math.max(0,a*w.dx+b*w.dz));
      if((a-t*w.dx)**2+(b-t*w.dz)**2<1.95**2)return true
     }
     return false
    }))continue;
    walks.push(walk)
   }
  }
 }
 for(const route of roads)populate(route);
 for(const {label,points} of uptown.lanes||[])populate(points,label);
 return walks
}

// Populate selected marked crossings only. Check both waiting positions
// and exclude the section already occupied by stationary guards and walkers.
export function footCrossings(uptown,walks){
 const fixtures=obstacles(uptown),out=[];
 for(const {x,z,dx,dz,s} of crossings(uptown.roads)){
  const w={x:x+dz*10.8,z:z-dx*10.8,dx:-dz,dz:dx,span:21.6,phase:0,seed:s,cross:true};
  if(fixtures.some(q=>near(w,q.x,q.z)<(q.r??2.7)))continue;
  if(walks.some(a=>Math.min(near(a,w.x,w.z),near(a,x-dz*10.8,z+dx*10.8))<2))continue;
  if(Math.min(uptown.distance(w.x,w.z),uptown.distance(x-dz*10.8,z+dx*10.8))<10.2)continue;
  out.push(w)
 }
 return out
}

// The baths approach is made of short survey fragments, some below the
// avenue walk cutoff. Span the shallow bends, never the sharp turn at 184 m.
// Fixed seeds keep shifts and conversation times independent of distant roads.
export function bathsWalks(uptown){
 const road=uptown.roads[0];
 function walk(start,end,offset,phase,seed,pair=false){
  const [x,z]=along(road,start,offset),[u,v]=along(road,end,offset);
  const span=Math.hypot(u-x,v-z);
  return {x,z,dx:(u-x)/span,dz:(v-z)/span,span,side:-Math.sign(offset),phase,seed,pair}
 }
 return [
  walk(16,37,-11.45,13,1003),
  walk(120,171,-10.9,36,1011), // Market bag opposite the florist
  walk(161.4,173,10.9,16,1005), // Florist side of the Sololaki mast, short of the wall
  walk(198,222,11.2,11,1040,true), // Neighbours outside the tailor
  walk(254,280,-11.45,2,1009)
 ]
}

// Follow the actual east footway, then bend round the corner of the
// bathhouse to the towel counter. No new graph edges or actor pool.
export function linenWalk(){
 const path=[[26.7,-69.3],[24.2,-60.5],[21.8,-48.35],[18.07,-47.55]];
 let span=0;
 const legs=path.slice(1).map(([u,v],i)=>{
  const [x,z]=path[i],length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length;
  const start=span;span+=length;
  return {x:x-start*dx,z:z-start*dz,dx,dz,end:span}
 });
 return {...legs[0],span,legs,side:1,phase:6,seed:1101,
  shop:{x:18.07,z:-47,d:span-.01,trade:'towels'}}
}

export function installSurveyLife(g){
 const road=boulevardCircuit(g.world),n=road.length;
 const walkers=pavementWalks(g.world.uptown);
 const crossing=footCrossings(g.world.uptown,walkers);
 const u=g.world.uptown;
 joinWalks(u,walkers,crossing,obstacles(u));
 // Append after automatic joins to preserve saved phase indices.
 const branch=walkers.findIndex(w=>w.lane==='Kirile Ukleba'||w.lane==='Griboedov South');
 walkers.splice(branch<0?walkers.length:branch,0,...bathsWalks(u));
 shopStops(walkers,u.frontage?.shops);
 // Append after all legacy slots so city.life.phases still addresses the same routes.
 walkers.push(linenWalk());
 const crowd=streetCrowd(g,[...walkers,...crossing]);
 return installLife(g,{road,walkers,crowd,crossing,offsets:[0,-18,-n*.27,-n*.55,-n*.8]})
}
