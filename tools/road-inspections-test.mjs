import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installResistance} from '../src/city/resistance.js';
import {installRoadInspections} from '../src/city/road-inspections.js';

function fixture(){
 const bus=new Bus(),heard=[],events=[];
 const car={id:'taxi',i:3,speed:10,stop:0,dir:new Vector3(0,0,1),mesh:{position:new Vector3(-5,0,-6)}};
 const military={...car,i:1,id:'shuttle'};
 const guard={id:'post-parliament',alive:true,state:'post',streetPost:true,pos:new Vector3(-11,0,0)};
 const p={pos:new Vector3(-5,0,-12),eye(){return this.pos.clone().add(new Vector3(0,1.6,0))},mode:'walk',alive:true};
 const g={world:{uptown:{survey:true}},state:'playing',bus,mission:{id:'stairs'},story:{roaming:true},
  player:p,ai:{enemies:[guard]},ui:{toast(){}},camera:{getWorldDirection:v=>v.set(0,0,1)},physics:{lineOfSight:()=>true},
  city:{posts:{approaches:[{x:0,z:0,dx:0,dz:1,post:'parliament'}]},life:{traffic:[military,car]},territories:{status:()=>({state:'occupied'})},
   occupation:{wanted:false,inspection:{active:false}}}};
 bus.on('city:roadInspection',e=>events.push(e.stage));
 bus.on('city:papersHeard',e=>heard.push(e.district));
 const a=installRoadInspections(g);
 const run=n=>{for(let i=0;i<n;i++){
  car.stop=Math.max(0,car.stop-.125);a.update(.125);
  if(car.stop>0)car.speed=Math.max(0,car.speed-17*.125)
 }};
 return {a,g,car,military,guard,heard,events,run}
}
test('stopped civilian car supplies at most one lead, expires and retains a cooldown across restore',()=>{
 const {a,car,military,run,events,heard}=fixture();
 run(30);assert.equal(car.speed,0);assert.equal(military.stop,0);
 assert.equal(a.active.car,'taxi');assert.deepEqual(heard,['rustaveli']);
 run(80);assert.equal(a.active,null);assert.equal(car.stop,0);
 assert.deepEqual(heard,['rustaveli']);assert.deepEqual(events,['ordered','checking','cleared']);
 const save=a.snapshot();assert.ok(save.parliament>20);
 const fresh=fixture();fresh.a.restore(save);fresh.run(8);assert.equal(fresh.a.active,null)
});
test('interrupted orders never override unrelated brakes, and no soldier means no checkpoint',()=>{
 for(const cancel of [
  f=>f.guard.state='investigate',f=>f.guard.alive=false,f=>f.guard.held=true,f=>f.car.wreck=true,
  f=>f.g.city.occupation.wanted=true,f=>f.g.city.occupation.inspection.active=true,
  f=>f.g.city.territories.status=()=>({state:'liberated'}),
  f=>f.g.bus.emit('shot',{pos:new Vector3(0,1,2)}),f=>f.g.physics.lineOfSight=()=>false
 ]){
  const f=fixture();f.run(2);assert.ok(f.a.active);f.car.stop=4;
  cancel(f);f.run(4);assert.equal(f.a.active,null);assert.equal(f.car.stop,3.5);
  assert.deepEqual(f.events,['ordered','cancelled']);assert.deepEqual(f.heard,[])
 }
 const f=fixture();f.guard.state='patrol';f.run(8);assert.deepEqual(f.events,[])
});
test('a distant observer needs a sustained, clear binocular fix',()=>{
 const f=fixture(),p=f.g.player;
 p.pos.z=-82;f.run(20);assert.deepEqual(f.heard,[]);
 p.binoculars=true;f.g.camera.getWorldDirection=v=>v.set(1,0,0);f.run(10);
 assert.deepEqual(f.heard,[]);
 f.g.camera.getWorldDirection=v=>v.set(0,0,1);f.run(4);
 p.pos.z=-140;f.run(3);p.pos.z=-82;f.run(4);
 assert.deepEqual(f.heard,[]);f.run(4);
 assert.deepEqual(f.heard,['rustaveli'])
});
test('wrong direction, an empty site, a blocked observer, and story play yield no traffic stop',()=>{
 for(const change of [f=>f.car.dir.z=-1,f=>f.g.ai.enemies=[],f=>f.g.physics.lineOfSight=()=>false,
  f=>f.g.mission.id='baths',f=>f.g.story.roaming=false,f=>f.car.mesh.position.x=12,
  f=>f.g.city.territories.status=()=>({state:'liberated'})]){
  const f=fixture();change(f);f.run(40);assert.equal(f.car.stop,0);assert.deepEqual(f.events,[])
 }
});

test('a witnessed paper check actually supplies the local courier network',()=>{
 const {g,run}=fixture();
 const r=g.city.resistance=installResistance(g);
 assert.equal(r.report('rustaveli').intel,0);
 run(25);assert.equal(r.report('rustaveli').intel,1);
 run(116);assert.equal(r.report('rustaveli').intel,1)
});
test('a contested district processes cars sooner and a guard returning to patrol releases a driver',()=>{
 const {g,run,guard,a,events}=fixture();
 g.city.territories.status=()=>({state:'contested'});
 run(67);assert.equal(a.active,null);assert.equal(events.at(-1),'cleared');
 assert.ok(a.snapshot().parliament>70);
 a.restore(null);g.city.life.traffic[1].speed=9;run(4);assert.ok(a.active);
 guard.state='patrol';run(1);assert.equal(a.active,null)
});
