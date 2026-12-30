import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3,Mesh,BoxGeometry} from 'three';
import {Physics} from '../src/core/physics.js';
import {Bus} from '../src/core/bus.js';
import {buildWing} from '../src/city/prison-hall.js';
import {createPrisonPeople} from '../src/city/prison-people.js';

const at=(x,z,h=0)=>new Vector3(x,h,z);
function fixture(overrides={}){
 const actors=new Set(),p={pos:at(-13,-15),mode:'walk',alive:true,crouched:true},calls=[],bus=new Bus();
 const site={id:'vera',y:0,at,exit:at(0,30),covert:at(-23,30),name:'Teona',variant:4,approach:at(0,74),...overrides};
 const solids=[],physics=new Physics();
 // Real wing, including cots and the two banks of cell jambs, after opening all sliding doors.
 buildWing({box(){},with(){}},{box(part,x,y,z,w,h,d){
  if(part.includes('#door'))return;
  const m=new Mesh(new BoxGeometry(w,h,d));m.position.set(x,y+h/2,z);solids.push(m)
 }},site);
 physics.build(solids);
 let action,permitted=true;
 p.addInteractable=o=>{action=o;return ()=>{action=null}};
 const g={player:p,actors:{spawn(_,opts){
  const actor={opts,root:{position:new Vector3(),rotation:{}},setWeaponVisible(){},play(){},
   setMove(speed,s,crouch){Object.assign(actor,{speed,crouch})},dispose(){actors.delete(actor)}};
  actors.add(actor);return actor
 }},city:{prisons:{canResume:()=>permitted}},bus,physics,world:{groundAt:()=>0},nav:{path:()=>null}};
 bus.on('city:prisonEscape',e=>calls.push(e));
 const people=createPrisonPeople(g,site),target=people.prisoners[0];
 const run=t=>{for(let i=0;i<Math.round(t*30);i++)people.update(1/30)};
 function go(x,z,speed=1.85){
  const to=at(x,z),n=Math.ceil(p.pos.distanceTo(to)*30/speed);
  for(let i=n;i>0;i--){
   p.pos.lerp(to,1/i);run(1/30);
   assert.ok(p.pos.distanceTo(target.pos)<5,'fell behind near '+p.pos.toArray()+' at '+target.pos.toArray())
  }
 }
 return {people,target,p,run,go,actors,calls,physics,get action(){return action},block:x=>permitted=!x}
}

