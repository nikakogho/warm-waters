import {wrap,yawTo} from './types.js';
import {friendInWay} from './fire.js';

// This contact belongs to the ambush, never to the player detection system.
// Leave patrol paths and search memory intact. A guard already fighting the
// player or busy at a checkpoint does not turn away to join this exchange.
const available=e=>e.alive&&e.streetPost&&!e.script&&!e.held&&!e.asleep&&!e.egress&&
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
 ctx.bus.on('resistance:withdraw',reset);
 ctx.bus.on('resistance:shot',({pos,target})=>{
  if(!A.running||lane||A.t<next||!pos||!target)return;
  const candidates=[];
  for(const e of A.enemies){
   if(!available(e)||e.eye.distanceToSquared(pos)>42**2||A.apart(e.pos,pos))continue;
   candidates.push({e,score:e.eye.distanceToSquared(pos)+.5*e.eye.distanceToSquared(target)})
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
  if(pair.length)lane={pair,source:pos.clone(),until:A.t+2.75};
 });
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
    next=A.t+4;lane.fired=true;lane.until=A.t+.32;
    e.mag--;
    ctx.bus.emit('resistance:reply',{pos,target:source});
    e.actor.play?.('fire');
    return
   }
  }
 }
}
