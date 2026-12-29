import {checkpointBoard} from './checkpoint-board.js';
import {Vector3} from 'three';
import {clearSight} from './street-sight.js';

// The outbound sentry checks an empty returning truck. Only a close
// formation can trigger a check. A separated pair never falls further
// behind on later laps. No teleport, extra personnel or scripted restart.
export function truckCheck(g,escort,truck,transport){
 const eye=new Vector3(),cab=new Vector3();
 let board,refresh=0;
 let guard=null,site=null,passed=false,left=0,sight=0;
 function event(stage){g.bus.emit('city:truckCheck',{stage,observer:guard.id})}
 function reset(){
  truck.checkingIn=false;
  guard=null;site=null;passed=false
 }
 function end(stage){
  truck.checkingIn=false;
  if(guard){event(stage);guard=null}
 }
 function quiet(c){
  return g.mission?.id==='stairs'&&g.story?.roaming&&g.ai?.isReal&&g.ai.alert==='calm'&&g.player.alive&&
   !g.metro?.active&&!c.chapters?.running&&!c.boxing?.active&&!c.extraction?.active&&!c.fatherRide?.active&&!c.activities?.summary?.()&&
   !c.life.alerted&&!c.occupation?.wanted&&!c.occupation?.plateWatch?.tracking&&!c.occupation?.inspection?.active&&
   !c.seizures?.truckBusy&&!transport.manifest.length&&c.roadInspections?.active?.post!=='camera'&&
   c.smuggling?.phase!=='loaded'&&!c.territories?.liberated?.('rustaveli')
 }
 function ready(a){
  return !a.wreck&&!a.captured&&!a.driverOut&&!a.crew?.away&&!a.fire&&!a.detonate&&!(a.stop>0)
 }
 function available(e){
  return e?.alive&&e.streetPost&&e.state==='post'&&!e.held&&!e.asleep&&!e.disarmed&&!e.yielded&&
   !e.duty&&!e.chat&&e.awareness<=.15&&
   Math.hypot(e.pos.x-site.x+11.5*site.dz,e.pos.z-site.z-11.5*site.dx)<3
 }
 function update(dt){
  const c=g.city;
  site??=c?.posts?.approaches?.find(q=>q.post==='camera');
  if(!site)return;
  if(g.scene&&typeof document!=='undefined'&&(refresh-=dt)<=0){
   refresh=.4;
   const near=g.player.pos.distanceToSquared(eye.set(site.x,g.player.pos.y,site.z))<155**2;
   if(near&&!board)board=checkpointBoard(g,site);
   if(board)board.visible=near&&!c.territories?.liberated?.('rustaveli')
  }
  const p=truck.mesh.position,x=site.x-p.x,z=site.z-p.z;
  if(Math.abs(x)>28||Math.abs(z)>28){
   if(guard)end('cancel');
   passed=false;return
  }
  const ahead=x*site.dx+z*site.dz-1.56;
  const start=!guard;
  if(start){
   if(passed||ahead>15||ahead<10||truck.speed<6||truck.limit<9||
      truck.dir.x*site.dx+truck.dir.z*site.dz<.98||Math.abs(x*site.dz-z*site.dx-5.4)>1)return;
   passed=true;
   const q=escort.mesh.position,gap=(q.x-p.x)*site.dx+(q.z-p.z)*site.dz;
   if(gap<10||gap>28||escort.speed<4||Math.abs((q.x-p.x)*site.dz-(q.z-p.z)*site.dx)>2||
      !ready(escort)||!ready(truck)||!quiet(c)||g.player.pos.distanceToSquared(p)>210**2)return;
   const e=g.ai.enemies.find(e=>e.id==='post-camera');
   if(!available(e)||e.turnT>0||Math.abs(truck.shift)>.45)return;
   guard=e;left=4;sight=0
  }
  left-=dt;
  if(!ready(escort)||!ready(truck)||!quiet(c)||!available(guard)||!g.ai.enemies.includes(guard)||
     ahead<-.5||Math.abs(truck.shift)>.45||left<=0&&!truck.checkingIn){
   end('cancel');return
  }
  if((sight-=dt)<=0){
   eye.copy(guard.pos);eye.y+=1.55;
   cab.copy(p).addScaledVector(truck.dir,1.56);cab.y+=2.25;
   if(!clearSight(g,eye,cab)){
    if(start)guard=null;else end('cancel');
    return
   }
   sight=.15;
   if(start)event('brake')
  }
  guard.turnYaw=Math.atan2(guard.pos.x-p.x,guard.pos.z-p.z);guard.turnT=.25;
  if(!truck.checkingIn&&ahead<.23&&truck.speed<.27){
   truck.checkingIn=true;left=3;
   guard.actor?.play?.('talk');event('papers')
  }
  if(truck.checkingIn&&left<=0){
   guard.actor?.play?.('salute');end('clear');return
  }
  // Ease down before the post. The normal drive loop retains all braking,
  // avoidance and collision limits, and accelerates out from rest.
  truck.limit=Math.min(truck.limit,truck.checkingIn||ahead<.2?0:Math.sqrt(9*ahead))
 }
 return {update,reset}
}
