import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildBaseYards} from '../src/city/base-yard.js';
import {installBases} from '../src/city/bases.js';
import {createInteract} from '../src/player/interact.js';
import {ledger} from '../src/city/progression.js';

function setup(saved,id='stairs',replayId){
 const at=(x,z,y=0)=>new THREE.Vector3(x,y,z);
 const s={id,district:id,x:0,y:0,z:0,yaw:0,sign:id==='stairs'?-1:1,at,local:(x,z)=>[x,z],
  inside:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=56,showPrototype:q=>s.shown=q};
 const b=new Batch(),colliders=new Colliders(),uptown={survey:true,bases:[s]};
 buildBaseYards(b,colliders,uptown);
 const physics=new Physics();physics.build(colliders.build());
 const rewards=[],reports=[],enemies=[],bus=new Bus();
 bus.on('city:fortAlarm',e=>reports.push(e));
 const city={progression:ledger(),prototypes:{unlock:id=>rewards.push(id),has:()=>false,jammed:()=>false}};
 const p={mode:'walk',pos:at(0,68),alive:true,grounded:true,pitch:0,yaw:0,eye:()=>p.pos.clone().setY(1.6)};
 let down=false;
 const g={THREE,physics,city,bus,player:p,replayId,state:'playing',story:{roaming:true},mission:{id:'stairs'},
  weapons:{holstered:true},input:{down:()=>down,pressed:()=>false},settings:{},
  ai:{debug:{search:{center:at(0,0),done:[]},enter(e,state){e.state=state},paths:{cancel(){},snap:q=>q.clone()},bark(){}},
   alert:'calm',enemies,placePost(m){
    const e={...m,state:'post',stim:at(0,0),actor:{},awareness:0,home:m.pos.clone(),eye:m.pos.clone().setY(m.pos.y+1.64),alive:true,health:100,maxHealth:100};
    enemies.push(e);return e
   }},
  world:{markers:{},materials:{opaque:new THREE.MeshBasicMaterial()},uptown},
  scene:new THREE.Scene(),nav:{path:()=>[]}
 };
 const interact=createInteract(g,p,{},{}),api=city.bases=installBases(g);
 api.restore(saved);interact.reset();bus.emit('reset');api.update(.05);
 function use(key,q,x,z,duration){
  p.pos.copy(at(x,z));p.yaw=Math.atan2(x-q.x,z-q.z);
  interact.update(.12);const cur=interact.current;
  if(!duration)return assert.equal(cur,null);
  assert.equal(cur?.id,'base-'+id+'-'+key);assert.equal(cur.hold,duration);
  down=true;interact.update(duration-.03);assert.ok(interact.current);
  interact.update(.04);down=false;interact.update(.1);
  assert.equal(p.lastInteract.id,cur.id)
 }
 function steal(tier){
  const m=api.guards.man(s.officers[tier-1]),pos=m.at;
  const yaw=m.enemy?.yaw??-Math.PI/2;
  use('card-'+tier,pos,pos.x+1.3*Math.sin(yaw),pos.z+1.3*Math.cos(yaw),.55);
  assert.equal(s.state.cards[tier],true)
 }
 function gate(i,loud=false){
  const {tier,pos}=s.gates[i];
  use('gate-'+i,pos,pos.x+(i===3?-1.27*s.sign:0),pos.z+(i===3?0:1.27),loud?2.7:.7);
  assert.equal(s.state.open[tier],true)
 }
 function enter(){
  for(const [tier,i] of [[1,0],[2,2],[3,4]]){steal(tier);gate(i)}
 }
 return {g,s,api,p,reports,rewards,use,steal,gate,enter}
}

test('physical pocket position, authorization tiers, visible weapons and close challenge',()=>{
 const {s,api,p,g,use,gate,steal}=setup();
 const e=api.guards.man(s.officers[0]).enemy;
 use('card-1',e.pos,-12.7,58,0);
 g.weapons.holstered=false;use('card-1',e.pos,-15.3,58,0);
 g.weapons.holstered=true;steal(1);
 assert.equal(api.restricted(s.id,s.at(0,42)),false);
 assert.equal(api.restricted(s.id,s.at(0,22)),true);
 g.weapons.holstered=false;assert.equal(api.restricted(s.id,s.at(0,42)),true);g.weapons.holstered=true;
 const clear=()=>g.physics.lineOfSight(s.at(0,52,1),s.at(0,56,1));
 assert.ok(!clear());gate(0);assert.ok(clear());
 p.pos.copy(s.at(14.6,40));api.update(.6);assert.equal(api.restricted(s.id,p.pos),false);
 api.update(.7);assert.equal(api.restricted(s.id,p.pos),true)
});

