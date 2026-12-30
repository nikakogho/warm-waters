import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {create} from '../src/ai/index.js';
import {look} from '../src/ai/perception.js';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildRelay} from '../src/city/subsurface-relay.js';
import {installRelay} from '../src/city/relay.js';
import {installWar} from '../src/city/war.js';
import {PLACES} from '../src/city/war-plan.js';
import {createInteract} from '../src/player/interact.js';
import {installOccupation,districtAt} from '../src/city/occupation.js';
import {ledger} from '../src/city/progression.js';

function setup(saved){
 const c=new Colliders(),s=buildRelay(new Batch(),c),physics=new Physics();physics.build(c.build());
 const {at}=s,bus=new Bus(),posts=[],reports=[],tips=[];
 const uptown={survey:true,subsurface:{relay:s},war:PLACES};
 const city={progression:ledger(),caches:{markSupply:d=>(tips.push(d),d)}};
 const p={pos:at(-22,0),grounded:true,mode:'walk',alive:true,yaw:0,pitch:0};
 let down=false;
 const g={THREE,bus,physics,world:{uptown,markers:{}},mission:{id:'stairs'},story:{roaming:true},player:p,
  input:{pressed:()=>false,down:()=>down},city,state:'playing',settings:{},
  ai:{enemies:posts,alert:'calm',
   debug:{t:1,search:{center:at(0,0),done:[]},paths:{cancel(){}},enter(e,state){e.state=state},bark(){}},
   placePost(m){
    const e={...m,actor:{},alive:true,state:'post',awareness:0,health:100,maxHealth:100,stim:at(0,0)};
    posts.push(e);return e
   }}};
 bus.on('city:fortAlarm',e=>reports.push(e));
 city.war=installWar(g);
 const interact=createInteract(g,p,{},{}),r=city.relay=installRelay(g);
 r.restore(saved);interact.reset();bus.emit('reset');r.update(.05);
 function aim(key,q){
  p.pos.copy(q);p.yaw=Math.atan2(q.x-s[key].x,q.z-s[key].z);
  interact.update(.13);return interact.current
 }
 function use(key,duration){
  const q={desk:at(-11,-9.96),breaker:at(11,10.6),board:at(1.55,0)}[key];
  const cur=aim(key,q);
  assert.equal(cur?.id,'relay6-'+key);assert.equal(cur.deny,null);
  down=true;interact.update(duration??cur.hold+.01);down=false;interact.update(.12)
 }
 return {g,city,at,bus,r,posts,reports,tips,aim,use}
}

test('Only real held interactions decode two dispatches, one per front',()=>{
 const {city,at,r,posts,aim,use,tips}=setup();
 assert.equal(posts.filter(e=>e.relayGuard==='relay6').length,4);
 assert.ok(r.restricted('relay6',at(1,0)));assert.ok(!r.restricted('relay6',at(1,0,4)));
 assert.equal(aim('desk',at(-11,-9.96,5)),null);assert.equal(r.target(),null);
 assert.match(aim('board',at(1.55,0)).deny,/records/);
 assert.equal(aim('board',at(-.98,0)),null);
 use('desk');assert.equal(r.snapshot().code,true);
 use('board',2.8);assert.equal(r.snapshot().sent,false);
 aim('desk',at(-11,-9.96));assert.equal(city.progression.xp,0);
 use('board');assert.equal(city.progression.xp,150);assert.ok(r.snapshot().sent);
 assert.equal(aim('board',at(1.55,0)),null);assert.equal(r.target(),null);
 assert.equal(posts.filter(e=>e.state==='search').length,2);
 assert.deepEqual(city.war.snapshot().seen.sort(),['liberty-lockup','rustaveli-supply']);assert.deepEqual(tips,[])
});

test('Only witnessed reports sound an alarm. South wire interrupts the call and remains cut',()=>{
 const {r,posts,bus,reports,use}=setup();
 bus.emit('city:tunnelOpen',{id:'relay-blast',method:'blast'});r.update(.1);
 assert.equal(posts.filter(e=>e.state==='search').length,2);r.update(5);assert.equal(reports.length,0);
 bus.emit('ai:sighting',{enemyId:posts[0].id});r.update(3);use('breaker');r.update(1);
 assert.equal(reports.length,0);assert.equal(r.snapshot().muted,true);
 posts[1].alive=false;posts[1].state='dead';posts[2].health=27;
 const saved=r.snapshot(),t=setup(saved);
 assert.equal(t.posts.length,3);assert.equal(t.posts.find(e=>e.id===posts[2].id).health,27);
 t.bus.emit('ai:sighting',{enemyId:t.posts[0].id});t.r.update(4);assert.equal(t.reports.length,0);
 const compact=installRelay({world:{uptown:{}}});compact.restore(saved);assert.deepEqual(compact.snapshot(),saved)
});

test('An uninterrupted report calls help. Fallback marks caches only after all local leads exhausted',()=>{
 const {r,posts,bus,city,reports,use,tips}=setup();
 bus.emit('ai:sighting',{enemyId:posts[0].id});r.update(3.4);assert.equal(reports.length,0);
 r.update(.2);assert.equal(reports.length,1);
 for(const d of ['liberty','rustaveli'])for(const t of city.war.list(d))city.war.know(t.id);
 use('desk');use('board');assert.deepEqual(tips,['liberty','rustaveli']);
 const saved=setup(r.snapshot());assert.equal(saved.aim('desk',saved.at(-11,-9.96)),null)
});


test('Relay sightings stay below ground until the caller finishes',()=>{
 const {g,city,at,bus,posts,r}=setup(),desk=city.occupation=installOccupation(g);
 assert.equal(districtAt(at(-11,-10.8),true),'liberty');
 bus.emit('ai:sighting',{enemyId:posts[1].id,target:at(-11,-9.96).toArray()});
 r.update(3.45);assert.equal(desk.heat,0);
 r.update(.1);assert.ok(desk.wanted)
});

test('Live relay guards see an unarmed intruder but not through the board or street ceiling',()=>{
 const {g,city,at}=setup();
 g.bus=new Bus();g.stats={};g.world.MAP={city:true};
 g.actors={spawn:()=>({root:new THREE.Group(),play(){},dispose(){}})};
 g.difficulty={enemyHealth:1,detection:1,presence:1};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=(a,b)=>g.physics.lineOfSight(a,b);A.t=12;
 const r=city.relay=installRelay(g);r.update(.05);
 assert.equal(ai.enemies.length,4);assert.ok(ai.enemies.every(e=>e.streetPost&&e.relayGuard==='relay6'));
 const e=ai.enemies.find(e=>e.id==='relay6-west');
 Object.assign(A.P,{active:true,lit:-1,vis:1,hidden:false,carry:false,noise:0});
 function see(x,z,h=0){
  A.P.pos.copy(at(x,z,h));A.P.eye.copy(at(x,z,h+1.6));A.P.chest.copy(at(x,z,h+1.1));
  look(A,e,.1);return e.rate>0
 }
 assert.equal(see(-6,2.8,4),false);
 assert.equal(see(1.55,0),false);
 assert.equal(see(-6,2.8),true)
});
