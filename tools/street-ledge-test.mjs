import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Colliders} from '../src/world/batch.js';
import {createMovement,STAND} from '../src/player/movement.js';

function trial({width=.09,height=1.25,slab,extra,edge=-6,gap=false,active=false,carry=false}={}){
 const physics=new Physics(),C=new Colliders(),v=(...a)=>new T.Vector3(...a);
 C.box('dirt',0,-1,gap?2.1:0,8,1,gap?5:12);
 C.box('brick',0,slab?height-slab:0,-.65-width*.5,4,slab||height,width);
 extra?.(C);
 physics.build(C.build());
 const P={pos:v(),vel:v(),yaw:0,setHands(){},makeNoise(){},height:STAND,carrying:carry,loadK:1,speed:0,healing:0};
 let jump=false;
 const ctx={THREE:T,world:{uptown:{survey:true},bounds:new T.Box3(v(-6,-5,edge),v(6,8,6)),markers:{playerSpawn:{pos:v()}}},
  story:{roaming:true},city:{chapters:{running:active}},physics,bus:{emit(){}},
  input:{axis:()=>({x:0,y:0}),pressed:k=>jump&&k==='jump',down:()=>false,released:()=>false}};
 const M=createMovement(ctx,P);M.reset();M.update(.02);
 const ledge=M.ledge;
 function run(){
  jump=true;M.update(1/60);jump=false;
  assert.equal(P.mode,'mantle');
  let frames=0;
  do{
   M.update(1/60);
   assert.ok(M.motor.fits(P.pos,1.4,.012),'transit '+P.pos.toArray());
   assert.ok(++frames<72)
  }while(P.mode==='mantle');
  assert.equal(P.mode,'walk');assert.ok(P.grounded);assert.ok(M.motor.fits(P.pos,STAND));
  M.update(1/60);assert.ok(P.grounded);assert.equal(M.rescues.length,0);
  return P.pos
 }
 return {ledge,run}
}
test('free roam clears a narrow barrier in one grounded vault',()=>{
 for(const width of [.05,.14,.27,.52]){
  const {ledge,run}=trial({width});
  assert.ok(ledge?.street&&ledge.vault);
  const p=run();assert.ok(p.z< -1.6&&Math.abs(p.y)<.01)
 }
});
test('a low balcony front between horizontal rays and a broad wall both support the player',()=>{
 for(const slab of [.09,undefined]){
  const {ledge,run}=trial({height:1.88,slab,width:2});
  assert.ok(ledge?.street&&!ledge.vault);assert.ok(Math.abs(run().y-1.88)<.01)
 }
});
test('reject overhangs, intervening supports, low ceilings and blocked landing',()=>{
 for(const extra of [
  c=>c.box('wood',0,2.21,0,2,.12,.5),
  c=>c.box('stone',.24,0,-1.22,.15,3,.14),
  c=>c.box('stone',0,2.25,-1.35,2,.1,1.2),
  c=>c.box('brick',0,0,-1.77,2,3,.17)
 ])assert.equal(trial({extra}).ledge,null)
});
test('reject void, boundary, carrying and high thin parapets. Leave active operations unchanged',()=>{
 for(const opts of [{gap:true},{edge:-2.55},{carry:true},{height:1.87},{height:2.5},{active:true}])
  assert.ok(!trial(opts).ledge?.street)
});
