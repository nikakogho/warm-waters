import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Vector3 as V} from 'three';
import {crossfire} from '../src/city/crossfire.js';

function setup(){
 const bus=new EventEmitter(),events=[],damage=[];
 for(const name of ['shot','reply','withdraw'])bus.on('resistance:'+name,()=>events.push(name));
 for(const name of ['shot','noise','ai:sighting'])bus.on(name,()=>assert.fail('must not report player'));
 const car={mesh:{position:new V(0,0,18)}};
 const life={turretReady:true,traffic:[car],transport:{truck:{}},damageTraffic:(...args)=>damage.push(args)};
 const g={bus,player:{pos:new V()},city:{life},physics:{lineOfSight:()=>true,
  raycast:()=>({distance:24,normal:new V(0,0,1),point:new V(14,5,0)})}};
 const support=crossfire(g),snag=()=>bus.emit('city:resistance',{kind:'snag',pos:new V()});
 return {g,car,events,damage,support,snag,step:t=>support.update(t,true)}
}
test('Escort answers the actual firing point after a delay and ends support',()=>{
 const {events,damage,car,support,snag,step}=setup();
 snag();step(.6);assert.equal(support.target,null);step(.2);
 assert.deepEqual(damage,[[car,7,'resistance',true]]);
 assert.equal(support.target.x,14);
 support.reply(new V());assert.deepEqual(events,['shot']);
 step(.9);support.reply(new V());step(2);
 assert.deepEqual(events,['shot','reply','withdraw']);assert.equal(support.target,null)
});
test('A partner can answer first. The gunner never takes a duplicate shot',()=>{
 const {g,events,support,snag,step}=setup();
 snag();step(.75);
 g.bus.emit('resistance:reply',{pos:new V(),target:support.target.clone()});
 step(1.2);support.reply(new V());
 assert.deepEqual(events,['shot','reply','withdraw'])
});
test('Smoke, capture, disabled gunner, empty skyline and distant player prevent free shots',()=>{
 for(const block of [s=>s.g.city.steam={blocks:()=>true},s=>s.car.captured=true,
  s=>s.car.gunnerOut=true,s=>s.g.physics.raycast=()=>null,s=>s.g.player.pos.x=200]){
  const s=setup();block(s);s.snag();s.step(1);assert.deepEqual(s.events,[])
 }
 const s=setup();s.snag();s.step(.8);s.g.city.steam={blocks:()=>true};s.step(1);s.support.reply(new V());
 assert.deepEqual(s.events,['shot','withdraw'])
});
test('An unanswered exchange ends after four shots, and a reset cancels it',()=>{
 const s=setup();s.snag();for(let i=0;i<100;i++)s.step(.1);
 assert.equal(s.damage.length,4);assert.equal(s.support.target,null);
 s.snag();s.support.reset();s.step(1);assert.equal(s.damage.length,4)
});
