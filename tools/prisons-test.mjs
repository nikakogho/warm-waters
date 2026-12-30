import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildWing} from '../src/city/prison-hall.js';
import {yard} from '../src/city/prison-yard.js';
import {installPrisons} from '../src/city/prisons.js';
import {createInteract} from '../src/player/interact.js';
import {transferLayout} from '../src/city/transfer.js';
import {ledger} from '../src/city/progression.js';

function fixture(data,replayId){
 const at=(x,z,y=0)=>new THREE.Vector3(x,y,z);
 const site={id:'vera',district:'vera',x:0,y:0,z:0,yaw:0,at,local:(x,z)=>[x,z],showYardKeys:q=>site.keysShown=q,inside:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=32};
 const b=new Batch(),C=new Colliders();
 b.at(0,0,0,0,()=>{yard(b,C,site);buildWing(b,C,site)});
 const physics=new Physics();physics.build(C.build());
 const reports=[],drawn=[],intel=[],enemies=[],bus=new Bus();
 bus.on('city:fortAlarm',e=>reports.push(e));
 const city={progression:ledger(),war:{list:()=>[{id:'radio',label:'Radio'}],known:()=>false,know:id=>intel.push(id)}};
 const player={mode:'walk',pos:at(0,40),alive:true,pitch:0,yaw:0};
 let down=false;
 const g={THREE,physics,city,bus,player,replayId,state:"playing",story:{roaming:true},mission:{id:'stairs'},
  input:{down:()=>down,pressed:()=>false},settings:{},
  ai:{alert:'calm',enemies,placePost(m){
   const e={...m,home:m.pos.clone(),eye:m.pos.clone(),alive:true,health:100,maxHealth:100};
   enemies.push(e);return e
  },challengePost:(id,q)=>drawn.push([id,q.clone()])},
  world:{markers:{},materials:{opaque:new THREE.MeshBasicMaterial()},uptown:{survey:true,prisons:[site]}},
  scene:new THREE.Scene(),actors:{spawn:()=>({root:new THREE.Group(),play(){},setWeaponVisible(){},setMove(){},dispose(){}})},
  nav:{path:()=>[]}
 };
 const interact=createInteract(g,player,{},{}),api=city.prisons=installPrisons(g);
 api.restore(data);interact.reset();bus.emit('reset');api.update(.05);
 function use(key,x,z,expected){
  player.pos.copy(at(x,z));const q=site[key];
  player.yaw=Math.atan2(x-q.x,z-q.z);
  interact.update(.1);const cur=interact.current;
  if(!expected)return assert.equal(cur,null);
  assert.equal(cur?.id,'vera-'+key);assert.equal(cur.hold,expected);
  down=true;interact.update(expected-.01);assert.ok(interact.current);
  interact.update(.02);down=false;interact.update(.1);
  assert.equal(player.lastInteract.id,cur.id)
 }
 return {g,site,api,use,reports,drawn,intel,player,state:()=>api.snapshot().sites.vera}
}

test('quiet yard keys, interrupted report, real lock and escort through two reloads',()=>{
 const a=fixture();
 a.use('keys',-9,22.25,.7);
 a.g.bus.emit('ai:sighting',{enemyId:'prison-vera-gate'});
 a.use('fuse',-20.15,4,1.3);a.api.update(4);
 assert.equal(a.reports.length,0);
 const b=fixture(JSON.parse(JSON.stringify(a.api.snapshot())));
 assert.ok(b.state().fuse&&b.state().keys);
 b.use('lock',-13,-14.5,1.3);assert.ok(b.api.active);assert.equal(b.drawn.length,0);
 const c=fixture(b.api.snapshot());
 assert.ok(c.api.active);assert.equal(c.state().people.rows[0].state,'following');
 c.player.pos.copy(c.site.covert);c.site.people.escort.pos.copy(c.site.covert);
 c.api.update(.1);
 assert.ok(c.state().done&&c.state().clean&&!c.api.active);assert.deepEqual(c.intel,['radio']);
 c.g.bus.emit('city:prisonEscape',{site:'vera',index:0,escort:true});
 assert.equal(c.g.city.progression.xp,400);assert.equal(c.g.city.progression.rep,2);
 assert.deepEqual(c.intel,['radio'])
});
test('riot frees only other cells, holds and resumes, loud entry and alarm persist',()=>{
 const a=fixture();
 a.use('bell',8,11.3,.9);
 assert.equal(a.state().people.rows.filter(q=>q?.state==='running').length,11);
 assert.equal(a.state().people.rows[0],null);assert.equal(a.drawn.length,1);
 assert.equal(a.reports.length,0);
 a.g.bus.emit('ai:sighting',{enemyId:'prison-vera-gate'});a.api.update(3.6);
 assert.equal(a.reports.length,1);
 a.use('lock',-13,-14.5,2.5);assert.equal(a.drawn.length,2);
 a.player.pos.x=160;a.api.update(.1);
 assert.ok(!a.api.active&&a.site.people.escort.held);
 const b=fixture(a.api.snapshot());assert.equal(b.api.locations[0].status,'Waiting');
 b.g.city.deadLetter={active:true};assert.equal(b.site.people.resume(),false);
 b.g.city.deadLetter.active=false;assert.ok(b.site.people.resume());
 assert.ok(b.state().alarm&&b.state().riot&&b.state().forced);
 b.player.pos.copy(b.site.exit);b.site.people.escort.pos.copy(b.site.exit);b.api.update(.1);
 assert.equal(b.g.city.progression.xp,300);assert.deepEqual(b.intel,[])
});
test('inactive story, replay, conflicting job and compact archive',()=>{
 const a=fixture();
 a.g.story.roaming=false;a.api.update(.1);
 a.use('bell',8,11.3,0);assert.equal(a.api.locations[0].status,'Closed');assert.equal(a.site.keysShown,false);
 a.g.story.roaming=true;a.g.city.smuggling={phase:'loaded'};a.api.update(.1);
 a.use('bell',8,11.3,0);
 const r=fixture(null,'stairs');assert.equal(r.g.ai.enemies.length,0);assert.ok(r.g.scene.children.length>=1);
 assert.match(r.api.locations[0].summary,/mission replay/);assert.equal(r.site.keysShown,false);
 const compact=installPrisons({world:{}}),snap=a.api.snapshot();
 compact.restore(snap);assert.deepEqual(compact.snapshot(),snap)
});

