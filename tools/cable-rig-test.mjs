import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createArms} from '../src/actors/arms.js';
import {cableHands} from '../src/player/cable-rig.js';

test('trolley tracks the sagged world cable and both hands stay locked through free look',()=>{
 const camera=new T.PerspectiveCamera(90,16/9,.02,500),root=new T.Group(),arms=createArms();
 camera.add(root);root.add(arms.group);
 const from=new T.Vector3(-6.9,72.3,3),to=new T.Vector3(-227,2.3,18);
 const dir=to.clone().sub(from).normalize(),len=from.distanceTo(to);
 const ride={i:{dir,len},z:{from,to},s:0};
 const P={mode:'walk',faceYaw:Math.atan2(-dir.x,-dir.z),_:{move:{activeZip:ride}}};
 const pose=()=>cableHands(T,root,P,arms,camera);
 assert.equal(pose(),false);assert.equal(root.children.length,1);
 P.mode='zip';
 const span=t=>{
  const p=from.clone().lerp(to,t);
  p.y-=Math.sin(t*Math.PI)*len*.012;return p
 };
 for(const u of [.04,.35,.5,.7,.93]){
  ride.s=u*len;
  camera.position.copy(span(u));camera.position.y-=.53;
  let anchor;
  for(const yaw of [0,1.3,-1.5,3]){
   camera.rotation.set(yaw?.32:-.3,P.faceYaw+yaw,yaw*.03,'YXZ');
   assert.ok(pose());arms.update();camera.updateMatrixWorld();
   const cart=root.getObjectByName('Cable trolley'),p=cart.getWorldPosition(new T.Vector3());
   if(anchor)assert.ok(p.distanceTo(anchor)<1e-6);
   anchor=p;
   const t=(p.x-from.x)/(to.x-from.x),j=Math.floor(t*18);
   assert.ok(span(j/18).lerp(span((j+1)/18),t*18-j).distanceTo(p)<1e-5);
   for(const arm of [arms.left,arms.right]){
    const grip=arms.group.localToWorld(arm.pos.clone());
    assert.ok(grip.distanceTo(cart.localToWorld(new T.Vector3(Math.sign(arm.pos.x)*.156,-.25,0)))<1e-6);
    if(!yaw)assert.ok(Math.abs(grip.project(camera).y)<.86);
    for(const n of [5,8,11,14,17]){
     const d=new T.Vector3().setFromMatrixPosition(arm.bones[n].matrixWorld).sub(arm.pos);
     const radius=Math.hypot(d.y,d.z);
     assert.ok(radius>.014&&radius<.037,'joint '+n+' distance from bar '+radius)
    }
   }
  }
 }
 P.binoculars=true;assert.ok(!pose());assert.ok(!root.getObjectByName('Cable trolley').visible);
 P.binoculars=false;assert.ok(pose());assert.equal(root.children.length,2);
 P.mode='walk';assert.ok(!pose());assert.ok(!root.getObjectByName('Cable trolley').visible)
});
