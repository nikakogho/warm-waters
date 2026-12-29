import {Vector3} from 'three';
import {yawTo,wrap} from './types.js';
import {go,halt} from './move.js';
import {dropToken} from './fire.js';

// One pair at a time. Both remain ordinary living combatants throughout.
// Use squad memory for cover, not the player's hidden current position.
export function fieldAid(A){
 const {bus}=A.ctx,threat=new Vector3(),low=new Vector3(),other=new Vector3();
 let pair=null,next=0,clock=0;
 const ready=e=>e.alive&&e.health>0&&e.state==='combat'&&e.type==='rifleman'&&
  !e.held&&!e.asleep&&!e.script&&!e.egress&&!e.duty&&!e.yielded&&!e.disarmed&&!e.freeing&&
  !e.sees&&!e.giveT&&!(e.orderedUntil>A.t)&&!(e.urged>A.t)&&!(e.stagger>0)&&!(e.busyT>0)&&
  !(e.coverUntil>A.t)&&e.phase!=='duck'&&e.role!=='flank'&&A.t-e.hitT>1&&A.t-e.lastSeen>1;
 function sheltered(pos){
  low.copy(pos);low.y+=1.08;
  return low.distanceToSquared(threat)>8**2&&!A.los(low,threat)&&!A.ctx.city?.fuelDrums?.dangerAt?.(pos)
 }
 function together(a,b){
  low.copy(a);low.y+=.86;other.copy(b);other.y+=.86;
  return Math.abs(a.y-b.y)<.6&&!A.apart(a,b)&&A.los(low,other)
 }
 function emit(stage){
  bus.emit('enemy:aid',{stage,patient:pair.patient.id,helper:pair.helper.id})
 }
 function end(ok=false){
  if(!pair)return;
  const {patient,helper}=pair;
  if(ok){
   patient.bandaged=true;
   // Stay below the injury threshold for surrender. Never restore armour.
   patient.health=Math.min(patient.maxHealth*.46,patient.health+patient.maxHealth*.2)
  }
  for(const e of [patient,helper]){
   e.aid=false;
   if(!e.alive||e.held||e.yielded||e.script||e.state!=='combat'||!A.enemies.includes(e))continue;
   halt(A,e);e.faceYaw=null;e.role=null;e.phase='';e.spot=null;e.crouch=false;
   e.canShoot=!e.disarmed;e.actor.play?.('idle');
   if(e.canShoot)e.actor.play?.('aim')
  }
  emit(ok?'treated':'interrupted');pair=null;next=A.t+6
 }
 function start(patient){
  let helper,range=9**2;
  for(const e of A.enemies){
   if(e===patient||e.health<e.maxHealth*.6||e.role==='retreat'||e.reload>0||!ready(e))continue;
   const d=e.pos.distanceToSquared(patient.pos);
   if(d>=range||!together(e.pos,patient.pos)||!sheltered(e.pos))continue;
   range=d;helper=e
  }
  if(!helper)return;
  const near=range<=1.05**2;
  let goal;
  if(!near){
   other.subVectors(helper.pos,patient.pos).setLength(.87).add(patient.pos);
   goal=A.paths.snap(other,new Vector3(),2);
   if(!goal||goal.distanceToSquared(patient.pos)>1.5**2||!sheltered(goal))return
  }
  pair={patient,helper,check:0,until:A.t+4,work:0};
  for(const e of [patient,helper]){
   halt(A,e);dropToken(e);e.burst=0;e.aid=true;e.canShoot=false;e.faceYaw=null;
   e.actor.aimAt?.(null);e.actor.play?.('lower')
  }
  patient.crouch=true;
  helper.noPath=false;
  if(goal)go(A,helper,goal,3.25);
  emit('approach')
 }
 function reset(){if(pair)pair.patient.aid=pair.helper.aid=false;pair=null;next=clock=0}
 bus.on('reset',reset);
 bus.on('enemy:hit',({enemy})=>{if(enemy?.aid)end()});
 bus.on('impact',({point})=>{
  if(pair&&point&&Math.min(point.distanceToSquared(pair.patient.pos),point.distanceToSquared(pair.helper.pos))<2.5**2)end()
 });
 bus.on('explosion',({pos,radius})=>{
  if(pair&&pos&&Math.min(pos.distanceToSquared(pair.patient.pos),pos.distanceToSquared(pair.helper.pos))<Math.max(7,radius||0)**2)end()
 });
 function update(dt){
  if(A.t<clock)reset();
  clock=A.t;
  if(!pair&&(A.level!=='combat'||A.t<next))return;
  if(!A.squad.known||A.level!=='combat'||!A.running)return end();
  threat.copy(A.squad.pos);threat.y+=1.55;
  if(!pair){
   next=A.t+.45;
   for(const e of A.enemies){
    if(e.health>e.maxHealth*.35||e.bandaged||e.path||e.waiting||!ready(e)||!sheltered(e.pos))continue;
    start(e);break
   }
   return
  }
  const {helper:h,patient:p}=pair;
  if(!ready(h)||!ready(p)||!A.enemies.includes(p)||!A.enemies.includes(h)||h.noPath||
     p.health>p.maxHealth*.35||pair.work===0&&A.t>pair.until)return end();
  if(A.t>=pair.check||pair.work+dt>=3){
   if(!sheltered(p.pos)||!sheltered(h.pos)||!together(p.pos,h.pos))return end();
   pair.check=A.t+.16
  }
  if(h.pos.distanceToSquared(p.pos)>1.06**2){
   if(pair.work)return end();
   if(!h.waiting&&!h.path){
    // Nav stops short of a cell centre. Close only the final fraction
    // of a metre, on a clear, walkable strip, to bring hands in reach.
    if(pair.closed||h.pos.distanceToSquared(p.pos)>1.6**2||!together(h.pos,p.pos))return end();
    other.subVectors(h.pos,p.pos).setLength(.79).add(p.pos);
    if(!A.paths.ok(other.x,other.y,other.z))return end();
    pair.closed=true;go(A,h,other,1.3,{direct:true})
   }
   return
  }
  if(h.path||h.waiting)halt(A,h);
  h.crouch=true;h.faceYaw=yawTo(h.pos,p.pos);
  p.faceYaw=yawTo(p.pos,h.pos)+.8;
  if(!pair.work){
   if(Math.abs(wrap(h.yaw-h.faceYaw))>.35)return;
   h.actor.play?.('dressWound');emit('treating')
  }
  if((pair.work+=dt)>=3)end(true)
 }
 return {update}
}
