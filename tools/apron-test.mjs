import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Quaternion,Group} from 'three';
import {Rig} from '../src/actors/rig.js';
import {B,NB} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';
import {sit,N} from '../src/actors/poses.js';

test('only captive Zaira uses the apron hand targets',()=>{
 const seated=spec=>{
  const p=new Float32Array(N);
  sit(p,{spec,t:1,seed:.3,scale:spec.scale});return p
 };
 for(const [type,look] of [['captive','otar'],['captive','luka'],['civilian','zaira'],['captive','zaira']]){
  const {spec}=resolved(type,{look}),ordinary=seated({...spec,apronLap:false});
  if(type==='captive'&&look==='zaira')assert.notDeepEqual(seated(spec),ordinary);
  else assert.deepEqual(seated(spec),ordinary)
 }
});

test('both palms face the apron and stay above its lap through a seated breath',()=>{
 const {spec}=resolved('captive',{look:'zaira'});
 const r=new Rig(spec,new Float32Array(NB*16)),root=new Group();
 const point=b=>new Vector3().fromArray(r.X,3*b);
 r.seed=.3;r.t=0;r.play('sit');
 for(let frame=0;frame<195;frame++){
  r.update(1/30,root,()=>0,false);
  if(frame<60||frame%5)continue;
  for(const [side,sign] of [['L',-1],['R',1]]){
   const id=B['hand'+side],wrist=point(id),finger=point(B['fb'+side]),thumb=point(B['th'+side]);
   const palm=new Vector3(-sign,0,0).applyQuaternion(new Quaternion().fromArray(r.Q,id*4));
   assert.ok(palm.y<-.8);
   assert.ok(thumb.x*sign>0&&Math.abs(thumb.x)<Math.abs(wrist.x));
   // In bind metres, the posed apron reaches y .72 at the wrist
   // and .67 below the curled fingers. Allow room for the skin.
   assert.ok(wrist.y>.75&&wrist.y<.79&&wrist.z<-.21);
   assert.ok(finger.y>.71&&finger.y<.76&&finger.z<wrist.z-.09)
  }
 }
})
