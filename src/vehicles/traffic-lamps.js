// Head, tail, brake and turn lamps for the civilian street cars.
//   const l=trafficLamps(mesh)       mesh with a geometry from sedan(); clones too
//   l.sync(dt,a,{road,daylight})     a: the traffic record {s,speed,shift,wreck}; road: {pts,step,length}
// Brakes and turns are read from how the car moves and where its road goes, so the
// traffic code has nothing to announce.
import {createLamps,dusk,TAIL} from './lamps.js';
import {lensAt,sideOf} from './headlights.js';
import {lamps as armyLamps} from './army.js';

// Places on the fleet models in fleet.js, facing +Z, y from the road. The carrier
// has no turn lamps, as built. The downloaded models have their own places, see army.js.
const both=[-1,1],L=(role,x,y,z,w,h,dir=1)=>({role,x,y,z,w,h,dir}),blinker=s=>s>0?'left':'right';
export const MILITARY={
 apc:[...both.flatMap(s=>[L('head',s*.88,1.371,3.062,.085,.085),L('rear',s*1.12,1.304,-3.232,.1,.05,-1)]),L('pool',0,.10,7.2,2.1,3.8)],
 shuttle:[...both.flatMap(s=>[L('head',s*.8,1.456,3.309,.115,.115),L(blinker(s),s*1.051,1.444,3.292,.05,.045),L('rear',s*1.083,1.067,-3.345,.095,.048,-1)]),L('pool',0,.10,7.4,2.1,3.8)]
};
export const militarySpec=kind=>armyLamps(kind)||MILITARY[kind];
const specs=new Map(),turnBy=.55; // radians within the look-ahead that count as a corner
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Which way the road goes just ahead: 1 left, -1 right, 0 straight on.
export function bend(road,s,{near=2,far=24}={}){
 const n=road.pts.length,at=d=>{const i=Math.floor((s+d)/road.step),p=road.pts[((i%n)+n)%n],q=road.pts[((i+3)%n+n)%n];return Math.atan2(q.x-p.x,q.z-p.z)};
 // the greatest change on the way, so that an S-bend is not a straight road
 let most=0;const from=at(near);for(let d=near+4;d<=far;d+=4){const v=wrap(at(d)-from);if(Math.abs(v)>Math.abs(most))most=v}
 return Math.abs(most)>turnBy?Math.sign(most):0
}
// kind: 'apc' or 'shuttle' for the military vehicles, nothing for a car from sedan()
export function trafficLamps(mesh,kind){
 const {variant,lamps}=kind?{variant:kind,lamps:militarySpec(kind)}:mesh.geometry.userData;if(!lamps)throw Error('trafficLamps() needs a car made by sedan(), or a kind: '+Object.keys(MILITARY));
 if(!specs.has(variant)||kind)specs.set(variant,lamps);
 const spec=specs.get(variant),l=createLamps(spec);mesh.add(l.mesh);
 let v0=0,shift0=0,brake=0,turn=0,hold=0,look=0,t=0,thanks=0;
 return {mesh:l.mesh,level:l.level,get turn(){return turn},get braking(){return brake>0},
  thanks(){thanks=1.14},
  // the headlight a bullet met, from a point in the axes of the mesh: 0 or its mask
  at(p){const q=lensAt(spec,p);return q?sideOf(q):0},
  reset(blind=0){v0=shift0=brake=turn=hold=look=t=thanks=0;l.set({blind})},
  sync(dt,a,{road=a.road,daylight=1}={}){
   if(a.wreck||a.driverOut){this.reset(a.blind);return}
   if(!(dt>0))return;
   t+=dt;
   // on the brakes: slowing down, or standing with the engine running
   const slow=(v0-a.speed)/dt;v0=a.speed;if(slow>.9||a.speed<.25)brake=.35;else brake-=dt;
   if((look-=dt)<=0){
    look=.2;const pull=((a.shift||0)-shift0)/.2;shift0=a.shift||0;
    const want=Math.abs(pull)>.35?Math.sign(pull):road?.pts?bend(road,a.s):0;
    // a turn signal runs for at least three blinks
    if(want&&want!==turn){turn=want;hold=2.1;t=0}else if(want)hold=Math.max(hold,.8)
   }
   if((hold-=dt)<=0)turn=0;
   const on=turn&&t%.7<.38?1:0,lit=dusk(daylight);
   // Two hazard flashes acknowledge the actual departure, even on a bend.
   thanks=Math.max(0,thanks-dt);
   const flash=(1.14-thanks)%.57<.32?1:0;
   l.set({blind:a.blind,head:lit,rear:brake>0?1:lit*TAIL,left:thanks?flash:turn>0?on:0,right:thanks?flash:turn<0?on:0})
  }}
}
