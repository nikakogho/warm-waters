import {goHome} from '../ai/calm.js';
import {go,halt} from '../ai/move.js';
import {wrap,yawTo} from '../ai/types.js';

const calm=e=>e.alive&&e.streetPost&&e.state==='post'&&!e.held&&!e.chat&&!e.asleep&&
 !e.disarmed&&!e.yielded&&!e.egress&&!e.script&&!(e.turnT>0);

// Traffic runs on the right. Local -X faces the kerb on both halves of
// the circuit. Never send an examiner through the car or across the median.
export function inspectionDetail(g){
 function start(e,a){
  if(!calm(e)||e.duty||e.awareness>.15||a.speed>.25||a.wreck||a.driverOut)return null;
  const center=a.mesh.position.clone(),right=a.dir.clone().setY(0).normalize();
  const dx=right.x,dz=right.z;
  right.set(-dz,0,dx);
  const side=v=>(v.x-center.x)*right.x+(v.z-center.z)*right.z;
  const width=a.width??.92,offset=width+.78;
  if(side(e.pos)<width+.32||side(e.pos)>10)return null;
  const door=center.clone().addScaledVector(a.dir,.18);
  const goal=door.clone().addScaledVector(right,offset);
  goal.y=g.world.groundAt(goal.x,goal.z);
  if(!Number.isFinite(goal.y)||e.pos.distanceToSquared(goal)>9.5**2)return null;
  door.y+=1.2;
  // A second vehicle on the pavement (including a parked player car)
  // blocks the approach. Recheck the remaining strip on the AI's own tick.
  function blocked(){
   const x=goal.x-e.pos.x,z=goal.z-e.pos.z,d=x*x+z*z;
   function near(p,r){
    const u=p.x-e.pos.x,v=p.z-e.pos.z;
    if(Math.abs(p.y-e.pos.y)>3||Math.abs(u)>14||Math.abs(v)>14)return false;
    const t=Math.max(0,Math.min(1,(x*u+z*v)/(d||1)));
    return (u-x*t)**2+(v-z*t)**2<r*r
   }
   for(const b of g.city.life.traffic)if(b!==a&&near(b.mesh.position,b.half+.3))return true;
   for(const c of g.vehicles.cars)if(near(c.body.pos,c.body.kit?.bike?1.35:2.5))return true;
   return false
  }
  if(blocked())return null;
  let owner,ready=false,failed=false,released=false,elapsed=0,transfer=false;
  function resume(){
   if(!transfer)return;
   transfer=false;
   if(owner&&g.ai.enemies.includes(e)&&calm(e)&&!e.duty&&e.awareness<=.3)goHome(owner,e)
  }
  function cancel(continueAsCarrier=false){
   if(released)return;
   released=true;ready=false;
   if(e.duty!==duty)return;
   e.duty=null;
   if(e.state!=='combat')e.actor.aimAt?.(null);
   transfer=true;
   if(!continueAsCarrier)resume()
  }
  function fail(){failed=true;cancel()}
  function duty(A){
   e.chatCd=Math.max(1,e.chatCd);
   if(!owner){
    owner=A;e.faceYaw=null;
    halt(A,e);go(A,e,goal,2.15);return
   }
   if(blocked()||!e.waiting&&e.noPath){fail();return}
   if(e.waiting)return;
   if(e.path){
    const end=e.path.at(-1);
    if(end.distanceToSquared(goal)<.75**2&&A.paths.ok(goal.x,goal.y,goal.z))end.copy(goal);
    if(e.path.some(v=>side(v)<width+.38)){fail();return}
    return
   }
   if(e.pos.distanceToSquared(goal)>.48**2){fail();return}
   e.faceYaw=yawTo(e.pos,door);
   e.actor.aimAt?.(door);
   if(!ready&&Math.abs(wrap(e.yaw-e.faceYaw))<.38){
    ready=true;e.actor.play?.('talk')
   }
  }
  function update(dt){
   if(released)return;
   if(!calm(e)||e.duty!==duty||!g.ai.enemies.includes(e)||a.speed>.25||a.wreck||a.driverOut||
      a.mesh.position.distanceToSquared(center)>.30**2||!ready&&(elapsed+=dt)>6)fail()
  }
  e.chatCd=Math.max(1,e.chatCd);
  e.duty=duty;
  return {e,duty,update,cancel,resume,get ready(){return ready},get failed(){return failed}}
 }
 return {start}
}
