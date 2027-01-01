import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {createInteract} from '../src/player/interact.js';
import {ledger} from '../src/city/progression.js';
import {installShelter} from '../src/city/station-shelter.js';

function setup(saved){
 const at=(x,z,h=0)=>new THREE.Vector3(x,15.5+h,z);
 const station={id:'station',x:0,y:15.5,z:0,at,inside:(x,z)=>Math.abs(x)<13&&Math.abs(z)<20};
 const bus=new Bus(),posts=[],reports=[],marks=[];
 const city={progression:ledger(),caches:{markSupply:d=>(marks.push(d),d)}};
 const p={pos:at(14,14),grounded:true,mode:'walk',alive:true,yaw:0,pitch:0};
 let down=false;
 const g={THREE,bus,physics:{lineOfSight:()=>true},world:{uptown:{survey:true,subsurface:{station}},markers:{}},
  scene:new THREE.Scene(),mission:{id:'stairs'},story:{roaming:true},player:p,weapons:{holstered:true},
  input:{pressed:()=>false,down:()=>down},city,state:'playing',
  ai:{enemies:posts,alert:'calm',
   debug:{t:1,search:{center:at(0,0),done:[]},paths:{cancel(){}},enter(e,state){e.state=state},bark(){}},
   placePost(m){
    const e={...m,actor:{},alive:true,state:'post',awareness:0,health:100,maxHealth:100,stim:at(0,0)};
    posts.push(e);return e
   }}};
 bus.on('city:fortAlarm',e=>reports.push(e));
 const interact=createInteract(g,p,{},{}),r=city.stationShelter=installShelter(g);
 r.restore(saved);interact.reset();bus.emit('reset');r.update(.05);
 function aim(key,h=0){
  const [x,z,yaw]={desk:[-9.25,-13.3,Math.PI],ledger:[-11.25,3,Math.PI/2],radio:[-9,18.5,Math.PI]}[key];
  p.pos.copy(at(x,z,h));p.yaw=yaw;
  interact.update(.13);return interact.current
 }
 function use(key,duration){
  const cur=aim(key);
  assert.equal(cur?.id,'departure-'+key);assert.equal(cur.deny,null);
  down=true;interact.update(duration??cur.hold+.01);down=false;interact.update(.12)
 }
 return {g,city,at,bus,r,posts,reports,marks,aim,use}
}
test('No interaction through the roof, vehicle or overlapping story; interruption leaves sheet',()=>{
 const {r,at,g,posts,aim,use,city}=setup();
 assert.equal(posts.filter(e=>e.stationGuard==='station').length,3);
 assert.ok(r.restricted('station',at(0,0)));assert.ok(!r.restricted('station',at(0,0,8)));
 assert.equal(aim('desk',8),null);assert.equal(r.target(),null);
 assert.match(aim('radio').deny,/blue copy/);assert.match(aim('ledger').deny,/blue copy/);
 g.vehicles={mine:true};assert.equal(aim('desk'),null);delete g.vehicles;
 city.chapters={running:true};assert.equal(aim('desk'),null);delete city.chapters;
 use('desk',.8);aim('radio');assert.equal(r.snapshot().copied,false);assert.ok(g.scene.children[0].visible);
 use('desk');assert.equal(r.snapshot().copied,true);assert.ok(!g.scene.children[0].visible)
});
test('Closed register survives reload, never forgives open carry or resets combat',()=>{
 const x=setup();x.use('desk');
 const {r,bus,posts,reports,use,aim,city,g,at}=setup(x.r.snapshot());
 posts[0].state='combat';
 bus.emit('ai:sighting',{enemyId:posts[0].id});assert.match(aim('ledger').deny,/patrol/);r.update(4);
 assert.equal(reports.length,1);assert.equal(posts[0].state,'combat');
 posts[0].state='post';use('ledger');
 assert.equal(city.progression.xp,140);assert.equal(aim('radio'),null);
 const y=setup(r.snapshot());assert.equal(y.aim('desk'),null);assert.equal(y.aim('radio'),null);
 assert.equal(y.r.restricted('station',at(0,0)),false);
 g.weapons.holstered=false;assert.equal(r.restricted('station',at(0,0)),true)
});
test('Decoy moves eligible infantry, keeps checks, marks once, no help without a witness',()=>{
 const {bus,posts,reports,use,aim,r,marks,at,g}=setup();
 posts[0].state='combat';posts[1].health=36;
 use('desk');use('radio');
 assert.deepEqual(posts.map(e=>e.state),['combat','search','search']);
 assert.deepEqual(g.ai.debug.search.center,at(10,-14));
 assert.deepEqual(marks,['liberty','rustaveli']);assert.equal(aim('ledger'),null);
 assert.ok(r.restricted('station',at(0,0)));
 r.update(4);assert.equal(reports.length,0);
 bus.emit('ai:sighting',{enemyId:posts[1].id});r.update(4);assert.equal(reports.length,1);
 const y=setup(r.snapshot());assert.equal(y.posts[1].health,36);assert.equal(y.aim('radio'),null);assert.deepEqual(y.marks,[])
});
test('Compact campaign keeps choice and casualties without spawning posts',()=>{
 const x=setup();x.posts[1].alive=false;x.posts[1].state='dead';x.use('desk');x.use('ledger');
 x.g.world.uptown.survey=false;const archive=installShelter(x.g);archive.restore(x.r.snapshot());
 assert.deepEqual(archive.locations,[]);const y=setup(archive.snapshot());
 assert.equal(y.posts.length,2);assert.equal(y.r.snapshot().choice,'closure')
});

