import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V} from 'three';
import {installFighters} from '../src/city/fighters.js';

function street(id='stairs'){
 const listeners={},events=[],bus={on(k,fn){listeners[k]=fn},emit(k,v){events.push([k,v]);listeners[k]?.(v)}};
 const e={streetPost:true,id:'post-camera',pos:new V(0,0,11),eye:new V(0,1.6,11),state:'post',alive:true};
 const g={bus,mission:{id},story:{roaming:true},world:{uptown:{survey:true},groundAt:()=>0},
  player:{pos:new V(56,0,11),yaw:-Math.PI/2,mode:'walk',alive:true,eye:()=>new V(56,1.6,11)},
  city:{forts:{sites:[]},posts:{approaches:[{post:'camera',x:0,z:0,dx:1,dz:0}]}},
  physics:{lineOfSight:()=>true},nav:{path:(p,q)=>[p,q]},
  ai:{alert:'calm',enemies:[e],rebelHit(t,n){assert.equal(t,e);e.hurt=(e.hurt||0)+n}},
  actors:{spawn(type){assert.equal(type,'rebel');return {root:{position:new V(),rotation:{}},play(){},aimAt(){},setMove(){},
   muzzle(){return this.root.position.clone().setY(1.4)},die(){this.dead=true},dispose(){this.gone=true}}}}};
 const F=installFighters(g),tick=()=>F.update(1),start=()=>{F.update(13);return F.current};
 return {g,F,events,start,tick,e}
}
test('real street sentries only, safe spawn and mapped retreat required',()=>{
 for(const change of [
  ({g})=>g.city.forts.sites.push({id:'barracks',x:0,z:0}),
  ({g})=>g.city.chapters={running:true},
  ({g})=>g.city.activities={snapshot:()=>({active:true})},
  ({g})=>g.city.steam={blocks:()=>true},
  ({g})=>g.nav.path=()=>null,
  ({g})=>g.player.yaw=Math.PI/2,
  ({g})=>g.ai.alert='combat',
  ({e})=>e.id='fort-barracks-0',
  ({e})=>e.held=true,
  ({e})=>e.sees=1]){
  const s=street();change(s);assert.equal(s.start(),undefined)
 }
});
test('independent fire, reply ownership, casualty and save lockout',()=>{
 const {g,F,start,tick,e,events}=street(),f=start();
 tick();assert.equal(e.hurt,21);
 const reply=fighter=>g.bus.emit('resistance:reply',{pos:e.eye,target:f.source,fighter});
 reply();assert.equal(f.hits,0);
 reply('street-rebel');assert.equal(f.hits,1);
 tick();tick();reply('street-rebel');assert.ok(f.actor.dead);
 assert.equal(events.filter(([k])=>k==='resistance:withdraw').length,1);
 tick();assert.equal(e.hurt,42);
 const saved=F.snapshot();assert.ok(saved.wait>350);
 F.restore(saved);tick();assert.ok(f.actor.gone&&!F.current);
 assert.ok(!events.some(([k])=>k==='shot'))
});
test('lost sight cancels fire, live actor retreats offscreen',()=>{
 const {g,F,start,tick,e}=street(),f=start();
 g.physics.lineOfSight=()=>false;tick();assert.equal(e.hurt,undefined);
 tick();assert.ok(!F.current&&f.actor.gone)
});
test('nearby blast reaches the fighter, clear sight required',()=>{
 const {g,start}=street(),f=start(),blast=()=>g.bus.emit('explosion',{pos:f.source,radius:3});
 g.physics.lineOfSight=()=>false;blast();assert.ok(!f.actor.dead);
 g.physics.lineOfSight=()=>true;blast();assert.ok(f.actor.dead)
});
test('waiting at a spent post cannot summon more fighters after saving',()=>{
 const {F,start}=street();
 const f=start();
 F.restore({...F.snapshot(),wait:0});
 F.update(420);assert.ok(f.actor.gone&&!F.current)
});

test('A new Baths campaign gains fighters on its live transition to free roam',()=>{
 const {g,F,start}=street('baths');
 assert.equal(start(),undefined);
 g.mission.id='stairs';assert.ok(start());
 const compact=installFighters({world:{}});
 compact.restore(F.snapshot());
 assert.deepEqual(compact.snapshot(),F.snapshot())
});
