import {Group,Mesh,MeshStandardMaterial,CylinderGeometry,BoxGeometry,Vector3} from 'three';
import {B} from '../actors/bones.js';

// A cloth band around the left forearm and two narrow lengths of linen
// running from either side of the neck to the support under the wrist.
function linen(){
 const root=new Group(),cuff=new Group();
 root.name='Ketevan sling';root.add(cuff);
 const cream=new MeshStandardMaterial({color:0xfff3d8,roughness:1});
 const fold=new MeshStandardMaterial({color:0xdbcbae,roughness:1});
 const roll=new CylinderGeometry(.076,.074,.062,12);
 for(let i=0;i<3;i++){
  const q=new Mesh(roll,i===1?fold:cream);
  q.position.y=(i-1)*.046;q.rotation.z=i===1?.1:-.09;cuff.add(q)
 }
 const box=new BoxGeometry(),tie=new Mesh(box,cream);
 tie.position.set(.035,-.026,-.066);tie.scale.set(.048,.075,.042);tie.rotation.z=.6;cuff.add(tie);
 const straps=[new Mesh(box,cream),new Mesh(box,fold)];
 root.add(...straps);
 const end=new Vector3(),start=new Vector3(),dir=new Vector3(),up=new Vector3(0,1,0);
 function pose(a){
  const {X,Q}=a.rig;
  root.scale.setScalar(a.scale||1);
  cuff.quaternion.fromArray(Q,B.foreL*4);
  cuff.position.set(0,-.151,0).applyQuaternion(cuff.quaternion).add(end.fromArray(X,B.foreL*3));
  for(const [i,s] of straps.entries()){
   start.fromArray(X,B.neck*3);start.x+=i?-.09:.1;start.z-=.06;
   end.copy(cuff.position);end.x+=i?-.04:.04;end.y-=.04;end.z-=.048;
   dir.subVectors(end,start);s.scale.set(.038,dir.length(),.012);
   s.position.lerpVectors(start,end,.5);s.quaternion.setFromUnitVectors(up,dir.normalize())
  }
 }
 return {root,cuff,straps,pose}
}

const up=new Vector3(0,1,0);
const face=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
function turn(a,y,dt){
 const r=a.root.rotation,d=y-r.y;
 r.y+=Math.max(-5*dt,Math.min(5*dt,Math.atan2(Math.sin(d),Math.cos(d))))
}

// n1's existing receipt covers both pending and finished help. A pending
// save restarts the approach, never the inventory transaction.
export function slingVisit(people,helped){
 const patient=people.find(q=>q.id==='w6'),nurse=people.find(q=>q.id==='n1');
 const wrist=new Vector3(),reach=new Vector3();
 let pending=false,t=0,cloth,wearer;
 function detach(){
  if(!wearer)return;
  if(wearer.afterPose===cloth.pose)wearer.afterPose=null;
  cloth.root.removeFromParent();wearer=null
 }
 function update(dt,hour,calm){
  const a=patient?.actor,b=nurse?.actor;
  if(wearer!==a)detach();
  const paid=helped.has('n1');
  const active=pending&&paid&&a&&b&&!patient.fear&&!nurse.fear&&calm&&hour>=patient.open&&hour<patient.close;
  if(a?.rig)a.rig.linenReach=null;
  if(b?.rig)b.rig.linenReach=null;
  if(active){
   patient.dir=-1;patient.wait=0;
   if(patient.d<=.04&&patient.pos.distanceTo(nurse.pos)<.86){
    patient.wait=.2;
    t+=dt;
    turn(a,face(patient.pos,nurse.pos),dt);
    turn(b,face(nurse.pos,patient.pos),dt);
    if(t>=4.6){pending=false;patient.dir=1;patient.wait=.55}
   }else t=0
  }else t=0;
  const dressed=paid&&!pending,binding=t>1.1&&pending;
  if(!a?.rig||!a.rig.X||!a.rig.Q)return;
  if(!dressed&&!binding){detach();return}
  if(!wearer){
   cloth??=linen();wearer=a;a.root.add(cloth.root);a.afterPose=cloth.pose
  }
  // The existing left-wrist IK frees the right hand for greetings.
  a.rig.linenReach=wrist.set(.055,1.21,binding?-.355:-.245);
  cloth.root.visible=dressed||t>2;
  cloth.cuff.scale.y=dressed?1:Math.min(1,Math.max(.15,(t-2)*.7));
  for(const s of cloth.straps)s.visible=dressed||t>3.65;
  if(binding&&b?.rig){
   // Follow the actual forearm, not a fixed point beside the actor.
   cloth.pose(a);
   reach.copy(cloth.cuff.position).multiplyScalar(a.scale||1).applyAxisAngle(up,a.root.rotation.y);
   reach.add(patient.pos).sub(nurse.pos).applyAxisAngle(up,-b.root.rotation.y).divideScalar(b.scale||1);
   reach.y+=.105+.036*Math.sin(7*t);reach.z+=.05;
   b.rig.linenReach=reach
  }
 }
 return {update,get treating(){return t>0&&pending},get pending(){return pending},
  start(){pending=true;t=0},
  restore(flag){pending=!!flag&&helped.has('n1');t=0;detach()}}
}
