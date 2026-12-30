import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import baths from '../src/missions/baths.js';
import {createInteract} from '../src/player/interact.js';

function fixture(id,who){
 const events=[],P={pos:new THREE.Vector3(0,0,2),yaw:0,pitch:0,mode:'walk',alive:true};
 let visible=true,held=false;
 const ctx={THREE,input:{down:()=>held,pressed:()=>false},physics:{lineOfSight:()=>visible},
  bus:{on(){},emit:(k,v)=>events.push([k,v])},
  world:{markers:{cages:[{id,who,pos:new THREE.Vector3()}]}}};
 const api=createInteract(ctx,P,{},{});api.reset();
 return {events,P,ctx,api,show:v=>visible=v,hold:v=>held=v}
}

for(const [id,name] of [['c0','Otar'],['c1','Luka'],['c2','Zaira']]){
 test('recognise '+name+' only at the usable lock and free once',()=>{
  const {api,P,show,hold,events}=fixture(id,baths.captives[id]);
  P.pos.z=2.41;api.update(.1);assert.ok(!P.promptText);
  P.pos.z=2;show(false);api.update(.1);assert.ok(!P.promptText);
  show(true);api.update(.1);assert.equal(P.promptText,'[E] Hold: free '+name);
  hold(true);api.update(.7);assert.equal(P.interactProgress,.5);assert.equal(events.length,0);
  api.update(.7);api.update(.1);
  assert.deepEqual(events.map(([k,v])=>[k,v.kind,v.id]),[['interact','cage',id]]);
  assert.ok(!P.promptText)
 })
}
test('unnamed and custom fixtures retain the generic lock and touch instruction',()=>{
 for(const who of [undefined,'unknown','constructor']){
  const {api,P,ctx}=fixture('fixture',who);
  ctx.input.usingTouch=true;api.update(.1);assert.equal(P.promptText,'Hold: break the lock')
 }
});
test('a held prompt keeps the names in it',async()=>{
 const {soften}=await import('../src/player/interact.js');
 assert.equal(soften('Ride to Gudauri · The Second Winter'),'ride to Gudauri · The Second Winter');
 assert.equal(soften('UAZ keys'),'UAZ keys')
});
