import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installPapers} from '../src/city/papers.js';
import {installInspection} from '../src/city/inspection.js';

function fixture(post='camera'){
 const bus=new Bus(),events=[],car={id:'square-taxi',body:{pos:new Vector3(),vel:new Vector3()}};
 const guard={id:'post-'+post,streetPost:true,alive:true,state:'post',pos:new Vector3(11,0,0)};
 const g={bus,state:'playing',mission:{id:'stairs'},story:{roaming:true},world:{uptown:{survey:true}},
  weapons:{hidden:true},input:{down:k=>k==='order'&&g.order},player:{alive:true,mode:'drive'},
  vehicles:{mine:car},physics:{lineOfSight:()=>true},ai:{alert:'calm',enemies:[guard]},
  city:{posts:{approaches:[{post,x:0,z:0,dx:0,dz:1}]},weather:{daylight:1},
   extraction:{scrutiny:(vehicle,station)=>vehicle===car&&station==='camera'&&g.carrying}}};
 const papers=installPapers(g),inspection=installInspection(g,()=>assert.fail('unexpected refusal'),papers);
 bus.on('city:inspection',ev=>events.push(ev));
 function step(ahead,speed,n=1,tracked=null){
  car.body.pos.z=-ahead;car.body.speed=speed;car.body.vel.z=speed;
  for(let i=0;i<n;i++)inspection.update(.2,tracked,false);
  return inspection.message
 }
 return {g,car,inspection,step,events,papers}
}

test('A tracked taxi cleared before picking up Natia still has to declare her at Camera',()=>{
 const {g,car,inspection,step,events}=fixture();
 step(26,3,1,car.id);step(10,0,17);
 assert.ok(inspection.hasPass('camera',car.id));
 events.length=0;g.carrying=true;
 step(26,3);assert.ok(inspection.active);
 assert.match(step(12,0),/Natia.*record/);
 step(12,0,16);
 assert.deepEqual(events.map(e=>e.stage),['ordered','cleared']);
 assert.equal(events[1].post,'camera');assert.equal(events[1].car,car.id);
 assert.ok(!('manifest' in events[1]))
});

test('Showing the actual forged manifest at a slow roll clears the passenger check once',()=>{
 const {g,car,step,events,papers,inspection}=fixture();
 g.carrying=true;g.bus.emit('city:guestbook',{ghost:true});
 step(26,3);g.order=true;step(17,3,2);
 assert.deepEqual(events.map(e=>e.stage),['ordered','cleared']);
 assert.equal(events[1].manifest,true);assert.equal(papers.snapshot(),'spent');
 assert.equal(inspection.hasPass('camera',car.id),false);
 inspection.restore(inspection.snapshot());step(25,3);
 assert.equal(events.length,2,'same passenger check cannot spend another manifest on reload')
});

test('Ordinary trips and Natia passing other checkpoints remain unchallenged',()=>{
 for(const post of ['camera','parliament']){
  const {g,step,events}=fixture(post);
  g.carrying=post!=='camera';step(26,3);step(12,0,18);
  assert.deepEqual(events,[])
 }
});

test('A slow blacked-out approach works before the order, never after it',()=>{
 const {g,car,step,events,inspection}=fixture();
 g.carrying=true;car.dark=true;g.city.weather.daylight=.05;
 g.city.grid={outAt:post=>post==='camera',darkAt:()=>true};
 step(26,3);assert.deepEqual(events,[]);
 car.dark=false;step(24,3);assert.ok(inspection.active);
 car.dark=true;assert.match(step(12,0),/Natia.*record/);
 assert.deepEqual(events.map(e=>e.stage),['ordered'])
});
