import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Quaternion,Group} from 'three';
import {THUMB,thumbRest} from '../src/actors/hand.js';
import {Rig} from '../src/actors/rig.js';
import {B,NB} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';

for(const role of ['rebel','rifleman','heavy','sniper','officer']){
 test(role+' support hand stays on the shooter’s left through aim changes',()=>{
 const {spec}=resolved(role,{variant:0}),rig=new Rig(spec,new Float32Array(NB*16)),root=new Group();
 rig.seed=.37;rig.t=0;rig.aimOn=true;
 const point=id=>new Vector3().fromArray(rig.X,id*3),rot=id=>new Quaternion().fromArray(rig.Q,id*4);
 for(const [x,y] of [[0,0],[-10,0],[10,0],[0,-10],[0,10],[0,-18]]){
  rig.target=new Vector3(x,y+1.42,-10);
  for(let i=0;i<75;i++)rig.update(1/45,root,()=>0,false);
  const inv=rot(B.weapon).invert(),toGun=id=>point(id).sub(point(B.weapon)).applyQuaternion(inv);
  const wrist=toGun(B.handL),knuckle=toGun(B.faL),finger=toGun(B.fbL),thumb=toGun(B.thL);
  const contact=new Vector3(spec.gun==='pistol'?.058:.044,-.078,.002).applyQuaternion(rot(B.handL)).add(point(B.handL)).sub(point(B.weapon)).applyQuaternion(inv);
  const expected=new Vector3().fromArray(rig.gun.fore);
  if(spec.gun!=='pistol')expected.y-=.006;
  const err=contact.distanceTo(expected);
  assert.ok(rig.aimW>.995);
  assert.ok(err<.001,'wrist lost contact '+err);
  assert.ok(wrist.x<-.035&&thumb.x<-.025&&knuckle.x<0);
  assert.ok(finger.x>knuckle.x+.015);
  if(spec.gun!=='pistol'){
   const palm=new Vector3(1,0,0).applyQuaternion(rot(B.handL)).applyQuaternion(inv);
   // Crowd thumbs use one rigid bone, mirrored from the right-hand sculpt.
   const tip=new Vector3(0,-1,0).transformDirection(thumbRest());
   tip.x*=-1;
   tip.multiplyScalar(THUMB.l.reduce((a,b)=>a+b)).applyQuaternion(rot(B.thL)).applyQuaternion(inv).add(thumb);
   assert.ok(tip.x<-.027&&tip.x>-.041&&tip.z<thumb.z-.06&&Math.abs(tip.y-expected.y)<.033);
   assert.ok(palm.x>.15&&palm.y>.5);
   assert.ok(finger.x>.01&&knuckle.y<expected.y&&wrist.z>expected.z)
  }
 }
 })
}
