import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {B,NB,LINEN_GRIP} from '../src/actors/bones.js';
import {Rig} from '../src/actors/rig.js';
import {resolved} from '../src/actors/types.js';
import {installResidents} from '../src/city/residents.js';

function lane(){
 const awards=[],offers=[],bus=new Bus(),pos=new Vector3(-463,10,-86);
 const g={state:'playing',scene:new Group(),bus,story:{},city:{weather:{hour:12},save:()=>true,progression:{award:id=>awards.push(id)}},
  world:{groundAt:()=>10},nav:{nearest:v=>v,path:(a,b)=>[a,b]},vehicles:{cars:[]},mission:{id:'baths'},
  player:{pos,mode:'walk',medkits:2,addInteractable:q=>offers.push(q)},physics:{raycast:()=>null},ai:{alert:'calm'},ui:{subtitle(){}},
  actors:{spawn(type,{variant}){
   const rig=new Rig(resolved(type,{variant}).spec,new Float32Array(16*NB),true);rig.seed=rig.phase=rig.t=0;
   return {root:new Group(),rig,scale:rig.scale,setWeaponVisible(){},play:k=>rig.play(k),dispose(){},setMove:v=>rig.vf=v}
  }}};
 const r=installResidents(g),w=r.people.find(q=>q.id==='w6'),k=r.people.find(q=>q.id==='n1');
 bus.emit('reset');
 const give=offers.find(q=>q.text.startsWith('Give Ketevan'));
 const step=seconds=>{
  for(let j=0;j<seconds*30;j++){
   const v=w.pos.clone();
   r.update(1/30);
   assert.ok(w.pos.distanceTo(v)<.14,'continuous travel');
   for(const {actor:a} of [w,k])if(a){
    a.rig.dt=1/30;a.rig.update(1/30,a.root,()=>10,false);a.afterPose?.(a)
   }
  }
 };
 const cloth=()=>w.actor?.root.getObjectByName('Ketevan sling');
 return {step,r,g,w,k,give,awards,cloth}
}

test('Ketevan binds a passing neighbour once, and he keeps his sling when streamed back',()=>{
 const {step,r,g,w,k,give,awards,cloth}=lane();
 step(.2);assert.ok(give.enabled());give.onUse();
 assert.equal(g.player.medkits,1);assert.ok(!give.enabled());
 for(let i=0;i<360&&!cloth()?.visible;i++)step(1/30);
 assert.ok(cloth()?.visible);assert.ok(w.pos.distanceTo(k.pos)<.7);
 const gap=[];
 for(let i=0;i<42;i++){
  step(1/30);
  const {rig,root,scale}=k.actor;
  const hand=new Vector3(...LINEN_GRIP).applyQuaternion(root.quaternion.clone().fromArray(rig.Q,B.handL*4))
   .add(new Vector3().fromArray(rig.X,B.handL*3)).multiplyScalar(scale);
  gap.push(root.localToWorld(hand).distanceTo(cloth().children[0].getWorldPosition(new Vector3())))
 }
 assert.ok(Math.max(...gap)<.14,'hand to wrap centre '+Math.max(...gap));
 step(4);assert.ok(w.d>1);assert.ok(!r.snapshot().bandagePending);
 g.player.pos.x=500;step(.1);assert.ok(!w.actor);
 g.player.pos.x=-463;step(.1);assert.ok(cloth().visible);
 assert.deepEqual(awards,['resident.bandage'])
});

test('gunfire breaks contact and a pending receipt survives reload without recharging',()=>{
 const {step,r,g,w,k,give,awards,cloth}=lane();
 step(.1);give.onUse();
 for(let i=0;i<360&&!cloth()?.visible;i++)step(1/30);
 assert.ok(cloth()?.visible);
 const saved=r.snapshot();assert.equal(saved.bandagePending,true);
 g.bus.emit('shot',{pos:k.pos});step(.4);
 assert.ok(w.fear&&w.d>0&&!cloth());assert.ok(!k.actor.rig.linenReach);
 step(28);assert.ok(cloth()?.visible&&!r.snapshot().bandagePending);
 const y=lane();y.r.restore(saved);y.step(8);
 assert.ok(y.cloth()?.visible&&!y.r.snapshot().bandagePending);
 assert.equal(y.g.player.medkits,2);assert.equal(y.awards.length,0);
 assert.equal(g.player.medkits,1);assert.equal(awards.length,1)
});

test('the dressing waits for shared hours and old paid saves already show it',()=>{
 const {g,step,r,w,cloth,give}=lane();
 g.city.weather.hour=7;step(.1);give.onUse();step(6);
 assert.ok(!w.actor&&r.snapshot().bandagePending);
 g.city.weather.hour=12;step(18);
 assert.ok(cloth()?.visible&&!r.snapshot().bandagePending);
 const old=lane();old.r.restore({helped:['n1']});old.step(.1);
 assert.ok(old.cloth()?.visible);assert.ok(!old.give.enabled());assert.equal(old.awards.length,0)
});
