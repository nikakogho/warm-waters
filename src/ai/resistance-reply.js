import {wrap,yawTo} from './types.js';
import {go} from './move.js';
import {friendInWay} from './fire.js';

// This contact belongs to the ambush, never to the player detection system.
// Leave patrol paths and search memory intact. A guard already fighting the
// player or busy at a checkpoint does not turn away to join this exchange.
const available=e=>e.alive&&!e.aid&&e.streetPost&&!e.script&&!e.held&&!e.asleep&&!e.egress&&
 !e.yielded&&!e.disarmed&&!e.chat&&!e.checkingVan&&!e.freeing&&
 !(e.sees>0||e.rate>0||e.reload>0||e.busyT>0||e.stagger>0||e.turnT>0)&&
 ['post','patrol','return','search','investigate','suspicious'].includes(e.state);

export function resistanceReply(A){
 const {ctx}=A;
 let lane,next=0;
 function reset(){
  if(lane)for(const {e} of lane.pair){
   if(!e.alive||!A.enemies.includes(e)||e.state==='combat'||e.held||e.script)continue;
   e.actor.aimAt?.(null);
   if(e.state==='post'||e.state==='patrol'||e.state==='return'){
    e.faceYaw=e.path?null:e.postYaw;e.lookT=0;
    if(e.stagger<=0)e.actor.play?.('lower')
   }
  }
  lane=null
 }
 const clear=(p,q)=>!ctx.city?.steam?.blocks?.(p,q)&&A.los(p,q);
 // One active spike ambush. A turret can win the race, or the rebel can
 // leave before the rifleman's aim settles. A reply may withdraw synchronously.
 ctx.bus.on('resistance:withdraw',({fighter}={})=>{
  if(lane&&lane.fighter===fighter)reset()
 });
 ctx.bus.on('resistance:shot',({pos,target,fighter,foe})=>{
  if(!A.running||lane||A.t<next||!pos||!target)return;
  const candidates=[];
  for(const e of A.enemies){
   if(!available(e)||e.eye.distanceToSquared(pos)>42**2||A.apart(e.pos,pos))continue;
   candidates.push({e,score:foe!=null&&e.id===foe?-1:e.eye.distanceToSquared(pos)+.5*e.eye.distanceToSquared(target)})
  }
  // Give the nearest squad the opportunity. Bound visibility work even
  // if several relief trucks have just unloaded.
  candidates.sort((a,b)=>a.score-b.score);
  const pair=[];
  for(const {e} of candidates.slice(0,5)){
   if(!clear(e.eye,pos))continue;
   pair.push({e,at:A.t+(pair.length?1.65:1.15)});
   e.actor.play?.('aim');e.actor.aimAt?.(pos);
   if(pair.length===2)break
  }
  if(!pair.length)return;
  lane={pair,fighter,source:pos.clone(),until:A.t+2.75,start:A.t};
  if(fighter&&pair.length===2)spread(pair[1].e,pair[0].e,pos);
 });
 // The second guard can widen a stationary firing line by a few steps.
 // Stay on connected ground and never replace an active patrol path.
 function spread(e,lead,source){
  if(e.state!=='post'||e.path||e.waiting||e.duty||e.type!=='rifleman'||
     !A.D?.flankers||A.level==='combat'||A.enemies.some(q=>q.alive&&q.role==='flank'&&q.state==='combat'))return;
  const a=A.paths.snap(e.pos);
  if(!a)return;
  const yaw=yawTo(a,source),x=Math.cos(yaw),z=-Math.sin(yaw);
  const side=(a.x-lead.pos.x)*x+(a.z-lead.pos.z)*z<0?-1:1;
  const b=A.paths.snap(a.clone().set(a.x+x*side*3,a.y,a.z+z*side*3),undefined,1);
  if(!b||a.distanceToSquared(b)>4**2||a.distanceToSquared(b)<2**2||
     !ctx.nav.walkable(a,b)||!clear(b.clone().setY(b.y+1.5),source))return;
  go(A,e,b,2.5,{direct:true});
  e.away=true;e.wait=3
 }
 return {
  get active(){return !!lane},
  reset(){reset();next=0},
  update(){
   if(A.t>=lane.until){reset();return}
   if(lane.fired)return;
   const {source,pair}=lane;
   for(const guard of pair){
    const {e}=guard;
    if(!available(e)||!A.enemies.includes(e)||A.apart(e.pos,source))continue;
    e.faceYaw=yawTo(e.pos,source);
    if(A.t<guard.at||Math.abs(wrap(e.yaw-e.faceYaw))>.14||e.mag<=1)continue;
    guard.at=A.t+.28;
    const muzzle=e.actor.muzzle?.()||e.eye;
    if(e.eye.distanceToSquared(source)>42**2||!clear(e.eye,source)||
       !A.los(muzzle,source)||friendInWay(A,e,source))continue;
    // Only the rebel receives this shot. Do not call enemyFire, alarm or
    // player-targeted hearing, and never promote the contact to A.squad.
    const pos=muzzle.clone();
    next=lane.fighter?lane.start+1.8:A.t+4;lane.fired=true;lane.until=A.t+.32;
    e.mag--;
    ctx.bus.emit('resistance:reply',{pos,target:source,...lane.fighter&&{fighter:lane.fighter}});
    e.actor.play?.('fire');
    return
   }
  }
 }
}
