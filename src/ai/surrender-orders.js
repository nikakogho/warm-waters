import {Vector3} from 'three';
import {d3} from './types.js';
import {go,move} from './move.js';

const point=new Vector3(),ray=new Vector3();
const compass=['north','northeast','east','southeast','south','southwest','west','northwest'];
const job={sniper:'Sniper',officer:'Officer',rifleman:'Rifleman',heavy:'Heavy'};

// A hostage cannot see the contents of the global enemy array. Give one rough
// last position in his own sector, never a live tracker or a tag objective.
export function report(A,e){
 let nearest=null,best=42;
 for(const q of A.enemies){
  if(!q.alive||q.asleep||q.script||q.streetPost!==e.streetPost)continue;
  const d=d3(q.pos,e.pos);
  if(d<best&&!A.apart(q.pos,e.pos)){best=d;nearest=q}
 }
 if(!nearest)return 'Nobody else on my watch.';
 const dx=nearest.pos.x-e.pos.x,dz=nearest.pos.z-e.pos.z;
 const bearing=compass[(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8];
 return (job[nearest.type]||'Soldier')+' last seen '+bearing+' · about '+Math.max(5,5*Math.round(best/5))+' m'
}

// Looking through binoculars, standing with hands empty or pointing an empty
// gun at a guard is not an armed challenge. Normal pressure still applies to
// men hurt or disarmed by a struggle.
export function armed(ctx){
 const w=ctx.weapons,p=ctx.player;
 return !!w?.current&&w.current.mag>0&&!w.holstered&&!w.hidden&&!w.throwing&&!w.reloading&&
  !p.handsBusy&&!p.sprinting&&!p.binoculars&&!p.carrying&&!p.blocked
}

export function pressure({hurt,robbed,alone,aimed,ordered,spent,urged,leader}){
 if(!(hurt||aimed||robbed)||hurt+robbed+alone+aimed+spent<2)return 0;
 return (hurt?.24:0)+(robbed?.3:0)+(alone?.2:0)+(aimed?.22:0)+(urged?.15:0)+
  (ordered&&aimed?.17:0)+(spent?.08:0)-(leader?.13:0)
}

// Narrow window for an automatic burst already in flight. Blast damage,
// enemies, melee and a deliberate fresh trigger pull are unaffected.
export function inBurstGrace(A,e,i){
 if(!e.yielded||A.t>=e.graceUntil||!e.graceUntil||(i.by??'player')!=='player')return false;
 const key=i.weapon?.id??i.weapon;
 return /^(ak|smg|shotgun|pistol|revolver|carbine|lmg|rifle)$/.test(key)&&!A.ctx.input.pressed('fire')
}

// Orders and prisoner interaction run in the ordinary simulation. No new
// input listener, no second UI overlay, and no scans on distant guards.
export function surrenderOrders(A,will,unlist){
 const {ctx}=A;
 const bound=new Set();
 let releaseAt=0,chosen=null,lastOrder=-10;
 function question(e){
  if(e.asked)return;
  e.asked=true;
  const answer=report(A,e);
  ctx.ui?.subtitle?.('Prisoner',answer,4);
  ctx.bus.emit('enemy:questioned',{enemy:e,pos:e.pos.clone(),answer})
 }
 function release(e){
  if(!e.yielded||!e.tied||e.released)return;
  unlist(e);bound.delete(e);e.released=true;e.tied=false;e.faceYaw=null;e.state='released';
  e.actor.play('surrender');
  // A short retreat to a walkable place. Never phase out, walk through the
  // nearest wall or pick the surrendered rifle back up.
  const away=e.pos.clone().sub(A.P.pos).setY(0).normalize();
  for(const angle of [0,1.1,-1.1]){
   const dest=A.paths.snap(away.clone().applyAxisAngle(new Vector3(0,1,0),angle).multiplyScalar(16).add(e.pos),new Vector3(),4);
   if(!dest||Math.abs(dest.y-e.pos.y)>4)continue;
   go(A,e,dest,2.7);break
  }
  ctx.bus.emit('enemy:released',{enemy:e,pos:e.pos.clone()});
  ctx.ui?.toast?.('Released · leaving unarmed','good')
 }
 function order(e){
  if(A.t-lastOrder<2)return;
  lastOrder=A.t;
  if(e)e.orderedUntil=A.t+1.6;
  ctx.bus.emit('noise',{pos:A.P.pos.clone(),kind:'voice',radius:16});
  if(e)ctx.bus.emit('enemy:ordered',{enemy:e,pos:e.pos.clone()});
  ctx.ui?.subtitle?.('Tako','Drop it. Hands up!',1.5)
 }
 function update(){
  const p=ctx.player,I=ctx.input,W=ctx.weapons;
  if(!A.P.active||p.mode!=='walk'||p.handsBusy||p.carrying||p.binoculars||p.blocked||p.sprinting){
   chosen=null;return
  }
  const demand=W.aiming&&armed(ctx);
  if(!demand&&!bound.size){chosen=null;return}
  ray.set(-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch));
  let target=null,best=Infinity;
  for(const e of demand?A.enemies:bound){
   const prisoner=e.yielded&&e.tied;
   if(!prisoner&&!(demand&&e.alive&&e.state==='combat'&&e.sees>0&&will(e)&&!e.script&&!e.held))continue;
   const d=e.pos.distanceToSquared(A.P.pos);
   if(d>best||d>(prisoner?2.25**2:12**2))continue;
   point.copy(e.pos);point.y+=1.12;
   const length=point.distanceTo(A.P.eye);
   if((point.dot(ray)-A.P.eye.dot(ray))<length*(prisoner?.67:Math.cos(.05+.5/Math.max(1,length))))continue;
   if(!A.los(A.P.eye,point))continue;
   target=e;best=d
  }
  if(target!==chosen){chosen=target;releaseAt=0}
  if(!target){
   const pair=ctx.city?.life?.traffic;
   if(demand&&!p.promptText&&!I.down('fire')&&pair){
    const fresh=A.t-lastOrder>=2&&I.pressed('order');
    if(pair[1]?.crew?.demand?.(A.P.eye,ray,A.t,fresh)||
       pair[0]?.crew?.demand?.(A.P.eye,ray,A.t,fresh))order(null)
   }
   return
  }
  if(target.tied){
   if(I.pressed('order'))question(target);
   if(!I.down('releasePrisoner'))releaseAt=0;
   else if(I.pressed('releasePrisoner'))releaseAt=A.t+.8;
   if(releaseAt&&A.t>=releaseAt){release(target);chosen=null;return}
   if(!p.promptText||releaseAt)ctx.ui.prompt(target.asked?'[U] Hold to release':'[Y] Question   [U] Hold to release',releaseAt?1-(releaseAt-A.t)/.8:undefined)
  }else{
   if(I.pressed('order'))order(target);
   if(!p.promptText&&A.t-lastOrder>=2)ctx.ui.prompt('[Y] Demand surrender')
  }
 }
 return {update,bound,reset(){bound.clear();chosen=null;releaseAt=0;lastOrder=-10},
  retreat(e,dt){
   if(e.arrived&&e.speed<.01)return;
   e.stagger-=dt;move(A,e,dt)
  }}
}
