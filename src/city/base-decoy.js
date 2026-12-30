// Signal Range. The binocular reticle fixes the heading once, on launch.
// The city prototype controller owns unlocks, free roam and button handling.
import {Vector3} from 'three';
import {Batch} from '../world/batch.js';
import {prototype} from './base-lab-models.js';

const RANGE=42,SPEED=12,COOLDOWN=45,CLEAR=.24;
const finite=v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z);

function model(g){
 if(!g.scene||!g.mats?.opaque||g.simOnly)return;
 // In the display model each nested transform is one rotor and its hub.
 // Retain those spans so the four rotors spin without four new draws.
 const hubs=[];
 class Airframe extends Batch{
  at(x,y,z,angle,fn){
   const buf=this.buf(x,z),start=buf.v;
   super.at(x,y,z,angle,fn);
   hubs.push({x,z,start,end:buf.v})
  }
 }
 const b=new Airframe({chunk:0,name:'signal-decoy'});
 prototype(b,'rustaveli');
 const [mesh]=b.build(g.scene,g.mats,{shadow:false});
 mesh.name='Signal Range · airborne decoy';
 mesh.scale.setScalar(.30);
 mesh.matrixAutoUpdate=true;
 const {position:P,normal:N}=mesh.geometry.attributes;
 const rest=P.array.slice(),norm=N.array.slice();
 mesh.spin=phase=>{
  const c=Math.cos(phase),s=Math.sin(phase);
  for(const {x,z,start,end} of hubs){
   const w=x*z>0?s:-s;
   for(let i=start*3;i<end*3;i+=3){
    const dx=rest[i]-x,dz=rest[i+2]-z;
    P.array[i]=x+dx*c-dz*w;P.array[i+2]=z+dx*w+dz*c;
    N.array[i]=norm[i]*c-norm[i+2]*w;N.array[i+2]=norm[i]*w+norm[i+2]*c
   }
  }
  P.needsUpdate=N.needsUpdate=true
 };
 return mesh
}

export function installBaseDecoy(g){
 const pos=new Vector3(),dir=new Vector3(),origin=new Vector3(),right=new Vector3(),up=new Vector3();
 let mesh,left=0,cooldown=0,echo=0;
 const warn=s=>{g.ui?.toast?.(s,'warn');return false};
 function draw(){
  if(!mesh)return;
  mesh.visible=left>0||echo>0;
  if(mesh.visible)mesh.spin((COOLDOWN-cooldown)*44);
  mesh.position.copy(pos);mesh.position.y-=.056;
  mesh.rotation.set(left>0?.12:0,Math.atan2(-dir.x,-dir.z),0,'YXZ')
 }
 // Sweep the centre and edges of the moving rotor envelope. Check only the
 // next piece, so a gate that moves during flight can intercept the drone.
 function space(step){
  let max=step+CLEAR;
  for(let i=0;i<5;i++){
   origin.copy(pos);
   if(i)origin.addScaledVector(i<3?right:up,i%2?1:-1);
   const hit=g.physics.raycast(origin,dir,max);
   const car=g.vehicles?.raycast?.(origin,dir,hit?.distance??max);
   max=Math.min(max,hit?.distance??max,car?.distance??max)
  }
  return Math.max(0,max-CLEAR)
 }
 function launch(){
  const p=g.player;
  if(!p?.alive||p.mode!=='walk'||p.blocked||p.carrying||g.state!=='playing')return false;
  if(cooldown>0)return warn('Drone recharging · '+Math.ceil(cooldown)+' s');
  g.camera.getWorldPosition(pos);
  g.camera.getWorldDirection(dir);
  if(!finite(pos)||!finite(dir)||dir.lengthSq()<.01)return false;
  dir.normalize();
  right.set(-dir.z,0,dir.x);
  if(right.lengthSq()<.001)right.set(1,0,0);
  right.setLength(.19);up.crossVectors(right,dir).setLength(.10);
  if(space(1.5)<1.49)return warn('Drone blocked · Find a clear launch');
  // Start outside the view model. No effect is applied to a remote target
  // until the device gets there, even if the player looks away.
  pos.addScaledVector(dir,.9);left=RANGE-.9;cooldown=COOLDOWN;
  mesh??=model(g);draw();
  g.audio?.play?.('throw',{pitch:1.22,volume:.45});
  g.city?.requestSave?.();
  return true
 }
 function update(dt){
  if(!(dt>0)||!Number.isFinite(dt)||g.state!=='playing')return;
  if(cooldown>0)cooldown=Math.max(0,cooldown-dt);
  if(!left&&!echo)return;
  if(!g.player.alive||g.metro?.active||g.city?.chapters?.inside||g.story?.roaming===false){
   left=echo=0;draw();return
  }
  if(!left){echo=Math.max(0,echo-dt);draw();return}
  const step=Math.min(left,SPEED*dt),travel=Math.min(step,space(step));
  pos.addScaledVector(dir,travel);left-=travel;
  if(travel+.00001<step||left<.00001){
   left=0;echo=.65;
   // A single distraction, like one thrown stone. No impact event (it
   // would call hearing a second time), shot, remote sighting or damage.
   const at=pos.clone();
   g.bus.emit('noise',{kind:'rock',pos:at,radius:24});
   g.audio?.playAt?.('radio_on',at,{pitch:1.28});
   g.audio?.playAt?.('radio_off',at,{pitch:.8,delay:.42})
  }
  draw()
 }
 function restore(s){
  left=echo=0;draw();
  cooldown=Number.isFinite(s?.cooldown)?Math.max(0,Math.min(COOLDOWN,s.cooldown)):0
 }
 return {launch,update,restore,snapshot:()=>({cooldown}),get flying(){return left>0},get cooldown(){return cooldown}}
}