test('a raid can open the cells under fire. A fallen guard voids clean intel, a surrender does not',()=>{
 for(const fatal of [true,false]){
  const a=fixture();
  a.g.story.roaming=false;a.api.update(.1);
  a.g.story.roaming=true;a.g.ai.alert='combat';a.player.pos.copy(a.site.lock);a.api.update(.1);
  for(const enemy of a.g.ai.enemies){
   enemy.alive=!fatal;enemy.yielded=!fatal;enemy.state=fatal?'dead':'yielded';
   a.g.bus.emit(fatal?'enemy:killed':'enemy:surrender',{enemy})
  }
  a.use('lock',-13,-14.5,1.3);
  assert.equal(a.drawn.length,0);
  const b=fixture(a.api.snapshot());
  b.player.pos.copy(b.site.covert);b.site.people.escort.pos.copy(b.site.covert);b.api.update(.1);
  assert.equal(b.state().clean,!fatal);
  assert.equal(b.g.city.progression.xp,fatal?300:400)
 }
});

test('before The Stairs and in replay both entrances close, early arrivals can get out',()=>{
 const open=(a,x)=>a.g.physics.lineOfSight(a.site.at(x,29,1),a.site.at(x,31,1));
 for(const x of [0,-23]){
  const a=fixture(),notices=[];
  a.g.ui={toast:text=>notices.push(text)};
  assert.ok(open(a,x));
  a.player.pos.copy(a.site.at(x,12));a.g.story.roaming=false;a.api.update(.1);
  assert.ok(open(a,x),'player inside must be able to leave');
  a.player.pos.copy(a.site.at(x,42));a.api.update(.5);
  assert.equal(open(a,x),false);
  a.player.pos.copy(a.site.at(x,33));a.api.update(.1);a.api.update(.1);
  assert.equal(notices.length,1);assert.match(notices[0],/The Stairs/);
  a.g.story.roaming=true;a.api.update(.1);assert.ok(open(a,x));
  assert.equal(a.site.keysShown,true);
  assert.equal(open(fixture(null,'stairs'),x),false)
 }
});

test('a waiting escort survives a compact round trip and can resume only after other jobs end',()=>{
 const a=fixture();
 a.use('keys',-9,22.25,.7);a.use('lock',-13,-14.5,1.3);
 assert.ok(a.site.people.hold());assert.equal(a.api.active,false);
 const safe=JSON.parse(JSON.stringify(a.api.snapshot())),here=a.site.people.escort.pos.clone();
 const compact=transferLayout({survey:true,prisons:safe,checkpoint:{player:{},extra:{world:{}}}});
 const archive=installPrisons({world:{}});
 archive.restore(compact.prisons);
 const full=transferLayout({...compact,prisons:archive.snapshot()});
 const b=fixture(full.prisons);
 assert.ok(full.survey&&b.site.people.escort.held);
 assert.deepEqual(b.site.people.escort.pos,here);
 const conflicts={chapters:{running:true},activities:{summary:()=>({id:'other'})},
  extraction:{active:true},smuggling:{phase:'across'},fatherRide:{active:true},deadLetter:{active:true},
  occupation:{inspection:{active:true}},funicular:{active:true},boxing:{active:true}};
 for(const [key,v] of Object.entries(conflicts)){
  b.g.city[key]=v;b.api.update(.05);
  assert.equal(b.site.people.resume(),false,key);
  delete b.g.city[key]
 }
 b.api.update(.05);assert.ok(b.site.people.resume()&&b.api.active);
 b.player.alive=false;b.player.pos.copy(b.site.exit);b.site.people.escort.pos.copy(b.site.exit);
 b.api.update(.1);assert.equal(b.g.city.progression.xp,0);
 const reloaded=fixture(safe);
 assert.ok(reloaded.site.people.escort.held);
 assert.deepEqual(reloaded.site.people.escort.pos,here)
});
