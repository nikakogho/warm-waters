import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installInspection} from '../src/city/inspection.js';
import {installPapers} from '../src/city/papers.js';
import {ledger} from '../src/city/progression.js';

function rig(post='park',drive=false,hour=23){
 const bus=new Bus(),events=[],reports=[],calls=[],held=new Set(),p={mode:drive?'drive':'walk',alive:true,
  pos:new Vector3(drive?0:11,0,drive?24:12),vel:new Vector3(0,0,-3),speed:3};
 const e={id:'post-'+post,alive:true,state:'post',streetPost:true,type:'rifleman',pos:new Vector3(11,0,0)};
 const car=drive?{body:p,id:'daily',m:{paint:'sedan'}}:null;
 const g={bus,input:{down:k=>held.has(k)},player:p,vehicles:{mine:car},weapons:{holstered:true,hidden:drive},
  world:{uptown:{survey:true}},story:{roaming:true},mission:{id:'stairs'},state:'playing',
  ai:{alert:'calm',enemies:[e],challengePost:id=>calls.push(id)},physics:{lineOfSight:()=>true},ui:{toast(){}},
  city:{posts:{approaches:[{post,x:0,z:0,dx:0,dz:1}]},progression:ledger(()=>{}),weather:{hour},
   territories:{liberated:()=>false,status:()=>({state:'occupied'})}}};
 const papers=installPapers(g),check=installInspection(g,(...args)=>reports.push(args),papers);
 bus.on('city:papersCheck',a=>events.push(a.stage));
 const step=(n=1,tracked='',wanted=false)=>{for(let i=0;i<n;i++)check.update(.2,tracked,wanted);return check.message};
 function stop(){
  assert.match(step(),/Stop for ID/);
  p.pos.z=6;p.vel.z=0;p.speed=0;return step()
 }
 return {g,e,p,held,stop,step,check,papers,events,reports,calls}
}
for(const drive of [false,true]){
 const mode=drive?'civilian car':'on foot';
 test(mode+' waits through daylight ID and retains only a civilian grace period',()=>{
  const a=rig('park',drive,12);
  assert.match(a.stop(),/Checking ID/);a.step(26);
  assert.deepEqual(a.events,['ordered','id']);assert.equal(a.check.hasPass('park','daily'),false);
  const b=rig('park',drive,12);b.check.restore(a.check.snapshot());
  b.step();assert(!b.check.active);
  if(drive){b.step(1,'daily');assert(b.check.active);assert(!b.events.length)}
 });
 test(mode+' can retreat but a witnessed crossing against an order makes a report',()=>{
  const a=rig('park',drive);a.stop();a.p.pos.z=42;a.step();
  assert(!a.check.active);assert(!a.reports.length);
  const b=rig('park',drive);b.stop();b.step(35);assert(b.check.active);
  b.p.pos.z=-6;b.step();assert.deepEqual(b.events,['ordered','reported']);
  assert.deepEqual(b.calls,['post-park']);assert.equal(b.reports.length,1);
 });
 test(mode+' can use one prepared sheet, with an explicit release before spending',()=>{
  const a=rig('camera',drive);
  a.g.bus.emit('city:guestbook',{ghost:true});a.held.add('order');a.stop();a.step(6);
  assert(a.papers.available());
  a.held.clear();assert.match(a.step(),/Spend manifest/);a.held.add('order');a.step(5);
  assert.equal(a.papers.snapshot(),'spent');assert.deepEqual(a.events,['ordered','manifest'])
 })
}
test('A corrupt guard quotes the fee, a failed bluff alerts the watch, a listed courier can answer',()=>{
 const a=rig(),cash=a.g.city.progression.cash;
 assert.match(a.stop(),/₾40/);a.held.add('releasePrisoner');a.step(2);a.held.clear();a.step();
 assert.equal(a.g.city.progression.cash,cash);
 a.held.add('releasePrisoner');a.step(5);
 assert.equal(a.g.city.progression.cash,cash-40);assert.deepEqual(a.events,['ordered','paid']);
 for(const listed of [false,true]){
  const b=rig('camera');if(listed)b.g.city.progression.award('courier',{rep:25});
  const prompt=b.stop();assert.doesNotMatch(prompt,/₾40/);
  assert.match(prompt,listed?/Delivery list/:/list checked/);
  b.held.add('order');b.step(5);assert.equal(b.events.at(-1),listed?'bluff':'reported')
 }
});
test('No inspection in a firefight, liberated area, mission or behind cover, and no prisoner-key theft',()=>{
 for(const change of [a=>a.g.ai.alert='combat',a=>a.g.city.territories.status=()=>({state:'liberated'}),
  a=>a.g.city.prisons={active:true},a=>a.g.city.chapters={running:true},a=>a.g.physics.lineOfSight=()=>false,a=>a.g.weapons.holstered=false,
  a=>a.g.city.roadInspections={active:{}},a=>a.e.yielded=true,a=>a.g.replayId='mast']){
  const a=rig();change(a);a.step(3);assert(!a.check.active)
 }
 const a=rig();a.stop();a.g.ai.enemies.push({yielded:true,tied:true,pos:a.p.pos});
 a.held.add('releasePrisoner');a.step(6);assert.equal(a.g.city.progression.cash,125);
 a.step(1,'',true);assert(!a.check.active);assert(!a.reports.length)
});
test('The saved hour selects one post; a watch change or binoculars cannot erase a live order',()=>{
 const a=rig();
 const q=a.g.city.posts.approaches;
 q.push({...q[0],post:'camera'});
 a.g.city.weather.time=22;a.step();
 assert(!a.check.active);
 a.g.city.weather.time=24;a.stop();assert(a.check.civilian);
 a.p.binoculars=true;a.g.city.weather.time=26;
 a.step(10);assert(a.check.civilian);
 a.p.pos.z=-3;a.step();
 assert.equal(a.events.at(-1),'reported');
 const b=rig();b.stop();b.g.physics.lineOfSight=()=>false;b.step();
 assert(!b.check.civilian);assert(!b.reports.length)
});
test('Reloading a paid pass keeps the cost and cannot charge a second time',()=>{
 const a=rig();
 let released=false;
 a.g.city.requestSave=()=>{released=!a.check.civilian};
 a.stop();a.held.add('releasePrisoner');a.step(5);
 assert(released);
 const b=rig();b.check.restore(a.check.snapshot());
 b.g.city.progression.restore(a.g.city.progression.snapshot());
 b.held.add('releasePrisoner');b.step(10);
 assert.equal(b.g.city.progression.cash,85);assert(!b.check.active);assert.deepEqual(b.events,[])
});
