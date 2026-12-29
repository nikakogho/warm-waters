import {goHome} from '../ai/calm.js';
import {go,halt} from '../ai/move.js';
import {yawTo} from '../ai/types.js';

const available=e=>e.streetPost&&e.alive&&!e.held&&!e.yielded&&!e.asleep&&!e.disarmed&&
 !e.egress&&!e.script&&!e.chat&&!(e.turnT>0)&&!(e.stagger>0)&&(e.state==='post'||e.state==='patrol');

// A detail borrows one actual guard. AI still owns movement, perception,
// path requests and any interruption. The parcel controller owns the bag.
export function parcelDetail(g){
 const {ai}=g;
 function start(site,from,to,pickingUp){
  if(ai.alert!=='calm')return null;
  const post='post-'+site.id,truck=g.city.life.transport.truck;
  // A volunteer walks along his own pavement. The opposite shift cannot
  // cross both lanes of moving traffic when this sentry is distracted.
  const sameSide=q=>Math.abs((q.pos.x-from.x)*truck.dir.z-(q.pos.z-from.z)*truck.dir.x)<9;
  const e=ai.enemies.filter(q=>available(q)&&!q.duty&&!q.crouch&&q.awareness<=.15&&
   q.type!=='sniper'&&(pickingUp?(q.id===post||q.id===post+'-foot')&&sameSide(q):q.fortGuard===site.id))
   .sort((a,b)=>a.pos.distanceToSquared(from)-b.pos.distanceToSquared(from))[0];
  if(!e)return null;
  // Stand outside the tailgate, including on the uphill approach.
  const rear=(pickingUp?to:from).clone().addScaledVector(truck.dir,-.62);
  rear.x-=truck.dir.z*.17;rear.z+=truck.dir.x*.17;
  rear.y=g.world.groundAt(rear.x,rear.z);
  return assign(e,from,to,pickingUp,rear)
 }
 function seize(e,to){
  if(!e||!available(e)||e.duty||e.crouch||e.awareness>.3)return null;
  return assign(e,e.pos.clone(),to,false,null)
 }
 function assign(e,from,to,pickingUp,rear){
  const rig=e.actor.rig;
  const ground=(pickingUp?from:to).clone();
  const approach=(pickingUp||!rear?e.pos:rear).clone().sub(ground).setY(0);
  ground.addScaledVector(approach.normalize(),.43);
  ground.y=g.world.groundAt(ground.x,ground.z);
  const legs=pickingUp?[ground,rear]:[rear,ground];
  const pos=from.clone(),drop=e.pos.clone();
  let owner,leg=0,walking=false,reaching=0,time=0;
  const job={e,pos,drop,picked:false,carrying:false,done:false,failed:false,update,cancel};
  function release(){
   job.carrying=false;
   if(rig)rig.parcelGrip=null;
   if(e.duty!==duty)return;
   e.duty=null;
   if(reaching&&e.alive&&e.state!=='combat')e.crouch=false;
   if(owner&&ai.enemies.includes(e)&&available(e)&&e.awareness<=.3)goHome(owner,e)
  }
  function cancel(){
   if(job.done||job.failed)return;
   job.failed=true;
   release()
  }
  function duty(A,guard,dt){
   owner=A;
   e.chatCd=Math.max(1,e.chatCd);
   const target=legs[leg];
   if(!walking){
    walking=true;e.faceYaw=null;
    halt(A,e);go(A,e,target,2.25);return
   }
   if(e.path||e.waiting){
    // The one-metre grid can snap the last footstep inside the tailgate.
    // Finish on the same clear cell but at arm’s reach of the handle.
    const end=e.path?.at(-1);
    if(end&&end.distanceToSquared(target)<.75**2&&A.paths.ok(target.x,target.y,target.z))end.copy(target);
    return
   }
   if(e.noPath||e.pos.distanceToSquared(target)>1.35**2){cancel();return}
   e.faceYaw=yawTo(e.pos,leg?to:from);
   e.crouch=target===ground;
   if(rig)rig.parcelGrip=e.crouch?'ground':'tailgate';
   if((reaching+=dt)<.65)return;
   if(leg){job.done=true;release();return}
   job.carrying=job.picked=true;
   if(rig)rig.parcelGrip='carry';
   leg=1;e.crouch=false;walking=false;reaching=0
  }
  function update(dt){
   if(job.done||job.failed)return;
   if(!available(e)||e.duty!==duty||!ai.enemies.includes(e)||ai.alert==='combat'||(time+=dt)>45){
    cancel();return
   }
   drop.copy(e.pos);
   if(job.carrying)e.actor.hand(true,pos)
  }
  e.chatCd=Math.max(1,e.chatCd);
  e.duty=duty;
  // On confiscation the inspector already has the bag at the window.
  if(!rear){
   leg=1;job.picked=job.carrying=true;
   if(rig)rig.parcelGrip='carry';
   e.actor.hand(true,pos)
  }
  return job
 }
 return {start,seize}
}
