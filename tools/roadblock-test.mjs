import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,MeshBasicMaterial,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {seatedTags} from '../src/city/seated-tags.js';
import {installCrew} from '../src/city/crew.js';
import {troopCarrier} from '../src/city/troop-carrier.js';

const seat=(carrier=false)=>{
 const a={id:carrier?'boulevard-apc':'boulevard-truck',i:carrier?0:1,mesh:new Group(),width:1.45,half:3.5,
  dir:new Vector3(0,0,1),speed:0,s:0,stop:0,limit:10};
 a.mesh.material=new MeshBasicMaterial();
 const van={id:'east-transport',body:{pos:new Vector3(1.6,0,6.95),B:new Vector3(1,0,0)}};
 const g={bus:new Bus(),stats:{},difficulty:{enemyHealth:1},world:{groundAt:()=>0,MAP:{city:true},uptown:{survey:true}},
  player:{pos:new Vector3(9,0,11),alive:true},physics:{raycast:()=>null,depenetrate(){}},
  actors:{spawn:()=>({root:new Group(),play(){},setWeaponVisible(){}})},city:{life:{traffic:[a]},occupation:{}},vehicles:{cars:[van]},
  mission:{id:'stairs'},story:{roaming:true}};
 const ai=g.ai=create(g),A=ai.debug;ai.isReal=true;
 A.running=true;A.paths={snap:v=>v.clone(),ok:()=>true,clear2:()=>true,cancel(){}};
 const events=[];
 g.bus.on('city:crewDown',e=>events.push(e.role));
 g.bus.on('city:driverChanged',()=>events.push('swap'));
 const crew=a.crew=installCrew(g,a,new BoxGeometry());
 const road={pts:Array.from({length:120},(_,z)=>({x:0,z,v:10})),step:1,length:120};
 const transport=troopCarrier(a,road);
 const second=a.mesh.children[1];
 const tick=(dt=1,car=van)=>{crew.update(dt);return crew.roadblock(dt,car)};
 return {g,a,van,ai,events,crew,transport,second,tick}
};
test('A parked obstruction needs time, reachable ground, a crewed seat and a nearby player',()=>{
 for(const block of [
  s=>s.a.speed=1,s=>s.a.stop=1,s=>s.a.captured=true,s=>s.g.city.occupation.wanted=true,
  s=>s.g.player.pos.x=106,s=>s.ai.alert='combat',s=>s.ai.debug.paths.ok=()=>false,
  s=>s.g.mission.id='baths',s=>s.crew.hit(1,80,'enemy')
 ]){
  const s=seat();s.tick(4.95);assert.equal(s.ai.enemies.length,0);
  block(s);s.tick(2);assert.equal(s.ai.enemies.length,0,String(block))
 }
});
test('The co-driver leaves a real vacant seat while the replacements keep their tickets',()=>{
 const {crew,second,tick,ai,events,transport}=seat();
 const load=[{id:'guard-0',type:'heavy'},{id:'guard-1',type:'rifleman'}];
 assert.ok(transport.dispatch({x:0,z:68},load));
 crew.hit(1,5,'player');assert.ok(tick(5.1));assert.ok(!second.visible&&second.userData.inactive);
 assert.equal(crew.snapshot().second,0);assert.equal(ai.enemies[0].health,50);
 assert.deepEqual(transport.manifest,load);assert.deepEqual(events,[]);
 // Blocker clears before he reaches the corner. The vacant seat becomes
 // shootable only when he gets back to it, with the same previous injury.
 crew.hit(1,80,'player');tick(.1,null);
 assert.ok(!crew.away&&second.visible&&!second.userData.inactive);
 assert.equal(ai.enemies.length,0);assert.deepEqual(crew.snapshot(),{driver:2,second:1,wait:0});
 assert.deepEqual(transport.manifest,load);assert.deepEqual(events,[])
});
test('An investigator marked on foot stays marked through withdrawal and reboarding',()=>{
 const {g,a,ai,tick}=seat();
 g.player.tagged=[];
 const tags=g.player.seatedTags=seatedTags(g,g.player);
 tick(5.1);
 const e=ai.enemies[0];
 e.tagged=true;g.player.tagged.push(e);
 tick(.1,null);
 assert.equal(ai.enemies.length,0);
 assert.ok(!g.player.tagged.includes(e));
 assert.ok(tags.has(a,1))
});
test('Gunner dismount disables APC optics and restores one injured survivor through a save',()=>{
 const s=seat(true);s.tick(6);assert.ok(s.a.gunnerOut&&s.crew.away);
 s.ai.enemies[0].health=23;
 const fresh=seat(true);fresh.crew.restore(s.crew.snapshot());
 assert.ok(!fresh.second.visible&&fresh.crew.away&&fresh.a.gunnerOut);
 fresh.tick(.1);assert.equal(fresh.ai.enemies.length,1);assert.equal(fresh.ai.enemies[0].health,23);
 fresh.tick(.1,null);assert.ok(!fresh.a.gunnerOut&&fresh.second.visible);assert.equal(fresh.crew.snapshot().second,1)
});
test('Driver loss cannot promote a dismounted man until his physical return',()=>{
 const s=seat();s.tick(5.1);
 s.crew.hit(0,80,'player');s.crew.update(10);
 assert.ok(s.crew.empty&&s.a.driverOut&&s.crew.away);
 s.tick(.1);assert.ok(!s.a.driverOut&&!s.crew.empty&&!s.crew.away);
 assert.deepEqual(s.events,['driver','swap']);assert.deepEqual(s.crew.snapshot(),{driver:2,second:0,wait:0})
});
test('An exterior soldier survives capture or a wreck and the hull cannot reclaim him',()=>{
 for(const reason of ['captured','wreck']){
  const s=seat();s.tick(5.1);s.a[reason]=true;s.crew.destroy('player');s.tick(.1);
  assert.deepEqual(s.events,['driver']);assert.ok(s.crew.empty&&s.ai.enemies[0].alive&&!s.ai.enemies[0].duty);
  const saved=s.crew.snapshot();assert.ok(saved.away.released);
  const next=seat();next.a[reason]=true;next.crew.restore(saved);next.tick(.1);
  assert.equal(next.ai.enemies.length,1);assert.ok(next.crew.empty&&!next.ai.enemies[0].duty);
  next.ai.enemies[0].alive=false;next.tick(.1);
  assert.ok(!next.crew.away&&!next.crew.snapshot().away)
 }
});
test('A surrendered investigator never returns to the roster or creates a replacement',()=>{
 const s=seat();s.tick(5);s.ai.enemies[0].yielded=true;s.tick(.1);
 assert.equal(s.crew.snapshot().second,0);s.tick(10);assert.ok(!s.crew.away&&!s.second.visible);
 assert.equal(s.ai.enemies.length,1)
})