test('Real station guards respect holstered papers at this level, never under pursuit',async()=>{
 const {create}=await import('../src/ai/index.js'),{look}=await import('../src/ai/perception.js');
 const {g,city,at}=setup();
 g.bus=new Bus();g.stats={};g.world.MAP={city:true};
 g.actors={spawn:()=>({root:new THREE.Group(),play(){},dispose(){}})};
 g.difficulty={enemyHealth:1,detection:1,presence:1};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=()=>true;A.t=12;
 const r=city.stationShelter=installShelter(g);r.update(.05);
 assert.equal(ai.enemies.length,3);assert.ok(ai.enemies.every(e=>e.streetPost&&e.stationGuard==='station'));
 Object.assign(A.P,{active:true,lit:-1,vis:1,hidden:false,carry:false,noise:0});
 function see(h=0){
  const e=ai.enemies.find(e=>e.id==='departure-intake');
  A.P.pos.copy(at(-5.5,10,h));A.P.eye.copy(at(-5.5,10,h+1.6));A.P.chest.copy(at(-5.5,10,h+1.1));
  look(A,e,.1);return e.rate>0
 }
 assert.equal(see(4),false);assert.equal(see(),true);
 ai.enemies.length=0;r.restore({choice:'closure'});r.update(.05);
 assert.equal(see(),false);g.weapons.holstered=false;assert.equal(see(),true);
 g.weapons.holstered=true;city.occupation={wanted:true};assert.equal(see(),true)
});

test('Shelter reports only add heat after a surviving witness finishes calling',async()=>{
 const {installOccupation}=await import('../src/city/occupation.js');
 const {g,city,at,bus,posts,r}=setup();
 const desk=city.occupation=installOccupation(g);
 bus.emit('ai:sighting',{enemyId:posts[1].id,target:at(-11,-9.96).toArray()});
 r.update(3.45);assert.equal(desk.heat,0);
 r.update(.1);assert.ok(desk.wanted)
});

test('The actual station has crouched interaction lines to the three authored props',async()=>{
 const {Physics}=await import('../src/core/physics.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 const {buildStation}=await import('../src/city/subsurface-station.js');
 const c=new Colliders(),s=buildStation(new Batch(),c),ph=new Physics();
 ph.build(c.build());
 const {g,aim,use}=setup();
 g.physics.lineOfSight=(a,b)=>ph.lineOfSight(s.at(a.x,a.z,a.y-s.y),s.at(b.x,b.z,b.y-s.y));
 g.player.crouched=true;use('desk');
 assert.equal(aim('radio')?.id,'departure-radio');use('ledger')
});
