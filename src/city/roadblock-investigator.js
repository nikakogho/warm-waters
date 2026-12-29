import {Vector3} from 'three';
import {go,halt} from '../ai/move.js';
import {yawTo} from '../ai/types.js';

// Vehicle bodies are not baked into the walking grid. Check a short strip
// along the passenger side of the lorry, including sideways roadblocks.
function clearance(p,c,axis,w,h){
 if(Math.abs(p.y-c.y)>3)return Infinity;
 const x=p.x-c.x,z=p.z-c.z;
 return Math.hypot(Math.max(0,Math.abs(x*axis.z-z*axis.x)-w),
                   Math.max(0,Math.abs(x*axis.x+z*axis.z)-h))
}
function gap(p,{body:b}){
 return clearance(p,b.pos,b.B,...(b.kit?.extents??[1.1,2.25]))
}

export function startInvestigation(g,a,blocker,seatHp,restored=null){
 const {ai}=g,paths=ai.debug?.paths;
 let released=!!restored?.released;
 if(!paths||!released&&(a.wreck||a.captured||!seatHp)||!restored&&(ai.alert!=='calm'||a.speed>.25||!blocker))return null;
 const saved=restored&&paths.snap(new Vector3().fromArray(restored.pos),new Vector3(),2);
 if(restored&&!saved)return null;
 const origin=a.mesh.position,dir=a.dir,right=new Vector3(-dir.z,0,dir.x).normalize();
 const sample=new Vector3();
 function free(p){
  for(const b of g.city.life.traffic)
   if(clearance(p,b.mesh.position,b.dir,b.width,b.half)<.48)return false;
  for(const k of g.vehicles.cars)if(gap(p,k)<.48)return false;
  return true
 }
 function strip(from,to){
  if(!paths.clear2(from,to))return false;
  const n=Math.ceil(from.distanceTo(to)/.32);
  for(let i=1;i<=n;i++){
   sample.lerpVectors(from,to,i/n);
   if(!paths.ok(sample.x,sample.y,sample.z)||!free(sample))return false
  }
  return true
 }
 const cab=origin.clone().addScaledVector(dir,1.56).addScaledVector(right,a.width+1);
 const door=released?saved:paths.snap(cab,new Vector3(),2);
 if(!released&&(!door||door.distanceToSquared(cab)>1.25**2||!free(door)))return null;
 const target=door.clone();
 // Stop near the first reachable corner, never walk through the obstruction.
 let best=Infinity;
 if(!released&&blocker)for(let i=1;i<=18;i++){
  sample.copy(door).addScaledVector(dir,i*.4);
  sample.y=g.world.groundAt(sample.x,sample.z);
  if(!Number.isFinite(sample.y)||!free(sample))break;
  const distance=gap(sample,blocker);
  if(distance<best){target.copy(sample);best=distance}
  if(best<=.95)break
 }
 const start=saved||door;
 if(!released&&!free(start))return null;
 const viable=best<2.4&&target.distanceToSquared(door)>2**2&&strip(door,target);
 if(!restored&&(!viable||ai.enemies.some(e=>e.alive&&e.pos.distanceToSquared(door)<1)||
    g.player.pos.distanceToSquared(door)<1))return null;
 const e=ai.placePost({id:'roadblock-'+a.id,type:'rifleman',pos:start,yaw:yawTo(door,target)});
 if(!e)return null;
 e.home.copy(door);
 e.health=Math.min(e.maxHealth,restored?.health??e.maxHealth*seatHp/2);
 let left=restored?.remaining??6,back=!viable||!!restored?.returning,phase='',result='away';
 let elapsed=0;
 function duty(A){
  e.chatCd=Math.max(e.chatCd,1);
  const goal=back?door:target;
  if(e.pos.distanceToSquared(goal)<.28**2){
   if(phase!=='watch'){
    halt(A,e);phase='watch';
    if(!back)e.actor.play?.('talk')
   }
   if(!back)e.faceYaw=yawTo(e.pos,blocker.body.pos);
   return
  }
  if(!strip(e.pos,goal)){
   halt(A,e);phase='';back=true;return
  }
  const next=back?'back':'out';
  if(phase!==next||!e.path){
   phase=next;e.faceYaw=null;
   go(A,e,goal,1.8,{direct:true})
  }
 }
 if(!released){e.chatCd=1;e.duty=duty}
 function clearDuty(){
  e.checkingVan=false;
  if(e.duty!==duty)return;
  e.duty=null;
  if(e.state==='post'){halt(ai.debug,e);e.faceYaw=null}
 }
 function release(){
  clearDuty();released=true;
  e.home.copy(e.pos)
 }
 function dismiss(){
  clearDuty();
  const tag=e.tagged;e.tagged=false;
  if(ai.withdrawPost(e)){result='returned';return true}
  e.tagged=tag;return false
 }
 function update(dt,stillBlocked){
  e.checkingVan=false;
  if(result!=='away')return result;
  if(!e.alive||e.yielded||e.tied||!ai.enemies.includes(e)){
   release();return result='gone'
  }
  if(released)return result;
  if(!stillBlocked||a.driverOut||(elapsed+=dt)>15)back=true;
  if(e.state!=='post'||e.held||e.asleep||e.awareness>.3||e.duty!==duty){
   back=true;phase='';return result
  }
  if(!back&&phase==='watch'&&(left-=dt)<=0)back=true;
  e.checkingVan=!back&&phase==='watch';
  if(back&&e.pos.distanceToSquared(door)<.4**2&&e.awareness<=.15&&ai.alert==='calm'&&!a.wreck){
   if(!dismiss()&&!e.duty)e.duty=duty
  }
  return result
 }
 return {enemy:e,update,release,dismiss,snapshot:()=>({pos:e.pos.toArray(),health:e.health,remaining:left,returning:back,released})}
}
