import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {Rig} from '../src/actors/rig.js';
import {B,NB} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';

function rig(type,variant,civilian=true){
 const r=new Rig(resolved(type,{variant}).spec,new Float32Array(16*NB),civilian);
 r.seed=r.t=r.phase=0;
 r.style=0;r.snap=true;r.blink=10;
 return r
}

test('walking civilians counter-swing and load the supporting leg at close and reduced update rates',()=>{
 for(const hz of [60,24,12])for(let variant=0;variant<6;variant++){
  const r=rig('civilian',variant),root=new Group(),lite=hz===12;
  const ground=()=>{samples++;return 0};
  let samples=0,steps=0,plants=0;
  r.dt=1/hz;
  for(let i=0;i<hz*5;i++){
   root.position.z-=1.4/hz;r.update(r.dt,root,ground,lite);
   if(i<hz)continue;
   const x=r.X,phase=r.phase%0.5,right=r.phase<.5,sd=right?1:-1;
   if(phase<.08){
    const foot=right?B.footR:B.footL;
    assert.ok(sd*(x[B.handR*3+2]-x[B.handL*3+2])>.13,'opposite arm forward');
    const p=r.foot[right?0:1].p,heel=x[foot*3+1]-.005-.085*Math.cos(p)-.06*Math.sin(p);
    assert.ok(Math.abs(heel)<.017,`heel within reach of ground ${hz} ${variant} ${heel}`);
    steps++
   }
   if(phase>.22&&phase<.32){
    assert.ok(sd*x[0]>.007,`hips over planted foot ${hz} ${variant} ${sd*x[0]}`);
    plants++
   }
  }
  assert.ok(steps>=6&&plants>=6);
  if(lite)assert.equal(samples,0);
  else assert.ok(samples>=9&&samples<=14,'one landing probe per swing')
 }
});

test('weapons, scripted gestures, parcel handling and panic keep their original poses',()=>{
 for(const [type,set] of [['rifleman',r=>r.play('aim')],['civilian',r=>r.play('panic')],['civilian',r=>r.play('talk')],['civilian',r=>r.parcelGrip='carry']]){
  const a=rig(type,0),b=rig(type,0,false),root=new Group();
  for(const r of [a,b]){r.dt=1/30;set(r)}
  for(let i=0;i<25;i++){
   root.position.z-=1.4/30;
   for(const r of [a,b])r.update(r.dt,root,()=>0,false);
   assert.deepEqual(a.out,b.out,[type,set.toString(),i].join())
  }
 }
});
