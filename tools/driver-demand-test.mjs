import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {readHull} from '../src/city/convoy-optics.js';
import {holdUp} from '../src/city/roadblock-order.js';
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
  actors:{spawn:()=>({root:new Group(),play(){},setWeaponVisible(){}})},physics:{lineOfSight:()=>true,raycast:()=>null,depenetrate(){}},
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

test('A yielding driver takes one grounded stride from outside the cab, preserving custody',()=>{
 const s=setup();s.stop();s.tick(true,14);
 const [e]=s.ai.enemies;const start=e.pos.clone();
 assert.ok(start.x>=1.7&&start.x<=2);
 for(let i=0;i<32;i++){
  const before=e.pos.clone();s.A.t+=1/30;s.A.frame++;
  s.A.yields.tick(e,1/30);
  assert.ok(e.pos.x>=1.7&&e.pos.y===0&&e.pos.distanceTo(before)<.06);
  assert.deepEqual(s.A.bodies[0].pos,e.pos)
 }
 assert.ok(e.pos.x-start.x>.45&&e.pos.x<2.6&&e.yielded&&!e.crouch);
 assert.equal(s.events.filter(key=>key==='enemy:surrender').length,1)
})

test('Scope distinguishes an exposed window from a nearby escort and an incomplete blockade',()=>{
 const s=setup(),read=()=>readHull(s.truck,s.g.city.life,{});
 s.stop(2);assert.match(read(),/Keep truck boxed in/);
 s.stop(4);assert.match(read(),/Aim at driver/);
 s.escort.mesh.position.z=38;assert.match(read(),/Escort nearby/);
 s.escort.wreck=true;assert.match(read(),/Aim at driver/);
 const e=s.ai.placePost({id:'witness',type:'rifleman',pos:V(0,0,25)});
 assert.match(read(),/Backed by troops/);
 e.alive=false;assert.match(read(),/Aim at driver/);
 s.truck.speed=8;assert.doesNotMatch(read(),/Aim at driver|Keep truck boxed in/)
});

test('Only an unsupported, distracted inspector can be surprised at gunpoint',()=>{
 const s=setup(),{g,ai,truck}=s;
 const e=ai.placePost({id:'co-driver',type:'rifleman',pos:V(0,0,3),yaw:0});
 const from=V(0,1.12,6),ray=V(0,0,-1);
 g.vehicles.raycast=()=>null;
 Object.assign(e,{yaw:0,state:'post',checkingVan:true});
 const can=(started=false)=>holdUp(g,truck,e,from,ray,started);
 assert.ok(can());
 for(const changes of [{held:true},{checkingVan:false},{state:'combat'},{awareness:.4},{sees:1},{yaw:Math.PI},{asleep:true},{script:true}]){
  const [key]=Object.keys(changes),value=e[key];Object.assign(e,changes);assert.ok(!can(),key);e[key]=value
 }
 e.yaw=Math.PI;e.state='investigate';e.checkingVan=false;
 assert.ok(can(true),'may turn at the audible order');
 s.escort.mesh.position.z=12;assert.ok(!can(true));s.escort.mesh.position.z=80;
 from.x=.6;assert.ok(!can(true));from.x=0;
 from.z=8;assert.ok(!can(true));from.z=6;
 g.city.steam={blocks:()=>true};assert.ok(!can(true));delete g.city.steam;
 g.vehicles.raycast=()=>({distance:1});assert.ok(!can(true))
});

test('A challenge must be sustained after the actual order and transfers one inspecting soldier',()=>{
 for(const interrupt of [true,false]){
  const s=setup(),{crew,g,A}=s;
  crew.restore({driver:2,second:2});s.stop(5.2);
  assert.ok(crew.away);
  const [guard]=g.ai.enemies;
  guard.actor.rig={};
  g.player.pos.set(-2.45,0,1.4);A.P.eye.set(-2.45,1.12,1.4);g.player.eye=()=>A.P.eye;
  g.player.yaw=Math.PI;g.player.pitch=0;
  g.vehicles.raycast=()=>null;
  guard.pos.set(-2.45,0,4.36);guard.yaw=Math.PI;
  guard.duty(A);s.stop(.1);s.stop(.1);
  assert.ok(guard.checkingVan);
  s.tick(false,10);assert.match(s.prompts.at(-1),/Surprise/);
  s.tick(true,3);assert.deepEqual(s.events,['noise']);assert.ok(guard.challengedUntil>A.t);
  guard.state='investigate';guard.awareness=.7;guard.yaw=0;
  s.stop(.05);
  if(interrupt){g.player.yaw=0;s.tick();g.player.yaw=Math.PI}
  s.tick(false,15);assert.ok(!guard.challengedUntil);
  if(interrupt){
   assert.ok(guard.alive&&crew.away);assert.deepEqual(s.events,['noise'])
  }else{
   assert.ok(!crew.away&&guard.yielded);assert.deepEqual(s.events,['noise','enemy:ordered','enemy:surrender']);
   s.stop(5.1);assert.ok(crew.isolated&&!crew.empty);assert.equal(g.ai.enemies.length,1);
   const save=crew.snapshot();assert.ok(save.away.custody.yielded&&!save.second&&save.driver)
  }
 }
});
