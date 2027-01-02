import {Quaternion,BoxGeometry,BufferAttribute,Color,CylinderGeometry,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clearSight} from './street-sight.js';
import {cycle,gauge} from '../vehicles/mounted.js';
import {MOUNT} from '../vehicles/tune.js';

// One shared field carriage and one traversing receiver, no additional
// texture or shadow passes. The ordinary infantryman is the hit target.
function hardware(){
 const mat=new MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.17});
 const olive=0x50563e,iron=0x303539,edge=0x696e6d,black=0x181e20;
 const pieces=[];
 function add(geo,color,x,y,z){
  geo.translate(x,y,z);
  const c=new Color(color),attr=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<attr.length;i+=3)c.toArray(attr,i);
  geo.setAttribute('color',new BufferAttribute(attr,3));pieces.push(geo)
 }
 const box=(w,h,l,...rest)=>add(new BoxGeometry(w,h,l),...rest);
 const tube=(r,h,...rest)=>add(new CylinderGeometry(r,r,h,8),...rest);
 const barrel=(r,l,c,z)=>add(new CylinderGeometry(r,r,l,8).rotateX(Math.PI/2),c,0,0,z);
 function finish(){
  const geo=mergeGeometries(pieces);
  for(const piece of pieces)piece.dispose();
  pieces.length=0;
  return new Mesh(geo,mat)
 }
 for(const [x,z] of [[0,.66],[-.53,-.34],[.53,-.34]]){
  const leg=new Vector3(x,-1,z);
  const tube=new CylinderGeometry(.034,.041,leg.length(),7);
  tube.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),leg.normalize()));
  add(tube,olive,x*.5,.55,z*.5);
  box(.15,.06,.14,iron,x,.03,z)
 }
 tube(.082,.16,olive,0,1.07,0);tube(.053,.26,edge,0,1.19,0);
 tube(.12,.055,iron,0,1.29,0);
 const base=finish();
 box(.17,.17,.59,iron,0,0,-.035);box(.15,.04,.44,edge,0,.1,-.085);
 for(const x of [-.114,.114]){
  box(.042,.16,.145,olive,x,-.09,0);
  box(.044,.17,.045,black,x,-.025,-.374)
 }
 box(.27,.052,.062,edge,0,.01,-.33);
 box(.24,.265,.27,olive,-.23,-.065,-.017);box(.26,.034,.29,iron,-.23,.08,-.017);
 for(let i=0;i<5;i++)box(.018,.026,.108,0xb69753,-.21+i*.029,.114,-.04);
 barrel(.055,.4,black,.45);barrel(.03,.42,iron,.85);
 for(const z of [.29,.49,.645,1.036])barrel(.061,.037,edge,z);
 box(.022,.118,.03,black,0,.067,.92);
 return {base,gun:finish()}
}

