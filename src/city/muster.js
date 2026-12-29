import {goHome} from '../ai/calm.js';
import {go} from '../ai/move.js';
import {TYPES} from '../ai/types.js';

// A temporary job in thinkCalm. The AI retains its post, patrol, sight,
// hearing and combat state. No position or persistent assignment changes.
const available=e=>e.alive&&!e.held&&!e.yielded&&!e.asleep&&!e.chat&&!e.egress&&
 !(e.turnT>0)&&(e.state==='post'||e.state==='patrol');
function detail(e,goal,yaw,seconds){
 let owner=null,elapsed=0,watch=0,done=false;
 function release(){
  done=true;
  if(e.duty!==duty)return;
  e.duty=null;
  // Alert guards already have a new goal and will walk home themselves.
  if(owner&&owner.enemies.includes(e)&&available(e)){
   if(e.awareness<=.3)goHome(owner,e);
   else go(owner,e,e.route.length>1?e.route[e.ri]:e.home,TYPES[e.type].walk)
  }
 }
 function duty(A,_guard,dt){
  e.chatCd=Math.max(e.chatCd,1);
  if(!owner){
   owner=A;
   go(A,e,goal,TYPES[e.type].walk*1.25)
  }
  if(e.path||e.waiting){e.faceYaw=null;return}
  if(e.noPath||e.pos.distanceToSquared(goal)>2.5**2){release();return}
  watch+=dt;
  e.faceYaw=yaw+Math.sin(watch*.65)*.75;
  if(watch>=seconds)release()
 }
 e.chatCd=Math.max(e.chatCd,1);
 e.duty=duty;
 return {
  update(dt){
   if(!watch)elapsed+=dt;
   if(!done&&(!available(e)||e.duty!==duty||elapsed>45))release();
   return !done
  },release
 }
}

export function beginMuster(g,h,candidates,bluff=false){
 if(g.ai.alert!=='calm')return null;
 const eligible=candidates.filter(({e})=>e&&e.streetPost&&!e.duty&&!e.script&&available(e)&&e.awareness<=.15);
 // Leave the long-range watch in place. Prefer the officer and the soldier
 // covering the alarm rather than the men already beside the rendezvous.
 const rank=e=>e.type==='officer'?-1:e.pos.distanceToSquared(h.alarm);
 eligible.sort((a,b)=>rank(a.e)-rank(b.e));
 const jobs=[];
 for(const {e} of eligible){
  if(e.duty||e.type==='sniper'||bluff&&(e.type!=='rifleman'||e.disarmed))continue;
  const goal=h.at(bluff||jobs.length?11:15,10);
  if(e.pos.distanceToSquared(goal)<4**2)continue;
  jobs.push(detail(e,goal,h.yaw+Math.PI,bluff?12:20));
  if(bluff||jobs.length===2)break
 }
 if(!jobs.length)return null;
 function cancel(){for(const j of jobs)j.release()}
 return {
  count:jobs.length,cancel,
  update(dt){
   if(g.ai.alert==='combat')cancel();
   let active=false;
   for(const j of jobs)if(j.update(dt))active=true;
   return active
  }
 }
}
export {detail as patrolDetail};
