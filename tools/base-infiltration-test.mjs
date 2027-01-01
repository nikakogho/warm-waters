import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildBaseYards} from '../src/city/base-yard.js';
import {buildStation} from '../src/city/base-infiltration.js';
import {installBases} from '../src/city/bases.js';
import {createInteract} from '../src/player/interact.js';

function setup(id,saved){
 const at=(x,z,y=0)=>new THREE.Vector3(x,y,z);
 const s={id,district:id,x:0,y:0,z:0,yaw:0,sign:['stairs','rustaveli','mast'].includes(id)?-1:1,
  at,local:(x,z)=>[x,z],inside:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=56};
 const C=new Colliders(),uptown={survey:true,bases:[s]},physics=new Physics();
 buildBaseYards(new Batch(),C,uptown);physics.build(C.build());
 const art=new Batch();buildStation(art,s);assert.ok(art.tris()>50&&art.tris()<=200);
 const reports=[],enemies=[],cloud=[],bus=new Bus();
 bus.on('city:fortAlarm',e=>reports.push(e));
 const city={steam:{annex:v=>cloud.push(v)}};
 const p={mode:'walk',pos:at(0,68),alive:true,grounded:true,pitch:0,yaw:0,eye:()=>p.pos.clone().setY(1.6)};
 let down=false;
 const g={THREE,physics,city,bus,player:p,state:'playing',story:{roaming:true},mission:{id:'stairs'},
  weapons:{holstered:true},input:{down:()=>down,pressed:()=>false},settings:{},
  ai:{debug:{search:{center:at(0,0),done:[]},enter(e,state){e.state=state},paths:{cancel(){},snap:q=>q.clone()},bark(){}},
   alert:'calm',enemies,placePost(m){
    const e={...m,state:'post',stim:at(0,0),actor:{},awareness:0,home:m.pos.clone(),eye:m.pos.clone().setY(1.64),alive:true,health:100,maxHealth:100};
    enemies.push(e);return e
   }},
  world:{markers:{},materials:{opaque:new THREE.MeshBasicMaterial()},uptown},
  scene:new THREE.Scene(),nav:{path:()=>[]}
 };
 const interact=createInteract(g,p,{},{}),api=city.bases=installBases(g);
 api.restore(saved);interact.reset();bus.emit('reset');api.update(.05);
 function aim(){
  p.pos.copy(at(-47,-34.8));interact.update(.12);return interact.current
 }
 function use(){
  const cur=aim();
  assert.equal(cur?.id,'base-'+id+'-station');assert.equal(cur.deny,null);
  down=true;interact.update(cur.hold-.03);assert.ok(interact.current);
  interact.update(.04);down=false;interact.update(.1);
  assert.equal(p.lastInteract.id,cur.id);assert.ok(!s.state.cards.some(Boolean)&&!s.state.taken&&!s.state.captured)
 }
 return {g,p,s,api,cloud,enemies,bus,reports,aim,use}
}

test('The shunt interrupts a call for 45 seconds only',()=>{
 const {api,bus,enemies,reports,use,aim}=setup('baths');
 const witness=()=>bus.emit('ai:sighting',{enemyId:enemies[0].id});
 witness();api.update(2);use();api.update(1.6);assert.equal(reports.length,0);
 assert.match(aim().deny,/Calls diverted/);api.update(44);
 witness();api.update(4);assert.equal(reports.length,1)
});
test('Steam vents at the actual middle gate and cannot be spammed',()=>{
 const {s,p,api,cloud,aim,use}=setup('stairs');
 p.grounded=false;assert.equal(aim(),null);p.grounded=true;use();
 assert.deepEqual(cloud,[s.at(0,27)]);assert.ok(!s.state.open.some(Boolean));
 assert.match(aim().deny,/resetting/);api.update(91);assert.equal(aim().deny,null)
});
test('Loading dock releases only outer locks and brings guards to the gate',()=>{
 const {api,s,enemies,use,reports}=setup('liberty');
 use();assert.deepEqual(s.state.open,[false,true,false,false]);
 assert.equal(enemies.filter(e=>e.state==='search').length,2);assert.equal(reports.length,0);
 assert.equal(setup('liberty',api.snapshot()).aim(),null)
});
test('Live emergency pages redirect distinct patrols. The alert system can override them',()=>{
 for(const id of ['rustaveli','vera']){
  const {api,g,s,use,enemies,aim}=setup(id);
  g.ai.alert='combat';assert.match(aim().deny,/search/);
  g.ai.alert='calm';use();
  const sent=()=>enemies.filter(e=>!e.baseMount&&e.duty).map(e=>e.id);
  assert.deepEqual(sent(),id==='vera'?[s.officers[2]]:['base-rustaveli-fence','base-rustaveli-cross']);
  g.ai.alert='combat';api.update(.1);assert.deepEqual(sent(),[])
 }
});
test('Hangar overload has a real fuse, raises local suspicion only and cannot undo capture',()=>{
 const {api,s,use,reports}=setup('mast');
 use();api.update(11.9);assert.equal(s.state.open[3],false);
 api.update(.2);assert.equal(s.state.open[3],true);assert.equal(s.state.open[2],false);
 assert.ok(s.suspect>0);assert.equal(reports.length,0);
 const saved=api.snapshot();saved.sites.mast.captured=true;
 assert.equal(setup('mast',saved).aim(),null)
});

test('Prototype exits only on foot beyond the wall on the clear surface landing',()=>{
 const {p,s,api,g}=setup('vera');
 const rewards=[];g.city.prototypes={unlock:id=>rewards.push(id),jammed:()=>false};
 s.tunnel={entrance:s.at(-29,56.22),exit:s.at(-47,-26.6)};
 s.state.taken=true;
 assert.ok(!p.carrying);
 for(const [z,y] of [[55.4,0],[56.22,-4.4],[56.22,-.61]]){
  p.pos.copy(s.at(-29,z,y));api.update(.1);assert.equal(s.state.extracted,false)
 }
 p.pos.copy(s.tunnel.entrance);p.mode='climb';api.update(.1);assert.equal(s.state.extracted,false);
 p.mode='walk';g.physics.lineOfSight=()=>false;api.update(.1);assert.equal(s.state.extracted,false);
 g.physics.lineOfSight=()=>true;api.update(.1);api.update(.1);
 assert.deepEqual(rewards,['vera'])
});