const angle=v=>Math.atan2(v.x,v.z),wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
const clamp=(v,m)=>Math.max(-m,Math.min(v,m));
export function baseDefense(g,sites,guards,permitted,over){
 const {city:c,player:p}=g,assets=sites.length&&hardware();
 const rows=new Map(),target=new Vector3(),direction=new Vector3(),muzzle=new Vector3(),delta=new Vector3(),right=new Vector3(),up=new Vector3(),camPos=new Vector3();
 const hmgDef={id:'lmg',name:'Base heavy machine gun',suppressed:false,...MOUNT.def,dmg:36};
 const rounds=typeof document!=='undefined'?gauge():()=>{};
 let incoming,previous,time=0,manned=null;
 g.bus.on('shot',shot=>{
  if(shot.by==='player'&&shot.dir){incoming=shot;previous=g.weapons.lastShot}
 });
 function resetAim(r){r.lock=0;r.burst=0}
 function freshMount(){return {belt:150,heat:0,jam:false,cd:0,idle:9}}
 for(const s of sites){
  const stand=s.at(-27,33),axis=s.at(0,48).sub(stand).normalize(),yaw=angle(axis);
  const base=assets.base.clone(),gun=assets.gun.clone(),lever=s.at(-13,45.36,1.1);
  base.position.copy(stand).addScaledVector(axis,.69);base.rotation.y=yaw;
  gun.position.copy(base.position);gun.position.y+=1.44;
  gun.rotation.set(0,yaw,0,'YXZ');
  base.visible=gun.visible=false;
  base.name='Base tripod';gun.name='Base machine gun';
  g.scene.add(base,gun);
  const grips={points:[new Vector3(),new Vector3()],yaw:0};
  rows.set(s,{stand,base,gun,lever,yaw,grips,cut:false,lock:0,burst:0,next:0,mount:freshMount(),gunnerActive:false,manRemove:null})
 }
 const blackout=s=>!!(c.subsurfaceHijack?.blackoutActive?.(s.district)||c.compoundGenerators?.powerOff?.('base',s.id));
 const muted=s=>!!(rows.get(s)?.cut||over(s)||blackout(s)||c.prototypes?.jammed(rows.get(s).gun.position));
 function setPower(s,r,cut){
  r.cut=cut;r.blackout=blackout(s);s.powerOff?.(cut||over(s)||r.blackout);resetAim(r)
 }
 function connect(s,r){
  const ready=()=>!!r.remove&&!r.cut&&!over(s)&&p.alive&&p.grounded&&p.mode==='walk'&&!p.handsBusy&&
   p.pos.distanceToSquared(r.lever)<=2.1**2;
  r.remove=p.addInteractable({kind:'base',id:'base-power-'+s.id,pos:r.lever,once:false,hold:1.35,
   text:'Disconnect machine gun drive',radius:2.1,enabled:ready,onUse(){
    if(!ready())return;
    setPower(s,r,true);
    g.audio?.playAt?.('ui_confirm',r.lever);
    g.ui.toast('Machine gun offline · Crew still armed','good');
    c.requestSave?.()
   }})
 }
 // Hijackable enemy base tripod HMG: once no active enemy gunner is on the gun, Tako can man it manually
 // (works even when the automated drive lever or generator blackout is active!).
 function enterTurret(s,r){
  if(manned||r.gunnerActive||!p.alive||p.mode!=='walk'||p.carrying||g.vehicles?.mine)return false;
  manned={s,r,bloom:0,exitCd:.35};
  p.mode='turret';p.sliding=p.sprinting=p.crouched=false;p.vel.set(0,0,0);
  // Align player look direction (+Z barrel -> camera -Z forward = gun.rotation.y + PI)
  p.yaw=wrap(r.gun.rotation.y+Math.PI);
  p.pitch=clamp(-r.gun.rotation.x,.36);
  g.weapons?.setHidden?.(true);
  g.audio?.playAt?.('weapon_switch',r.gun.position,{volume:.85});
  g.ui?.toast?.(r.mount.belt?'Manning base HMG · [LMB] Fire · [E/Space] Leave':'Base HMG belt empty · [E/Space] Leave','info');
  g.bus.emit('base:turret',{id:s.id,on:true});
  return true
 }
 function leaveTurret(){
  if(!manned)return false;
  const {s,r}=manned;manned=null;
  rounds(null);
  if(p.mode==='turret')p.mode='walk';
  p.cam=null;p.height=1.78;
  g.weapons?.setHidden?.(false);
  g.bus.emit('base:turret',{id:s.id,on:false});
  return true
 }
 function stepManned(dt){
  if(!manned)return;
  const {s,r}=manned;
  if(!p.alive||g.state==='dead'||p.mode!=='turret'){leaveTurret();return}
  manned.exitCd=Math.max(0,manned.exitCd-dt);
  if(manned.exitCd<=0&&(g.input?.pressed?.('interact')||g.input?.pressed?.('jump'))){leaveTurret();return}
  // Traverse clamped to tripod arc around r.yaw; camera faces -Z while gun barrel points +Z.
  const wantGunYaw=wrap(p.yaw-Math.PI);
  const rel=clamp(wrap(wantGunYaw-r.yaw),.95);
  const pitch=clamp(p.pitch,.38);
  r.gun.rotation.y=wrap(r.yaw+rel);
  r.gun.rotation.x=-pitch;
  p.yaw=wrap(r.gun.rotation.y+Math.PI);
  p.pitch=pitch;
  camPos.set(0,.22,-.66).applyEuler(r.gun.rotation).add(r.gun.position);
  const cam=p.cam||(p.cam={pos:new Vector3(),pitch:0,yaw:0,roll:0});
  cam.pos.copy(camPos);cam.pitch=p.pitch;cam.yaw=p.yaw;cam.roll=0;
  p.pos.set(camPos.x,r.stand.y,camPos.z);p.grounded=true;p.speed=0;p.vel.set(0,0,0);
  const m=r.mount,wasJam=m.jam,trig=g.state==='playing'&&!!g.input?.down?.('fire');
  const steady=!!g.input?.down?.('aim');
  const shots=cycle(m,dt,trig);
  manned.bloom=Math.max(0,manned.bloom-dt*3);
  rounds(g.state==='playing'?m:null);
  if(shots>0){
   const fx=g.weapons?.fx;
   for(let i=0;i<shots;i++){
    direction.set(-Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)).normalize();
    right.set(Math.cos(p.yaw),0,-Math.sin(p.yaw));
    up.crossVectors(right,direction).normalize();
    const sp=(MOUNT.spread[steady?1:0]+MOUNT.bloom*manned.bloom)*Math.PI/180;
    const ang=Math.random()*6.283,rad=Math.sqrt(Math.random())*Math.tan(sp);
    direction.addScaledVector(right,Math.cos(ang)*rad).addScaledVector(up,Math.sin(ang)*rad).normalize();
    muzzle.set(0,0,1.06).applyEuler(r.gun.rotation).add(r.gun.position);
    manned.bloom=Math.min(1,manned.bloom+.14);
    if(g.stats)g.stats.shots=(g.stats.shots||0)+1;
    g.bus.emit('shot',{by:'player',pos:camPos.clone(),dir:direction.clone(),loudness:MOUNT.loud,weapon:'lmg',suppressed:false,mounted:'base:'+s.id});
    g.weapons?.ball?.fire?.(hmgDef,camPos.clone(),direction.clone(),muzzle.clone());
    fx?.muzzle?.(muzzle,direction,{big:1.25,light:false});
    fx?.light?.(muzzle.clone().addScaledVector(direction,.35),11,.05);
    g.audio?.playAt?.('shot_lmg',muzzle,{volume:.85});
    p.addRecoil?.((MOUNT.kick+Math.random()*.12)*Math.PI/180,(Math.random()-.5)*.28*Math.PI/180)
   }
  }
  if(m.jam&&!wasJam)g.ui?.toast?.('Barrel overheated · Let it cool','warn');
  if(m.belt===0&&shots)g.ui?.toast?.('Base HMG belt empty','warn')
 }
 function connectMan(s,r){
  r.manRemove=p.addInteractable({kind:'base',id:'base-hmg-'+s.id,pos:r.stand,once:false,radius:2.3,
   text:'Man heavy machine gun',
   enabled(){
    if(!r.manRemove||manned||r.gunnerActive||!p.alive||!p.grounded||p.mode!=='walk'||p.handsBusy||p.carrying||g.vehicles?.mine)return false;
    this.text=r.mount.belt?'Man heavy machine gun':'Man heavy machine gun · empty';
    return true
   },
   onUse:()=>enterTurret(s,r)
  })
 }
 // Two near misses inside one short burst interrupt the crew. Check the
 // resolved hitscan endpoint so shooting into cover never pins the gun.
 function pressure(e,r){
  const ray=g.weapons.lastShot;
  if(!incoming||ray===previous||!ray?.dir?.equals(incoming.dir)||!(ray.distance>0)||ray.enemy===e)return;
  const d=delta.subVectors(e.eye,incoming.pos),along=d.dot(incoming.dir);
  if(along<=0||along>ray.distance||d.lengthSq()-along*along>1||!g.physics.lineOfSight(incoming.pos,e.eye))return;
  if(time-r.miss<.36&&!(r.recover>time)){
   r.duck=time+.74;r.recover=time+3;r.miss=-Infinity
  }else r.miss=time
 }
 function friendly(e,d){
  for(const q of g.ai.enemies){
   if(e===q||!q.alive)continue;
   const v=delta.subVectors(q.eye,muzzle),along=v.dot(direction);
   if(along>0&&along<d&&v.lengthSq()-along*along<.46)return true
  }
  return false
 }
 function track(s,r,e,dt){
  // busyT keeps the guard's ordinary rifle from firing in addition to
  // the mounted weapon. Perception, hit zones and surrender stay live.
  e.busyT=Math.max(e.busyT||0,.18);
  pressure(e,r);
  if(r.duck>time){e.crouch=true;r.down=true}
  else if(r.down){e.crouch=false;r.down=false}
  const pos=p.pos;
  if(!p.alive||p.hidden||p.mode==='struggle'||r.down||e.stagger>0||e.reload>0||!(e.sees>0)||
    e.state!=='combat'||!guards.alerted(s)||muted(s)||!s.inside(pos.x,pos.z)||
    Math.abs(pos.y-s.y)>12||permitted(s,pos)||pos.distanceToSquared(r.stand)>49**2)return resetAim(r);
  const [x,z]=s.local(pos.x,pos.z);
  if(Math.abs(x)>53||Math.abs(z)>53)return resetAim(r);
  target.copy(p.eye());if(e.sees>=.6)target.y-=(target.y-pos.y)*.33;
  direction.subVectors(target,r.gun.position);
  const yaw=angle(direction),pitch=-Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
  if(Math.abs(wrap(yaw-r.yaw))>.77||Math.abs(pitch)>.34||!clearSight(g,e.eye,target))return resetAim(r);
  const rot=r.gun.rotation;
  rot.y+=clamp(wrap(yaw-rot.y),dt*1.8);rot.x+=clamp(pitch-rot.x,dt*1.5);
  if(Math.abs(wrap(yaw-rot.y))>.025||Math.abs(pitch-rot.x)>.025)return resetAim(r);
  muzzle.set(0,0,1.056).applyEuler(rot).add(r.gun.position);
  direction.subVectors(target,muzzle);
  const d=direction.length();
  if(d<1||!clearSight(g,r.gun.position,muzzle)||!clearSight(g,muzzle,target))return resetAim(r);
  const D=g.difficulty;
  if((r.lock+=dt)<(D?.reaction??.7)||time<r.next)return;
  direction.divideScalar(d);
  if(friendly(e,d)){r.next=time+.1;return}
  // Wide first rounds, then the beaten zone narrows under sustained sight.
  const width=(.25+d*.007+.68*Math.max(0,1-r.lock/(D?.ramp??1.7)))/(D?.enemyAccuracy??1);
  const spread=()=>width*(Math.random()*2-1);
  direction.multiplyScalar(d);
  direction.x+=spread();direction.z+=spread();direction.y+=spread()*.65;
  g.weapons.enemyFire(muzzle.clone(),direction.normalize().clone(),{type:'lmg',damage:12*(D?.enemyDamage??1),enemy:e});
  e.actor?.play?.('fire');
  r.burst=(r.burst+1)%6;r.next=time+(r.burst?.118:1.3)
 }
 function update(dt,on){
  if(!(dt>0))return;
  time+=dt;
  for(const [s,r] of rows){
   const dark=blackout(s);
   if(dark!==!!r.blackout){
    r.blackout=dark;
    s.powerOff?.(r.cut||over(s)||dark);
    if(dark)resetAim(r)
   }
   const d=p.pos.distanceToSquared(r.stand);
   r.base.visible=r.gun.visible=d<145**2;
   const near=on&&d<86**2&&!over(s);
   if(near&&!r.cut){if(!r.remove)connect(s,r)}
   else if(r.remove){r.remove();r.remove=null}
   const e=guards.placed.get(s.gunner);
   r.gunnerActive=!!(e?.alive&&e.baseMount&&!e.yielded&&!e.disarmed&&!e.held&&!e.asleep);
   const canOfferMan=on&&!r.gunnerActive&&d<5**2;
   if(canOfferMan){if(!r.manRemove)connectMan(s,r)}
   else if(r.manRemove){if(typeof r.manRemove==='function')r.manRemove();r.manRemove=null}
   if(e?.actor?.rig)e.actor.rig.mountGrips=null;
   if(manned&&manned.r===r)continue;
   cycle(r.mount,dt,false);
   if(!on||d>=185**2){resetAim(r);continue}
   if(!r.gunnerActive){
    resetAim(r);continue
   }
   if(r.cut||over(s)){
    e.baseMount=false;e.duty=null;e.actor?.setWeaponVisible?.(true);
    if(r.down)e.crouch=false;
    r.down=false;resetAim(r);continue
   }
   e.actor?.setWeaponVisible?.(false);
   track(s,r,e,dt)
   if(!r.down&&d<60**2&&e.actor?.rig){
    const {gun,grips}=r;
    grips.yaw=gun.rotation.y+Math.PI;
    grips.points[0].set(-.114,-.025,-.374).applyEuler(gun.rotation).add(gun.position);
    grips.points[1].set(.114,-.025,-.374).applyEuler(gun.rotation).add(gun.position);
    e.actor.rig.mountGrips=grips
   }
  }
  stepManned(dt);
  incoming=previous=null
 }
 function restore(data){
  leaveTurret();
  incoming=previous=null;
  for(const [s,r] of rows){
   r.remove?.();r.remove=null;
   if(typeof r.manRemove==='function')r.manRemove();r.manRemove=null;
   r.duck=r.recover=r.next=0;r.miss=-Infinity;r.down=false;r.gunnerActive=false;
   r.mount=freshMount();
   r.gun.rotation.set(0,r.yaw,0,'YXZ');
   setPower(s,r,data?.[s.id]===true)
  }
 }
 const snapshot=()=>Object.fromEntries([...rows].filter(([,r])=>r.cut).map(([s])=>[s.id,true]));
 // Mission reset follows campaign restore. Clear transient controls and
 // tracking without reconnecting a previously sabotaged drive.
 g.bus.on('reset',()=>restore(snapshot()));
 return {update,muted,restore,snapshot,rows,enterTurret,leaveTurret,get manned(){return manned}}
}
