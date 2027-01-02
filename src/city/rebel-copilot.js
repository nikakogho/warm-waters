// Recruitable Liberated-Fort Rebel Copilot & Scout-Jeep Mounted Gunner.
// Honk [H] in any vehicle or press [E] near a liberated fort defender to recruit 1 copilot:
//   - Stays seated, calm, and weapon-holstered during peaceful driving (never blows civilian cover).
//   - Once combat/hostility triggers: leans out of regular cars/trucks with AK bursts, OR mans the
//     roll-bar LMG on green scout jeeps (cleanly yielding the turret back to Tako on [C]).
//   - Automatically dismounts on exit and fights alongside Tako until dismissed ([E]) or reset.
import * as THREE from 'three';
import {yawTo} from '../ai/types.js';
import {CAR,MOUNT} from '../vehicles/tune.js';
import {cycle} from '../vehicles/mounted.js';
import {B} from '../actors/bones.js';
import {I} from '../actors/poses.js';

const HORN_RANGE=22,FIRE_RANGE=52,TURRET_RANGE=62,FOLLOW_DROP=95,BOARD_RANGE=16;
const cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const UP=new THREE.Vector3(0,1,0);
const tmp=new THREE.Vector3(),muzzle=new THREE.Vector3(),loc=new THREE.Vector3(),off=new THREE.Vector3(),qInv=new THREE.Quaternion();

