import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {hear,look} from '../src/ai/perception.js';
import {lineWatch} from '../src/city/line-watch.js';
import {installOccupation} from '../src/city/occupation.js';

function setup(saved,on=true){
 const at=(x,z,h=1)=>new THREE.Vector3(-848+x,9+h,-525+z);
 const g={THREE,state:'playing',bus:new Bus(),world:{uptown:{survey:true},markers:{},MAP:{city:true}},mission:{id:'stairs'},
  story:{roaming:true},player:{pos:at(-70,-5),alive:true,mode:'walk'},weapons:{holstered:true},
  actors:{spawn:()=>({root:new THREE.Group(),play(){},dispose(){}})},stats:{},settings:{},
  difficulty:{enemyHealth:1,detection:1,presence:1},city:{underLine:{active:on}}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=()=>true;A.t=12;
 Object.assign(A.P,{active:true,lit:-1,vis:1,hidden:false,carry:false,noise:0});
 const r=g.city.underLine.watch=lineWatch(g,{at,rooms:{inside:(x,z)=>x>-908&&x< -808&&z>-518&&z< -499}});
 r.restore(saved);r.update(.05);
 return {r,g,at,A,posts:ai.enemies}
}

test('Working shift only, with a room circuit each and a platform sentry off the tracks',()=>{
 const {g,r,posts}=setup(null,false);assert.equal(posts.length,0);
 g.city.underLine.active=true;r.update(.1);assert.equal(posts.length,3);
 assert.equal(posts.filter(e=>e.type==='officer').length,1);
 for(const e of posts)assert.equal(e.lineGuard,'line-watch');
 for(const m of r.guards.roster){
  for(const pos of m.patrol){assert.ok(pos.z>=-525+5.6);assert.equal(pos.y,10)}
 }
});

test('A real patrol sees and hears workroom intruders but the public platforms remain open',()=>{
 const {A,g,at,r,posts}=setup();
 const e=posts.find(e=>e.type==='officer');
 function see(x,z,h=1){
  const pos=at(x,z,h);
  A.P.pos.copy(pos);A.P.eye.copy(at(x,z,h+1.6));A.P.chest.copy(at(x,z,h+1.1));
  look(A,e,.1);return e.rate>0
 }
 assert.ok(see(-25,13));assert.ok(!see(-25,13,7));
 assert.ok(!see(-24,6));assert.ok(!r.restricted(e.lineGuard,at(-35,-5)));
 assert.ok(r.restricted(e.lineGuard,at(24,25.7)));
 g.metro={active:true};assert.ok(!see(-25,13));delete g.metro;
 A.los=()=>false;assert.ok(!see(-25,13));A.los=()=>true;
 e.awareness=0;A.t+=.5;hear(A,at(-30,6),20,'step');assert.equal(e.awareness,0);
 A.t+=.5;hear(A,at(-30,13),20,'step');assert.ok(e.awareness>0)
});

test('An investigation blocks the desk temporarily. An uninterrupted radio call adds heat',()=>{
 const {g,r,posts,at}=setup(),occ=g.city.occupation=installOccupation(g);
 r.challenge(at(-30,14));
 assert.equal(posts.filter(e=>e.state==='search').length,1);assert.ok(r.alerted());
 const e=posts.find(e=>e.state==='search');
 e.state='patrol';assert.ok(!r.alerted());assert.equal(occ.heat,0);
 g.bus.emit('ai:sighting',{enemyId:e.id,target:at(-30,14).toArray()});
 r.update(3.45);assert.equal(occ.heat,0);
 r.update(.1);assert.ok(occ.wanted)
});

test('Surrender cuts the call, preserves losses and never charges the player twice',()=>{
 const {g,r,posts,at}=setup(),occ=g.city.occupation=installOccupation(g);
 const [a,b,d]=posts;
 g.bus.emit('ai:sighting',{enemyId:a.id,target:at(-30,14).toArray()});
 a.yielded=true;b.state='dead';b.alive=false;d.health=29;
 r.update(4);assert.equal(occ.heat,0);assert.ok(!r.clear());
 const fresh=setup(r.snapshot());assert.equal(fresh.posts.length,1);assert.equal(fresh.posts[0].health,29);
 fresh.posts[0].yielded=true;assert.ok(fresh.r.clear())
});
