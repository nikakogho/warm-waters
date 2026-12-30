import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Rig} from '../src/actors/rig.js';
import {B,NB} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';

function actor(variant,type='civilian'){
 const spec=resolved(type,{variant}).spec;
 const r=new Rig(spec,new Float32Array(NB*16),type==='civilian');
 r.phase=r.t=r.style=r.seed=0;r.snap=true;r.blink=8;
 return r
}
const wrist=r=>new Vector3().fromArray(r.X,B.handL*3);
function advance(root,r,n=1){
 for(let j=0;j<n;j++){r.dt=1/24;r.update(r.dt,root,()=>0,false)}
}

test('linen pickup reaches before the bag attaches and then settles to carry',()=>{
 const root=new Group(),carry=new Vector3(-.31,.94,-.052);
 for(let i=0;i<6;i++){
  const r=actor(i);advance(root,r,12);
  const target=new Vector3(-.22,1.49,-.45);
  r.linenReach=carry.clone();
  for(let frame=1;frame<=16;frame++){
   r.linenReach.lerpVectors(carry,target,frame/16);
   advance(root,r)
  }
  for(let frame=0;frame<12;frame++){
   advance(root,r);
   assert.ok(wrist(r).distanceTo(target)<.002,'contact at the sill');
   assert.ok(!r.shopping)
  }
  r.shopping=true;
  const raised=new Vector3(-.24,1.59,-.37);
  for(let frame=1;frame<=11;frame++){
   r.linenReach.lerpVectors(target,raised,frame/11);
   advance(root,r);
   assert.ok(wrist(r).distanceTo(r.linenReach)<.002,'hand stays on strap')
  }
  for(let frame=1;frame<=21;frame++){
   r.linenReach.lerpVectors(raised,carry,frame/21);
   advance(root,r)
  }
  r.linenReach=null;
  let last=wrist(r);
  for(let frame=1;frame<=12;frame++){
   advance(root,r);const current=wrist(r);
   assert.ok(last.distanceTo(current)<.02,'no wrist snap on release');
   last=current
  }
  assert.equal(r.linenTarget,null);
  assert.ok(last.distanceTo(carry)<.05)
 }
});

test('pooling, panic and occupied hands cannot keep a stale pickup',()=>{
 const root=new Group();
 for(const type of ['civilian','rifleman']){
  for(const conflict of ['umbrella','parcelGrip','panic','pool']){
   const r=actor(0,type);r.linenReach=new Vector3(-.22,1.49,-.45);advance(root,r,6);
   if(type==='rifleman')assert.ok(!r.linenTarget);
   if(conflict==='panic')r.play('panic');
   else if(conflict==='pool'){r.resetStride();assert.equal(r.linenReach,null)}
   else r[conflict]=true;
   advance(root,r);
   assert.equal(r.linenTarget,null);
   assert.ok(!r.linenWeight)
  }
 }
});
