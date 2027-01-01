import {Box3,BoxGeometry,Matrix4,Mesh,MeshStandardMaterial,Quaternion,Triangle,Vector3} from 'three';
import {CAR} from '../vehicles/tune.js';
import {armyRide} from './military-ride.js';

const up=new Vector3(0,1,0),paints=new Set(['sedan','compact','taxi']);
function personal(v,k){
 return k&&paints.has(k.m?.paint)&&!armyRide(k.id)&&!k.m.temporary&&!k.m.crew&&!k.mount&&
  !k.body.kit?.military&&!k.body.kit?.bike&&!k.wreck&&!k.burning&&!k.body.dead&&!k.crew&&
  !v.passenger?.(k)&&!v.theft?.(k)
}
function free(g){
 const c=g.city;
 return g.state==='playing'&&g.story.roaming&&!g.metro?.active&&!c.occupation?.wanted&&!c.life?.alerted&&
  !c.chapters?.inside&&!c.chapters?.running&&!c.activities?.summary?.()&&!c.bases?.active&&!c.prisons?.active&&
  !c.deadLetter?.active&&!c.extraction?.active&&!c.fatherRide?.active&&c.smuggling?.phase!=='loaded'&&c.smuggling?.phase!=='across'&&
  !c.roadInspections?.active?.parcel&&!c.occupation?.inspection?.active&&g.ai.alert==='calm'
}

// A short, stalled attempt against a wall qualifies. Braking on open
// pavement does not, even if the driver holds both keys.
function wedged(g,b,sign){
 const [w,l]=b.kit.extents,d=b.B.clone().multiplyScalar(-sign);
 for(const x of [0,-w*.65,w*.65]){
  const h=g.physics.raycast(b.pos.clone().addScaledVector(b.R,x),d,l+.32);
  if(h&&Math.abs(h.normal.y)<.55&&h.distance>l-.4)return true
 }
 return false
}
function support(ph,q){
 const h=ph.groundAt(q.x,q.z,q.y+.35);
 return h&&h.surface!=='water'&&h.normal.y>.965?h.point.y:null
}

// Stale suspension flags after a restore don't make a parked car eligible.
function stranded(g,b){
 if(b.grounded>2)return false;
 const q=new Vector3();
 let free=0;
 for(const w of b.wheels){
  if(w.ground)continue;
  q.set(w.x,0,w.z).applyQuaternion(b.q).add(b.pos);
  const hit=g.physics.groundAt(q.x,q.z,q.y+.15);
  if(!hit||q.y-hit.point.y>CAR.susp.len-CAR.wheel.top)free++
 }
 return free>=2
}
// Test the swept hull against the static city, including thin fences.
// Only the bumper face already resting on the obstruction can be flush.
// Moving cars and pedestrians aren't in this BVH.
function route(g,k,sign){
 const b=k.body,ph=g.physics,yaw=b.yaw,roll=b.U.y<.35;
 const turn=new Quaternion().setFromAxisAngle(up,yaw),from=b.pos.clone();
 const frame=new Matrix4().makeRotationY(yaw).setPosition(from),inverse=frame.clone().invert();
 const [width,length]=b.kit.extents,pull=roll?0:1.85*sign;
 const to=new Vector3(0,0,pull).applyMatrix4(frame),floor=support(ph,to);
 if(floor==null||Math.abs(floor+CAR.ride-from.y)>(roll?1.05:.68))return;
 to.y=floor+CAR.ride;
 for(const w of b.wheels){
  const q=new Vector3(w.x,0,w.z+pull).applyMatrix4(frame),y=support(ph,q);
  if(y==null||Math.abs(y-floor)>.13)return
 }
 const x=roll?1.72:width+.08;
 const limits=new Box3(new Vector3(-x,Math.min(0,to.y-from.y)-(roll?1:.26),-length+Math.min(pull,0)),
   new Vector3(x,Math.max(0,to.y-from.y)+(roll?2.6:1.55),length+Math.max(pull,0)));
 if(!roll)limits[sign>0?'min':'max'].z+=sign*.12;
 // The lifted vehicle may move away from a kerb, never through a wall.
 limits.min.y=Math.max(limits.min.y,floor-from.y+.15);
 const bounds=limits.clone().applyMatrix4(frame),tri=new Triangle();
 if(ph.bvh.shapecast({
  intersectsBounds:box=>bounds.intersectsBox(box),
  intersectsTriangle(t){
   tri.copy(t);tri.a.applyMatrix4(inverse);tri.b.applyMatrix4(inverse);tri.c.applyMatrix4(inverse);
   return limits.intersectsTriangle(tri)
  }
 }))return;
 const local=new Vector3();
 function near(q,r){
  local.copy(q).applyMatrix4(inverse);
  return Math.abs(local.x)<x+r&&Math.abs(local.y)<2.7&&local.z>limits.min.z-r&&local.z<limits.max.z+r
 }
 function clear(){
  if(near(g.player.pos,.44))return false;
  for(const other of g.vehicles.cars)if(other!==k&&near(other.body.pos,other.body.kit?.extents?.[1]+.5||3))return false;
  for(const car of g.city.life?.traffic||[])if(!car.captured&&near(car.mesh.position,4))return false;
  for(const a of g.actors?.list||[])if(a.root.visible&&near(a.root.position,.66))return false;
  return true
 }
 const anchor=new Vector3(roll?-2.3:0,0,roll?0:pull+sign*(length+.55)).applyMatrix4(frame);
 const foot=support(ph,anchor);
 if(foot==null||Math.abs(foot-floor)>.18)return;
 anchor.y=foot+.1;
 const eye=new Vector3(roll?-width:0,.12,roll?0:sign*length);
 if(!ph.lineOfSight(anchor,eye.clone().applyQuaternion(b.q).add(b.pos)))return;
 return {from,to,yaw,turn,old:b.q.clone(),clear,t:0,roll,anchor,eye}
}

