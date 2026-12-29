import {Vector3} from 'three';
import {TANK} from './tank-art.js';

const up=new Vector3(0,1,0);
const axis=TANK.ring[1]+TANK.trunnion[1],stand=1.78;
const exits=[[-2.55,0],[2.55,0],[-2.55,-2],[2.55,-2],[-2.55,2],[2.55,2],[0,-4.3],[0,4.3]];

// Player subsystem owns mouse sensitivity and health. The tank controller
// owns the hull transform, turret traverse and firing. No dummy car in the fleet.
export function tankSeat(g,root){
 const p=g.player,w=g.weapons,ph=g.physics;
 const direction=new Vector3(),focus=new Vector3(),back=new Vector3(),shift=new Vector3(),origin=new Vector3();
 const cam={pos:new Vector3(),pitch:0,yaw:0,roll:0,zoom:1};
 let seated=false,cooldown=0,reach=0,speed=0,zoom=0;
 function place(dt){
  p.pos.copy(root.position);
  p.vel.set(0,0,speed).applyAxisAngle(up,root.rotation.y);p.speed=Math.abs(speed);
  p.pitch=Math.max(-.52,Math.min(.27,p.pitch));
  const yaw=p.yaw,pitch=p.pitch;
  const aim=g.input.down('aim');
  zoom+=((aim?1:0)-zoom)*(1-Math.exp(-14*dt));
  cam.zoom=1+1.65*zoom;
  // Aim over the cupola, never orbit through it while looking up.
  focus.copy(p.pos);focus.y+=3.15-.3*zoom;
  const tilt=Math.min(pitch,-.075);
  back.set(Math.sin(yaw)*Math.cos(tilt),-Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt));
  shift.set(Math.cos(yaw),0,-Math.sin(yaw));
  let distance=9.4-6.8*zoom;
  for(let i=-1;i<=1;i++){
   origin.copy(focus).addScaledVector(shift,i*.25);
   const h=ph.raycast(origin,back,distance+.32);
   if(h)distance=Math.min(distance,Math.max(0,h.distance-.32))
  }
  reach=Math.min(distance,reach+(distance-reach)*(1-Math.exp(-8*dt)));
  cam.pos.copy(focus).addScaledVector(back,reach);
  cam.yaw=yaw;cam.pitch=pitch;
  p.cam=cam;p._.view.apply(dt);
  // Converge the bore on the surface under the camera crosshair. The
  // controller can still reject a shot if the barrel hits nearby cover.
  direction.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  const hit=ph.raycast(cam.pos,direction,360);
  origin.copy(p.pos).addScaledVector(up,axis);
  shift.set(0,0,TANK.ring[2]).applyAxisAngle(up,root.rotation.y);
  origin.add(shift);
  direction.multiplyScalar(Math.max(reach+4,hit?.distance??360)).add(cam.pos).sub(origin).normalize();
  p._.hands.root.visible=false;
  if(w.viewRoot)w.viewRoot.visible=false
 }
 function enter(){
  if(seated||!root.visible||g.state!=='playing'||!p.alive||p.mode!=='walk'||p.blocked||
    !p.grounded||p.handsBusy||p.carrying||g.vehicles?.mine||p.unarmed||w.throwing)return false;
  seated=true;cooldown=.35;speed=zoom=0;reach=10;
  p.tankSeat=true;p.mode='drive';p.sliding=p.sprinting=p.crouched=false;
  p.height=stand;p.stepOffset=p.lean=p.noise=0;p.hidden=false;p.visibility=1;
  p.yaw=root.rotation.y+Math.PI;p.pitch=-.135;
  w.setHidden(true);place(0);
  if(g.cine?.post)g.cine.post.cut=true;
  g.bus.emit('vehicle:enter',{id:'tank'});return true
 }
 function exitPoint(){
  const motor=p._.move.motor,point=new Vector3(),from=root.position.clone().addScaledVector(up,1.22);
  for(const [x,z] of exits){
   point.set(x,0,z).applyAxisAngle(up,root.rotation.y).add(root.position);
   const hit=motor.down(point.x,point.y+1.2,point.z,2.7);
   if(!hit||Math.abs(hit.face.normal.y)<.75)continue;
   point.y=hit.point.y+.02;
   if(!motor.fits(point,stand,.01)||!motor.headroom(point,stand))continue;
   if(g.vehicles?.cars?.some(k=>g.vehicles.inside(point,k,.4)))continue;
   if(g.city?.life?.traffic?.some(a=>!a.captured&&a.mesh.position.distanceToSquared(point)<(a.half+.55)**2))continue;
   if(ph.lineOfSight(from,origin.copy(point).addScaledVector(up,1.05)))return point
  }
  return null
 }
 function release(){
  seated=false;p.tankSeat=false;p.cam=null;
  if(p.mode==='drive')p.mode='walk';
  if(g.cine?.post)g.cine.post.cut=true
 }
 function leave(force=false){
  if(!seated)return true;
  if(!force&&Math.abs(speed)>3){g.ui?.toast?.('Slow down to get out','warn');return false}
  const point=exitPoint();
  if(!point&&!force){g.ui?.toast?.('No room to get out','warn');return false}
  release();
  // A trapped crew can always escape through the roof after a wreck.
  p.teleport(point||root.position.clone().addScaledVector(up,TANK.roof+.04),p.yaw);
  p.speed=0;p._.hands.reset();p.setHands?.();p._.view.apply(0);
  if(!p.alive)w.setHidden(true);
  g.bus.emit('vehicle:leave',{id:'tank',speed:Math.abs(speed)});return true
 }
 g.bus.on('reset',()=>{if(seated)release()});
 g.bus.on('player:died',()=>{if(seated)leave(true)});
 g.bus.on('state',({state})=>{
  if(seated&&['dead','menu','outro','complete'].includes(state))leave(true)
 });
 function update(dt,signedSpeed=0){
  if(!seated)return;
  speed=signedSpeed;
  if(!p.alive||!root.visible){leave(true);return}
  cooldown-=dt;
  if(cooldown<=0&&g.input.pressed('interact')&&leave())return;
  place(dt)
 }
 return {enter,leave,update,get seated(){return seated},get direction(){return direction}}
}