test('vault theft survives a reload and pays exactly once at the outer exit',()=>{
 const a=setup();a.enter();
 a.use('lab',a.s.lab,0,-36.4,1.4);
 assert.ok(a.api.active&&!a.s.shown);assert.equal(a.rewards.length,0);
 const b=setup(JSON.parse(JSON.stringify(a.api.snapshot())));
 assert.ok(b.api.active);b.p.pos.copy(b.s.exit);b.p.mode='drive';b.api.update(.1);assert.equal(b.rewards.length,0);
 b.p.mode='walk';b.api.update(.1);b.api.update(.1);
 assert.deepEqual(b.rewards,['stairs']);assert.ok(!b.api.active&&b.s.state.extracted&&!b.s.captured);
 assert.equal(b.reports.length,0)
});

test('side readers, dropped pass recovery and loud vault breach with no automatic heat',()=>{
 const a=setup(null,'baths'),e=a.api.guards.man(a.s.officers[0]).enemy;
 e.pos.copy(a.s.at(10,58));e.alive=false;e.state='dead';a.g.bus.emit('enemy:killed',{enemy:e});
 const b=setup(a.api.snapshot(),'baths');
 assert.deepEqual(b.api.guards.man(b.s.officers[0]).at,b.s.at(10,58));b.steal(1);b.gate(1);
 b.steal(2);b.gate(3);b.gate(4,true);
 assert.ok(b.s.suspect>0);assert.equal(b.reports.length,0);
 assert.ok(b.g.ai.enemies.some(e=>e.state==='search'));
 b.use('lab',b.s.lab,0,-36.4,1.4);b.p.pos.set(255,0,0);b.api.update(.1);
 assert.ok(!b.api.active&&!b.s.state.taken);assert.equal(b.rewards.length,0)
});

test('walker codes activate in place and base capture remains independent',()=>{
 const a=setup(null,'mast');a.enter();a.use('lab',a.s.lab,0,-36.4,1.4);
 assert.deepEqual(a.rewards,['mast']);assert.equal(a.api.active,false);assert.equal(a.s.captured,false);
 for(const enemy of a.g.ai.enemies){
  enemy.alive=false;enemy.yielded=true;a.g.bus.emit('enemy:surrender',{enemy})
 }
 a.use('console',a.s.console,-14,-36.4,2.5);assert.equal(a.s.captured,true);
 assert.ok(a.g.city.progression.claimed('base-capture:mast'));assert.equal(a.g.city.progression.claimed('war:mast'),false)
});

test('no replay or compact jobs, pre-roam is closed',()=>{
 const a=setup(null,'stairs','stairs');assert.equal(a.g.ai.enemies.length,0);
 assert.equal(a.api.locations[0].status,'Closed');assert.ok(!a.s.shown);
 const compact=installBases({world:{}}),b=setup();b.steal(1);
 const data=b.api.snapshot();compact.restore(data);assert.deepEqual(compact.snapshot(),data);
 b.g.story.roaming=false;b.api.update(.1);assert.equal(b.api.locations[0].status,'Closed');assert.ok(!b.s.shown)
});

test('site alarm requires a living eyewitness and help text survives extraction',()=>{
 const a=setup();a.steal(1);
 a.g.bus.emit('ai:sighting',{enemyId:a.s.officers[0]});
 a.api.update(2);assert.equal(a.reports.length,0);
 a.api.update(1.6);assert.equal(a.reports.length,1);
 assert.ok(a.api.restricted(a.s.id,a.s.at(0,40)));
 const b=setup();b.enter();b.use('lab',b.s.lab,0,-36.4,1.4);
 b.p.pos.copy(b.s.covert);b.api.update(.1);
 b.g.city.prototypes.hint=id=>'Control for '+id;
 assert.equal(b.api.locations[0].summary,'Thermal scope · Control for stairs')
});

test('both directions of each district patrol support a quiet pass theft from behind',()=>{
 for(const reverse of [false,true])for(const district of ['baths','stairs','liberty','rustaveli','vera','mast']){
  const a=setup(null,district);
  if(reverse)for(const id of a.s.officers)a.api.guards.man(id).enemy.yaw+=Math.PI;
  a.enter();
  assert.ok(a.s.state.cards.slice(1).every(Boolean),district);
  assert.equal(a.s.state.alarm,false);assert.deepEqual(a.reports,[])
 }
});

test('the guidance offers a stealth approach on foot but never promises one in combat or while driving',()=>{
 const {g,p,api}=setup();
 assert.match(api.target().label,/steal from behind/i);
 p.mode='drive';assert.match(api.target().label,/force gate/i);
 p.mode='walk';g.ai.alert='combat';assert.match(api.target().label,/force gate/i)
});
