import {streetLedge,streetStep} from './street-ledge.js';
// Locomotion: walk / sprint / crouch / slide / jump, mantle, climbs, ziplines, recovery.
import {Motor,STEP} from './motor.js';
export const STAND=1.78,CROUCH=1.12;
const WALK=4.3,SPRINT=7.3,CREEP=2.2,AIM=2.7,ACC=46,DEC=34,AIR=11,G=19,JUMP=5.9,COYOTE=.13,BUFFER=.15;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=t=>t*t*(3-2*t);
export function createMovement(ctx,P){
 const{THREE,input,physics,bus}=ctx,V=()=>new THREE.Vector3(),motor=new Motor(physics),a=V(),b=V(),c=V(),d=V(),wish=V();
 const street=streetLedge(ctx,P,motor,STAND);
 const NEED_SPRINT=.35;let sinceGround=0,sinceJump=9,crouchHeld=0,crouchToggledAt=0,slideT=0,airTop=0,stuckT=0,deepT=0,wedgeT=0,safeT=0,oobT=0,noSprint=0,man=null,climb=null,zip=null,ledge=null,ledgeT=0,climbCd=0;
 const safe=[],last=V(),seal=new THREE.Ray();let sealT=0,sealed=0;
 const M={motor,
  reset(){sinceGround=0;sinceJump=9;crouchHeld=slideT=stuckT=deepT=wedgeT=safeT=oobT=noSprint=climbCd=0;man=climb=zip=ledge=null;sealT=sealed=0;safe.length=0;motor.grounded=false;P.mode='walk';P.sliding=P.sprinting=false;P.grounded=false;P.height=STAND;P.crouched=false;airTop=P.pos.y;
   const s=motor.support(P.pos,1.2,3);if(s.hit){P.pos.y=s.y;motor.grounded=P.grounded=true}motor.resolve(P.pos,STAND,false);safe.push(P.pos.clone());last.copy(P.pos)},
  stopSprint(){noSprint=.25},
  setCrouch(on){if(on===P.crouched)return true;if(!on&&!canStand())return false;P.crouched=on;P.height=on?CROUCH:STAND;return true},
  get ledge(){return ledge},get hold(){return man?.hold},get activeZip(){return zip},get activeClimb(){return climb?.k},get climbTarget(){return nearClimb()},get zipTarget(){return nearZip()},
  startClimb,startZip,dropZip(){if(!zip)return;zip=null;P.mode='walk';climbCd=.6;motor.grounded=false;airTop=P.pos.y;P.vel.multiplyScalar(.65);P.vel.y=Math.min(P.vel.y,-1.5);P.setHands();bus.emit('player:zip',{on:false,pos:P.pos})},teleport(p){P.pos.copy(p);P.vel.set(0,0,0);motor.grounded=motor.over=false;P.mode='walk';man=climb=zip=null;const s=motor.support(P.pos,1.5,4);if(s.hit){P.pos.y=s.y;motor.grounded=true}motor.resolve(P.pos,P.height,false);airTop=P.pos.y},
  update(dt){climbCd-=dt;if(P.ski?.active)return P.ski.update(dt); // skis, chairlift (src/player/ski.js); only a world with snow has them
   if(P.mode==='flight'||P.flight?.tryFall?.()){
    P.flight.update(dt);airTop=P.pos.y;sinceJump=9;sinceGround=9;ledge=null;ledgeT=0;
    return
   }
   if(P.mode==='mantle')return mantleStep(dt);if(P.mode==='climb')return climbStep(dt);if(P.mode==='zip')return zipStep(dt);if(P.mode==='takedown'||P.mode==='struggle'||P.mode==='scene'||P.mode==='turret'||P.mode==='grapple')return;
   walk(dt);recover(dt)}};
 const canStand=()=>motor.fits(P.pos,STAND,.05)&&motor.headroom(P.pos,STAND);
 const fwd=o=>o.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));

 function walk(dt){const ax=input.axis(),grounded=motor.grounded,aiming=!!ctx.weapons?.aiming||P.binoculars,moving=Math.hypot(ax.x,ax.y)>.1,S=Math.sin(P.yaw),C=Math.cos(P.yaw);
  sinceGround=grounded?0:sinceGround+dt;sinceJump+=dt;noSprint-=dt;if(input.pressed('jump'))sinceJump=0;
  wish.set(ax.x*C-ax.y*S,0,-ax.x*S-ax.y*C);
  // sprint: hold, forward, not aiming/healing
  const wantSprint=input.down('sprint')&&ax.y>NEED_SPRINT&&!aiming&&P.healing<=0&&!P.rockAim&&noSprint<=0&&!P.carrying;
  if(wantSprint&&P.crouched&&!P.sliding&&input.pressed('sprint'))M.setCrouch(false);
  const wasSprint=P.sprinting;P.sprinting=wantSprint&&!P.crouched&&!P.sliding&&(grounded?P.speed>1||wasSprint:wasSprint);
  // crouch: tap toggles, hold = while held; from a sprint it slides
  if(input.pressed('crouch')){crouchHeld=0;const sp=Math.hypot(P.vel.x,P.vel.z);
   if(grounded&&(wasSprint||P.sprinting)&&sp>5.2)startSlide(sp);else if(P.sliding){P.sliding=false}else{const was=P.crouched;M.setCrouch(!was);crouchToggledAt=was?-1:0}}
  else if(input.down('crouch'))crouchHeld+=dt;
  if(input.released('crouch')&&crouchHeld>.4&&P.crouched&&!P.sliding&&crouchToggledAt===0)M.setCrouch(false);
  // ledge probe (cheap: a few rays, 12 Hz)
  const free=ctx.world.uptown?.survey&&ctx.story?.roaming&&!ctx.city?.chapters?.running&&!ctx.city?.chapters?.inside&&!ctx.metro?.active;
  ledgeT-=dt;if(ledgeT<=0||sinceJump<dt*1.5||!grounded&&(!free||ax.y>.2&&input.down('jump'))){
   ledgeT=.08;ledge=P.carrying?null:free?street():findLedge()
  }
  if(ledge&&climbCd<=0&&(sinceJump<BUFFER&&(grounded||sinceGround<COYOTE)&&ledge.h>.62||(!grounded&&ax.y>.2&&(input.down('jump')||sinceJump<.5)&&P.vel.y<3.2&&ledge.h>.35)))return startMantle(ledge);
  const water=grounded&&motor.s.surface==='water';P.inWater=water;
  const run=P.sprinting?SPRINT:P.crouched?CREEP:aiming||P.rockAim?AIM:P.healing>0?2.4:WALK,load=(P.carrying?P.loadK:1)*(P.wade??1);
  if(P.sliding){slideT+=dt;const n=motor.s.normal,sp=Math.hypot(P.vel.x,P.vel.z),down=grounded?(n.x*P.vel.x+n.z*P.vel.z)/Math.max(sp,.1):0,na=sp+(-6.2+down*17)*dt*(water?2:1);
    const k=Math.max(0,na)/Math.max(sp,.1);P.vel.x=P.vel.x*k+wish.x*3*dt;P.vel.z=P.vel.z*k+wish.z*3*dt;
    if(na<2.6||slideT>2.6||(grounded&&motor.hitWall&&sp<3)){P.sliding=false;P.crouched=true}
    else if(input.released('crouch')&&slideT>.45){P.sliding=false;M.setCrouch(false)}
  }else if(grounded){const n=motor.s.normal,up=-(n.x*wish.x+n.z*wish.z),slope=up>0?1-Math.min(.35,up*.5):1,sp=run*load*(water?.52:1)*slope*(ax.y<-.1?.82:1);
    approach(wish.x*sp,wish.z*sp,(moving?ACC:DEC)*dt)}
  else{const sp=Math.max(run,Math.min(Math.hypot(P.vel.x,P.vel.z),SPRINT+1));if(moving)approach(wish.x*sp,wish.z*sp,AIR*dt)}
  // jump
  if(sinceJump<BUFFER&&sinceGround<COYOTE&&P.vel.y<=.1&&!P.rockLock){if(P.sliding||P.crouched){const slid=P.sliding;P.sliding=false;if(!M.setCrouch(false)||!slid)sinceJump=9}
   if(sinceJump<BUFFER&&motor.headroom(P.pos,P.height+.1)){P.vel.y=JUMP*(water?.75:1);motor.grounded=false;sinceGround=9;sinceJump=9;airTop=P.pos.y;bus.emit('player:jump',{pos:P.pos})}}
  if(!motor.grounded){P.vel.y=Math.max(-32,P.vel.y-G*(P.vel.y<0?1.12:1)*dt);airTop=Math.max(airTop,P.pos.y)}else airTop=P.pos.y;
  const before=P.pos.y,wasG=motor.grounded;last.copy(P.pos);
  const land=motor.move(P.pos,P.vel,P.height,dt);
  if(motor.grounded&&wasG)P.stepOffset=clamp(P.stepOffset+before-P.pos.y,-.5,.5);
  if(wasG&&!motor.grounded){sinceGround=0;airTop=P.pos.y}
  P.grounded=motor.grounded;P.surface=motor.s.surface;P.speed=Math.hypot(P.vel.x,P.vel.z);
  if(land>0)onLand(land)
 }
 function approach(tx,tz,max){const dx=tx-P.vel.x,dz=tz-P.vel.z,l=Math.hypot(dx,dz);if(l<=max){P.vel.x=tx;P.vel.z=tz}else{P.vel.x+=dx/l*max;P.vel.z+=dz/l*max}}
 function onLand(v){const drop=airTop-P.pos.y;airTop=P.pos.y;if(v<2.6)return;P.landDip=Math.min(1,v/13);bus.emit('player:land',{speed:v,surface:P.surface,pos:P.pos});
  P.makeNoise(clamp((v-3)*1.6,0,20),'land');
  if(input.down('crouch')&&P.speed>5&&input.down('sprint'))startSlide(P.speed);
  // free under ~3.5 m, hurts at 5, deadly past ~11
  const soft=P.surface==='water'?.4:1,dmg=v>11.6&&drop>3?Math.pow(v-11.6,1.35)*6.5*soft:0;if(dmg>1){P.damage(dmg,{type:'fall',from:P.pos.clone()});P.vel.x*=.3;P.vel.z*=.3}}
 function startSlide(sp){P.sliding=true;P.sprinting=false;P.crouched=true;P.height=CROUCH;slideT=0;const k=Math.max(sp,8.8)/Math.max(sp,.1);P.vel.x*=k;P.vel.z*=k;P.makeNoise(9,'slide');bus.emit('player:slide',{pos:P.pos,surface:P.surface})}

 // ---- mantle
 function findLedge(){fwd(d);let wall=null;for(const h of[.6,1.1,1.6]){a.copy(P.pos);a.y+=h;const r=physics.raycast(a,d,.95);if(r&&Math.abs(r.normal.y)<.5&&-(r.normal.x*d.x+r.normal.z*d.z)>.45&&(!wall||r.distance<wall.distance))wall=r}
  if(!wall)return null;const reach=P.grounded?2.25:1.9;
  for(const inset of[.18,.42]){b.copy(P.pos).addScaledVector(d,wall.distance+inset);const top=P.pos.y+reach+.05;a.set(b.x,top,b.z);const h=motor.down(a.x,a.y,a.z,reach);if(!h||Math.abs(h.face.normal.y)<.7)continue;const lh=h.point.y-P.pos.y;if(lh<=STEP||lh>reach)continue;
   // clear above us, clear over the lip
   a.copy(P.pos);a.y+=1;c.set(P.pos.x,h.point.y+.35,P.pos.z);if(!physics.lineOfSight(a,c))continue;const py=h.point.y;b.y=py+.35;if(!physics.lineOfSight(c,b))continue;
   // vault thin walls: far side lower and free
   c.copy(P.pos).addScaledVector(d,wall.distance+1.05);const f=motor.down(c.x,py+.6,c.z,4);
   if(lh<1.45&&f&&py-f.point.y>.3&&py-f.point.y<2.4){c.y=py+.02;b.y=py+.6;a.set(c.x,py+.6,c.z);if(physics.lineOfSight(b,a)&&motor.fits(c,CROUCH))return{h:lh,to:c.clone(),vault:true,low:!motor.fits(c,STAND)}}
   c.copy(P.pos).addScaledVector(d,wall.distance+.38);c.y=py;const s=motor.support(c,.4,.4);if(!s.hit||s.steep)continue;c.y=s.y+.01;motor.resolve(c,CROUCH,false);if(!motor.fits(c,CROUCH))continue;return{h:lh,to:c.clone(),vault:false,low:!motor.fits(c,STAND)}}
  return null}
 function startMantle(l){man={t:0,dur:l.street?(l.vault?.45+l.h*.13:.34+l.h*.21):l.vault?.34+l.h*.1:.3+l.h*.2,from:P.pos.clone(),to:l.to,l,sp:Math.max(l.vault?3.6:1.2,Math.min(P.speed,l.vault?6:3))};P.mode='mantle';P.sliding=P.sprinting=false;P.vel.set(0,0,0);sinceJump=9;ledge=null;P.stepOffset=0;P.bigMantle=l.h>1.2||!!l.street;if(l.street){
    motor.grounded=P.grounded=false;
    const at=P.pos.clone().addScaledVector(fwd(d),l.edge+.03);
    at.y+=l.h+.025;
    man.hold={at,yaw:P.yaw,vault:l.vault}
   }
   P.setHands();bus.emit('player:mantle',{pos:P.pos,height:l.h})}
 function mantleStep(dt){const m=man;m.t+=dt/m.dur;const t=Math.min(1,m.t),up=smooth(Math.min(1,t/.68)),fw=smooth(clamp((t-.3)/.7,0,1));if(m.l.street)streetStep(P,m,t);else P.pos.set(m.from.x+(m.to.x-m.from.x)*fw,m.from.y+(m.to.y-m.from.y)*up+(m.l.vault?Math.sin(t*3.14)*.08:0),m.from.z+(m.to.z-m.from.z)*fw);P.mantleT=t;P.speed=0;
  if(m.t>=1){P.pos.copy(m.to);P.mode='walk';P.mantleT=0;if(m.l.low){P.crouched=true;P.height=CROUCH}fwd(d);P.vel.set(d.x*m.sp,0,d.z*m.sp);motor.grounded=!m.l.vault;
    if(m.l.street){
     P.grounded=motor.grounded=true;P.surface=motor.support(P.pos,.24,.28).surface;
     P.landDip=m.l.vault?.36:.12;
     if(!input.down('forward'))P.vel.set(0,0,0);
     bus.emit('player:step',{surface:P.surface,speed:m.sp,crouched:P.crouched,pos:P.pos})
    }
    airTop=P.pos.y;climbCd=.2;man=null;P.setHands();P.makeNoise(4,'land')}}

 // ---- ladders / vines
 function nearClimb(){if(P.carrying||P.mode!=='walk'||climbCd>0)return null;let best=null,bs=-9;for(const k of ctx.world.markers.climbs||[]){for(const end of['bottom','top']){const e=k[end];if(Math.abs(P.pos.y-e.y)<1.4&&Math.hypot(P.pos.x-e.x,P.pos.z-e.z)<1.35){if(!k.look)return{k,end}; // on a small landing two ladders are in reach: the one looked at counts
     const wx=k.bottom.x-k.normal.x*.4-P.pos.x,wz=k.bottom.z-k.normal.z*.4-P.pos.z,l=Math.hypot(wx,wz)||1,s=-(Math.sin(P.yaw)*wx+Math.cos(P.yaw)*wz)/l-l*.15+(end==='top'?-1:1)*P.pitch*.8;if(s>bs){bs=s;best={k,end}}}}
   // grab mid-way while falling or jumping past
   if(!P.grounded&&P.pos.y>k.bottom.y&&P.pos.y<k.top.y-.8){const t=(P.pos.y-k.bottom.y)/(k.top.y-k.bottom.y),x=k.bottom.x+(k.top.x-k.bottom.x)*t,z=k.bottom.z+(k.top.z-k.bottom.z)*t;if(Math.hypot(P.pos.x-x,P.pos.z-z)<1.1)return{k,end:'mid',t}}}return best}
 // Line the climber hangs on: in front of the rungs (`hold`), or out from the wall where the world does not say.
 function startClimb(tg){const k=tg.k,n=V();if(k.normal)n.copy(k.normal).setY(0);if(n.lengthSq()<.01)n.set(k.bottom.x-k.top.x,0,k.bottom.z-k.top.z);if(n.lengthSq()<.01)n.set(0,0,1);n.normalize();
  const line=k.bottom.clone();a.copy(k.bottom);a.y+=1.4;b.copy(n).negate();const w=!k.hold&&physics.raycast(a,b,1.6);if(k.hold)line.copy(k.hold);else if(w)line.copy(w.point).addScaledVector(n,.42).setY(k.bottom.y);
  const H=k.top.y-k.bottom.y;climb={k,n,line,H,s:tg.end==='top'?H-.9:tg.end==='mid'?tg.t*H:.25,in:0,from:P.pos.clone(),rung:0,exit:null};P.mode='climb';P.vel.set(0,0,0);P.sliding=P.sprinting=false;M.setCrouch(false);P.crouched=false;P.height=STAND;P.stepOffset=0;P.faceYaw=Math.atan2(n.x,n.z);P.grounded=false;P.setHands();bus.emit('player:climb',{on:true,pos:P.pos})}
 function endClimb(vx=0,vy=0,vz=0,cd=.65){climb=null;P.mode='walk';climbCd=cd;motor.grounded=false;airTop=P.pos.y;P.vel.set(vx,vy,vz);P.setHands();bus.emit('player:climb',{on:false,pos:P.pos})}
 const turnTo=(y,k)=>{let q=(y-P.yaw)%6.28319;if(q>Math.PI)q-=6.28319;if(q<-Math.PI)q+=6.28319;P.yaw+=q*k};
 function climbStep(dt){const k=climb;if(k.in<1&&!k.exit)turnTo(P.faceYaw,1-Math.exp(-14*dt));if(k.exit){const e=k.exit;e.t+=dt/.55;const t=Math.min(1,e.t),u=smooth(Math.min(1,t*1.6)),f=smooth(clamp((t-.3)/.7,0,1));P.pos.set(e.from.x+(e.to.x-e.from.x)*f,e.from.y+(e.to.y-e.from.y)*u,e.from.z+(e.to.z-e.from.z)*f);if(e.t>=1){endClimb();P.pos.copy(e.to);const s=motor.support(P.pos,.6,.8);if(s.hit){P.pos.y=s.y;motor.grounded=true;P.grounded=true}motor.resolve(P.pos,STAND,false)}return}
  const ax=input.axis(),y=ax.y,v=y*(input.down('sprint')?k.k.fast||3.3:k.k.speed||2.5);k.s+=v*dt;P.speed=Math.abs(v);k.in=Math.min(1,k.in+dt*5);a.copy(k.line);a.y+=k.s;P.pos.lerpVectors(k.from,a,smooth(k.in));if(k.in<1)k.from.y+=v*dt;
  k.rung+=Math.abs(v)*dt;if(k.rung>.55){k.rung=0;bus.emit('player:step',{surface:k.k.surface||'wood',speed:2,crouched:false,pos:P.pos,climb:true});P.makeNoise(3,'step')}
  // Jump or [E] always cleanly detaches from the ladder; crouch also drops off.
  if((input.pressed('jump')||input.pressed('interact'))&&k.in>=.18){P.pos.addScaledVector(k.n,.18);return endClimb(k.n.x*(input.pressed('jump')?3.2:1.6),input.pressed('jump')?2.6:.2,k.n.z*(input.pressed('jump')?3.2:1.6),.65)}
  if(input.pressed('crouch'))return endClimb(k.n.x*.8,0,k.n.z*.8,.65);
  // Stepping away or strafing off near the bottom floor detaches smoothly onto ground (never stuck).
  if(k.s<=.28&&(y<-.15||Math.abs(ax.x)>.65)){
   k.s=0;a.copy(k.k.bottom).addScaledVector(k.n,.22);P.pos.copy(a);
   endClimb(k.n.x*1.2,0,k.n.z*1.2,.65);
   const s=motor.support(P.pos,1,1.2);if(s.hit){P.pos.y=s.y;motor.grounded=P.grounded=true}
   motor.resolve(P.pos,STAND,false);return
  }
  if(k.s>=k.H-.35&&y>0){const to=k.k.top.clone();if(Math.hypot(to.x-k.line.x,to.z-k.line.z)<.6)to.copy(k.line).addScaledVector(k.n,-.95).setY(k.k.top.y);let s=motor.support(to,1,1.5);if(!s.hit||s.steep||!motor.fits(to.clone().setY(s.y),CROUCH)){const n=ctx.nav?.nearest?.(k.k.top,3);if(n)to.set(n.x,n.y,n.z)}else to.y=s.y;k.exit={t:0,from:P.pos.clone(),to}}}

 // ---- ziplines
 const zinfo=new Map();
 function zi(z){let i=zinfo.get(z);if(!i){const ga=motor.down(z.from.x,z.from.y+.3,z.from.z,6),gb=motor.down(z.to.x,z.to.y+.3,z.to.z,8);const oa=ga?z.from.y-ga.point.y:2.2;i={drop:oa<1.2?0:2.15,standA:ga&&oa<4?ga.point.y:z.from.y-2.15,endY:gb?gb.point.y:z.to.y,len:z.from.distanceTo(z.to),dir:z.to.clone().sub(z.from).normalize()};zinfo.set(z,i)}return i}
 function nearZip(){if(P.carrying||P.mode!=='walk'||climbCd>0)return null;for(const z of ctx.world.markers.ziplines||[]){const i=zi(z);if(Math.hypot(P.pos.x-z.from.x,P.pos.z-z.from.z)<1.9&&Math.abs(P.pos.y-i.standA)<1.8)return z}return null}
 function startZip(z){const i=zi(z);zip={z,i,s:0,v:2.5,in:0,from:P.pos.clone()};P.mode='zip';P.vel.set(0,0,0);P.sliding=P.sprinting=P.crouched=false;P.height=STAND;P.grounded=false;P.stepOffset=0;P.faceYaw=Math.atan2(-i.dir.x,-i.dir.z);P.setHands();bus.emit('player:zip',{on:true,pos:P.pos})}
 function zipStep(dt){const q=zip,i=q.i,left=i.len-q.s;const target=Math.min(15,2.5+left*1.1);q.v+=clamp(target-q.v,-22*dt,(5+Math.max(0,-i.dir.y)*14)*dt);q.s+=q.v*dt;q.in=Math.min(1,q.in+dt*3.5);const u=Math.min(1,q.s/i.len);if(q.in<1)turnTo(P.faceYaw,1-Math.exp(-7*dt));
  a.lerpVectors(q.z.from,q.z.to,u);a.y-=i.drop+Math.sin(u*3.1416)*i.len*.012;P.speed=q.v;P.zipV=q.v;b.copy(P.pos);P.pos.lerpVectors(q.from,a,smooth(q.in));
  P.vel.copy(i.dir).multiplyScalar(q.v);
  const s=motor.support(P.pos,.8,.02);let done=u>=1;if(s.hit&&s.y>P.pos.y&&!s.steep){P.pos.y=s.y;if(u>.7)done=true}
  if(u>.12&&!motor.fits(P.pos,STAND,.1)){if(u>.6)done=true;else motor.resolve(P.pos,STAND,false)}
  if(done||(q.in>=1&&(input.pressed('jump')||input.pressed('crouch')))){zip=null;P.mode='walk';climbCd=.6;motor.grounded=false;airTop=P.pos.y;const keep=done?.35:.75;P.vel.multiplyScalar(keep);P.vel.y=Math.max(P.vel.y,done?-1:0);P.setHands();bus.emit('player:zip',{on:false,pos:P.pos})}}

 // ---- never stuck, never lost
 function recover(dt){const B=ctx.world.bounds,W=1.2;
  if(B){const x=clamp(P.pos.x,B.min.x+W,B.max.x-W),z=clamp(P.pos.z,B.min.z+W,B.max.z-W);if(x!==P.pos.x||z!==P.pos.z){if(x!==P.pos.x)P.vel.x=0;if(z!==P.pos.z)P.vel.z=0;P.pos.x=x;P.pos.z=z;if(oobT<=0){oobT=6;ctx.ui?.toast?.(ctx.world.edgeText||'Patrols own everything past here. Back to the baths.','warn')}}}
  oobT-=dt;
  safeT-=dt;if(P.grounded&&safeT<=0&&!motor.hitWall&&P.surface!=='water'){safeT=.7;const n=ctx.nav?.nearest?.(P.pos,1);if(n&&Math.hypot(n.x-P.pos.x,n.z-P.pos.z)<1.2&&Math.abs(n.y-P.pos.y)<.8){const l=safe[safe.length-1];if(!l||l.distanceTo(P.pos)>1.5){safe.push(P.pos.clone());if(safe.length>8)safe.shift()}}}
  // fell out of the world
  const hy=ctx.world.heightAt?.(P.pos.x,P.pos.z);if(P.pos.y<(B?B.min.y-4:-60)||(Number.isFinite(hy)&&P.pos.y<hy-2.5&&!motor.down(P.pos.x,P.pos.y+.5,P.pos.z,40)))return rescue('void');
  // body embedded in geometry
  deepT=motor.contact.deep>.12&&P.speed<.5?deepT+dt:0;if(deepT>.8)return rescue('embedded');
  // sealed inside a solid (every way we look is the back of a face)
  if((sealT+=dt)>.5){sealT=0;let n=0;for(let i=0;i<5;i++){c.copy(P.pos);c.y+=.9;d.set(i===0?1:i===1?-1:0,i===4?1:0,i===2?1:i===3?-1:0);seal.origin.copy(c);seal.direction.copy(d);const h=physics.bvh.raycastFirst(seal,THREE.DoubleSide,0,80);if(!h||h.face.normal.dot(d)<=0)break;n++}
   if(n===5&&++sealed>1){sealed=0;return rescue('sealed')}if(n<5)sealed=0}
  // wedged in the air (not falling, not grounded)
  wedgeT=!P.grounded&&last.distanceTo(P.pos)<.01?wedgeT+dt:0;if(wedgeT>.6)return rescue('wedged');
  // pushing but boxed in on every side
  const ax=input.axis(),trying=Math.hypot(ax.x,ax.y)>.3||input.down('jump');stuckT=trying&&last.distanceTo(P.pos)<.004?stuckT+dt:0;
  if(stuckT>1.2){stuckT=0;let free=0;for(let i=0;i<8;i++){const t=i*Math.PI/4;c.copy(P.pos);c.x+=Math.cos(t)*.45;c.z+=Math.sin(t)*.45;const s=motor.support(c,STEP,1.5);if(s.hit&&!s.steep){c.y=Math.max(s.y,P.pos.y-.4);if(motor.fits(c,P.height,.08))free++}}if(!free&&!ledge)rescue('boxed')}}
 function rescue(why){let p=null;while(safe.length&&!p){const q=safe.pop();if(q.distanceTo(P.pos)>.8||!safe.length)p=q}
  if(!p){const n=ctx.nav?.nearest?.(P.pos,12);p=n?V().set(n.x,n.y+.05,n.z):ctx.world.markers.playerSpawn.pos.clone()}
  M.rescues.push({why,at:P.pos.clone(),to:p.clone()});ctx.ui?.fade?.(.8,.05)?.then?.(()=>ctx.ui.fade(0,.35));M.teleport(p);safe.push(p.clone());deepT=wedgeT=stuckT=0}
 M.rescues=[];M.rescue=rescue;return M}