// Only the short pull needs meshes. A ground anchor, spool and taut cable
// share one cube, released even if a moving obstacle interrupts the pull.
function rig(scene,tow){
 const box=new BoxGeometry(),iron=new MeshStandardMaterial({color:0x373e43,roughness:.55});
 const yellow=new MeshStandardMaterial({color:0xe3922e,roughness:.58});
 const foot=new Mesh(box,iron),motor=new Mesh(box,yellow),rope=new Mesh(box,iron);
 foot.position.copy(tow.anchor);foot.position.y-=.07;foot.scale.set(.38,.06,.3);
 motor.position.copy(tow.anchor);motor.scale.set(.28,.16,.2);
 foot.rotation.y=motor.rotation.y=tow.yaw;
 scene.add(foot,motor,rope);
 const end=new Vector3();
 return {
  update(b){
   b.world(tow.eye,end);
   rope.position.lerpVectors(tow.anchor,end,.5);
   rope.scale.set(.024,.024,tow.anchor.distanceTo(end));rope.lookAt(end)
  },
  dispose(){scene.remove(foot,motor,rope);iron.dispose();yellow.dispose();box.dispose()}
 }
}
export function installBaseWinch(g){
 const p=g.player,hook=new Vector3();
 let car,stalled=0,against=0,tow,remove;
 const unlocked=()=>g.city.prototypes?.has('liberty');
 function reset(){
  if(tow){tow.rig.dispose();car.body.wake()}
  car=tow=null;stalled=against=0;remove?.();remove=null
 }
 g.bus.on('reset',reset);
 function enabled(){
  const v=g.vehicles;
  return !tow&&car&&!v.mine&&v.cars.includes(car)&&personal(v,car)&&!car.running&&!car.body.ridden&&
   car.body.speed<.25&&car.body.w.length()<.25&&p.alive&&p.grounded&&!p.handsBusy&&!p.carrying&&
   p.mode==='walk'&&unlocked()&&free(g)&&
   (car.body.U.y<.35||stranded(g,car.body)||against&&wedged(g,car.body,against))
 }
 function attach(){
  if(!enabled()||hook.distanceToSquared(p.pos)>2.3**2||!g.canTravel()||
    !g.physics.lineOfSight(p.eye(),hook.clone().addScaledVector(up,.65)))return;
  const b=car.body;
  const path=route(g,car,against||1)||(!against&&route(g,car,-1));
  if(!path||!path.clear()){
   g.ui.toast('Winch blocked · Stand clear and check the ground on both sides','warn');return
  }
  tow=path;tow.rig=rig(g.scene,tow);tow.rig.update(b);b.vel.set(0,0,0);b.w.set(0,0,0);b.asleep=true;
  g.audio?.playAt?.('lock_snap',b.pos)
 }
 function update(dt){
  if(!(dt>0))return;
  const v=g.vehicles;
  if(!v||!unlocked()){if(car)reset();return}
  if(tow){
   const b=car.body;
   if(v.mine||!v.cars.includes(car)||!personal(v,car)||!b.asleep||!free(g)||!tow.clear()){
    reset();return
   }
   tow.t=Math.min(1,tow.t+dt/1.45);
   const t=tow.t*tow.t*(3-2*tow.t);
   b.pos.lerpVectors(tow.from,tow.to,t);b.pos.y+=Math.sin(t*Math.PI)*(tow.roll?.95:.25);
   b.q.slerpQuaternions(tow.old,tow.turn,t);b.axes();b.p0.copy(b.pos);b.q0.copy(b.q);tow.rig.update(b);
   if(t===1){
    b.place(tow.to,tow.yaw);reset();g.city.requestSave?.();
    g.ui.toast('Winch released · Check the tyres before driving','good')
   }
   return
  }
  if(v.mine){
   if(car!==v.mine){
    reset();
    if(!personal(v,v.mine)||!free(g))return;
    car=v.mine
   }
   const b=car.body;
   if(b.speed>.65)against=0;
   if(b.speed<.25&&Math.abs(b.in.throttle)>.7&&!b.in.hand&&!b.off&&free(g)){
    stalled+=dt;
    if(stalled>1.2){stalled=0;const dir=Math.sign(b.in.throttle);if(wedged(g,b,dir)){
     if(!against)g.ui?.toast?.('Winch ready · Exit and hold E at the passenger door');
     against=dir
    }}
   }else stalled=0;
   return
  }
  if(!car)return;
  const b=car.body;
  if(!v.cars.includes(car)||car.wreck||p.pos.distanceToSquared(b.pos)>14**2){reset();return}
  // Keep the hook opposite the driver's door so E still enters normally.
  hook.set(Math.cos(b.yaw),0,-Math.sin(b.yaw)).multiplyScalar(b.kit.extents[0]).add(b.pos);hook.y-=CAR.ride;
  if(!remove)remove=p.addInteractable({kind:'winch',id:car.id,pos:hook,radius:2,hold:1.3,once:false,
   text:'Winch the car clear',enabled,onUse:attach})
 }
 return {update,get status(){
  if(tow)return 'Winching';
  if(against||car&&(car.body.U.y<.35||stranded(g,car.body)))return g.vehicles?.mine?'Exit and walk to passenger side':'Check passenger door';
  return 'Civilian cars only'
 }}
}
