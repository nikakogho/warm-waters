import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installOccupation} from '../src/city/occupation.js';
import {installRoadInspections} from '../src/city/road-inspections.js';
import {installResistance} from '../src/city/resistance.js';

function fixture(survey=true){
 const bus=new Bus(),keys=new Set(),events=[],rescued=[],notes=[];
 const guard={id:'post-parliament',alive:true,state:'post',streetPost:true,pos:new Vector3(-11,0,0)};
 const player={alive:true,pos:new Vector3(-5,0,-24),eye(){return this.pos.clone().setY(1.65)},mode:'drive'};
 const truck={id:'east-transport',body:{pos:player.pos,speed:3,vel:new Vector3(0,0,3)}};
 const g={bus,player,state:'playing',mission:{id:'stairs'},story:{roaming:true},ai:{enemies:[guard],alert:'calm'},
  input:{down:k=>keys.has(k)},weapons:{hidden:true,holstered:false},vehicles:{mine:truck},physics:{lineOfSight:()=>true},
  world:{uptown:{survey},groundAt:()=>0},ui:{toast:t=>notes.push(t)},
  city:{posts:{approaches:[{x:0,z:0,dx:0,dz:1,post:'parliament'}]},life:{traffic:[]},
    territories:{status:()=>({state:'occupied'}),liberated:()=>false}}};
 bus.onError=e=>{throw Error(e)};
 bus.on('city:inspection',e=>events.push(e.stage));
 bus.on('city:parcelRescued',e=>rescued.push(e.reason));
 const desk=g.city.occupation=installOccupation(g);
 const step=(n=1)=>{for(let i=0;i<n;i++)desk.update(.2)};
 const finish=ghost=>bus.emit('city:guestbook',{ghost});
 return {g,truck,step,finish,desk,keys,notes,events,rescued}
}
test('only a clean register grants one manifest, including on legacy saves after guestbook restore',()=>{
 const f=fixture();
 f.finish(false);assert.equal(f.desk.papers.available(),false);
 const compact=fixture(false);compact.finish(true);assert.equal(compact.desk.papers.available(),false);
 f.desk.restore({});f.g.city.guestbook={done:true,ghost:true};
 assert.equal(f.desk.papers.available(),true);
 const save=f.desk.snapshot();compact.desk.restore(save);
 assert.equal(compact.desk.papers.available(),false);
 f.desk.restore(compact.desk.snapshot());assert.equal(f.desk.papers.available(),true)
});
test('a slow roll spends one manifest for this vehicle and post only, with no refill on reload',()=>{
 const {g,desk,step,finish,keys,events}=fixture();
 finish(true);step();assert.match(desk.inspection.message,/forged manifest/);
 keys.add('order');step();assert.equal(desk.inspection.active,true);
 step();assert.deepEqual(events,['ordered','cleared']);
 const save=desk.snapshot();
 assert.deepEqual(save.passes,[['parliament:east-transport',120]]);
 desk.restore(save);g.city.guestbook={done:true,ghost:true};finish(true);
 assert.equal(desk.papers.available(),false);
 step(6);assert.equal(events.length,2);
 g.city.posts.approaches[0].post='park';g.ai.enemies[0].id='post-park';
 step();assert.equal(desk.inspection.active,true);assert.equal(desk.wanted,false)
});
test('heat, combat, aiming, leaning out and speeding cannot use the sheet',()=>{
 for(const change of [
  f=>f.g.bus.emit('alarm:triggered',{pos:f.g.player.pos}),
  f=>f.g.ai.alert='combat',f=>f.g.city.life.alerted=true,f=>f.g.weapons.hidden=false,
  f=>f.g.vehicles.driver={post:true},f=>f.keys.add('aim'),f=>f.keys.add('fire'),f=>f.truck.body.speed=6
 ]){
  const f=fixture();f.finish(true);f.step();change(f);f.keys.add('order');f.step(4);
  assert.equal(f.desk.papers.available(),true);assert.ok(!f.events.includes('cleared'))
 }
});
test('ordinary compliance costs nothing and running a check still reports the plate',()=>{
 const f=fixture();f.finish(true);f.step();f.keys.add('order');
 f.g.player.pos.z=-12;f.truck.body.speed=0;f.step(16);
 assert.equal(f.events.at(-1),'cleared');assert.equal(f.desk.papers.available(),true);
 const r=fixture();r.finish(true);r.step();r.truck.body.speed=15;r.g.player.pos.z=10;r.keys.add('order');r.step(10);
 assert.equal(r.desk.snapshot().tracked,'east-transport');assert.equal(r.desk.wanted,true);
 assert.equal(r.desk.papers.available(),true)
});
function parcel(){
 const f=fixture(),{g,finish}=f;finish(true);
 g.vehicles.mine=null;g.player.mode='walk';g.player.pos.set(-8,0,-2);
 g.weapons.holstered=true;
 const car={id:'taxi',i:3,speed:10,stop:0,health:130,dir:new Vector3(0,0,1),mesh:{position:new Vector3(-5,0,-6)}};
 g.city.life.traffic.push(car);
 const r=g.city.resistance=installResistance(g),s=r.snapshot();s.blocks.rustaveli.intel=1;r.restore(s);
 const a=installRoadInspections(g),run=n=>{for(let i=0;i<n;i++)a.update(.125)};
 run(1);car.speed=0;run(16);
 assert.ok(a.active?.parcel);return {...f,run,a,car,r}
}
test('an overheard courier can use the same paper, delivery still requires a successful getaway',()=>{
 for(const wreck of [false,true]){
  const f=parcel();f.keys.add('order');f.run(4);
  assert.equal(f.desk.papers.available(),false);assert.equal(f.a.active,null);
  assert.equal(f.r.report('rustaveli').tools,0);
  f.car.mesh.position.z+=12;f.car.speed=4;f.car.wreck=wreck;f.run(8);
  assert.deepEqual(f.rescued,wreck?[]:['manifest']);
  assert.equal(f.r.report('rustaveli').tools,wreck?0:1)
 }
});
test('no courier intervention remotely, while questioning, visibly armed, or in combat',()=>{
 for(const change of [
  g=>g.player.pos.z=-50,g=>g.weapons.holstered=false,g=>g.player.binoculars=true,g=>g.ai.alert='combat',
  g=>g.ai.enemies.push({yielded:true,tied:true,pos:g.player.pos.clone()})
 ]){
  const f=parcel();change(f.g);f.keys.add('order');f.run(6);
  assert.equal(f.desk.papers.available(),true);assert.ok(f.a.active)
 }
});
test('no auto-spend on entry with Y held, no erasure of a known plate',()=>{
 const {desk,truck,keys,step,finish}=fixture();
 truck.id='square-taxi';desk.restore({tracked:truck.id,plateTime:100});
 finish(true);keys.add('order');step(6);assert.equal(desk.papers.available(),true);
 keys.delete('order');step();keys.add('order');step(3);
 assert.equal(desk.snapshot().tracked,'square-taxi');
 assert.equal(desk.snapshot().manifest,'spent');
 assert.deepEqual(desk.snapshot().passes.map(([id])=>id),['parliament:square-taxi'])
});

test('a captured carrier can pass on a forged sheet but only at the issuing post',()=>{
 const {g,desk,step,finish,keys,events}=fixture();
 const id=g.vehicles.mine.id='seized-boulevard-apc';
 finish(true);keys.add('order');step(6);
 assert.match(desk.inspection.message,/Release Y/);
 assert.ok(desk.papers.available());
 keys.delete('order');step();assert.match(desk.inspection.message,/hold Y/);
 keys.add('order');step();step();
 assert.deepEqual(events,['ordered','cleared']);
 assert.ok(desk.inspection.hasPass('parliament',id));
 assert.ok(!desk.inspection.hasPass('park',id)&&!desk.papers.available())
});
