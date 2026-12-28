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

// Each walk follows one nearly straight pavement. Validate the intermediate
// positions against the complete street network so nobody crosses a junction.
export function pavementWalks(uptown){
 const {roads,distance}=uptown;
 const fixtures=[...locationsFor(uptown),...boardsFor(uptown),
  ...Object.values(uptown.chapters||{}).map(([x,z])=>({x,z}))];
 const walks=[];
 for(const route of roads){
  for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],[u,v]=route[i];
   const length=Math.hypot(x-u,z-v);
   if(length<24||z> -210||v> -210)continue;
   const dx=(u-x)/length,dz=(v-z)/length;
   const side=(i%2?1:-1)*10.75;
   const sx=x+dz*side+2*dx,sz=z-dx*side+2*dz,span=length-4;
   let clear=true;
   for(let d=0;d<=span;d+=2){
    if(distance(sx+d*dx,sz+d*dz)<10.15){clear=false;break}
   }
   if(!clear)continue;
   if(fixtures.some(q=>{
    const d=Math.min(span,Math.max(0,(q.x-sx)*dx+(q.z-sz)*dz));
    return Math.hypot(q.x-sx-d*dx,q.z-sz-d*dz)<2.7
   }))continue;
   const k=walks.length;
   walks.push({x:sx,z:sz,dx,dz,span,phase:(k*17)%(2*span),actor:null})
  }
 }
 return walks
}

export function installSurveyLife(g){
 const {world,player:p}=g,road=boulevardCircuit(world);
 const walkers=pavementWalks(world.uptown);
 // Distant walkers cost only an along-path clock and an occasional proximity
 // test. Reassign a hidden civilian instead of retaining a rig for every walk.
 const pool=[];
 let poll=0,active=[];
 function crowd(dt,panic){
  const refresh=(poll-=dt)<=0;
  if(refresh){
   poll=.28;
   active=[];
   const night=(g.city?.weather?.daylight??1)<.2;
   for(let i=0;i<walkers.length;i++){
    const w=walkers[i],r=Math.hypot(p.pos.x-w.x,p.pos.z-w.z);
    if(r<w.span+95&&(!night||i%4===0||w.actor&&r<w.span+50))active.push(w);
    else if(w.actor){w.actor.root.visible=false;pool.push(w.actor);w.actor=null}
   }
  }
  for(const w of active){
   const d=w.phase<=w.span?w.phase:2*w.span-w.phase;
   const x=w.x+d*w.dx,z=w.z+d*w.dz;
   const distSq=(x-p.pos.x)**2+(z-p.pos.z)**2;
   let speed=distSq<1.4?0:panic>0?3.7:1.1+(.3*w.span%1)*.4;
   for(const {body} of g.vehicles.cars){
    const a=body.pos.x-x,b=body.pos.z-z;
    if(a*a+b*b>25)continue;
    const sign=w.phase>w.span?-1:1;
    if((a*w.dx+b*w.dz)*sign>0){
     // Reverse on approach to a parked car, retaining the exact position.
     w.phase=2*w.span-w.phase;speed=0;break
    }
   }
   w.phase=(w.phase+dt*speed)%(2*w.span);
   if(distSq>95**2){
    if(w.actor){w.actor.root.visible=false;pool.push(w.actor);w.actor=null}
    continue
   }
   const angle=Math.atan2(-w.dx,-w.dz)+(w.phase>w.span?Math.PI:0);
   if(!w.actor){
    w.actor=pool.pop()??g.actors.spawn('civilian',{variant:Math.floor(w.span)%6});
    w.actor.root.rotation.y=angle
   }
   const actor=w.actor,root=actor.root;
   root.visible=true;
   root.position.set(x,world.groundAt(x,z),z);
   const dy=angle-root.rotation.y;
   root.rotation.y+=Math.max(-dt*5,Math.min(dt*5,Math.atan2(Math.sin(dy),Math.cos(dy))));
   actor.setMove(speed)
  }
 }
 const n=road.length;
 return installLife(g,{road,walkers,crowd,offsets:[0,-18,-n*.27,-n*.55,-n*.8]})
}
