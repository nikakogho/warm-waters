// The boulevard convoy uses lightweight traffic hulls, not driven cars.
// Feed at most two actual moving hulls into the same spatial diesel mixer
// as a seized truck. Never use volume settings to decide what guards hear.
import {Vector3} from 'three';
import {createSound} from '../vehicles/sound.js';

const up=new Vector3(0,1,0);
function moving(a){
 return !!(a&&(a.i<2||a.army)&&!a.captured&&!a.away&&!a.held&&!a.wreck&&!a.driverOut&&
  !(a.stop>0)&&!(a.ghost>0)&&a.speed>1&&a.mesh?.visible)
}
function engine(){
 const wheel={ground:true,slip:0,air:1,surface:'stone'};
 return {running:true,engine:1,body:{kit:{tall:true,drive:{vmax:24}},grounded:true,power:1,
  in:{throttle:.36},pos:new Vector3(),wheels:[wheel,wheel,wheel,wheel]}}
}
export function installMotorCover(g){
 const u=g.world.uptown;
 if(!u?.survey)return {};
 const p=g.player,sound=createSound(g),engines=[engine(),engine()],voices=[],ear=new Vector3();
 let poll=0;
 function reset(){
  sound.hush(engines);voices.length=0;poll=0;
  for(const c of engines)c.source=null
 }
 g.bus.on('reset',reset);
 g.bus.on('state',({state})=>{if(state!=='playing')reset()});
 function select(){
  let a,b,da=42**2,db=da;
  for(const car of g.city.life?.traffic||[]){
   if(!moving(car))continue;
   const d=car.mesh.position.distanceToSquared(p.pos);
   if(d<da){b=a;db=da;a=car;da=d}
   else if(d<db){b=car;db=d}
  }
  for(const c of engines)if(c.source&&c.source!==a&&c.source!==b){
   sound.hush([c]);c.source=null
  }
  for(const car of [a,b])if(car&&!engines.some(c=>c.source===car)){
   const c=engines.find(c=>!c.source);
   c.source=car;c.id=car.id
  }
 }
 function update(dt){
  if((poll-=dt)<=0){poll=.12;select()}
  voices.length=0;
  for(const c of engines){
   const car=c.source;
   if(!car)continue;
   if(!moving(car)){sound.hush([c]);c.source=null;continue}
   c.body.pos.copy(car.mesh.position);c.body.pos.y+=1;
   c.body.fwd=c.body.speed=car.speed;
   voices.push(c)
  }
  if(voices.length)sound.update(voices,null,dt)
 }
 function outdoors(feet,eye){
  return Math.abs(feet.y-u.ground(feet.x,feet.z))<1.6&&!g.physics.raycast(eye,up,10)
 }
 function masks(e,pos){
  if(!voices.length||!p.grounded||p.mode!=='walk'||p.pos.distanceToSquared(pos)>.04||
   e.asleep||e.state==='combat'||e.state==='alarm'||e.pos.distanceToSquared(pos)<4**2||
   g.metro?.active||g.city.chapters?.inside)return false;
  for(const c of voices){
   const a=c.source,m=c.body.pos;
   if(!moving(a)||a.speed<5||m.distanceToSquared(pos)>18**2||m.distanceToSquared(e.eye)>12**2||
    Math.abs(m.y-e.eye.y)>2.3||Math.abs(m.y-pos.y-1)>2.3)continue;
   ear.copy(pos);ear.y+=1.25;
   if(outdoors(pos,ear)&&outdoors(e.pos,e.eye)&&g.physics.lineOfSight(m,e.eye)&&g.physics.lineOfSight(m,ear))return true
  }
  return false
 }
 return {update,masks,engines}
}
