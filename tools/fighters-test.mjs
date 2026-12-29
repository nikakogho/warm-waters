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
  ai:{alert:'calm',enemies:[e],rebelHit(t,n){assert.ok(this.enemies.includes(t));t.hurt=(t.hurt||0)+n}},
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
 tick();assert.equal(e.hurt,16);
 const reply=fighter=>g.bus.emit('resistance:reply',{pos:e.eye,target:f.source,fighter});
 reply();assert.equal(f.hits,0);
 reply(f.id);assert.equal(f.hits,1);
 tick();tick();reply(f.id);assert.ok(f.actor.dead);
 assert.equal(events.filter(([k])=>k==='resistance:withdraw').length,1);
 tick();tick();assert.equal(e.hurt,48);
 const saved=F.snapshot();assert.ok(saved.wait>350);
 F.restore(saved);tick();assert.ok(f.actor.gone&&!F.current);
 assert.ok(!events.some(([k])=>k==='shot'))
});
test('lost sight cancels fire, live actor retreats offscreen',()=>{
 const {g,F,start,tick,e}=street(),f=start();
 g.physics.lineOfSight=()=>false;tick();assert.equal(e.hurt,undefined);
 tick();tick();tick();assert.ok(!F.current&&f.actor.gone)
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
function flank(){
 const s=street(),{g,F,e}=s;
 const partner={...e,id:'post-camera-foot',pos:new V(0,0,-11),eye:new V(0,1.6,-11)};
 g.ai.enemies.push(partner);
 F.restore({wait:0,serial:1});F.update(.1);
 const advance=seconds=>{for(let n=0;n<seconds*60;n++)F.update(1/60)};
 return {...s,partner,advance}
}
test('three distinct lanes, cover on approach and independent return fire',()=>{
 const {g,F,e,partner,advance,events}=flank();
 assert.equal(F.squad.length,3);
 const [rear,lead,wing]=F.squad;
 assert.notEqual(rear.e,lead.e);
 assert.ok(lead.source.distanceTo(wing.source)>20);
 const from=lead.actor.root.position.clone();advance(.9);
 assert.ok(from.distanceTo(lead.actor.root.position)>2&&lead.inbound);
 assert.equal(rear.shots,1);assert.equal(lead.shots,0);
 advance(1.55);
 assert.ok(F.squad.every(f=>f.shots===1));
 assert.ok(e.hurt>0&&partner.hurt>0);
 const reply=(fighter,target)=>g.bus.emit('resistance:reply',{pos:e.eye,shooter:e.id,fighter,target});
 reply(wing.id,lead.source);
 assert.equal(wing.hits,0);
 reply(lead.id,lead.source);reply(lead.id,lead.source);
 assert.ok(lead.actor.dead&&!wing.actor.dead&&!rear.actor.dead);
 assert.equal(rear.e,e);
 advance(1.2);
 assert.ok(wing.over&&!rear.over);
 assert.equal(rear.shots,2);
 advance(2);
 assert.equal(events.filter(([k])=>k==='resistance:withdraw').length,3)
});
test('an active player fight or a story transition ends the ambush',()=>{
 const {g,F,advance}=flank();
 advance(1);const team=[...F.squad];
 g.ai.alert='combat';advance(.1);
 assert.ok(team.every(f=>f.over));
 g.city.chapters={running:true};advance(.1);
 assert.equal(F.squad.length,0);assert.ok(team.every(f=>f.actor.gone))
});
test('a blast reaches all exposed actors but leaves the other pavement safe',()=>{
 const {g,F,advance}=flank();
 advance(2);
 const [rear,lead,wing]=F.squad;
 g.bus.emit('explosion',{pos:lead.source,radius:11});
 assert.ok(rear.actor.dead&&lead.actor.dead&&!wing.actor.dead)
});
test('a friend in the firing line delays the shot',()=>{
 const {F,e,advance}=flank(),[rear,lead]=F.squad;
 advance(.8);
 lead.inbound=false;
 lead.actor.root.position.lerpVectors(rear.source,e.eye,.5).setY(0);
 advance(.3);assert.equal(rear.shots,0);
 lead.actor.root.position.copy(lead.path[0]);advance(.3);assert.equal(rear.shots,1)
});
test('two rifles have seven shared rounds at most, with a staggered departure',()=>{
 const {F,e,start}=street(),rear=start(),lead=F.squad[1];
 const advance=seconds=>{for(let n=0;n<seconds*60;n++)F.update(1/60)};
 advance(6.5);
 assert.ok(lead.over&&!rear.over);
 advance(4);
 assert.equal(rear.shots,4);assert.equal(lead.shots,3);
 assert.equal(e.hurt,112);
 assert.ok(rear.over&&lead.over)
});
test('a surrendered patrolman stays protected while his partner is still on duty',()=>{
 const {F,e,advance}=flank();
 const covering=F.squad.filter(f=>f.e===e);
 assert.ok(covering.length);
 e.yielded=true;
 advance(3);
 assert.ok(covering.every(f=>f.over));
 assert.equal(e.hurt,undefined)
});