export function createRebelCopilot(g,posts,{active,captured}){
 const {bus,player:p,ai}=g;
 let cur=null;

 function isHot(){
  if(ai?.alert==='combat'||g.city?.occupation?.wanted||g.city?.life?.alerted)return true;
  for(const e of ai?.enemies||[]){
   if(e.alive&&!e.yielded&&!e.held&&!e.asleep&&e.state==='combat')return true
  }
  return false
 }

 function findThreat(origin,range){
  if(!ai?.enemies?.length)return null;
  let best=null,bestD2=range*range;
  for(const e of ai.enemies){
   if(!e.alive||e.yielded||e.held||e.asleep)continue;
   if(e.state!=='combat'&&e.state!=='alarm'&&e.state!=='search')continue;
   const d2=(e.pos.x-origin.x)**2+(e.pos.z-origin.z)**2;
   if(d2>=bestD2)continue;
   bestD2=d2;best=e
  }
  return best
 }

 function dealHit(foe,dmg,from,target,weapon='ak'){
  const dir=target.clone().sub(from).normalize();
  if(!ai?.rebelHit?.(foe,dmg,from)){
   ai?.damage?.(foe,{amount:dmg,by:'resistance',part:'body',weapon,dir,point:target.clone()})
  }
 }

 function exitTurret(pass){
  if(!cur)return;
  cur.onGun=false;
  const pose=pass?.pose;
  if(pose){pose.turret=false;pose.turretIk=null}
  const r=cur.actor?.rig;
  if(r&&pass){r.setMode?.('sit');r.aimOn=false;r.target=null}
 }

 function attachDismiss(c){
  if(typeof c.offDismiss==='function')c.offDismiss();
  const off=p?.addInteractable?.({
   id:'rebel-copilot-dismiss',kind:'rebel',pos:c.pos,radius:2.3,once:false,
   text:'Dismiss rebel copilot',
   enabled:()=>!!cur&&cur===c&&cur.state==='follow'&&active()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!p.carrying,
   onUse:()=>dismiss('asked')
  });
  c.offDismiss=typeof off==='function'?off:null
 }

 function dismiss(reason='asked',{silent=false}={}){
  if(!cur)return false;
  const c=cur;cur=null;
  if(typeof c.offDismiss==='function')c.offDismiss();c.offDismiss=null;
  const pass=c.car&&g.vehicles?.passenger?.(c.car);
  if(pass&&pass.actor===c.actor){
   if(pass.pose){pass.pose.turret=false;pass.pose.shoot=0;pass.pose.turretIk=null}
   g.vehicles?.alight?.(c.car,{force:true})
  }
  c.actor?.dispose?.();
  if(!silent)g.ui?.toast?.('Rebel copilot returned to post','info');
  bus?.emit?.('city:rebelDismissed',{reason,postId:c.postId});
  return true
 }

 function tryBoard(car,{far=false}={}){
  if(!cur||!car||!g.vehicles?.board)return false;
  if(g.vehicles.canBoard?.(car,cur.actor,{far})!==null)return false;
  if(!g.vehicles.board(car,cur.actor,{who:'rebel',far}))return false;
  cur.state='riding';cur.car=car;cur.onGun=false;cur.wantBoard=null;
  return true
 }

 function recruit(post,rebel,car=null){
  if(!post||!rebel||!rebel.actor||cur)return false;
  const idx=post.rebels.indexOf(rebel);
  if(idx>=0)post.rebels.splice(idx,1);
  if(typeof rebel.offRecruit==='function')rebel.offRecruit();rebel.offRecruit=null;
  cur={
   actor:rebel.actor,postId:post.id,state:'follow',car:null,wantBoard:car||null,
   onGun:false,pos:rebel.actor.root.position.clone(),yaw:rebel.actor.root.rotation.y||0,
   cd:.35,offDismiss:null
  };
  attachDismiss(cur);
  let boarded=false;
  if(car){
   boarded=tryBoard(car,{far:true});
   if(boarded)g.ui?.toast?.(car.mount?'Rebel copilot aboard · Will man the LMG in combat':'Rebel copilot aboard · Stays calm until combat','good');
   else g.ui?.toast?.('Rebel copilot coming · Slow down to pick him up','info')
  }else{
   g.ui?.toast?.('Rebel fighter recruited · Get in a car or honk [H] to ride','good')
  }
  bus?.emit?.('city:rebelRecruited',{postId:post.id,riding:boarded,car:boarded?car.id:null});
  return true
 }

 function makeTurretIk(car,actor){
  const h=new THREE.Vector3(),f=new THREE.Vector3();
  return (ik,j,mid,l1,l2,x,y,z,kx,ky,kz,sgn)=>{
   const r=actor.rig;
   if(car.mount&&car.view?.mount&&(j===B.armL||j===B.armR)){
    const s=j===B.armR?1:-1,m=car.view.mount,R=car.view.root;
    h.set(s*MOUNT.grip[0],.045,MOUNT.grip[2]+.05).applyEuler(m.rotation).add(m.position)
     .sub(f.copy(actor.root.position).sub(R.position).applyQuaternion(qInv.copy(R.quaternion).invert()))
     .applyQuaternion(R.quaternion).applyAxisAngle(UP,-actor.root.rotation.y).divideScalar(actor.scale||1);
    x=h.x;y=h.y;z=h.z;
    if(r?.P){r.P[I.rcurl]=r.P[I.lcurl]=.9}
   }
   return ik(j,mid,l1,l2,x,y,z,kx,ky,kz,sgn)
  }
 }

 function updateRiding(dt,hot){
  const car=cur.car,pass=car&&g.vehicles?.passenger?.(car);
  if(!pass||pass.actor!==cur.actor){
   cur.state='follow';cur.car=null;cur.onGun=false;
   cur.pos.copy(cur.actor.root.position);
   cur.actor.setWeaponVisible?.(true);
   return
  }
  const pose=pass.pose,actor=cur.actor,fx=g.weapons?.fx;
  const driverPost=!!g.vehicles?.driver?.post;
  const canTurret=!!(car.mount&&car.view?.mount&&!driverPost&&car.mount.belt>0&&hot&&!car.wreck);

  if(canTurret){
   if(!cur.onGun){
    cur.onGun=true;pose.turret=true;pose.shoot=0;
    pose.turretIk=makeTurretIk(car,actor);
    actor.setWeaponVisible?.(false);
    actor.rig?.setMode?.('stand');
    actor.play?.('aim')
   }
   const R=car.view.root,m=car.view.mount,o=CAR.seats.gunner;
   const foe=findThreat(car.body.pos,TURRET_RANGE);
   // Base vehicle heading
   off.set(0,0,1).applyQuaternion(R.quaternion);
   const carYaw=Math.atan2(off.x,off.z);
   let relYaw=m.rotation.y,pitch=m.rotation.x,aligned=false;
   if(foe){
    tmp.set(foe.pos.x,foe.pos.y+1.2,foe.pos.z);
    m.updateWorldMatrix?.(true,false);
    m.getWorldPosition(muzzle);
    loc.copy(tmp).sub(muzzle).applyQuaternion(qInv.copy(R.quaternion).invert());
    const wantY=cl(Math.atan2(-loc.x,-loc.z),-MOUNT.yaw,MOUNT.yaw);
    const wantX=cl(Math.atan2(loc.y,Math.hypot(loc.x,loc.z)),...MOUNT.pitch);
    const step=Math.min(1,dt*7);
    relYaw+=wrap(wantY-relYaw)*step;
    pitch+=(wantX-pitch)*step;
    aligned=Math.abs(wrap(wantY-relYaw))<.42
   }else{
    relYaw*=Math.max(0,1-dt*3);pitch*=Math.max(0,1-dt*3)
   }
   m.rotation.y=relYaw;m.rotation.x=pitch;
   // Stand behind roll-bar gun, pivoting around MOUNT.pivot[2]
   off.set(Math.sin(relYaw)*MOUNT.back,o[1],MOUNT.pivot[2]+Math.cos(relYaw)*MOUNT.back).applyQuaternion(R.quaternion).add(R.position);
   actor.root.position.copy(off);
   actor.root.quaternion.setFromAxisAngle(UP,carYaw+relYaw);
   actor.root.rotation.y=carYaw+relYaw;
   cur.pos.copy(off);

   const hasLos=foe&&aligned&&(!g.physics?.lineOfSight||g.physics.lineOfSight(m.localToWorld(muzzle.set(...MOUNT.muzzle)),tmp));
   const shots=cycle(car.mount,dt,!!hasLos);
   if(shots>0&&foe){
    m.updateWorldMatrix?.(true,false);
    m.localToWorld(muzzle.set(...MOUNT.muzzle));
    car.view.recoil=.025;
    for(let i=0;i<shots;i++){
     fx?.tracer?.(muzzle,tmp,{speed:250,len:6,width:.02,color:[8,5.8,1.8]});
     fx?.worldFlash?.(muzzle,tmp.clone().sub(muzzle).normalize(),1.1);
     g.audio?.playAt?.('shot_lmg',muzzle,{volume:.72});
     dealHit(foe,22,muzzle,tmp,'lmg')
    }
   }
   return
  }

  if(cur.onGun)exitTurret(pass);
  cur.pos.copy(actor.root.position);

  // Regular vehicle passenger seat: calm & holstered until combat triggers.
  if(!hot||pass.seat?.behind||pose.duck>.2){
   pose.shoot=Math.max(0,(pose.shoot||0)-dt*6);
   if(pose.shoot<=.1){actor.setWeaponVisible?.(false);if(actor.rig)actor.rig.aimOn=false;actor.aimAt?.(null)}
   return
  }
  const foe=findThreat(cur.pos,FIRE_RANGE);
  if(!foe){
   pose.shoot=Math.max(0,(pose.shoot||0)-dt*5);
   if(pose.shoot<=.1){actor.setWeaponVisible?.(false);if(actor.rig)actor.rig.aimOn=false;actor.aimAt?.(null)}
   return
  }
  pose.shoot=Math.min(1,(pose.shoot||0)+dt*6);
  actor.setWeaponVisible?.(true);
  if(actor.rig)actor.rig.aimOn=true;
  tmp.set(foe.pos.x,foe.pos.y+1.25,foe.pos.z);
  actor.aimAt?.(tmp);
  cur.cd=Math.max(0,cur.cd-dt);
  if(cur.cd<=0){
   muzzle.set(cur.pos.x,cur.pos.y+1.15,cur.pos.z);
   if(!g.physics?.lineOfSight||g.physics.lineOfSight(muzzle,tmp)){
    cur.cd=.65+Math.random()*.45;
    fx?.tracer?.(muzzle,tmp,{speed:210,len:4.5,width:.016,color:[7,6,2]});
    fx?.worldFlash?.(muzzle,tmp.clone().sub(muzzle).normalize(),.85);
    g.audio?.playAt?.('shot_ak',muzzle,{volume:.68});
    dealHit(foe,14,muzzle,tmp,'ak')
   }else cur.cd=.4
  }
 }

 function updateFollow(dt,hot){
  const actor=cur.actor,px=p?.pos?.x??0,pz=p?.pos?.z??0,py=p?.pos?.y??0;
  const distToPlayer=Math.hypot(cur.pos.x-px,cur.pos.z-pz);
  if(distToPlayer>FOLLOW_DROP){dismiss('far',{silent:true});return}

  // Auto-board if player is in a vehicle with a free passenger seat.
  const mine=g.vehicles?.mine||null;
  if(mine&&!g.vehicles?.passenger?.(mine)){
   const dCar=Math.hypot(cur.pos.x-mine.body.pos.x,cur.pos.z-mine.body.pos.z);
   if(dCar<BOARD_RANGE||cur.wantBoard===mine){
    if(tryBoard(mine,{far:false}))return;
    // Jog toward the passenger side of the car
    if(dCar>1.8){
     const dx=mine.body.pos.x-cur.pos.x,dz=mine.body.pos.z-cur.pos.z,len=Math.hypot(dx,dz)||1;
     const sp=Math.min(4.8*dt,Math.max(0,len-1.6));
     cur.pos.x+=dx/len*sp;cur.pos.z+=dz/len*sp;
     const gr=g.physics?.groundAt?.(cur.pos.x,cur.pos.z,cur.pos.y+1.5);
     if(gr)cur.pos.y=gr.point.y;
     cur.yaw=Math.atan2(dx,dz);
     actor.root.position.copy(cur.pos);
     actor.root.rotation.set(0,cur.yaw,0);
     actor.aimAt?.(null);actor.play?.('walk');
     return
    }
   }
  }else cur.wantBoard=null;

  // Follow player on foot at comfortable 3.2 m spacing
  let moving=false;
  if(distToPlayer>3.4){
   const dx=px-cur.pos.x,dz=pz-cur.pos.z,len=distToPlayer||1;
   const speed=distToPlayer>6.5?4.4:2.7;
   const step=Math.min(speed*dt,len-2.8);
   if(step>0){
    cur.pos.x+=dx/len*step;cur.pos.z+=dz/len*step;
    const gr=g.physics?.groundAt?.(cur.pos.x,cur.pos.z,Math.max(cur.pos.y,py)+1.5);
    if(gr)cur.pos.y=gr.point.y;else cur.pos.y=py;
    cur.yaw=Math.atan2(dx,dz);moving=true
   }
  }
  actor.root.position.copy(cur.pos);

  const foe=hot?findThreat(cur.pos,FIRE_RANGE):null;
  cur.cd=Math.max(0,cur.cd-dt);
  if(foe){
   cur.yaw=yawTo(cur.pos,foe.pos);
   actor.root.rotation.set(0,cur.yaw,0);
   actor.setWeaponVisible?.(true);
   tmp.set(foe.pos.x,foe.pos.y+1.25,foe.pos.z);
   actor.aimAt?.(tmp);
   actor.play?.(moving?'walk':'aim');
   if(cur.cd<=0){
    muzzle.set(cur.pos.x,cur.pos.y+1.42,cur.pos.z);
    if(!g.physics?.lineOfSight||g.physics.lineOfSight(muzzle,tmp)){
     cur.cd=.7+Math.random()*.5;
     actor.play?.('fire');
     const fx=g.weapons?.fx;
     fx?.tracer?.(muzzle,tmp,{speed:210,len:4.5,width:.016,color:[7,6,2]});
     fx?.worldFlash?.(muzzle,tmp.clone().sub(muzzle).normalize(),.85);
     g.audio?.playAt?.('shot_ak',muzzle,{volume:.68});
     dealHit(foe,14,muzzle,tmp,'ak')
    }else cur.cd=.45
   }
  }else{
   actor.root.rotation.set(0,cur.yaw,0);
   actor.aimAt?.(null);
   actor.play?.(moving?'walk':'idle')
  }
 }

 bus?.on?.('vehicle:horn',()=>{
  if(!active())return;
  const car=g.vehicles?.mine;
  if(!car)return;
  if(cur){
   if(cur.state==='follow'&&cur.pos.distanceTo(car.body.pos)<HORN_RANGE){
    if(!tryBoard(car,{far:false}))cur.wantBoard=car
   }
   return
  }
  if(g.vehicles?.passenger?.(car))return;
  let best=null,bestPost=null,bestD2=HORN_RANGE*HORN_RANGE;
  for(const post of posts){
   if(!captured(post.id))continue;
   for(const r of post.rebels){
    if(!r.actor)continue;
    const d2=(r.pos.x-car.body.pos.x)**2+(r.pos.z-car.body.pos.z)**2;
    if(d2<bestD2){bestD2=d2;best=r;bestPost=post}
   }
  }
  if(best&&bestPost)recruit(bestPost,best,car)
 });

 bus?.on?.('vehicle:alight',({actor,why,pos})=>{
  if(!cur||actor!==cur.actor)return;
  if(why==='reset'){dismiss('reset',{silent:true});return}
  cur.state='follow';cur.car=null;cur.onGun=false;cur.wantBoard=null;
  if(pos)cur.pos.copy(pos);
  cur.actor.root.position.copy(cur.pos);
  cur.actor.setWeaponVisible?.(true);
  cur.actor.play?.('idle')
 });

 bus?.on?.('vehicle:seat',({id,gun})=>{
  if(cur?.state==='riding'&&cur.car?.id===id&&gun){
   exitTurret(g.vehicles?.passenger?.(cur.car))
  }
 });

 return {
  get active(){return !!cur},
  get current(){return cur},
  isHot,
  recruit,
  dismiss,
  reset(){dismiss('reset',{silent:true})},
  update(dt){
   if(!cur||!(dt>0))return;
   if(!active()){dismiss('inactive',{silent:true});return}
   const hot=isHot();
   if(cur.state==='riding')updateRiding(dt,hot);
   else updateFollow(dt,hot)
  }
 }
}
