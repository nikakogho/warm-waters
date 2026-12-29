import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {installCrew} from '../src/city/crew.js';

const V=(...v)=>new Vector3(...v);
function setup(){
 const bus=new Bus(),events=[],orders=[],prompts=[],van={id:'east-transport',body:{pos:V(0,0,6.1),B:V(1,0,0)}};
 const truck={id:'boulevard-truck',i:1,mesh:new Group(),speed:0,stop:0,width:1.45,half:3.5,dir:V(0,0,1)};
 const escort={id:'boulevard-apc',i:0,mesh:new Group(),crew:{empty:false},dir:V(0,0,1),width:1.45,half:3.5};
 escort.mesh.position.set(0,0,100);
 const head=V(.51,2.411,1.56),eye=V(6.6,1.6,1.56);
 let key=false;
 const g={bus,stats:{},mission:{id:'stairs'},story:{roaming:true},difficulty:{enemyHealth:1},
  world:{groundAt:()=>0,MAP:{city:true},uptown:{survey:true},markers:{enemySpawns:[]}},
  actors:{spawn:()=>({root:new Group(),play(){},setWeaponVisible(){}})},physics:{lineOfSight:()=>true},
  vehicles:{cars:[van],raycast:()=>({point:head})},city:{life:{traffic:[escort,truck],transport:{manifest:[]}},seizures:{}},
  player:{alive:true,mode:'walk',pos:V(6.6,0,1.56),pitch:Math.atan2(.811,6.09),yaw:Math.PI/2,addInteractable:()=>()=>{}},
  weapons:{current:{mag:1},aiming:true},input:{down:()=>false,pressed:k=>k==='order'&&key},
  ui:{toast(){},subtitle(){},prompt:t=>prompts.push(t)}};
 bus.on('enemy:ordered',e=>orders.push(e.enemy.id));
 for(const ev of ['enemy:ordered','enemy:surrender','enemy:tied','noise'])bus.on(ev,()=>events.push(ev));
 const ai=g.ai=create(g),A=ai.debug;
 ai.isReal=true;A.running=true;A.t=5;
 Object.assign(A.P,{active:true,pos:g.player.pos,eye});
 A.paths={snap:v=>v.clone(),cancel(){},ok:()=>true,clear2:()=>true};
 const crew=truck.crew=installCrew(g,truck,new BoxGeometry());
 crew.restore({driver:2,second:0});
 const stop=(n=5)=>crew.roadblock(n,van);
 const tick=(fresh=false,n=1)=>{
  key=fresh;
  for(let j=0;j<n;j++){
   A.t+=.05;A.yields.update();key=false
  }
 };
 return {g,van,truck,crew,escort,ai,A,stop,tick,events,orders,prompts}
}
test('A real driver cannot be ordered through a moving, occupied, covered or supported cab',()=>{
 for(const deny of [
  s=>s.crew.restore({driver:2,second:2}),s=>s.truck.speed=2,s=>s.truck.captured=true,
  s=>s.crew.restore({driver:0,second:1,wait:3}),s=>s.g.city.life.transport.manifest.push({id:'medic'}),
  s=>s.escort.mesh.position.z=38,s=>s.g.city.seizures.truckBusy=true,s=>s.g.mission.surrender=false,
  s=>s.g.city.steam={blocks:()=>true},s=>s.g.weapons.current.mag=0,s=>s.g.weapons.holstered=true,
  s=>s.A.paths.ok=()=>false,s=>s.g.player.promptText='Other interaction',s=>s.g.player.pitch=0,
  s=>s.ai.placePost({id:'other',type:'rifleman',pos:V(0,0,27)})]){
  const s=setup();deny(s);s.stop();s.tick(true,14);
  assert.deepEqual(s.orders,[],String(deny));assert.ok(!s.crew.driverOutside)
 }
});
test('Fresh Y, sustained aim and an actual trapped driver yield exactly one living prisoner',()=>{
 const s=setup();s.stop(4.8);s.tick(true,13);assert.equal(s.events.length,0);
 s.stop(.3);assert.ok(s.crew.isolated);
 s.tick(true,6);assert.ok(!s.crew.empty);s.tick(false,7);
 assert.ok(s.crew.empty&&s.crew.driverOutside&&s.truck.driverOut);
 assert.equal(s.ai.enemies.length,1);assert.ok(s.ai.enemies[0].yielded);
 assert.deepEqual(s.events,['noise','enemy:ordered','enemy:surrender']);
 s.tick(true,50);assert.equal(s.ai.enemies.length,1);
 const restored=setup();restored.crew.restore(s.crew.snapshot());restored.stop();
 assert.ok(restored.crew.driverOutside&&restored.crew.empty);assert.deepEqual(restored.events,[]);
 restored.ai.tie(restored.ai.enemies[0]);assert.ok(!restored.crew.driverOutside);
 restored.ai.enemies[0].asked=true;const saved=restored.crew.snapshot();
 const captured=setup();captured.truck.captured=true;captured.crew.restore(saved);captured.stop();
 assert.equal(captured.ai.enemies.length,1);assert.ok(captured.ai.enemies[0].tied&&captured.ai.enemies[0].asked);
 assert.ok(!captured.crew.driverOutside&&captured.crew.empty);assert.deepEqual(captured.events,[])
});
test('A break in aim cancels the order without a second automatic attempt',()=>{
 const s=setup();s.stop();s.tick(true,4);s.g.weapons.aiming=false;s.tick(false,4);
 s.g.weapons.aiming=true;s.tick(false,40);assert.deepEqual(s.events,['noise']);assert.ok(!s.crew.empty)
});
test('An actual combatant receives the order first',()=>{
 const s=setup();s.stop();
 const other=s.ai.placePost({id:'other',type:'rifleman',pos:V(3,.95,1.56)});
 other.state='combat';other.sees=1;s.tick(true,20);
 assert.deepEqual(s.orders,['other']);assert.ok(!s.crew.empty)
})

test('The same prisoner is archived across layouts and a rescued driver blocks takeover again',()=>{
 const s=setup();s.stop();s.tick(true,12);
 const compact=setup();compact.g.world.uptown.survey=false;
 compact.crew.restore(s.crew.snapshot());compact.stop();
 assert.ok(compact.crew.empty);assert.equal(compact.ai.enemies.length,0);
 const full=setup();full.crew.restore(compact.crew.snapshot());full.stop();
 assert.ok(full.crew.driverOutside);
 const [driver]=full.ai.enemies;
 assert.ok(driver.yielded);full.ai.tie(driver);assert.ok(!full.crew.driverOutside);
 Object.assign(driver,{alive:true,yielded:false,tied:false});
 assert.ok(full.crew.driverOutside);
 full.crew.restore(full.crew.snapshot());full.stop();
 assert.equal(full.ai.enemies.length,1);assert.equal(full.ai.enemies[0],driver);
 assert.ok(full.crew.driverOutside&&full.crew.empty)
});
test('An interrupted Y cannot be carried past a supporting escort, and no prisoner spawns without a slot',()=>{
 const s=setup();s.stop();s.tick(true,3);s.escort.mesh.position.z=25;s.tick();
 s.escort.mesh.position.z=80;s.tick(false,60);assert.ok(!s.crew.empty);
 s.ai.placePost=()=>null;s.tick(true,16);
 assert.ok(!s.crew.empty&&!s.crew.driverOutside);assert.equal(s.ai.enemies.length,0);
 assert.deepEqual(s.events,['noise','noise'])
})