test('escort through real cell, hold on command, persist identity, wait while driving and exit by staff wicket',()=>{
 const f=fixture(),{people:r,target:q,p,go,run,calls,actors}=f;
 p.pos.set(0,0,500);run(.1);assert.equal(actors.size,0);
 p.pos.copy(at(-13,-15));run(.1);assert.equal(actors.size,12);
 assert.equal(r.follow(1),false);assert.ok(r.follow(0));assert.equal(r.follow(0),false);
 run(1.5);assert.ok(q.actor.crouch);assert.ok(f.action.enabled());
 assert.match(f.action.text,/Wait here/);f.action.onUse();assert.equal(r.escort.held,true);
 const pos=q.pos.clone(),save=JSON.parse(JSON.stringify(r.snapshot()));
 r.restore(save);run(.1);assert.ok(q.held&&q.actor.opts.variant===4);assert.equal(actors.size,12);
 f.block(true);assert.equal(f.action.enabled(),false);f.action.onUse();assert.ok(q.held);
 f.block(false);assert.match(f.action.text,/Come with me/);f.action.onUse();assert.equal(q.held,false);
 p.mode='drive';p.pos.copy(at(-23,30));run(2);assert.deepEqual(q.pos,pos);assert.equal(calls.length,0);
 p.mode='walk';p.pos.copy(at(-13,-15));
 go(-13,-12);go(-22,-12);go(-22,24);go(-23,30);run(.2);
 assert.deepEqual(calls,[{site:'vera',name:'Teona',escort:true,index:0}]);
 assert.equal(f.action,null);assert.equal(r.escort,null);r.restore(r.snapshot());run(2);
 assert.equal(calls.length,1);assert.equal(actors.size,11);assert.equal(r.follow(0),false)
});
test('escape down the central hall on foot at a jog with the wing geometry intact',()=>{
 const {people:r,p,go,calls,run}=fixture();
 p.crouched=false;r.follow(0);run(.6);go(-13,-12,4);go(0,-12,4);go(0,30,4);run(.2);
 assert.equal(calls.length,1)
});
test('individual cells work before and after escort, and cannot release or re-credit the named prisoner',()=>{
 const {people:r,p,go,calls,run}=fixture();
 for(const i of [0,-1,12,2.5,'1',undefined])assert.equal(r.releaseOne(i),false);
 assert.ok(r.releaseOne(11));run(.5);
 assert.ok(r.prisoners[11].pos.z<-6);assert.equal(r.releaseOne(11),false);
 assert.ok(r.prisoners.slice(0,11).every(q=>q.state==='locked'));
 p.crouched=false;r.follow(0);run(.6);go(-13,-12,4);go(0,-12,4);go(0,30,4);run(7);
 assert.ok(r.releaseOne(6));r.restore(JSON.parse(JSON.stringify(r.snapshot())));
 assert.equal(r.releaseOne(6),false);run(20);
 assert.deepEqual(calls.map(e=>e.index),[0,11,6]);
 assert.equal(r.releaseOne(11),false);assert.equal(r.release(),9)
});
test('opposing cells merge without overlap even across checkpoint and riot release',()=>{
 const {people:r,run,calls}=fixture();
 for(const i of [1,7,3,9,6])assert.ok(r.releaseOne(i));
 run(1.2);r.restore(JSON.parse(JSON.stringify(r.snapshot())));
 assert.equal(r.release(),6);assert.equal(r.releaseOne(4),false);
 for(let i=0;i<1320;i++){
  run(1/30);
  if(i===32)r.restore(JSON.parse(JSON.stringify(r.snapshot())));
  for(const a of r.prisoners)if(a.index)for(const b of r.prisoners)
   if(a!==b)assert.ok(a.pos.distanceTo(b.pos)>.65,'merged cells '+a.index+' and '+b.index)
 }
 assert.equal(new Set(calls.map(e=>e.index)).size,11);assert.equal(calls.length,11)
});
test('eleven other occupants leave through their actual gates, stream and restore mid-run without duplicate rescues',()=>{
 const {people:r,calls,run,actors,physics}=fixture();
 run(.1);assert.equal(r.release(),11);assert.equal(r.release(),0);
 run(1);assert.ok(r.prisoners[1].pos.z>-18);assert.equal(r.prisoners[11].pos.z,-6);
 assert.equal(calls.length,0);r.restore(JSON.parse(JSON.stringify(r.snapshot())));
 for(let i=0;i<280;i++){
  const prev=r.prisoners.map(q=>q.pos.clone().setY(.5));run(.1);
  for(const q of r.prisoners)if(q.state==='running'){
   const pos=q.pos.clone().setY(.5);
   for(const other of r.prisoners)if(other!==q)assert.ok(q.pos.distanceTo(other.pos)>.65);
   assert.ok(physics.lineOfSight(prev[q.index],pos));assert.ok(prev[q.index].distanceTo(pos)<.37)
  }
 }
 assert.equal(calls.length,11);assert.equal(new Set(calls.map(e=>e.index)).size,11);
 assert.ok(calls.every(e=>!e.escort));assert.equal(r.prisoners[0].state,'locked');
 r.restore(r.snapshot());run(.2);assert.equal(actors.size,1);assert.equal(r.release(),0);
 assert.equal(calls.length,11);r.update(.1,false);assert.equal(actors.size,0)
});

test('Sololaki runners stop on the apron before the narrow corner of house 903',()=>{
 const {people:r,run,p}=fixture({id:'stairs',approach:at(1.7,93)});
 p.pos.copy(at(0,60));run(.1);assert.equal(r.release(),11);run(47);
 for(const q of r.prisoners.slice(1)){
  assert.equal(q.state,'escaped');
  assert.ok(q.pos.z>=84&&q.pos.z<=86,q.pos.toArray().join(','))
 }
});