function surrender(){
 const s=seat();s.tick(5.1);
 const e=s.ai.enemies[0];e.health=34;
 s.ai.debug.yields.yield(e,{gun:false});
 assert.ok(!e.alive&&e.yielded&&!e.duty&&!s.crew.away);
 assert.ok(s.crew.snapshot().away.custody.yielded);
 return {...s,e}
}
test('The prisoner saves separately from a working investigator and leaves the lone driver exposed',()=>{
 const s=surrender();s.ai.tie(s.e);s.e.asked=s.e.prisonerHurt=true;
 const saved=s.crew.snapshot(),next=seat();
 const replay=[];
 next.g.bus.on('*',type=>replay.push(type));
 next.crew.restore(saved);assert.ok(!next.crew.away);
 next.tick(.1);next.tick(5.1);
 assert.ok(next.crew.isolated&&!next.second.visible);
 assert.equal(next.ai.enemies.length,1);
 const [e]=next.ai.enemies;
 assert.ok(e.tied&&e.asked&&e.prisonerHurt&&!e.alive&&!e.duty);assert.equal(e.health,34);
 assert.deepEqual(next.ai.snapshot().men,[]);
 assert.ok(!replay.some(k=>k.startsWith('enemy:')));
 next.crew.restore(next.crew.snapshot());next.tick(.1);
 assert.equal(next.ai.enemies.length,1);assert.equal(next.ai.debug.bodies.length,1);
 assert.equal(next.crew.snapshot().second,0)
});
test('Released and freed co-drivers retain their distinct states and never reclaim the seat',()=>{
 for(const freed of [false,true]){
  const s=surrender(),e=s.e;
  if(freed){
   e.alive=true;e.yielded=false;e.disarmed=false;s.g.bus.emit('enemy:freed',{enemy:e})
  }else{
   e.released=true;e.state='released';s.g.bus.emit('enemy:released',{enemy:e})
  }
  const next=seat();next.crew.restore(s.crew.snapshot());next.tick(.1);next.tick(6);
  const [person]=next.ai.enemies;
  assert.ok(!next.crew.away&&!person.duty&&!next.second.visible);
  assert.equal(person.alive,freed);assert.equal(!!person.released,!freed);
  assert.equal(next.crew.isolated,!freed);
  next.crew.hit(0,80,'player');next.tick(10);
  assert.ok(next.a.driverOut&&next.crew.empty);
  assert.equal(next.ai.enemies.length,1)
 }
});
test('A destroyed truck can restore both prisoners without duplicating either',()=>{
 const s=surrender(),saved=s.crew.snapshot();
 saved.driver=0;saved.prisoner={pos:[3,0,1],yaw:0,health:44,yielded:true,tied:true};
 const next=seat();next.a.wreck=true;next.crew.restore(saved);next.tick(.1);
 assert.equal(new Set(next.ai.enemies.map(e=>e.id)).size,2);
 assert.equal(next.ai.debug.bodies.length,2);
 assert.ok(next.crew.empty&&!next.crew.away);
 const co=next.ai.enemies.find(e=>e.health===34);
 next.ai.debug.yields.gone(co);next.tick(.1);
 assert.ok(!next.crew.snapshot().away&&next.crew.snapshot().prisoner)
});
