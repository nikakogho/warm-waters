import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Civilians} from '../src/story/civilians.js';
import {identify} from '../src/weapons/fire-guard.js';

function fixture(){
 const V=(...args)=>new THREE.Vector3(...args),events=[],offers=new Set();
 const g={THREE,state:'playing',time:0,physics:{raycast:()=>null,lineOfSight:()=>true},
  bus:{emit:(k,v)=>events.push([k,v.id])},ai:{raycast:()=>null,enemies:[]},
  player:{mode:'walk',addInteractable:i=>{offers.add(i);return ()=>offers.delete(i)}}};
 const C=new Civilians(g,c=>events.push(['fatal',c.id]));
 g.story={raycastCivilian:(...args)=>C.raycast(...args)};
 function actor(id,z){
  const pos=V(0,0,z),c={id,who:id,pos,actor:{root:{visible:true},hitZones:()=>[
   {a:V(0,.85,z),b:V(0,1.4,z),r:.22},{c:V(0,1.6,z),r:.13}]}};
  C.list.push(c);return c
 }
 const o=V(0,1.1,0),d=V(0,0,-1);
 return {g,C,actor,events,offers,o,d}
}

test('body nearest the camera wins, including hidden Gela in the winter script',()=>{
 const {g,actor,o,d}=fixture();
 actor('vazha',-8);const gela=actor('gela',-4);
 assert.equal(identify(g,o,d,9),'Gela');
 gela.actor.root.visible=false;
 assert.equal(identify(g,o,d,9),'Vazha');
 assert.equal(identify(g,o,d,6),null);
 g.physics.raycast=()=>({distance:3});
 assert.equal(identify(g,o,d,9),null);
 g.physics.raycast=()=>({part:'glass'});
 assert.equal(identify(g,o,d,9),'Vazha');
 g.ai.raycast=()=>({distance:2,enemy:{alive:true}});
 assert.equal(identify(g,o,d,9),null)
});
test('only an ongoing burst is interrupted by a surrender',()=>{
 const {g,o,d}=fixture(),enemy={yielded:true};
 g.ai.enemies=[enemy];g.ai.raycast=()=>({enemy,distance:4});
 assert.equal(identify(g,o,d,9,false),null);
 assert.equal(identify(g,o,d,9,true),'Hands up');
 enemy.yielded=false;
 assert.equal(identify(g,o,d,9,true),null)
});
test('blast chain, aid and renewed injury are distinct',()=>{
 const {g,C,actor,offers,events}=fixture(),v=actor('vetrov',-4);
 C.blast(v.pos,4);C.blast(v.pos,4);
 assert.deepEqual(C.wounds(),['vetrov']);assert.equal(offers.size,1);
 const [i]=offers;assert.equal(i.enabled(),true);
 i.onUse();i.onUse();assert.equal(offers.size,0);
 assert.deepEqual(C.wounds(),[]);
 assert.deepEqual(events,[['friendly:wounded','vetrov'],['friendly:aid','vetrov']]);
 C.hurt(v,'bolt');g.time+=2;C.hurt(v,'bullet');
 assert.deepEqual(events.at(-1),['fatal','vetrov'])
});
test('checkpoint wound opens one aid interaction without replaying the incident',()=>{
 const {C,actor,offers,events}=fixture();actor('gia',-2);
 C.restoreWounds(['gia','gia','missing']);assert.deepEqual(events,[]);
 assert.equal(offers.size,1);assert.deepEqual(C.wounds(),['gia'])
});
test('a released captive stays nearby for treatment, then continues the existing path',()=>{
 const {g,C,actor,offers}=fixture(),c=actor('otar',-3);
 Object.assign(c,{state:'freed',t:5,path:[new THREE.Vector3(0,0,-10)],i:0,yaw:0});
 c.actor.root.rotation={};g.player.pos=new THREE.Vector3(0,0,-2);
 C.hurt(c,'blast');g.time=8;C.update(.2);
 assert.equal(c.pos.z,-3);
 Array.from(offers)[0].onUse();C.update(.2);assert.ok(c.pos.z< -3)
});
