import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installOccupation} from '../src/city/occupation.js';
import {showroomWatch} from '../src/city/showroom-watch.js';

function fixture(s={},free=false){
 const at=(x,z)=>new Vector3(x,36,-1000+z);
 const site={at,watch:at(3,-24),check:at(-9,-27),fleet:at(0,-27),alcove:at(-11,-30),alarm:at(-2,-18)};
 const fleet={id:'showroom-fleet',body:{pos:site.fleet.clone()}};
 const calls=[],posts=[],g={
  bus:new Bus(),state:'playing',story:{roaming:true},mission:{id:'stairs'},world:{uptown:{survey:true}},
  city:{territories:{status:()=>({state:free?'liberated':'occupied'})}},
  player:{alive:true,pos:at(0,-18)},vehicles:{mine:null},
  physics:{lineOfSight:(a,b)=>{
   const t=(-7.65-a.x)/(b.x-a.x),z=a.z+t*(b.z-a.z)+1000;
   return !(t>0&&t<1&&z>=-30&&z<=-24.4)
  }},
  ai:{enemies:posts,
   placePost(m){
    const e={...m,alive:true,health:100,streetPost:true,state:'post',pos:m.pos.clone(),
     eye:m.pos.clone().setY(37.6),home:m.pos.clone(),goal:m.pos.clone()};
    posts.push(e);return e
   },
   witnessVehicle:id=>calls.push(id),challengePost:id=>calls.push('challenge')
  }
 };
 g.bus.onError=e=>{throw e};
 g.city.occupation=installOccupation(g);
 g.bus.on('city:fortAlarm',()=>calls.push('alarm'));
 const w=showroomWatch(g,site,s,{fleet});
 const enter=()=>{s.stolen=true;g.vehicles.mine=fleet;g.bus.emit('city:showroomTheft',{car:fleet})};
 // Complete each requested nav leg deterministically. Native probe owns pathing.
 const walk=()=>{
  const e=w.guard;
  e.duty({paths:{request(e,a,b,done){done([b.clone()])}}},e);
  e.pos.copy(e.goal);e.eye.copy(e.pos);e.eye.y+=1.6;e.path=null;
  w.update(.1);return e.pos.x
 };
 w.update(.1);
 return {w,g,s,site,enter,walk,calls,desk:g.city.occupation}
}
test('inspection walks around divider, times out, returns and repeats without forcing a sale',()=>{
 const {w,s,site,walk,desk,enter}=fixture();
 s.handover=true;w.update(.1);
 assert.equal(w.inspecting,true);assert.ok(!s.service);
 assert.deepEqual([walk(),walk()],[3,-9]);assert.ok(!w.ready&&!s.service);
 walk();assert.ok(w.inspecting&&!w.ready&&!s.service);
 s.delivered=true;w.update(.1);assert.ok(w.ready&&s.service);
 w.update(31);assert.ok(!w.ready&&!w.inspecting);
 walk();walk();walk();assert.deepEqual(w.guard.pos,site.watch);
 s.repeat=1;w.update(.1);walk();walk();walk();assert.ok(w.ready);
 enter();w.update(.2);assert.equal(desk.heat,0);assert.ok(!s.alarm);
 s.escaped=true;w.update(.1);assert.ok(!w.inspecting);
});
test('arrival alone cannot open the exit while the fleet remains visible',()=>{
 const {w,g,s,walk}=fixture({handover:true,delivered:true});
 g.physics.lineOfSight=()=>true;
 walk();walk();walk();w.update(40);
 assert.ok(!w.ready&&!s.service)
});
test('witnessed theft identifies the plate exactly once, including on a delayed sighting',()=>{
 for(const delayed of [false,true]){
  const {w,g,s,calls,desk,enter}=fixture();
  if(delayed)g.physics.lineOfSight=()=>false;
  enter();
  if(delayed){assert.equal(desk.heat,0);g.physics.lineOfSight=()=>true}
  w.update(.2);w.update(.2);
  assert.equal(s.alarm,true);assert.deepEqual(calls,[w.guard.id]);
  assert.equal(desk.trackedPlate,'showroom-fleet');
  assert.equal(desk.heat,2)
 }
});
test('emergency switch during inspection reports the location once without identifying a plate',()=>{
 const {w,s,calls,desk}=fixture({handover:true});
 s.alarm=true;w.update(.1);w.update(.1);
 assert.ok(!w.inspecting);assert.equal(desk.trackedPlate,'');assert.equal(desk.heat,3);
 assert.deepEqual(calls,['alarm','challenge']);
 const resumed=fixture(structuredClone(s));assert.deepEqual(resumed.calls,[])
});
test('no new watchman after death or district liberation',()=>{
 const {w,s}=fixture();
 w.guard.alive=false;w.update(.1);
 for(const row of [fixture({...structuredClone(s),handover:true}),fixture({handover:true},true)]){
  assert.ok(!row.w.guard&&!row.w.ready&&!row.s.service);
  row.s.delivered=true;row.w.update(.1);assert.ok(row.w.ready&&row.s.service)
 }
});

test('no guard streaming in a chapter or outside free roam',()=>{
 const {w,g}=fixture();
 g.ai.enemies.length=0;w.restore();
 g.story.roaming=false;w.update(1);assert.ok(!w.guard);
 g.story.roaming=true;g.city.chapters={running:true};w.update(1);assert.ok(!w.guard);
 g.city.chapters.running=false;w.update(.1);assert.ok(w.guard)
});
test('save in transit keeps the next leg and remaining check time',()=>{
 const {s,w,walk}=fixture({handover:true,delivered:true});
 walk();w.snapshot();
 const resumed=fixture(structuredClone(s));
 assert.ok(resumed.w.inspecting&&!resumed.w.ready);
 resumed.walk();resumed.walk();assert.ok(resumed.w.ready);
 resumed.w.update(18);resumed.w.snapshot();
 const held=fixture(structuredClone(resumed.s));
 assert.ok(held.w.ready);held.w.update(13);assert.ok(!held.w.ready)
});
