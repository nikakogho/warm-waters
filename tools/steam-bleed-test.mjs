import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {Bus} from '../src/core/bus.js';
import {pressureBleed,crossesCloud} from '../src/city/pressure-bleed.js';

test('steam clips sight segments in both directions with gaps above, at the rim and up close',()=>{
 const vent=new V(1,5,-4),across=(x,y=1.25,z=0)=>vent.clone().add(new V(x,y,z));
 const pairs=[
  [across(-6),across(6),true],[across(6),across(8),false],
  [across(-6,4),across(6,4),false],[across(-6,1,3.28),across(6,1,3.28),false],
  [across(-.5),across(.9),false],[across(-6),across(0),true],
  [across(0,-4),across(0,6),true]
 ];
 for(const [a,b,blocked] of pairs){
  assert.equal(crossesCloud(a,b,vent,1),blocked);
  assert.equal(crossesCloud(b,a,vent,1),blocked);
  assert.equal(crossesCloud(a,b,vent,0),false)
 }
});
test('the old valve warns, vents once and never replays pressure or looping audio on restore',()=>{
 const base=new V(-23.5,6.6,46.5),vent=new V(-17.5,5,43.5);
 const g={bus:new Bus(),mission:{id:'baths'},story:{},city:{requestSave(){}},ui:{toast(){}},
  audio:{playAt:()=>({stop(){stops++}})},player:{mode:'walk',grounded:true,addInteractable:i=>action=i,makeNoise:(r,k,v)=>noises.push(v)}};
 let action,stops=0;const noises=[];
 const S=pressureBleed(g,base,vent,()=>{});
 g.bus.emit('reset');assert.ok(action.enabled());action.onUse();
 const a=new V(-23,6,44),b=new V(-12,6,44);
 S.update(.25);assert.ok(!S.blocks(a,b));
 S.update(1.5);assert.ok(S.blocks(a,b));
 assert.deepEqual(noises,[base,vent]);action.onUse();assert.equal(noises.length,2);
 const saved=S.snapshot();
 S.update(9);assert.ok(!S.blocks(a,b));assert.equal(stops,1);
 S.restore(saved);assert.ok(!action.enabled());assert.ok(!S.blocks(a,b));
 S.restore(undefined);assert.ok(action.enabled());
 g.story.roaming=true;assert.ok(!action.enabled())
});

test('a portable plume moves its one draw to the impact, expires independently, and clears on reset',async()=>{
 const {installSteam}=await import('../src/city/steam.js');
 const {Scene}=await import('three');
 const g={scene:new Scene(),bus:new Bus(),player:{addInteractable(){}},mission:{id:'stairs'},
  world:{uptown:{survey:true},groundAt:()=>4}};
 const S=installSteam(g),n=g.scene.children.length;
 const hit=new V(-889,48,-300),a=hit.clone().add(new V(-6,1,0)),b=hit.clone().add(new V(6,1,0));
 assert.equal(S.screen(null),false);
 assert.ok(S.screen(hit));S.update(.7);
 assert.ok(S.blocks(a,b));assert.equal(S.snapshot(),false);
 const puff=g.scene.children.at(-1);
 assert.ok(puff.visible&&puff.position.equals(hit));
 S.update(4.4);assert.ok(!S.blocks(a,b)&&!puff.visible);
 hit.z+=25;S.screen(hit);S.update(.6);
 assert.equal(g.scene.children.length,n+1);assert.ok(!S.blocks(a,b));
 a.z+=25;b.z+=25;assert.ok(S.blocks(a,b));
 g.bus.emit('reset');assert.ok(!S.blocks(a,b)&&!puff.visible)
});
